import { glob } from 'astro/loaders';
import { defineCollection } from 'astro:content';
import { courseMetaSchema, courseSchema } from './content/schema';

const courses = defineCollection({
  loader: glob({ base: './src/content/courses', pattern: '**/*.mdx' }),
  schema: courseSchema,
});

const coursesMeta = defineCollection({
  loader: glob({ base: './src/content/courses-meta', pattern: '**/*.json' }),
  schema: courseMetaSchema,
});

export const collections = { courses, coursesMeta };
