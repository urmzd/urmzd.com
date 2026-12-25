// Usage: node design/intro-film/render.mjs [--stills 1,5,9] [--out dir]
// Renders every frame in headless Chrome, scores the film, and writes urmzd-intro.mp4.
import { execFileSync, spawnSync } from 'node:child_process';
import { createReadStream, existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { extname, join, normalize } from 'node:path';
import { chromium } from 'playwright';
import { DURATION, FPS } from './cues.js';
import { score } from './score.mjs';

const root = join(import.meta.dirname, '../..');
const arg = (name) => {
  const i = process.argv.indexOf(name);
  return i < 0 ? undefined : process.argv[i + 1];
};
const types = { '.html': 'text/html', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2' };
const server = createServer((req, res) => {
  const file = join(root, normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)));
  if (!file.startsWith(root) || !existsSync(file)) return res.writeHead(404).end();
  res.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream' });
  createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const url = `http://127.0.0.1:${server.address().port}/design/intro-film/film.html`;

const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--enable-gpu'] });
async function open() {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  page.on('pageerror', (e) => console.error('page:', e.message));
  page.on('console', (m) => m.type() === 'error' && console.error('console:', m.text()));
  await page.goto(url);
  await page.evaluate(() => window.film.ready);
  return page;
}
const shoot = async (page, t, path) => {
  await page.evaluate((s) => window.film.seek(s), t);
  await page.screenshot({ path, type: 'jpeg', quality: 96 });
};

const stills = arg('--stills');
const out = arg('--out') ?? import.meta.dirname;
mkdirSync(out, { recursive: true });
if (stills) {
  const page = await open();
  for (const t of stills.split(',')) await shoot(page, Number(t), join(out, `still-${t}.jpg`));
} else {
  const dir = mkdtempSync(join(tmpdir(), 'intro-film-'));
  const total = DURATION * FPS;
  let next = 0;
  const worker = async () => {
    const page = await open();
    while (next < total) {
      const from = next;
      next += 50;
      for (let f = from; f < Math.min(total, from + 50); f++)
        await shoot(page, f / FPS, join(dir, `${String(f).padStart(5, '0')}.jpg`));
    }
  };
  await Promise.all(Array.from({ length: 3 }, worker));
  writeFileSync(join(dir, 'score.wav'), score());
  // Bring the mix to -14 LUFS with plain gain, so the quiet opening stays quiet.
  const meter = spawnSync('ffmpeg', ['-i', join(dir, 'score.wav'), '-af', 'equalizer=f=70:t=q:w=0.8:g=-2.5,treble=g=3.5:f=4500,ebur128=framelog=quiet', '-f', 'null', '-'], { encoding: 'utf8' });
  const gain = (-14 - Number(meter.stderr.match(/I:\s+(-[\d.]+) LUFS/)[1])).toFixed(2);
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', String(FPS), '-i', join(dir, '%05d.jpg'), '-i', join(dir, 'score.wav'),
    '-af', `equalizer=f=70:t=q:w=0.8:g=-2.5,treble=g=3.5:f=4500,volume=${gain}dB,alimiter=limit=0.74:level=false`, '-ar', '48000', '-vf', 'scale=in_color_matrix=bt601:in_range=pc:out_color_matrix=bt709:out_range=tv:flags=accurate_rnd+full_chroma_int,format=yuv420p',
    '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-maxrate', '30M', '-bufsize', '60M', '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', '-shortest', join(out, 'urmzd-intro.mp4')]);
  rmSync(dir, { recursive: true });
}
await browser.close();
server.close();
