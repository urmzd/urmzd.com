import type { CollectionEntry } from 'astro:content';

// Explicit editorial associations only. A mention or tag isn't a project story.
const stories = new Map([
  ['urmzd.com', 'welcome'],
  ['humagen', 'humagen'],
  ['humagen-cli', 'humagen-cli'],
  ['linear-gp', 'linear-gp'],
  ['rlgp-thesis', 'rlgp-thesis'],
  ['md-classifier', 'md-classifier'],
]);

export function projectPost(project: string, posts: CollectionEntry<'blog'>[], now = new Date()) {
  const id = stories.get(project);
  if (!id) return;
  return posts.find(
    (post) =>
      post.id === id &&
      post.data.draft === false &&
      post.data.pubDate instanceof Date &&
      post.data.pubDate <= now,
  );
}

// These repositories link their papers in the README rather than SHOWCASE metadata.
const thesis = 'https://arxiv.org/pdf/2601.09736';
const papers = new Map([
  ['linear-gp', { label: 'Related thesis', href: thesis }],
  ['rlgp-thesis', { label: 'Thesis', href: thesis }],
  [
    'md-classifier',
    { label: 'Paper', href: 'https://github.com/urmzd/md-classifier/blob/main/report.pdf' },
  ],
  [
    'lepus-classifier',
    {
      label: 'Report',
      href: 'https://github.com/urmzd/lepus-classifier/blob/main/docs/report-docs/lepus-classifier-report.pdf',
    },
  ],
]);

export function researchPaper(id: string, paperUrl?: string) {
  return paperUrl ? { label: 'Paper', href: paperUrl } : papers.get(id);
}

// The framework came from the thesis. Its GitHub research topic describes its use.
export function portfolioKind(id: string, kind: 'project' | 'research') {
  return id === 'linear-gp' ? 'project' : kind;
}

export function projectSources(
  id: string,
  data: { githubUrl: string; homepageUrl?: string; paperUrl?: string },
  links: [label: string, href: string][] = [],
) {
  const sources = new Map<string, string>();
  const paper = researchPaper(id, data.paperUrl);
  if (paper) sources.set(paper.href, `${paper.label} PDF`);
  for (const [label, href] of links) sources.set(href, label);
  const home = data.homepageUrl;
  if (
    home &&
    !['projects', 'research'].some(
      (section) => home.replace(/\/$/, '') === `https://urmzd.com/${section}/${id}`,
    ) &&
    !sources.has(home)
  ) {
    sources.set(home, home.startsWith('https://arxiv.org/') ? 'arXiv abstract' : 'Homepage');
  }
  sources.set(data.githubUrl, id === 'rlgp-thesis' ? 'Thesis source on GitHub' : 'GitHub');
  sources.set(`${data.githubUrl}#readme`, 'README');
  return sources;
}
