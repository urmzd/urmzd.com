import { cn } from '@/lib/utils';

export interface Subpost {
  id: string;
  title: string;
  readTime: string;
}

interface SubpostListProps {
  guideId: string;
  posts: Subpost[];
  className?: string;
}

export default function SubpostList({ guideId, posts, className }: SubpostListProps) {
  if (!posts.length) return null;
  const labelId = `subposts-${guideId}`;
  return (
    <div className={cn('border-t border-border pt-3', className)}>
      <div id={labelId} className="text-[.825rem] text-muted-foreground">
        Subposts
      </div>
      <ul
        aria-labelledby={labelId}
        className="mt-2 grid grid-cols-[minmax(0,max-content)_auto] justify-start gap-x-4"
      >
        {posts.map((post) => (
          <li key={post.id} className="col-span-2 grid grid-cols-subgrid items-center">
            <a
              href={`/blog/${post.id}`}
              className="flex min-h-11 items-center py-1 text-[.95rem] font-semibold leading-snug text-[var(--link)] underline underline-offset-4 sm:min-h-8"
            >
              {post.title}
            </a>
            <span className="whitespace-nowrap text-[.825rem] text-muted-foreground">
              {post.readTime}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
