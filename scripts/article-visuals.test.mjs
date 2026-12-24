import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { mdxBodyToMarkdown } from '../src/lib/mdxToMarkdown.ts';
import { articleVisuals, VISUAL_EMBEDS } from '../src/lib/visualEmbeds.ts';

test('visuals retain document order and surrounding callout and disclosure markup', () => {
  const html = '<aside>Text<!-- embed:chat-demo --></aside><details><!--embed:gp-evolution--></details>';
  assert.deepEqual(articleVisuals(html), [
    '<aside>Text', { slug: 'chat-demo' }, '</aside><details>',
    { slug: 'gp-evolution' }, '</details>',
  ]);
});

test('unrecognized names, escaped examples and unrelated comments stay inert', () => {
  const html = '<!-- embed:constructor --><!-- embed:missing -->&lt;!-- embed:chat-demo --&gt;<!-- text -->';
  assert.deepEqual(articleVisuals(html), [html]);
});

test('each registered visual has one native slot and a linked, portable preview', () => {
  for (const [slug, { component, alt }] of Object.entries(VISUAL_EMBEDS)) {
    const marker = `<!-- embed:${slug} -->`;
    const preview = `[![${alt}](https://urmzd.com/images/visuals/${slug}.png)](https://urmzd.com/embed/${slug})`;
    assert.deepEqual(articleVisuals(marker), ['', { slug }, '']);
    assert.equal(mdxBodyToMarkdown(`> ${marker}`), `> ${preview}`);
    assert.equal(mdxBodyToMarkdown(`<${component} client:visible />`), preview);
    assert.ok(existsSync(new URL(`../public/images/visuals/${slug}.png`, import.meta.url)));
  }
});

test('article exports include the eight critical thinking visuals and the welcome timeline', () => {
  for (const [slug, count] of [['critical-thinking', 8], ['welcome', 1]]) {
    const source = readFileSync(new URL(`../src/blog/${slug}.md`, import.meta.url), 'utf8');
    const portable = mdxBodyToMarkdown(source);
    assert.doesNotMatch(portable, /<!--\s*embed:|<iframe/);
    assert.equal(portable.match(/\]\(https:\/\/urmzd\.com\/embed\//g)?.length, count);
  }
});
