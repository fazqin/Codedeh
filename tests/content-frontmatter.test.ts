import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { courseSchema } from '../src/content/schema';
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
    expect(files).toHaveLength(22);
    const seenIds = new Set<string>();

    for (const file of files) {
      const source = await readFile(file, 'utf8');
      const { frontmatter } = extractFrontmatter(source, file);
      const parsed = courseSchema.parse(parse(frontmatter));
      for (const exercise of parsed.exercises) {
        expect(seenIds.has(exercise.id), exercise.id).toBe(false);
        seenIds.add(exercise.id);
      }
      if (parsed.course === 'python' && [1, 2, 3, 4, 5, 6, 9, 12].includes(parsed.chapter)) {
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
