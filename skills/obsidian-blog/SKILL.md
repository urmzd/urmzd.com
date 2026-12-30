---
name: obsidian-blog
description: Author or reconcile urmzd.com blog notes, public drafts and linked technical companions in Obsidian. Use before editing blog content, syncing the vault, resolving differences, changing visibility or verifying draft exposure.
---

# Blog workflow

Edit posts in `~/Obsidian/Blog/`. This repository owns the workflow, site code, and skills.
Treat `src/blog/` as a guarded export. Never use a directory mirror or edit both copies independently.
Run commands at the repository root. This checkout uses a manual script. Opening Obsidian does not run it.

## In Obsidian

Start a private note with these Properties. Private notes can omit publication fields.

```yaml
---
visibility: internal
draft: true
---
```

| visibility | draft | Result |
| --- | --- | --- |
| internal | true | Stays in the vault. An existing site copy triggers a warning. |
| public-draft | true | Direct link and card. Excluded from production listings, RSS, sitemap, text indexes and Markdown downloads. |
| public | false | Eligible for public listings. The validator also accepts an omitted draft field for this visibility. |

A public draft is **unlisted**. A build includes its page and card. Anyone with the link can read them after deployment.
Use internal for anything private. Missing or unknown visibility blocks export. Both draft modes require an explicit boolean true.
Use explicit `draft: false` for new approved public posts. The compatibility rule for omitted draft applies to any explicitly public note.
Never infer consent to publish from a note edit.

1. Add title, description, pubDate (YYYY-MM-DD) and a list of tags before export.
2. Choose a stable, unique Markdown filename. Spaces become hyphens. Paths flatten and filenames become lowercase.
3. Group related notes in a folder named after the parent. Give the parent the same basename as the folder.
4. Add a list property such as `notes: ["[[sample-detail]]"]`. Add a reciprocal link on the companion.
5. Add `companionOf: sample-guide` to each companion. Use the parent ID, even when the preview uses a codename.
6. Give each parent reference the companion ID as its HTML anchor. Link to the companion's site route. The template builds return links.
7. Check site links separately from Obsidian links. A lowercase letters-only codename replaces the slug only while draft is true.
8. To publish a companion, publish its parent first. The site then lists it as a subpost of the parent, in the order of the parent's anchors.

The exporter strips the vault-only visibility and notes properties. It preserves article text, draft and companionOf.
The script handles Markdown only. Review attachments separately. Use a separate reviewed public image folder for each post.
Keep the originals in the vault and check every referenced site path.
Keep private attachments outside public directories.

## Review and sync

1. Run `npm run sync:obsidian` for a read-only plan. Inspect differences before applying. The command returns 1 for unresolved rows.
2. Run `node --test scripts/sync-obsidian.test.mjs` when changing the workflow.
3. Run `npm run sync:obsidian -- --apply` for reviewed changes. It processes safe pairs independently even when other rows conflict.
4. Repeat the dry run. Confirm equality for each selected note. Open the local page and test links both ways.
5. Inspect the generated index, RSS, sitemap, text indexes, Markdown routes and OG cards after visibility changes.

The first apply records equal pairs or creates missing files exclusively. Equality compares the exported bytes after stripping vault properties.
The baseline records the vault path and SHA-256 of the export. Each checkout has its own baseline.
A later update requires the same vault path,
unchanged route and draft state, and an exact match to the last destination hash. The script rechecks both files,
saves a verified backup, and replaces the file by atomic rename. Avoid simultaneous manual writers.
State and backups live under `~/Library/Application Support/urmzd.com/blog-sync/<checkout hash>/`.
There is no deletion, automatic watcher, commit or deployment.

## Conflicts and recovery

- A missing baseline with differing files, an edited destination, a changed route or a publication transition requires review.
- Keep the vault original, destination and any backup. Apply only an approved reconciliation in the vault.
  Verify that the next dry run shows `equal` before recording a new baseline for a previously untrusted pair.
- Preserve both versions. Compare the bodies and frontmatter. Never use timestamps to choose a winner.
- A missing note leaves the destination intact. For an internal copy, stop any release and check the page, card and feeds.
  Keep the old file intact. Exclude it from the Astro collection pending explicit reconciliation.
- For recovery, compare the reported .bak file against both current copies. Restore the intended text in Obsidian,
  retaining vault properties. Preview the guarded update before applying. If the destination also changed, reconcile manually with approval.
- Never reset the baseline to accept an unexplained difference. An apply can establish trust after both sides agree again.
