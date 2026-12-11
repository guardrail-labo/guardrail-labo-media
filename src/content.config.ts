import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const articles = defineCollection({
  loader: glob({ base: './src/content/articles', pattern: '*.md' }),
  schema: z.object({
    title: z.string(),
    summary: z.string(),
    date: z.coerce.date(),
    seriesOrder: z.number().int().positive().optional(),
    topic: z.string(),
    minutes: z.number().int().positive(),
    techMinutes: z.number().int().positive().optional(),
    report: z.string().url(),
  }),
});

export const collections = { articles };
