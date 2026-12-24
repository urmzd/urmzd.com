import { defineCollection, reference, z } from 'astro:content';
import { glob } from 'astro/loaders';
import { githubLoader } from './lib/github-loader';

const blog = defineCollection({
  // Preserve the tracked copy of a withdrawn draft without exposing it through any collection consumer.
  loader: glob({
    pattern: ['**/*.md', '**/*.mdx', '!becoming-a-unicorn-developer-with-agents.md'],
    base: './src/blog',
  }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    pubDate: z.coerce.date(),
    updatedDate: z.coerce.date().optional(),
    heroImage: z.string().optional(),
    tags: z.array(z.string()).default([]),
    draft: z.boolean().default(false),
    /** Short lowercase name; drafts are served at /blog/<codename>. */
    codename: z
      .string()
      .regex(/^[a-z]+$/)
      .optional(),
    // Each companion returns to #<its post id> in the parent post.
    companionOf: reference('blog').optional(),
    shareText: z.string().optional(),
  }),
});

const projects = defineCollection({
  loader: githubLoader(),
  schema: z.object({
    kind: z.enum(['project', 'research']),
    title: z.string(),
    description: z.string(),
    tags: z.array(z.string()).default([]),
    /** Raw GitHub topics, used to derive a category when none is set. */
    topics: z.array(z.string()).default([]),
    category: z.string().optional(),
    image: z.string().url().optional(),
    /** Card image for dark mode, from SHOWCASE.md `image_dark`. */
    imageDark: z.string().url().optional(),
    status: z.enum(['active', 'archived']),
    githubUrl: z.string().url(),
    homepageUrl: z.string().url().optional(),
    language: z.string().optional(),
    stars: z.number().default(0),
    pushedAt: z.coerce.date(),
    year: z.coerce.number().optional(),
    venue: z.string().optional(),
    paperUrl: z.string().url().optional(),
  }),
});

export const collections = { blog, projects };
