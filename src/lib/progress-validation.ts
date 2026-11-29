export interface ExportData {
  version: 1;
  progress: Array<{
    course: string;
    chapter: string;
    completed: boolean;
    completed_exercises: string[];
    completed_at: string | null;
  }>;
  saved_code: Array<{ exercise_id: string; code: string; updated_at: string }>;
  last_position: { course: string; chapter: string; updated_at: string } | null;
}

function object(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function exactKeys(value: Record<string, unknown>, expected: string[]): boolean {
  const keys = Object.keys(value).sort();
  return keys.length === expected.length && keys.every((key, index) => key === [...expected].sort()[index]);
}

function nonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0;
}

export function isValidExportData(value: unknown): value is ExportData {
  if (!object(value) || value.version !== 1 || !Array.isArray(value.progress) || !Array.isArray(value.saved_code)) return false;
  if (!exactKeys(value, ['version', 'progress', 'saved_code', 'last_position'])) return false;

  if (value.progress.some((row) =>
    !object(row) ||
    !exactKeys(row, ['course', 'chapter', 'completed', 'completed_exercises', 'completed_at']) ||
    !nonEmptyString(row.course) ||
    !nonEmptyString(row.chapter) ||
    typeof row.completed !== 'boolean' ||
    !Array.isArray(row.completed_exercises) ||
    row.completed_exercises.some((id) => !nonEmptyString(id)) ||
    (row.completed_at !== null && typeof row.completed_at !== 'string')
  )) return false;

  if (value.saved_code.some((row) =>
    !object(row) ||
    !exactKeys(row, ['exercise_id', 'code', 'updated_at']) ||
    !nonEmptyString(row.exercise_id) ||
    typeof row.code !== 'string' ||
    new TextEncoder().encode(row.code).length > 10240 ||
    typeof row.updated_at !== 'string'
  )) return false;

  return value.last_position === null || (
    object(value.last_position) &&
    exactKeys(value.last_position, ['course', 'chapter', 'updated_at']) &&
    nonEmptyString(value.last_position.course) &&
    nonEmptyString(value.last_position.chapter) &&
    typeof value.last_position.updated_at === 'string'
  );
}
