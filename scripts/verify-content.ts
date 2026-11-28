import { readdir } from 'node:fs/promises';
import { join } from 'node:path';

const contentRoot = join(process.cwd(), 'src', 'content', 'courses');
const courses = await readdir(contentRoot, { withFileTypes: true }).catch(() => []);
const mdxFiles: string[] = [];
for (const course of courses) {
  if (!course.isDirectory()) continue;
  const files = await readdir(join(contentRoot, course.name));
  mdxFiles.push(...files.filter((file) => file.endsWith('.mdx')));
}

if (mdxFiles.length === 0) {
  console.log('belum ada konten');
  process.exit(0);
}

console.log(`Konten ditemukan: ${mdxFiles.length} file MDX. Verifikasi penuh tersedia di M6.`);
