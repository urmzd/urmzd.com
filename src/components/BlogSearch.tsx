'use client';

import { X } from 'lucide-react';
import { MotionConfig } from 'motion/react';
import { useEffect, useMemo, useState } from 'react';
import SubpostList, { type Subpost } from './SubpostList';

interface BlogPost {
  id: string;
  cover?: string;
  title: string;
  description: string;
  pubDate: string;
  readTime?: string;
  tags?: string[];
  draft?: boolean;
  subposts?: (Subpost & { tags: string[] })[];
}

interface BlogSearchProps {
  posts: BlogPost[];
  initialLayout: 'faded' | 'grid';
}

function BlogArt({ src, eager }: { src: string; eager: boolean }) {
  const [failed, setFailed] = useState(false);
  if (failed) return null;
  return (
    <img
      className="blog-art"
      alt=""
      src={src}
      loading={eager ? 'eager' : 'lazy'}
      onError={() => setFailed(true)}
      ref={(image) => {
        // A cached error may have fired before hydration.
        if (image?.complete && !image.naturalWidth) setFailed(true);
      }}
    />
  );
}

export default function BlogSearch({ posts, initialLayout }: BlogSearchProps) {
  // Only local previews can override the default layout.
  const [layout, setLayout] = useState(initialLayout);
  const [activeTag, setActiveTag] = useState<string | null>(null);
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const view = params.get('view');
    if (import.meta.env.DEV && (view === 'grid' || view === 'faded')) setLayout(view);
    setActiveTag(params.get('tag'));
  }, []);

  const filteredPosts = useMemo(
    () =>
      activeTag
        ? posts.filter((p) =>
            [p, ...(p.subposts ?? [])].some(({ tags }) => tags?.includes(activeTag)),
          )
        : posts,
    [posts, activeTag],
  );

  const clearTag = () => {
    setActiveTag(null);
    const url = new URL(window.location.href);
    url.searchParams.delete('tag');
    window.history.replaceState({}, '', url.toString());
  };

  return (
    <MotionConfig reducedMotion="user">
      <search className="blog-search">
        {activeTag && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <span>Tagged</span>
            <button
              type="button"
              onClick={clearTag}
              aria-label={`Remove tag filter ${activeTag}`}
              className="glass-pill inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-sm text-foreground"
            >
              #{activeTag}
              <X className="size-3" aria-hidden="true" />
            </button>
          </div>
        )}

        <div className="empty:hidden" aria-live="polite" aria-atomic="true">
          {activeTag && (
            <p className="blog-search-count">
              {filteredPosts.length === 0
                ? 'No posts found'
                : `Found ${filteredPosts.length} post${filteredPosts.length === 1 ? '' : 's'}`}
            </p>
          )}
        </div>

        {filteredPosts.length === 0 ? (
          !activeTag && <p className="text-muted-foreground">No posts yet. Check back soon!</p>
        ) : (
          <ul className="blog-list" data-layout={layout}>
            {filteredPosts.map((post, index) => (
              <li key={post.id} className="min-w-0">
                <article className="blog-entry glass-card">
                  {post.cover && <BlogArt src={post.cover} eager={index < 3} />}
                  <div className="blog-copy">
                    <div className="blog-meta">
                      <time dateTime={post.pubDate}>
                        {new Date(post.pubDate).toLocaleDateString('en-US', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric',
                          timeZone: 'UTC',
                        })}
                      </time>
                      {post.readTime && (
                        <>
                          <span aria-hidden="true">·</span>
                          {post.readTime}
                        </>
                      )}
                      {post.draft && (
                        <span className="glass-pill rounded-full px-2 py-0.5 text-xs">Draft</span>
                      )}
                    </div>
                    <h2>
                      <a href={`/blog/${post.id}`} className="blog-link">
                        {post.title}
                      </a>
                    </h2>
                    <p>{post.description}</p>
                    {!!post.tags?.length && (
                      <div className="blog-tags">
                        {post.tags.map((tag) => (
                          <span key={tag}>#{tag}</span>
                        ))}
                      </div>
                    )}
                    {!!post.subposts?.length && (
                      <SubpostList
                        guideId={post.id}
                        posts={post.subposts}
                        className="relative mt-2"
                      />
                    )}
                  </div>
                </article>
              </li>
            ))}
          </ul>
        )}
      </search>
    </MotionConfig>
  );
}
