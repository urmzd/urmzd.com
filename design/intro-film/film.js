// The film is a pure function of time: seek(t) draws the exact frame at t.
// render.mjs steps it for the export. Opened by hand, the page plays in real time.
import { cities, close, collapse, DURATION, flashes, frame, ignite, lines, machine, quote, strikes, visions, wall, wave } from './cues.js';
import { createDust } from './dust.js';

const $ = (s, el = document) => el.querySelector(s);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const span = (t, a, b) => clamp((t - a) / (b - a));
const mix = (a, b, p) => a + (b - a) * p;
const out = (p) => 1 - (1 - p) ** 4;
const outExpo = (p) => (p >= 1 ? 1 : 1 - 2 ** (-10 * p));
const into = (p) => p ** 3;
const both = (p) => (p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2);
const rand = (i) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const show = (el, on) => {
  el.style.visibility = on ? 'visible' : 'hidden';
};
const load = async (src) => {
  const img = new Image();
  img.src = src;
  await img.decode();
  return img;
};

function split(el, text, unit = 'word') {
  const parts = unit === 'word' ? text.split(/(?<= )/) : [...text];
  return parts.map((part) => {
    const s = document.createElement('span');
    s.className = 'word';
    s.textContent = part;
    el.append(s);
    return s;
  });
}
function rise(words, t, start, step = 0.05, dy = 70) {
  words.forEach((w, i) => {
    const p = out(span(t, start + i * step, start + i * step + 0.6));
    w.style.opacity = clamp(p * 1.6);
    w.style.transform = `translateY(${(1 - p) * dy}px) rotate(${(1 - p) * 3}deg)`;
  });
}

// ---------- Mark: the site's own path and brush strokes (CinematicMark.tsx) ----------
const brushes = [
  ['M652 204 C467 148 289 231 226 421 C179 561 264 713 395 758 C549 809 733 715 714 527', 136, 0, 0.8],
  ['M431 259 C586 170 735 254 797 396 C851 522 829 649 712 773', 105, 0.35, 0.95],
  ['M654 178 C441 130 269 258 209 412 C145 583 251 746 411 797', 15, 0.5, 1.1],
];
async function makeMark(id, stops, size, top) {
  const svg = await (await fetch('/public/images/logo-mark.svg')).text();
  const d = svg.match(/ d="([^"]+)"/)[1];
  const holder = document.createElement('div');
  holder.innerHTML = `<svg class="abs mark" style="left:${960 - size / 2}px;top:${top}px" width="${size}" height="${size}" viewBox="155 145 715 710"><defs>
    <linearGradient id="${id}i" x1="0" y1="1" x2="1" y2="0">${stops.map((c, i) => `<stop offset="${i / 2}" stop-color="${c}"/>`).join('')}</linearGradient>
    <filter id="${id}f" x="-8%" y="-8%" width="116%" height="116%"><feTurbulence type="fractalNoise" baseFrequency=".12 .045" numOctaves="2" seed="7"/><feDisplacementMap in="SourceGraphic" scale="21" xChannelSelector="R" yChannelSelector="G"/></filter>
    <mask id="${id}m" maskUnits="userSpaceOnUse" x="0" y="0" width="1024" height="1024"><g filter="url(#${id}f)" fill="none" stroke="#fff" stroke-linecap="round">${brushes.map(([p, w]) => `<path d="${p}" pathLength="1" stroke-width="${w}" stroke-dasharray="1 2"/>`).join('')}</g><rect width="1024" height="1024" fill="#fff"/></mask></defs>
    <g mask="url(#${id}m)"><g transform="translate(0,1024) scale(.1,-.1)" fill="url(#${id}i)"><path d="${d}"/></g></g></svg>`;
  const el = holder.firstElementChild;
  const strokes = [...el.querySelectorAll('mask path')];
  const finish = $('mask rect', el);
  return {
    el,
    draw(t) {
      strokes.forEach((s, i) => {
        const p = both(span(t, brushes[i][2], brushes[i][3]));
        s.style.strokeDashoffset = 1.02 * (1 - p);
        s.style.opacity = p > 0 ? 1 : 0;
      });
      finish.style.opacity = span(t, 0.95, 1.35);
      el.style.transform = `scale(${mix(1.12, 1, out(span(t, 0, 1.6)))}) rotate(${mix(-14, 0, out(span(t, 0, 1.6)))}deg)`;
    },
  };
}

// ---------- Water: the site's splash paintings, matted into depth layers and warped ----------
const vert = `#version 300 es
in vec2 p; out vec2 v; void main(){ v = p*.5+.5; v.y = 1.-v.y; gl_Position = vec4(p,0,1); }`;
const night = `#version 300 es
precision highp float; in vec2 v; out vec4 o;
uniform sampler2D tex; uniform float t, up; uniform float fall;
vec2 cover(vec2 u){ return vec2(u.x, .5 + (u.y-.5)*.84375 + .06); }
vec2 flow(vec2 u, float s){
  u += s*vec2(sin(u.y*13.+t*1.5)*.0035, sin(u.x*8.-t*1.3)*.0065 + sin(u.x*21.+t*1.9)*.0015);
  vec2 c = vec2(.735,.565), d = u-c; float a = s*(.07*sin(t*1.05-.6))*exp(-dot(d,d)*22.);
  return c + mat2(cos(a),-sin(a),sin(a),cos(a))*d; }
float matte(vec2 u, float lod){
  vec3 a = textureLod(tex,u,lod).rgb, b = textureLod(tex,u,lod+2.5).rgb;
  float blue = max(a.b-a.r, b.b-b.r), l = max(dot(a,vec3(.33)), dot(b,vec3(.33)));
  return max(smoothstep(.035,.075,blue), smoothstep(.30,.42,l)); }
vec4 layer(vec2 u, float lod){
  float inside = step(0.,u.y);
  vec2 q = vec2(1.-abs(1.-mod(u.x,2.)), clamp(u.y,.001,.999)); return vec4(textureLod(tex,q,lod).rgb, matte(q,lod)*inside); }
void main(){
  vec3 c = texture(tex, vec2(v.x*.55+.03+sin(t*.05)*.02, v.y*.42+.02)).rgb;
  float sink = fall*1.15;
  { vec2 u = cover(vec2(1.-v.x, v.y)); u = (u-vec2(.5,1.))/.72 + vec2(.5+sin(t*.5)*.015, .93);
    u.y -= (1.-up)*1.1 + sink; u = flow(u,1.4); vec4 l = layer(u,1.);
    c = mix(c, mix(l.rgb, vec3(.10,.115,.125), .80), l.a); }
  { vec2 u = cover(v); u = (u-.5)/1.04 + .5; float r = clamp(up*1.25-.18,0.,1.);
    u += vec2(sin(t*.6)*.006 + (1.-r)*-.10 - .14, -.09-(1.-r)*1.15 - sink*1.1 + sin(t*.8)*.008);
    u = flow(u,1.); vec4 l = layer(u,0.); c = mix(c, l.rgb, l.a); }
  o = vec4(c,1); }`;
const day = `#version 300 es
precision highp float; in vec2 v; out vec4 o;
uniform sampler2D tex; uniform float t, up, fall;
void main(){
  vec2 u = vec2(v.x-.115, .5+(v.y-.5)*.84375-.02); u = (u-vec2(.6,.8))/(1.03+t*.006) + vec2(.6,.8);
  u.y -= (1.-up)*.75;
  u += vec2(sin(u.y*13.+t*1.4)*.003, sin(u.x*8.-t*1.2)*.0055);
  vec2 c = vec2(.735,.565), d = u-c; float a = .06*sin(t*1.0)*exp(-dot(d,d)*22.);
  u = c + mat2(cos(a),-sin(a),sin(a),cos(a))*d;
  vec3 paper = vec3(.969,.945,.902); vec3 p = texture(tex, vec2(clamp(abs(u.x),.002,.998), clamp(u.y,.002,.998))).rgb;
  float k = smoothstep(.0,.3,u.y)*step(u.y,1.2);
  o = vec4(mix(paper,p,k),1.); }`;

function water(canvas, img, frag) {
  const gl = canvas.getContext('webgl2', { preserveDrawingBuffer: true, antialias: false });
  const prog = gl.createProgram();
  for (const [type, src] of [
    [gl.VERTEX_SHADER, vert],
    [gl.FRAGMENT_SHADER, frag],
  ]) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
    gl.attachShader(prog, s);
  }
  gl.linkProgram(prog);
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const at = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(at);
  gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const u = Object.fromEntries(['t', 'up', 'fall'].map((n) => [n, gl.getUniformLocation(prog, n)]));
  return (t, up, fall = 0) => {
    gl.uniform1f(u.t, t);
    gl.uniform1f(u.up, up);
    gl.uniform1f(u.fall, fall);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.finish();
  };
}

const sprayCtx = $('#spray').getContext('2d');
function spray(t) {
  sprayCtx.clearRect(0, 0, 1920, 1080);
  const s = t - wave.start;
  if (s < 0 || s > 8.5) return;
  sprayCtx.fillStyle = '#ece0cd';
  for (let i = 0; i < 260; i++) {
    const born = i < 170 ? 0.35 + rand(i) * 0.7 : 1 + rand(i) * 6;
    const age = s - born;
    const life = 1.3 + rand(i + 900) * 1.5;
    if (age < 0 || age > life) continue;
    const big = i < 170;
    const x0 = big ? 1130 + rand(i + 50) * 800 : 1180 + rand(i + 50) * 420;
    const y0 = big ? 900 - rand(i + 60) * 260 : 520 + rand(i + 60) * 130;
    const x = x0 - (60 + rand(i + 70) * 330) * age * (big ? 1 : 0.4);
    const y = y0 - (big ? 380 + rand(i + 80) * 560 : 60 + rand(i + 80) * 110) * age + 330 * age * age;
    const r = (1.5 + rand(i + 90) ** 3 * 9) * (1 - (age / life) ** 3);
    sprayCtx.beginPath();
    sprayCtx.ellipse(x, y, r, r * (0.75 + rand(i) * 0.25), rand(i) * 6, 0, 7);
    sprayCtx.fill();
  }
}

// ---------- Visions ----------
let dust;
const words = [];
const over = $('#over').getContext('2d');

function phrase(rows, cls) {
  const el = document.createElement('div');
  el.className = `abs ${cls}`;
  $('#words').append(el);
  const parts = rows.flatMap((row, i) => {
    if (i) el.append(document.createElement('br'));
    return split(el, row);
  });
  return { el, parts };
}
async function buildVisions() {
  dust = createDust($('#dust'));
  for (const l of lines) words.push({ ...phrase(l.text, 'center verse'), from: l.from, to: l.to, step: 0.07 });
  const { say, from, to } = collapse;
  words.push({ ...phrase([say], 'center verse one'), from, to: to - 0.06, step: 0.08 });
  for (const m of [frame, machine]) words.push({ ...phrase([m.say], 'say'), from: m.from + 0.25, to: m.to - 0.1, step: 0.05 });
  for (const v of visions) {
    if (v.say) words.push({ ...phrase([v.say], 'say'), from: v.from + 0.35, to: v.to - 0.12, step: 0.05 });
    const quick = v.to - v.from < 2;
    if (v.note) words.push({ ...phrase([v.note], 'note'), from: v.from + (quick ? 0.12 : 0.8), to: v.to - (quick ? 0 : 0.12), step: 0.03 });
  }
  await Promise.all(
    visions.map(async (v) => {
      if (v.clip)
        v.tex = dust.clip(await Promise.all(Array.from({ length: v.clip }, (_, i) => load(`assets/${v.id}/${String(i).padStart(3, '0')}.webp`))), v.film);
      else {
        const img = await load(v.globe ? 'assets/land.png' : `/src/assets/${v.art}.webp`);
        v.tex = dust.picture(img);
        v.aspect = img.width / img.height;
      }
    }),
  );
}

// The fights slow down where the kicks land and where the shot goes in.
const pace = {
  'muay-thai': [[0, 14], [1.55, 38], [2.7, 50], [3.4, 66], [4.4, 83]],
  bjj: [[0, 4], [1.5, 40], [2.6, 68], [4.4, 88]],
};
const along = (keys, s) => {
  const i = clamp(keys.findIndex((k) => k[0] > s) - 1, 0, keys.length - 2);
  return mix(keys[i][1], keys[i + 1][1], span(s, keys[i][0], keys[i + 1][0]));
};
// The painted subjects sit to the right, so the crop leans that way: centre x, centre y, width.
const frames = {
  mountains: [0.6, 0.5, 0.8],
  agents: [0.5, 0.5, 0.86],
  generators: [0.5, 0.5, 0.86],
  evolution: [0.67, 0.5, 0.66],
  retrieval: [0.67, 0.5, 0.66],
};
const globeSpin = (t) => (mix(58, -84, both(span(t, 12.5, 15.3))) * Math.PI) / 180;

function drawVision(v, t, form, leave, shock, start = v.from) {
  const s = t - start;
  const o = { t, form, leave, shock, zoom: 1 + 0.035 * s };
  if (v.film) dust.draw({ ...o, mode: 3, clip: v.tex, frame: clamp(s + 0.05, 0, 1.1) * 56 });
  else if (v.clip) dust.draw({ ...o, mode: 1, clip: v.tex, frame: along(pace[v.id], s) });
  else if (v.globe) dust.draw({ ...o, mode: 2, art: v.tex, spin: globeSpin(t) });
  else {
    const [x, y, w] = frames[v.id];
    const h = (w * v.aspect) / 1.7778;
    const fit = Math.min(1, 1 / h);
    dust.draw({ ...o, mode: 0, art: v.tex, crop: [x, y, w * fit, h * fit] });
  }
}
function shocks(t) {
  const recent = strikes.filter((s) => s <= t && t - s < 1.4).slice(-4);
  return Array.from({ length: 4 }, (_, i) => (recent[i] === undefined ? [-9, 0, 0] : [recent[i], [21.9, 22.4, 27].includes(recent[i]) ? 0.25 : 0.6, 0])).flat();
}

const project = ([lat, lon], t, lift = 0) => {
  const rad = Math.PI / 180;
  const l = lon * rad - globeSpin(t);
  const p = lat * rad;
  const tilt = 0.42;
  let [x, y, z] = [Math.cos(p) * Math.sin(l), Math.sin(p), Math.cos(p) * Math.cos(l)];
  // GLSL matrices are column-major: this is the same tilt as the grain shader.
  [y, z] = [Math.cos(tilt) * y - Math.sin(tilt) * z, Math.sin(tilt) * y + Math.cos(tilt) * z];
  const face = z;
  const R = 0.772 + lift;
  [x, y, z] = [x * R + 0.52, y * R + 0.02, z * R];
  const yaw = Math.sin(t * 0.55) * 0.055;
  const pit = Math.cos(t * 0.43) * 0.035;
  [x, z] = [Math.cos(yaw) * x + Math.sin(yaw) * z, -Math.sin(yaw) * x + Math.cos(yaw) * z];
  [y, z] = [Math.cos(pit) * y + Math.sin(pit) * z, -Math.sin(pit) * y + Math.cos(pit) * z];
  const zoom = 1 + 0.035 * (t - 12);
  const k = 2.4 / (2.4 - z * zoom);
  return [960 + ((x * zoom * k) / 1.77778) * 960, 540 - y * zoom * k * 540, face];
};
const vec = ([lat, lon]) => {
  const [a, b] = [(lat * Math.PI) / 180, (lon * Math.PI) / 180];
  return [Math.cos(a) * Math.cos(b), Math.cos(a) * Math.sin(b), Math.sin(a)];
};
function between(a, b, p) {
  const [u, v] = [vec(a), vec(b)];
  const w = Math.acos(u[0] * v[0] + u[1] * v[1] + u[2] * v[2]);
  const q = u.map((c, i) => (Math.sin((1 - p) * w) * c + Math.sin(p * w) * v[i]) / Math.sin(w));
  return [(Math.asin(q[2]) * 180) / Math.PI, (Math.atan2(q[1], q[0]) * 180) / Math.PI, w];
}
function drawRoute(t) {
  over.clearRect(0, 0, 1920, 1080);
  const live = t > 12.5 && t < 15.9;
  if (!live) return;
  const fade = 1 - span(t, 15.6, 15.85);
  over.lineCap = 'round';
  cities.slice(1).forEach((c, i) => {
    const a = cities[i];
    const head = both(span(t, a.hit + 0.05, c.hit));
    const steps = 90;
    let last;
    for (let k = 0; k <= steps * head; k++) {
      const p = k / steps;
      const [lat, lon, w] = between(a.at, c.at, p);
      const q = project([lat, lon], t, Math.sin(p * Math.PI) * 0.075 * w);
      if (last && q[2] > -0.12) {
        const hot = Math.exp(-(head - p) * 7) * (head < 1 ? 1 : 0.35);
        over.strokeStyle = `rgba(255,${Math.round(150 + hot * 70)},${Math.round(80 + hot * 110)},${fade * (0.55 + hot * 0.45)})`;
        over.lineWidth = 3 + hot * 4;
        over.beginPath();
        over.moveTo(last[0], last[1]);
        over.lineTo(q[0], q[1]);
        over.stroke();
      }
      last = q;
    }
  });
  const spots = { Dushanbe: [-26, 12, 'right'], Halifax: [26, -14, 'left'], Toronto: [-26, -26, 'right'], Austin: [-26, 30, 'right'] };
  for (const c of cities) {
    const s = t - c.hit;
    if (s < 0) continue;
    const [x, y, face] = project(c.at, t);
    const see = clamp(face * 5) * fade;
    if (see <= 0) continue;
    const ring = span(s, 0, 0.7);
    over.strokeStyle = `rgba(255,196,130,${(1 - ring) * see})`;
    over.lineWidth = 4;
    over.beginPath();
    over.arc(x, y, 8 + out(ring) * 60, 0, 7);
    over.stroke();
    over.fillStyle = `rgba(255,226,190,${see})`;
    over.beginPath();
    over.arc(x, y, 8, 0, 7);
    over.fill();
    const p = out(span(s, 0, 0.4));
    const [dx, dy, align] = spots[c.name];
    over.textAlign = align;
    over.shadowColor = 'rgba(15,16,17,.95)';
    over.shadowBlur = 16;
    over.fillStyle = `rgba(245,238,226,${p * see})`;
    over.font = '620 38px "Instrument Sans"';
    for (let i = 0; i < 4; i++) over.fillText(c.name, x + dx, y + dy);
    over.font = '500 27px "Instrument Sans"';
    over.fillStyle = `rgba(255,196,130,${p * see})`;
    for (let i = 0; i < 4; i++) over.fillText(String(c.year), x + dx, y + dy + 34);
    over.shadowBlur = 0;
  }
}

function drawDust(t) {
  const on = t < wall.start + 0.9;
  show($('#dust'), on);
  show($('#over'), on);
  if (!on) return;
  const shock = shocks(t);
  dust.begin();
  const first = visions[0].from;
  if (t < first) {
    // The ring lights grain by grain. The dash through it begins at the last word.
    const lit = both(span(t, ignite, ignite + 2.6));
    dust.draw({ t, mode: 0, shock, density: lit, dim: span(t, ignite, ignite + 0.5), zoom: mix(0.9, 1, out(span(t, 0, 4))) + 0.05 * span(t, 4, 8), leave: into(span(t, first - 0.65, first + 0.12)) });
  }
  const flash = flashes.findLastIndex((f) => t >= f);
  if (t >= flashes[0] && t < collapse.to + 0.5) {
    const order = ['mountains', 'muay-thai', 'southside', 'bjj', 'evolution', 'muay-thai', 'destiny', 'bjj'];
    const v = visions.find((x) => x.id === order[flash]);
    const at = flashes[flash];
    const length = (flashes[flash + 1] ?? collapse.from) - at;
    const back = both(span(t, collapse.from - 0.1, collapse.from + 0.45));
    // Everything falls into the ring, and the ring falls into a point.
    const fall = into(span(t, collapse.to - 0.32, collapse.to));
    if (t < collapse.to)
      drawVision(v, t, mix(mix(0.72, 1, out(span(t, at, at + length * 0.7))), 0, back), 0, shock, at - (v.film ? 0.55 : v.clip ? 1.5 : 0));
    if (fall) {
      dust.begin();
      dust.draw({ t, mode: 0, shock, zoom: mix(1.09, 0.02, fall), form: 0 });
    }
  } else
    for (const v of visions) {
      const quick = v.to - v.from < 2;
      const lead = quick ? 0.12 : 0.3;
      if (t < v.from - lead || t > v.to + 0.15) continue;
      const form = span(t, v.from - lead, v.from + (quick ? 0.42 : 1.05));
      const leave = v.id === 'retrieval' ? 0 : span(t, v.to - (quick ? 0.16 : 0.5), v.to + 0.14);
      drawVision(v, t, form, leave, shock);
    }
  const caption = t > first && t < machine.to ? span(t, first + 0.2, first + 0.8) * (1 - span(t, machine.to - 0.2, machine.to)) : 0;
  const hit = [...flashes, 17, 18, 19, 28, 29, 30, 31].reduce((m, f) => Math.max(m, t >= f ? 0.22 * Math.exp(-(t - f) * 16) : 0), 0);
  const drop = t >= wall.start ? 0.95 * Math.exp(-(t - wall.start) * 5) : 0;
  dust.end({ t, shade: caption, flash: Math.max(hit, drop), center: t < 8 || t > collapse.from + 0.2 ? 1 : 0 });
  $('#dust').style.opacity = 1 - span(t, wall.start + 0.3, wall.start + 0.9);
  drawRoute(t);
}
function drawWords(t) {
  for (const w of words) {
    const on = t >= w.from && t < w.to + 0.02;
    show(w.el, on);
    if (!on) continue;
    rise(w.parts, t, w.from, w.step, 56);
    const go = span(t, w.to - 0.22, w.to);
    w.el.style.opacity = 1 - go;
    w.el.style.transform = `scale(${1 + 0.02 * span(t, w.from, w.to) + into(go) * 0.09})`;
  }
}

const COLS = 7;
const cards = [];
async function buildWall() {
  const names =
    'humagen sr anyshot oag openlearn streamsafe dotfiles fsrc humagen-cli anycontext jamalong linear-gp gymnasia inkmap languide playscape vitrum SITE orchagent fiber incipit anchor lazyspeak.nvim mnemonist vultus zigbee-skill whiteboardy barter-trader humagen-sdk broadcast chess-cli open-artifact-protocol flappy-bird lightning-kfold zoro'.split(
      ' ',
    );
  if (new Set(names).size !== 35) throw Error('the wall must hold 35 distinct projects');
  for (const [i, n] of names.entries()) {
    const el = document.createElement('div');
    el.className = 'card';
    const img = await load(n === 'SITE' ? 'assets/home-dark.webp' : `/src/assets/project-art/${n}.webp`);
    el.append(img);
    $('#grid').append(el);
    cards.push({ el, x: (i % COLS) - 3, y: Math.floor(i / COLS) - 2 });
  }
}
function drawWall(t) {
  const on = t >= wall.start && t < wall.end;
  show($('#wall'), on);
  if (!on) return;
  const s = t - wall.start;
  const flat = both(span(t, wall.counted - 0.3, wall.flat));
  const dive = into(span(t, wall.end - 0.75, wall.end));
  const scale = mix(mix(1.16, 0.62, flat), 1.5, dive);
  $('#grid').style.transform =
    `translate3d(${mix(mix(260, -120, s / 3.4), 0, flat)}px, ${mix(mix(640, 625, flat), 1500, dive)}px, ${mix(-160, 0, flat)}px) rotateX(${50 * (1 - flat)}deg) rotateZ(${mix(-26 + s * 3.2, 0, flat)}deg) scale3d(${scale},${scale},${scale})`;
  for (const c of cards) {
    const delay = 0.05 + (c.x + 3) * 0.09 + (c.y + 2) * 0.12;
    const p = outExpo(span(s, delay * 0.7, delay * 0.7 + 0.95));
    const swell = Math.sin(c.x * 0.95 + c.y * 0.7 - s * 3.4) * 74 * (1 - flat);
    c.el.style.transform = `translate3d(${c.x * 408}px, ${c.y * 216}px, ${swell - (1 - p) * 900}px) rotateX(${(1 - p) * -30}deg) rotateY(${Math.cos(c.x * 0.95 + c.y * 0.7 - s * 3.4) * -9 * (1 - flat)}deg)`;
    c.el.style.opacity = clamp(p * 2);
  }
  const n = Math.round(35 * (1 - (1 - span(t, wall.start + 0.1, wall.counted)) ** 1.7));
  $('.count span').textContent = Math.max(1, n);
  const head = $('.count');
  const p = out(span(s, 0.05, 0.6));
  head.style.opacity = p * (1 - span(t, wall.end - 0.6, wall.end - 0.3));
  head.style.transform = `translateY(${(1 - p) * 60}px) scale(${1 + 0.05 * Math.max(0, 1 - Math.abs(t - wall.counted - 0.08) / 0.16)})`;
  $('#wall .veil').style.opacity = 1 - span(dive, 0, 0.4);
}

let seaDraw;
let shoreDraw;
let introMark;
let endMark;
let titleW;
let lineW;
let quoteW;
let urlW;
function drawIntro(t) {
  const on = t >= wave.start && t < wave.end + 1;
  show($('#intro'), on);
  if (!on) return;
  introMark.draw(t - wave.mark);
  rise(titleW, t, wave.name, 0.022, 110);
  rise(lineW, t, wave.line, 0.055, 46);
  $('#intro').style.transform = `scale(${1 + 0.018 * span(t, wave.start, wave.end)})`;
}
function drawOutro(t) {
  const on = t >= quote.start;
  show($('#paper'), on);
  show($('#outro'), on);
  if (!on) return;
  // Paper opens from inside the mark.
  const r = 2100 * both(span(t, quote.start, quote.start + 1.1));
  $('#paper').style.clipPath = `circle(${r}px at 960px 316px)`;
  shoreDraw(t - quote.start, out(span(t, quote.start + 0.1, quote.start + 2.2)));
  const go = into(span(t, quote.end - 0.35, quote.end));
  rise(quoteW, t, quote.start + 0.55, 0.12, 60);
  $('.quote').style.opacity = 1 - go;
  $('.quote').style.transform = `translateY(${-go * 80}px)`;
  $('.credit').style.opacity = span(t, quote.start + 2, quote.start + 2.5) * (1 - go);
  show(endMark.el, t >= close.start);
  endMark.draw(t - close.start);
  rise(urlW, t, close.url, 0.035, 110);
}

function seek(t) {
  if (t >= wall.start - 0.1 && t < quote.start + 1.2) seaDraw(t, out(span(t, wave.start, wave.start + 2.2)), 0);
  show($('#sea'), t >= wall.start && t < quote.start + 1.2);
  show($('#spray'), t >= wave.start && t < quote.start + 1.2);
  spray(t);
  drawDust(t);
  drawWords(t);
  drawIntro(t);
  drawWall(t);
  drawOutro(t);
  $('#fade').style.opacity = 1 - span(t, 0, 0.4) + span(t, close.fade, DURATION - 0.1);
  $('#fade').style.background = t > 40 ? '#f7f1e6' : '#161718';
}

async function ready() {
  seaDraw = water($('#sea'), await load('/design/splash/source/wave-charcoal.png'), night);
  shoreDraw = water($('#shore'), await load('/design/splash/source/wave-paper.png'), day);
  await Promise.all([buildVisions(), buildWall()]);
  introMark = await makeMark('a', ['#f5f2ed', '#d7d3cb', '#9e9a92'], 240, 196);
  endMark = await makeMark('b', ['#565451', '#393633', '#20201f'], 250, 200);
  $('#intro').prepend(introMark.el);
  $('#outro').prepend(endMark.el);
  titleW = split($('#intro .title'), 'Urmzd Mukhammadnaim', 'char');
  lineW = split($('#intro .line'), 'I build tools that turn structured thinking into working software.');
  const [q1, q2] = ['“I don’t want to have', 'simply visited this world.”'];
  quoteW = [...split($('.quote'), q1)];
  $('.quote').append(document.createElement('br'));
  quoteW.push(...split($('.quote'), q2));
  urlW = split($('.url'), 'urmzd.com', 'char');
  await Promise.all(['620 40px "Instrument Sans"', 'italic 40px "Instrument Serif"'].map((f) => document.fonts.load(f)));
  seek(0);
}

window.film = { ready: ready(), seek };
if (!navigator.webdriver) {
  window.film.ready.then(() => {
    const from = Number(new URLSearchParams(location.search).get('t') ?? 0);
    const zero = performance.now();
    const tick = () => {
      seek((from + (performance.now() - zero) / 1000) % DURATION);
      requestAnimationFrame(tick);
    };
    tick();
  });
}
