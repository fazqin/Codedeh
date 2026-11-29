/// <reference lib="webworker" />

import { PGlite } from '@electric-sql/pglite';
import type { RunRequest, RunResult } from './types';
import { executeSql } from './sql-runtime';

let database: PGlite | undefined;
let pending = Promise.resolve();

self.onmessage = (event: MessageEvent<RunRequest>) => {
  pending = pending.then(async () => {
    try {
      database ??= new PGlite();
      self.postMessage(await executeSql(database, event.data));
    } catch (error) {
      const result: RunResult = { ok: false, error: error instanceof Error ? error.message : String(error) };
      self.postMessage(result);
    }
  });
};
