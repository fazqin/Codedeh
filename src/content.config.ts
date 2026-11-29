import { glob } from 'astro/loaders';
import { defineCollection } from 'astro:content';
import { courseSchema } from './content/schema';

const courses = defineCollection({
  loader: glob({ base: './src/content/courses', pattern: '**/*.mdx' }),
  schema: courseSchema,
});

export const collections = { courses };
