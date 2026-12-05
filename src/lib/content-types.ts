export type CourseRuntime = 'python' | 'sql' | 'javascript';

export interface StdoutCase {
  stdin: string;
  expected: string;
}

export type Check =
  | { type: 'stdout'; expected?: string; cases?: StdoutCase[]; ignoreCase?: boolean }
  | { type: 'variable'; name: string; expected: unknown }
  | {
      type: 'query';
      expectedColumns: string[];
      expectedRows: unknown[][];
      ordered?: boolean;
      minRows?: number;
    }
  | { type: 'custom'; code: string };

export interface ExerciseDefinition {
  id: string;
  instruction: string;
  starter: string;
  stdin?: string;
  setupSql?: string;
  check: Check;
  hints: string[];
  solution: string;
}

export interface ChapterData {
  course: string;
  chapter: number;
  slug: string;
  title: string;
  exercises: ExerciseDefinition[];
}

export interface CourseMeta {
  slug: string;
  title: string;
  description: string;
  order: number;
  prerequisites: string[];
  status: 'aktif' | 'segera' | 'draft' | 'ide';
  runtime: CourseRuntime;
  level?: string;
  videoSrc?: string;
  topics: string[];
  highlights: Array<{
    title: string;
    code: string;
    output: string;
  }>;
}
