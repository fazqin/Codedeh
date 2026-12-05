import { z } from 'astro/zod';

const stdoutCase = z.object({
  stdin: z.string(),
  expected: z.string(),
});

const check = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('stdout'),
    expected: z.string().optional(),
    cases: z.array(stdoutCase).min(1).optional(),
    ignoreCase: z.boolean().optional(),
  }).refine((value) => value.expected !== undefined || (value.cases !== undefined && value.cases.length > 0), {
    message: 'Check stdout wajib memiliki expected atau minimal 1 kasus di cases.',
  }),
  z.object({
    type: z.literal('variable'),
    name: z.string().regex(/^[A-Za-z_]\w*$/),
    expected: z.unknown(),
  }),
  z.object({
    type: z.literal('query'),
    expectedColumns: z.array(z.string()),
    expectedRows: z.array(z.array(z.unknown())),
    ordered: z.boolean().optional(),
    minRows: z.number().int().nonnegative().optional(),
  }),
  z.object({
    type: z.literal('custom'),
    code: z.string(),
  }),
]);

export const courseSchema = z.object({
  course: z.enum(['python', 'sql', 'javascript']),
  chapter: z.number().int().positive(),
  slug: z.string(),
  title: z.string(),
  exercises: z.array(
    z.object({
      id: z.string(),
      instruction: z.string(),
      starter: z.string(),
      stdin: z.string().optional(),
      setupSql: z.string().optional(),
      check,
      hints: z.array(z.string()).default([]),
      solution: z.string(),
    }),
  ).min(1).max(4),
});
