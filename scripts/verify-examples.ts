import { readFile, readdir } from 'node:fs/promises';
import { join, relative, resolve } from 'node:path';
import { extractFrontmatter } from '../src/lib/frontmatter';
import { loadDatasetsFromDisk } from '../src/lib/datasets-node';
import { executePython, type PythonRuntime } from '../src/lib/runners/python-runtime';

interface ExampleFailure {
  file: string;
  exampleIndex: number;
  reason: string;
}

function parseMetaStdin(meta: string): string | undefined {
  const match = meta.match(/\bstdin=(?:"((?:[^"\\]|\\.)*)"|'((?:[^'\\]|\\.)*)')/u);
  if (!match) return undefined;
  const raw = match[1] ?? match[2] ?? '';
  return raw
    .replace(/\\n/gu, '\n')
    .replace(/\\r/gu, '\r')
    .replace(/\\t/gu, '\t')
    .replace(/\\"/gu, '"')
    .replace(/\\'/gu, "'")
    .replace(/\\\\/gu, '\\');
}

async function collectFiles(args: string[]): Promise<string[]> {
  if (args.length > 0) {
    return args.map((arg) => resolve(process.cwd(), arg));
  }
  const coursesRoot = join(process.cwd(), 'src', 'content', 'courses');
  const dirs = (await readdir(coursesRoot, { withFileTypes: true }))
    .filter((entry) => entry.isDirectory() && entry.name !== 'sql')
    .map((entry) => entry.name)
    .sort();
  const collected: string[] = [];
  for (const dirName of dirs) {
    const dirPath = join(coursesRoot, dirName);
    const files = (await readdir(dirPath)).filter((file) => file.endsWith('.mdx')).sort();
    collected.push(...files.map((file) => join(dirPath, file)));
  }
  return collected;
}

async function main(): Promise<void> {
  const files = await collectFiles(process.argv.slice(2));
  if (files.length === 0) {
    console.log('Tidak ada file MDX Python ditemukan.');
    return;
  }

  const datasets = await loadDatasetsFromDisk();
  const { loadPyodide } = await import('pyodide');
  const pyodide = await loadPyodide({ indexURL: join(process.cwd(), 'node_modules', 'pyodide') + '/' });
  const pythonRuntime: PythonRuntime = {
    setStdout: pyodide.setStdout.bind(pyodide),
    setStderr: pyodide.setStderr.bind(pyodide),
    setStdin: pyodide.setStdin.bind(pyodide),
    runPythonAsync: pyodide.runPythonAsync.bind(pyodide),
  };
  pyodide.runPython("__codingdeh_initial_names = set(globals()); __codingdeh_initial_names.add('__codingdeh_initial_names')");

  async function resetPython(): Promise<void> {
    await pythonRuntime.runPythonAsync(`
      def __codingdeh_reset():
        names = [name for name in globals() if name not in __codingdeh_initial_names]
        for name in names:
          globals().pop(name, None)
      __codingdeh_reset()
    `);
  }

  let totalRun = 0;
  let totalSkipped = 0;
  let totalOutputChecked = 0;
  const failures: ExampleFailure[] = [];

  for (const file of files) {
    const label = relative(process.cwd(), file);
    const source = await readFile(file, 'utf8');
    const { body } = extractFrontmatter(source, label);
    const blockRegex = /```python([^\r\n]*)\r?\n([\s\S]*?)```/gu;
    let match: RegExpExecArray | null;
    let index = 0;

    while ((match = blockRegex.exec(body)) !== null) {
      index += 1;
      const meta = match[1].trim();
      const flags = meta.split(/\s+/u).filter(Boolean);
      const code = match[2];

      if (flags.includes('no-run')) {
        totalSkipped += 1;
        continue;
      }

      const stdin = parseMetaStdin(meta);
      totalRun += 1;
      await resetPython();
      const result = await executePython(pythonRuntime, { code, stdin, datasets, timeoutMs: 10_000 });
      if (!result.ok) {
        failures.push({
          file: label,
          exampleIndex: index,
          reason: result.error ?? 'Eksekusi contoh gagal.',
        });
        continue;
      }

      const trailing = body.slice(blockRegex.lastIndex);
      const outputMatch = trailing.match(/^\s*\*\*Output[^*]*\*\*\s*\r?\n+```(?:text)?\r?\n([\s\S]*?)```/u);
      if (outputMatch) {
        totalOutputChecked += 1;
        const expected = outputMatch[1].replace(/\r\n/gu, '\n').trimEnd();
        const actual = (result.stdout ?? '').replace(/\r\n/gu, '\n').trimEnd();
        if (actual !== expected) {
          failures.push({
            file: label,
            exampleIndex: index,
            reason: `Output tidak cocok. expected=${JSON.stringify(expected)}, actual=${JSON.stringify(actual)}`,
          });
        }
      }
    }
  }

  console.log(
    `Contoh diuji: ${totalRun} lulus/cek (${totalOutputChecked} cocok Output), ${totalSkipped} dilewati (no-run), dari ${files.length} file MDX.`,
  );

  if (failures.length > 0) {
    console.error(`Contoh gagal (${failures.length} masalah):`);
    for (const failure of failures) {
      console.error(`- ${failure.file} #${failure.exampleIndex}: ${failure.reason}`);
    }
    process.exit(1);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
