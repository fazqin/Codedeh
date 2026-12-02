import { describe, expect, it } from 'vitest';
import {
  buildChapterSteps,
  clampStep,
  courseNavigation,
  nextButtonAction,
  stepStatusLabel,
  type ChapterSummary,
} from '../src/lib/chapter-navigation';

const sampleChapters: ChapterSummary[] = [
  { course: 'python', chapter: 3, slug: 'tipe-data', title: 'Tipe Data' },
  { course: 'python', chapter: 1, slug: 'hello-world', title: 'Hello World' },
  { course: 'python', chapter: 2, slug: 'variabel', title: 'Variabel' },
  { course: 'sql', chapter: 1, slug: 'select-dasar', title: 'SELECT Dasar' },
];

describe('chapter navigation', () => {
  it('membangun langkah 0 Materi diikuti latihan berurutan', () => {
    const steps = buildChapterSteps([{ id: 'py-01-01' }, { id: 'py-01-02' }]);
    expect(steps).toEqual([
      { index: 0, kind: 'materi', label: 'Materi' },
      { index: 1, kind: 'exercise', label: 'Latihan 1', exerciseId: 'py-01-01' },
      { index: 2, kind: 'exercise', label: 'Latihan 2', exerciseId: 'py-01-02' },
    ]);
  });

  it('membatasi nomor langkah dalam rentang valid', () => {
    expect(clampStep(-2, 4)).toBe(0);
    expect(clampStep(Number.NaN, 4)).toBe(0);
    expect(clampStep(2, 4)).toBe(2);
    expect(clampStep(9, 4)).toBe(3);
    expect(clampStep(1, 0)).toBe(0);
  });

  it('memformat label status langkah pada bar bawah', () => {
    expect(stepStatusLabel(0, 4)).toBe('Materi');
    expect(stepStatusLabel(2, 4)).toBe('Latihan 2 / 4');
    expect(stepStatusLabel(4, 4)).toBe('Latihan 4 / 4');
  });

  it('mengurutkan bab per kursus dan mencari bab sebelum/sesudah', () => {
    const first = courseNavigation(sampleChapters, 'python', 'hello-world');
    expect(first.courseChapters.map((item) => item.slug)).toEqual(['hello-world', 'variabel', 'tipe-data']);
    expect(first.prevChapter).toBeNull();
    expect(first.nextChapter?.slug).toBe('variabel');

    const last = courseNavigation(sampleChapters, 'python', 'tipe-data');
    expect(last.prevChapter?.slug).toBe('variabel');
    expect(last.nextChapter).toBeNull();
  });

  it('menentukan tombol Lanjut, Bab berikutnya, dan Selesai', () => {
    const nextChapter: ChapterSummary = { course: 'python', chapter: 2, slug: 'variabel', title: 'Variabel' };
    expect(nextButtonAction(0, 4, nextChapter)).toEqual({
      kind: 'step',
      label: 'Lanjut',
      targetStep: 1,
    });
    expect(nextButtonAction(3, 4, nextChapter)).toEqual({
      kind: 'link',
      label: 'Bab berikutnya',
      href: '/python/variabel',
    });
    expect(nextButtonAction(3, 4, null)).toEqual({
      kind: 'link',
      label: 'Selesai',
      href: '/',
    });
  });
});
