import { type RefObject, useEffect, useRef, useState } from 'react';
import type { WaveMotion } from '@/lib/waveMotion';
import { useReducedMotion } from './useReducedMotion';

const KEY = 'wave-motion';

/** Starts the wave after first paint. Skips it for reduced motion and data saving. */
export function useWaveMotion(host: RefObject<HTMLElement | null>) {
  const reduced = useReducedMotion();
  const wave = useRef<WaveMotion | null>(null);
  const [ready, setReady] = useState(false);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const { connection } = navigator as Navigator & { connection?: { saveData?: boolean } };
    if (reduced || connection?.saveData || !host.current) return;
    const element = host.current;
    const held = localStorage.getItem(KEY) === 'paused';
    let live = true;
    // Let the mark finish painting before the sea starts to move.
    const timer = setTimeout(async () => {
      const { startWave } = await import('@/lib/waveMotion');
      if (!live) return;
      const motion = await startWave(element, held);
      if (!live) {
        motion?.stop();
        return;
      }
      wave.current = motion;
      setPaused(held);
      setReady(motion !== null);
    }, 1200);
    return () => {
      live = false;
      clearTimeout(timer);
      wave.current?.stop();
      wave.current = null;
      setReady(false);
    };
  }, [host, reduced]);

  const toggle = () => {
    const next = !paused;
    wave.current?.setPaused(next);
    localStorage.setItem(KEY, next ? 'paused' : 'playing');
    setPaused(next);
  };

  return { ready, paused, toggle };
}
