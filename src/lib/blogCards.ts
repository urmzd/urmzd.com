import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';

const artDir = join(process.cwd(), 'src/assets/social');
const ink = '#1a2229';
const paper = '#fcf3df';

export const blogFonts = [
  {
    name: 'Instrument Sans',
    data: readFileSync(join(artDir, 'InstrumentSans-Medium.ttf')),
    weight: 500 as const,
    style: 'normal' as const,
  },
  {
    name: 'Instrument Serif',
    data: readFileSync(join(artDir, 'InstrumentSerif-Italic.ttf')),
    weight: 400 as const,
    style: 'italic' as const,
  },
];

// Use stable post IDs. Full article titles and descriptions stay in HTML metadata.
export type Cover = {
  lines: string[];
  size: number;
  color: string;
  lift?: number;
  art?: string;
  rightEdge?: number;
  position?: 'right' | 'left';
};
export const covers: Record<string, Cover> = {
  sh: { lines: ['Silent', 'Execution'], size: 102, color: ink },
  'critical-thinking': {
    lines: ['An Introduction', 'to Critical Thinking'],
    size: 69,
    color: paper,
  },
  welcome: { lines: ["Hey, I'm", 'Urmzd!'], size: 93, color: ink, lift: 61 },
  'people-not-ai': { lines: ["AI Isn't Taking", 'Your Job.', 'People Are.'], size: 77, color: ink },
  'rag-is-immortal': { lines: ['RAG is', 'Immortal'], size: 104, color: paper },
  'langchain-dissection': {
    lines: ['A Pragmatic', 'Dissection of', 'LangChain'],
    size: 77,
    color: paper,
  },
  'durable-agent-workflows-are-just-data-pipelines': {
    lines: ['Durable Agent', 'Workflows Are Just', 'Data Pipelines'],
    size: 60,
    lift: 48,
    color: ink,
  },
  'how-to-trust-evals': { lines: ['How to', 'Trust Evals'], size: 94, color: paper },
  'untangling-a-router': { lines: ['Untangling', 'a Router'], size: 94, color: paper },
  'router-cache': { lines: ['What Are We', 'Actually Caching?'], size: 76, color: ink },
  'router-fidelity': {
    lines: ['How Close Is', 'the Same Model', 'to Itself?'],
    size: 62,
    color: paper,
  },
  'router-variation': {
    lines: ['What Variation', 'Am I Actually', 'Measuring?'],
    size: 77,
    color: ink,
  },
};

const section = (name: string) => join(process.cwd(), 'src/assets/sections', `${name}.webp`);
const wave = (name: string) => join(process.cwd(), 'public/images/splash', `wave-${name}.webp`);

export function siteCover(slug: string, title: string): Cover {
  type CoverArt = Omit<Cover, 'lines' | 'size'>;
  const tools: CoverArt = {
    art: section('projects'),
    color: ink,
    rightEdge: 540,
    position: 'right',
  };
  const writing: CoverArt = { art: section('blog'), color: paper, position: 'right' };
  const mountain: CoverArt = {
    art: section('academia'),
    color: paper,
    lift: 54,
    position: 'right',
  };
  switch (slug) {
    case '':
    case 'about':
      return {
        lines: slug ? ['About', 'Urmzd'] : ['Urmzd', 'Mukhammadnaim'],
        size: slug ? 88 : 60,
        lift: 53,
        art: wave(slug ? 'paper' : 'charcoal'),
        color: slug ? ink : paper,
      };
    case 'projects':
      return { ...tools, lines: ['Projects'], size: 102 };
    case 'blog':
      return { ...writing, lines: ['Blog'], size: 112 };
    case 'research':
      return { ...mountain, lines: ['Academia'], size: 110 };
    case 'research/rlgp-thesis':
      return {
        art: join(artDir, 'rlgp-thesis.webp'),
        lines: ['Reinforced Linear', 'Genetic Programming'],
        size: 51,
        color: paper,
      };
    case 'research/lepus-classifier':
      return {
        art: join(artDir, 'lepus-classifier.webp'),
        lines: ['Lepus', 'Classifier'],
        size: 94,
        color: ink,
      };
    case 'research/md-classifier':
      return {
        art: join(artDir, 'md-classifier.webp'),
        lines: ['MD', 'Classifier'],
        size: 94,
        color: paper,
      };
    case 'projects/linear-gp':
      return { art: join(artDir, 'linear-gp.webp'), lines: ['Linear GP'], size: 94, color: ink };
    case 'projects/lightning-kfold':
      return { ...tools, lines: ['lightning-kfold'], size: 68 };
    case 'projects/open-artifact-protocol':
      return { ...writing, lines: ['Open Artifact', 'Protocol'], size: 77 };
  }

  // Choose an illustration for the underlying subject. Keep space for the artwork.
  const id = slug.split('/').at(-1) ?? '';
  const landscape = ['gymnasia', 'playscape', 'flappy-bird'];
  const language = [
    'languide',
    'openlearn',
    'fsrc',
    'whiteboardy',
    'incipit',
    'lazyspeak.nvim',
    'broadcast',
    'mnemonist',
    'inkmap',
    'anycontext',
  ];
  const theme = landscape.includes(id)
    ? mountain
    : language.includes(id) || slug.startsWith('blog/')
      ? writing
      : tools;
  const lines =
    title.length > 10 && title.includes(' ')
      ? [title.slice(0, title.lastIndexOf(' ')), title.slice(title.lastIndexOf(' ') + 1)]
      : [title];
  const longest = Math.max(...lines.map((line) => line.length));
  return {
    ...theme,
    lines,
    size: Math.min(94, Math.floor((theme === tools ? 745 : 935) / longest)),
  };
}

export async function printCover(id: string, copy: Buffer, cover: Cover = covers[id]) {
  const { info } = await sharp(copy)
    .trim({ threshold: 1 })
    .png()
    .toBuffer({ resolveWithObject: true });
  const x = -(info.trimOffsetLeft ?? 0);
  const y = -(info.trimOffsetTop ?? 0);
  if (x < 54 || y < 50 || x + info.width > (cover.rightEdge ?? 700) || y + info.height > 540)
    throw new Error(
      `Cover copy exceeds safe area: ${id} (${x}, ${y}, ${info.width} × ${info.height})`,
    );
  return sharp(cover.art ?? join(artDir, `${id}.webp`))
    .resize(1200, 630, { position: cover.position ?? 'left' })
    .composite([{ input: copy }])
    .png({ palette: true, colours: 256, effort: 4, dither: 0.35 })
    .toBuffer();
}
