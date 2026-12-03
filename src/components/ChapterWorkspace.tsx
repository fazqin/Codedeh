import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import CodeEditor from './CodeEditor';
import TerminalPanel from './TerminalPanel';
import MarkdownText from './MarkdownText';
import type { ExerciseDefinition } from '../lib/content-types';
import {
  buildChapterSteps,
  clampStep,
  courseNavigation,
  nextButtonAction,
  stepStatusLabel,
  type ChapterSummary,
} from '../lib/chapter-navigation';
import { validate, type ValidationResult } from '../lib/validator';
import { PythonRunner, SqlRunner } from '../lib/runners';
import type { Runner } from '../lib/runners/types';
import type { SqlRows } from '../lib/sql-results';
import {
  loadChapterProgress,
  loadNavigationProgress,
  markExerciseComplete,
  saveCode,
  saveLastPosition,
} from '../lib/progress';

interface ExerciseState {
  code: string;
  output: string;
  rows: SqlRows | null;
  hasRun: boolean;
  feedback: ValidationResult | null;
  failures: number;
  hintIndex: number;
}

interface Props {
  course: 'python' | 'sql' | 'javascript';
  chapterSlug: string;
  chapterTitle: string;
  chapterNumber: number;
  exercises: ExerciseDefinition[];
  allChapters: ChapterSummary[];
  runner?: Runner;
  children?: ReactNode;
}

const FAILURES_BEFORE_SOLUTION = 3;
const SAVE_DEBOUNCE_MS = 1500;

function errorMessage(value: unknown): string {
  return value instanceof Error ? value.message : String(value);
}

function initialExerciseStates(exercises: ExerciseDefinition[]): Record<string, ExerciseState> {
  return Object.fromEntries(
    exercises.map((exercise) => [
      exercise.id,
      {
        code: exercise.starter,
        output: '',
        rows: null,
        hasRun: false,
        feedback: null,
        failures: 0,
        hintIndex: 0,
      },
    ]),
  );
}

/** Two-panel interactive workspace for a single chapter (Materi + sequential exercises). */
export default function ChapterWorkspace({
  course,
  chapterSlug,
  chapterTitle,
  chapterNumber,
  exercises,
  allChapters,
  runner,
  children,
}: Props) {
  const sql = course === 'sql';
  const steps = useMemo(() => buildChapterSteps(exercises), [exercises]);
  const { courseChapters, prevChapter, nextChapter } = useMemo(
    () => courseNavigation(allChapters, course, chapterSlug),
    [allChapters, course, chapterSlug],
  );

  const [step, setStep] = useState(0);
  const [mobileTab, setMobileTab] = useState<'content' | 'code'>('content');
  const [chapterMenuOpen, setChapterMenuOpen] = useState(false);
  const [states, setStates] = useState<Record<string, ExerciseState>>(() => initialExerciseStates(exercises));
  const [completedIds, setCompletedIds] = useState<Set<string>>(() => new Set());
  const [completedChapters, setCompletedChapters] = useState<Set<string>>(() => new Set());
  const [running, setRunning] = useState(false);
  const [progressError, setProgressError] = useState('');

  const runnerRef = useRef<Runner | null>(runner ?? null);
  const hydratedRef = useRef(false);
  const timersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  const activeExercise = step > 0 ? exercises[step - 1] : undefined;
  const activeState = activeExercise ? states[activeExercise.id] : undefined;
  const allExerciseIds = useMemo(() => exercises.map((item) => item.id), [exercises]);

  useEffect(() => {
    saveLastPosition(course, chapterSlug).catch((value) => setProgressError(errorMessage(value)));
  }, [course, chapterSlug]);

  useEffect(() => {
    let active = true;
    loadChapterProgress(course, chapterSlug, allExerciseIds)
      .then(({ savedCode, completedExercises }) => {
        if (!active) return;
        setProgressError('');
        setStates((prev) => {
          const next = { ...prev };
          for (const exercise of exercises) {
            const restored = savedCode[exercise.id];
            if (typeof restored === 'string' && next[exercise.id]) {
              next[exercise.id] = { ...next[exercise.id], code: restored };
            }
          }
          return next;
        });
        setCompletedIds(new Set(completedExercises));
        hydratedRef.current = true;
      })
      .catch((value) => {
        if (!active) return;
        setProgressError(errorMessage(value));
        hydratedRef.current = true;
      });

    loadNavigationProgress()
      .then(({ completed }) => {
        if (!active) return;
        setCompletedChapters(new Set(completed.map((row) => `${row.course}/${row.chapter}`)));
      })
      .catch(() => {
        // Non-critical for drawer badges; chapter progress error is already surfaced.
      });

    return () => {
      active = false;
    };
  }, [allExerciseIds, chapterSlug, course, exercises]);

  useEffect(() => {
    return () => {
      runnerRef.current?.stop();
      timersRef.current.forEach(clearTimeout);
    };
  }, []);

  function getRunner(): Runner {
    runnerRef.current ??= runner ?? (sql ? new SqlRunner() : new PythonRunner());
    return runnerRef.current;
  }

  function scheduleSave(exerciseId: string, code: string): void {
    const existing = timersRef.current.get(exerciseId);
    if (existing) clearTimeout(existing);
    timersRef.current.set(
      exerciseId,
      setTimeout(() => {
        saveCode(exerciseId, code)
          .then(() => setProgressError(''))
          .catch((value) => setProgressError(`Progres belum tersimpan: ${errorMessage(value)}`));
        timersRef.current.delete(exerciseId);
      }, SAVE_DEBOUNCE_MS),
    );
  }

  function flushSave(exerciseId: string, code: string): void {
    const existing = timersRef.current.get(exerciseId);
    if (existing) {
      clearTimeout(existing);
      timersRef.current.delete(exerciseId);
      saveCode(exerciseId, code).catch((value) =>
        setProgressError(`Progres belum tersimpan: ${errorMessage(value)}`),
      );
    }
  }

  function updateExerciseState(exerciseId: string, updater: (prev: ExerciseState) => ExerciseState): void {
    setStates((prev) => {
      const current = prev[exerciseId];
      if (!current) return prev;
      return { ...prev, [exerciseId]: updater(current) };
    });
  }

  function handleCodeChange(newCode: string): void {
    if (!activeExercise) return;
    const exerciseId = activeExercise.id;
    updateExerciseState(exerciseId, (prev) => ({ ...prev, code: newCode }));
    if (hydratedRef.current) scheduleSave(exerciseId, newCode);
  }

  async function runCode(): Promise<void> {
    if (!activeExercise || !activeState) return;
    const exerciseId = activeExercise.id;
    setRunning(true);
    updateExerciseState(exerciseId, (prev) => ({
      ...prev,
      feedback: null,
      rows: null,
      hasRun: true,
    }));
    try {
      const result = await getRunner().run({
        code: activeState.code,
        stdin: activeExercise.stdin,
        setupSql: activeExercise.setupSql,
        timeoutMs: 10_000,
      });
      updateExerciseState(exerciseId, (prev) => ({
        ...prev,
        rows: sql ? (result.rows ?? null) : null,
        output: sql
          ? result.ok
            ? ''
            : (result.error ?? 'Terjadi kesalahan.')
          : result.ok
            ? (result.stdout || '(tidak ada output)')
            : (result.error ?? 'Terjadi kesalahan.'),
      }));
    } catch (error) {
      updateExerciseState(exerciseId, (prev) => ({
        ...prev,
        rows: null,
        output: errorMessage(error),
      }));
    } finally {
      setRunning(false);
    }
  }

  async function checkAnswer(): Promise<void> {
    if (!activeExercise || !activeState) return;
    const exerciseId = activeExercise.id;
    const check = activeExercise.check;
    flushSave(exerciseId, activeState.code);
    setRunning(true);
    updateExerciseState(exerciseId, (prev) => ({
      ...prev,
      feedback: null,
      hasRun: true,
    }));
    try {
      const result = await getRunner().run({
        code: activeState.code,
        stdin: activeExercise.stdin,
        setupSql: activeExercise.setupSql,
        timeoutMs: 10_000,
        inspectVars: check.type === 'variable' ? [check.name] : undefined,
        customCheck: check.type === 'custom' ? check.code : undefined,
      });
      const validation = validate(check, result);
      updateExerciseState(exerciseId, (prev) => ({
        ...prev,
        rows: sql ? (result.rows ?? null) : null,
        output: sql
          ? result.ok
            ? ''
            : (result.error ?? 'Terjadi kesalahan.')
          : result.ok
            ? (result.stdout || '(tidak ada output)')
            : (result.error ?? 'Terjadi kesalahan.'),
        feedback: validation,
        failures: validation.passed ? prev.failures : prev.failures + 1,
      }));
      if (validation.passed) {
        setCompletedIds((prev) => new Set(prev).add(exerciseId));
        markExerciseComplete(course, chapterSlug, exerciseId, allExerciseIds).catch((value) =>
          setProgressError(`Progres belum tersimpan: ${errorMessage(value)}`),
        );
      }
    } catch (error) {
      const validation: ValidationResult = {
        passed: false,
        message: errorMessage(error),
        actual: error,
      };
      updateExerciseState(exerciseId, (prev) => ({
        ...prev,
        rows: null,
        output: validation.message,
        feedback: validation,
        failures: prev.failures + 1,
      }));
    } finally {
      setRunning(false);
    }
  }

  function stopExecution(): void {
    runnerRef.current?.stop();
    setRunning(false);
  }

  function resetExercise(): void {
    if (!activeExercise) return;
    const exerciseId = activeExercise.id;
    runnerRef.current?.stop();
    setRunning(false);
    updateExerciseState(exerciseId, () => ({
      code: activeExercise.starter,
      output: '',
      rows: null,
      hasRun: false,
      feedback: null,
      failures: 0,
      hintIndex: 0,
    }));
    if (hydratedRef.current) scheduleSave(exerciseId, activeExercise.starter);
  }

  function showNextHint(): void {
    if (!activeExercise || !activeState) return;
    if (activeState.hintIndex >= activeExercise.hints.length) return;
    updateExerciseState(activeExercise.id, (prev) => ({
      ...prev,
      hintIndex: prev.hintIndex + 1,
    }));
    setMobileTab('content');
  }

  function revealSolution(): void {
    if (!activeExercise || !activeState || activeState.failures < FAILURES_BEFORE_SOLUTION) return;
    updateExerciseState(activeExercise.id, (prev) => ({
      ...prev,
      code: activeExercise.solution,
    }));
    if (hydratedRef.current) scheduleSave(activeExercise.id, activeExercise.solution);
  }

  function goToStep(target: number): void {
    if (running) stopExecution();
    setStep(clampStep(target, steps.length));
    setChapterMenuOpen(false);
  }

  const nextAction = nextButtonAction(step, steps.length, nextChapter);
  const canShowSolution = Boolean(activeState && activeState.failures >= FAILURES_BEFORE_SOLUTION);
  const hasNextHint = Boolean(activeExercise && activeState && activeState.hintIndex < activeExercise.hints.length);

  return (
    <div className="flex min-h-0 flex-1 flex-col bg-white">
      {/* Mobile tabs (< 1024px) */}
      <div className="flex shrink-0 border-b border-slate-200 bg-slate-50 px-3 pt-2 lg:hidden" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={mobileTab === 'content'}
          onClick={() => setMobileTab('content')}
          className={`rounded-t border-b-2 px-4 py-2 text-sm font-semibold ${
            mobileTab === 'content'
              ? 'border-blue-700 bg-white text-blue-700'
              : 'border-transparent text-slate-600'
          }`}
        >
          Materi/Tugas
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mobileTab === 'code'}
          onClick={() => setMobileTab('code')}
          className={`rounded-t border-b-2 px-4 py-2 text-sm font-semibold ${
            mobileTab === 'code'
              ? 'border-blue-700 bg-white text-blue-700'
              : 'border-transparent text-slate-600'
          }`}
        >
          Kode
        </button>
      </div>

      {/* Main two-column workspace */}
      <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-2">
        {/* LEFT PANEL */}
        <section
          aria-label="Materi dan Tugas"
          className={`min-h-0 overflow-y-auto border-slate-200 p-5 lg:block lg:border-r lg:p-6 ${
            mobileTab === 'content' ? 'block' : 'hidden'
          }`}
        >
          <div className="mx-auto max-w-2xl space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
              <div>
                <p className="text-xs font-semibold tracking-wide text-blue-700 uppercase">
                  {course.toUpperCase()} · Bab {chapterNumber}
                </p>
                <h1 className="text-xl font-bold text-slate-900">{chapterTitle}</h1>
              </div>
              {activeExercise && completedIds.has(activeExercise.id) && (
                <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-800">
                  ✓ Selesai
                </span>
              )}
            </div>

            {progressError && (
              <p role="alert" className="rounded border border-red-200 bg-red-50 p-3 text-sm text-red-800">
                {progressError}
              </p>
            )}

            {step === 0 ? (
              <div className="space-y-5">
                <article className="mdx-content">{children}</article>
                {exercises.length > 0 && (
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
                    <p className="font-semibold text-slate-900">Siap mencoba latihan?</p>
                    <p className="mt-1">
                      Bab ini memiliki {exercises.length} latihan interaktif. Klik <strong>Lanjut</strong> untuk masuk ke Latihan 1.
                    </p>
                  </div>
                )}
              </div>
            ) : (
              activeExercise &&
              activeState && (
                <div className="space-y-4">
                  <div className="rounded-lg border border-blue-200 bg-blue-50/70 p-4">
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <span className="rounded bg-blue-700 px-2 py-0.5 text-xs font-semibold text-white uppercase">
                        Tugas
                      </span>
                      <span className="font-mono text-xs text-slate-600">{activeExercise.id}</span>
                    </div>
                    <div className="text-base text-slate-900">
                      <MarkdownText text={activeExercise.instruction} />
                    </div>
                  </div>

                  {activeExercise.stdin !== undefined && (
                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
                      <p id={`${activeExercise.id}-input-label`} className="text-xs font-semibold tracking-wide text-slate-600 uppercase">
                        Masukan simulasi latihan
                      </p>
                      <pre
                        aria-labelledby={`${activeExercise.id}-input-label`}
                        className="mt-1.5 overflow-x-auto whitespace-pre-wrap rounded border border-slate-200 bg-white px-3 py-2 font-mono text-sm text-slate-900"
                      >
                        {activeExercise.stdin}
                      </pre>
                    </div>
                  )}

                  {activeExercise.hints.length > 0 && (
                    <div className="space-y-2 rounded-lg border border-slate-200 p-4">
                      <div className="flex items-center justify-between gap-2">
                        <h2 className="text-sm font-semibold text-slate-800">
                          Petunjuk ({activeState.hintIndex}/{activeExercise.hints.length})
                        </h2>
                        {hasNextHint && (
                          <button
                            type="button"
                            onClick={showNextHint}
                            className="rounded border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                          >
                            Buka petunjuk
                          </button>
                        )}
                      </div>
                      {activeState.hintIndex === 0 ? (
                        <p className="text-sm text-slate-500">
                          Klik tombol <strong>Petunjuk</strong> bila butuh arahan bertahap.
                        </p>
                      ) : (
                        <ol className="list-decimal space-y-2 pl-5 text-sm text-slate-700">
                          {activeExercise.hints.slice(0, activeState.hintIndex).map((hint) => (
                            <li key={hint}>
                              <MarkdownText text={hint} compact />
                            </li>
                          ))}
                        </ol>
                      )}
                    </div>
                  )}
                </div>
              )
            )}
          </div>
        </section>

        {/* RIGHT PANEL */}
        <section
          aria-label="Editor dan Terminal"
          className={`min-h-0 flex-col gap-3 bg-slate-50 p-4 lg:flex ${
            mobileTab === 'code' ? 'flex' : 'hidden'
          }`}
        >
          {step === 0 ? (
            <>
              <div className="min-h-0 flex-1">
                <CodeEditor
                  value={
                    sql
                      ? '-- Baca materi di panel kiri, lalu klik Lanjut untuk mulai Latihan 1.\n'
                      : '# Baca materi di panel kiri, lalu klik Lanjut untuk mulai Latihan 1.\n'
                  }
                  onChange={() => {}}
                  ariaLabel="Pratinjau editor"
                  language={sql ? 'sql' : 'python'}
                  fillHeight
                  readOnly
                />
              </div>
              <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-600">
                <span>Langkah aktif: Materi pengantar</span>
                {exercises.length > 0 && (
                  <button
                    type="button"
                    onClick={() => goToStep(1)}
                    className="rounded bg-blue-700 px-3 py-1.5 text-sm font-semibold text-white hover:bg-blue-800"
                  >
                    Mulai Latihan 1
                  </button>
                )}
              </div>
              <div className="flex h-52 shrink-0 flex-col lg:h-60">
                <TerminalPanel sql={sql} running={false} hasRun={false} output="" rows={null} />
              </div>
            </>
          ) : (
            activeExercise &&
            activeState && (
              <>
                <div className="min-h-0 flex-1">
                  <CodeEditor
                    value={activeState.code}
                    onChange={handleCodeChange}
                    ariaLabel={`Editor ${activeExercise.id}`}
                    language={sql ? 'sql' : 'python'}
                    fillHeight
                  />
                </div>

                {/* Toolbar */}
                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={runCode}
                    disabled={running}
                    className="rounded border border-blue-700 bg-white px-3.5 py-1.5 text-sm font-semibold text-blue-700 hover:bg-blue-50 disabled:opacity-50"
                  >
                    Run
                  </button>
                  <button
                    type="button"
                    onClick={checkAnswer}
                    disabled={running}
                    className="rounded bg-blue-700 px-3.5 py-1.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
                  >
                    Cek Jawaban
                  </button>
                  {running && (
                    <button
                      type="button"
                      onClick={stopExecution}
                      className="rounded border border-red-700 bg-white px-3 py-1.5 text-sm font-semibold text-red-700 hover:bg-red-50"
                    >
                      Stop
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={resetExercise}
                    disabled={running}
                    className="rounded border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                  >
                    Reset
                  </button>
                  {hasNextHint && (
                    <button
                      type="button"
                      onClick={showNextHint}
                      disabled={running}
                      className="rounded border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                    >
                      Petunjuk
                    </button>
                  )}
                  {canShowSolution && (
                    <button
                      type="button"
                      onClick={revealSolution}
                      disabled={running}
                      className="rounded border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                    >
                      Lihat Solusi
                    </button>
                  )}
                  {activeState.failures > 0 && activeState.failures < FAILURES_BEFORE_SOLUTION && (
                    <span className="ml-auto text-xs text-slate-600">
                      Gagal {activeState.failures}/{FAILURES_BEFORE_SOLUTION} untuk buka solusi
                    </span>
                  )}
                </div>

                {/* Terminal */}
                <div className="flex h-52 shrink-0 flex-col lg:h-60">
                  <TerminalPanel
                    sql={sql}
                    running={running}
                    hasRun={activeState.hasRun}
                    output={activeState.output}
                    rows={activeState.rows}
                    feedback={activeState.feedback}
                  />
                </div>
              </>
            )
          )}
        </section>
      </div>

      {/* Fixed Bottom Bar */}
      <footer className="relative shrink-0 border-t border-slate-200 bg-white px-4 py-2.5">
        {chapterMenuOpen && (
          <div
            role="dialog"
            aria-label="Daftar bab"
            className="absolute bottom-full left-4 z-20 mb-2 max-h-80 w-80 overflow-y-auto rounded-lg border border-slate-200 bg-white p-3 shadow-lg"
          >
            <div className="mb-2 flex items-center justify-between border-b border-slate-100 pb-2">
              <span className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                Daftar Bab {course.toUpperCase()}
              </span>
              <button
                type="button"
                onClick={() => setChapterMenuOpen(false)}
                className="text-xs text-slate-500 hover:text-slate-800"
              >
                Tutup
              </button>
            </div>
            <ul className="space-y-1 text-sm">
              {courseChapters.map((item) => {
                const isCurrent = item.slug === chapterSlug;
                const isDone = completedChapters.has(`${item.course}/${item.slug}`);
                return (
                  <li key={item.slug}>
                    <a
                      href={`/${item.course}/${item.slug}`}
                      className={`flex items-center justify-between rounded px-2.5 py-1.5 ${
                        isCurrent
                          ? 'bg-blue-50 font-semibold text-blue-800'
                          : 'text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <span className="truncate">
                        {item.chapter}. {item.title}
                      </span>
                      {isDone && <span aria-label="Selesai" className="ml-2 text-emerald-700">✓</span>}
                    </a>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Left: Chapter drawer toggle + chapter name */}
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setChapterMenuOpen((open) => !open)}
              aria-expanded={chapterMenuOpen}
              className="shrink-0 rounded border border-slate-300 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Daftar bab
            </button>
            <span className="hidden truncate text-sm font-medium text-slate-800 sm:inline">
              {chapterTitle}
            </span>
          </div>

          {/* Center: Step indicators with checkmarks */}
          <nav aria-label="Langkah bab" className="flex items-center gap-1.5">
            {steps.map((item) => {
              const isActive = item.index === step;
              const isDone = item.exerciseId ? completedIds.has(item.exerciseId) : false;
              return (
                <button
                  key={item.index}
                  type="button"
                  onClick={() => goToStep(item.index)}
                  aria-current={isActive ? 'step' : undefined}
                  aria-label={item.label}
                  className={`flex h-7 items-center gap-1 rounded-full border px-2.5 text-xs font-semibold transition ${
                    isActive
                      ? 'border-blue-700 bg-blue-700 text-white'
                      : isDone
                        ? 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                        : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span>{item.index === 0 ? 'Materi' : item.index}</span>
                  {isDone && <span aria-hidden="true">✓</span>}
                </button>
              );
            })}
          </nav>

          {/* Right: Status + Prev / Next */}
          <div className="flex items-center gap-2">
            <span className="hidden text-xs font-medium text-slate-600 md:inline">
              {stepStatusLabel(step, exercises.length)}
            </span>
            {step === 0 && prevChapter ? (
              <a
                href={`/${prevChapter.course}/${prevChapter.slug}`}
                className="rounded border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Kembali
              </a>
            ) : (
              <button
                type="button"
                onClick={() => goToStep(step - 1)}
                disabled={step === 0}
                className="rounded border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
              >
                Kembali
              </button>
            )}
            {nextAction.kind === 'step' ? (
              <button
                type="button"
                onClick={() => goToStep(nextAction.targetStep)}
                className="rounded bg-blue-700 px-3.5 py-1.5 text-sm font-semibold text-white hover:bg-blue-800"
              >
                {nextAction.label}
              </button>
            ) : (
              <a
                href={nextAction.href}
                className="rounded bg-blue-700 px-3.5 py-1.5 text-sm font-semibold text-white hover:bg-blue-800"
              >
                {nextAction.label}
              </a>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}
