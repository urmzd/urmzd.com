import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';
import remarkFigureCaptions from '../src/lib/remark-figure-captions.ts';

const text = (value) => ({ type: 'text', value });
const paragraph = (...children) => ({ type: 'paragraph', children });
const run = (node) => {
  remarkFigureCaptions()({ type: 'root', children: [node] });
  return node;
};

test('a figure caption gets a bold label and keeps its other markup', () => {
  const link = { type: 'link', url: '/x', children: [text('source')] };
  const node = run(paragraph({ type: 'emphasis', children: [text('Figure 12 — Two routes. See '), link] }));
  assert.deepEqual(node.data.hProperties.className, ['figure-caption']);
  assert.deepEqual(node.children, [
    { type: 'strong', children: [text('Figure 12.')] },
    text(' Two routes. See '),
    link,
  ]);
});

test('other emphasis stays as written', () => {
  for (const node of [
    paragraph({ type: 'emphasis', children: [text('Figure skating — a sport')] }),
    paragraph({ type: 'emphasis', children: [text('Figure 1 — Text')] }, text(' and more')),
    paragraph(text('Figure 1 — Text')),
  ]) {
    const before = structuredClone(node);
    assert.deepEqual(run(node), before);
  }
});

test('every figure caption in the blog uses the form the plugin reads', () => {
  const dir = new URL('../src/blog/', import.meta.url);
  for (const file of readdirSync(dir)) {
    for (const line of readFileSync(new URL(file, dir), 'utf8').split('\n')) {
      if (/^[*_]{1,3}Fig(ure|\.)/.test(line)) assert.match(line, /^\*Figure \d+ — .+\*$/, `${file}: ${line.slice(0, 60)}`);
    }
  }
});

test('display math cannot scroll up and down inside its own box', () => {
  const css = readFileSync(new URL('../src/styles/global.css', import.meta.url), 'utf8');
  const rules = [...css.matchAll(/^\.prose \.katex-display \{([^}]*)\}/gm)].map(([, body]) => body).join('');
  assert.match(rules, /overflow-y: hidden/);
  assert.match(rules, /padding-block: /);
});

test('tables are centered in the article column', () => {
  const css = readFileSync(new URL('../src/styles/global.css', import.meta.url), 'utf8');
  const rule = css.match(/^\.prose table \{([^}]*)\}/m)?.[1] ?? '';
  assert.match(rule, /width: fit-content/);
  assert.match(rule, /margin-inline: auto/);
});
