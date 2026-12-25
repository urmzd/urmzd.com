// One clock for picture and sound. film.js and score.mjs both read these times (seconds, 120 BPM).
export const FPS = 60;
export const DURATION = 60;
export const BEAT = 0.5;

export const ignite = 0.25;
export const lines = [
  { text: ['There is an old word', 'in my name.'], from: 1.5, to: 3.9 },
  { text: ['It means', 'to place one’s mind.'], from: 4, to: 6.15 },
  { text: ['So I placed mine'], from: 6.3, to: 7.75 },
];

// Each vision forms out of the ring at `from` and flies past the camera at `to`.
export const visions = [
  { id: 'mountains', from: 8, to: 12, say: 'in the mountains,', note: 'Born in Dushanbe, Tajikistan', art: 'social/welcome' },
  { id: 'map', from: 12, to: 16, say: 'across the map,', globe: true },
  { id: 'assassindesignz', from: 16, to: 17, note: 'AssassinDesignZ, 2013', clip: 60, film: true },
  { id: 'jatunn', from: 17, to: 18, note: 'Jatunn, 2013', clip: 60, film: true },
  { id: 'destiny', from: 18, to: 19, note: 'Destiny Fights, 2016', clip: 60, film: true },
  { id: 'southside', from: 19, to: 20, note: 'Southside Muay Thai Academy, 2015', clip: 60, film: true },
  { id: 'muay-thai', from: 20, to: 24, say: 'in the ring,', note: 'Muay Thai, since 2014', clip: 84 },
  { id: 'bjj', from: 24, to: 28, say: 'on the mat,', note: 'Brazilian Jiu-Jitsu, since 2021', clip: 90 },
  { id: 'agents', from: 28, to: 29, note: 'Agents', art: 'project-art/humagen-sdk' },
  { id: 'generators', from: 29, to: 30, note: 'Code generators', art: 'project-art/oag' },
  { id: 'evolution', from: 30, to: 31, note: 'Programs that evolve', art: 'social/rlgp-thesis' },
  { id: 'retrieval', from: 31, to: 32, note: 'Retrieval', art: 'social/rag-is-immortal' },
];
export const machine = { say: 'in the machine.', from: 28, to: 32 };
// The title sequences from the archive, made between 2013 and 2016.
export const frame = { say: 'in the frame,', from: 16, to: 20 };
export const cities = [
  { name: 'Dushanbe', year: 2000, at: [38.56, 68.77], hit: 12.7 },
  { name: 'Halifax', year: 2006, at: [44.65, -63.57], hit: 13.9 },
  { name: 'Toronto', year: 2008, at: [43.65, -79.38], hit: 14.5 },
  { name: 'Austin', year: 2024, at: [30.27, -97.74], hit: 15.1 },
];

// The visions flash back faster and faster, then fall into the ring.
export const flashes = [32, 32.5, 33, 33.5, 34, 34.25, 34.5, 34.75];
export const collapse = { from: 35, to: 36, say: 'One mind.' };

export const wall = { start: 36, counted: 39, flat: 40.25, end: 42.1 };
export const wave = { start: 41.7, hit: 42, mark: 42.4, name: 43.6, line: 44.6, end: 49 };
export const quote = { start: 49, end: 53.6 };
export const close = { start: 53.8, url: 54.8, fade: 59.2 };

// Moments that shake the dust and strike the drum.
export const strikes = [8, 12, 16, 17, 18, 19, 20, 21.9, 22.4, 24, 27, 28, 29, 30, 31, ...flashes, 36, 42];
