# Homepage splash

![The Urmzd homepage with a centered logo and an ash-and-indigo wave at 1280 and 390 px in both themes](screenshots/overview.jpg)

The crest should read as a wave before any motion starts. The wave frames the identity from the sides and bottom, with quieter paper behind the centered logo, name, and quote. The social links share that centerline. The color palette uses charcoal, slate ink, and warm ash foam in dark mode, with ivory paper in light mode.

## Artwork

The source PNGs are the full-resolution ImageGen outputs used for the splash. The site serves WebP exports from `public/images/splash/`.

| Composition | Source PNG | Site WebP |
| --- | --- | --- |
| Dark landscape, 1536 × 1024 | [Wave on charcoal](source/wave-charcoal.png) | [Landscape export](../../public/images/splash/wave-charcoal.webp) |
| Dark portrait, 1024 × 1536 | [Wave on charcoal](source/wave-charcoal-portrait.png) | [Portrait export](../../public/images/splash/wave-charcoal-portrait.webp) |
| Light landscape, 1536 × 1024 | [Wave on ivory](source/wave-paper.png) | [Landscape export](../../public/images/splash/wave-paper.webp) |
| Light portrait, 1024 × 1536 | [Wave on ivory](source/wave-paper-portrait.png) | [Portrait export](../../public/images/splash/wave-paper-portrait.webp) |

The portrait crest is drawn farther inside the frame so a narrow screen keeps the curl. The drawings leave words and logos out of the image so the live text and mark stay legible, accessible, and independently animated.

## Motion and layout

- The existing brand path supplies the silhouette. Three brush strokes reveal it, then the mark settles to its finished shape. [Logo component](../../src/components/CinematicMark.tsx)
- The initial styles contain small versions of the four illustrations. The homepage preloads the full WebP for the active theme and viewport. The artwork stays still during the logo reveal. Reduced motion shows the complete mark immediately. [Homepage](../../src/pages/index.astro)
- After the reveal the sea starts to move. The crest turns, a slow swell passes under it, and the spray lifts and fades. The paper and the words stay still. [Wave motion](../../src/lib/waveMotion.ts)
- The moving layers sit on top of the still print. The print remains for reduced motion, data saving, no WebGL or a failed load. The button at the bottom right pauses the sea and remembers the choice.
- Feather the top and bottom into the page color. Keep the foam lines distinct around the crest, and preserve text contrast against the artwork. Select the portrait artwork on smaller portrait screens. [Landing styles](../../src/styles/landing.css)

## Review captures

| Viewport | Light | Dark |
| --- | --- | --- |
| 390 × 844 | [Phone screenshot](screenshots/390-light.png) | [Phone screenshot](screenshots/390-dark.png) |
| 1280 × 800 | [Desktop screenshot](screenshots/1280-light.png) | [Desktop screenshot](screenshots/1280-dark.png) |

The [first paint comparison](screenshots/first-paint.jpg) shows both themes at both widths. The first two columns hold the full WebP request. The third column shows the full artwork.

The screenshots use reduced motion to show the finished layout. Use the [three frames of the brush reveal](screenshots/brush-reveal.jpg) to review the opening motion. For a compact landscape layout, check 667 × 375 and confirm that the quote and social links stay clear of each other.

[Visual audit skill](../../skills/visual-audit/SKILL.md) · [Merged splash PR](https://github.com/urmzd/urmzd.com/pull/52)
