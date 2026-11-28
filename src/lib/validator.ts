import type { Check } from './content-types';
import type { RunResult } from './runners/types';

export interface ValidationResult {
  passed: boolean;
  message: string;
  expected?: unknown;
  actual?: unknown;
}

function json(value: unknown): string | undefined {
  try {
    return JSON.stringify(value);
  } catch {
    return undefined;
  }
}

function equalValue(expected: unknown, actual: unknown, actualRepr?: string): boolean {
  const expectedJson = json(expected);
  const actualJson = json(actual);
  if (expectedJson !== undefined && actualJson !== undefined) {
    return expectedJson === actualJson;
  }
  return actualRepr !== undefined && actualRepr === String(expected);
}

function rowsEqual(expected: unknown[][], actual: unknown[][], ordered: boolean): boolean {
  if (expected.length !== actual.length) return false;
  const left = expected.map((row) => json(row) ?? String(row));
  const right = actual.map((row) => json(row) ?? String(row));
  if (!ordered) {
    left.sort();
    right.sort();
  }
  return left.every((row, index) => row === right[index]);
}

export function validate(check: Check, result: RunResult): ValidationResult {
  if (!result.ok) {
    return {
      passed: false,
      message: result.error ?? 'Kode tidak dapat dijalankan.',
      actual: result.error,
    };
  }

  if (check.type === 'stdout') {
    const actual = (result.stdout ?? '').trimEnd();
    const expected = check.expected.trimEnd();
    const left = check.ignoreCase ? actual.toLowerCase() : actual;
    const right = check.ignoreCase ? expected.toLowerCase() : expected;
    return {
      passed: left === right,
      message: left === right ? 'Jawaban benar.' : 'Output belum sesuai.',
      expected,
      actual,
    };
  }

  if (check.type === 'variable') {
    const actual = result.vars?.[check.name];
    const passed = equalValue(check.expected, actual, result.varsRepr?.[check.name]);
    return {
      passed,
      message: passed ? 'Jawaban benar.' : `Nilai variabel ${check.name} belum sesuai.`,
      expected: check.expected,
      actual: result.varsRepr?.[check.name] ?? actual,
    };
  }

  if (check.type === 'query') {
    const actual = result.rows;
    const passed = Boolean(
      actual &&
        json(check.expectedColumns) === json(actual.columns) &&
        rowsEqual(check.expectedRows, actual.data, Boolean(check.ordered)),
    );
    return {
      passed,
      message: passed ? 'Jawaban benar.' : 'Hasil query belum sesuai.',
      expected: { columns: check.expectedColumns, data: check.expectedRows },
      actual,
    };
  }

  const passed = result.custom?.passed === true;
  return {
    passed,
    message: result.custom?.message ?? (passed ? 'Jawaban benar.' : 'Pemeriksaan kustom belum lulus.'),
    expected: true,
    actual: result.custom?.passed ?? false,
  };
}
