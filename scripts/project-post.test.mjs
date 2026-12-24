import assert from 'node:assert/strict';
import test from 'node:test';
import { projectPost, researchPaper } from '../src/lib/projectPost.ts';

const now = new Date('2026-12-24');
const published = { draft: false, pubDate: new Date('2026-01-31') };

test('research notes require an explicit association and an eligible publication date', () => {
  const ids = ['linear-gp', 'rlgp-thesis', 'md-classifier'];
  const posts = ids.map((id) => ({ id, data: published }));
  for (const post of posts) {
    assert.equal(projectPost(post.id, posts, now), post);
    assert.equal(projectPost(post.id, posts.filter((p) => p !== post), now), undefined);
    for (const override of [{ draft: true }, { pubDate: null }, { pubDate: new Date('2027-01-01') }]) {
      const data = { ...published, ...override };
      assert.equal(projectPost(post.id, [{ id: post.id, data }], now), undefined);
    }
  }
  const lepus = { id: 'lepus-classifier', data: published };
  assert.equal(projectPost(lepus.id, [lepus], now), undefined);
});

test('research links distinguish related work and prefer supplied paper metadata', () => {
  const thesis = 'https://arxiv.org/pdf/2601.09736';
  assert.deepEqual(researchPaper('linear-gp'), { label: 'Related thesis', href: thesis });
  assert.deepEqual(researchPaper('rlgp-thesis'), { label: 'Thesis', href: thesis });
  assert.equal(researchPaper('md-classifier').href, 'https://github.com/urmzd/md-classifier/blob/main/report.pdf');
  assert.equal(researchPaper('lepus-classifier').href, 'https://github.com/urmzd/lepus-classifier/blob/main/docs/report-docs/lepus-classifier-report.pdf');
  assert.equal(researchPaper('linear-gp', 'https://example.org/paper').href, 'https://example.org/paper');
  assert.equal(researchPaper('other'), undefined);
});

test('selects the published site introduction by its explicit association', () => {
  const post = { id: 'welcome', data: published };
  assert.equal(projectPost('urmzd.com', [post], now), post);
});

test('falls back for absent, draft, undated or future posts', () => {
  assert.equal(projectPost('humagen', [], now), undefined);
  for (const data of [
    { ...published, draft: true, codename: 'preview' },
    { draft: false },
    { ...published, pubDate: new Date('2027-01-01') },
  ]) {
    assert.equal(projectPost('humagen', [{ id: 'humagen', data }], now), undefined);
  }
});

test('keeps related repositories distinct and ignores incidental matches', () => {
  const post = { id: 'humagen-cli', data: { ...published, tags: ['humagen'] } };
  assert.equal(projectPost('humagen-cli', [post], now), post);
  assert.equal(projectPost('humagen', [post], now), undefined);
  assert.equal(projectPost('tools', [{ id: 'tools', data: published }], now), undefined);
});
