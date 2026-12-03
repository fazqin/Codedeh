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
    <section className="space-y-4 rounded border border-slate-200 p-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-semibold">Kursus</h2>
        {target && <a href={`/${target.course}/${target.chapter}`} className="rounded bg-blue-700 px-3 py-2 font-semibold text-white">Lanjutkan</a>}
      </div>
      {error && <p role="alert" className="text-red-700">Progres belum dimuat: {error}</p>}
      {courses.map((course) => {
        const courseChapters = sortedChapters.filter((chapter) => chapter.course === course);
        const done = courseChapters.filter((chapter) => completed.has(`${course}/${chapter.slug}`)).length;
        return (
          <section key={course} className="space-y-2">
            <div className="flex items-center justify-between gap-3">
              <h3 className="font-semibold capitalize">{course}</h3>
              <span className="text-sm text-slate-600">{done}/{courseChapters.length} bab</span>
            </div>
            <progress
              value={done}
              max={courseChapters.length || 1}
              aria-label={`Progres kursus ${course}`}
              className="h-2 w-full"
            />
            <ul className="space-y-3">
              {courseChapters.map((chapter) => {
                const key = `${chapter.course}/${chapter.slug}`;
                const isDone = completed.has(key);
                return <li key={key} className="flex items-center justify-between gap-3 border-t border-slate-100 pt-3">
                  <a href={`/${key}`} className="text-blue-700 underline">{chapter.title}</a>
                  <span className="text-sm text-slate-600">{isDone ? 'Selesai' : 'Belum selesai'}</span>
                </li>;
              })}
            </ul>
          </section>
        );
      })}
    </section>
  );
}
