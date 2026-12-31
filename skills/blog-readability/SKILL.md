---
name: blog-readability
description: Review a blog post, technical guide or companion for explanatory visuals, excessive length and dense passages. Use when a writer asks whether readers can follow, skim or finish a draft, where a diagram would help, or whether to split. For social cards use blog-thumbnails.
metadata:
  author: urmzd
  version: "1.0"
---

# Review a reader's path

Review only. Leave the post, figures, visibility and mirror untouched. Use the requested version.
For this site, start in Obsidian Blog. Compare the body with the [site export](../obsidian-blog/SKILL.md)
before using rendered evidence. Never copy an internal note into the site for review.

## Measure the commitment

Run from the project root with the project's Node version and installed dependencies.
Pass just the notes in scope. Quote paths containing spaces.

```sh
node skills/blog-readability/scripts/measure.mjs "$HOME/Obsidian/Blog/how-to-trust-evals.md"
```

- Report the main path and optional reads separately. Check for repeated examples before adding times.
- The helper estimates paragraph, list and quotation words, retaining link labels and numeric values.
  It separates Markdown tables and emphasized numbered captions. It omits headings, frontmatter, HTML blocks,
  image labels, code, math and diagram syntax. Check custom components and unusual captions manually.
- Compare prose at 200–250 words/minute with the site's [estimate](../../src/lib/readTime.ts).
  Explain material differences. Following a proof, tracing arrows or running code takes additional time.
- Each section ends at the next heading of any depth. Long spans between figures or tables can cross headings.
  Check the longest section, the longest spans, and shorter clusters of formulas, choices or unfamiliar terms.
  A figure can reset a counter while leaving the reader's question unanswered.

## Test the explanation

1. State what the reader should be able to predict, compare or decide after each hard passage.
2. Read the text before and after the visual. Trace a concrete case through its labels, units, branches and caption.
   Check whether the reader can explain the conclusion and its assumptions. Flag contradictions and late explanations.
3. Inspect the actual visual at article width and phone width when available. Check labels, enlargement, color dependence
   and whether the caption or surrounding text conveys the takeaway. Use [visual-audit](../visual-audit/SKILL.md)
   for media implementation. Mark a source-only review clearly.
4. Check that each calculation lists its assumptions first, then the steps, then what the result means.
   Use the **Assume**, **Then**, **So** form from [AGENTS.md](../../AGENTS.md).
5. Identify what the reader has to keep in memory. Suggest a diagram for branching state, a table for exact comparisons,
   or an annotated example for a calculation. Prefer an existing figure, earlier reference or clearer caption when sufficient.
   Decorative images and cover art offer no evidence of understanding. A short story can carry a long passage unaided.
6. Open companion notes independently. Check prerequisites, local numbering, links to parent evidence and the return point.
   A reader entering directly may need a comparison that appears only in the parent.

## Decide and report

Lead with a length verdict against the intended reader, purpose and any stated time budget.
Flag overload when a section delays its payoff, combines independent decisions, or forces repeated backtracking.
Give its heading or lines, prose words, reading range and the specific task that gets harder.
Do not prescribe a visual quota or a universal maximum.

Recommend the smallest useful change. Try an earlier takeaway, descriptive anchor, skip link or worked example.
Suggest a split only for a self-contained question with a clear entry and return.
Name the conclusion and example that must stay in the main path, and the derivation a companion would retain.
Respect a deliberate linear structure. Preserve technical detail and voice.

For each important finding, give a location, what works or fails, and an actionable fix with the intended takeaway.
Include a justified keep decision. Distinguish measured evidence from editorial judgment and identify any unchecked rendering.
