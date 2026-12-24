import { type SocialLink, socialLinks } from '@/data/socialLinks';

const groups: Record<string, SocialLink['icon'][]> = {
  Contact: ['email', 'linkedin'],
  Work: ['github', 'arxiv', 'behance'],
  Packages: ['npm', 'cargo', 'pypi'],
  Follow: ['x', 'rss'],
};

const byIcon = new Map(socialLinks.map((link) => [link.icon, link]));

export default function SocialLinksGrid() {
  return (
    <nav
      aria-label="Profile links"
      className="grid content-start gap-y-1 border-border border-t pt-5 sm:grid-cols-2 sm:gap-y-5 lg:grid-cols-1 lg:border-t-0 lg:pt-2"
    >
      {Object.entries(groups).map(([heading, icons]) => (
        <div
          key={heading}
          className="grid grid-cols-[min(29vw,7.5rem)_1fr] items-baseline sm:block"
        >
          <h2 className="font-semibold text-muted-foreground text-xs uppercase tracking-widest">
            {heading}
          </h2>
          <ul className="flex flex-wrap gap-x-3 min-[360px]:gap-x-5 sm:mt-1.5">
            {icons.map((icon) => {
              const link = byIcon.get(icon);
              return link ? (
                <li key={icon}>
                  <a
                    href={link.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-11 min-w-8 items-center font-medium text-[var(--link)] underline-offset-4 hover:underline focus-visible:underline"
                  >
                    {link.title}
                  </a>
                </li>
              ) : null;
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}
