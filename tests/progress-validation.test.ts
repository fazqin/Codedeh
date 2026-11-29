import { describe, expect, it } from 'vitest';
import { isValidExportData } from '../src/lib/progress-validation';

const valid = {
  version: 1,
  progress: [{
    course: 'python',
    chapter: 'hello-world',
    completed: true,
    completed_exercises: ['py-01-01'],
    completed_at: null,
  }],
  saved_code: [{ exercise_id: 'py-01-01', code: 'print(1)', updated_at: '2026-11-29T00:00:00.000Z' }],
  last_position: { course: 'python', chapter: 'hello-world', updated_at: '2026-11-29T00:00:00.000Z' },
};

describe('progress export validation', () => {
  it('menerima data valid', () => expect(isValidExportData(valid)).toBe(true));
  it('menolak JSON/schema invalid', () => {
    expect(isValidExportData(null)).toBe(false);
    expect(isValidExportData({ ...valid, extra: true })).toBe(false);
    expect(isValidExportData({ ...valid, progress: [{ ...valid.progress[0], completed: 'yes' }] })).toBe(false);
    expect(isValidExportData({ ...valid, last_position: null, progress: [{ ...valid.progress[0], completed_at: 1 }] })).toBe(false);
  });
  it('menolak field wajib yang hilang atau string kosong', () => {
    const { chapter: _chapter, ...missingChapter } = valid.progress[0];
    expect(isValidExportData({ ...valid, progress: [missingChapter] })).toBe(false);
    expect(isValidExportData({ ...valid, progress: [{ ...valid.progress[0], course: '' }] })).toBe(false);
  });
  it('menerima kode tepat 10 KB dan menolak kode lebih dari 10 KB', () => {
    expect(isValidExportData({ ...valid, saved_code: [{ ...valid.saved_code[0], code: 'x'.repeat(10_240) }] })).toBe(true);
    expect(isValidExportData({ ...valid, saved_code: [{ ...valid.saved_code[0], code: 'x'.repeat(10_241) }] })).toBe(false);
  });
});
