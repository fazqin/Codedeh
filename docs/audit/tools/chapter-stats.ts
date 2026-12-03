import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { parse } from 'yaml';
import type { ChapterData } from '../../../src/lib/content-types';

async function main() {
  const contentRoot = join(process.cwd(), 'src', 'content', 'courses');
  for (const course of ['python', 'sql']) {
    const dir = join(contentRoot, course);
    const files = (await readdir(dir)).filter((f) => f.endsWith('.mdx')).sort();
    for (const file of files) {
      const src = await readFile(join(dir, file), 'utf8');
      const match = src.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/u);
      if (!match) continue;
      const fm = parse(match[1]) as ChapterData;
      const body = match[2].trim();
      const bodyWords = body ? body.split(/\s+/u).length : 0;
      const prose = body
        .replace(/```[\s\S]*?```/gu, '')
        .replace(/^#.*$/gmu, '')
        .replace(/\*\*Output[^:]*:\*\*/gu, '')
        .trim();
      const proseWords = prose ? prose.split(/\s+/u).length : 0;
      const hasCodeBlock = /```/.test(body);
      const instrBackticks = fm.exercises.filter((e) => /`/.test(e.instruction)).map((e) => e.id);
      const hintBackticks = fm.exercises.filter((e) => e.hints.some((h) => /`/.test(h))).map((e) => e.id);
      console.log(JSON.stringify({
        course,
        chapter: fm.chapter,
        slug: fm.slug,
        title: fm.title,
        file,
        bodyWords,
        proseWords,
        hasCodeBlock,
        exercises: fm.exercises.length,
        instrBackticks,
        hintBackticks,
      }));
    }
  }
}

main();
