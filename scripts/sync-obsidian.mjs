import {
  readFileSync,
  readdirSync,
  writeFileSync,
  lstatSync,
  existsSync,
  mkdirSync,
  renameSync,
  linkSync,
  unlinkSync,
} from 'node:fs';
import { createRequire } from 'node:module';
import { randomUUID, createHash } from 'node:crypto';
import { join, basename, dirname } from 'node:path';
import { homedir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

// Use the YAML parser already installed with Astro.
const { parse } = createRequire(import.meta.resolve('astro/loaders'))('yaml');
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const stem = (name) =>
  basename(name)
    .replace(/\.mdx?$/i, '')
    .toLowerCase()
    .replace(/[\s-]+/g, '-');
function read(dir, name) {
  const raw = readFileSync(join(dir, name), 'utf8');
  const fm = raw.match(/^---\r?\n([\s\S]*?)^---\r?\n/m);
  if (!fm || fm.index !== 0) throw Error('missing frontmatter');
  const data = parse(fm[1]);
  if (!data || typeof data !== 'object') throw Error('invalid frontmatter');
  return { raw, data, fm: fm[1] };
}
function files(dir, nested = false) {
  if (!lstatSync(dir).isDirectory()) throw Error('Expected directory: ' + dir);
  return readdirSync(dir, { withFileTypes: true }).flatMap((f) => {
    if (nested && f.isDirectory())
      return files(join(dir, f.name), true).map((child) => join(f.name, child));
    if (f.isDirectory() || f.isSymbolicLink()) throw Error('Review folder or symlink: ' + f.name);
    return f.isFile() && /\.mdx?$/i.test(f.name) ? [f.name] : [];
  });
}
export function validate(post) {
  const { data: d, fm, raw } = post;
  if (!['internal', 'public-draft', 'public'].includes(d.visibility))
    throw Error('missing or unknown visibility');
  if (d.visibility === 'public' ? d.draft !== undefined && d.draft !== false : d.draft !== true)
    throw Error('draft and visibility disagree');
  // Private working notes need no publication metadata and never produce output.
  if (d.visibility === 'internal') return null;
  if (
    ![d.title, d.description, d.pubDate].every((v) => typeof v === 'string' && v.trim()) ||
    !Number.isFinite(Date.parse(d.pubDate)) ||
    !Array.isArray(d.tags) ||
    !d.tags.every((t) => typeof t === 'string')
  )
    throw Error('invalid post metadata');
  if (d.codename !== undefined && (typeof d.codename !== 'string' || !/^[a-z]+$/.test(d.codename)))
    throw Error('invalid codename');
  if (
    d.companionOf !== undefined &&
    (typeof d.companionOf !== 'string' || !slugPattern.test(d.companionOf))
  )
    throw Error('invalid parent');
  if (d.slug !== undefined) throw Error('use a filename instead of slug');
  if (
    d.notes !== undefined &&
    (!Array.isArray(d.notes) ||
      !d.notes.every((n) => typeof n === 'string' && /^\[\[[a-z0-9-]+\]\]$/.test(n)))
  )
    throw Error('invalid note links');
  const clean = fm
    .replace(/^notes:[^\n]*\n(?:[ \t]+-[^\n]*\n)*/m, '')
    .replace(/^visibility:[^\n]*\n/m, '');
  const { visibility, notes, ...rest } = d;
  if (clean === fm || !isDeepStrictEqual(parse(clean), rest))
    throw Error('use a single top-level visibility line');
  return raw.replace(fm, () => clean);
}
function atomic(path, content, check, create = false) {
  const temp = join(dirname(path), '.sync-' + randomUUID());
  writeFileSync(temp, content, { flag: 'wx', mode: 0o600, flush: true });
  try {
    check();
    if (create) linkSync(temp, path);
    else renameSync(temp, path);
  } finally {
    if (existsSync(temp)) unlinkSync(temp);
  }
}
const digest = (raw) => createHash('sha256').update(raw).digest('hex');
export function sync(vault, dest, apply = false, state = join(dirname(dest), '.sync-state')) {
  const names = files(vault, true);
  const existing = files(dest).map((name) => {
    const { raw, data } = read(dest, name);
    const id = stem(name);
    return {
      name,
      id,
      raw,
      draft: !!data.draft,
      route: (data.draft && data.codename) || data.slug || id,
    };
  });
  const results = [];
  const candidates = [];
  const claimed = new Set();
  for (const name of names) {
    const id = stem(name);
    const matches = existing.filter((f) => f.id === id);
    for (const match of matches) claimed.add(match.name);
    try {
      const post = read(vault, name);
      const output = validate(post);
      const { visibility, codename, draft } = post.data;
      const route = (draft && codename) || id;
      const targets = existing.filter((f) => f.id === id || f.route === route);
      if (visibility === 'internal') {
        results.push([
          targets.length ? 'INTERNAL COPY' : 'internal',
          name,
          ...targets.map((f) => f.name),
        ]);
        continue;
      }
      if (!slugPattern.test(id) || !name.endsWith('.md'))
        throw Error('expected a simple Markdown filename');
      const target = id + '.md';
      if (targets.length > 1 || (targets.length && targets[0].name !== target)) {
        results.push(['CONFLICT', name, ...targets.map((f) => f.name)]);
        continue;
      }
      candidates.push({ name, target, route, output, post, old: targets[0] });
    } catch (e) {
      results.push(['BLOCKED', name, e.message, ...matches.map((f) => f.name)]);
    }
  }
  for (const f of existing) if (!claimed.has(f.name)) results.push(['REPO ONLY', f.name]);
  for (const c of candidates) {
    if (
      names.filter((n) => stem(n) === stem(c.name)).length > 1 ||
      candidates.some((other) => other !== c && other.route === c.route)
    ) {
      results.push(['COLLISION', c.name]);
      continue;
    }
    const parent = c.post.data.companionOf;
    if (
      parent &&
      !candidates.some(
        (p) =>
          stem(p.name) === parent && p.name !== c.name && (c.post.data.draft || !p.post.data.draft),
      )
    ) {
      results.push(['BLOCKED', c.name, 'missing or private parent']);
      continue;
    }
    const path = join(dest, c.target);
    const base = join(state, c.target + '.json');
    const prior = existsSync(base) ? JSON.parse(readFileSync(base, 'utf8')) : null;
    // Learn only from equality. Never infer a common ancestor from dates or Git HEAD.
    const old = c.old;
    const same = old?.raw === c.output;
    const trusted = old && prior?.source === c.name && prior.hash === digest(old.raw);
    if (
      !same &&
      (old ? !trusted || old.draft !== !!c.post.data.draft || old.route !== c.route : prior)
    ) {
      results.push(['CONFLICT', c.name, c.target]);
      continue;
    }
    const action = same ? 'equal' : old ? 'update' : 'create';
    if (!apply || (same && trusted)) {
      results.push([same ? action : 'would ' + action, c.name, c.target]);
      continue;
    }
    mkdirSync(state, { recursive: true, mode: 0o700 });
    const hash = digest(c.output);
    // Re-read both paths after staging the new bytes, immediately before replacement.
    const check = () => {
      if (read(vault, c.name).raw !== c.post.raw) throw Error('Vault changed, repeat review');
      if (old && (!lstatSync(path).isFile() || readFileSync(path, 'utf8') !== old.raw))
        throw Error('Destination changed, repeat review');
    };
    check();
    if (!same) {
      if (old) {
        const backup = join(state, c.target + '.' + randomUUID() + '.bak');
        writeFileSync(backup, old.raw, { flag: 'wx', mode: 0o600, flush: true });
        if (readFileSync(backup, 'utf8') !== old.raw) throw Error('Backup mismatch');
        results.push(['backup', backup]);
      }
      atomic(path, c.output, check, !old);
    }
    atomic(base, JSON.stringify({ source: c.name, hash }), () => {
      if (readFileSync(path, 'utf8') !== c.output)
        throw Error('Destination changed before baseline');
    });
    results.push([same ? 'equal' : action + 'd', c.name, c.target]);
  }
  return results;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  if (args.length && args.join(' ') !== '--apply') throw Error('Only --apply is supported');
  const report = sync(
    join(homedir(), 'Obsidian/Blog'),
    fileURLToPath(new URL('../src/blog', import.meta.url)),
    args.length === 1,
    join(
      homedir(),
      'Library/Application Support/urmzd.com/blog-sync',
      digest(fileURLToPath(new URL('../', import.meta.url))).slice(0, 16),
    ),
  );
  for (const row of report) console.log(row.join(' | '));
  if (report.some(([status]) => /^[A-Z]/.test(status))) process.exitCode = 1;
}
