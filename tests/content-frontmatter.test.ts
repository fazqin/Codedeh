import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { courseSchema } from '../src/content/schema';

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
      const match = source.match(/^---\r?\n([\s\S]*?)\r?\n---/u);
      expect(match, file).not.toBeNull();
      const parsed = courseSchema.parse(parse(match?.[1] ?? ''));
      for (const exercise of parsed.exercises) {
        expect(seenIds.has(exercise.id), exercise.id).toBe(false);
        seenIds.add(exercise.id);
      }
      if (parsed.course === 'python' && [5, 9, 12].includes(parsed.chapter)) {
        for (const exercise of parsed.exercises) {
          expect(exercise.hints.length, exercise.id).toBeGreaterThanOrEqual(3);
        }
      }
    }
  });
});
