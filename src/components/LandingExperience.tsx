'use client';

import { Pause, Play } from 'lucide-react';
import { useRef } from 'react';
import CinematicMark from '@/components/CinematicMark';
import SocialDock from '@/components/SocialDock';
import { Button } from '@/components/ui/button';
import { useWaveMotion } from '@/hooks/useWaveMotion';
import '@/styles/landing.css';

export default function LandingExperience() {
  const print = useRef<HTMLDivElement>(null);
  const wave = useWaveMotion(print);
  return (
    <div className="cinematic-landing">
      <div className="cinematic-sea" aria-hidden="true">
        <div ref={print} className="cinematic-print" />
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
      {wave.ready && (
        <Button
          variant="outline"
          size="icon"
          className="cinematic-pause"
          aria-label={wave.paused ? 'Play wave motion' : 'Pause wave motion'}
          onClick={wave.toggle}
        >
          {wave.paused ? <Play aria-hidden="true" /> : <Pause aria-hidden="true" />}
        </Button>
      )}
    </div>
  );
}
