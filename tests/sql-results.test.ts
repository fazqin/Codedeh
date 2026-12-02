import { describe, expect, it } from 'vitest';
import { lastRows, normalizeSqlResult, visibleRows } from '../src/lib/sql-results';
import { executeSql, splitSqlStatements } from '../src/lib/runners/sql-runtime';

describe('SQL result helpers', () => {
  it('menormalisasi rows dan fields PGlite', () => {
    expect(normalizeSqlResult({ fields: [{ name: 'nama' }], rows: [{ nama: 'Alya' }] })).toEqual({
      columns: ['nama'],
      data: [['Alya']],
    });
  });

  it('menormalkan DATE menjadi teks ISO untuk check konten', () => {
    expect(normalizeSqlResult({ fields: [{ name: 'tanggal' }], rows: [{ tanggal: new Date('2025-02-03T00:00:00Z') }] })).toEqual({
      columns: ['tanggal'],
      data: [['2025-02-03']],
    });
  });

  it('memilih hasil rows terakhir', () => {
    expect(lastRows([undefined, { columns: ['a'], data: [[1]] }, undefined])).toEqual({ columns: ['a'], data: [[1]] });
  });

  it('memotong tampilan menjadi 200 baris', () => {
    const rows = { columns: ['n'], data: Array.from({ length: 201 }, (_, n) => [n]) };
    expect(visibleRows(rows)).toMatchObject({ truncated: true, rows: { data: expect.any(Array) } });
    expect(visibleRows(rows).rows.data).toHaveLength(200);
  });
});

describe('SQL runtime', () => {
  it('tidak memisahkan semicolon dalam string', () => {
    expect(splitSqlStatements("SELECT 'a;b'; SELECT 2;")).toEqual(["SELECT 'a;b'", 'SELECT 2']);
  });

  it('mengembalikan error database apa adanya', async () => {
    const db = { exec: async () => undefined, query: async () => { throw new Error('syntax error at or near'); } };
    await expect(executeSql(db, { code: 'SELECT', timeoutMs: 10_000 })).resolves.toEqual({ ok: false, error: 'syntax error at or near' });
  });
});
