import { afterEach, describe, expect, it, vi } from 'vitest';
import { join } from 'node:path';
import { executePython, runtimeLoadError, type PythonRuntime } from '../src/lib/runners/python-runtime';
import { loadDatasetsFromDisk } from '../src/lib/datasets-node';
import { DATASET_FILES } from '../src/lib/datasets';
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

  it('membaca stdin per baris dan mengembalikan null saat habis', async () => {
    let readInput: (() => string | null | undefined) | undefined;
    const r = runtime(async () => undefined);
    r.setStdin = ({ stdin }) => {
      readInput = stdin;
    };
    const result = await executePython(r, { code: 'input()', stdin: 'satu\r\ndua', timeoutMs: 10_000 });
    expect(result.ok).toBe(true);
    expect(readInput?.()).toBe('satu');
    expect(readInput?.()).toBe('dua');
    expect(readInput?.()).toBeNull();
  });

  it('mengembalikan error runtime', async () => {
    const result = await executePython(runtime(async () => { throw new Error('SyntaxError'); }), {
      code: 'salah',
      timeoutMs: 10_000,
    });
    expect(result).toEqual({ ok: false, error: 'SyntaxError' });
  });

  it('mengabaikan argumen prompt input() dan tetap memutus saat masukan habis pada Pyodide nyata', async () => {
    const { loadPyodide } = await import('pyodide');
    const pyodide = await loadPyodide({ indexURL: join(process.cwd(), 'node_modules', 'pyodide') + '/' });
    const pyRuntime: PythonRuntime = {
      setStdout: pyodide.setStdout.bind(pyodide),
      setStderr: pyodide.setStderr.bind(pyodide),
      setStdin: pyodide.setStdin.bind(pyodide),
      runPythonAsync: pyodide.runPythonAsync.bind(pyodide),
    };

    const okResult = await executePython(pyRuntime, {
      code: 'nama = input("Nama: ")\nprint(f"Halo, {nama}")',
      stdin: 'Rani',
      timeoutMs: 10_000,
    });
    expect(okResult).toEqual({ ok: true, stdout: 'Halo, Rani' });

    const emptyResult = await executePython(pyRuntime, {
      code: 'input("Nama: ")\ninput("Lagi: ")',
      stdin: 'Rani',
      timeoutMs: 10_000,
    });
    expect(emptyResult.ok).toBe(false);
    expect(emptyResult.error).toContain('Masukan simulasi latihan habis.');

    const writeResult = await executePython(pyRuntime, {
      code: 'with open("uji.txt", "w") as f:\n    f.write("Alya")',
      timeoutMs: 10_000,
    });
    expect(writeResult.ok).toBe(true);

    const staleRead = await executePython(pyRuntime, {
      code: 'with open("uji.txt", "r") as f:\n    print(f.read())',
      timeoutMs: 10_000,
    });
    expect(staleRead.ok).toBe(false);
    expect(staleRead.error).toContain('FileNotFoundError');

    const datasets = await loadDatasetsFromDisk();
    expect(Object.keys(datasets).sort()).toEqual([...DATASET_FILES].sort());

    const csvRead = await executePython(pyRuntime, {
      code: 'import csv\nwith open("penjualan.csv", "r", encoding="utf-8", newline="") as f:\n    rows = list(csv.DictReader(f))\nprint(len(rows), rows[0]["produk"])',
      datasets,
      timeoutMs: 10_000,
    });
    expect(csvRead.ok).toBe(true);
    expect(csvRead.stdout).toContain('Notebook');

    const writeBlocked = await executePython(pyRuntime, {
      code: 'with open("penjualan.csv", "w", encoding="utf-8") as f:\n    f.write("rusak")',
      datasets,
      timeoutMs: 10_000,
    });
    expect(writeBlocked.ok).toBe(false);
    expect(writeBlocked.error).toContain('PermissionError');

    const writeScratch = await executePython(pyRuntime, {
      code: 'with open("output_latihan.json", "w", encoding="utf-8") as f:\n    f.write("{\\"ok\\": true}")\nprint("ok")',
      datasets,
      timeoutMs: 10_000,
    });
    expect(writeScratch).toEqual({ ok: true, stdout: 'ok' });

    const isolatedNextRun = await executePython(pyRuntime, {
      code: 'import os\nprint(os.path.exists("output_latihan.json"), os.path.exists("penjualan.csv"))',
      datasets,
      timeoutMs: 10_000,
    });
    expect(isolatedNextRun).toEqual({ ok: true, stdout: 'False True' });
  });
});

describe('python runtime loading', () => {
  it('mengembalikan error terstruktur saat runtime gagal dimuat', () => {
    expect(runtimeLoadError(new Error('jaringan putus'))).toEqual({
      ok: false,
      error: 'Gagal memuat runtime Python: jaringan putus',
    });
  });
});

describe('executePython checks', () => {
  it('mengambil variable dan hasil custom', async () => {
    const globals: Record<string, unknown> = { nilai: [80, 90], __codingdeh_check_value: [true, 'lulus'] };
    const r = runtime(async () => undefined);
    r.getGlobal = (name) => globals[name];
    r.getGlobalRepr = (name) => String(globals[name]);
    const result = await executePython(r, {
      code: 'nilai = [80, 90]',
      timeoutMs: 10_000,
      inspectVars: ['nilai'],
      customCheck: 'nilai[0] >= 80',
    });
    expect(result.vars).toEqual({ nilai: [80, 90] });
    expect(result.custom).toEqual({ passed: true, message: 'lulus' });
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
