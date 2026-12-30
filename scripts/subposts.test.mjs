import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { subpostsOf, topLevelPosts } from '../src/lib/subposts.ts';

const post = (id, parent, body = '') => ({
  id,
  body,
  data: { companionOf: parent && { collection: 'blog', id: parent } },
});
const ids = (posts) => posts.map(({ id }) => id);

test('subposts follow the order of their links in the guide', () => {
  const guide = post('guide', undefined, '<aside id="zebra"></aside><aside id="apple"></aside>');
  const posts = [post('unlinked', 'guide'), post('apple', 'guide'), guide, post('zebra', 'guide'), post('other')];
  assert.deepEqual(ids(subpostsOf(guide, posts)), ['zebra', 'apple', 'unlinked']);
  assert.deepEqual(subpostsOf(post('other'), posts), []);
});

test('a subpost is listed under its guide and never loses its only row', () => {
  const guide = post('guide');
  const subpost = post('detail', 'guide');
  assert.deepEqual(ids(topLevelPosts([subpost, guide, post('other')])), ['guide', 'other']);
  assert.deepEqual(ids(topLevelPosts([subpost, post('other')])), ['detail', 'other']);
});

test('every companion in the blog has a guide that links back to it', () => {
  const dir = new URL('../src/blog/', import.meta.url);
  for (const file of readdirSync(dir)) {
    const parent = readFileSync(new URL(file, dir), 'utf8').match(/^companionOf: (.+)$/m)?.[1];
    if (!parent) continue;
    const id = file.replace(/\.mdx?$/, '');
    const guide = readFileSync(new URL(`${parent}.md`, dir), 'utf8');
    assert.ok(guide.includes(`id="${id}"`), `${parent} has no anchor for ${id}`);
    assert.ok(guide.includes(`href="/blog/${id}/"`), `${parent} has no link to ${id}`);
  }
});
