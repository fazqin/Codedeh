import type { Check, ExerciseDefinition, StdoutCase } from './content-types';
import type { RunResult } from './runners/types';

export interface ValidationResult {
  passed: boolean;
  message: string;
  expected?: unknown;
  actual?: unknown;
}

export interface StdoutCaseResult {
  stdin: string;
  expected: string;
  result: RunResult;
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

function strictEqual(expected: unknown, actual: unknown): boolean {
  if (Array.isArray(expected)) {
    return Array.isArray(actual)
      && expected.length === actual.length
      && expected.every((value, index) => strictEqual(value, actual[index]));
  }

  if (expected !== null && typeof expected === 'object') {
    return actual !== null && typeof actual === 'object'
      && !Array.isArray(actual)
      && Object.keys(expected).length === Object.keys(actual).length
      && Object.entries(expected).every(([key, value]) => key in actual
        && strictEqual(value, (actual as Record<string, unknown>)[key]));
  }

  if (Object.is(expected, actual)) return true;
  return false;
}

function equalValue(expected: unknown, actual: unknown): boolean {
  if (typeof expected === 'number') {
    const expectedNumber = numericValue(expected);
    const actualNumber = numericValue(actual);
    return expectedNumber !== undefined && actualNumber !== undefined
      && Math.abs(expectedNumber - actualNumber) < numericTolerance;
  }

  if (Array.isArray(expected)) {
    return Array.isArray(actual)
      && expected.length === actual.length
      && expected.every((value, index) => equalValue(value, actual[index]));
  }

  if (expected !== null && typeof expected === 'object') {
    return actual !== null && typeof actual === 'object'
      && !Array.isArray(actual)
      && Object.keys(expected).length === Object.keys(actual).length
      && Object.entries(expected).every(([key, value]) => key in actual
        && equalValue(value, (actual as Record<string, unknown>)[key]));
  }

  return Object.is(expected, actual);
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

function rowsEqual(expected: unknown[][], actual: unknown[][], ordered: boolean, minRows?: number): boolean {
  if (minRows !== undefined && actual.length < minRows) return false;
  if (minRows === undefined && expected.length !== actual.length) return false;
  if (minRows !== undefined) return true;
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

function formatStdinLabel(stdin: string): string {
  const normalized = stdin.replace(/\r?\n/g, ' | ').trim();
  const clipped = normalized.length > 40 ? `${normalized.slice(0, 37)}...` : normalized;
  return JSON.stringify(clipped);
}

/** Return the stdin shown to learners and used by Run for an exercise. */
export function exercisePreviewStdin(exercise: Pick<ExerciseDefinition, 'stdin' | 'check'>): string | undefined {
  if (exercise.stdin !== undefined) return exercise.stdin;
  if (exercise.check.type === 'stdout' && exercise.check.cases && exercise.check.cases.length > 0) {
    return exercise.check.cases[0].stdin;
  }
  return undefined;
}

/** Return multi-case stdout test cases when configured on an exercise. */
export function stdoutCheckCases(exercise: Pick<ExerciseDefinition, 'check'>): StdoutCase[] | null {
  if (exercise.check.type === 'stdout' && exercise.check.cases && exercise.check.cases.length > 0) {
    return exercise.check.cases;
  }
  return null;
}

function compareStdout(actualRaw: string | undefined, expectedRaw: string, ignoreCase?: boolean): {
  passed: boolean;
  actual: string;
  expected: string;
} {
  const actual = (actualRaw ?? '').trimEnd();
  const expected = expectedRaw.trimEnd();
  const left = ignoreCase ? actual.toLowerCase() : actual;
  const right = ignoreCase ? expected.toLowerCase() : expected;
  return { passed: left === right, actual, expected };
}

/** Validate multiple stdin/expected runs for an input-based stdout check. */
export function validateStdoutCases(
  caseResults: StdoutCaseResult[],
  ignoreCase?: boolean,
): ValidationResult {
  for (let index = 0; index < caseResults.length; index += 1) {
    const item = caseResults[index];
    const label = `Kasus ${index + 1} (masukan: ${formatStdinLabel(item.stdin)})`;
    if (!item.result.ok) {
      return {
        passed: false,
        message: `${label}: ${item.result.error ?? 'Kode tidak dapat dijalankan.'}`,
        expected: item.expected.trimEnd(),
        actual: item.result.error,
      };
    }
    const comparison = compareStdout(item.result.stdout, item.expected, ignoreCase);
    if (!comparison.passed) {
      return {
        passed: false,
        message: `${label} belum sesuai.`,
        expected: comparison.expected,
        actual: comparison.actual,
      };
    }
  }
  return {
    passed: true,
    message: `Jawaban benar (${caseResults.length} kasus uji lulus).`,
  };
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
    const expectedRaw = check.expected ?? check.cases?.[0]?.expected ?? '';
    const comparison = compareStdout(result.stdout, expectedRaw, check.ignoreCase);
    return {
      passed: comparison.passed,
      message: comparison.passed ? 'Jawaban benar.' : 'Output belum sesuai.',
      expected: comparison.expected,
      actual: comparison.actual,
    };
  }

  if (check.type === 'variable') {
    const actual = result.vars?.[check.name];
    const passed = strictEqual(check.expected, actual);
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
        && rowsEqual(check.expectedRows, actual.data, Boolean(check.ordered), check.minRows),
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
    message: passed ? 'Jawaban benar.' : (result.custom?.message ?? 'Pemeriksaan kustom belum lulus.'),
    expected: true,
    actual: result.custom?.passed ?? false,
  };
}
