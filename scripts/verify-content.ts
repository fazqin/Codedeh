import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { parse } from 'yaml';
import { executePython, type PythonRuntime } from '../src/lib/runners/python-runtime';
import { validate } from '../src/lib/validator';
import { extractFrontmatter } from '../src/lib/frontmatter';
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
const frontmatterErrors: string[] = [];
for (const file of mdxFiles) {
  const source = await readFile(file, 'utf8');
  let frontmatter: string;
  try {
    ({ frontmatter } = extractFrontmatter(source, file));
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    frontmatterErrors.push(`${file}:1 ${message}`);
    continue;
  }
  let chapter: ChapterData;
  try {
    chapter = parse(frontmatter) as ChapterData;
  } catch (error) {
    const line = error && typeof error === 'object' && 'linePos' in error
      ? Number((error as { linePos?: Array<{ line?: number }> }).linePos?.[0]?.line ?? 0) + 2
      : 1;
    const message = error instanceof Error ? error.message.split('\n', 1)[0] : String(error);
    frontmatterErrors.push(`${file}:${line} ${message}`);
    continue;
  }
  if (!chapter || !Array.isArray(chapter.exercises)) {
    frontmatterErrors.push(`${file}:1 exercises tidak valid`);
    continue;
  }
  for (const exercise of chapter.exercises) {
    if (exerciseIds.has(exercise.id)) {
      frontmatterErrors.push(`${file} ${exercise.id}: ID latihan duplikat`);
      continue;
    }
    exerciseIds.add(exercise.id);
  }
  chapters.push({ file, chapter });
}
if (frontmatterErrors.length > 0) {
  console.error(`Frontmatter invalid (${frontmatterErrors.length} masalah):`);
  for (const error of frontmatterErrors) console.error(`- ${error}`);
  process.exit(1);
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

async function resetPython(): Promise<void> {
  await pythonRuntime?.runPythonAsync(`
    def __codingdeh_reset():
      names = [name for name in globals() if name not in __codingdeh_initial_names]
      for name in names:
        globals().pop(name, None)
    __codingdeh_reset()
  `);
}

if (hasSql) {
  const pglite = await import('@electric-sql/pglite');
  ({ executeSql } = await import('../src/lib/runners/sql-runtime'));
  sqlDatabase = new pglite.PGlite();
}

type FailureKind = 'starter-lulus-padahal-harus-gagal' | 'solusi-gagal' | 'error-eksekusi';
interface Failure {
  file: string;
  id: string;
  kind: FailureKind;
  summary: string;
}

function safeString(value: unknown): string {
  const seen = new WeakSet<object>();
  try {
    const result = JSON.stringify(value, (_, item: unknown) => {
      if (typeof item === 'bigint') return `${item}n`;
      if (item && typeof item === 'object') {
        if (seen.has(item)) return '[Circular]';
        seen.add(item);
      }
      return item;
    });
    return result ?? String(value);
  } catch {
    return String(value);
  }
}

function failureSummary(validation: ReturnType<typeof validate>): string {
  const expected = validation.expected === undefined ? '' : ` expected=${safeString(validation.expected)}`;
  const actual = validation.actual === undefined ? '' : ` actual=${safeString(validation.actual)}`;
  return `${validation.message}.${expected}${actual}`;
}

function setupTables(setupSql?: string): string[] {
  return [...(setupSql ?? '').matchAll(/CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?(?:"([^"]+)"|([A-Za-z_][A-Za-z0-9_$]*))/giu)]
    .map((match) => String(match[1] ?? match[2]).toLowerCase());
}

function indicatesBrokenSetup(setupSql: string | undefined, error: string | undefined): boolean {
  if (!error) return false;
  const normalizedError = error.toLowerCase();
  if (!/(?:relation|table)\s+["']?[^\s"']+["']?\s+does not exist/u.test(normalizedError)) return false;
  return setupTables(setupSql).some((table) => normalizedError.includes(`"${table}"`) || normalizedError.includes(`'${table}'`) || normalizedError.includes(` ${table} `));
}

const failures: Failure[] = [];
let starterExpectedFailures = 0;

for (const { file, chapter } of chapters) {
  for (const exercise of chapter.exercises) {
    if (chapter.course !== 'sql') await resetPython();
    const request = chapter.course === 'sql'
      ? { code: exercise.solution, setupSql: exercise.setupSql, timeoutMs: 10_000 }
      : {
          code: exercise.solution,
          stdin: exercise.stdin,
          timeoutMs: 10_000,
          inspectVars: exercise.check.type === 'variable' ? [exercise.check.name] : undefined,
          customCheck: exercise.check.type === 'custom' ? exercise.check.code : undefined,
        };
    const result = chapter.course === 'sql'
      ? await executeSql!(sqlDatabase!, request)
      : await executePython(pythonRuntime!, request);
    const validation = validate(exercise.check, result);
    if (!validation.passed) {
      failures.push({
        file,
        id: exercise.id,
        kind: result.ok ? 'solusi-gagal' : 'error-eksekusi',
        summary: failureSummary(validation),
      });
    }

    if (chapter.course !== 'sql') await resetPython();
    const starterRequest = chapter.course === 'sql'
      ? { code: exercise.starter, setupSql: exercise.setupSql, timeoutMs: 10_000 }
      : {
          code: exercise.starter,
          stdin: exercise.stdin,
          timeoutMs: 10_000,
          inspectVars: exercise.check.type === 'variable' ? [exercise.check.name] : undefined,
          customCheck: exercise.check.type === 'custom' ? exercise.check.code : undefined,
        };
    const starterResult = chapter.course === 'sql'
      ? await executeSql!(sqlDatabase!, starterRequest)
      : await executePython(pythonRuntime!, starterRequest);
    const starterValidation = validate(exercise.check, starterResult);
    if (!starterResult.ok) {
      if (indicatesBrokenSetup(exercise.setupSql, starterResult.error)) {
        failures.push({
          file,
          id: exercise.id,
          kind: 'error-eksekusi',
          summary: `Starter: ${failureSummary(starterValidation)}`,
        });
      } else {
        starterExpectedFailures += 1;
      }
    } else if (starterValidation.passed) {
      failures.push({
        file,
        id: exercise.id,
        kind: 'starter-lulus-padahal-harus-gagal',
        summary: 'Starter lulus check.',
      });
    }
  }
}

console.log(`starter gagal sesuai harapan: ${starterExpectedFailures} latihan`);

if (failures.length > 0) {
  console.error(`Konten gagal (${failures.length} masalah):`);
  for (const failure of failures) {
    console.error(`- ${failure.file} ${failure.id} [${failure.kind}]: ${failure.summary}`);
  }
  process.exit(1);
}

console.log(`Konten lulus: ${mdxFiles.length} file MDX.`);
