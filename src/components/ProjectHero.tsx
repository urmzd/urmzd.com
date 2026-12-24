import { Star } from 'lucide-react';
import ShareButton from './ShareButton';
import StatusBadge, { type ProjectStatus } from './StatusBadge';

export interface ProjectHeroData {
  title: string;
  description: string;
  kind: 'research' | 'project';
  status: ProjectStatus;
  language?: string;
  stars: number;
  pushedAt: Date;
  year?: number;
  venue?: string;
}

export default function ProjectHero({ project }: { project: ProjectHeroData }) {
  return (
    <header className="mb-7 border-border border-b pt-24 pb-5">
      <div className="mb-4 flex flex-wrap items-center gap-3 text-muted-foreground text-sm">
        <a
          href={project.kind === 'research' ? '/research' : '/projects'}
          className="text-[var(--link)] underline-offset-4 hover:underline"
        >
          {project.kind === 'research' ? 'Academia' : 'Projects'}
        </a>
        <StatusBadge status={project.status} />
      </div>
      <h1 className="font-semibold text-4xl leading-[1.05] tracking-tight [overflow-wrap:anywhere] sm:text-5xl">
        {project.title}
      </h1>
      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-muted-foreground text-sm">
        {project.year && <span>{project.year}</span>}
        {project.venue && <span>{project.venue}</span>}
        {project.language && <span>{project.language}</span>}
        {project.stars > 0 && (
          <span className="inline-flex items-center gap-1">
            <Star className="h-3.5 w-3.5" aria-label="Stars" /> {project.stars}
          </span>
        )}
        <span>
          Updated{' '}
          {project.pushedAt.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            timeZone: 'UTC',
          })}
        </span>
        <ShareButton
          url={typeof window !== 'undefined' ? window.location.href : ''}
          title={project.title}
          description={project.description}
        />
      </div>
    </header>
  );
}
