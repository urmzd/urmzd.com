# AGENTS.md

Instructions for AI agents working on this repository.

## Project overview

Personal website and blog at [urmzd.com](https://urmzd.com). Built with Astro, React islands, and Tailwind CSS v4. Author blog posts as Markdown in Obsidian Blog.

## Architecture

```
src/
  pages/          # Astro routes (index, blog, projects, research, about, rss, og)
  components/     # React (.tsx) and Astro (.astro) components
  layouts/        # BaseLayout.astro — single layout wrapping all pages
  blog/           # Guarded Markdown exports from Obsidian Blog
  data/           # Static data: imageCredits.ts, navItems.ts, projectCategories.ts, projectGuides.ts, scriptMappings.ts, socialLinks.ts, welcomeTimeline.tsx
  hooks/          # React hooks (useScrollDirection, useReducedMotion, useSimulatedPulse, useTextScramble)
  lib/            # Utilities (i18n, readTime, search, utils, mdxToMarkdown, enhanceCodeBlocks)
  styles/         # global.css (Tailwind v4)
  content.config.ts  # Astro content collection schemas for blog and projects
public/
  images/         # Static images (welcome timeline, logos)
  projects/       # Project demo assets organized by slug
  fonts/          # Web fonts
  icons/          # PWA icons
```

## Key conventions

- **Site identity:** Follow [the shared palette and type rules](design/README.md) before editing theme or artwork.
- **Styling:** Tailwind CSS v4 with dark mode default. Use `cn()` from `src/lib/utils.ts` for class merging.
- **Components:** React components use `.tsx`. Astro components use `.astro`. React islands are hydrated via `client:load` or `client:visible`.
- **Content:** Author blog notes in `~/Obsidian/Blog/`. Treat `src/blog/` as a guarded export. Read `skills/obsidian-blog/SKILL.md` first. Posts must include valid frontmatter matching the schema in `content.config.ts`.
- **Images:** Place in `public/` under the appropriate subdirectory. Third-party photos require a credit entry in `src/data/imageCredits.ts`.
- **Glassmorphism:** All cards, pills, badges, and interactive surfaces use the glassmorphism utility classes defined in `src/styles/global.css`. Use `glass-card` for card containers, `glass-pill` for small badges/tags/pills, `glass-input` for form inputs, and `glass-panel` for larger panels. Never use plain `border border-border` for pill/badge elements — always use the corresponding glass class. The `project-card` and `tech-badge` CSS classes already compose these (e.g., `project-card` includes `glass-card`, `tech-badge` includes `glass-pill`).
- **Index pages:** Use an italic serif heading. Blog defaults to faded rows. Projects and Academia use horizontal cards with stacked phone layouts. Keep category filters on Projects.
- **Subposts:** A post with `companionOf: <guide ID>` is a subpost. `src/lib/subposts.ts` nests it under its guide in the blog list and at the top of the guide. Never give it its own row beside the guide. Use `SubpostList` for both places.
- **Figure captions:** Write `*Figure 5 — Text.*` on its own line under the figure. `src/lib/remark-figure-captions.ts` renders the bold label. A one-line caption is centered. A longer one starts at the figure's left edge.
- **Tables:** Center the table in the column. Keep the text in its cells left-aligned. `scripts/figure-captions.test.mjs` checks this.
- **Display math:** Formulas may scroll sideways on a phone, never up and down. `scripts/figure-captions.test.mjs` checks both rules.
- **Interactive articles:** Put `<!-- embed:critical-thinking-loop -->` on its own line in Markdown. Use a name from `src/lib/visualEmbeds.ts`. The article renders a native island. Markdown exports use a linked preview. Keep `/embed/<name>` available for those links.
- **Portfolio:** Use `src/data/projectGuides.ts` for software introductions and research postmortems. Missing guides show only source links. Never embed a README as the reading experience.
- **Media:** Check [source evidence](design/artwork-sources.md) before using screenshots. Use original illustrations when reuse terms are unclear.
- **Card content integrity:** All card content — including tags, metadata, and secondary links — must be inside the card container (the `<a>` or wrapping element with `glass-card` / `project-card`). Never render card-related content as a sibling outside the card. Use `event.stopPropagation()` on nested interactive elements (e.g., tag links) to prevent them from triggering the parent card's navigation.
- **No content-visibility on cards:** Do not use `content-visibility: auto` or `contain-intrinsic-size` on card elements. These cause layout instability when actual content height differs from the estimated intrinsic size.
- **Linting:** Biome handles lint and format. Run `pnpm run lint` and `pnpm run format:check` before committing.
- **Git hooks:** `.githooks/` holds only a `commit-msg` hook. No hook runs Biome.

## Available components

### Content components (for use in MDX blog posts)

Import individually or via barrel export from `../components`:

| Component | Purpose | Hydration |
|-----------|---------|-----------|
| `PreviewLink` | External link with hover preview card | `client:load` |
| `ExploreCard` | Collapsible card for supplementary content (Snippet of the Week) | `client:load` |
| `Aside` | Side-note or callout box | `client:load` |
| `BlockQuote` | Styled quotation with author/source attribution | `client:load` |
| `PullQuote` | Large emphasized inline quote | `client:load` |
| `Collapsible` | Generic collapsible section | `client:load` |
| `YouTubeEmbed` | YouTube video embed (takes `id` and `title` props) | `client:load` |
| `ChatDemo` | Interactive AI chat demonstration | `client:visible` |
| `Phonetic` | IPA pronunciation display (takes `ipa` prop) | `client:load` |
| `ScriptInline` | Script/alphabet transliteration | `client:load` |
| `GPEvolutionVisualizer` | Animated genetic programming visualization | `client:visible` |
| `CriticalThinkingLoop` | Animated critical thinking loop diagram | `client:visible` |
| `FirstPrinciplesVisual` | First principles breakdown | `client:visible` |
| `ConfirmationBiasVisual` | Confirmation bias illustration | `client:visible` |
| `ExtrapolationVisual` | Extrapolation concept visual | `client:visible` |
| `ConsilienceVisual` | Consilience concept visual | `client:visible` |
| `SearchLandscapeVisual` | Search/optimization landscape visual | `client:visible` |
| `Cite` | Inline superscript citation linking to reference list | none |
| `References` | Rendered reference list with back-links to inline citations | none |

### Page/layout components (not for MDX)

| Component | Purpose |
|-----------|---------|
| `Hero` | Landing page hero section |
| `LandingExperience` | Homepage print, identity and social links |
| `WelcomeTimeline` | About page timeline |
| `TimelineImage` | Image with credit overlay (used in timeline) |
| `AutoHideHeader` | Scroll-responsive header |
| `NavbarMenuEnhanced` | Main navigation |
| `MobileMenu` | Mobile navigation drawer |
| `MobileTOC` | Mobile table of contents |
| `TableOfContents` | Desktop table of contents |
| `CodeBlockEnhancer` | Adds copy buttons to code blocks |
| `HeadingLinkEnhancer` | Adds anchor links to headings |
| `ProjectCard` / `ProjectHero` | Project listing and detail pages |
| `BlogSearch` | Blog search with fuzzy matching |
| `SocialDock` / `SocialLinksGrid` | Social links display |
| `ShareButton` / `CopyMarkdownButton` | Post sharing utilities |
| `ModeToggle` | Dark/light theme toggle |
| `StatusBadge` | Project status indicator |
| `NewsletterSignup` | Newsletter subscription form |
| `ArchitectureFlow` | Architecture diagram component |
| `NavigationMenuDemo` | Navigation menu showcase |

### UI primitives (`src/components/ui/`)

| Component | Source |
|-----------|--------|
| `button` | shadcn/ui |
| `dropdown-menu` | shadcn/ui + Radix |
| `navigation-menu` | Radix |
| `navbar-menu` | Custom animated nav |
| `timeline` | Custom timeline renderer |
| `floating-dock` | Animated floating dock |
| `link-preview` | Hover link preview card |
| `placeholders-and-vanish-input` | Animated search input |
| `aurora-background` | Aurora gradient background |
| `background-lines` | Animated background lines |
| `plexus-background` | Three.js plexus network (+ `plexus-webgl/` subdir). No page uses it |

## Content rules

### Blog posts

- Set `visibility: internal` and `draft: true` for private notes. They stay in the vault.
- Exportable notes need `title`, `description`, `pubDate` and `tags`. Set `visibility: public-draft` and `draft: true` for unlisted drafts. Production builds include their pages and cards.
- Use `visibility: public` and `draft: false` for approved public posts. The exporter removes `visibility` and vault links in `notes`.
- Run `npm run sync:obsidian` to inspect the plan. No automatic mirror runs. Preserve conflicts and repository-only posts.
- Read the [workflow](skills/obsidian-blog/SKILL.md) before `npm run sync:obsidian -- --apply`. It writes every safe pair, even when other rows fail. Review backups before recovery.
- Write a worked example as a logical statement. Start with **Assume** and a list of what is given. Follow with **Then** and the calculation. End with **So** and what it means. `scripts/worked-examples.test.mjs` checks the order. Keep a scenario with no calculation as ordinary prose.
- Write two or more definitions as a numbered list, so people can skim them: `1. **Token**: a unit the model processes or generates.` Capitalize the term, then say what it is. `scripts/definitions.test.mjs` checks this. Keep a single definition in its sentence.
- Tags are arrays of lowercase strings.
- The site can render MDX with React islands. The vault exporter accepts only `.md` posts.
- Support KaTeX math via `remark-math` + `rehype-katex` (`$$` for display, `$` for inline).
- Support Mermaid diagrams via fenced ` ```mermaid ` code blocks. `src/lib/remark-mermaid.ts` converts the fence into a placeholder and `MermaidRenderer` (loaded in the blog template) lazy-loads mermaid client-side, theme-aware (re-renders on dark/light toggle).

## Snippet of the Week

Every blog post should close with a **"Snippet of the Week"** — a cross-domain educational tangent inside an `ExploreCard`. This is a core content convention established in the first post.

**Pattern:**
```mdx
## Snippet of the Week

<ExploreCard client:load title="Topic — Subtitle">

Explanatory prose connecting the snippet to the post.

#### The Math (optional)
$$
LaTeX formula
$$

#### The Code
```language
code sample
```

#### The Connection
Ties the snippet back to the post's theme.

</ExploreCard>
```

**Rules:**
- Must be from a **different domain** than the post's primary subject.
- Should include code and/or math when applicable.
- `ExploreCard` is collapsed by default.
- Posts with formal references use a `## References` section with numbered citations instead of or in addition to the snippet.

## Citations

Blog posts with references use `Cite` and `References` components for dynamic two-way linking.

**Usage:**
```mdx
import Cite from '../components/Cite';
import References from '../components/References';

...training datasets<Cite id={1} />.

---

<References items={[
  { id: 1, text: 'Author. "Title." Source, Year.', url: "https://..." },
]} />
```

- `<Cite id={N} />` renders as superscript `[N]` linking down to `#ref-N`.
- Each reference entry's `[N]` links back up to `#cite-N`.
- No `client:load` needed — both are static markup.
- `id` values must match between `Cite` and `References` items.
- Place `<References>` at the end of the post after `---`.
- `text` contains the citation (author, title, source, year) — URL renders separately.

## Visual and media guidelines

- **Image format:** WebP for photos, SVG for charts/icons, PNG for screenshots with text.
- **Image credits:** Any third-party image must have a corresponding entry in `src/data/imageCredits.ts` with photographer name and URL.
- **YouTube embeds:** Use the `YouTubeEmbed` component with a valid video ID.
- **Project guides:** Written in `src/data/projectGuides.ts`. Card artwork goes in `src/assets/project-art/<slug>.webp`.
- **OG images:** Auto-generated via Satori at `src/pages/og/[...slug].png.ts`. Uses the Instrument fonts in `src/assets/social/` (loaded by `src/lib/blogCards.ts`).

## Reposts

The repost generation and publishing pipeline lives in [urmzd/broadcast](https://github.com/urmzd/broadcast). Broadcast reads this repository through `BROADCAST_BLOG_DIR`; use its documentation for setup and publishing workflows.

To generate platform drafts with Broadcast installed and configured:

```bash
broadcast generate <slug>
```

Repost generation is a separate workflow from editing blog content in this repository.

## License

- **Code** (source, config, tooling): Apache License 2.0
- **Content** (blog posts, images, branding): CC BY-NC-ND 4.0

Any contributed images must be compatible with CC BY-NC-ND 4.0 or be original work.

## Available skills

- **obsidian-blog** (`skills/obsidian-blog/SKILL.md`) governs authoring, visibility, companions, guarded sync and recovery.
- **blog-readability** (`skills/blog-readability/SKILL.md`) reviews explanatory visuals, reading time and dense passages without editing the draft.
- **blog-thumbnails** (`skills/blog-thumbnails/SKILL.md`) covers editorial illustrations and feed-scale metadata checks.

- **visual-audit** (`skills/visual-audit/SKILL.md`): Audit visuals for replacements, feel consistency, reference integrity, and credit compliance. Use when adding, changing, or reviewing images and media.
- **authoring-showcase** (`skills/authoring-showcase/SKILL.md`): Curate metadata, introductions, postmortems and sources for Projects and Academia.


## Do not

- Remove or rename the Instrument fonts referenced in `src/lib/blogCards.ts`. Keep their OFL notices.
- Add images without credit entries for third-party work.
- Modify `content.config.ts` schemas without updating all existing content to match.
- Use `git add -A` — stage specific files to avoid committing `.env` or build artifacts.
- Skip the Snippet of the Week in new blog posts without explicit instruction.
- Use `client:load` for heavy visualization components — prefer `client:visible` for anything with animations or WebGL.
