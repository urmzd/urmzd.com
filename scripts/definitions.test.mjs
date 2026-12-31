import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';

// People skim definitions, so a group of them is a list and not a paragraph.
test('two or more definitions are a numbered list', () => {
  const dir = new URL('../src/blog/', import.meta.url);
  for (const file of readdirSync(dir)) {
    for (const paragraph of readFileSync(new URL(file, dir), 'utf8').split(/\n\s*\n/)) {
      if (/^\s*(?:[-*>|]|\d+\.)\s/.test(paragraph)) continue;
      const terms = paragraph.match(/(?:^|[.;] )\*\*[^*.?!]+\*\*,? (?!:)/g) ?? [];
      assert.ok(terms.length < 2, `${file}: list these definitions: ${paragraph.trim().slice(0, 80)}`);
    }
  }
});
