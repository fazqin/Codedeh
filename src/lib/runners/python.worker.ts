/// <reference lib="webworker" />

import { loadPyodide } from 'pyodide';
import type { PyodideInterface } from 'pyodide';
import type { RunRequest, RunResult } from './types';
import { executePython } from './python-runtime';

let pyodide: PyodideInterface | undefined;

async function run(req: RunRequest): Promise<RunResult> {
  pyodide ??= await loadPyodide({ indexURL: '/pyodide/' });
  return executePython(pyodide, req);
}

self.onmessage = async (event: MessageEvent<RunRequest>) => {
  self.postMessage(await run(event.data));
};
