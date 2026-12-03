import { useId } from 'react';
import LogoMark from './LogoMark';

export default function CinematicMark() {
  const id = useId();
  const paint = `${id}-paint`;
  const ink = `${id}-ink`;
  const bristles = `${id}-bristles`;

  return (
    <LogoMark
      className="cinematic-mark"
      viewBox="155 145 715 710"
      fill={`url(#${ink})`}
      inkMask={`url(#${paint})`}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={ink} x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0" stopColor="var(--ink-light)" />
          <stop offset=".52" stopColor="var(--ink-middle)" />
          <stop offset="1" stopColor="var(--ink-deep)" />
        </linearGradient>
        <filter id={bristles} x="-8%" y="-8%" width="116%" height="116%">
          <feTurbulence type="fractalNoise" baseFrequency=".12 .045" numOctaves="2" seed="7" />
          <feDisplacementMap
            in="SourceGraphic"
            scale="21"
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
        <mask id={paint} maskUnits="userSpaceOnUse" x="0" y="0" width="1024" height="1024">
          {/* The strokes travel through the mark. Its own path supplies the final silhouette. */}
          <g className="cinematic-brushes" filter={`url(#${bristles})`} fill="none" stroke="white">
            <path
              className="cinematic-brush cinematic-brush-main"
              d="M652 204 C467 148 289 231 226 421 C179 561 264 713 395 758 C549 809 733 715 714 527"
              pathLength="1"
              strokeWidth="136"
              strokeLinecap="round"
            />
            <path
              className="cinematic-brush cinematic-brush-edge"
              d="M431 259 C586 170 735 254 797 396 C851 522 829 649 712 773"
              pathLength="1"
              strokeWidth="105"
              strokeLinecap="round"
            />
            <path
              className="cinematic-brush cinematic-brush-detail"
              d="M654 178 C441 130 269 258 209 412 C145 583 251 746 411 797"
              pathLength="1"
              strokeWidth="15"
              strokeLinecap="round"
              opacity=".65"
            />
          </g>
          <rect className="cinematic-mark-finish" width="1024" height="1024" fill="white" />
        </mask>
      </defs>
    </LogoMark>
  );
}
