import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  renameSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  writeFileSync,
} from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { sync } from './sync-obsidian.mjs';
function setup() {
  const root = mkdtempSync(join(tmpdir(), 'blog-test-'));
  const v = join(root, 'Blog'),
    d = join(root, 'mirror');
  mkdirSync(v);
  mkdirSync(d);
  const save = (status, draft = true, name = 'A Post.md', extra = '') =>
    writeFileSync(
      join(v, name),
      '---\ntitle: A\ndescription: B\npubDate: 2026-01-02\ntags: [tech]\ndraft: ' +
        draft +
        '\n' +
        (status ? 'visibility: ' + status + '\n' : '') +
        extra +
        '---\nHello',
    );
  return { v, d, save, run: (apply = true) => sync(v, d, apply).map((row) => row[0]) };
}
test('invalid, missing, contradictory and internal stay outside the site', () => {
  const { d, save, run } = setup();
  for (const [s, draft] of [
    ['internal', true],
    ['typo', false],
    ['', false],
    ['public', true],
    ['public-draft', false],
    ['internal', false],
  ]) {
    save(s, draft);
    run();
    assert.deepEqual(readdirSync(d), []);
  }
  save('internal', true, 'A Post.md', 'visibility: public-draft\n');
  run();
  assert.deepEqual(readdirSync(d), []);
});
test('internal to public draft, then public or internal preserves existing copy', () => {
  const { d, save, run } = setup();
  save('internal');
  assert.deepEqual(run(), ['internal']);
  save('public-draft');
  assert.deepEqual(run(false), ['would create']);
  assert.deepEqual(readdirSync(d), []);
  assert.deepEqual(run(), ['created']);
  const read = () => readFileSync(join(d, 'a-post.md'), 'utf8');
  const saved = read();
  assert.match(saved, /draft: true/);
  assert.doesNotMatch(saved, /visibility:/);
  assert.deepEqual(run(), ['equal']);
  save('public', false);
  assert.deepEqual(run(), ['CONFLICT']);
  save('internal');
  assert.deepEqual(run(), ['INTERNAL COPY']);
  assert.equal(read(), saved);
});
test('preserve repo-only, public, edited and withdrawn copies', () => {
  const { d, save, run } = setup();
  writeFileSync(join(d, 'other.md'), '---\ntitle: Other\n---\nbody');
  save('public', false);
  assert.deepEqual(run(), ['REPO ONLY', 'created']);
  save('public-draft');
  assert.ok(run().includes('CONFLICT'));
  save('public', false, 'A Post.md', 'updatedDate: 2026-02-01\n');
  assert.ok(run().includes('updated'));
  assert.match(readFileSync(join(d, 'a-post.md'), 'utf8'), /draft: false/);
  assert.match(readFileSync(join(d, 'other.md'), 'utf8'), /body/);
});
test('ambiguous filenames and duplicate codenames fail closed', () => {
  const { d, save, run } = setup();
  for (const n of ['First.md', 'Second.md', 'A Post.md', 'a-post.md'])
    save('public-draft', true, n, n.startsWith('A') || n.startsWith('a') ? '' : 'codename: dupe\n');
  assert.deepEqual(run(), Array(4).fill('COLLISION'));
  assert.deepEqual(readdirSync(d), []);
});
test('nested, guarded repeat edits and recovery', () => {
  const { v, d, save, run } = setup();
  mkdirSync(join(v, 'guide'));
  const note = 'guide/A Post.md';
  save('public-draft', true, note, 'notes: ["[[guide]]"]\n');
  assert.deepEqual(run(), ['created']);
  const path = join(d, 'a-post.md'),
    read = () => readFileSync(path, 'utf8');
  const original = read();
  for (const text of ['second', 'third']) {
    const before = read();
    writeFileSync(join(v, note), readFileSync(join(v, note), 'utf8') + text);
    assert.deepEqual(run(false), ['would update']);
    assert.equal(read(), before);
    const report = sync(v, d, true);
    assert.equal(readFileSync(report[0][1], 'utf8'), before);
    assert.ok(read().endsWith(text));
    assert.deepEqual(run(), ['equal']);
  }
  writeFileSync(path, original);
  assert.deepEqual(run(), ['CONFLICT']);
  assert.equal(read(), original);
});
test('no baseline, local edits, simultaneous edits and withdrawal never overwrite', () => {
  const { d, save, run } = setup();
  const path = join(d, 'a-post.md');
  save('public-draft');
  run();
  writeFileSync(path, readFileSync(path, 'utf8') + 'local');
  assert.deepEqual(run(), ['CONFLICT']);
  save('public-draft', true, 'A Post.md', 'updatedDate: 2026-03-02\n');
  assert.deepEqual(run(), ['CONFLICT']);
  save('internal');
  assert.deepEqual(run(), ['INTERNAL COPY']);
  assert.ok(readFileSync(path, 'utf8').endsWith('local'));
  const other = setup();
  other.save('public-draft');
  writeFileSync(join(other.d, 'a-post.md'), readFileSync(path));
  assert.deepEqual(other.run(), ['CONFLICT']);
});
test('matching copies bootstrap trust, then a local edit prevents the next update', () => {
  const { d, v, save, run } = setup();
  save('public-draft', true, 'A Post.md', 'notes:\n  - "[[guide]]"\n');
  const file = join(v, 'A Post.md'),
    mirror = join(d, 'a-post.md');
  const bytes = readFileSync(file, 'utf8').replace(
    'visibility: public-draft\nnotes:\n  - "[[guide]]"\n',
    '',
  );
  writeFileSync(mirror, bytes);
  assert.deepEqual(run(false), ['equal']);
  assert.deepEqual(run(), ['equal']);
  writeFileSync(file, readFileSync(file, 'utf8') + 'edit');
  assert.deepEqual(run(false), ['would update']);
  writeFileSync(mirror, bytes + 'other pane');
  assert.deepEqual(run(), ['CONFLICT']);
  assert.equal(readFileSync(mirror, 'utf8'), bytes + 'other pane');
});
test('a missing vault note never deletes its mirror', () => {
  const { v, d, save, run } = setup();
  save('public-draft');
  run();
  renameSync(join(v, 'A Post.md'), join(v, 'hold.txt'));
  assert.deepEqual(run(), ['REPO ONLY']);
  assert.deepEqual(readdirSync(d), ['a-post.md']);
});

test('internal notes need no publication fields, even in nested folders with spaces', () => {
  const { v, d, run } = setup();
  mkdirSync(join(v, 'Project Name'));
  writeFileSync(join(v, 'Project Name', 'Not ready.md'), '---\nvisibility: internal\ndraft: true\n---\n');
  assert.deepEqual(run(), ['internal']);
  assert.deepEqual(readdirSync(d), []);
});
