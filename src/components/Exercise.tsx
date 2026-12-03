import { useEffect, useRef, useState } from 'react';
import CodeEditor from './CodeEditor';
import MarkdownText from './MarkdownText';
import type { ExerciseDefinition } from '../lib/content-types';
import { validate, type ValidationResult } from '../lib/validator';
import { PythonRunner, SqlRunner } from '../lib/runners';
import { visibleRows, type SqlRows } from '../lib/sql-results';
import type { Runner } from '../lib/runners/types';
import { loadChapterProgress } from '../lib/progress';

function progressErrorMessage(value: unknown): string {
  return value instanceof Error ? value.message : String(value);
}

const chapterProgressEventsReady = 'codingdeh:chapter-progress-ready';

function publishCode(exerciseId: string, code: string): void {
  window.dispatchEvent(new CustomEvent('codingdeh:code-change', { detail: { exerciseId, code } }));
}

function publishComplete(exerciseId: string): void {
  window.dispatchEvent(new CustomEvent('codingdeh:exercise-complete', { detail: { exerciseId } }));
}

function requestProgressReplay(exerciseId: string, code: string, passed: boolean): void {
  const publish = () => {
    publishCode(exerciseId, code);
    if (passed) publishComplete(exerciseId);
  };
  if ((window as Window & { __codingdehChapterProgressReady?: boolean }).__codingdehChapterProgressReady) publish();
  else window.addEventListener(chapterProgressEventsReady, publish, { once: true });
}

interface Props {
  exercise: ExerciseDefinition;
  course: string;
  chapter: string;
  runner?: Runner;
}

const failuresBeforeSolution = 3;

function format(value: unknown): string {
  if (typeof value === 'string') return value;
  try {
    return JSON.stringify(value, (_, item) => typeof item === 'bigint' ? `${item}n` : item, 2) ?? String(value);
  } catch {
    return String(value);
  }
}

export default function Exercise({ exercise, course, chapter, runner }: Props) {
  const [code, setCode] = useState(exercise.starter);
  const [output, setOutput] = useState('');
  const [rows, setRows] = useState<SqlRows | null>(null);
  const [feedback, setFeedback] = useState<ValidationResult | null>(null);
  const [failures, setFailures] = useState(0);
  const [passed, setPassed] = useState(false);
  const [hintIndex, setHintIndex] = useState(0);
  const [running, setRunning] = useState(false);
  const [progressError, setProgressError] = useState('');
  const runnerRef = useRef<Runner | null>(runner ?? null);
  const hydratedRef = useRef(false);
  const sql = course === 'sql';

  useEffect(() => {
    if (!hydratedRef.current) return;
    publishCode(exercise.id, code);
  }, [code, exercise.id]);

  useEffect(() => {
    loadChapterProgress(course, chapter, [exercise.id]).then(({ savedCode, completedExercises }) => {
      setProgressError('');
      const restoredCode = typeof savedCode[exercise.id] === 'string' ? savedCode[exercise.id] : code;
      const restoredPassed = completedExercises.includes(exercise.id);
      if (restoredCode !== code) setCode(restoredCode);
      if (restoredPassed) setPassed(true);
      hydratedRef.current = true;
      requestProgressReplay(exercise.id, restoredCode, restoredPassed);
    }).catch((value) => {
      setProgressError(progressErrorMessage(value));
      hydratedRef.current = true;
      requestProgressReplay(exercise.id, code, passed);
    });
  }, [chapter, course, exercise.id]);

  useEffect(() => () => runnerRef.current?.stop(), []);

  function getRunner(): Runner {
    runnerRef.current ??= runner ?? (sql ? new SqlRunner() : new PythonRunner());
    return runnerRef.current;
  }

  function applyResult(result: Awaited<ReturnType<Runner['run']>>): void {
    if (sql) {
      setRows(result.rows ?? null);
      setOutput(result.ok ? '' : (result.error ?? 'Terjadi kesalahan.'));
    } else {
      setRows(null);
      setOutput(result.ok ? (result.stdout || '(tidak ada output)') : (result.error ?? 'Terjadi kesalahan.'));
    }
  }

  async function runCode() {
    setRunning(true);
    setFeedback(null);
    setRows(null);
    try {
      const result = await getRunner().run({
        code,
        stdin: exercise.stdin,
        setupSql: exercise.setupSql,
        timeoutMs: 10_000,
      });
      applyResult(result);
    } catch (error) {
      setOutput(error instanceof Error ? error.message : String(error));
    } finally {
      setRunning(false);
    }
  }

  async function checkAnswer() {
    setRunning(true);
    setFeedback(null);
    const check = exercise.check;
    try {
      const result = await getRunner().run({
        code,
        stdin: exercise.stdin,
        setupSql: exercise.setupSql,
        timeoutMs: 10_000,
        inspectVars: check.type === 'variable' ? [check.name] : undefined,
        customCheck: check.type === 'custom' ? check.code : undefined,
      });
      applyResult(result);
      const validation = validate(check, result);
      setFeedback(validation);
      if (validation.passed) {
        setPassed(true);
        publishComplete(exercise.id);
      } else setFailures((count) => count + 1);
    } catch (error) {
      const validation: ValidationResult = {
        passed: false,
        message: error instanceof Error ? error.message : String(error),
        actual: error,
      };
      setOutput(validation.message);
      setRows(null);
      setFeedback(validation);
      setFailures((count) => count + 1);
    } finally {
      setRunning(false);
    }
  }

  function stop() {
    runnerRef.current?.stop();
    setRunning(false);
  }

  function reset() {
    runnerRef.current?.stop();
    setCode(exercise.starter);
    setOutput('');
    setRows(null);
    setFeedback(null);
    setFailures(0);
    setPassed(false);
    setHintIndex(0);
    setRunning(false);
    publishCode(exercise.id, exercise.starter);
  }

  const visible = rows ? visibleRows(rows) : undefined;
  const totalRows = rows?.data.length ?? 0;

  function renderCell(value: unknown): string {
    return value === null ? 'NULL' : String(value);
  }

  function renderOutput() {
    if (!sql || !visible) return <pre aria-live="polite" className="min-h-16 overflow-auto whitespace-pre-wrap rounded bg-slate-900 p-3 text-slate-100">{output}</pre>;
    return <div aria-live="polite" className="max-h-80 overflow-auto rounded bg-slate-900 p-3 text-slate-100">
      <table className="min-w-full text-left text-sm">
        <caption className="sr-only">Hasil query SQL</caption>
        <thead><tr>{visible.rows.columns.map((column) => <th key={column} scope="col" className="border-b border-slate-600 px-2 py-1">{column}</th>)}</tr></thead>
        <tbody>{visible.rows.data.map((row, rowIndex) => <tr key={rowIndex}>{row.map((value, columnIndex) => <td key={columnIndex} className="border-b border-slate-700 px-2 py-1">{renderCell(value)}</td>)}</tr>)}</tbody>
      </table>
      {visible.truncated && <p className="mt-2 text-sm">Menampilkan {visible.rows.data.length} dari {totalRows} baris.</p>}
    </div>;
  }

  const canShowSolution = failures >= failuresBeforeSolution;
  const hasNextHint = hintIndex < exercise.hints.length;

  return (
    <section className="space-y-3 rounded border border-slate-200 p-4" aria-labelledby={`${exercise.id}-title`}>
      <h2 id={`${exercise.id}-title`} className="text-xl font-semibold">Latihan {exercise.id} {passed && <span aria-label="Selesai">✓</span>}</h2>
      <MarkdownText text={exercise.instruction} />
      {exercise.stdin !== undefined && <div>
        <p id={`${exercise.id}-input-label`} className="font-semibold">Masukan simulasi latihan</p>
        <pre aria-labelledby={`${exercise.id}-input-label`} className="overflow-auto whitespace-pre-wrap rounded bg-slate-100 p-3">{exercise.stdin}</pre>
      </div>}
      <CodeEditor value={code} onChange={setCode} ariaLabel={`Editor ${exercise.id}`} language={sql ? 'sql' : 'python'} />
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={runCode} disabled={running} className="rounded border border-blue-700 px-4 py-2 font-semibold text-blue-700 disabled:opacity-50">Run</button>
        <button type="button" onClick={checkAnswer} disabled={running} className="rounded bg-blue-700 px-4 py-2 font-semibold text-white disabled:opacity-50">Cek Jawaban</button>
        {running && <button type="button" onClick={stop} className="rounded border border-red-700 px-4 py-2 text-red-700">Stop</button>}
        <button type="button" onClick={reset} disabled={running} className="rounded border border-slate-400 px-4 py-2 disabled:opacity-50">Reset</button>
        {hasNextHint && <button type="button" onClick={() => setHintIndex((index) => index + 1)} disabled={running} className="rounded border border-slate-400 px-4 py-2">Petunjuk</button>}
        {canShowSolution && <button type="button" onClick={() => setCode(exercise.solution)} disabled={running} className="rounded border border-slate-400 px-4 py-2">Lihat Solusi</button>}
      </div>
      {hintIndex > 0 && <ol className="list-decimal space-y-2 pl-5">{exercise.hints.slice(0, hintIndex).map((hint) => <li key={hint}><MarkdownText text={hint} compact /></li>)}</ol>}
      {progressError && <p role="alert" className="rounded bg-red-100 p-3 text-red-800">Progres belum dimuat: {progressError}</p>}
      {feedback && <div role="status" className={feedback.passed ? 'rounded bg-green-100 p-3 text-green-900' : 'rounded bg-amber-100 p-3 text-amber-900'}>
        <p className="font-semibold">{feedback.message}</p>
        {!feedback.passed && <dl className="mt-2 grid gap-1 text-sm"><dt className="font-semibold">Diharapkan</dt><dd><pre className="whitespace-pre-wrap">{format(feedback.expected)}</pre></dd><dt className="font-semibold">Aktual</dt><dd><pre className="whitespace-pre-wrap">{format(feedback.actual)}</pre></dd></dl>}
      </div>}
      {renderOutput()}
      {failures > 0 && <p className="text-sm text-slate-600">Percobaan gagal: {failures}. Solusi tersedia setelah 3 kali gagal.</p>}
    </section>
  );
}
