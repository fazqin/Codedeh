/// <reference lib="webworker" />

import { loadPyodide } from 'pyodide';
import type { PyodideInterface } from 'pyodide';
import type { RunRequest, RunResult } from './types';
import { executePython, runtimeLoadError } from './python-runtime';

let pyodide: PyodideInterface | undefined;

async function run(req: RunRequest): Promise<RunResult> {
  try {
    pyodide ??= await loadPyodide({ indexURL: '/pyodide/' });
  } catch (error) {
    return runtimeLoadError(error);
  }
  if (!pyodide) {
    return runtimeLoadError(new Error('Runtime Python belum tersedia setelah pemuatan.'));
  }
  const runtime = pyodide;
  const adapter = {
    setStdout: runtime.setStdout.bind(runtime),
    setStderr: runtime.setStderr.bind(runtime),
    setStdin: runtime.setStdin.bind(runtime),
    runPythonAsync: runtime.runPythonAsync.bind(runtime),
    getGlobal: (name: string) => {
      try {
        return JSON.parse(String(runtime.runPython(`__import__('json').dumps(${name})`)));
      } catch {
        return undefined;
      }
    },
    getGlobalRepr: (name: string) => {
      try {
        return String(runtime.runPython(`repr(${name})`));
      } catch {
        return undefined;
      }
    },
  };
  return executePython(adapter, req);
}

self.onmessage = async (event: MessageEvent<RunRequest>) => {
  self.postMessage(await run(event.data));
};
