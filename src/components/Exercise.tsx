import { useEffect, useRef, useState } from 'react';
import CodeEditor from './CodeEditor';
import MarkdownText from './MarkdownText';
import PixelIcon from './PixelIcon';
import { Badge } from '@/components/ui/8bit/badge';
import { Button } from '@/components/ui/8bit/button';
import { Card, CardContent } from '@/components/ui/8bit/card';
import type { ExerciseDefinition } from '../lib/content-types';
import {
  exercisePreviewStdin,
  stdoutCheckCases,
  type ValidationResult,
} from '../lib/validator';
import { evaluateExercise } from '../lib/exercise-runner';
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
        stdin: exercisePreviewStdin(exercise),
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
    try {
      const { displayResult: result, validation } = await evaluateExercise(
        (request) => getRunner().run(request),
        exercise,
        code,
      );
      applyResult(result);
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
    if (!sql || !visible) {
      return (
        <pre
          aria-live="polite"
          className="min-h-16 overflow-auto whitespace-pre-wrap border-2 border-[var(--pixel-border)] bg-[var(--pixel-terminal)] p-3 font-mono text-sm text-[var(--pixel-text)]"
        >
          {output}
        </pre>
      );
    }
    return (
      <div
        aria-live="polite"
        className="max-h-80 overflow-auto border-2 border-[var(--pixel-border)] bg-[var(--pixel-terminal)] p-3 text-[var(--pixel-text)]"
      >
        <table className="min-w-full text-left text-sm">
          <caption className="sr-only">Hasil query SQL</caption>
          <thead>
            <tr className="bg-[var(--pixel-surface)]">
              {visible.rows.columns.map((column) => (
                <th
                  key={column}
                  scope="col"
                  className="border-b-2 border-[var(--pixel-border)] px-2 py-1 font-semibold text-[var(--pixel-accent-soft)]"
                >
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visible.rows.data.map((row, rowIndex) => (
              <tr key={rowIndex}>
                {row.map((value, columnIndex) => (
                  <td key={columnIndex} className="border-b border-[var(--pixel-border)] px-2 py-1">
                    {renderCell(value)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {visible.truncated && (
          <p className="mt-2 text-sm text-[var(--pixel-muted)]">
            Menampilkan {visible.rows.data.length} dari {totalRows} baris.
          </p>
        )}
      </div>
    );
  }

  const canShowSolution = failures >= failuresBeforeSolution;
  const hasNextHint = hintIndex < exercise.hints.length;
  const previewStdin = exercisePreviewStdin(exercise);
  const cases = stdoutCheckCases(exercise);

  return (
    <section className="px-1.5" aria-labelledby={`${exercise.id}-title`}>
      <Card font="normal" className="bg-[var(--pixel-panel)]">
        <CardContent className="space-y-4 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2
              id={`${exercise.id}-title`}
              className="font-pixel-display text-sm leading-relaxed text-[var(--pixel-text)]"
            >
              Latihan {exercise.id}
            </h2>
            {passed && (
              <div className="px-1.5">
                <Badge className="gap-1 border-[var(--pixel-success)] bg-[var(--pixel-success-surface)] text-[var(--pixel-success-text)]">
                  <PixelIcon name="check" className="size-3.5" />
                  <span>Selesai</span>
                </Badge>
              </div>
            )}
          </div>

          <MarkdownText text={exercise.instruction} />

          {previewStdin !== undefined && (
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p
                  id={`${exercise.id}-input-label`}
                  className="font-pixel-ui text-xs font-semibold tracking-wider text-[var(--pixel-info)] uppercase"
                >
                  Masukan simulasi latihan
                </p>
                {cases && cases.length > 1 && (
                  <span className="font-pixel-ui text-xs text-[var(--pixel-muted)]">
                    Kasus 1 dari {cases.length} (Cek Jawaban menguji semua kasus)
                  </span>
                )}
              </div>
              <pre
                aria-labelledby={`${exercise.id}-input-label`}
                className="overflow-auto whitespace-pre-wrap border-2 border-[var(--pixel-border)] bg-[var(--pixel-terminal)] p-3 font-mono text-sm text-[var(--pixel-text)]"
              >
                {previewStdin}
              </pre>
            </div>
          )}

          <CodeEditor value={code} onChange={setCode} ariaLabel={`Editor ${exercise.id}`} language={sql ? 'sql' : 'python'} />

          <div className="flex flex-wrap gap-3.5 px-1.5 py-1">
            <Button
              type="button"
              variant="rune"
              size="sm"
              onClick={runCode}
              disabled={running}
            >
              <PixelIcon name="run" className="size-4" />
              <span>Run</span>
            </Button>
            <Button type="button" size="sm" onClick={checkAnswer} disabled={running}>
              <PixelIcon name="check" className="size-4" />
              <span>Cek Jawaban</span>
            </Button>
            {running && (
              <Button
                type="button"
                variant="destructive"
                size="sm"
                onClick={stop}
              >
                <PixelIcon name="stop" className="size-4" />
                <span>Stop</span>
              </Button>
            )}
            <Button type="button" variant="secondary" size="sm" onClick={reset} disabled={running}>
              <PixelIcon name="reset" className="size-4" />
              <span>Reset</span>
            </Button>
            {hasNextHint && (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setHintIndex((index) => index + 1)}
                disabled={running}
              >
                <PixelIcon name="hint" className="size-4 text-[var(--pixel-accent-soft)]" />
                <span>Petunjuk</span>
              </Button>
            )}
            {canShowSolution && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setCode(exercise.solution)}
                disabled={running}
              >
                <PixelIcon name="code" className="size-4" />
                <span>Lihat Solusi</span>
              </Button>
            )}
          </div>

          {hintIndex > 0 && (
            <ol className="list-decimal space-y-2 pl-5 text-sm text-[var(--pixel-text-secondary)]">
              {exercise.hints.slice(0, hintIndex).map((hint) => (
                <li key={hint}>
                  <MarkdownText text={hint} compact />
                </li>
              ))}
            </ol>
          )}

          {progressError && (
            <p
              role="alert"
              className="flex items-start gap-2 border-2 border-[var(--pixel-error)] bg-[var(--pixel-error-surface)] p-3 text-sm text-[var(--pixel-error-text)]"
            >
              <PixelIcon name="alert" className="mt-0.5 size-4 text-[var(--pixel-error)]" />
              <span>Progres belum dimuat: {progressError}</span>
            </p>
          )}

          {feedback && (
            <div
              role="status"
              className={
                feedback.passed
                  ? 'border-2 border-[var(--pixel-success)] bg-[var(--pixel-success-surface)] p-3 text-[var(--pixel-success-text)]'
                  : 'border-2 border-[var(--pixel-error)] bg-[var(--pixel-error-surface)] p-3 text-[var(--pixel-error-text)]'
              }
            >
              <div className="flex items-start gap-2">
                <PixelIcon
                  name={feedback.passed ? 'check' : 'alert'}
                  className={`mt-0.5 size-4 ${
                    feedback.passed ? 'text-[var(--pixel-success)]' : 'text-[var(--pixel-error)]'
                  }`}
                />
                <div className="min-w-0 flex-1">
                  <p
                    className={`font-pixel-ui text-xs font-bold tracking-wide uppercase ${
                      feedback.passed ? 'text-[var(--pixel-success)]' : 'text-[var(--pixel-error)]'
                    }`}
                  >
                    {feedback.passed ? 'BENAR' : 'SALAH'}
                  </p>
                  <p className="font-semibold text-[var(--pixel-text)]">{feedback.message}</p>
                </div>
              </div>
              {!feedback.passed && (
                <dl className="mt-2 grid gap-1 text-sm">
                  <dt className="font-pixel-ui text-xs font-semibold text-[var(--pixel-accent-soft)] uppercase">
                    Diharapkan
                  </dt>
                  <dd>
                    <pre className="whitespace-pre-wrap border border-[var(--pixel-border)] bg-[var(--pixel-terminal)] p-2 font-mono text-xs text-[var(--pixel-text)]">
                      {format(feedback.expected)}
                    </pre>
                  </dd>
                  <dt className="font-pixel-ui text-xs font-semibold text-[var(--pixel-accent-soft)] uppercase">
                    Aktual
                  </dt>
                  <dd>
                    <pre className="whitespace-pre-wrap border border-[var(--pixel-border)] bg-[var(--pixel-terminal)] p-2 font-mono text-xs text-[var(--pixel-text)]">
                      {format(feedback.actual)}
                    </pre>
                  </dd>
                </dl>
              )}
            </div>
          )}

          {renderOutput()}

          {failures > 0 && (
            <p className="font-pixel-ui text-xs text-[var(--pixel-muted)]">
              Percobaan gagal: {failures}. Solusi tersedia setelah 3 kali gagal.
            </p>
          )}
        </CardContent>
      </Card>
    </section>
  );
}
