import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const projects = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/projects' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      order: z.number(),
      kind: z.enum(['code', 'n8n']),
      label: z.string(),
      blurb: z.string().max(160),
      tagline: z.string(),
      cover: image(),
      coverAlt: z.string(),
      coverFit: z.enum(['cover', 'contain']).default('cover'),
      live: z.url().optional(),
      liveNote: z.string().optional(),
      github: z.url(),
      templates: z.array(z.object({ label: z.string(), url: z.url() })).default([]),
      badge: z.object({ label: z.string(), url: z.url() }).optional(),
      source: z.url(),
      role: z.string(),
      stack: z.array(z.string()),
      pipeline: z.array(z.string()),
      highlight: z.string(),
      metrics: z.array(z.object({ value: z.string(), label: z.string() })),
      metricsNote: z.string().optional(),
    }),
});

export const collections = { projects };
