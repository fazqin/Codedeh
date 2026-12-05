import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import CodeEditor from './CodeEditor';
import TerminalPanel from './TerminalPanel';
import MarkdownText from './MarkdownText';
import PixelIcon from './PixelIcon';
import SwordScrollPane from './SwordScrollPane';
import { Badge } from '@/components/ui/8bit/badge';
import { Button } from '@/components/ui/8bit/button';
import { Card, CardContent } from '@/components/ui/8bit/card';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/8bit/tabs';
import KintonProgressBar from './KintonProgressBar';
import type { CourseRuntime, ExerciseDefinition } from '../lib/content-types';
import {
  buildChapterSteps,
  clampStep,
  courseNavigation,
  nextButtonAction,
  stepStatusLabel,
  type ChapterSummary,
} from '../lib/chapter-navigation';
import {
  exercisePreviewStdin,
  stdoutCheckCases,
  type ValidationResult,
} from '../lib/validator';
import { evaluateExercise } from '../lib/exercise-runner';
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
  course: string;
  runtime?: CourseRuntime;
  courseOrder?: Readonly<Record<string, number>>;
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
  runtime,
  courseOrder,
  chapterSlug,
  chapterTitle,
  chapterNumber,
  exercises,
  allChapters,
  runner,
  children,
}: Props) {
  const sql = (runtime ?? (course === 'sql' ? 'sql' : 'python')) === 'sql';
  const steps = useMemo(() => buildChapterSteps(exercises), [exercises]);
  const { courseChapters, prevChapter, nextChapter } = useMemo(
    () => courseNavigation(allChapters, course, chapterSlug, courseOrder),
    [allChapters, course, chapterSlug, courseOrder],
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
        stdin: exercisePreviewStdin(activeExercise),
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
    flushSave(exerciseId, activeState.code);
    setRunning(true);
    updateExerciseState(exerciseId, (prev) => ({
      ...prev,
      feedback: null,
      hasRun: true,
    }));
    try {
      const { displayResult: result, validation } = await evaluateExercise(
        (request) => getRunner().run(request),
        activeExercise,
        activeState.code,
      );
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

  const activePreviewStdin = activeExercise ? exercisePreviewStdin(activeExercise) : undefined;
  const activeCases = activeExercise ? stdoutCheckCases(activeExercise) : null;
  const nextAction = nextButtonAction(step, steps.length, nextChapter);
  const canShowSolution = Boolean(activeState && activeState.failures >= FAILURES_BEFORE_SOLUTION);
  const hasNextHint = Boolean(activeExercise && activeState && activeState.hintIndex < activeExercise.hints.length);
  const stepPercent = steps.length > 1 ? Math.round((step / (steps.length - 1)) * 100) : 100;

  return (
    <div className="flex min-h-0 flex-1 flex-col bg-[var(--pixel-bg)] text-[var(--pixel-text)]">
      {/* Mobile tabs (< 1024px) */}
      <div className="shrink-0 border-b-2 border-[var(--pixel-border)] bg-[var(--pixel-panel)] px-3 py-2.5 lg:hidden">
        <Tabs
          value={mobileTab}
          onValueChange={(value) => setMobileTab(value as 'content' | 'code')}
          className="w-full"
        >
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="content" className="gap-1.5 text-sm">
              <PixelIcon name="book" className="size-4" />
              <span>Materi/Tugas</span>
            </TabsTrigger>
            <TabsTrigger value="code" className="gap-1.5 text-sm">
              <PixelIcon name="code" className="size-4" />
              <span>Kode</span>
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {/* Main two-column workspace */}
      <div className="grid min-h-0 flex-1 grid-cols-1 overflow-x-clip lg:grid-cols-2">
        {/* LEFT PANEL */}
        <SwordScrollPane
          ariaLabel="Materi dan Tugas"
          visibleOnMobile={mobileTab === 'content'}
          resetKey={`${chapterSlug}-${step}-${activeState?.hintIndex ?? 0}`}
        >
          <div className="mx-auto max-w-2xl space-y-5">
            <div className="space-y-3 border-b-2 border-[var(--pixel-border)] pb-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="space-y-2">
                  <div className="px-1.5">
                    <Badge
                      variant="secondary"
                      className="border-[var(--pixel-border)] bg-[var(--pixel-surface)] text-[var(--pixel-info)] uppercase"
                    >
                      {course.toUpperCase()} · Bab {chapterNumber}
                    </Badge>
                  </div>
                  <h1 className="font-pixel-display text-xl leading-relaxed font-normal text-[var(--pixel-text)] sm:text-2xl">
                    {chapterTitle}
                  </h1>
                </div>
                {activeExercise && completedIds.has(activeExercise.id) && (
                  <div className="px-1.5">
                    <Badge className="gap-1 border-[var(--pixel-success)] bg-[var(--pixel-success-surface)] text-[var(--pixel-success-text)]">
                      <PixelIcon name="check" className="size-3.5" />
                      <span>Selesai</span>
                    </Badge>
                  </div>
                )}
              </div>

              {steps.length > 1 && (
                <div className="space-y-1.5 px-1">
                  <div className="font-pixel-ui flex items-center justify-between text-xs text-[var(--pixel-muted)]">
                    <span>{stepStatusLabel(step, exercises.length)}</span>
                    <span>{completedIds.size}/{exercises.length} latihan selesai</span>
                  </div>
                  <KintonProgressBar
                    value={stepPercent}
                    ariaLabel="Posisi langkah di bab ini"
                  />
                </div>
              )}
            </div>

            {progressError && (
              <div
                role="alert"
                className="flex items-start gap-2 border-2 border-[var(--pixel-error)] bg-[var(--pixel-error-surface)] p-3 text-sm text-[var(--pixel-error-text)]"
              >
                <PixelIcon name="alert" className="mt-0.5 size-4 text-[var(--pixel-error)]" />
                <span>{progressError}</span>
              </div>
            )}

            {step === 0 ? (
              <div className="space-y-5">
                <article className="mdx-content">{children}</article>
                {exercises.length > 0 && (
                  <div className="px-1.5">
                    <Card font="normal" className="bg-[var(--pixel-surface)]">
                      <CardContent className="space-y-1.5 p-4 text-sm text-[var(--pixel-text-secondary)]">
                        <p className="font-pixel-ui text-base font-semibold text-[var(--pixel-accent-soft)]">
                          Siap mencoba latihan?
                        </p>
                        <p>
                          Bab ini memiliki {exercises.length} latihan interaktif. Klik{' '}
                          <strong className="text-[var(--pixel-text)]">Lanjut</strong> untuk masuk ke Latihan 1.
                        </p>
                      </CardContent>
                    </Card>
                  </div>
                )}
              </div>
            ) : (
              activeExercise &&
              activeState && (
                <div className="space-y-5">
                  <div className="px-1.5">
                    <Card font="normal" className="bg-[var(--pixel-surface)]">
                      <CardContent className="space-y-3 p-4">
                        <div className="flex items-center justify-between gap-2 px-1.5">
                          <Badge className="border-[var(--pixel-accent)] bg-[var(--pixel-accent)] text-[var(--pixel-accent-fg)] uppercase">
                            Tugas
                          </Badge>
                          <span className="font-mono text-xs text-[var(--pixel-muted)]">
                            {activeExercise.id}
                          </span>
                        </div>
                        <div className="text-base text-[var(--pixel-text)]">
                          <MarkdownText text={activeExercise.instruction} />
                        </div>
                      </CardContent>
                    </Card>
                  </div>

                  {activePreviewStdin !== undefined && (
                    <div className="px-1.5">
                      <Card font="normal" className="bg-[var(--pixel-surface)]">
                        <CardContent className="space-y-2 p-4">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p
                              id={`${activeExercise.id}-input-label`}
                              className="font-pixel-ui text-xs font-semibold tracking-wider text-[var(--pixel-info)] uppercase"
                            >
                              Masukan simulasi latihan
                            </p>
                            {activeCases && activeCases.length > 1 && (
                              <span className="font-pixel-ui text-xs text-[var(--pixel-muted)]">
                                Kasus 1 dari {activeCases.length} (Cek Jawaban menguji semua kasus)
                              </span>
                            )}
                          </div>
                          <pre
                            aria-labelledby={`${activeExercise.id}-input-label`}
                            className="overflow-x-auto whitespace-pre-wrap border-2 border-[var(--pixel-border)] bg-[var(--pixel-terminal)] px-3 py-2 font-mono text-sm text-[var(--pixel-text)]"
                          >
                            {activePreviewStdin}
                          </pre>
                        </CardContent>
                      </Card>
                    </div>
                  )}

                  {activeExercise.hints.length > 0 && (
                    <div className="px-1.5">
                      <Card font="normal" className="bg-[var(--pixel-panel)]">
                        <CardContent className="space-y-3 p-4">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <h2 className="font-pixel-ui flex items-center gap-1.5 text-sm font-semibold text-[var(--pixel-text)]">
                              <PixelIcon name="hint" className="size-4 text-[var(--pixel-accent-soft)]" />
                              <span>
                                Petunjuk ({activeState.hintIndex}/{activeExercise.hints.length})
                              </span>
                            </h2>
                            {hasNextHint && (
                              <div className="px-1.5">
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  onClick={showNextHint}
                                  className="text-xs"
                                >
                                  <PixelIcon name="hint" className="size-3.5" />
                                  <span>Buka petunjuk</span>
                                </Button>
                              </div>
                            )}
                          </div>
                          {activeState.hintIndex === 0 ? (
                            <p className="text-sm text-[var(--pixel-muted)]">
                              Klik tombol <strong className="text-[var(--pixel-text)]">Petunjuk</strong> bila butuh arahan bertahap.
                            </p>
                          ) : (
                            <ol className="list-decimal space-y-2 pl-5 text-sm text-[var(--pixel-text-secondary)]">
                              {activeExercise.hints.slice(0, activeState.hintIndex).map((hint) => (
                                <li key={hint}>
                                  <MarkdownText text={hint} compact />
                                </li>
                              ))}
                            </ol>
                          )}
                        </CardContent>
                      </Card>
                    </div>
                  )}
                </div>
              )
            )}
          </div>
        </SwordScrollPane>

        {/* RIGHT PANEL */}
        <section
          aria-label="Editor dan Terminal"
          className={`min-h-0 flex-col gap-3 bg-[var(--pixel-bg)] p-4 lg:flex lg:pl-8 ${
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
              <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-2 border-[var(--pixel-border)] bg-[var(--pixel-panel)] px-3.5 py-2.5 text-sm text-[var(--pixel-text-secondary)]">
                <span className="font-pixel-ui text-sm">Langkah aktif: Materi pengantar</span>
                {exercises.length > 0 && (
                  <div className="px-1.5">
                    <Button type="button" size="sm" onClick={() => goToStep(1)}>
                      <span>Mulai Latihan 1</span>
                      <PixelIcon name="next" className="size-4" />
                    </Button>
                  </div>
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
                <div className="flex shrink-0 flex-wrap items-center gap-3.5 px-1.5 py-1">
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
                  <Button
                    type="button"
                    variant="default"
                    size="sm"
                    onClick={checkAnswer}
                    disabled={running}
                  >
                    <PixelIcon name="check" className="size-4" />
                    <span>Cek Jawaban</span>
                  </Button>
                  {running && (
                    <Button
                      type="button"
                      variant="destructive"
                      size="sm"
                      onClick={stopExecution}
                    >
                      <PixelIcon name="stop" className="size-4" />
                      <span>Stop</span>
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={resetExercise}
                    disabled={running}
                  >
                    <PixelIcon name="reset" className="size-4" />
                    <span>Reset</span>
                  </Button>
                  {hasNextHint && (
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={showNextHint}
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
                      onClick={revealSolution}
                      disabled={running}
                    >
                      <PixelIcon name="code" className="size-4" />
                      <span>Lihat Solusi</span>
                    </Button>
                  )}
                  {activeState.failures > 0 && activeState.failures < FAILURES_BEFORE_SOLUTION && (
                    <span className="font-pixel-ui ml-auto text-xs text-[var(--pixel-muted)]">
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
      <footer className="relative shrink-0 border-t-2 border-[var(--pixel-border)] bg-[var(--pixel-panel)] px-4 py-3">
        {chapterMenuOpen && (
          <div
            role="dialog"
            aria-label="Daftar bab"
            className="absolute bottom-full left-4 z-20 mb-2 max-h-80 w-80 overflow-y-auto border-2 border-[var(--pixel-border)] bg-[var(--pixel-panel)] p-3 shadow-xl"
          >
            <div className="mb-2 flex items-center justify-between border-b border-[var(--pixel-border)] pb-2">
              <span className="font-pixel-ui text-xs font-semibold tracking-wide text-[var(--pixel-muted)] uppercase">
                Daftar Bab {course.toUpperCase()}
              </span>
              <button
                type="button"
                onClick={() => setChapterMenuOpen(false)}
                className="stone-btn stone-btn-plate stone-btn-compact font-pixel-ui inline-flex items-center gap-1 px-2 py-1 text-xs"
              >
                <PixelIcon name="close" className="size-3.5" />
                <span>Tutup</span>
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
                      className={`flex items-center justify-between px-2.5 py-1.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pixel-info)] ${
                        isCurrent
                          ? 'border border-[var(--pixel-accent)] bg-[var(--pixel-surface)] font-semibold text-[var(--pixel-accent-soft)]'
                          : 'text-[var(--pixel-text-secondary)] hover:bg-[var(--pixel-surface)] hover:text-[var(--pixel-text)]'
                      }`}
                    >
                      <span className="truncate">
                        {item.chapter}. {item.title}
                      </span>
                      {isDone && (
                        <PixelIcon
                          name="check"
                          label="Selesai"
                          className="ml-2 size-4 text-[var(--pixel-success)]"
                        />
                      )}
                    </a>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Left: Chapter drawer toggle + chapter name */}
          <div className="flex min-w-0 items-center gap-3 px-1.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setChapterMenuOpen((open) => !open)}
              aria-expanded={chapterMenuOpen}
              className="shrink-0 text-xs"
            >
              <PixelIcon name="list" className="size-3.5" />
              <span>Daftar bab</span>
            </Button>
            <span className="font-pixel-ui hidden truncate text-sm font-medium text-[var(--pixel-text-secondary)] sm:inline">
              {chapterTitle}
            </span>
          </div>

          {/* Center: Step indicators with checkmarks */}
          <nav aria-label="Langkah bab" className="flex flex-wrap items-center gap-1.5">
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
                  className={`stone-btn stone-btn-compact font-pixel-ui flex h-7 items-center gap-1 px-2.5 text-xs font-semibold ${
                    isActive
                      ? 'stone-btn-accent'
                      : isDone
                        ? 'stone-btn-success'
                        : 'stone-btn-plate'
                  }`}
                >
                  <span>{item.index === 0 ? 'Materi' : item.index}</span>
                  {isDone && <PixelIcon name="check" className="size-3.5" />}
                </button>
              );
            })}
          </nav>

          {/* Right: Status + Prev / Next */}
          <div className="flex items-center gap-3.5 px-1.5">
            <span className="font-pixel-ui hidden text-xs font-medium text-[var(--pixel-muted)] md:inline">
              {stepStatusLabel(step, exercises.length)}
            </span>
            {step === 0 && prevChapter ? (
              <Button asChild variant="outline" size="sm">
                <a href={`/${prevChapter.course}/${prevChapter.slug}`}>
                  <PixelIcon name="prev" className="size-4" />
                  <span>Kembali</span>
                </a>
              </Button>
            ) : (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => goToStep(step - 1)}
                disabled={step === 0}
              >
                <PixelIcon name="prev" className="size-4" />
                <span>Kembali</span>
              </Button>
            )}
            {nextAction.kind === 'step' ? (
              <Button type="button" size="sm" onClick={() => goToStep(nextAction.targetStep)}>
                <span>{nextAction.label}</span>
                <PixelIcon name="next" className="size-4" />
              </Button>
            ) : (
              <Button asChild size="sm">
                <a href={nextAction.href}>
                  <span>{nextAction.label}</span>
                  <PixelIcon name="next" className="size-4" />
                </a>
              </Button>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}
