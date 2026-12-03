'use client';

import { type PointerEvent, useEffect, useState } from 'react';
import CinematicMark from '@/components/CinematicMark';
import SocialDock from '@/components/SocialDock';
import { CODEX } from '@/components/ui/plexus-shapes';
import '@/styles/landing.css';

const openingQuote = CODEX[0];
const surfFilm = '/images/splash/ash-surf.mp4';
const woodblock = '/images/splash/kanagawa-woodblock.webp';
const woodblockSmall = '/images/splash/kanagawa-woodblock-960.webp';

export default function LandingExperience() {
  const [showFilm, setShowFilm] = useState(false);
  const [filmPlaying, setFilmPlaying] = useState(false);

  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: no-preference)');
    const update = () => {
      setFilmPlaying(false);
      setShowFilm(motion.matches);
    };
    update();
    motion.addEventListener('change', update);
    return () => motion.removeEventListener('change', update);
  }, []);

  function steerPrint(event: PointerEvent<HTMLDivElement>) {
    if (!showFilm) return;
    const stage = event.currentTarget;
    const bounds = stage.getBoundingClientRect();
    const x = ((event.clientX - bounds.left) / bounds.width) * 2 - 1;
    const y = ((event.clientY - bounds.top) / bounds.height) * 2 - 1;
    stage.style.setProperty('--wave-x', `${x * 7}%`);
    stage.style.setProperty('--wave-y', `${y * 5}%`);
    stage.style.setProperty('--wave-tilt', `${x * 2.2}deg`);
  }

  return (
    <div
      className="cinematic-landing"
      onPointerMove={(event) => {
        if (event.pointerType !== 'touch') steerPrint(event);
      }}
      onPointerDown={(event) => {
        if (
          event.pointerType === 'touch' &&
          event.target instanceof Element &&
          !event.target.closest('a, button')
        ) {
          steerPrint(event);
        }
      }}
      onPointerLeave={(event) => {
        if (event.pointerType === 'touch') return;
        event.currentTarget.style.removeProperty('--wave-x');
        event.currentTarget.style.removeProperty('--wave-y');
        event.currentTarget.style.removeProperty('--wave-tilt');
      }}
    >
      <div className="cinematic-sea" aria-hidden="true">
        <div className="cinematic-print">
          <picture>
            <source media="(max-width: 600px)" srcSet={woodblockSmall} />
            <img src={woodblock} alt="" fetchPriority="high" />
          </picture>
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
        </div>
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
