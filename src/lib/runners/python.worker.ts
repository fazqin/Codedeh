/// <reference lib="webworker" />

import { loadPyodide } from 'pyodide';
import type { PyodideInterface } from 'pyodide';
import type { RunRequest, RunResult } from './types';

let pyodide: PyodideInterface | undefined;

async function run(req: RunRequest): Promise<RunResult> {
  try {
    pyodide ??= await loadPyodide({ indexURL: '/pyodide/' });
    const output: string[] = [];
    const input = req.stdin ? req.stdin.replace(/\r\n/g, '\n').split('\n') : [];
    let inputIndex = 0;

    pyodide.setStdout({ batched: (text: string) => output.push(text) });
    pyodide.setStderr({ batched: (text: string) => output.push(text) });
    pyodide.setStdin({
      stdin: () => {
        if (inputIndex >= input.length) {
          throw new Error('Input habis. Tambahkan baris di panel stdin.');
        }
        return input[inputIndex++];
      },
    });

    await pyodide.runPythonAsync(req.code);
    return { ok: true, stdout: output.join('\n') };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : String(error) };
  }
}

self.onmessage = async (event: MessageEvent<RunRequest>) => {
  self.postMessage(await run(event.data));
};
