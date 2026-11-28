import type { RunRequest, RunResult } from './types';

export interface PythonRuntime {
  setStdout(options: { batched: (text: string) => void }): void;
  setStderr(options: { batched: (text: string) => void }): void;
  setStdin(options: { stdin: () => string }): void;
  runPythonAsync(code: string): Promise<unknown>;
  getGlobal?: (name: string) => unknown;
  getGlobalRepr?: (name: string) => string | undefined;
}

export function runtimeLoadError(error: unknown): RunResult {
  return {
    ok: false,
    error: `Gagal memuat runtime Python: ${error instanceof Error ? error.message : String(error)}`,
  };
}

function customResult(value: unknown): { passed: boolean; message?: string } {
  if (Array.isArray(value) && typeof value[0] === 'boolean') {
    return { passed: value[0], message: typeof value[1] === 'string' ? value[1] : undefined };
  }
  if (value && typeof value === 'object' && Symbol.iterator in value) {
    const items = Array.from(value as Iterable<unknown>);
    if (typeof items[0] === 'boolean') {
      return { passed: items[0], message: typeof items[1] === 'string' ? items[1] : undefined };
    }
  }
  return { passed: value === true };
}

export async function executePython(runtime: PythonRuntime, req: RunRequest): Promise<RunResult> {
  try {
    const output: string[] = [];
    const input = req.stdin ? req.stdin.replace(/\r\n/g, '\n').split('\n') : [];
    let inputIndex = 0;

    runtime.setStdout({ batched: (text) => output.push(text) });
    runtime.setStderr({ batched: (text) => output.push(text) });
    runtime.setStdin({
      stdin: () => {
        if (inputIndex >= input.length) {
          throw new Error('Input habis. Tambahkan baris di panel stdin.');
        }
        return input[inputIndex++];
      },
    });

    await runtime.runPythonAsync(req.code);
    const result: RunResult = { ok: true, stdout: output.join('\n') };

    if (req.inspectVars) {
      result.vars = Object.fromEntries(
        req.inspectVars.map((name) => [name, runtime.getGlobal?.(name)]),
      );
      result.varsRepr = Object.fromEntries(
        req.inspectVars.flatMap((name) => {
          const value = runtime.getGlobalRepr?.(name);
          return value === undefined ? [] : [[name, value]];
        }),
      );
    }

    if (req.customCheck) {
      await runtime.runPythonAsync(`__codingdeh_check_value = (${req.customCheck})`);
      result.custom = customResult(runtime.getGlobal?.('__codingdeh_check_value'));
    }

    return result;
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : String(error) };
  }
}
