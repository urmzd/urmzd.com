import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { parseFrontmatter } from '@astrojs/markdown-remark';
import { chromium } from 'playwright';
import sharp from 'sharp';

const dir = process.argv[2];
if (!dir) throw Error('Provide a fresh output directory');
await mkdir(dir, { recursive: true });
if ((await readdir(dir)).length) throw Error('Use an empty output directory for each review');
const base = 'http://127.0.0.1:4321';
const browser = await chromium.launch({ channel: 'chrome' });
const cards = [],
  report = [];
try {
  const page = await browser.newPage({ javaScriptEnabled: false });
  await page.route('**/*', (route) =>
    route.request().isNavigationRequest() &&
    route
      .request()
      .url()
      .startsWith(base + '/')
      ? route.continue()
      : route.abort(),
  );
  for (const file of (await readdir('src/blog')).sort()) {
    if (!/\.mdx?$/.test(file)) continue;
    const source = await readFile(join('src/blog', file), 'utf8');
    const { frontmatter } = parseFrontmatter(source);
    const draft = frontmatter.draft === true;
    const slug = (draft && frontmatter.codename) || file.replace(/\.mdx?$/, '');
    const response = await page.goto(base + '/blog/' + slug + '/');
    if (file === 'becoming-a-unicorn-developer-with-agents.md') {
      if (response.status() !== 404) throw Error('Internal page exposed');
      if ((await fetch(base + '/og/' + slug + '.png')).status !== 404)
        throw Error('Card exists without a page: ' + slug);
      console.log('Excluded:', slug);
      continue;
    }
    const meta = await page.evaluate(() =>
      Object.fromEntries(
        Array.from(document.querySelectorAll('meta[property],meta[name]'), (m) => [
          m.getAttribute('property') || m.name,
          m.content,
        ]),
      ),
    );
    const url = new URL(meta['og:image']);
    const image = await fetch(base + url.pathname + url.search);
    if (!image.ok) throw Error(slug + ' returned ' + image.status);
    const buf = Buffer.from(await image.arrayBuffer());
    const { width, height, format } = await sharp(buf).metadata();
    const ok =
      response.ok() &&
      image.ok &&
      image.headers.get('content-type') === 'image/png' &&
      format === 'png' &&
      width === 1200 &&
      height === 630 &&
      meta['twitter:card'] === 'summary_large_image' &&
      meta['og:type'] === 'article' &&
      meta['og:title'] === 'urmzd | ' + frontmatter.title &&
      meta['og:description'] === frontmatter.description &&
      meta['og:image:alt'] === meta['og:title'] &&
      (await page.locator('link[rel="canonical"]').getAttribute('href')) === meta['og:url'] &&
      meta['og:url'] === 'https://urmzd.com/blog/' + slug + '/' &&
      ['title', 'description', 'image'].every(
        (k) => meta['og:' + k] && meta['og:' + k] === meta['twitter:' + k],
      ) &&
      !!meta.robots?.includes('noindex') === draft &&
      url.origin === 'https://urmzd.com' &&
      url.pathname === '/og/' + slug + '.png' &&
      url.search === '?v=4' &&
      meta['og:image:width'] === '1200' &&
      meta['og:image:height'] === '630' &&
      meta['og:image:alt'] === meta['twitter:image:alt'] &&
      !report.some((item) => item.meta['og:image'] === url.href);
    report.push({ slug, draft, width, height, ok, meta });
    if (!ok) process.exitCode = 1;
    console.log(slug, width, height, ok, url.href);
    await writeFile(join(dir, slug + '.png'), buf);
    cards.push({ draft, input: await sharp(buf).resize(360, 189).png().toBuffer() });
  }
  await writeFile(join(dir, 'metadata.json'), JSON.stringify(report, null, 2));
  await sheet(cards).png().toFile(join(dir, 'feed.png'));
  const published = cards.filter((card) => !card.draft);
  if (!process.exitCode && published.length)
    await sheet(published).jpeg({ quality: 93 }).toFile(join(dir, 'published.jpg'));
} finally {
  await browser.close();
}

function sheet(items) {
  return sharp({
    create: {
      width: 1110,
      height: Math.ceil(items.length / 3) * 199,
      channels: 3,
      background: '#eee',
    },
  }).composite(
    items.map(({ input }, i) => ({
      input,
      left: (i % 3) * 370 + 5,
      top: Math.floor(i / 3) * 199 + 5,
    })),
  );
}
