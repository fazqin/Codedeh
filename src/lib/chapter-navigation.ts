import type { ExerciseDefinition } from './content-types';

export interface ChapterSummary {
  course: 'python' | 'sql' | 'javascript';
  chapter: number;
  slug: string;
  title: string;
}

export interface ChapterStep {
  index: number;
  kind: 'materi' | 'exercise';
  label: string;
  exerciseId?: string;
}

export type NextAction =
  | { kind: 'step'; label: 'Lanjut'; targetStep: number }
  | { kind: 'link'; label: 'Bab berikutnya' | 'Selesai'; href: string };

/** Build ordered steps for a chapter: step 0 is Materi, steps 1..N are exercises. */
export function buildChapterSteps(exercises: Pick<ExerciseDefinition, 'id'>[]): ChapterStep[] {
  return [
    { index: 0, kind: 'materi', label: 'Materi' },
    ...exercises.map((exercise, index) => ({
      index: index + 1,
      kind: 'exercise' as const,
      label: `Latihan ${index + 1}`,
      exerciseId: exercise.id,
    })),
  ];
}

/** Clamp a step index to valid bounds [0, totalSteps - 1]. */
export function clampStep(step: number, totalSteps: number): number {
  if (totalSteps <= 1) return 0;
  if (!Number.isFinite(step) || step < 0) return 0;
  return Math.min(Math.trunc(step), totalSteps - 1);
}

/** Format human-readable progress label for the bottom bar. */
export function stepStatusLabel(step: number, exerciseCount: number): string {
  if (step <= 0 || exerciseCount <= 0) return 'Materi';
  const current = Math.min(step, exerciseCount);
  return `Latihan ${current} / ${exerciseCount}`;
}

const COURSE_ORDER: Record<ChapterSummary['course'], number> = {
  python: 0,
  sql: 1,
  javascript: 2,
};

/** Sort chapters by course order and numerically ascending by frontmatter `chapter`. */
export function sortChapters<T extends ChapterSummary>(chapters: readonly T[]): T[] {
  return [...chapters].sort((left, right) => {
    if (left.course !== right.course) {
      return (COURSE_ORDER[left.course] ?? 99) - (COURSE_ORDER[right.course] ?? 99);
    }
    return left.chapter - right.chapter;
  });
}

/** Return chapters of the target course sorted ascending by chapter number, plus adjacent chapters. */
export function courseNavigation(
  allChapters: ChapterSummary[],
  course: string,
  currentSlug: string,
): {
  courseChapters: ChapterSummary[];
  prevChapter: ChapterSummary | null;
  nextChapter: ChapterSummary | null;
} {
  const courseChapters = sortChapters(allChapters).filter((item) => item.course === course);
  const currentIndex = courseChapters.findIndex((item) => item.slug === currentSlug);
  return {
    courseChapters,
    prevChapter: currentIndex > 0 ? courseChapters[currentIndex - 1] : null,
    nextChapter: currentIndex >= 0 && currentIndex < courseChapters.length - 1 ? courseChapters[currentIndex + 1] : null,
  };
}

/** Compute the label and target for the primary forward button in the bottom bar. */
export function nextButtonAction(
  step: number,
  totalSteps: number,
  nextChapter: ChapterSummary | null,
): NextAction {
  if (step < totalSteps - 1) {
    return { kind: 'step', label: 'Lanjut', targetStep: step + 1 };
  }
  if (nextChapter) {
    return {
      kind: 'link',
      label: 'Bab berikutnya',
      href: `/${nextChapter.course}/${nextChapter.slug}`,
    };
  }
  return { kind: 'link', label: 'Selesai', href: '/' };
}
