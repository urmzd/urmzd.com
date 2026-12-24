import { useEffect, useMemo, useState } from 'react';
import { CATEGORIES, type CategoryId } from '@/data/projectCategories';
import { cn } from '@/lib/utils';
import ProjectCard, { type ProjectCardData } from './ProjectCard';
import ProjectFocus from './ProjectFocus';

export interface ExplorerProject extends ProjectCardData {
  category: CategoryId;
  githubUrl: string;
  article?: string;
  screen?: string[];
}

type Layout = 'focus' | 'classic';

interface ProjectExplorerProps {
  projects: ExplorerProject[];
  initialLayout: Layout;
}

type Filter = CategoryId | 'all';

function CardGrid({
  items,
  layout,
  dense,
}: {
  items: ExplorerProject[];
  layout: Layout;
  dense?: boolean;
}) {
  return (
    <ul
      className={cn(
        'grid gap-5',
        layout === 'classic' && 'sm:grid-cols-2',
        layout === 'classic' && dense && 'lg:grid-cols-3',
      )}
    >
      {items.map((p) => (
        <li key={p.slug} className="min-w-0">
          {layout === 'focus' ? <ProjectFocus project={p} /> : <ProjectCard project={p} />}
        </li>
      ))}
    </ul>
  );
}

export default function ProjectExplorer({ projects, initialLayout }: ProjectExplorerProps) {
  const [layout, setLayout] = useState(initialLayout);
  const [category, setCategory] = useState<Filter>('all');

  // Hydrate from the URL after mount so server and client render the same HTML.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const selected = params.get('category');
    if (CATEGORIES.some((c) => c.id === selected)) setCategory(selected as CategoryId);
    if (import.meta.env.DEV) {
      const view = params.get('view');
      if (view === 'focus' || view === 'classic') setLayout(view);
    }
  }, []);

  function selectCategory(next: Filter) {
    setCategory(next);
    const url = new URL(window.location.href);
    url.searchParams.delete('q');
    if (next === 'all') url.searchParams.delete('category');
    else url.searchParams.set('category', next);
    window.history.replaceState({}, '', url.toString());
  }

  const counts = useMemo(() => {
    const c = new Map<Filter, number>([['all', projects.length]]);
    for (const p of projects) c.set(p.category, (c.get(p.category) ?? 0) + 1);
    return c;
  }, [projects]);

  const visible = category === 'all' ? projects : projects.filter((p) => p.category === category);
  const active = visible.filter((p) => p.status === 'active');
  const archived = visible.filter((p) => p.status === 'archived');
  const sections = CATEGORIES.map((c) => ({
    ...c,
    items: active.filter((p) => p.category === c.id),
  })).filter((s) => s.items.length > 0);

  const pills: { id: Filter; label: string }[] = [
    { id: 'all', label: 'All' },
    ...CATEGORIES.map((c) => ({ id: c.id, label: c.label })),
  ];

  return (
    <div>
      <div className="mb-7 space-y-3">
        <fieldset className="flex flex-wrap gap-2">
          <legend className="sr-only">Filter by category</legend>
          {pills.map((pill) => {
            const selected = category === pill.id;
            const n = counts.get(pill.id) ?? 0;
            return (
              <button
                key={pill.id}
                type="button"
                aria-pressed={selected}
                onClick={() => selectCategory(pill.id)}
                className={cn(
                  'glass-pill inline-flex min-h-11 items-center gap-2 rounded-full px-3.5 py-1.5 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
                  selected
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {pill.label}
                <span className="text-xs tabular-nums">{n}</span>
              </button>
            );
          })}
        </fieldset>

        <p className="text-sm text-muted-foreground" aria-live="polite">
          {visible.length === 0
            ? 'No projects match.'
            : `${active.length} active, ${archived.length} archived`}
        </p>
      </div>

      {visible.length === 0 && (
        <div className="glass-card rounded-xl p-8 text-center">
          <p className="mb-4 text-muted-foreground">No projects in this category.</p>
          <button
            type="button"
            onClick={() => selectCategory('all')}
            className="glass-pill rounded-full px-4 py-2 text-sm text-foreground"
          >
            Show all projects
          </button>
        </div>
      )}

      {sections.map((s) => (
        <section key={s.id} aria-labelledby={`cat-${s.id}`} className="mb-14">
          <div className="mb-5">
            <h2 id={`cat-${s.id}`} className="text-2xl font-semibold">
              {s.label}
            </h2>
            <p className="text-sm text-muted-foreground">{s.blurb}</p>
          </div>
          <CardGrid items={s.items} layout={layout} />
        </section>
      ))}

      {archived.length > 0 && (
        <section aria-labelledby="cat-archived" className="mt-4 border-t border-border pt-10">
          <div className="mb-5">
            <h2 id="cat-archived" className="text-2xl font-semibold">
              Archived
            </h2>
            <p className="text-sm text-muted-foreground">
              Finished, superseded or paused. Code stays public and read-only.
            </p>
          </div>
          <CardGrid items={archived} layout={layout} dense />
        </section>
      )}
    </div>
  );
}
