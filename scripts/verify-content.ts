import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { parse } from 'yaml';
import { executePython, type PythonRuntime } from '../src/lib/runners/python-runtime';
import { validate } from '../src/lib/validator';
import type { ChapterData } from '../src/lib/content-types';

const contentRoot = join(process.cwd(), 'src', 'content', 'courses');
const courses = await readdir(contentRoot, { withFileTypes: true }).catch(() => []);
const mdxFiles: string[] = [];
for (const course of courses) {
  if (!course.isDirectory()) continue;
  const directory = join(contentRoot, course.name);
  const files = await readdir(directory);
  mdxFiles.push(...files.filter((file) => file.endsWith('.mdx')).map((file) => join(directory, file)));
}

if (mdxFiles.length === 0) {
  console.log('belum ada konten');
  process.exit(0);
}

const chapters: Array<{ file: string; chapter: ChapterData }> = [];
const exerciseIds = new Set<string>();
for (const file of mdxFiles) {
  const source = await readFile(file, 'utf8');
  const frontmatter = source.match(/^---\r?\n([\s\S]*?)\r?\n---/u)?.[1];
  if (!frontmatter) throw new Error(`${file}: frontmatter tidak ditemukan`);
  const chapter = parse(frontmatter) as ChapterData;
  if (!chapter || !Array.isArray(chapter.exercises)) throw new Error(`${file}: exercises tidak valid`);
  for (const exercise of chapter.exercises) {
    if (exerciseIds.has(exercise.id)) throw new Error(`${file} ${exercise.id}: ID latihan duplikat`);
    exerciseIds.add(exercise.id);
  }
  chapters.push({ file, chapter });
}

const hasPython = chapters.some(({ chapter }) => chapter.course !== 'sql' && chapter.exercises.length > 0);
const hasSql = chapters.some(({ chapter }) => chapter.course === 'sql' && chapter.exercises.length > 0);
let pythonRuntime: PythonRuntime | undefined;
let executeSql: typeof import('../src/lib/runners/sql-runtime').executeSql | undefined;
let sqlDatabase: import('@electric-sql/pglite').PGlite | undefined;

if (hasPython) {
  const { loadPyodide } = await import('pyodide');
  const pyodide = await loadPyodide({ indexURL: join(process.cwd(), 'node_modules', 'pyodide') + '/' });
  pythonRuntime = {
    setStdout: pyodide.setStdout.bind(pyodide),
    setStderr: pyodide.setStderr.bind(pyodide),
    setStdin: pyodide.setStdin.bind(pyodide),
    runPythonAsync: pyodide.runPythonAsync.bind(pyodide),
    getGlobal: (name: string) => {
      try {
        return JSON.parse(String(pyodide.runPython(`__import__('json').dumps(${name})`)));
      } catch {
        return undefined;
      }
    },
    getGlobalRepr: (name: string) => {
      try {
        return String(pyodide.runPython(`repr(${name})`));
      } catch {
        return undefined;
      }
    },
  };
  pyodide.runPython("__codingdeh_initial_names = set(globals()); __codingdeh_initial_names.add('__codingdeh_initial_names')");
}

if (hasSql) {
  const pglite = await import('@electric-sql/pglite');
  ({ executeSql } = await import('../src/lib/runners/sql-runtime'));
  sqlDatabase = new pglite.PGlite();
}

for (const { file, chapter } of chapters) {
  for (const exercise of chapter.exercises) {
    const result = chapter.course === 'sql'
      ? await executeSql!(sqlDatabase!, { code: exercise.solution, setupSql: exercise.setupSql, timeoutMs: 10_000 })
      : await executePython(pythonRuntime!, {
          code: exercise.solution,
          stdin: exercise.stdin,
          timeoutMs: 10_000,
          inspectVars: exercise.check.type === 'variable' ? [exercise.check.name] : undefined,
          customCheck: exercise.check.type === 'custom' ? exercise.check.code : undefined,
        });
    const validation = validate(exercise.check, result);
    if (!validation.passed) throw new Error(`${file} ${exercise.id}: solusi gagal — ${validation.message}`);
  }
}

console.log(`Konten lulus: ${mdxFiles.length} file MDX.`);
