import { getCollection } from 'astro:content';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { APIRoute, GetStaticPaths } from 'astro';
import satori from 'satori';
import { guideFor } from '@/data/projectGuides';
import {
  blogFonts,
  type Cover,
  covers,
  printCover,
  projectCover,
  siteCover,
} from '@/lib/blogCards';
import { getPortfolio } from '@/lib/llmsContent';
import { postPath } from '@/lib/postPath';

const logoSvg = readFileSync(join(process.cwd(), 'public/images/logo-mark.svg'), 'utf-8');
const mark = (color: string) =>
  `data:image/svg+xml;base64,${Buffer.from(logoSvg.replace('currentColor', color)).toString('base64')}`;

export const getStaticPaths: GetStaticPaths = async () => {
  const posts = await getCollection('blog');
  const routes = posts.map((post) => ({
    params: { slug: postPath(post) },
    props: { postId: post.id, title: post.data.title, slug: `blog/${postPath(post)}` },
  }));
  // SEOMeta uses the final path segment. Give posts priority over colliding names.
  const paths = new Map<string, { postId?: string; title: string; slug: string }>(
    routes.map(({ params, props }) => [params.slug, props]),
  );
  paths.set('index', { title: 'Urmzd Mukhammadnaim', slug: '' });
  for (const entry of await getPortfolio()) {
    if (paths.has(entry.id)) continue;
    const section = entry.data.kind === 'research' ? 'research' : 'projects';
    paths.set(entry.id, {
      title: guideFor(entry.id)?.name ?? entry.data.title,
      slug: `${section}/${entry.id}`,
    });
  }
  for (const [slug, title] of Object.entries({
    blog: 'Blog',
    projects: 'Projects',
    research: 'Academia',
    about: 'About',
  })) {
    if (!paths.has(slug)) paths.set(slug, { title, slug });
  }
  return [...paths].map(([slug, props]) => ({ params: { slug }, props }));
};

const width = 1200;
const height = 630;

// biome-ignore lint/suspicious/noExplicitAny: satori vdom nodes
type Node = any;

function div(style: Record<string, unknown>, children: Node[]): Node {
  return { type: 'div', props: { style: { display: 'flex', ...style }, children } };
}

function text(style: Record<string, unknown>, value: string): Node {
  return { type: 'div', props: { style: { display: 'flex', ...style }, children: value } };
}

function img(src: string, w: number, h: number, style: Record<string, unknown> = {}): Node {
  return { type: 'img', props: { src, width: w, height: h, style } };
}

function coverCopy({ lines, size, color, lift = 0 }: Cover): Node {
  return div(
    {
      width,
      height,
      color,
      fontFamily: 'Instrument Sans',
      fontWeight: 500,
      flexDirection: 'column',
      padding: '56px 72px',
    },
    [
      div({ alignItems: 'center', gap: 8, marginLeft: -10 }, [
        img(mark(color), 66, 66),
        text({ fontSize: 35, letterSpacing: -0.6 }, 'urmzd.com'),
      ]),
      div(
        {
          height: 434 - 2 * lift,
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'flex-start',
        },
        lines.map((line, i) => {
          const accent = i === lines.length - 1;
          return text(
            {
              fontFamily: accent ? 'Instrument Serif' : 'Instrument Sans',
              fontStyle: accent ? 'italic' : 'normal',
              fontWeight: accent ? 400 : 500,
              fontSize: accent ? size * 1.2 : size,
              letterSpacing: accent ? -0.6 : -size * 0.017,
              lineHeight: 1.06,
              whiteSpace: 'nowrap',
            },
            line,
          );
        }),
      ),
    ],
  );
}

export const GET: APIRoute = async ({ props }) => {
  const { postId, title, slug } = props;
  const cover =
    postId && Object.hasOwn(covers, postId)
      ? covers[postId]
      : ((await projectCover(slug, title)) ?? siteCover(slug, title));
  const svg = await satori(coverCopy(cover), { width, height, fonts: blogFonts });
  const png = await printCover(postId ?? slug, Buffer.from(svg), cover);

  return new Response(new Uint8Array(png), {
    headers: {
      'Content-Type': 'image/png',
      'Cache-Control': 'public, max-age=31536000, immutable',
    },
  });
};
