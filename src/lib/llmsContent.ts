import { type CollectionEntry, getCollection } from 'astro:content';
import { guideFor } from '@/data/projectGuides';
import { portfolioKind, projectSources } from './projectPost';

export const SITE = 'https://urmzd.com';

export interface LinkedEntry {
  title: string;
  description: string;
  /** Canonical page URL (absolute). */
  url: string;
  /** Plain-Markdown URL (absolute). */
  mdUrl: string;
}

function iso(date: Date): string {
  return date.toISOString().split('T')[0];
}

/** Published blog posts, newest first. */
export async function getBlog() {
  const posts = await getCollection('blog', ({ data }) => data.draft !== true);
  return posts.sort((a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf());
}

/** Resolve site sections once for HTML, portable documents, indexes and social images. */
export async function getPortfolio() {
  const entries = await getCollection('projects');
  return entries.map((entry) => {
    const kind = portfolioKind(entry.id, entry.data.kind);
    return kind === entry.data.kind ? entry : { ...entry, data: { ...entry.data, kind } };
  });
}

/** Projects (kind=project), most recently pushed first. */
export async function getProjects() {
  const entries = (await getPortfolio()).filter(({ data }) => data.kind === 'project');
  return entries.sort((a, b) => b.data.pushedAt.valueOf() - a.data.pushedAt.valueOf());
}

/** Research entries (kind=research), newest first. */
export async function getResearch() {
  const entries = (await getPortfolio()).filter(({ data }) => data.kind === 'research');
  return entries.sort(
    (a, b) =>
      (b.data.year ?? 0) - (a.data.year ?? 0) ||
      b.data.pushedAt.valueOf() - a.data.pushedAt.valueOf(),
  );
}

export function blogLink(id: string): LinkedEntry['url'] {
  return `${SITE}/blog/${id}`;
}

// Use the same editorial copy and links as the HTML page, including the links-only fallback.
export function projectToMarkdown(entry: CollectionEntry<'projects'>): string {
  const guide = guideFor(entry.id);
  const title = guide?.name ?? entry.data.title;
  const d = entry.data;
  const yaml = [
    '---',
    `title: ${JSON.stringify(title)}`,
    `description: ${JSON.stringify(d.description)}`,
    `kind: ${d.kind}`,
    `status: ${d.status}`,
    d.language ? `language: ${JSON.stringify(d.language)}` : null,
    `stars: ${d.stars}`,
    d.year ? `year: ${d.year}` : null,
    d.venue ? `venue: ${JSON.stringify(d.venue)}` : null,
    `githubUrl: ${d.githubUrl}`,
    d.homepageUrl ? `homepageUrl: ${d.homepageUrl}` : null,
    d.paperUrl ? `paperUrl: ${d.paperUrl}` : null,
    `pushedAt: ${iso(d.pushedAt)}`,
    d.tags.length > 0 ? `tags: [${d.tags.map((t) => JSON.stringify(t)).join(', ')}]` : null,
    '---',
  ]
    .filter(Boolean)
    .join('\n');

  const sources = projectSources(entry.id, d, guide?.links);
  const links = [...sources]
    .map(([href, label]) => `- [${label}](${new URL(href, SITE)})`)
    .join('\n');
  const body = guide ? [guide.lead, ...guide.paragraphs] : [];
  return `${[
    yaml,
    `# ${title}`,
    ...body,
    guide ? '## References' : '## Take a look here',
    links,
  ].join('\n\n')}\n`;
}
