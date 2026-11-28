import { afterEach, describe, expect, it, vi } from 'vitest';
import { executePython, type PythonRuntime } from '../src/lib/runners/python-runtime';
import { PythonRunner } from '../src/lib/runners';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

function runtime(runPythonAsync: PythonRuntime['runPythonAsync']): PythonRuntime {
  return {
    setStdout: vi.fn(),
    setStderr: vi.fn(),
    setStdin: vi.fn(),
    runPythonAsync,
  };
}

describe('executePython', () => {
  it('menggabungkan stdout', async () => {
    const r = runtime(async () => undefined);
    r.setStdout = ({ batched }) => batched('halo');
    r.setStderr = ({ batched }) => batched('peringatan');
    expect(await executePython(r, { code: 'print(1)', timeoutMs: 10_000 })).toEqual({
      ok: true,
      stdout: 'halo\nperingatan',
    });
  });

  it('membaca stdin per baris dan menolak input habis', async () => {
    let readInput: (() => string) | undefined;
    const r = runtime(async () => undefined);
    r.setStdin = ({ stdin }) => {
      readInput = stdin;
    };
    const result = await executePython(r, { code: 'input()', stdin: 'satu\r\ndua', timeoutMs: 10_000 });
    expect(result.ok).toBe(true);
    expect(readInput?.()).toBe('satu');
    expect(readInput?.()).toBe('dua');
    expect(() => readInput?.()).toThrow('Input habis');
  });

  it('mengembalikan error runtime', async () => {
    const result = await executePython(runtime(async () => { throw new Error('SyntaxError'); }), {
      code: 'salah',
      timeoutMs: 10_000,
    });
    expect(result).toEqual({ ok: false, error: 'SyntaxError' });
  });
});

describe('PythonRunner timeout dan stop', () => {
  it('menandai timeout dan terminate worker', async () => {
    vi.useFakeTimers();
    const terminate = vi.fn();
    const postMessage = vi.fn();
    vi.stubGlobal('Worker', class {
      onmessage: ((event: MessageEvent) => void) | undefined;
      onerror: ((event: ErrorEvent) => void) | undefined;
      postMessage = postMessage;
      terminate = terminate;
    });
    const runner = new PythonRunner();
    const promise = runner.run({ code: 'while True: pass', timeoutMs: 100 });
    await vi.advanceTimersByTimeAsync(100);
    await expect(promise).resolves.toMatchObject({ ok: false, timedOut: true });
    expect(terminate).toHaveBeenCalledOnce();
    vi.useRealTimers();
  });

  it('stop mengakhiri worker dengan hasil jelas', async () => {
    const terminate = vi.fn();
    vi.stubGlobal('Worker', class {
      onmessage: ((event: MessageEvent) => void) | undefined;
      onerror: ((event: ErrorEvent) => void) | undefined;
      postMessage = vi.fn();
      terminate = terminate;
    });
    const runner = new PythonRunner();
    const promise = runner.run({ code: 'pass', timeoutMs: 10_000 });
    runner.stop();
    await expect(promise).resolves.toEqual({ ok: false, error: 'Eksekusi dihentikan.' });
    expect(terminate).toHaveBeenCalledOnce();
  });
});
