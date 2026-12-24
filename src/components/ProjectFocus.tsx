import { BookOpen, CodeXml, Star } from 'lucide-react';
import { useState } from 'react';
import defaultPrint from '../assets/sections/projects.webp?url';
import type { ExplorerProject } from './ProjectExplorer';
import StatusBadge from './StatusBadge';
import '../styles/project-focus.css';

// Vite emits local image URLs. The browser only requests artwork for visible rows.
const prints = import.meta.glob<string>('../assets/project-art/*.webp', {
  query: '?url',
  import: 'default',
  eager: true,
});

function ProjectVisual({ project }: { project: ExplorerProject }) {
  const [failed, setFailed] = useState<'screen' | 'art'>();
  const { screen, slug } = project;
  const preview = !failed && screen?.length;
  const artwork = prints[`../assets/project-art/${slug}.webp`] ?? defaultPrint;
  if (failed === 'art') return null;

  const framed = preview && slug !== 'urmzd.com';
  const sources = preview ? screen : [artwork];
  const fail = () => setFailed(preview ? 'screen' : 'art');

  return (
    <div
      className={`focus-visual ${framed ? 'is-preview' : 'is-print'}`}
      aria-hidden="true"
      data-project={slug}
    >
      <div className={framed ? 'focus-window' : 'focus-art'}>
        {sources.map((src, i) => (
          <img
            key={src}
            alt=""
            loading="lazy"
            decoding="async"
            className={
              sources.length === 2
                ? i === 0
                  ? 'project-card-image-light'
                  : 'project-card-image-dark'
                : undefined
            }
            src={src}
            onError={fail}
            ref={(el) => {
              // The server-rendered image may have failed before hydration.
              if (el?.complete && !el.naturalWidth && el.offsetWidth) fail();
            }}
          />
        ))}
      </div>
    </div>
  );
}

const month = new Intl.DateTimeFormat('en-US', {
  year: 'numeric',
  month: 'short',
  timeZone: 'UTC',
});

export default function ProjectFocus({ project: p }: { project: ExplorerProject }) {
  const chips = [...new Set([p.language, ...p.tags].filter(Boolean))];
  return (
    <article className="project-focus glass-card">
      <a className="focus-main" href={p.href ?? `/projects/${p.slug}`}>
        <ProjectVisual project={p} />
        <div className="focus-copy">
          <div className="focus-meta">
            <StatusBadge status={p.status} />
            {p.updated && (
              <time dateTime={p.updated}>Updated {month.format(new Date(p.updated))}</time>
            )}
            {!!p.stars && (
              <span className="inline-flex items-center gap-1">
                <Star size={13} aria-hidden="true" />
                {p.stars}
                <span className="sr-only"> stars</span>
              </span>
            )}
          </div>
          <h3>{p.title}</h3>
          <p>{p.description}</p>
          {chips.length > 0 && (
            <div className="focus-tags">
              {chips.slice(0, 3).map((tag) => (
                <span key={tag}>{tag === p.language ? tag : `#${tag}`}</span>
              ))}
              {chips.length > 3 && <span>+{chips.length - 3}</span>}
            </div>
          )}
        </div>
      </a>
      <footer>
        <a
          href={p.article ?? `${p.githubUrl}#readme`}
          aria-label={`${p.article ? 'Article' : 'README'} for ${p.title}`}
        >
          <BookOpen size={16} aria-hidden="true" />
          {p.article ? 'Article' : 'README'}
        </a>
        <a href={p.githubUrl} aria-label={`GitHub for ${p.title}`}>
          <CodeXml size={16} aria-hidden="true" />
          GitHub
        </a>
      </footer>
    </article>
  );
}
