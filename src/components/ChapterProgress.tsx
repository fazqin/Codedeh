import { useEffect, useState } from 'react';
import type { ExerciseDefinition } from '../lib/content-types';
import { markExerciseComplete, saveCode, saveLastPosition } from '../lib/progress';

const readyEvent = 'codingdeh:chapter-progress-ready';
const codeEvent = 'codingdeh:code-change';
const completeEvent = 'codingdeh:exercise-complete';

interface ProgressEventDetail { exerciseId: string; code?: string; }

function errorMessage(value: unknown): string {
  return value instanceof Error ? value.message : String(value);
}

interface Props {
  course: string;
  chapter: string;
  exercises: ExerciseDefinition[];
}

export default function ChapterProgress({ course, chapter, exercises }: Props) {
  const [error, setError] = useState('');

  useEffect(() => {
    saveLastPosition(course, chapter).catch((value) => setError(errorMessage(value)));
  }, [course, chapter]);

  useEffect(() => {
    const timers = new Map<string, ReturnType<typeof setTimeout>>();
    const save = (detail: ProgressEventDetail) => {
      if (typeof detail.code !== 'string') return;
      const old = timers.get(detail.exerciseId);
      if (old) clearTimeout(old);
      timers.set(detail.exerciseId, setTimeout(() => {
        saveCode(detail.exerciseId, detail.code!).catch((value) => setError(errorMessage(value)));
        timers.delete(detail.exerciseId);
      }, 1500));
    };
    const complete = (event: Event) => {
      const { exerciseId } = (event as CustomEvent<ProgressEventDetail>).detail;
      markExerciseComplete(course, chapter, exerciseId, exercises.map(({ id }) => id)).catch((value) => setError(errorMessage(value)));
    };
    const replay = (event: Event) => {
      save((event as CustomEvent<ProgressEventDetail>).detail);
    };
    window.addEventListener(codeEvent, replay);
    window.addEventListener(completeEvent, complete);
    (window as Window & { __codingdehChapterProgressReady?: boolean }).__codingdehChapterProgressReady = true;
    window.dispatchEvent(new Event(readyEvent));
    return () => {
      window.removeEventListener(codeEvent, replay);
      window.removeEventListener(completeEvent, complete);
      timers.forEach(clearTimeout);
      delete (window as Window & { __codingdehChapterProgressReady?: boolean }).__codingdehChapterProgressReady;
    };
  }, [course, chapter, exercises]);

  return error ? <p role="alert" className="rounded bg-red-100 p-3 text-red-800">Progres belum tersimpan: {error}</p> : null;
}
