import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';

// A worked example states what it assumes, what follows and what that means, in that order.
test('worked examples run from Assume to Then to So', () => {
  const dir = new URL('../src/blog/', import.meta.url);
  let examples = 0;
  for (const file of readdirSync(dir)) {
    const steps = [
      ...readFileSync(new URL(file, dir), 'utf8').matchAll(/^(?:\*\*(Assume|Then|So)\b|(#{2,3}) )/gm),
    ].map(([, step]) => step ?? 'heading');
    steps.forEach((step, i) => {
      if (step === 'heading') return;
      const next = { Assume: 'Then', Then: 'So' }[step];
      if (next) assert.equal(steps[i + 1], next, `${file}: "${step}" needs "${next}" after it`);
      else assert.equal(steps[i - 1], 'Then', `${file}: "So" needs "Then" before it`);
      if (step === 'Assume') examples++;
    });
  }
  assert.ok(examples > 0);
});
