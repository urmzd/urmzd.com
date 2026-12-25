# Intro film

A 60 second film for urmzd.com. 1920 × 1080, 60 frames per second, with an original score.

![Shots from the film](storyboard.jpg)

## Idea

*Mazda*, the old word inside *Urmzd*, means to place one's mind. The [welcome post](../../src/blog/welcome.md) tells that story.
The film asks where that mind went. The mark is a ring, so the ring is the door to each place.

| Time | Shot | Source |
| --- | --- | --- |
| 0 to 8 s | A ring of fire lights. "There is an old word in my name." | Particles |
| 8 to 12 s | In the mountains | Welcome post painting |
| 12 to 16 s | Across the map: Dushanbe, Halifax, Toronto, Austin | [Timeline](../../src/data/welcomeTimeline.tsx), Natural Earth coastline |
| 16 to 20 s | In the frame: four title sequences, 2013 to 2016 | Creative archive |
| 20 to 24 s | In the ring | Muay Thai fight footage |
| 24 to 28 s | On the mat | Brazilian Jiu-Jitsu match footage |
| 28 to 32 s | In the machine | Project and research paintings |
| 32 to 36 s | Every vision returns, faster, and falls into the ring. "One mind." | |
| 36 to 42 s | 35 open-source projects on a moving wall | Project paintings |
| 42 to 49 s | The wave, the brushed mark, the name | [Splash artwork](../splash/README.md) |
| 49 to 60 s | Paper opens from inside the mark. The quotation, then urmzd.com | Splash artwork |

## Build

```sh
node design/intro-film/render.mjs                              # urmzd-intro.mp4, about three minutes
node design/intro-film/render.mjs --stills 5,22.4,46 --out /tmp/stills
```

The build needs Google Chrome, ffmpeg and the repository's own packages.

- [cues.js](cues.js) holds every time. Picture and sound both read it, so a cut and its drum hit cannot drift apart.
- [film.js](film.js) draws the exact frame for any time. [dust.js](dust.js) draws the 518,400 particles.
- [score.mjs](score.mjs) synthesises all music and effects. It uses no samples.

## Footage outside git

Git ignores the fight and title sequence frames. They show other people and client logos, and this repository is public.
Copies live in `~/Documents/Creative/Work/2026 urmzd.com intro film/source/assets`. Copy them into `assets/` before a build.

To rebuild them from the videos:

1. Extract a clip as numbered PNG frames with ffmpeg.
2. Compile [matte.swift](tools/matte.swift) with `swiftc -O` and run it on the frames. It cuts out each person with Apple Vision.
3. Run [pack-fights.mjs](tools/pack-fights.mjs) on the folder.
4. Run [pack-intros.mjs](tools/pack-intros.mjs) on `~/Documents/Creative/Work`.

| Clip | Video | Start | Length | Filter |
| --- | --- | --- | --- | --- |
| `muay-thai` | `3tH2AivVQDQ` | 48.6 s | 2.8 s | `fps=30,scale=960:720` |
| `bjj` | `CbufTZ4ab8o` | 9.4 s | 3.0 s | `fps=30,crop=1120:840:'clip(870-560-(t/2.6)*330,0,800)':15,scale=960:720` |

## Decisions

| Date | Variant | State |
| --- | --- | --- |
| 2026-12-25 | Product tour: project questions answered by terminal recordings | Replaced. The request became a personal launch film with Muay Thai, BJJ and the different visions. |
| 2026-12-25 | One mind, many places: the ring as a door | Pending review |
