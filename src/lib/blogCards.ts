import { existsSync, readFileSync } from 'node:fs';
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
  /** Project art fades into this color, which leaves the left side clear for the title. */
  ground?: string;
  /** How far into the project art the visible part starts, from 0 to 1. */
  from?: number;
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
  }

  // A page without its own picture borrows the print from its section.
  const theme = slug.startsWith('blog/') ? writing : tools;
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

const portfolioArt = (id: string) => join(process.cwd(), 'src/assets/project-art', `${id}.webp`);
// Most project art has its subject on the left. These pictures need a later starting point.
const from: Record<string, number> = { incipit: 0.5, inkmap: 0.4, vultus: 0.5 };
const ART_LEFT = 440;
const FADE = 200;

const channel = (value: number) =>
  value <= 10.3 ? value / 3294.6 : ((value / 255 + 0.055) / 1.055) ** 2.4;
const luminance = ([r, g, b]: number[]) =>
  0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
const contrast = (a: number[], b: number[]) => {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
};
const rgb = (hex: string) => [1, 3, 5].map((at) => Number.parseInt(hex.slice(at, at + 2), 16));

/** Moves a color toward black or white until the title reads clearly on it. */
function groundFor(tone: number[], copy: string) {
  const end = copy === paper ? 0 : 255;
  for (let step = 0; step <= 1; step += 0.02) {
    const mixed = tone.map((value) => Math.round(value + (end - value) * step));
    if (contrast(mixed, rgb(copy)) >= 7) return { mixed, step };
  }
  return { mixed: [end, end, end], step: 1 };
}

const visiblePart = (art: string, start = 0) => {
  const width = 1200 - ART_LEFT;
  return sharp(art)
    .resize({ height: 630, kernel: 'lanczos3' })
    .extract({ left: Math.round(start * (1274 - width)), top: 0, width, height: 630 });
};

/** Gives a project its own picture. Returns undefined when the project has no artwork yet. */
export async function projectCover(slug: string, title: string): Promise<Cover | undefined> {
  const [kind, id] = slug.split('/');
  // Linear GP keeps the study print that siteCover gives it.
  if (kind !== 'projects' || !id || id === 'linear-gp' || !existsSync(portfolioArt(id))) return;
  const edge = await visiblePart(portfolioArt(id), from[id]).toBuffer();
  // The most common color keeps its strength. An average of warm and cool areas turns gray.
  const { dominant } = await sharp(edge)
    .extract({ left: 0, top: 0, width: FADE, height: 630 })
    .stats();
  const tone = [dominant.r, dominant.g, dominant.b];
  // Use the title color that changes the picture's own tone the least.
  const [best] = [paper, ink]
    .map((color) => ({ color, ...groundFor(tone, color) }))
    .sort((a, b) => a.step - b.step);
  const { lines } = siteCover(slug, title);
  const longest = Math.max(...lines.map((line) => line.length));
  return {
    lines,
    size: Math.min(94, Math.floor(745 / longest)),
    color: best.color,
    art: portfolioArt(id),
    from: from[id],
    ground: `rgb(${best.mixed.join(' ')})`,
    rightEdge: 540,
  };
}

async function fadedPrint({ art, from: start, ground }: Cover) {
  const width = 1200 - ART_LEFT;
  const fade = Buffer.from(
    `<svg width="${width}" height="630"><linearGradient id="f">${[0, 0.25, 0.5, 0.75, 1]
      .map((at) => `<stop offset="${at}" stop-opacity="${at * at * (3 - 2 * at)}"/>`)
      .join(
        '',
      )}</linearGradient><rect width="${FADE + 1}" height="630" fill="url(#f)"/><rect x="${FADE}" width="${width - FADE}" height="630"/></svg>`,
  );
  const picture = await visiblePart(art as string, start)
    .ensureAlpha()
    .composite([{ input: fade, blend: 'dest-in' }])
    .png()
    .toBuffer();
  // Borrow the paper grain from the empty sky in the Academia print, centered on middle gray.
  const sky = sharp(section('academia')).extract({ left: 0, top: 0, width: 580, height: 305 });
  const grey = await sky.greyscale().toBuffer();
  const { mean } = (await sharp(grey).stats()).channels[0];
  const grain = await sharp(grey)
    .linear(1.6, 128 - 1.6 * mean)
    .resize(1200, 630, { fit: 'cover' })
    .toColourspace('srgb')
    .png()
    .toBuffer();
  return sharp({ create: { width: 1200, height: 630, channels: 3, background: ground as string } })
    .composite([
      { input: grain, blend: 'soft-light' },
      { input: picture, left: ART_LEFT, top: 0 },
    ])
    .png()
    .toBuffer();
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
  const print = cover.ground ? await fadedPrint(cover) : (cover.art ?? join(artDir, `${id}.webp`));
  return sharp(print)
    .resize(1200, 630, { position: cover.position ?? 'left' })
    .composite([{ input: copy }])
    .png({ palette: true, colours: 256, effort: 4, dither: 0.35 })
    .toBuffer();
}
