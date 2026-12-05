import { describe, expect, it } from 'vitest';
import {
  exercisePreviewStdin,
  stdoutCheckCases,
  validate,
  validateStdoutCases,
} from '../src/lib/validator';
import { evaluateExercise } from '../src/lib/exercise-runner';

describe('validator', () => {
  it('membandingkan stdout dengan trim dan ignoreCase', () => {
    expect(validate({ type: 'stdout', expected: 'Halo', ignoreCase: true }, { ok: true, stdout: 'Halo  \n' }).passed).toBe(true);
  });

  it('membandingkan nilai variable sebagai JSON', () => {
    expect(validate({ type: 'variable', name: 'nilai', expected: { lulus: true } }, {
      ok: true,
      vars: { nilai: { lulus: true } },
    }).passed).toBe(true);
  });

  it('tetap ketat saat nilai variable tidak dapat diserialisasi', () => {
    const actual: { self?: unknown } = {};
    actual.self = actual;
    expect(validate({ type: 'variable', name: 'x', expected: '<objek>' }, {
      ok: true,
      vars: { x: actual },
      varsRepr: { x: '<objek>' },
    }).passed).toBe(false);
  });

  it('mengabaikan urutan baris query secara default', () => {
    expect(validate({ type: 'query', expectedColumns: ['nama'], expectedRows: [['A'], ['B']] }, {
      ok: true,
      rows: { columns: ['nama'], data: [['B'], ['A']] },
    }).passed).toBe(true);
  });

  it('menghormati ordered pada query', () => {
    expect(validate({ type: 'query', expectedColumns: ['nama'], expectedRows: [['A'], ['B']], ordered: true }, {
      ok: true,
      rows: { columns: ['nama'], data: [['B'], ['A']] },
    }).passed).toBe(false);
  });

  it('selalu menampilkan Jawaban benar saat custom check lulus', () => {
    expect(validate({ type: 'custom', code: 'nilai >= 80' }, {
      ok: true,
      custom: { passed: true, message: 'nilai harus minimal 80' },
    })).toMatchObject({ passed: true, message: 'Jawaban benar.' });
  });

  it('menampilkan pesan spesifik saat custom check gagal', () => {
    expect(validate({ type: 'custom', code: 'nilai >= 80' }, {
      ok: true,
      custom: { passed: false, message: 'nilai harus minimal 80' },
    })).toMatchObject({ passed: false, message: 'nilai harus minimal 80', expected: true, actual: false });
  });

  it('menolak hasil custom false', () => {
    expect(validate({ type: 'custom', code: 'nilai >= 80' }, {
      ok: true,
      custom: { passed: false },
    })).toMatchObject({ passed: false, expected: true, actual: false });
  });

  it('hanya menerima numeric string pada query, bukan variable', () => {
    expect(validate({ type: 'variable', name: 'nilai', expected: 76 }, {
      ok: true,
      vars: { nilai: '76' },
    }).passed).toBe(false);
    expect(validate({ type: 'query', expectedColumns: ['nilai'], expectedRows: [[76]] }, {
      ok: true,
      rows: { columns: ['nilai'], data: [['76']] },
    }).passed).toBe(true);
  });

  it('menolak bigint pada variable tetapi tetap aman pada query', () => {
    expect(validate({ type: 'variable', name: 'jumlah', expected: 76 }, {
      ok: true,
      vars: { jumlah: 76n },
    }).passed).toBe(false);
    expect(() => validate({ type: 'query', expectedColumns: ['jumlah'], expectedRows: [[76]] }, {
      ok: true,
      rows: { columns: ['jumlah'], data: [[76n]] },
    })).not.toThrow();
  });

  it('menerima perbedaan float dalam toleransi', () => {
    expect(validate({ type: 'query', expectedColumns: ['nilai'], expectedRows: [[64.5]] }, {
      ok: true,
      rows: { columns: ['nilai'], data: [['64.5000000001']] },
    }).passed).toBe(true);
  });

  it('tidak mengubah perbandingan teks numerik menjadi angka', () => {
    expect(validate({ type: 'variable', name: 'kode', expected: '007' }, {
      ok: true,
      vars: { kode: 7 },
    }).passed).toBe(false);
    expect(validate({ type: 'variable', name: 'kode', expected: '7' }, {
      ok: true,
      vars: { kode: 7 },
    }).passed).toBe(false);
  });

  it('tetap menolak angka yang berbeda dan bigint di baris query aman', () => {
    expect(validate({ type: 'variable', name: 'nilai', expected: 76 }, {
      ok: true,
      vars: { nilai: 77 },
    }).passed).toBe(false);
    expect(() => validate({ type: 'query', expectedColumns: ['jumlah'], expectedRows: [[76]] }, {
      ok: true,
      rows: { columns: ['jumlah'], data: [[76n]] },
    })).not.toThrow();
  });

  it('menerima minimal baris query tanpa membandingkan plan mentah', () => {
    expect(validate({ type: 'query', expectedColumns: ['QUERY PLAN'], expectedRows: [], minRows: 1 }, {
      ok: true,
      rows: { columns: ['QUERY PLAN'], data: [['Seq Scan on penjualan'], ['Filter: kota = Bandung']] },
    }).passed).toBe(true);
    expect(validate({ type: 'query', expectedColumns: ['QUERY PLAN'], expectedRows: [], minRows: 1 }, {
      ok: true,
      rows: { columns: ['QUERY PLAN'], data: [] },
    }).passed).toBe(false);
  });

  it('menampilkan error runtime sebagai kegagalan', () => {
    expect(validate({ type: 'stdout', expected: 'x' }, { ok: false, error: 'SyntaxError' })).toMatchObject({
      passed: false,
      message: 'SyntaxError',
    });
  });

  it('mengambil preview stdin dan kasus dari check stdout multi-kasus', () => {
    const exercise = {
      instruction: 'Tes',
      starter: '',
      solution: '',
      hints: [],
      id: 'ex-1',
      check: {
        type: 'stdout' as const,
        cases: [
          { stdin: 'Bandung', expected: 'Tujuan: Bandung' },
          { stdin: 'Surabaya', expected: 'Tujuan: Surabaya' },
        ],
      },
    };
    expect(exercisePreviewStdin(exercise)).toBe('Bandung');
    expect(stdoutCheckCases(exercise)).toHaveLength(2);
  });

  it('memvalidasi semua kasus multi-stdin dan menyebut kasus yang gagal', async () => {
    const exercise = {
      id: 'ex-multi',
      instruction: 'Tes',
      starter: '',
      solution: '',
      hints: [],
      check: {
        type: 'stdout' as const,
        cases: [
          { stdin: 'Alya\n70', expected: 'Alya: Lulus' },
          { stdin: 'Bima\n69', expected: 'Bima: Remedial' },
        ],
      },
    };

    const cheatEval = await evaluateExercise(
      async () => ({ ok: true, stdout: 'Alya: Lulus\n' }),
      exercise,
      'print("Alya: Lulus")',
    );
    expect(cheatEval.validation.passed).toBe(false);
    expect(cheatEval.validation.message).toContain('Kasus 2');
    expect(cheatEval.validation.message).toContain('Bima | 69');

    const validEval = await evaluateExercise(
      async (req) => ({
        ok: true,
        stdout: req.stdin?.includes('70') ? 'Alya: Lulus\n' : 'Bima: Remedial\n',
      }),
      exercise,
      'valid',
    );
    expect(validEval.validation.passed).toBe(true);
    expect(validEval.validation.message).toContain('2 kasus uji lulus');
  });

  it('menangani error runtime pada kasus multi-stdin', () => {
    const result = validateStdoutCases([
      { stdin: '10', expected: '20', result: { ok: true, stdout: '20\n' } },
      { stdin: 'abc', expected: '0', result: { ok: false, error: 'ValueError' } },
    ]);
    expect(result.passed).toBe(false);
    expect(result.message).toContain('Kasus 2');
    expect(result.message).toContain('ValueError');
  });
});
