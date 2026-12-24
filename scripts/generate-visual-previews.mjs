#!/usr/bin/env node

// Run against a local build with an installed Playwright browser.
// PLAYWRIGHT_CHANNEL=chrome node scripts/generate-visual-previews.mjs http://127.0.0.1:4322
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { VISUAL_EMBEDS } from '../src/lib/visualEmbeds.ts';

const output = join(import.meta.dirname, '../public/images/visuals');
const base = new URL(process.argv[2] || 'http://localhost:4321');
mkdirSync(output, { recursive: true });

const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL });
try {
  const page = await browser.newPage({
    viewport: { width: 800, height: 600 },
    deviceScaleFactor: 1.5,
    colorScheme: 'dark',
    serviceWorkers: 'block',
  });
  // Each preview uses only the site's assets. Avoid analytics and external players.
  await page.route('**/*', route => {
    if (new URL(route.request().url()).origin === base.origin) return route.continue();
    return route.abort();
  });
  for (const slug of Object.keys(VISUAL_EMBEDS)) {
    await page.goto(new URL(`/embed/${slug}`, base).href, { waitUntil: 'domcontentloaded' });
    await page.locator('astro-island:not([ssr])').first().waitFor({ state: 'attached' });
    await page.evaluate(() => document.fonts.ready);
    // A completed exchange and a populated chart make sense outside the live page.
    if (slug === 'chat-demo') {
      await page.getByRole('button', { name: /Run/ }).click();
      await page.getByText('Done', { exact: true }).waitFor();
    } else if (slug === 'gp-evolution') {
      await page.getByRole('button', { name: /Play/ }).click();
      await page.getByText(/Gen 1\d \/ 100/).waitFor();
      await page.getByRole('button', { name: /Pause/ }).click();
    } else if (slug === 'consilience') {
      // Four sources light up at 1.2 second intervals.
      await page.waitForTimeout(5400);
    } else if (slug === 'welcome-timeline') {
      await page.locator('img:visible').first().evaluate(img => img.decode());
    } else {
      await page.waitForTimeout(2200);
    }
    // Trim unused space below short visuals. Keep the first milestone as the timeline preview.
    const height = await page.evaluate(() => {
      const next = [...document.querySelectorAll('h3')].filter(el => el.offsetWidth > 0)[1];
      return Math.ceil(next ? next.getBoundingClientRect().top - 12 : document.body.offsetHeight);
    });
    await page.screenshot({
      clip: { x: 0, y: 0, width: 800, height: Math.min(600, height) },
      path: join(output, `${slug}.png`),
      style: 'astro-dev-toolbar { display: none !important }',
    });
    console.log(`Saved ${slug}.png`);
  }
} finally {
  await browser.close();
}
