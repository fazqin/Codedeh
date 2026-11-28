import type { RunRequest, RunResult } from './types';

export interface PythonRuntime {
  setStdout(options: { batched: (text: string) => void }): void;
  setStderr(options: { batched: (text: string) => void }): void;
  setStdin(options: { stdin: () => string }): void;
  runPythonAsync(code: string): Promise<unknown>;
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
    return { ok: true, stdout: output.join('\n') };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : String(error) };
  }
}
