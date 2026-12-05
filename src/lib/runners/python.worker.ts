/// <reference lib="webworker" />

import { loadPyodide } from 'pyodide';
import type { PyodideInterface } from 'pyodide';
import { DATASET_FILES, type DatasetMap } from '../datasets';
import type { RunRequest, RunResult } from './types';
import { executePython, runtimeLoadError } from './python-runtime';

let pyodide: PyodideInterface | undefined;
let cachedDatasets: DatasetMap | undefined;

async function loadWorkerDatasets(): Promise<DatasetMap> {
  if (cachedDatasets) return cachedDatasets;
  const entries = await Promise.all(
    DATASET_FILES.map(async (filename) => {
      try {
        const response = await fetch(`/datasets/${filename}`);
        if (!response.ok) return null;
        return [filename, await response.text()] as const;
      } catch {
        return null;
      }
    }),
  );
  cachedDatasets = Object.fromEntries(
    entries.flatMap((entry) => (entry ? [entry] : [])),
  );
  return cachedDatasets;
}

async function run(req: RunRequest): Promise<RunResult> {
  try {
    pyodide ??= await loadPyodide({ indexURL: '/pyodide/' });
  } catch (error) {
    return runtimeLoadError(error);
  }
  if (!pyodide) {
    return runtimeLoadError(new Error('Runtime Python belum tersedia setelah pemuatan.'));
  }
  const datasets = req.datasets ?? (await loadWorkerDatasets());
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
  return executePython(adapter, { ...req, datasets });
}

self.onmessage = async (event: MessageEvent<RunRequest>) => {
  self.postMessage(await run(event.data));
};
