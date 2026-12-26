import seaCharcoal from '../assets/motion/sea-charcoal.webp?url';
import seaCharcoalTall from '../assets/motion/sea-charcoal-portrait.webp?url';
import seaPaper from '../assets/motion/sea-paper.webp?url';
import seaPaperTall from '../assets/motion/sea-paper-portrait.webp?url';
import spray from '../assets/motion/spray.json';
import sprayCharcoal from '../assets/motion/spray-charcoal.webp?url';
import sprayCharcoalTall from '../assets/motion/spray-charcoal-portrait.webp?url';
import sprayPaper from '../assets/motion/spray-paper.webp?url';
import sprayPaperTall from '../assets/motion/spray-paper-portrait.webp?url';
import swell from '../assets/motion/swell.webp?url';
import swellTall from '../assets/motion/swell-portrait.webp?url';

type Theme = 'charcoal' | 'paper';

interface Scene {
  size: [number, number];
  /** Matches background-position on .cinematic-print. */
  focus: [number, number];
  /** Water grows livelier between these two heights in the print. */
  depth: [number, number];
  /** Where each crest turns: x, y, reach, angle, speed, phase. */
  crests: number[][];
  swell: string;
  sea: Record<Theme, string>;
  spray: Record<Theme, string>;
  /** x, y, width and height in the print, then x and y in the spray strip. */
  drops: number[][];
}

const wide: Scene = {
  size: [1536, 1024],
  focus: [0.5, 0.46],
  depth: [520, 1000],
  crests: [
    [1290, 610, 300, 0.04, 0.5, 0.6],
    [330, 760, 150, 0.028, 0.57, 2.4],
  ],
  swell,
  sea: { charcoal: seaCharcoal, paper: seaPaper },
  spray: { charcoal: sprayCharcoal, paper: sprayPaper },
  drops: spray.wide,
};

const tall: Scene = {
  size: [1024, 1536],
  focus: [0.57, 0.63],
  depth: [1030, 1500],
  crests: [
    [825, 1085, 250, 0.04, 0.5, 0.6],
    [265, 1230, 125, 0.028, 0.57, 2.4],
  ],
  swell: swellTall,
  sea: { charcoal: seaCharcoalTall, paper: seaPaperTall },
  spray: { charcoal: sprayCharcoalTall, paper: sprayPaperTall },
  drops: spray.tall,
};

// One swell moves both the print and the spray, so the drops ride the same water.
// Each row holds a direction, speed, strength and phase.
const SWELL = [
  [0.0062, 0.0021, 0.62, 1, 0],
  [0.0109, -0.0052, 0.87, 0.45, 1.7],
  [0.0031, 0.0094, 0.41, 0.6, 4.1],
];
const FAR = 6;
const NEAR = 12;

const VERTEX =
  'attribute vec2 corner;varying vec2 at;void main(){at=corner*.5+.5;gl_Position=vec4(corner,0,1);}';
const f = (value: number) => value.toFixed(4);
const FRAGMENT = `precision highp float;
varying vec2 at;
uniform sampler2D sea, reach;
uniform vec2 view, size, focus, depth;
uniform vec3 crest[2], turn[2];
uniform float time, gain;
void main() {
  float zoom = max(view.x / size.x, view.y / size.y);
  vec2 p = (vec2(at.x, 1. - at.y) * view - (view - size * zoom) * focus) / zoom;
  // Hold the outer edge still, so no stretched pixels show.
  vec2 rim = smoothstep(vec2(0.), vec2(70.), p) * smoothstep(vec2(0.), vec2(70.), size - p);
  float free = texture2D(reach, p / size).r * rim.x * rim.y;
  vec2 move = vec2(0.);
  float g;
  ${SWELL.map(
    ([x, y, speed, strength, phase]) =>
      `g = p.x * ${f(x)} + p.y * ${f(y)} + time * ${f(speed)} + ${f(phase)};
  move += ${f(strength)} * vec2(cos(g) * 1.25, sin(g));`,
  ).join('\n  ')}
  move *= mix(${f(FAR)}, ${f(NEAR)}, smoothstep(depth.x, depth.y, p.y));
  for (int i = 0; i < 2; i++) {
    vec2 arm = p - crest[i].xy;
    float angle = turn[i].x * sin(time * turn[i].y + turn[i].z) + turn[i].x * .35 * sin(time * .83 + float(i));
    move += vec2(-arm.y, arm.x) * angle * exp(-dot(arm, arm) / (2. * crest[i].z * crest[i].z));
  }
  gl_FragColor = vec4(texture2D(sea, (p + move * free * gain) / size).rgb, 1.);
}`;

const smooth = (value: number) => {
  const x = Math.min(1, Math.max(0, value));
  return x * x * (3 - 2 * x);
};

const load = async (src: string) => {
  const image = new Image();
  image.src = src;
  await image.decode();
  return image;
};

/** A repeatable number from 0 to 1 for each drop. */
const chance = (index: number, salt: number) => {
  const value = Math.sin(index * 127.1 + salt * 311.7) * 43758.5;
  return value - Math.floor(value);
};

export interface WaveMotion {
  setPaused(paused: boolean): void;
  stop(): void;
}

/**
 * Moves the homepage print. The still image stays underneath, and remains visible if WebGL
 * or an image fails. Resolves to null when the browser cannot draw the scene.
 */
export async function startWave(host: HTMLElement, paused: boolean): Promise<WaveMotion | null> {
  const water = document.createElement('canvas');
  const mist = document.createElement('canvas');
  const gl = water.getContext('webgl', { antialias: false, powerPreference: 'low-power' });
  const ink = mist.getContext('2d');
  if (!gl || !ink) return null;

  const program = gl.createProgram();
  for (const [kind, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ] as const) {
    const shader = gl.createShader(kind);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  // biome-ignore lint/correctness/useHookAtTopLevel: This is a WebGL call, not a React hook.
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const corner = gl.getAttribLocation(program, 'corner');
  gl.enableVertexAttribArray(corner);
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
  const uniform = (name: string) => gl.getUniformLocation(program, name);
  const time = uniform('time');
  const gain = uniform('gain');
  const view = uniform('view');
  gl.uniform1i(uniform('sea'), 0);
  gl.uniform1i(uniform('reach'), 1);
  const textures = [gl.createTexture(), gl.createTexture()];
  const paint = (unit: number, image: HTMLImageElement) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, textures[unit]);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);
  };

  const phone = window.matchMedia('(max-width: 50rem) and (orientation: portrait)');
  let scene = wide;
  let strip: HTMLImageElement | undefined;
  let clock = 0;
  let rise = 0;
  let last = 0;
  let frame = 0;
  let request = 0;

  const draw = () => {
    if (!strip) return;
    const strength = smooth(rise);
    gl.uniform1f(time, clock);
    gl.uniform1f(gain, strength);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    const { size, focus, depth, drops } = scene;
    const { width, height } = mist;
    const zoom = Math.max(width / size[0], height / size[1]);
    ink.setTransform(1, 0, 0, 1, 0, 0);
    ink.clearRect(0, 0, width, height);
    ink.setTransform(
      zoom,
      0,
      0,
      zoom,
      (width - size[0] * zoom) * focus[0],
      (height - size[1] * zoom) * focus[1],
    );
    drops.forEach(([x, y, w, h, stripX, stripY], index) => {
      // Each drop leaves the crest, slows, falls back and fades. Then it starts again.
      const life = (chance(index, 2) + clock / (4.5 + chance(index, 1) * 5)) % 1;
      const arc = life - 0.5;
      const lift = 14 + chance(index, 4) * 30;
      const drift = (x > size[0] * 0.45 ? -1 : 0.8) * (16 + chance(index, 3) * 34);
      const force = FAR + (NEAR - FAR) * smooth((y - depth[0]) / (depth[1] - depth[0]));
      let rideX = 0;
      let rideY = 0;
      for (const [directionX, directionY, speed, amount, phase] of SWELL) {
        const g = x * directionX + y * directionY + clock * speed + phase;
        rideX -= amount * Math.cos(g) * 1.25 * force;
        rideY -= amount * Math.sin(g) * force;
      }
      const moveX = (drift * arc * 1.5 + rideX * 0.8) * strength;
      const moveY = (lift * (4 * arc * arc - 0.45) + arc * 18 + rideY * 0.8) * strength;
      ink.globalAlpha = 1 - strength * (1 - Math.min(1, life * 5, (1 - life) * 4));
      ink.drawImage(
        strip as HTMLImageElement,
        stripX,
        stripY,
        w + 6,
        h + 6,
        x - 3 + moveX,
        y - 3 + moveY,
        w + 6,
        h + 6,
      );
    });
  };

  const fit = () => {
    const ratio = Math.min(window.devicePixelRatio, 1.5);
    const width = Math.round(host.clientWidth * ratio);
    const height = Math.round(host.clientHeight * ratio);
    if (!width || !height) return;
    for (const canvas of [water, mist]) {
      canvas.width = width;
      canvas.height = height;
    }
    gl.viewport(0, 0, width, height);
    gl.uniform2f(view, width, height);
    draw();
  };

  const dress = async () => {
    const ticket = ++request;
    const next = phone.matches ? tall : wide;
    const theme = document.documentElement.classList.contains('dark') ? 'charcoal' : 'paper';
    // The still print already shows the new theme while its layers load.
    for (const canvas of [water, mist]) canvas.style.visibility = 'hidden';
    const [sea, reach, drops] = await Promise.all(
      [next.sea[theme], next.swell, next.spray[theme]].map(load),
    );
    if (ticket !== request) return;
    if (next !== scene) rise = 0;
    scene = next;
    strip = drops;
    paint(0, sea);
    paint(1, reach);
    gl.uniform2f(uniform('size'), ...next.size);
    gl.uniform2f(uniform('focus'), ...next.focus);
    gl.uniform2f(uniform('depth'), ...next.depth);
    gl.uniform3fv(
      uniform('crest'),
      next.crests.flatMap((crest) => crest.slice(0, 3)),
    );
    gl.uniform3fv(
      uniform('turn'),
      next.crests.flatMap((crest) => crest.slice(3)),
    );
    fit();
    for (const canvas of [water, mist]) canvas.style.visibility = 'visible';
  };

  const tick = (now: number) => {
    frame = requestAnimationFrame(tick);
    // About 60 frames a second is enough for a slow swell, even on a faster screen.
    if (now - last < 14) return;
    const step = Math.min(0.05, (now - last) / 1000);
    last = now;
    clock += step;
    rise = Math.min(1, rise + step / 2.4);
    draw();
  };

  const setPaused = (next: boolean) => {
    cancelAnimationFrame(frame);
    if (!next) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
  };

  const resize = new ResizeObserver(fit);
  const theme = new MutationObserver(() => dress().catch(stop));
  const turn = () => dress().catch(stop);
  function stop() {
    cancelAnimationFrame(frame);
    request++;
    resize.disconnect();
    theme.disconnect();
    phone.removeEventListener('change', turn);
    water.remove();
    mist.remove();
  }

  host.append(water, mist);
  try {
    await dress();
  } catch {
    stop();
    return null;
  }
  water.addEventListener('webglcontextlost', stop);
  resize.observe(host);
  theme.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  phone.addEventListener('change', turn);
  setPaused(paused);
  return { setPaused, stop };
}
