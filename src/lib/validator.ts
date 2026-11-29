import type { Check } from './content-types';
import type { RunResult } from './runners/types';

export interface ValidationResult {
  passed: boolean;
  message: string;
  expected?: unknown;
  actual?: unknown;
}

const numericString = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/u;
const numericTolerance = 1e-6;

function numericValue(value: unknown): number | undefined {
  if (typeof value === 'number') return Number.isFinite(value) ? value : undefined;
  if (typeof value === 'bigint') {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : undefined;
  }
  if (typeof value !== 'string' || !numericString.test(value.trim())) return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function json(value: unknown): string | undefined {
  try {
    const result = JSON.stringify(value);
    return result === undefined ? undefined : result;
  } catch {
    return undefined;
  }
}

function equalValue(expected: unknown, actual: unknown, actualRepr?: string): boolean {
  if (typeof expected === 'number') {
    const expectedNumber = numericValue(expected);
    const actualNumber = numericValue(actual);
    return expectedNumber !== undefined && actualNumber !== undefined
      && Math.abs(expectedNumber - actualNumber) < numericTolerance;
  }

  if (Array.isArray(expected)) {
    const passed = Array.isArray(actual)
      && expected.length === actual.length
      && expected.every((value, index) => equalValue(value, actual[index]));
    return passed;
  }

  if (expected !== null && typeof expected === 'object') {
    return actual !== null && typeof actual === 'object'
      && !Array.isArray(actual)
      && Object.keys(expected).length === Object.keys(actual).length
      && Object.entries(expected).every(([key, value]) => key in actual
        && equalValue(value, (actual as Record<string, unknown>)[key]));
  }

  if (Object.is(expected, actual)) return true;
  return json(actual) === undefined && actualRepr !== undefined && actualRepr === String(expected);
}

function safeValue(value: unknown, seen = new WeakSet<object>()): unknown {
  if (typeof value === 'bigint') return `${value}n`;
  if (value !== null && typeof value === 'object') {
    if (seen.has(value)) return '[Circular]';
    seen.add(value);
    if (Array.isArray(value)) return value.map((item) => safeValue(item, seen));
    const result: Record<string, unknown> = {};
    for (const [key, item] of Object.entries(value)) result[key] = safeValue(item, seen);
    return result;
  }
  return value;
}

function safeResult(value: unknown): unknown {
  try {
    JSON.stringify(value);
    return value;
  } catch {
    return safeValue(value);
  }
}

function rowsEqual(expected: unknown[][], actual: unknown[][], ordered: boolean): boolean {
  if (expected.length !== actual.length) return false;
  if (ordered) return expected.every((row, index) => equalValue(row, actual[index]));

  const used = new Set<number>();
  return expected.every((expectedRow) => {
    const index = actual.findIndex((actualRow, candidate) => !used.has(candidate)
      && equalValue(expectedRow, actualRow));
    if (index < 0) return false;
    used.add(index);
    return true;
  });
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
      expected: safeResult(check.expected),
      actual: safeResult(result.varsRepr?.[check.name] ?? actual),
    };
  }

  if (check.type === 'query') {
    const actual = result.rows;
    const passed = Boolean(
      actual
        && equalValue(check.expectedColumns, actual.columns)
        && rowsEqual(check.expectedRows, actual.data, Boolean(check.ordered)),
    );
    return {
      passed,
      message: passed ? 'Jawaban benar.' : 'Hasil query belum sesuai.',
      expected: safeResult({ columns: check.expectedColumns, data: check.expectedRows }),
      actual: safeResult(actual),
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
