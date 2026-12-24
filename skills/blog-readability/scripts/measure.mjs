import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { parseFrontmatter } from '@astrojs/markdown-remark';
import gfm from 'remark-gfm';
import math from 'remark-math';
import { calculateReadTime } from '../../../src/lib/readTime.ts';

// Use the parser already installed with Astro. Parse only, never execute article code.
const require = createRequire(import.meta.resolve('@astrojs/markdown-remark'));
const parser = require('unified').unified().use(require('remark-parse').default).use(gfm).use(math);

function text(node) {
  if (node.type === 'text') return node.value;
  if (node.type === 'break' || node.type === 'image' || node.type === 'imageReference') return ' ';
  if (node.type === 'inlineCode' || node.type === 'inlineMath') return ' ';
  const value = node.children?.map(text).join('') ?? '';
  return node.type === 'link' && value === node.url ? ' ' : value;
}

function count(value) {
  return value.match(/[\p{L}\p{N}]+(?:[’'\-][\p{L}\p{N}]+|[.,]\d+)*/gu)?.length ?? 0;
}

function minutes(words) {
  return [250, 200].map((rate) => (words / rate).toFixed(1)).join('–');
}

export function measure(source) {
  const { content } = parseFrontmatter(source, { frontmatter: 'empty-with-lines' });
  const sections = [];
  const gaps = [];
  const blocks = [];
  let gap;
  function section(heading, line) {
    const row = { heading, line, prose: 0, figures: 0, tables: 0, displays: 0, code: 0 };
    sections.push(row);
    return row;
  }
  let current = section('Opening', 1);
  let tableWords = 0;
  let captionWords = 0;
  function visit(node) {
    const line = node.position.start.line;
    if (node.type === 'heading') {
      current = section(text(node), line);
      return;
    }
    if (node.type === 'paragraph') {
      const value = text(node).trim();
      const words = count(value);
      if (/^(?:Figure|Fig\.|Table)\s+\d+\b/i.test(value) && node.children[0].type === 'emphasis') {
        captionWords += words;
        return;
      }
      if (words) {
        current.prose += words;
        if (!gap) {
          gap = { start: line, words: 0 };
          gaps.push(gap);
        }
        gap.words += words;
        gap.end = node.position.end.line;
      }
    }
    let kind;
    if (node.type === 'table') kind = 'tables';
    if (node.type === 'math') kind = 'displays';
    if (node.type === 'code') kind = node.lang === 'mermaid' ? 'figures' : 'code';
    if (node.type === 'image' || node.type === 'imageReference') kind = 'figures';
    if (
      node.type === 'html' &&
      /^(?:<!--\s*embed:|<(?:img|svg|iframe|video)\b)/i.test(node.value.trim())
    )
      kind = 'figures';
    if (kind) {
      current[kind]++;
      blocks.push({ line, kind });
      if (kind === 'figures' || kind === 'tables') gap = undefined;
    }
    if (node.type === 'tableCell') tableWords += count(text(node));
    for (const child of node.children ?? []) visit(child);
  }
  visit(parser.parse(content));
  const prose = sections.reduce((sum, row) => sum + row.prose, 0);
  return {
    prose,
    tableWords,
    captionWords,
    sections,
    gaps,
    blocks,
    site: calculateReadTime(content).text,
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const files = process.argv.slice(2);
  if (!files.length) throw Error('Pass one or more Markdown paths.');
  for (const file of files) {
    const result = measure(readFileSync(file, 'utf8'));
    const { prose, tableWords, captionWords, sections, gaps, blocks, site } = result;
    console.log('\n' + file);
    console.log(prose, 'prose words,', minutes(prose), 'min at 200–250 wpm, site:', site);
    console.log('Additional words in tables:', tableWords, 'and captions:', captionWords);
    for (const kind of ['figures', 'tables', 'displays', 'code']) {
      const lines = blocks.filter((b) => b.kind === kind).map((b) => b.line);
      if (lines.length) console.log(lines.length, kind, 'at lines', lines.join(', '));
    }
    const longest = sections.reduce((a, b) => (a.prose >= b.prose ? a : b));
    console.log(
      'Review longest section:',
      longest.heading,
      '(L' + longest.line + '),',
      longest.prose,
      'words,',
      minutes(longest.prose),
      'min',
    );
    console.log('Longest spans between or outside figures and tables, including across headings:');
    for (const { start, end, words } of gaps.sort((a, b) => b.words - a.words).slice(0, 3)) {
      console.log('L' + start + '–' + end, words, 'words,', minutes(words), 'min');
    }
    console.table(sections.map((row) => ({ ...row, minutes: minutes(row.prose) })));
  }
}
