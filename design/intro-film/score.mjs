// The whole soundtrack, synthesised from the same cues as the picture. No samples.
import { cities, close, collapse, DURATION, flashes, ignite, lines, quote, visions, wall, wave } from './cues.js';

const SR = 48000;
const N = SR * DURATION;
const TAU = Math.PI * 2;
const midi = (n) => 440 * 2 ** ((n - 69) / 12);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

export function score() {
  const L = new Float32Array(N);
  const R = new Float32Array(N);
  const wetL = new Float32Array(N);
  const wetR = new Float32Array(N);
  let seed = 7;
  const noise = () => {
    seed = (seed * 1664525 + 1013904223) | 0;
    return seed / 2147483648;
  };
  // Every voice is a function of its own time, placed at `at`, panned, and sent to the room.
  const play = (at, length, voice, { gain = 1, pan = 0, room = 0.2, duck = 0 } = {}) => {
    const start = Math.round(at * SR);
    const count = Math.round(length * SR);
    for (let i = Math.max(0, -start); i < count && start + i < N; i++) {
      const t = i / SR;
      const x = voice(t, i) * gain * (duck ? 1 - duck * pump(at + t) : 1);
      const p = typeof pan === 'function' ? pan(t) : pan;
      const l = x * Math.cos(((p + 1) * Math.PI) / 4) * 1.414;
      const r = x * Math.sin(((p + 1) * Math.PI) / 4) * 1.414;
      L[start + i] += l;
      R[start + i] += r;
      wetL[start + i] += l * room;
      wetR[start + i] += r * room;
    }
  };
  const inBeat = (t) => t >= 36 && t < 48.9;
  const pump = (t) => (inBeat(t) || (t >= 28 && t < 32) ? Math.exp(-((t * 2) % 1) * 5) : 0);
  const filter = (type = 'band') => {
    let low = 0;
    let band = 0;
    return (x, hz, q = 0.7) => {
      const f = 2 * Math.sin((Math.PI * Math.min(hz, SR / 6.5)) / SR);
      low += f * band;
      const high = x - low - q * band;
      band += f * high;
      return type === 'low' ? low : type === 'high' ? high : band;
    };
  };

  // ---------- Voices ----------
  const kick = (at, gain = 0.75) => play(at, 0.4, (t) => Math.sin(TAU * (47 * t + (105 / 26) * (1 - Math.exp(-26 * t)))) * Math.exp(-t * 9) * Math.min(1, t * 900), { gain, room: 0.03 });
  const taiko = (at, gain = 0.8, tune = 1, pan = 0) => {
    const f = filter('low');
    play(at, 1.6, (t) => (Math.sin(TAU * tune * (58 * t + (70 / 18) * (1 - Math.exp(-18 * t)))) * Math.exp(-t * 4.2) + 0.45 * Math.sin(TAU * tune * 131 * t) * Math.exp(-t * 11) + f(noise(), 900) * 0.9 * Math.exp(-t * 38)) * Math.min(1, t * 700), { gain, pan, room: 0.38 });
  };
  const impact = (at, gain = 1) => {
    const f = filter('low');
    play(at, 3, (t) => (Math.sin(TAU * (33 * t + (60 / 7) * (1 - Math.exp(-7 * t)))) * Math.exp(-t * 1.7) + f(noise(), 160 + 5200 * Math.exp(-t * 9)) * 0.75 * Math.exp(-t * 3.6)) * Math.min(1, t * 500), { gain, room: 0.5 });
  };
  const slap = (at, gain = 0.6, pan = 0) => {
    const f = filter();
    play(at, 0.22, (t) => f(noise(), 1500 + 1800 * Math.exp(-t * 50), 0.5) * Math.exp(-t * 34), { gain, pan, room: 0.35 });
  };
  const hat = (at, gain = 0.07, pan = 0.2) => {
    const f = filter('high');
    play(at, 0.09, (t) => f(noise(), 6800, 1) * Math.exp(-t * 70), { gain, pan, room: 0.06 });
  };
  const clap = (at, gain = 0.28) => {
    const f = filter();
    play(at, 0.35, (t) => f(noise(), 1500, 0.8) * (Math.exp(-t * 18) + 0.7 * Math.exp(-(((t % 0.011) * 190) ** 1)) * (t < 0.033 ? 1 : 0)), { gain, room: 0.4 });
  };
  // Karplus-Strong string: dry, wooden, close to a dutar or a shamisen.
  const pluck = (at, note, gain = 0.3, pan = 0, life = 1.8, bright = 0.5) => {
    const size = Math.round(SR / midi(note));
    const line = new Float32Array(size);
    let last = 0;
    for (let i = 0; i < size; i++) {
      last += (noise() - last) * (0.25 + bright * 0.6);
      line[i] = last;
    }
    let k = 0;
    const damp = 0.5 ** (1 / (midi(note) * life * 0.34));
    play(at, life, (t) => {
      const v = line[k];
      const next = (k + 1) % size;
      line[k] = (v * 0.52 + line[next] * 0.48) * damp;
      k = next;
      return v * Math.min(1, (life - t) * 12);
    }, { gain, pan, room: 0.34 });
  };
  const bell = (at, note, gain = 0.14, pan = 0) => play(at, 3.4, (t) => Math.sin(TAU * midi(note) * t + 1.7 * Math.exp(-t * 5) * Math.sin(TAU * midi(note) * 3.51 * t)) * Math.exp(-t * 1.9) * Math.min(1, t * 500), { gain, pan, room: 0.7 });
  const pad = (from, to, notes, gain = 0.1, open = 900, duck = 0) => {
    for (const [j, note] of notes.entries())
      for (const side of [-1, 1]) {
        const f = filter('low');
        const hz = midi(note) * (1 + side * 0.0028);
        let phase = (j * 0.37 + side * 0.2 + 1) % 1;
        const length = to - from + 1.1;
        play(from, length, (t) => {
          phase = (phase + hz / SR) % 1;
          const env = clamp(t / 0.7) * clamp((length - t) / 1.1);
          return f(phase * 2 - 1, open * (0.7 + 0.3 * Math.sin(t * 0.9 + j)), 1.1) * env;
        }, { gain, pan: side * 0.65, room: 0.4, duck });
      }
  };
  const bass = (at, length, note, gain = 0.32, duck = 0.7) => {
    const f = filter('low');
    play(at, length, (t) => {
      const p = midi(note) * t;
      return (Math.sin(TAU * p) + 0.35 * f(((p * 2) % 1) * 2 - 1, 420)) * clamp(t * 80) * clamp((length - t) * 30);
    }, { gain, room: 0.03, duck });
  };
  const whoosh = (at, length, gain = 0.4, from = -0.7, to = 0.7, peak = 0.55, top = 2600) => {
    const f = filter();
    play(at, length, (t) => {
      const p = t / length;
      const env = p < peak ? (p / peak) ** 2.4 : (1 - (p - peak) / (1 - peak)) ** 1.8;
      return f(noise(), 180 + top * env, 0.55) * env;
    }, { gain, pan: (t) => from + ((to - from) * t) / length, room: 0.3 });
  };
  const riser = (from, to, gain = 0.3) => {
    const f = filter();
    const length = to - from;
    let phase = 0;
    play(from, length, (t) => {
      const p = t / length;
      phase += (midi(38) * 2 ** (p * p * 2)) / SR;
      return (f(noise(), 300 + 6500 * p ** 2.2, 0.5) * 0.9 + 0.3 * (((phase % 1) + ((phase * 1.503) % 1)) - 1) * p) * p ** 1.8;
    }, { gain, pan: (t) => Math.sin(t * 9) * 0.35, room: 0.25 });
  };
  const sea = (from, length, gain, shape, tone = 900) => {
    for (const side of [-0.8, 0.8]) {
      const a = filter('low');
      const b = filter();
      play(from, length, (t) => (a(noise(), tone * (0.3 + shape(t))) * 0.8 + b(noise(), 3600, 0.9) * 0.24 * shape(t) ** 2) * shape(t), { gain, pan: side, room: 0.25 });
    }
  };
  // Three strokes, each with the grain of bristles on paper.
  const brush = (at) =>
    [[0, 0.8, -0.5, 0.5], [0.35, 0.6, 0.6, -0.1], [0.5, 0.6, -0.2, -0.6]].forEach(([d, length, from, to], i) => {
      const f = filter();
      let grit = 0;
      play(at + d, length, (t) => {
        const p = t / length;
        grit += (Math.abs(noise()) - grit) * 0.02;
        return f(noise(), 1300 + 2300 * Math.sin(Math.PI * p) + i * 500, 0.7) * Math.sin(Math.PI * p) ** 0.8 * (0.35 + 1.5 * grit);
      }, { gain: 0.24, pan: (t) => from + ((to - from) * t) / length, room: 0.22 });
    });
  const crackle = (from, length, gain) => {
    const f = filter();
    let spark = 0;
    play(from, length, (t) => {
      if (Math.abs(noise()) > 0.99972) spark = 1;
      spark *= 0.988;
      return f(noise() * spark, 2600, 0.6) * clamp(t) * clamp((length - t) * 1.5);
    }, { gain, pan: (t) => Math.sin(t * 2.3) * 0.6, room: 0.3 });
  };
  const roomTone = (from, length, gain, tone) => {
    const f = filter();
    play(from, length, (t) => f(noise(), tone + 160 * Math.sin(t * 2.2), 0.9) * clamp(t * 1.4) * clamp((length - t) * 2) * (0.75 + 0.25 * Math.sin(t * 5.1)), { gain, room: 0.35 });
  };

  // ---------- 0 to 8: the ring lights ----------
  pad(0.2, 7.4, [26, 38, 45], 0.085, 420);
  pad(4, 7.4, [50, 53, 57], 0.05, 900);
  crackle(ignite, 7, 0.9);
  whoosh(ignite - 0.2, 2.8, 0.3, -0.8, 0.8, 0.7, 1700);
  [62, 69, 74].forEach((n, i) => bell(ignite + 0.35 + i * 0.5, n, 0.05, i * 0.4 - 0.4));
  [[1.5, 50], [2, 57], [2.5, 60], [3, 62], [4, 48], [4.5, 55], [5, 60], [5.5, 64], [6.25, 50], [6.5, 57], [6.75, 62], [7, 65], [7.25, 69]].forEach(([t, n], i) => pluck(t, n, 0.24, i % 2 ? 0.35 : -0.35, 2));
  for (const l of lines) whoosh(l.from - 0.1, 0.7, 0.07, -0.3, 0.3, 0.4, 3000);
  whoosh(7.05, 1.15, 0.75, -0.2, 0.2, 0.82, 4200);

  // ---------- 8 to 32: the visions ----------
  for (const v of visions) {
    const quick = v.to - v.from < 2;
    impact(v.from, quick ? 0.3 : 0.62);
    taiko(v.from, quick ? 0.4 : 0.7);
    if (!quick) whoosh(v.to - 0.75, 0.9, 0.5, -0.6, 0.6, 0.8, 3600);
    else whoosh(v.to - 0.22, 0.3, 0.26, 0.5, -0.5, 0.7, 4200);
  }
  const under = [[8, 38, [50, 53, 57, 62]], [12, 34, [46, 53, 58, 62]], [16, 41, [53, 57, 60, 65]], [20, 38, [50, 53, 57]], [24, 34, [46, 50, 53]], [28, 41, [53, 57, 60, 65]], [30, 36, [48, 55, 60, 64]]];
  under.forEach(([t, root, chord], i) => {
    const end = under[i + 1]?.[0] ?? 32;
    pad(t, end - 0.4, chord, 0.052, t < 20 ? 1000 : 760);
    for (let k = t; k < end; k += t < 16 ? 2 : 0.5) bass(k, t < 16 ? 1.9 : 0.42, root, t < 16 ? 0.2 : 0.24, 0);
  });
  sea(8, 4, 0.1, (t) => 0.5 + 0.3 * Math.sin(t * 1.5), 700);
  [0, 3, 5, 7, 10, 7, 5, 3].forEach((n, i) => pluck(8 + i * 0.5, 62 + n, 0.23, i % 2 ? 0.4 : -0.4));
  for (let i = 0; i < 16; i++) hat(12 + i * 0.25, 0.035, i % 2 ? 0.5 : -0.5);
  cities.forEach((c, i) => {
    bell(c.hit, [65, 69, 72, 77][i], 0.15, [0.6, 0.3, 0, -0.2][i]);
    pluck(c.hit, [53, 57, 60, 65][i], 0.3, 0.2);
    if (i) whoosh(cities[i - 1].hit + 0.05, c.hit - cities[i - 1].hit, 0.16, 0.7, 0, 0.75, 3400);
  });
  for (let i = 0; i < 16; i++) {
    hat(16 + i * 0.25, 0.05, i % 2 ? 0.4 : -0.4);
    pluck(16 + i * 0.25, [65, 72, 69, 77][i % 4] - (i >= 8 ? 2 : 0), 0.13, i % 2 ? 0.5 : -0.5, 0.9, 0.8);
  }
  sea(19.1, 1, 0.3, (t) => Math.exp(-(((t - 0.45) * 4.5) ** 2)), 2600);
  roomTone(19.8, 8.2, 0.09, 620);
  // The ring: a drum pattern that leaves room for the two kicks.
  [0, 0.75, 1, 1.5, 2.75, 3, 3.25, 3.5, 3.75].forEach((d, i) => taiko(20 + d, i % 3 ? 0.42 : 0.62, i % 2 ? 1.25 : 1, i % 2 ? 0.3 : -0.3));
  for (const [t, p] of [[21.9, -0.3], [22.4, 0.3]]) {
    whoosh(t - 0.28, 0.34, 0.4, -p * 2, p, 0.85, 4200);
    slap(t, 1.3, p);
    impact(t, 0.5);
    taiko(t, 0.8, 1.1);
  }
  // The mat: lower, closer, then the shot.
  [0, 1, 1.5, 2, 2.5].forEach((d) => taiko(24 + d, 0.4, 0.8));
  [24.6, 25.4, 26.1, 26.7].forEach((t, i) => whoosh(t, 0.5, 0.13, i % 2 ? 0.4 : -0.4, 0, 0.35, 900));
  whoosh(26.55, 0.5, 0.4, 0.6, -0.3, 0.85, 2600);
  impact(27, 0.6);
  slap(27.02, 0.5);
  for (let i = 0; i < 32; i++) pluck(28 + i * 0.125, [53, 60, 65, 69, 72, 69, 65, 60][i % 8] + (i >= 16 ? -5 : 0) + 12 * (i % 16 > 7), 0.13, Math.sin(i) * 0.6, 0.6, 0.9);
  for (let i = 0; i < 8; i++) {
    kick(28 + i * 0.5, 0.5);
    hat(28.25 + i * 0.5, 0.08);
  }

  // ---------- 32 to 36: faster, then into the ring ----------
  riser(32, 35.05, 0.42);
  flashes.forEach((t, i) => {
    taiko(t, 0.6 + i * 0.03, 1 + i * 0.05, i % 2 ? 0.25 : -0.25);
    slap(t, 0.3);
    pluck(t, 50 + [0, 3, 5, 7, 10, 12, 15, 17][i], 0.3, 0, 0.8, 0.9);
    whoosh(t, 0.22, 0.2, i % 2 ? -0.6 : 0.6, 0, 0.2, 4000);
  });
  for (let i = 0; i < 12; i++) kick(32 + i * 0.25, 0.3 + i * 0.02);
  bell(collapse.from + 0.05, 74, 0.14);
  pad(collapse.from, collapse.to - 0.9, [50, 57, 62], 0.06, 700);
  whoosh(collapse.to - 0.75, 0.68, 0.7, 0, 0, 0.97, 5200);

  // ---------- 36 to 49: the drop ----------
  impact(wall.start, 1);
  taiko(wall.start, 0.9);
  const chords = [[38, [50, 57, 62, 65, 69]], [34, [46, 53, 58, 62, 65]], [41, [53, 57, 60, 65, 69]], [36, [48, 55, 60, 64, 67]]];
  for (let bar = 0; bar < 6.5; bar++) {
    const t = 36 + bar * 2;
    const [root, chord] = chords[bar % 4];
    const length = Math.min(2, 48.9 - t);
    pad(t, t + length - 0.6, chord, 0.066, 1900, 0.65);
    for (let b = 0; b < length * 2; b++) {
      kick(t + b * 0.5);
      bass(t + b * 0.5 + 0.25, 0.23, root, 0.4);
      hat(t + b * 0.5 + 0.25, 0.1);
      hat(t + b * 0.5 + 0.125, 0.04, -0.4);
      if (b % 2) clap(t + b * 0.5);
    }
    for (let k = 0; k < length * 8; k++) pluck(t + k * 0.125 * 2 * 0.5, chord[[0, 2, 4, 3, 1, 4, 2, 3][k % 8]] + 12, k % 2 ? 0.1 : 0.17, k % 2 ? 0.55 : -0.55, 0.8, 0.85);
    taiko(t + 1.75, 0.35, 1.3, 0.3);
  }
  const tune = [[0, 74], [0.75, 72], [1.5, 69], [2, 70], [3, 65], [4, 69], [4.75, 72], [5.5, 77], [6, 76], [7, 72], [8, 74], [8.75, 77], [9.5, 81], [10, 82], [11, 77], [12, 81]];
  for (const [d, n] of tune) {
    pluck(36 + d, n, 0.3, 0.1, 2, 0.7);
    if (36 + d >= wave.hit) bell(36 + d, n, 0.06, -0.2);
  }
  for (let i = 0; i < 24; i++) pluck(wall.start + 0.1 + i * 0.11, 74 + [0, 3, 5, 7, 10][i % 5], 0.045, Math.sin(i * 2) * 0.8, 0.35, 1);
  whoosh(wall.end - 1.2, 1.3, 0.55, 0, 0, 0.88, 3800);
  sea(wave.start - 0.6, 8.6, 0.62, (t) => clamp(t / 0.9) ** 2 * (0.3 + 0.7 * Math.exp(-Math.max(0, t - 0.9) * 0.95)) * clamp((8.6 - t) / 1.5), 1700);
  impact(wave.hit, 0.85);
  brush(wave.mark);
  whoosh(wave.name - 0.1, 0.8, 0.12, -0.6, 0.6, 0.4, 3000);

  // ---------- 49 to 60: paper ----------
  whoosh(quote.start - 0.15, 1.3, 0.42, -0.1, 0.1, 0.4, 2400);
  impact(quote.start, 0.4);
  sea(quote.start, DURATION - quote.start, 0.15, (t) => (0.45 + 0.3 * Math.sin(t * 1.25 - 1)) * clamp(t) * clamp((10.8 - t) / 2.5), 800);
  pad(49, 51.2, [41, 53, 57, 60, 64], 0.06, 1100);
  pad(51.4, 53.4, [34, 50, 53, 58, 62], 0.06, 1100);
  pad(53.8, 58, [41, 48, 53, 57, 60, 65], 0.062, 1400);
  [[49.5, 65], [50, 69], [50.5, 72], [51, 76], [51.5, 74], [52, 70], [52.5, 65], [53, 67], [53.8, 65], [54.3, 69]].forEach(([t, n], i) => pluck(t, n, 0.27, i % 2 ? 0.3 : -0.3, 2.6, 0.45));
  brush(close.start);
  taiko(close.url, 0.75);
  impact(close.url, 0.5);
  [53, 60, 65, 69, 77].forEach((n, i) => pluck(close.url + i * 0.045, n, 0.27, i * 0.25 - 0.5, 4.5, 0.6));
  [77, 81, 84].forEach((n, i) => bell(close.url + 0.05 + i * 0.12, n, 0.08, i * 0.5 - 0.5));

  // ---------- Room: eight combs and four all-passes a side ----------
  const room = (input, spread) => {
    const out = new Float32Array(N);
    for (const d of [1557, 1617, 1491, 1422, 1277, 1356, 1188, 1116]) {
      const size = Math.round((d + spread) * 1.32);
      const buf = new Float32Array(size);
      let held = 0;
      for (let i = 0, k = 0; i < N; i++, k = k + 1 === size ? 0 : k + 1) {
        const y = buf[k];
        held += (y - held) * 0.62;
        buf[k] = input[i] + held * 0.86;
        out[i] += y * 0.125;
      }
    }
    for (const d of [225, 556, 441, 341]) {
      const size = d + spread;
      const buf = new Float32Array(size);
      for (let i = 0, k = 0; i < N; i++, k = k + 1 === size ? 0 : k + 1) {
        const y = buf[k];
        buf[k] = out[i] + y * 0.5;
        out[i] = y - out[i] * 0.5;
      }
    }
    return out;
  };
  const rl = room(wetL, 0);
  const rr = room(wetR, 23);

  const wav = Buffer.alloc(44 + N * 4);
  wav.write('RIFF', 0);
  wav.writeUInt32LE(36 + N * 4, 4);
  wav.write('WAVEfmt ', 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(2, 22);
  wav.writeUInt32LE(SR, 24);
  wav.writeUInt32LE(SR * 4, 28);
  wav.writeUInt16LE(4, 32);
  wav.writeUInt16LE(16, 34);
  wav.write('data', 36);
  wav.writeUInt32LE(N * 4, 40);
  let dcL = 0;
  let dcR = 0;
  for (let i = 0; i < N; i++) {
    const fade = clamp((DURATION - i / SR) / 1.2);
    const l = L[i] + rl[i] * 0.95;
    const r = R[i] + rr[i] * 0.95;
    dcL += (l - dcL) * 0.0025;
    dcR += (r - dcR) * 0.0025;
    if (!Number.isFinite(l + r)) throw Error(`the score blew up at ${(i / SR).toFixed(2)} s`);
    wav.writeInt16LE(Math.round(Math.tanh((l - dcL) * 0.8) * 32000 * fade), 44 + i * 4);
    wav.writeInt16LE(Math.round(Math.tanh((r - dcR) * 0.8) * 32000 * fade), 46 + i * 4);
  }
  return wav;
}
