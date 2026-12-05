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
  course: 'python' | 'sql' | 'javascript';
  chapter: number;
  slug: string;
  title: string;
  exercises: ExerciseDefinition[];
}
