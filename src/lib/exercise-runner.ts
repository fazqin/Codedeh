import type { ExerciseDefinition } from './content-types';
import type { RunRequest, RunResult } from './runners/types';
import {
  exercisePreviewStdin,
  stdoutCheckCases,
  validate,
  validateStdoutCases,
  type StdoutCaseResult,
  type ValidationResult,
} from './validator';

export interface EvaluatedExercise {
  displayResult: RunResult;
  validation: ValidationResult;
}

/** Execute and validate an exercise, running every test case when multi-case stdout is configured. */
export async function evaluateExercise(
  execute: (request: RunRequest) => Promise<RunResult>,
  exercise: ExerciseDefinition,
  code: string,
): Promise<EvaluatedExercise> {
  const cases = stdoutCheckCases(exercise);
  if (cases && exercise.check.type === 'stdout') {
    const collected: StdoutCaseResult[] = [];
    let displayResult: RunResult = { ok: true, stdout: '' };

    for (let index = 0; index < cases.length; index += 1) {
      const testCase = cases[index];
      const result = await execute({
        code,
        stdin: testCase.stdin,
        setupSql: exercise.setupSql,
        timeoutMs: 10_000,
      });
      if (index === 0) displayResult = result;
      collected.push({ stdin: testCase.stdin, expected: testCase.expected, result });

      const stepCheck = validateStdoutCases(collected, exercise.check.ignoreCase);
      if (!stepCheck.passed) {
        return {
          displayResult: result,
          validation: stepCheck,
        };
      }
    }

    return {
      displayResult,
      validation: validateStdoutCases(collected, exercise.check.ignoreCase),
    };
  }

  const check = exercise.check;
  const result = await execute({
    code,
    stdin: exercisePreviewStdin(exercise),
    setupSql: exercise.setupSql,
    timeoutMs: 10_000,
    inspectVars: check.type === 'variable' ? [check.name] : undefined,
    customCheck: check.type === 'custom' ? check.code : undefined,
  });

  return {
    displayResult: result,
    validation: validate(check, result),
  };
}
