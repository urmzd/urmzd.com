# Site identity

Use the [homepage print](splash/README.md) for the relationship between the page and its edges.
Use the [blog covers](social-previews/README.md) for subject, color variation and lettering.
Check [artwork sources](artwork-sources.md) before adding screenshots or illustrations.
The page supplies the quiet space. The artwork changes with what the reader is exploring.

## Shared colors

Use the [global CSS variables](../src/styles/global.css) in pages and components. Change those variables when the palette changes.

| Role | CSS | Light | Dark |
| --- | --- | --- | --- |
| Page, header and footer | `--background` | Cream `#f7f1e6` | Charcoal `#1e1f20` |
| Text | `--foreground` | `#292827` | `#f5eee2` |
| Dates and supporting text | `--muted-foreground` | `#615c56` | `#c1bbb1` |
| Raised surface | `--card` | `#fffbf4` | `#27282a` |
| Divider | `--border` | `#ddd5c8` | `#47474a` |
| Links and keyboard focus | `--link`, `--ring` | `#2a5972` | `#98c5db` |

The root theme class controls both header buttons and command search. BaseLayout persists the choice and updates the browser color.
The manifest uses charcoal before a preference is available. Keep status and chart colors independent of surface colors.

## Type and imagery

- Use Instrument Sans for names, articles, controls and card descriptions. Keep IBM Plex Mono for code.
- Use Instrument Serif italic for section index titles, the homepage quotation and a cover's closing phrase.
- On Home, let one [continuous print](../src/styles/landing.css) fade into the page behind the controls and copyright.
- Keep the article column clear. Use the margins for waves. Let the title, experiment or project choose its own image.
- Keep the original logo and wave crops. To add artwork, use the [cover workflow](../skills/blog-thumbnails/SKILL.md).

## Review decisions

| Observation | Decision | How to check |
| --- | --- | --- |
| Black and white strips interrupted the homepage artwork. | Blend both edges with the same page color. | Inspect the row under the header and above the footer in portrait and landscape. |
| Moving from Blog to Projects changed the palette and type. | Share the page, panel and link colors and the index heading treatment. | Navigate between Home, Blog, Research and Projects in both themes. |
| Low opacity weakened small labels. | Keep secondary text at its full ink color. | Sample actual backgrounds under text, including artwork, tags, dates and filters. |
| Academia cards had a second reading action and a hard edge around each diagram. | Blend each diagram into a short study summary. Stretch the title link over the card and group the source links below the summary. | Select the diagram or title. Tab through the PDF, code and source links separately. |
| Repeated icons made projects hard to distinguish. | Give each project an illustration and fade it into the summary. Keep the source links together. | Check that the image opens the guide and a failed load leaves the text and links usable. |
| After a command-palette change the theme button missed a click. | Read the current document class on every toggle. | Toggle through search, then the header. Resize and reload. Check keyboard focus. |
| Readers could not find the router subposts from the blog list. | List subposts inside the guide's card and at the top of the guide, with one label and read times in one column. | Select a subpost, then the card around it. Tab through each link. Filter by a tag that only a subpost has. |
| Captions in full-size italics competed with the article, and formulas looked too large. | Set captions smaller and quieter with a bold label. Center one line, left-align more. Draw formulas at 1.1 times the text. | Compare a caption and a formula with the paragraph beside them at 390 and 1440 pixels. Scroll over a tall formula. |
| Narrow tables sat at the left with empty space beside them. | Center every table in the column. Keep cell text left-aligned. Let a wide table fill the column. | Measure the space on both sides at 390, 820 and 1440 pixels. |
| Still prints felt flat on Home and Academia. | Move one part of a print, and only where the motion explains the subject. The sea is the only loop, and it has a pause button. The MountainCar card plays once. | Watch the [wave](../src/lib/waveMotion.ts) and the [car](../src/lib/mountainCar.ts) in both themes. Turn on reduced motion and confirm that both stay still. |

Check at 320, 390, 717 and 1440 pixels, plus a short landscape viewport. Include reduced motion.
Aim for 4.5 to 1 contrast for ordinary text and 3 to 1 for large text and controls.
Check loading, empty and failed artwork states whenever the relevant component changes.

## Visual checks

Review the [desktop](screenshots/site-desktop.jpg) and [mobile](screenshots/site-mobile.jpg) views together.
Compare the earlier diagrams with the blended project illustrations on [desktop](screenshots/project-cards-desktop.jpg)
and [mobile](screenshots/project-cards-mobile.jpg). The left side shows the earlier design in each comparison.
Check the alignment of the source links and how much space the illustration leaves for the summary.

## Interactive articles

The reader scrolls the article itself. A visual can expand or change without a second scrollbar.
Use an Obsidian marker such as `<!-- embed:confirmation-bias -->` on a separate line.
The article inserts the registered component in that place, including inside notes and disclosures.
For cross-posts, the Markdown export substitutes a static preview linked to the standalone interactive version.
Run `scripts/generate-visual-previews.mjs` against a local preview to refresh the images.
The timeline preview shows the first milestone. The full timeline stays in the article.

Compare the original framed views on the left with the inline versions on the right in each pair.
Check the [callout and evidence controls](screenshots/inline-desktop.jpg) and the
[phone labels and timeline](screenshots/inline-visuals.jpg).
