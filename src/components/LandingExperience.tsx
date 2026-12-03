'use client';

import { useEffect, useState } from 'react';
import CinematicMark from '@/components/CinematicMark';
import SocialDock from '@/components/SocialDock';
import { PlexusBackground } from '@/components/ui/plexus-background';
import { CODEX } from '@/components/ui/plexus-shapes';
import '@/styles/landing.css';

const WAVE_PATHS = [
  'M-220 645 C125 754 381 233 724 321 S1146 697 1650 219',
  'M-220 675 C134 782 396 248 737 339 S1157 728 1650 244',
  'M-220 702 C155 803 409 268 754 356 S1177 744 1650 270',
  'M-220 760 C198 836 415 319 768 415 S1172 777 1650 330',
  'M-220 803 C222 864 437 365 785 456 S1198 800 1650 388',
];

export default function LandingExperience() {
  const [codexIndex, setCodexIndex] = useState(0);
  const [showPlexus, setShowPlexus] = useState(false);
  const entry = CODEX[codexIndex];

  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: no-preference)');
    let timer: number | undefined;
    const update = () => {
      window.clearTimeout(timer);
      if (motion.matches) {
        timer = window.setTimeout(() => {
          const context = document.createElement('canvas').getContext('webgl2');
          if (context) {
            context.getExtension('WEBGL_lose_context')?.loseContext();
            setShowPlexus(true);
          }
        }, 1200);
      } else {
        setShowPlexus(false);
      }
    };
    update();
    motion.addEventListener('change', update);
    return () => {
      motion.removeEventListener('change', update);
      window.clearTimeout(timer);
    };
  }, []);

  return (
    <div className="cinematic-landing">
      {showPlexus && (
        <PlexusBackground
          className="cinematic-plexus pointer-events-auto"
          onCodexChange={setCodexIndex}
        />
      )}
      <svg
        className="cinematic-waves"
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
        focusable="false"
      >
        {WAVE_PATHS.map((path) => (
          <path key={path} d={path} pathLength="1" vectorEffect="non-scaling-stroke" />
        ))}
      </svg>
      <div className="cinematic-title">
        <CinematicMark />
        <h1>Urmzd Mukhammadnaim</h1>
        <figure className="cinematic-quote">
          <blockquote>{entry.quote}</blockquote>
          {entry.author && <figcaption>{entry.author}</figcaption>}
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
