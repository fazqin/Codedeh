import { describe, expect, it } from 'vitest';
import {
  PLAYGROUND_PRESETS,
  PYTHON_STARTER,
  SQL_PLAYGROUND_SETUP,
  SQL_STARTER,
} from '../src/lib/playground-presets';

describe('playground presets', () => {
  it('menyediakan komentar awal editor yang tidak kosong', () => {
    expect(PYTHON_STARTER.trim().startsWith('#')).toBe(true);
    expect(SQL_STARTER.trim().startsWith('--')).toBe(true);
  });

  it('menyediakan contoh wajib Python (print, variabel, input, loop, if)', () => {
    const titles = PLAYGROUND_PRESETS
      .filter((item) => item.language === 'python')
      .map((item) => item.title);
    expect(titles).toEqual(expect.arrayContaining(['print', 'variabel', 'input', 'loop', 'if']));
  });

  it('menyediakan contoh input dengan stdin bawaan dan contoh SQL dengan tabel setup', () => {
    const inputPreset = PLAYGROUND_PRESETS.find((item) => item.id === 'py-input');
    expect(inputPreset?.stdin).toContain('\n');

    const sqlPresets = PLAYGROUND_PRESETS.filter((item) => item.language === 'sql');
    expect(sqlPresets.length).toBeGreaterThanOrEqual(2);
    for (const preset of sqlPresets) {
      expect(preset.setupSql).toBe(SQL_PLAYGROUND_SETUP);
    }
  });
});
