import type { RunRequest, RunResult, Runner } from './types';

/**
 * Worker dibuat saat Run, dimatikan saat timeout/Stop.
 * Runtime dimuat ulang dari cache browser pada Run berikutnya.
 */
export class PythonRunner implements Runner {
  private worker: Worker | undefined;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private resolve: ((result: RunResult) => void) | undefined;

  async run(req: RunRequest): Promise<RunResult> {
    if (this.resolve) this.stop();
    this.worker ??= new Worker(new URL('./python.worker.ts', import.meta.url), { type: 'module' });
    return new Promise((resolve) => {
      this.resolve = resolve;
      this.worker!.onmessage = (event: MessageEvent<RunResult>) => this.finish(event.data);
      this.worker!.onerror = (event) => {
        this.worker = undefined;
        this.finish({ ok: false, error: event.message || 'Worker Python gagal.' });
      };
      this.timer = setTimeout(() => {
        this.worker?.terminate();
        this.worker = undefined;
        this.finish({ ok: false, error: 'Waktu eksekusi habis (10 detik).', timedOut: true });
      }, req.timeoutMs);
      this.worker!.postMessage(req);
    });
  }

  stop(): void {
    this.worker?.terminate();
    this.worker = undefined;
    this.finish({ ok: false, error: 'Eksekusi dihentikan.' });
  }

  private finish(result: RunResult): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = undefined;
    const resolve = this.resolve;
    this.resolve = undefined;
    resolve?.(result);
  }
}

export { SqlRunner } from './sql-runner';
export type { RunRequest, RunResult, Runner } from './types';
