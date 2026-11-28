import { glob } from 'astro/loaders';
import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';

const check = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('stdout'),
    expected: z.string(),
    ignoreCase: z.boolean().optional(),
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
  }),
  z.object({
    type: z.literal('custom'),
    code: z.string(),
  }),
]);

const courses = defineCollection({
  loader: glob({ base: './src/content/courses', pattern: '**/*.mdx' }),
  schema: z.object({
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
  }),
});

export const collections = { courses };
