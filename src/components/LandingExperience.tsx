'use client';

import { useEffect, useState } from 'react';
import CinematicMark from '@/components/CinematicMark';
import SocialDock from '@/components/SocialDock';
import { CODEX } from '@/components/ui/plexus-shapes';
import '@/styles/landing.css';

const openingQuote = CODEX[0];
const surfPoster = '/images/splash/ash-surf.webp';
const surfFilm = '/images/splash/ash-surf.mp4';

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
