import { getCollection } from 'astro:content';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { APIRoute, GetStaticPaths } from 'astro';
import satori from 'satori';
import sharp from 'sharp';
import { postPath } from '@/lib/postPath';
import { calculateReadTime } from '../../lib/readTime';

const interRegular = readFileSync(join(process.cwd(), 'public/fonts/Inter-Regular.ttf'));
const interBold = readFileSync(join(process.cwd(), 'public/fonts/Inter-Bold.ttf'));
const logoSvg = readFileSync(join(process.cwd(), 'public/images/logo-mark.svg'), 'utf-8');
const logoDataUri = `data:image/svg+xml;base64,${Buffer.from(logoSvg.replace('currentColor', '#F8C300')).toString('base64')}`;

// Pre-process author image: crop to square from center, resize to 96px (2x for retina), sRGB
const authorDataUriPromise = sharp(join(process.cwd(), 'public/images/author.png'))
  .resize(96, 96, { fit: 'cover', position: 'top' })
  .toColourspace('srgb')
  .removeAlpha()
  .png()
  .toBuffer()
  .then((buf) => `data:image/png;base64,${buf.toString('base64')}`);

export const getStaticPaths: GetStaticPaths = async () => {
  const posts = await getCollection('blog');

  const blogPaths = posts.map((post) => ({
    params: { slug: postPath(post) },
    props: {
      title: post.data.title,
      description: post.data.description,
      pubDate: post.data.pubDate,
      readTime: calculateReadTime(post.body || '').text,
      tags: post.data.tags,
      slug: `blog/${postPath(post)}`,
    },
  }));

  const indexPath = {
    params: { slug: 'index' },
    props: {
      title: 'Urmzd Mukhammadnaim',
      description:
        'Software engineer based in Austin, Texas. Building tools that turn structured thinking into working software — from developer utilities and ML pipelines to interactive web experiences.',
      tags: [] as string[],
      slug: '',
    },
  };

  // Project and research pages, and the section index pages, point their
  // og:image at /og/<last path segment>.png too (see SEOMeta.astro). Without
  // these entries those URLs were never built, so shared links had no image.
  const repoEntries = await getCollection('projects');
  const seen = new Set<string>([indexPath.params.slug, ...blogPaths.map((p) => p.params.slug)]);
  const repoPaths = repoEntries
    .filter((entry) => {
      if (seen.has(entry.id)) return false;
      seen.add(entry.id);
      return true;
    })
    .map((entry) => ({
      params: { slug: entry.id },
      props: {
        title: entry.data.title,
        description: entry.data.description,
        tags: entry.data.topics.filter((t) => !['showcase', 'research', 'hidden'].includes(t)),
        slug: `${entry.data.kind === 'research' ? 'research' : 'projects'}/${entry.id}`,
      },
    }));

  const sections = [
    {
      slug: 'blog',
      title: 'Blog',
      description: 'Writing on software, AI agents, evaluation and the tools behind them.',
    },
    {
      slug: 'projects',
      title: 'Projects',
      description:
        'Open-source tools for AI agents, developer workflows, machine learning and learning.',
    },
    {
      slug: 'research',
      title: 'Research',
      description: 'Research projects and experiments by Urmzd Mukhammadnaim.',
    },
    {
      slug: 'about',
      title: 'About',
      description:
        'Urmzd Mukhammadnaim: software engineer building tools for AI agents and developers.',
    },
  ]
    .filter((page) => !seen.has(page.slug))
    .map((page) => ({
      params: { slug: page.slug },
      props: {
        title: page.title,
        description: page.description,
        tags: [] as string[],
        slug: page.slug,
      },
    }));

  return [indexPath, ...blogPaths, ...repoPaths, ...sections];
};

interface OGImageProps {
  title: string;
  description: string;
  pubDate?: Date;
  readTime?: string;
  tags: string[];
  slug: string;
}

function formatDate(date: Date): string {
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

const C = {
  cardBg: '#222226',
  cardBorder: '#2e2e33',
  text: '#fafafa',
  muted: '#a1a1aa',
  mutedSubtle: '#8f8f99',
  brand: '#F8C300',
} as const;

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

function OGImage(
  { title, description, pubDate, readTime, tags, slug }: OGImageProps,
  authorDataUri: string,
): Node {
  const pageUrl = slug ? `urmzd.com/${slug}` : 'urmzd.com';
  const hasMetadata = !!(pubDate && readTime);
  const displayTags = tags.slice(0, 4);
  const metaLine = hasMetadata ? `${formatDate(pubDate!)}  ·  ${readTime}` : '';

  // Tag pills joined with middot
  const tagText = displayTags.length > 0 ? displayTags.join('  ·  ') : '';

  // Bottom section children
  const bottomChildren: Node[] = [
    // Gold accent line
    div({ width: '120px', height: '2px', backgroundColor: C.brand, opacity: 0.5 }, []),
  ];

  if (tagText) {
    bottomChildren.push(
      text(
        {
          fontSize: '14px',
          color: C.mutedSubtle,
          textTransform: 'uppercase',
          letterSpacing: '0.12em',
          fontWeight: 400,
        },
        tagText,
      ),
    );
  }

  // Author row
  const authorInfoChildren: Node[] = [
    text({ fontSize: '18px', color: C.text, fontWeight: 500 }, 'Urmzd'),
  ];
  if (metaLine) {
    authorInfoChildren.push(
      text({ fontSize: '16px', color: C.mutedSubtle, fontWeight: 400 }, metaLine),
    );
  }
  authorInfoChildren.push(
    text({ fontSize: '15px', color: C.mutedSubtle, fontWeight: 400 }, pageUrl),
  );

  bottomChildren.push(
    div({ alignItems: 'center', gap: '14px' }, [
      // Avatar with gold ring
      div(
        {
          width: '52px',
          height: '52px',
          borderRadius: '50%',
          border: `2px solid ${C.brand}`,
          overflow: 'hidden',
          alignItems: 'center',
          justifyContent: 'center',
        },
        [img(authorDataUri, 48, 48, { borderRadius: '50%' })],
      ),
      // Author name + meta + url
      div({ flexDirection: 'column', gap: '2px' }, authorInfoChildren),
    ]),
  );

  return div(
    {
      width,
      height,
      boxSizing: 'border-box',
      flexDirection: 'column',
      justifyContent: 'space-between',
      backgroundColor: C.cardBg,
      backgroundImage: [
        'radial-gradient(circle 250px at 1050px 150px, rgba(42, 37, 24, 0.6) 99.5%, transparent 100%)',
        'radial-gradient(circle 175px at 95px 535px, rgba(30, 34, 24, 0.5) 99.5%, transparent 100%)',
      ].join(', '),
      borderRadius: '20px',
      border: `1px solid ${C.cardBorder}`,
      // Keep the author row above the title overlay used by social previews.
      padding: '40px 52px 88px',
      fontFamily: 'Inter',
    },
    [
      div({ flexDirection: 'column', gap: '20px' }, [
        img(logoDataUri, 40, 40),
        text(
          {
            fontSize: '48px',
            fontWeight: 700,
            color: C.text,
            lineHeight: 1.15,
            letterSpacing: '-0.02em',
            maxWidth: '900px',
          },
          title,
        ),
        text(
          {
            fontSize: '22px',
            color: C.muted,
            lineHeight: 1.5,
            maxWidth: '800px',
          },
          description,
        ),
      ]),
      div({ flexDirection: 'column', gap: '16px' }, bottomChildren),
    ],
  );
}

export const GET: APIRoute = async ({ props }) => {
  const { title, description, pubDate, readTime, tags, slug } = props as OGImageProps;
  const authorDataUri = await authorDataUriPromise;

  // biome-ignore lint/suspicious/noExplicitAny: satori expects ReactNode but returns incompatible type
  const svg = await satori(
    OGImage({ title, description, pubDate, readTime, tags, slug }, authorDataUri) as any,
    {
      width,
      height,
      fonts: [
        {
          name: 'Inter',
          data: interRegular,
          weight: 400,
          style: 'normal',
        },
        {
          name: 'Inter',
          data: interBold,
          weight: 700,
          style: 'normal',
        },
      ],
    },
  );

  const png = await sharp(Buffer.from(svg)).png().toBuffer();

  return new Response(new Uint8Array(png), {
    headers: {
      'Content-Type': 'image/png',
      'Cache-Control': 'public, max-age=31536000, immutable',
    },
  });
};
