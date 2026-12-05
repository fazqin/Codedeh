import { supabase } from './supabase';
import { isValidExportData, type ExportData } from './progress-validation';

const maxCodeBytes = 10_240;

export interface ChapterProgress {
  completedExercises: string[];
  savedCode: Record<string, string>;
  completed: boolean;
}

export interface NavigationProgress {
  completed: Array<{ course: string; chapter: string }>;
  lastPosition: { course: string; chapter: string } | null;
}

export interface CourseOverviewProgress {
  signedIn: boolean;
  email: string | null;
  completedChapters: string[];
  completedExercises: string[];
  lastChapter: string | null;
}

async function userId(): Promise<string> {
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) throw new Error('Sesi login tidak tersedia.');
  return data.user.id;
}

export async function loadChapterProgress(
  course: string,
  chapter: string,
  exerciseIds: string[],
): Promise<ChapterProgress> {
  const user = await userId();
  const [
    { data: progress, error: progressError },
    { data: saved, error: savedError },
  ] = await Promise.all([
    supabase
      .from('progress')
      .select('completed, completed_exercises')
      .eq('user_id', user)
      .eq('course', course)
      .eq('chapter', chapter)
      .maybeSingle(),
    supabase
      .from('saved_code')
      .select('exercise_id, code')
      .eq('user_id', user)
      .in('exercise_id', exerciseIds),
  ]);
  if (progressError) throw progressError;
  if (savedError) throw savedError;
  return {
    completedExercises: Array.isArray(progress?.completed_exercises)
      ? progress.completed_exercises
      : [],
    savedCode: Object.fromEntries(
      (saved ?? []).map((row) => [row.exercise_id, row.code]),
    ),
    completed: Boolean(progress?.completed),
  };
}

export async function loadNavigationProgress(): Promise<NavigationProgress> {
  const user = await userId();
  const [
    { data: progress, error: progressError },
    { data: position, error: positionError },
  ] = await Promise.all([
    supabase
      .from('progress')
      .select('course, chapter, completed')
      .eq('user_id', user),
    supabase
      .from('last_position')
      .select('course, chapter')
      .eq('user_id', user)
      .maybeSingle(),
  ]);
  if (progressError) throw progressError;
  if (positionError) throw positionError;
  return {
    completed: (progress ?? [])
      .filter((row) => row.completed)
      .map((row) => ({ course: row.course, chapter: row.chapter })),
    lastPosition: position ?? null,
  };
}

/** Load course-level progress safely; returns guest defaults without throwing when logged out. */
export async function loadCourseOverviewProgress(course: string): Promise<CourseOverviewProgress> {
  const { data: sessionData } = await supabase.auth.getSession();
  const user = sessionData.session?.user;
  if (!user) {
    return {
      signedIn: false,
      email: null,
      completedChapters: [],
      completedExercises: [],
      lastChapter: null,
    };
  }

  const [
    { data: progress, error: progressError },
    { data: position, error: positionError },
  ] = await Promise.all([
    supabase
      .from('progress')
      .select('chapter, completed, completed_exercises')
      .eq('user_id', user.id)
      .eq('course', course),
    supabase
      .from('last_position')
      .select('course, chapter')
      .eq('user_id', user.id)
      .maybeSingle(),
  ]);
  if (progressError) throw progressError;
  if (positionError) throw positionError;

  const completedChapters: string[] = [];
  const exerciseSet = new Set<string>();
  for (const row of progress ?? []) {
    if (row.completed) completedChapters.push(row.chapter);
    if (Array.isArray(row.completed_exercises)) {
      for (const id of row.completed_exercises) {
        if (typeof id === 'string') exerciseSet.add(id);
      }
    }
  }

  return {
    signedIn: true,
    email: user.email ?? null,
    completedChapters,
    completedExercises: Array.from(exerciseSet),
    lastChapter: position && position.course === course ? position.chapter : null,
  };
}

export async function saveCode(exerciseId: string, code: string): Promise<void> {
  if (new TextEncoder().encode(code).length > maxCodeBytes) {
    throw new Error('Kode melebihi batas 10 KB.');
  }
  const user = await userId();
  const { error } = await supabase.from('saved_code').upsert({
    user_id: user,
    exercise_id: exerciseId,
    code,
    updated_at: new Date().toISOString(),
  });
  if (error) throw error;
}

export async function saveLastPosition(course: string, chapter: string): Promise<void> {
  const user = await userId();
  const { error } = await supabase.from('last_position').upsert({
    user_id: user,
    course,
    chapter,
    updated_at: new Date().toISOString(),
  });
  if (error) throw error;
}

export async function markExerciseComplete(
  course: string,
  chapter: string,
  exerciseId: string,
  allExerciseIds: string[],
): Promise<void> {
  const user = await userId();
  const { data: current, error: readError } = await supabase
    .from('progress')
    .select('completed_exercises')
    .eq('user_id', user)
    .eq('course', course)
    .eq('chapter', chapter)
    .maybeSingle();
  if (readError) throw readError;
  const completedExercises = Array.from(
    new Set([
      ...(Array.isArray(current?.completed_exercises)
        ? current.completed_exercises
        : []),
      exerciseId,
    ]),
  );
  const completed = allExerciseIds.every((id) =>
    completedExercises.includes(id),
  );
  const { error } = await supabase.from('progress').upsert({
    user_id: user,
    course,
    chapter,
    completed,
    completed_exercises: completedExercises,
    completed_at: completed ? new Date().toISOString() : null,
  });
  if (error) throw error;
}

export async function exportProgress(): Promise<ExportData> {
  const user = await userId();
  const [
    { data: progress, error: progressError },
    { data: saved, error: savedError },
    { data: position, error: positionError },
  ] = await Promise.all([
    supabase
      .from('progress')
      .select('course, chapter, completed, completed_at, completed_exercises')
      .eq('user_id', user),
    supabase
      .from('saved_code')
      .select('exercise_id, code, updated_at')
      .eq('user_id', user),
    supabase
      .from('last_position')
      .select('course, chapter, updated_at')
      .eq('user_id', user)
      .maybeSingle(),
  ]);
  if (progressError) throw progressError;
  if (savedError) throw savedError;
  if (positionError) throw positionError;
  return {
    version: 1,
    progress: (progress ?? []).map((row) => ({
      course: row.course,
      chapter: row.chapter,
      completed: Boolean(row.completed),
      completed_exercises: Array.isArray(row.completed_exercises)
        ? row.completed_exercises
        : [],
      completed_at: row.completed_at ?? null,
    })),
    saved_code: saved ?? [],
    last_position: position ?? null,
  };
}

export async function importProgress(file: File): Promise<void> {
  let value: unknown;
  try {
    value = JSON.parse(await file.text());
  } catch {
    throw new Error('File progres bukan JSON yang valid.');
  }
  if (!isValidExportData(value)) throw new Error('File progres tidak valid.');

  const user = await userId();
  const { error: progressError } = await supabase.from('progress').upsert(
    value.progress.map((row) => ({
      user_id: user,
      course: row.course,
      chapter: row.chapter,
      completed: row.completed,
      completed_exercises: row.completed_exercises,
      completed_at: row.completed_at,
    })),
  );
  if (progressError) throw progressError;

  const { error: codeError } = await supabase.from('saved_code').upsert(
    value.saved_code.map((row) => ({
      user_id: user,
      exercise_id: row.exercise_id,
      code: row.code,
      updated_at: row.updated_at,
    })),
  );
  if (codeError) throw codeError;

  const positionQuery = value.last_position
    ? supabase.from('last_position').upsert({
        user_id: user,
        course: value.last_position.course,
        chapter: value.last_position.chapter,
        updated_at: value.last_position.updated_at,
      })
    : supabase.from('last_position').delete().eq('user_id', user);
  const { error: positionError } = await positionQuery;
  if (positionError) throw positionError;
}
