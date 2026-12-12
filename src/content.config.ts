import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';
import { CATEGORIES } from './lib/categories';

const articles = defineCollection({
  loader: glob({ base: './src/content/articles', pattern: '*.md' }),
  schema: z.object({
    title: z.string(),
    summary: z.string(),
    date: z.coerce.date(),
    seriesOrder: z.number().int().positive().optional(),
    topic: z.string(),
    // 主カテゴリは1つだけ（問いの出どころ）。視点・テーマはタグで重ねる。
    category: z.enum(CATEGORIES),
    tags: z.array(z.string()).default([]),
    minutes: z.number().int().positive(),
    techMinutes: z.number().int().positive().optional(),
    report: z.string().url(),
  }),
});

export const collections = { articles };
