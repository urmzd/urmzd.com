---
name: blog-thumbnails
description: Design and check original urmzd.com blog thumbnails, X cards and Open Graph previews. Use for one article, companion covers, a visual refresh or a blog-wide rebrand.
metadata:
  author: urmzd
  version: "2.0"
---

# Blog covers

Read the [design notes and sample sheet](../../design/social-previews/README.md) and the
[reference guide](references/art-direction.md). Use [visual-audit](../visual-audit/SKILL.md) for media checks.
Follow [obsidian-blog](../obsidian-blog/SKILL.md) for writing or sync. Keep internal notes out of the site and image prompts.

## Find the subject

1. Start the local Astro server on 127.0.0.1:4321. Run the review command below before making changes.
2. Read the actual post and its figures. Check which version the site serves if the export differs from Obsidian.
3. State the question the reader brings and one detail that changes their answer. Sketch the relationship in a few marks.
4. Try a scene and a diagram. Pick the one readers can recognize at feed size. Give companions distinct ideas.
5. Check the sketch against the reference sheet. Preserve the mark, title hierarchy and breathing room.
   Let the subject suggest the palette, medium and movement. Keep external artwork out of the deliverables.

## Produce the card

1. Make one continuous landscape with a quiet left side. Leave lettering and the logo to the renderer.
   Check the crop at 1200 × 630 before refining the image. Use an original diagram for exact relationships.
2. Save an sRGB WebP in `src/assets/social/<post-id>.webp`. Use the stable file ID even when a draft has a codename.
3. Set `lines`, `size`, `color` and optional vertical `lift` in [blogCards.ts](../../src/lib/blogCards.ts).
   Use the final italic line for a meaningful phrase. Keep the full title and description in metadata.
4. Inspect the [renderer](../../src/pages/og/[...slug].png.ts). It enforces bounds, but cannot detect a branch behind a word.
   If the picture obscures a letter, move the subject or the headline. Preserve the type size where possible.
5. When replacing cached images, bump the blog version in `src/components/SEOMeta.astro` and the checker together.
   Leave unrelated section, project and research cards alone.

## Review

Run from the repository root with the existing dependencies. Keep the review directory outside the site.

```sh
review=$(mktemp -d)
node skills/blog-thumbnails/scripts/preview.mjs "$review"
printf '%s\n' "$review"
```

1. Use a fresh directory per pass. Compare `feed.png` at 360 × 189 per card. Inspect individual PNGs at full size.
2. Check light and dark surroundings at phone and desktop widths. Check the mark, thin strokes, margins and lower overlay area.
   Read the longest title aloud. A line break must preserve its meaning. Check that related posts are easy to distinguish.
3. Inspect `metadata.json` for titles, descriptions, canonicals, image paths, X card type, alternative text and draft indexing.
   The checker uses installed Chrome and local responses. Keep exclusions aligned with the Astro collection.
4. Verify the built PNGs against the reviewed ones. Check public listings and excluded routes after changes to visibility.
   Local evidence cannot establish a live platform's crop, cache or crawl result.
5. For a rebrand, compare a short title, a long title and related posts first. Revise one variable per pass.
   Inspect `published.jpg` and verify the selection against the public index. After approval, use that file for
   `design/social-previews/screenshots/blog-covers.jpg`. Keep `feed.png`, the report and draft proofs outside the repository.
