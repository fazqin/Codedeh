import { useEffect, useMemo, useState } from 'react';
import { sortChapters, type ChapterSummary } from '../lib/chapter-navigation';
import { loadNavigationProgress } from '../lib/progress';

interface Props {
  chapters: ChapterSummary[];
}

export default function Navigation({ chapters }: Props) {
  const [completed, setCompleted] = useState(new Set<string>());
  const [lastPosition, setLastPosition] = useState<{ course: string; chapter: string } | null>(null);
  const [error, setError] = useState('');

  const sortedChapters = useMemo(() => sortChapters(chapters), [chapters]);

  useEffect(() => {
    loadNavigationProgress()
      .then(({ completed: rows, lastPosition: position }) => {
        setCompleted(new Set(rows.map((row) => `${row.course}/${row.chapter}`)));
        setLastPosition(position);
      })
      .catch((value) => setError(value instanceof Error ? value.message : String(value)));
  }, []);

  const unfinished = sortedChapters.find((chapter) => !completed.has(`${chapter.course}/${chapter.slug}`));
  const target = lastPosition && sortedChapters.some(
    (chapter) => chapter.course === lastPosition.course && chapter.slug === lastPosition.chapter,
  )
    ? lastPosition
    : unfinished
      ? { course: unfinished.course, chapter: unfinished.slug }
      : sortedChapters[0]
        ? { course: sortedChapters[0].course, chapter: sortedChapters[0].slug }
        : null;

  const courses = [...new Set(sortedChapters.map((chapter) => chapter.course))];

  return (
    <section className="space-y-4 rounded-lg border-2 border-[var(--pixel-border)] bg-[var(--pixel-panel)] p-5 text-[var(--pixel-text)]">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-pixel-ui text-lg font-semibold text-[var(--pixel-text)]">Kursus</h2>
        {target && <a href={`/${target.course}/${target.chapter}`} className="stone-btn stone-btn-primary stone-btn-compact font-pixel-ui inline-flex items-center px-3.5 py-1.5 text-sm font-bold">Lanjutkan</a>}
      </div>
      {error && <p role="alert" className="text-sm text-[var(--pixel-error)]">Progres belum dimuat: {error}</p>}
      {courses.map((course) => {
        const courseChapters = sortedChapters.filter((chapter) => chapter.course === course);
        const done = courseChapters.filter((chapter) => completed.has(`${course}/${chapter.slug}`)).length;
        return (
          <section key={course} className="space-y-2">
            <div className="flex items-center justify-between gap-3">
              <h3 className="font-pixel-ui font-semibold text-[var(--pixel-accent)] capitalize">{course}</h3>
              <span className="text-sm text-[var(--pixel-muted)]">{done}/{courseChapters.length} bab</span>
            </div>
            <progress
              value={done}
              max={courseChapters.length || 1}
              aria-label={`Progres kursus ${course}`}
              className="h-2 w-full accent-[var(--pixel-primary)]"
            />
            <ul className="space-y-3">
              {courseChapters.map((chapter) => {
                const key = `${chapter.course}/${chapter.slug}`;
                const isDone = completed.has(key);
                return <li key={key} className="flex items-center justify-between gap-3 border-t border-[var(--pixel-border)] pt-3">
                  <a href={`/${key}`} className="text-[var(--pixel-text)] underline decoration-[var(--pixel-rune)] hover:text-[var(--pixel-accent)]">{chapter.title}</a>
                  <span className={`text-sm ${isDone ? 'font-semibold text-[var(--pixel-success)]' : 'text-[var(--pixel-muted)]'}`}>{isDone ? 'Selesai' : 'Belum selesai'}</span>
                </li>;
              })}
            </ul>
          </section>
        );
      })}
    </section>
  );
}
