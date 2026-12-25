// Usage: node tools/pack-intros.mjs <Creative/Work folder>
// Takes about 60 frames from each archived title sequence for the "in the frame" vision.
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
const work = process.argv[2];
const cuts = [
  ['assassindesignz', '2013 AssassinDesignZ intro/master/assassindesignz-intro.mp4', 1.15, 2.4, ''],
  ['jatunn', '2013 Jatunn intro/master/jatunn-intro.mp4', 0.7, 1.0, ''],
  ['destiny', '2016 Destiny Fights Intro/master/destiny-fights-intro-youtube-2016.mp4', 2.3, 3.2, 'crop=1159:652,'],
  ['southside', '2015 Southside Muay Thai Academy Intro/master/southside-muay-thai-academy-intro.mp4', 2.2, 2.6, ''],
];
for (const [name, file, from, length, crop] of cuts) {
  const dir = mkdtempSync(join(tmpdir(), 'intro-'));
  execFileSync('ffmpeg', ['-v', 'error', '-ss', `${from}`, '-t', `${length}`, '-i', join(work, file), '-vf', `fps=${60 / length},${crop}scale=640:360`, join(dir, '%03d.png')]);
  const out = join(import.meta.dirname, '../assets', name);
  mkdirSync(out, { recursive: true });
  const frames = readdirSync(dir).sort().slice(0, 60);
  await Promise.all(frames.map((f, i) => sharp(join(dir, f)).webp({ quality: 84 }).toFile(join(out, `${String(i).padStart(3, '0')}.webp`))));
  console.log(name, frames.length);
}
