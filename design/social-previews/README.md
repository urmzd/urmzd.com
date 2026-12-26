# Blog covers

![Published covers with a shared mark and type, ranging from a prism at night to an aqueduct in sunlight](screenshots/blog-covers.jpg)

The illustration carries one idea. The small site mark and the first line of the headline stay familiar.
Instrument Serif italic gives the final phrase a different pace. Color and subject change with the argument.
The [homepage](../splash/README.md) supplies the textured surface and quiet space around the words.
[Waking Up](https://www.100archive.com/projects/waking-up) informed the balance between common typography and varied art.

## Where the picture comes from

| Article | Visual decision |
| --- | --- |
| Critical thinking | A prism separates one beam into colors above an observer. |
| Durable workflows | Gates control the flow of water along an aqueduct. The worker can intervene at one stage. |
| Trusting evals | A single mountain produces two peaks in the reflection. Which result can the observer trust? |
| LangChain | A link opens to reveal its internal construction. |
| People and AI | A human hand controls a mechanism above the workers. |
| RAG | A reader retrieves one volume from a vast library. |
| Silent Execution | A study of Marcus Aurelius pauses on a moment of restraint. |
| Welcome | Warm light traces a river through the mountains of Badakhshan. |

These are original generated illustrations. Treat them as visual cues. Use the article figures for numerical evidence.
The [reference guide](../../skills/blog-thumbnails/references/art-direction.md) explains how to derive a new scene or a precise diagram.

## Beyond the Blog

The three [section prints](../artwork-sources.md) share the cover typography and give each collection a distinct subject.
A quill introduces writing, an exploded assembly introduces software, and a car climbing a hill introduces the honours experiment.
Use the existing wave prints for Home and About.

Each project uses its own picture from [src/assets/project-art](../../src/assets/project-art). Its subject sits on the left,
so the renderer moves the picture to the right half and fades its edge into the picture's most common color.
It picks cream or ink lettering and adjusts that color until the contrast reaches 7 to 1. The grain comes from the Academia print.
Set a later starting point in `from` in [blogCards.ts](../../src/lib/blogCards.ts) when the crop hides the subject.
A project without a picture borrows the Projects print. Linear GP keeps the study print described below.

## Rendering contract

```text
stable post ID ── WebP artwork ──────────────────────┐
               └─ headline + mark ── Satori ────────┴─ Sharp ── /og/<route>.png
```

- Compose for 1200 × 630. Blog artwork uses a left-anchored crop. Section prints preserve the right edge. Keep focal details clear of the right edge.
- Keep all lettering and the mark within x 54–700 and y 50–540. Leave the lower 90 pixels free of copy.
- Use dark ink on light paper or cream on charcoal. Keep detail low behind the words. Use a continuous surface across the frame.
- The saved WebPs and fonts live in [src/assets/social](../../src/assets/social). The [cover registry](../../src/lib/blogCards.ts)
  stores the intentional line breaks and vertical adjustments. The renderer composites the type last.
- The full title and description remain in page metadata when a long display title needs shortening.
  A draft codename affects the URL only. Keep the artwork keyed to the stable post ID.

Satori uses local TrueType files. The [Instrument Sans source](https://github.com/google/fonts/tree/main/ofl/instrumentsans)
was frozen at weight 530 and width 100 for the medium face. [Instrument Serif Italic](https://github.com/google/fonts/tree/main/ofl/instrumentserif)
uses the original static face. See the [Sans license](../../public/fonts/Instrument-Sans-OFL.txt)
and [Serif license](../../public/fonts/Instrument-Serif-OFL.txt).

Use the [thumbnail skill](../../skills/blog-thumbnails/SKILL.md) to compare local renders with this reference and check sharing metadata.
The sample shows published designs at 360 × 189 each. It does not represent a live social feed.

## Research covers

The [previous cards](screenshots/research-baseline.jpg) reused MountainCar and the quill.
Keep MountainCar on the Academia index. Give each study its own subject.

![Four research covers with distinct subjects](screenshots/research-after.jpg)

| Study | Subject |
| --- | --- |
| RLGP thesis | CartPole balances a pole on a moving cart. |
| Linear GP | Two punched tapes exchange instructions. |
| MD Classifier | Symptom descriptions pass through a classifier with three possible labels. |
| Lepus Classifier | A cottontail and a European hare illustrate the two classes. |

These original OpenAI image generation illustrations are visual summaries.
The diagrams do not specify model architectures or report experimental results.
The renderer uses the four matching WebPs in `src/assets/social/` and adds the mark and lettering.
Each study's own page shows the same print without them, through `src/components/StudyPrint.astro`.
