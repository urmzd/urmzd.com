import { getProjects, projectToMarkdown } from '@/lib/llmsContent';

// Preserve the original plain-text link for clients that don't follow HTML redirects.
export async function GET() {
  const entry = (await getProjects()).find(({ id }) => id === 'linear-gp');
  if (!entry) return new Response(null, { status: 404 });
  return new Response(projectToMarkdown(entry), {
    headers: { 'Content-Type': 'text/markdown; charset=utf-8' },
  });
}
