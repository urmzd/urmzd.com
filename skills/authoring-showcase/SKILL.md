---
name: authoring-showcase
description: >
  Curate project and Academia listings, repository metadata, short software guides,
  research postmortems and source links for urmzd.com. Use when adding a portfolio
  entry or editing SHOWCASE.md.
allowed-tools: Bash Read Edit Write Grep Glob
metadata:
  author: urmzd
  version: "1.2"
---

# Authoring SHOWCASE.md

The site owns the reading experience. Public repositories supply metadata and primary sources.
Write each introduction in [projectGuides.ts](../../src/data/projectGuides.ts), keyed by the exact repository name.
Keep blog posts in [Obsidian Blog](../obsidian-blog/SKILL.md). Never copy a private retrospective into a project guide.

## How the pipeline works

The [GitHub loader](../../src/lib/github-loader.ts) selects public, non-fork repositories owned by `urmzd`.
It excludes the profile, `docs.urmzd.com` and repositories with the `unlisted` topic.
The `research` topic normally selects Academia at `/research/<repo>`. Other entries use `/projects/<repo>`.
[Portfolio classification](../../src/lib/projectPost.ts) keeps Linear GP under Projects as software from the RLGP honours research.
Its earlier research URL redirects to the software page.

Projects group active entries by [category](../../src/data/projectCategories.ts), newest push first within each group.
Archived work follows. Keep existing links and statuses when adding a guide.
The loader can use a SHOWCASE or README body for image discovery. HTML and Markdown detail pages never embed those bodies.
The [detail template](../../src/components/ProjectReading.astro) shows the guide and its references.
An entry without a guide has a links-only reading area.

## Prepare a guide

1. Read the public README, project metadata and relevant examples. For a research claim, check the paper, data and exact revision.
2. Verify the source and route. Change topics or external repositories only when the user asks for that change.
3. Write a one-minute introduction in the author's voice. Explain what the software does, the choice behind it and one concrete example.
4. For Academia, explain the question, what happened and what the reader can learn. Identify the dataset, metric and limits.
   Separate later software corrections from the original findings. Avoid causal claims when test inputs or training data differ.
5. Supply a display name, lead, paragraphs and relevant links. The template already adds the heading, GitHub, README and available paper.
   Use the explicit association in `projectPost.ts` for a related published post. Keep links distinct and label their purpose.
6. When a preview is missing or its reuse terms are unclear, illustrate one concrete idea from the guide. Save the image as `src/assets/project-art/<slug>.webp`. Keep the subject left of center so it survives the fade into the summary. Record the source in [artwork sources](../../design/artwork-sources.md). Check both themes at phone and desktop widths. Block the image once to check the text and links.

## Optional SHOWCASE metadata

The author can add a `SHOWCASE.md` file at the repository root for metadata overrides.
A repository needs no SHOWCASE file to appear. Example frontmatter for a software project follows.

```markdown
---
title: Incipit
description: Resume CLI with multi-provider AI review
tags: [career-tools, ai, cli]
---
```

All fields are optional. Missing fields fall back to GitHub metadata.

**Shared:**
- `title` — display name on the site. Defaults to repo name.
- `description` — 1-sentence tagline, under 80 chars. Defaults to the repo's GitHub description.
- `tags` — array of strings shown as chips. Defaults to the repo's GitHub topics.
- `image` — preview for cards using repository imagery. Can be relative to the repo root or absolute. The default project list uses local illustrations. The classic layout can use repository images.
- `category` — one of `agents`, `devtools`, `infra`, `ml`, `learning`. Defaults to a topic-based guess.

**Research-only:**
- `year` — publication year (number). Controls sort order on /research.
- `venue` — publication venue (e.g. "arXiv", "NeurIPS").
- `paperUrl` — link to the paper PDF or arXiv entry. Verify the link label against the actual destination.

## Verify locally

1. Run `node --test scripts/project-guides.test.mjs scripts/project-post.test.mjs`. Add new curated IDs to the coverage test.
2. Verify the index, categories, active and archived counts, HTML, Markdown, social image and reciprocal links.
3. Check the keyboard path, source labels and wrapping on a phone and a desktop in both themes.
4. Verify a missing guide with a fixture. Confirm the page has source links and no embedded README.
5. Check drafts and unlisted entries stay outside the intended audience. Report any source gaps and unverified external links.
