import carLayer from '../assets/motion/mountain-car.webp?url';
import flagLayer from '../assets/motion/mountain-flag.webp?url';
import hillLayer from '../assets/motion/mountain-hill.webp?url';
import ridge from '../assets/motion/ridge.json';

const WIDTH = 1024;
const HEIGHT = 508;
/** Where the rear wheel meets the grass in the original print, and how the car leans there. */
const HOME = { x: 730.7, y: 347.5, lean: Math.atan2(-35.8, 87.5) };
const WHEELBASE = 94.5;
const WHEELS = [
  [730.75, 331.5],
  [818.25, 297.5],
];
/** The car layer: x, y, width and height in the print. It is stored at three times this size. */
const CAR = [670, 245, 182, 115];

// MountainCar in three tries. The engine is too weak to climb from a standstill, so each
// rollback buys a longer run. Each leg holds a start, an end and a length in seconds.
const LEGS = [
  [HOME.x, HOME.x, 0.7],
  [HOME.x, 400, 2],
  [400, 775, 2.1],
  [775, 325, 2.3],
  [325, 838, 2.9],
];
const ARRIVAL = LEGS.reduce((total, leg) => total + leg[2], 0);
const FINISH = ARRIVAL + 4;

const ground = (x: number) => {
  const at = (x - 100) / 8;
  const index = Math.max(0, Math.min(ridge.length - 2, Math.floor(at)));
  return ridge[index] + (ridge[index + 1] - ridge[index]) * (at - index) + 3;
};

const lean = (rear: number) => {
  let near = rear + 60;
  let far = rear + WHEELBASE;
  for (let step = 0; step < 14; step++) {
    const middle = (near + far) / 2;
    if (Math.hypot(middle - rear, ground(middle) - ground(rear)) < WHEELBASE) near = middle;
    else far = middle;
  }
  return Math.atan2(ground(near) - ground(rear), near - rear);
};

const position = (time: number) => {
  let left = time;
  for (const [from, to, length] of LEGS) {
    // The car slows to a stop at each end, as a real swing does.
    if (left < length) return from + ((to - from) * (1 - Math.cos((Math.PI * left) / length))) / 2;
    left -= length;
  }
  return LEGS[LEGS.length - 1][1];
};

const load = async (src: string) => {
  const image = new Image();
  image.src = src;
  await image.decode();
  return image;
};

/** Plays once when the card is in view. The still print stays for reduced motion or a failed load. */
export function watchMountainCar(host: HTMLElement) {
  const still = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (still.matches) return;
  const canvas = document.createElement('canvas');
  const ink = canvas.getContext('2d');
  if (!ink) return;
  canvas.setAttribute('aria-hidden', 'true');
  let layers: HTMLImageElement[] | undefined;
  let visible = false;
  let clock = 0;
  let last = 0;
  let frame = 0;

  const draw = () => {
    if (!layers) return;
    const [hill, car, flag] = layers;
    ink.drawImage(hill, 0, 0);
    // The flag moves only after the car arrives, then settles.
    const wind =
      Math.max(0, Math.min(1, (clock - ARRIVAL + 0.35) * 2)) *
      Math.max(0, Math.min(1, (FINISH - clock) / 2));
    for (let x = 0; x < 66; x++) {
      const wave = Math.sin(x * 0.17 - clock * 8) * 3.2 * Math.max(0, (x - 3) / 63) * wind;
      ink.drawImage(flag, x * 3, 0, 3, 144, 956 + x, 168 + wave, 1.04, 48);
    }
    const rear = position(clock);
    ink.save();
    ink.translate(rear, ground(rear));
    ink.rotate(lean(rear));
    ink.fillStyle = 'rgb(8 18 32 / 0.5)';
    ink.beginPath();
    ink.ellipse(45, 1, 60, 3.4, 0, 0, Math.PI * 2);
    ink.fill();
    ink.rotate(-HOME.lean);
    ink.translate(-HOME.x, -HOME.y);
    const [x, y, width, height] = CAR;
    ink.drawImage(car, x, y, width, height);
    for (const [wheelX, wheelY] of WHEELS) {
      ink.save();
      ink.translate(wheelX, wheelY);
      ink.beginPath();
      ink.arc(0, 0, 10.5, 0, Math.PI * 2);
      ink.clip();
      ink.rotate((rear - HOME.x) / 14);
      ink.drawImage(car, x - wheelX, y - wheelY, width, height);
      ink.restore();
    }
    ink.restore();
  };

  const fit = () => {
    const cover = Math.max(host.clientWidth / WIDTH, host.clientHeight / HEIGHT);
    const scale = Math.min(2.2, cover * Math.min(window.devicePixelRatio, 2));
    if (!scale) return;
    canvas.width = Math.round(WIDTH * scale);
    canvas.height = Math.round(HEIGHT * scale);
    ink.setTransform(scale, 0, 0, scale, 0, 0);
    draw();
  };
  const resize = new ResizeObserver(fit);

  const tick = (now: number) => {
    clock += Math.min(0.05, (now - last) / 1000);
    last = now;
    draw();
    if (clock >= FINISH) seen.disconnect();
    else if (visible) frame = requestAnimationFrame(tick);
  };

  const play = async () => {
    if (!layers) {
      layers = await Promise.all([hillLayer, carLayer, flagLayer].map(load));
      if (still.matches) return;
      host.append(canvas);
      resize.observe(host);
      fit();
    }
    if (!visible) return;
    cancelAnimationFrame(frame);
    last = performance.now();
    frame = requestAnimationFrame(tick);
  };

  const seen = new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting;
      if (visible) play().catch(() => seen.disconnect());
    },
    { threshold: 0.6 },
  );
  seen.observe(host);

  still.addEventListener('change', () => {
    seen.disconnect();
    resize.disconnect();
    cancelAnimationFrame(frame);
    canvas.remove();
  });
}
