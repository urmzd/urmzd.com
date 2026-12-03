'use client';

import { lazy, Suspense, useEffect, useState } from 'react';
import CinematicMark from '@/components/CinematicMark';
import SocialDock from '@/components/SocialDock';
import { CODEX } from '@/components/ui/plexus-shapes';
import '@/styles/landing.css';

const openingQuote = CODEX[0];
const surfPoster = '/images/splash/ash-surf.webp';
const surfFilm = '/images/splash/ash-surf.mp4';
const SurfScene = lazy(() => import('./SurfScene'));

export default function LandingExperience() {
  const [showFilm, setShowFilm] = useState(false);
  const [filmPlaying, setFilmPlaying] = useState(false);
  const [showWave, setShowWave] = useState(false);
  const [waveReady, setWaveReady] = useState(false);

  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: no-preference)');
    let waveTimer: number | undefined;
    const update = () => {
      window.clearTimeout(waveTimer);
      setFilmPlaying(false);
      setShowFilm(motion.matches);
      setShowWave(false);
      setWaveReady(false);
      if (motion.matches) {
        waveTimer = window.setTimeout(() => {
          const context = document.createElement('canvas').getContext('webgl2');
          if (context) {
            context.getExtension('WEBGL_lose_context')?.loseContext();
            setShowWave(true);
          }
        }, 1550);
      }
    };
    update();
    motion.addEventListener('change', update);
    return () => {
      motion.removeEventListener('change', update);
      window.clearTimeout(waveTimer);
    };
  }, []);

  return (
    <div className="cinematic-landing">
      <div className="cinematic-surf" aria-hidden="true">
        <img src={surfPoster} alt="" fetchPriority="high" />
        {showFilm && (
          <video
            className="cinematic-surf-film"
            src={surfFilm}
            autoPlay
            muted
            playsInline
            data-playing={filmPlaying || undefined}
            onPlaying={() => setFilmPlaying(true)}
            onError={() => setFilmPlaying(false)}
          />
        )}
        {showWave && (
          <div className="cinematic-wave" data-ready={waveReady || undefined}>
            <Suspense fallback={null}>
              <SurfScene onReady={() => setWaveReady(true)} />
            </Suspense>
          </div>
        )}
      </div>
      <div className="cinematic-title">
        <CinematicMark />
        <h1>Urmzd Mukhammadnaim</h1>
        <figure className="cinematic-quote">
          <blockquote>{openingQuote.quote}</blockquote>
          {openingQuote.author && <figcaption>{openingQuote.author}</figcaption>}
        </figure>
      </div>
      <div className="cinematic-social">
        <SocialDock
          mobileClassName="z-40"
          desktopClassName="landing-social-desktop fixed bottom-16 left-1/2 -translate-x-1/2 z-40"
        />
      </div>
    </div>
  );
}
