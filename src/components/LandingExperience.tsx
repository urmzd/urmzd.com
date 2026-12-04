'use client';

import CinematicMark from '@/components/CinematicMark';
import SocialDock from '@/components/SocialDock';
import { CODEX } from '@/components/ui/plexus-shapes';
import '@/styles/landing.css';

const openingQuote = CODEX[0];

export default function LandingExperience() {
  return (
    <div className="cinematic-landing">
      <div className="cinematic-sea" aria-hidden="true">
        <div className="cinematic-print" />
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
        <SocialDock mobileClassName="z-40" desktopClassName="landing-social-desktop z-40" />
      </div>
    </div>
  );
}
