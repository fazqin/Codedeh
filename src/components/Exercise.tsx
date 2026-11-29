import { useEffect, useRef, useState } from 'react';
import CodeEditor from './CodeEditor';
import type { ExerciseDefinition } from '../lib/content-types';
import { validate, type ValidationResult } from '../lib/validator';
import { PythonRunner } from '../lib/runners';
import type { Runner } from '../lib/runners/types';

interface Props {
  exercise: ExerciseDefinition;
  runner?: Runner;
}

const failuresBeforeSolution = 3;

function format(value: unknown): string {
  if (typeof value === 'string') return value;
  try {
    return JSON.stringify(value, null, 2) ?? String(value);
  } catch {
    return String(value);
  }
}

export default function Exercise({ exercise, runner }: Props) {
  const storageKey = `codingdeh:exercise:${exercise.id}`;
  const [code, setCode] = useState(exercise.starter);
  const [output, setOutput] = useState('');
  const [feedback, setFeedback] = useState<ValidationResult | null>(null);
  const [failures, setFailures] = useState(0);
  const [passed, setPassed] = useState(false);
  const [hintIndex, setHintIndex] = useState(0);
  const [running, setRunning] = useState(false);
  const runnerRef = useRef<Runner | null>(runner ?? null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const state = JSON.parse(saved) as { code?: string; failures?: number; passed?: boolean };
        if (typeof state.code === 'string') setCode(state.code);
        if (typeof state.failures === 'number') setFailures(state.failures);
        if (typeof state.passed === 'boolean') setPassed(state.passed);
      }
    } catch {
      // Progres lokal boleh hilang bila storage browser tidak tersedia.
    }
  }, [storageKey]);

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify({ code, failures, passed }));
    } catch {
      // Editor tetap dapat dipakai tanpa localStorage.
    }
  }, [code, failures, passed, storageKey]);

  useEffect(() => () => runnerRef.current?.stop(), []);

  async function runCode() {
    runnerRef.current ??= new PythonRunner();
    setRunning(true);
    setFeedback(null);
    try {
      const result = await runnerRef.current.run({
        code,
        stdin: exercise.stdin,
        setupSql: exercise.setupSql,
        timeoutMs: 10_000,
      });
      setOutput(result.ok ? (result.stdout || '(tidak ada output)') : (result.error ?? 'Terjadi kesalahan.'));
    } catch (error) {
      setOutput(error instanceof Error ? error.message : String(error));
    } finally {
      setRunning(false);
    }
  }

  async function checkAnswer() {
    runnerRef.current ??= new PythonRunner();
    setRunning(true);
    setFeedback(null);
    const check = exercise.check;
    try {
      const result = await runnerRef.current.run({
        code,
        stdin: exercise.stdin,
        setupSql: exercise.setupSql,
        timeoutMs: 10_000,
        inspectVars: check.type === 'variable' ? [check.name] : undefined,
        customCheck: check.type === 'custom' ? check.code : undefined,
      });
      setOutput(result.stdout || result.error || '(tidak ada output)');
      const validation = validate(check, result);
      setFeedback(validation);
      if (validation.passed) setPassed(true);
      else setFailures((count) => count + 1);
    } catch (error) {
      const validation: ValidationResult = {
        passed: false,
        message: error instanceof Error ? error.message : String(error),
        actual: error,
      };
      setOutput(validation.message);
      setFeedback(validation);
      setFailures((count) => count + 1);
    } finally {
      setRunning(false);
    }
  }

  function reset() {
    setCode(exercise.starter);
    setOutput('');
    setFeedback(null);
    setFailures(0);
    setPassed(false);
    setHintIndex(0);
  }

  const canShowSolution = failures >= failuresBeforeSolution;
  const hasNextHint = hintIndex < exercise.hints.length;

  return (
    <section className="space-y-3 rounded border border-slate-200 p-4" aria-labelledby={`${exercise.id}-title`}>
      <h2 id={`${exercise.id}-title`} className="text-xl font-semibold">Latihan {exercise.id} {passed && <span aria-label="Selesai">✓</span>}</h2>
      <p>{exercise.instruction}</p>
      <CodeEditor value={code} onChange={setCode} ariaLabel={`Editor ${exercise.id}`} />
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={runCode} disabled={running} className="rounded border border-blue-700 px-4 py-2 font-semibold text-blue-700 disabled:opacity-50">Run</button>
        <button type="button" onClick={checkAnswer} disabled={running} className="rounded bg-blue-700 px-4 py-2 font-semibold text-white disabled:opacity-50">Cek Jawaban</button>
        <button type="button" onClick={reset} disabled={running} className="rounded border border-slate-400 px-4 py-2 disabled:opacity-50">Reset</button>
        {hasNextHint && <button type="button" onClick={() => setHintIndex((index) => index + 1)} disabled={running} className="rounded border border-slate-400 px-4 py-2">Petunjuk</button>}
        {canShowSolution && <button type="button" onClick={() => setCode(exercise.solution)} disabled={running} className="rounded border border-slate-400 px-4 py-2">Lihat Solusi</button>}
      </div>
      {hintIndex > 0 && <ol className="list-decimal pl-5">{exercise.hints.slice(0, hintIndex).map((hint) => <li key={hint}>{hint}</li>)}</ol>}
      {feedback && <div role="status" className={feedback.passed ? 'rounded bg-green-100 p-3 text-green-900' : 'rounded bg-amber-100 p-3 text-amber-900'}>
        <p className="font-semibold">{feedback.message}</p>
        {!feedback.passed && <dl className="mt-2 grid gap-1 text-sm"><dt className="font-semibold">Diharapkan</dt><dd><pre className="whitespace-pre-wrap">{format(feedback.expected)}</pre></dd><dt className="font-semibold">Aktual</dt><dd><pre className="whitespace-pre-wrap">{format(feedback.actual)}</pre></dd></dl>}
      </div>}
      <pre aria-live="polite" className="min-h-16 overflow-auto whitespace-pre-wrap rounded bg-slate-900 p-3 text-slate-100">{output}</pre>
      {failures > 0 && <p className="text-sm text-slate-600">Percobaan gagal: {failures}. Solusi tersedia setelah 3 kali gagal.</p>}
    </section>
  );
}
