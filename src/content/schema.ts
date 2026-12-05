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

export const courseMetaSchema = z.looseObject({
  slug: z.string().regex(/^[a-z0-9-]+$/),
  title: z.string().min(1),
  description: z.string().min(1),
  order: z.number().int().nonnegative(),
  prerequisites: z.array(z.string()).default([]),
  status: z.enum(['aktif', 'segera', 'draft', 'ide']).default('aktif'),
  runtime: z.enum(['python', 'sql', 'javascript']).default('python'),
  level: z.string().optional(),
  videoSrc: z.string().optional(),
  topics: z.array(z.string()).default([]),
  highlights: z.array(z.object({
    title: z.string(),
    code: z.string(),
    output: z.string(),
  })).default([]),
});

export const courseSchema = z.object({
  course: z.string().regex(/^[a-z0-9-]+$/),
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
