'use client';

import CinematicMark from '@/components/CinematicMark';
import SocialDock from '@/components/SocialDock';
import '@/styles/landing.css';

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
          <blockquote>“I don’t want to end up simply having visited this world.”</blockquote>
          <figcaption>Mary Oliver</figcaption>
        </figure>
      </div>
      <div className="cinematic-social">
        <SocialDock mobileClassName="z-40" desktopClassName="landing-social-desktop z-40" />
      </div>
    </div>
  );
}
