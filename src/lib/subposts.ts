import type { CollectionEntry } from 'astro:content';

type Post = CollectionEntry<'blog'>;

/** Subposts of a guide, in the order the guide links to them. */
export function subpostsOf(guide: Post, posts: Post[]): Post[] {
  const body = guide.body ?? '';
  // The guide marks each link with the subpost ID, which is also the return anchor.
  const position = ({ id }: Post) => {
    const index = body.indexOf(`id="${id}"`);
    return index < 0 ? body.length : index;
  };
  return posts
    .filter((post) => post.data.companionOf?.id === guide.id)
    .sort((a, b) => position(a) - position(b));
}

/** Posts that get their own row. A subpost gets one only when its guide is not in the list. */
export function topLevelPosts(posts: Post[]): Post[] {
  const ids = new Set(posts.map(({ id }) => id));
  return posts.filter(({ data }) => !data.companionOf || !ids.has(data.companionOf.id));
}
