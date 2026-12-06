import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { courseMetaSchema, courseSchema } from '../src/content/schema';
import { extractFrontmatter } from '../src/lib/frontmatter';

async function mdxFiles(root: string): Promise<string[]> {
  const result: string[] = [];
  for (const course of await readdir(root, { withFileTypes: true })) {
    if (!course.isDirectory()) continue;
    for (const file of await readdir(join(root, course.name))) {
      if (file.endsWith('.mdx')) result.push(join(root, course.name, file));
    }
  }
  return result;
}

describe('frontmatter konten', () => {
  it('mem-parse dan memvalidasi semua file MDX dengan schema konten dan ID unik', async () => {
    const files = await mdxFiles(join(process.cwd(), 'src', 'content', 'courses'));
    expect(files).toHaveLength(58);
    const metaRoot = join(process.cwd(), 'src', 'content', 'courses-meta');
    const metaFiles = (await readdir(metaRoot)).filter((file) => file.endsWith('.json'));
    const metaSlugs = new Set<string>();
    for (const file of metaFiles) {
      const parsedMeta = courseMetaSchema.parse(JSON.parse(await readFile(join(metaRoot, file), 'utf8')));
      expect(metaSlugs.has(parsedMeta.slug), parsedMeta.slug).toBe(false);
      metaSlugs.add(parsedMeta.slug);
    }
    expect(metaSlugs.has('python')).toBe(true);
    expect(metaSlugs.has('python-menengah')).toBe(true);
    expect(metaSlugs.has('oop-struktur-data')).toBe(true);
    expect(metaSlugs.has('algoritma')).toBe(true);
    expect(metaSlugs.has('sql')).toBe(true);

    const seenIds = new Set<string>();

    for (const file of files) {
      const source = await readFile(file, 'utf8');
      const { frontmatter } = extractFrontmatter(source, file);
      const parsed = courseSchema.parse(parse(frontmatter));
      expect(metaSlugs.has(parsed.course), parsed.course).toBe(true);
      for (const exercise of parsed.exercises) {
        expect(seenIds.has(exercise.id), exercise.id).toBe(false);
        seenIds.add(exercise.id);
      }
      if (
        (parsed.course === 'python' && [1, 2, 3, 4, 5, 6, 9, 12].includes(parsed.chapter)) ||
        parsed.course === 'python-menengah' ||
        parsed.course === 'oop-struktur-data' ||
        parsed.course === 'algoritma'
      ) {
        for (const exercise of parsed.exercises) {
          expect(exercise.hints.length, exercise.id).toBeGreaterThanOrEqual(3);
        }
      }
    }
  });

  it('menolak file yang tidak diawali "---" tepat di baris pertama (mis. "chec---")', () => {
    expect(() => extractFrontmatter('chec---\ncourse: python\n---')).toThrow(
      'file harus diawali "---" tepat pada baris pertama',
    );
    expect(() => extractFrontmatter('\n---\ncourse: python\n---')).toThrow(
      'file harus diawali "---" tepat pada baris pertama',
    );
    expect(() => extractFrontmatter('---\ncourse: python\n---extra')).toThrow(
      'file harus diawali "---" tepat pada baris pertama',
    );
  });

  it('menerima BOM UTF-8 dan CRLF pada frontmatter yang valid', () => {
    const parsed = extractFrontmatter('\uFEFF---\r\ncourse: python\r\n---\r\n# Judul\r\n');
    expect(parsed.frontmatter).toBe('course: python');
    expect(parsed.body).toBe('# Judul\r\n');
  });
});
