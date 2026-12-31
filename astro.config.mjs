// @ts-check
import { defineConfig } from 'astro/config';
import tailwindcss from "@tailwindcss/vite";
import react from '@astrojs/react';
import mdx from '@astrojs/mdx';
import { unified } from '@astrojs/markdown-remark';
import sitemap from '@astrojs/sitemap';
import remarkMath from 'remark-math';
import remarkGfm from 'remark-gfm';
import remarkCallouts from './src/lib/remark-callouts';
import remarkFigureCaptions from './src/lib/remark-figure-captions';
import remarkMermaid from './src/lib/remark-mermaid';
import rehypeKatex from 'rehype-katex';
import rehypeSlug from 'rehype-slug';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';

// Draft posts are built so they can be shared by direct link, but must not be
// discoverable. Content collections aren't available here, so read frontmatter.
const draftBlogPaths = new Set(
  fs
    .readdirSync('./src/blog')
    .filter((f) => /\.mdx?$/.test(f))
    .flatMap((f) => {
      const frontmatter = fs.readFileSync(path.join('./src/blog', f), 'utf8').split(/^---$/m)[1] ?? '';
      if (!/^draft:\s*true\s*$/m.test(frontmatter)) return [];
      // Match postPath() when a draft is served under its codename.
      const codename = frontmatter.match(/^codename:\s*['"]?([a-z]+)['"]?\s*$/m)?.[1];
      return [`/blog/${codename ?? f.replace(/\.mdx?$/, '')}/`];
    }),
);

// https://astro.build/config
export default defineConfig({
  site: 'https://urmzd.com',
i18n: {
    locales: ['en'],
    defaultLocale: 'en',
    routing: {
      prefixDefaultLocale: false
    }
  },
  integrations: [
    react(),
    mdx(),
    sitemap({ filter: (page) => !draftBlogPaths.has(new URL(page).pathname) }),
  ],
  markdown: {
    processor: unified({
      remarkPlugins: [remarkGfm, remarkCallouts, remarkFigureCaptions, remarkMermaid, remarkMath],
      rehypePlugins: [rehypeKatex, rehypeSlug],
    }),
  },
  vite: {
    plugins: [
      tailwindcss()
    ],
    resolve: {
      // Use the stylesheet and fonts from the same KaTeX instance as the renderer.
      alias: {
        'katex/dist/katex.min.css': createRequire(import.meta.resolve('rehype-katex')).resolve('katex/dist/katex.min.css'),
      },
      dedupe: ['react', 'react-dom']
    },
    optimizeDeps: {
      include: ['motion', 'motion/react']
    },
    ssr: {
      noExternal: ['motion']
    }
  }
});