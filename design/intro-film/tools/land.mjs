// Usage: node tools/land.mjs tools/land-110m.json
// Draws the Natural Earth land outline (world-atlas, public domain) as an equirectangular mask.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
const topo = JSON.parse(readFileSync(process.argv[2]));
const { scale, translate } = topo.transform;
const arcs = topo.arcs.map((arc) => {
  let x = 0;
  let y = 0;
  return arc.map(([dx, dy]) => {
    x += dx;
    y += dy;
    return [x * scale[0] + translate[0], y * scale[1] + translate[1]];
  });
});
const ring = (ids) => {
  const points = ids.flatMap((i) => (i < 0 ? [...arcs[~i]].reverse() : arcs[i]));
  // Follow a coast across the date line instead of jumping back over the map.
  let turn = 0;
  return points.map(([x, y], i) => {
    if (i) {
      const step = x - points[i - 1][0];
      if (step > 180) turn -= 360;
      if (step < -180) turn += 360;
    }
    return [x + turn, y];
  });
};
let d = '';
for (const g of topo.objects.land.geometries)
  for (const polygon of g.type === 'Polygon' ? [g.arcs] : g.arcs)
    for (const ids of polygon) {
      const points = ring(ids);
      for (const shift of [-360, 0, 360])
        d += `M${points.map(([x, y]) => `${((x + 180 + shift) * 4).toFixed(1)} ${((90 - y) * 4).toFixed(1)}`).join('L')}Z`;
    }
await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1440" height="720"><rect width="1440" height="720"/><path fill-rule="evenodd" fill="#fff" d="${d}"/></svg>`))
  .png()
  .toFile(join(import.meta.dirname, '../assets/land.png'));
