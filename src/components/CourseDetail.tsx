import { useEffect, useMemo, useState } from 'react';
import MarkdownText from './MarkdownText';
import PixelIcon from './PixelIcon';
import KintonProgressBar from './KintonProgressBar';
import ProgressTools from './ProgressTools';
import { getAppName } from '../lib/config';
import { loadCourseOverviewProgress, type CourseOverviewProgress } from '../lib/progress';

export interface CourseChapterItem {
  chapter: number;
  slug: string;
  title: string;
  summary: string;
  exercises: Array<{
    id: string;
    title: string;
  }>;
}

export interface CourseHighlight {
  title: string;
  code: string;
  output: string;
}

interface Props {
  course: string;
  title: string;
  subtitle: string;
  level: string;
  videoSrc: string;
  prerequisites?: string[];
  status?: string;
  chapters: CourseChapterItem[];
  topics: string[];
  highlights: CourseHighlight[];
}

/** Single-course overview and interactive chapter syllabus modeled after the course layout reference. */
export default function CourseDetail({
  course,
  title,
  subtitle,
  level,
  videoSrc,
  prerequisites = [],
  status = 'aktif',
  chapters,
  topics,
  highlights,
}: Props) {
  const [progress, setProgress] = useState<CourseOverviewProgress>({
    signedIn: false,
    email: null,
    completedChapters: [],
    completedExercises: [],
    lastChapter: null,
  });
  const [openChapters, setOpenChapters] = useState<Set<number>>(() =>
    new Set(chapters[0] ? [chapters[0].chapter] : []),
  );
  const [activeHighlight, setActiveHighlight] = useState(0);

  const totalExercises = useMemo(
    () => chapters.reduce((sum, item) => sum + item.exercises.length, 0),
    [chapters],
  );

  useEffect(() => {
    let active = true;
    loadCourseOverviewProgress(course)
      .then((data) => {
        if (!active) return;
        setProgress(data);
        const completedSet = new Set(data.completedChapters);
        const resumeChapter =
          (data.lastChapter && chapters.find((c) => c.slug === data.lastChapter)) ||
          chapters.find((c) => !completedSet.has(c.slug)) ||
          chapters[0];
        if (resumeChapter) {
          setOpenChapters(new Set([resumeChapter.chapter]));
        }
      })
      .catch(() => {
        // Keep anonymous preview state cleanly if session/network check fails.
      });
    return () => {
      active = false;
    };
  }, [chapters, course]);

  const completedChapterSet = useMemo(
    () => new Set(progress.completedChapters),
    [progress.completedChapters],
  );
  const completedExerciseSet = useMemo(
    () => new Set(progress.completedExercises),
    [progress.completedExercises],
  );

  const targetChapter = useMemo(() => {
    if (progress.lastChapter) {
      const match = chapters.find((item) => item.slug === progress.lastChapter);
      if (match) return match;
    }
    return chapters.find((item) => !completedChapterSet.has(item.slug)) ?? chapters[0];
  }, [chapters, completedChapterSet, progress.lastChapter]);

  const nextExerciseId = useMemo(() => {
    for (const ch of chapters) {
      for (const ex of ch.exercises) {
        if (!completedExerciseSet.has(ex.id)) return ex.id;
      }
    }
    return null;
  }, [chapters, completedExerciseSet]);

  const completedChapterCount = chapters.filter((c) => completedChapterSet.has(c.slug)).length;
  const completedExerciseCount = chapters.reduce(
    (sum, ch) => sum + ch.exercises.filter((ex) => completedExerciseSet.has(ex.id)).length,
    0,
  );
  const chapterPercent =
    chapters.length > 0 ? Math.round((completedChapterCount / chapters.length) * 100) : 0;
  const exercisePercent =
    totalExercises > 0 ? Math.round((completedExerciseCount / totalExercises) * 100) : 0;

  function toggleChapter(chapterNum: number): void {
    setOpenChapters((prev) => {
      const next = new Set(prev);
      if (next.has(chapterNum)) next.delete(chapterNum);
      else next.add(chapterNum);
      return next;
    });
  }

  const [appName, setAppName] = useState(getAppName);

  useEffect(() => {
    setAppName(getAppName());
  }, []);

  const currentHighlight = highlights[activeHighlight] ?? highlights[0];
  const hasProgress = completedExerciseCount > 0 || Boolean(progress.lastChapter);

  return (
    <div className="bg-[var(--pixel-bg)] text-[var(--pixel-text)]">
      {/* Course Hero Banner */}
      <section
        aria-label={`Banner kursus ${title}`}
        className="relative overflow-hidden border-b-2 border-[var(--pixel-border)] bg-[var(--pixel-terminal)]"
      >
        <video
          src={videoSrc}
          autoPlay
          loop
          muted
          playsInline
          disablePictureInPicture
          disableRemotePlayback
          preload="auto"
          aria-hidden="true"
          tabIndex={-1}
          data-loop-video
          className="pointer-events-none absolute inset-0 h-full w-full object-cover select-none"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[var(--pixel-terminal)]/92 via-[var(--pixel-bg)]/72 to-[var(--pixel-bg)]/35"
        />

        <div className="relative z-10 mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
          <div className="mb-4 flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-2 rounded-md border border-[var(--pixel-border)] bg-[var(--pixel-panel)]/90 px-3 py-1 text-[11px] font-semibold tracking-[0.12em] text-[var(--pixel-text)] uppercase">
              <svg
                aria-hidden="true"
                viewBox="0 0 12 10"
                className="size-3 shrink-0"
                shapeRendering="crispEdges"
              >
                <rect x="0" y="6" width="2" height="4" fill="var(--pixel-primary)" />
                <rect x="4" y="3" width="2" height="7" fill="var(--pixel-border)" />
                <rect x="8" y="0" width="2" height="10" fill="var(--pixel-border)" />
              </svg>
              <span>{level}</span>
            </span>
            <span className="font-pixel-ui rounded-md border border-[var(--pixel-rune)]/60 bg-[var(--pixel-panel)]/90 px-3 py-1 text-xs font-semibold tracking-widest text-[var(--pixel-rune-text)] uppercase">
              Course
            </span>
            {status === 'segera' && (
              <span className="font-pixel-ui rounded-md border border-[var(--pixel-accent)]/70 bg-[var(--pixel-panel)]/90 px-3 py-1 text-xs font-semibold tracking-wider text-[var(--pixel-accent)] uppercase">
                Segera Hadir
              </span>
            )}
          </div>

          <h1 className="font-pixel-display text-3xl leading-tight text-[var(--pixel-text)] sm:text-5xl">
            {title}
          </h1>
          <p className="mt-4 max-w-xl text-sm leading-relaxed text-[var(--pixel-text-secondary)] sm:text-base">
            {subtitle}
          </p>
          <p className="mt-2.5 text-xs font-medium text-[var(--pixel-muted)] sm:text-sm">
            <span className="text-[var(--pixel-accent-soft)]">Prasyarat:</span>{' '}
            {prerequisites.length > 0 ? prerequisites.join(', ') : 'Tidak ada (terbuka untuk pemula)'}
          </p>

          {targetChapter ? (
            <div className="mt-6 flex flex-wrap items-center gap-4">
              <a
                href={`/${course}/${targetChapter.slug}`}
                className="stone-btn stone-btn-primary font-pixel-ui inline-flex items-center gap-2 px-6 py-2.5 text-base font-bold"
              >
                <PixelIcon name="run" className="size-4" />
                <span>{hasProgress ? 'Lanjutkan Belajar' : 'Mulai Belajar'}</span>
              </a>
              <a
                href="/#katalog"
                className="stone-btn font-pixel-ui inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold"
              >
                <PixelIcon name="list" className="size-4" />
                <span>Semua Kursus</span>
              </a>
            </div>
          ) : (
            <div className="mt-6 flex flex-wrap items-center gap-4">
              <a
                href="/#katalog"
                className="stone-btn font-pixel-ui inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold"
              >
                <PixelIcon name="list" className="size-4" />
                <span>Semua Kursus</span>
              </a>
            </div>
          )}

          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-[var(--pixel-text-secondary)] sm:text-sm">
            <span className="inline-flex items-center gap-2">
              <PixelIcon name="book" className="size-4 text-[var(--pixel-accent)]" />
              <span>{chapters.length} Bab Materi</span>
            </span>
            <span className="inline-flex items-center gap-2">
              <PixelIcon name="code" className="size-4 text-[var(--pixel-rune-text)]" />
              <span>{totalExercises} Latihan Interaktif</span>
            </span>
            <span className="inline-flex items-center gap-2">
              <PixelIcon name="terminal" className="size-4 text-[var(--pixel-primary)]" />
              <span>Langsung di Browser</span>
            </span>
          </div>
        </div>
      </section>

      {/* Main Two-Column Course Curriculum & Sidebar */}
      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[1fr_320px]">
          {/* LEFT: Chapter Timeline Accordion */}
          <div className="relative rounded-lg border-2 border-[var(--pixel-border)] bg-[var(--pixel-panel)] p-4 sm:p-6">
            {chapters.length === 0 ? (
              <div className="rounded-lg border border-dashed border-[var(--pixel-border)] bg-[var(--pixel-editor)] p-6 text-center">
                <p className="font-pixel-ui text-base font-semibold text-[var(--pixel-text)]">
                  Materi bab sedang disiapkan
                </p>
                <p className="mt-2 text-sm text-[var(--pixel-muted)]">
                  Kurikulum {title} sudah terdaftar dan bab-bab interaktifnya akan segera hadir. Sementara itu, kamu bisa bereksperimen bebas di Playground.
                </p>
                <a
                  href="/playground"
                  className="stone-btn stone-btn-rune stone-btn-compact font-pixel-ui mt-4 inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold"
                >
                  Buka Playground
                </a>
              </div>
            ) : (
            <div className="relative space-y-5">
              {/* Vertical timeline line */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-5 bottom-5 left-4 w-0.5 bg-[var(--pixel-border)]"
              />

              {chapters.map((chapter) => {
                const isOpen = openChapters.has(chapter.chapter);
                const isChapterDone = completedChapterSet.has(chapter.slug);
                const isActiveChapter = targetChapter?.slug === chapter.slug;
                const chapterDoneCount = chapter.exercises.filter((ex) =>
                  completedExerciseSet.has(ex.id),
                ).length;

                return (
                  <div key={chapter.slug} className="relative pl-12">
                    {/* Timeline step node */}
                    <span
                      aria-hidden="true"
                      className={`font-pixel-ui absolute top-1 left-0 flex size-8 items-center justify-center rounded-md border-2 text-sm font-bold ${
                        isChapterDone
                          ? 'border-[var(--pixel-primary)] bg-[var(--pixel-primary)] text-[var(--pixel-primary-fg)]'
                          : isActiveChapter
                            ? 'border-[var(--pixel-accent)] bg-[var(--pixel-accent)] text-[var(--pixel-accent-fg)]'
                            : 'border-[var(--pixel-border)] bg-[var(--pixel-surface)] text-[var(--pixel-muted)]'
                      }`}
                    >
                      {isChapterDone ? <PixelIcon name="check" className="size-4" /> : chapter.chapter}
                    </span>

                    {/* Accordion trigger */}
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => toggleChapter(chapter.chapter)}
                      className="stone-btn stone-btn-plate flex w-full items-center justify-between gap-3 px-4 py-2 text-left"
                    >
                      <div className="min-w-0">
                        <span className="font-pixel-ui block text-lg font-semibold sm:text-xl">
                          <MarkdownText text={chapter.title} compact />
                        </span>
                      </div>
                      <div className="flex shrink-0 items-center gap-3">
                        <span className="font-pixel-ui hidden text-xs text-[var(--pixel-text-secondary)] sm:inline">
                          {chapterDoneCount}/{chapter.exercises.length} selesai
                        </span>
                        <PixelIcon
                          name={isOpen ? 'up' : 'down'}
                          className="size-5 text-[var(--pixel-text-secondary)]"
                        />
                      </div>
                    </button>

                    {/* Expanded chapter exercises box */}
                    {isOpen && (
                      <div className="mt-3 rounded-lg border border-[var(--pixel-border)] bg-[var(--pixel-editor)] p-4 sm:p-5">
                        {chapter.summary && (
                          <p className="mb-4 text-sm leading-relaxed text-[var(--pixel-muted)]">
                            <MarkdownText text={chapter.summary} compact />
                          </p>
                        )}

                        <div className="divide-y divide-[var(--pixel-surface)]">
                          <div className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0">
                            <div className="flex min-w-0 flex-1 items-baseline gap-4">
                              <span className="font-pixel-ui w-20 shrink-0 text-xs font-semibold tracking-wider text-[var(--pixel-accent)] uppercase">
                                Materi
                              </span>
                              <span className="text-sm font-medium text-[var(--pixel-text)]">
                                Penjelasan & contoh kode bab {chapter.chapter}
                              </span>
                            </div>
                            <a
                              href={`/${course}/${chapter.slug}`}
                              className="stone-btn stone-btn-compact font-pixel-ui inline-flex shrink-0 items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold"
                            >
                              <PixelIcon name="book" className="size-3.5 text-[var(--pixel-accent)]" />
                              <span>Baca Materi</span>
                            </a>
                          </div>

                          {chapter.exercises.map((exercise, exIdx) => {
                            const exDone = completedExerciseSet.has(exercise.id);
                            const isNext = !exDone && exercise.id === nextExerciseId;
                            return (
                              <div
                                key={exercise.id}
                                className="flex flex-wrap items-center justify-between gap-3 py-3 last:pb-0"
                              >
                                <div className="flex min-w-0 flex-1 items-baseline gap-4">
                                  <span className="font-pixel-ui w-20 shrink-0 text-xs font-semibold tracking-wider text-[var(--pixel-muted)] uppercase">
                                    Latihan {exIdx + 1}
                                  </span>
                                  <span className="min-w-0 truncate text-sm font-medium text-[var(--pixel-text)]">
                                    {exercise.title}
                                  </span>
                                </div>

                                {exDone ? (
                                  <a
                                    href={`/${course}/${chapter.slug}`}
                                    className="stone-btn stone-btn-success stone-btn-compact font-pixel-ui inline-flex shrink-0 items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold"
                                  >
                                    <PixelIcon name="check" className="size-3.5" />
                                    <span>Selesai</span>
                                  </a>
                                ) : isNext ? (
                                  <a
                                    href={`/${course}/${chapter.slug}`}
                                    className="stone-btn stone-btn-primary stone-btn-compact font-pixel-ui inline-flex shrink-0 items-center gap-1.5 px-4 py-1.5 text-xs font-bold"
                                  >
                                    <span>Mulai</span>
                                  </a>
                                ) : (
                                  <a
                                    href={`/${course}/${chapter.slug}`}
                                    className="stone-btn stone-btn-compact font-pixel-ui inline-flex shrink-0 items-center gap-1.5 px-4 py-1.5 text-xs font-semibold"
                                  >
                                    <span>Latihan</span>
                                  </a>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
            )}
          </div>

          {/* RIGHT SIDEBAR */}
          <aside aria-label="Ringkasan progres dan bantuan kursus" className="space-y-5">
            {/* Learner Status Card */}
            <div className="rounded-lg border-2 border-[var(--pixel-border)] bg-[var(--pixel-panel)] p-5">
              <div className="flex items-center gap-3">
                <div
                  aria-hidden="true"
                  className="flex size-10 shrink-0 items-center justify-center rounded-md border border-[var(--pixel-rune)]/60 bg-[var(--pixel-surface)] text-[var(--pixel-accent)]"
                >
                  <PixelIcon name="terminal" className="size-5" />
                </div>
                <div className="min-w-0">
                  <p className="font-pixel-ui truncate text-sm font-semibold text-[var(--pixel-text)]">
                    {progress.signedIn ? (progress.email ?? `Pelajar ${appName}`) : 'Mode Pratinjau'}
                  </p>
                  <p className="text-xs text-[var(--pixel-muted)]">
                    {progress.signedIn ? 'Progres tersimpan otomatis' : 'Masuk untuk simpan progres'}
                  </p>
                </div>
              </div>
              <div className="mt-4">
                {progress.signedIn ? (
                  <ProgressTools compact />
                ) : (
                  <a
                    href="/login"
                    className="stone-btn stone-btn-primary stone-btn-compact font-pixel-ui block w-full px-3 py-2 text-center text-xs font-bold"
                  >
                    Masuk / Daftar
                  </a>
                )}
              </div>
            </div>

            {/* Course Progress Card */}
            <div className="rounded-lg border-2 border-[var(--pixel-border)] bg-[var(--pixel-panel)] p-5">
              <h2 className="font-pixel-ui text-sm font-semibold tracking-wide text-[var(--pixel-text)] uppercase">
                Progres Kursus
              </h2>
              <div className="mt-4 space-y-4">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 text-[var(--pixel-muted)]">
                      <PixelIcon name="book" className="size-3.5 text-[var(--pixel-accent)]" />
                      <span>Bab Selesai</span>
                    </span>
                    <span className="font-mono text-[var(--pixel-text)]">
                      {completedChapterCount} / {chapters.length}
                    </span>
                  </div>
                  <KintonProgressBar
                    value={chapterPercent}
                    ariaLabel="Persentase bab selesai"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 text-[var(--pixel-muted)]">
                      <PixelIcon name="code" className="size-3.5 text-[var(--pixel-rune-text)]" />
                      <span>Latihan Selesai</span>
                    </span>
                    <span className="font-mono text-[var(--pixel-text)]">
                      {completedExerciseCount} / {totalExercises}
                    </span>
                  </div>
                  <KintonProgressBar
                    value={exercisePercent}
                    ariaLabel="Persentase latihan selesai"
                    variant="petir"
                  />
                </div>
              </div>
            </div>

            {/* Topics Covered Card */}
            <div className="rounded-lg border-2 border-[var(--pixel-border)] bg-[var(--pixel-panel)] p-5">
              <h2 className="font-pixel-ui text-sm font-semibold tracking-wide text-[var(--pixel-text)] uppercase">
                Topik yang Dipelajari
              </h2>
              <ul className="mt-3 space-y-2 text-xs text-[var(--pixel-text-secondary)]">
                {topics.map((topic) => (
                  <li key={topic} className="flex items-start gap-2">
                    <PixelIcon name="check" className="mt-0.5 size-3.5 text-[var(--pixel-primary)]" />
                    <span>{topic}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Playground Card */}
            <div className="rounded-lg border-2 border-[var(--pixel-border)] bg-[var(--pixel-panel)] p-5">
              <h2 className="font-pixel-ui text-sm font-semibold text-[var(--pixel-text)]">
                Butuh Ruang Eksperimen?
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-[var(--pixel-muted)]">
                Uji coba kode {title} secara bebas kapan saja tanpa memengaruhi progres latihan.
              </p>
              <a
                href="/playground"
                className="stone-btn stone-btn-rune stone-btn-compact font-pixel-ui mt-4 block w-full px-3 py-2 text-center text-xs font-semibold"
              >
                Buka Playground
              </a>
            </div>
          </aside>
        </div>
      </section>

      {/* Bottom Interactive Preview Showcase ("Apa yang akan kamu kuasai") */}
      {highlights.length > 0 && currentHighlight && (
        <section
          aria-labelledby="highlights-heading"
          className="border-t-2 border-[var(--pixel-border)] bg-[var(--pixel-terminal)] px-4 py-14 sm:px-6 sm:py-16"
        >
          <div className="mx-auto max-w-6xl">
            <div className="mx-auto max-w-2xl text-center">
              <h2
                id="highlights-heading"
                className="font-pixel-display text-lg leading-relaxed text-[var(--pixel-text)] sm:text-2xl"
              >
                Apa yang akan kamu kuasai
              </h2>
              <p className="mt-3 text-sm text-[var(--pixel-muted)] sm:text-base">
                Lihat contoh nyata kode dan hasil yang bisa kamu tulis setelah menyelesaikan kursus {title}.
              </p>
            </div>

            <div className="mt-10 grid grid-cols-1 items-start gap-6 lg:grid-cols-[360px_1fr]">
              <div className="rounded-lg border-2 border-[var(--pixel-border)] bg-[var(--pixel-panel)] p-3">
                <ul className="space-y-2.5">
                  {highlights.map((item, index) => {
                    const isSelected = index === activeHighlight;
                    return (
                      <li key={item.title}>
                        <button
                          type="button"
                          onClick={() => setActiveHighlight(index)}
                          aria-pressed={isSelected}
                          className={`stone-btn stone-btn-compact flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left text-sm font-medium ${
                            isSelected ? 'stone-btn-accent font-semibold' : 'stone-btn-plate'
                          }`}
                        >
                          <PixelIcon
                            name="next"
                            className={`size-4 ${isSelected ? 'text-[var(--pixel-accent-fg)]' : 'text-[var(--pixel-muted)]'}`}
                          />
                          <span>{item.title}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>

              <div className="overflow-hidden rounded-lg border-2 border-[var(--pixel-border)] bg-[var(--pixel-editor)] shadow-lg">
                <div className="flex items-center justify-between border-b border-[var(--pixel-border)] bg-[var(--pixel-panel)] px-4 py-2.5">
                  <div className="flex items-center gap-1.5" aria-hidden="true">
                    <span className="size-2.5 rounded-sm bg-[var(--pixel-primary)]/60"></span>
                    <span className="size-2.5 rounded-sm bg-[var(--pixel-accent)]/60"></span>
                    <span className="size-2.5 rounded-sm bg-[var(--pixel-rune)]/60"></span>
                  </div>
                  <span className="font-pixel-ui text-xs text-[var(--pixel-muted)]">
                    {currentHighlight.title}
                  </span>
                </div>

                <div className="grid grid-cols-1 divide-y divide-[var(--pixel-border)] md:grid-cols-2 md:divide-x md:divide-y-0">
                  <div className="p-4">
                    <p className="font-pixel-ui mb-2 text-xs font-semibold tracking-wider text-[var(--pixel-rune-text)] uppercase">
                      Kode {title}
                    </p>
                    <pre className="overflow-x-auto font-mono text-xs leading-relaxed text-[var(--pixel-text)]">
                      <code>{currentHighlight.code}</code>
                    </pre>
                  </div>
                  <div className="bg-[var(--pixel-terminal)] p-4">
                    <p className="font-pixel-ui mb-2 text-xs font-semibold tracking-wider text-[var(--pixel-primary)] uppercase">
                      Output Terminal
                    </p>
                    <pre className="overflow-x-auto font-mono text-xs leading-relaxed text-[var(--pixel-text-secondary)]">
                      <code>{currentHighlight.output}</code>
                    </pre>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Footer */}
      <footer className="border-t-2 border-[var(--pixel-border)] bg-[var(--pixel-terminal)] px-4 py-10 sm:px-6">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 text-xs text-[var(--pixel-muted)]">
          <div className="flex items-center gap-2.5">
            <img
              src="/Logo.png"
              alt=""
              aria-hidden="true"
              className="size-6 w-auto shrink-0 object-contain select-none"
              style={{ imageRendering: 'pixelated' }}
            />
            <span className="font-pixel-display text-xs text-[var(--pixel-text)]">{appName}</span>
          </div>
          <nav aria-label="Tautan footer" className="flex flex-wrap items-center gap-5">
            <a href="/" className="hover:text-[var(--pixel-text)]">
              Beranda
            </a>
            <a href="/#katalog" className="hover:text-[var(--pixel-text)]">
              Daftar Kursus
            </a>
            <a href="/playground" className="hover:text-[var(--pixel-text)]">
              Playground
            </a>
            <a href="/login" className="hover:text-[var(--pixel-text)]">
              Masuk
            </a>
          </nav>
        </div>
      </footer>
    </div>
  );
}
