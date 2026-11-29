import { describe, expect, it } from 'vitest';
import { validate } from '../src/lib/validator';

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

  it('menggunakan repr saat nilai tidak dapat diserialisasi', () => {
    const actual: { self?: unknown } = {};
    actual.self = actual;
    expect(validate({ type: 'variable', name: 'x', expected: '<objek>' }, {
      ok: true,
      vars: { x: actual },
      varsRepr: { x: '<objek>' },
    }).passed).toBe(true);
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

  it('menerima hasil custom dengan pesan', () => {
    expect(validate({ type: 'custom', code: 'nilai >= 80' }, {
      ok: true,
      custom: { passed: true, message: 'Nilai memenuhi syarat.' },
    })).toMatchObject({ passed: true, message: 'Nilai memenuhi syarat.' });
  });

  it('menolak hasil custom false', () => {
    expect(validate({ type: 'custom', code: 'nilai >= 80' }, {
      ok: true,
      custom: { passed: false },
    })).toMatchObject({ passed: false, expected: true, actual: false });
  });

  it('menerima numeric string saat expected angka', () => {
    expect(validate({ type: 'variable', name: 'nilai', expected: 76 }, {
      ok: true,
      vars: { nilai: '76' },
    }).passed).toBe(true);
    expect(validate({ type: 'query', expectedColumns: ['nilai'], expectedRows: [[76]] }, {
      ok: true,
      rows: { columns: ['nilai'], data: [['76']] },
    }).passed).toBe(true);
  });

  it('menerima bigint saat expected angka', () => {
    expect(validate({ type: 'variable', name: 'jumlah', expected: 76 }, {
      ok: true,
      vars: { jumlah: 76n },
    }).passed).toBe(true);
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

  it('menampilkan error runtime sebagai kegagalan', () => {
    expect(validate({ type: 'stdout', expected: 'x' }, { ok: false, error: 'SyntaxError' })).toMatchObject({
      passed: false,
      message: 'SyntaxError',
    });
  });
});
