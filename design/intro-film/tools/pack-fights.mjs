// Usage: node tools/pack-fights.mjs <frames dir> <name>
// Packs each frame and its cutout into one image: red = brightness, green = fighters.
// The referee is dropped: a person who stands clear of the bottom edge, mid-frame.
import { existsSync, mkdirSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
const [dir, name] = process.argv.slice(2);
const W = 640;
const H = 480;
const out = join(import.meta.dirname, '../assets', name);
mkdirSync(out, { recursive: true });
const frames = readdirSync(dir).filter((f) => /^\d+\.png$/.test(f)).sort();
const gray = (f) => sharp(f).resize(W, H, { fit: 'fill' }).greyscale().raw().toBuffer();
// Keeps the fighters: the largest shapes, standing in the foreground. Clears bystanders and distant mats.
function standing(mask) {
  const seen = new Uint8Array(W * H);
  const shapes = [];
  for (let s = 0; s < mask.length; s++) {
    if (seen[s]) continue;
    // A faint halo can join two people, so only solid pixels connect.
    if (mask[s] < 0.4) {
      mask[s] = 0;
      continue;
    }
    const shape = [s];
    seen[s] = 1;
    let bottom = 0;
    for (let q = 0; q < shape.length; q++) {
      const i = shape[q];
      const x = i % W;
      if (mask[i] > 0.5) bottom = Math.max(bottom, (i / W) | 0);
      for (const j of [x ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W])
        if (j >= 0 && j < mask.length && !seen[j] && mask[j] >= 0.4) {
          seen[j] = 1;
          shape.push(j);
        }
    }
    shapes.push({ shape, bottom });
  }
  const largest = Math.max(0, ...shapes.map((s) => s.shape.length));
  const floor = H * (name === 'muay-thai' ? 0.85 : 0.7);
  for (const { shape, bottom } of shapes)
    if (bottom < floor || shape.length < largest * 0.4) for (const i of shape) mask[i] = 0;
}
const masks = [];
for (const f of frames) {
  const keep = new Float32Array(W * H);
  const drop = new Float32Array(W * H);
  for (let p = 1; p < 5; p++) {
    const file = join(dir, `${f}.p${p}.png`);
    if (!existsSync(file)) continue;
    const m = await gray(file);
    let bottom = 0, top = H, sx = 0, n = 0;
    for (let i = 0; i < m.length; i++) if (m[i] > 140) {
      const y = (i / W) | 0;
      bottom = Math.max(bottom, y); top = Math.min(top, y); sx += i % W; n++;
    }
    const x = sx / n / W;
    const away = name === 'muay-thai' ? bottom < H * 0.86 && x > 0.33 && x < 0.67 : n < 5200 || x > 0.72 || x < 0.1;
    const to = away ? drop : keep;
    for (let i = 0; i < m.length; i++) to[i] = Math.max(to[i], m[i] / 255);
  }
  const seg = await gray(join(dir, `${f}.seg.png`));
  for (let i = 0; i < seg.length; i++) {
    const x = (i % W) / W;
    const side = name === 'muay-thai' ? 1 : x > 0.72 ? 0 : 1;
    keep[i] = Math.max(keep[i], (seg[i] / 255) * (1 - drop[i]) * side);
  }
  standing(keep);
  masks.push(keep);
}
for (const [k, f] of frames.entries()) {
  const lum = await gray(join(dir, f));
  const rgb = Buffer.alloc(W * H * 3);
  const mask = new Float32Array(W * H);
  for (let i = 0; i < lum.length; i++) {
    // A person missed in one frame is still there in its neighbours.
    let m = 0, w = 0;
    for (let d = -3; d <= 3; d++) {
      const q = masks[k + d];
      if (!q) continue;
      const g = Math.exp((-d * d) / 4);
      m += q[i] * g; w += g;
    }
    // Someone seen just before and just after was there in between too.
    let before = 0;
    let after = 0;
    for (let d = 1; d <= 9; d++) {
      before = Math.max(before, masks[k - d]?.[i] ?? 0);
      after = Math.max(after, masks[k + d]?.[i] ?? 0);
    }
    mask[i] = Math.min(1, Math.max(masks[k][i], (m / w) * 1.15, Math.min(before, after) ** 2 * 0.95));
  }
  standing(mask);
  // The flags above the left corner read as part of the fighter. Cut them.
  if (name === 'muay-thai')
    for (let i = 0; i < mask.length; i++) if (i % W < W * 0.52) mask[i] *= Math.min(1, Math.max(0, ((i / W) | 0) / H - 0.115) / 0.04);
  for (let i = 0; i < lum.length; i++) {
    rgb[i * 3] = lum[i];
    rgb[i * 3 + 1] = 255 * mask[i];
  }
  await sharp(rgb, { raw: { width: W, height: H, channels: 3 } }).webp({ quality: 84, smartSubsample: true }).toFile(join(out, `${String(k).padStart(3, '0')}.webp`));
}
console.log(name, frames.length);
