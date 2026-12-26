# Site artwork sources

## Originals

[design/originals](originals) holds the unedited PNGs from OpenAI image generation. The build does not read them.
Each file matches the SHA-256 recorded below, before cropping, resizing or WebP encoding.
The four homepage wave originals are in [design/splash/source](splash/source).

| Folder | Files | Contents |
| --- | --- | --- |
| [research](originals/research) | 6 | Two Academia card prints and four study prints |
| [covers](originals/covers) | 7 | The section illustrations and the blog covers |
| [projects](originals/projects) | 5 | Sheets holding the 34 project covers |

## Section illustrations

The Blog, Projects and Academia cards use original images generated for this site with OpenAI image generation.
The design brief asked for quiet space on the left, textured paper and a different subject for each section.
The three panels came from one 1024 × 1536 image, [sections.png](originals/covers/sections.png). Its SHA-256 is
`c19fcf39a5288e89de3db828116813efea63b67e4dfe84ddad51bc80d25abb05`.
The export kept 1024 × 508 pixels per panel, trimming two pixels at each horizontal boundary.
Sharp encoded each crop as WebP at quality 90. The renderer adds the site's mark and type separately.

| Under [src/assets/sections](../src/assets/sections) | Subject | First row (zero-based) | WebP SHA-256 |
| --- | --- | --- | --- |
| [blog.webp](../src/assets/sections/blog.webp) | Quill and ink | 2 | `b32b437278adf982831b2b7a1e277515ed802e96e4dacd12585b342bd182dfb4` |
| [projects.webp](../src/assets/sections/projects.webp) | Exploded mechanical assembly | 514 | `4134c55bd3dae5350b17d892ded0e01e3a7edbbe751fbe3804982c095233390c` |
| [academia.webp](../src/assets/sections/academia.webp) | MountainCar and a summit flag | 1026 | `d48d53d2a95729976b18704e2c1fa4894c55e5ddac72f77063c8b7e4e61c26c7` |

The [site license](../LICENSE) names graphics in `public/images/`. It does not expressly list the section art directory.
This inventory records origin and makes no additional license grant. No third-party illustration was supplied as a source panel.
The social typefaces have separate [Instrument Sans](../public/fonts/Instrument-Sans-OFL.txt) and
[Instrument Serif](../public/fonts/Instrument-Serif-OFL.txt) notices. See the [cover workflow](social-previews/README.md).

## Study illustrations

Each study has two original prints, except RLGP and Linear GP, which have one.
All six came from OpenAI image generation at 1774 × 887 pixels. No third-party image was supplied.
The hashes identify the generated originals before resizing. The originals are in [originals/research](originals/research).

| Study | Academia card, under [src/assets/research](../src/assets/research) | Sharing cover and study page, under [src/assets/social](../src/assets/social) |
| --- | --- | --- |
| `rlgp-thesis` | Uses the MountainCar section print | `b8835040524dc3abe98f6c609dc04404d22b35099181dfb0968918eeeaf7cb85` |
| `linear-gp` | None | `d1c9a696a131c739f324bb47d74ae5f71bad7d9c9ed87142a092217b4da44d11` |
| `md-classifier` | `b05248bd42f691c115ca5ec0fea0bbfe60c622595ba5ac89d46132a505ad2b97` | `6b90c8d9b8809bf2e5ad2d5cc09e394f8b9a3b691be22753278b60814dedf9f3` |
| `lepus-classifier` | `438f6b40cc80007b2835c7bda5318f7844d3c693505bcf3b64bd7a6fc14bbc3e` | `2f43182e52afa2467089250384c77594bf5c38f008a194753cd5c7967f92dfa9` |

## Blog cover illustrations

The blog covers came from six OpenAI images. Four hold three stacked panels at 1024 × 1536 pixels. Two hold one picture at 1774 × 887.
Two panels are not on the site. They are kept here for later use.

| Original | Pictures, top to bottom | SHA-256 |
| --- | --- | --- |
| [sh-rag-welcome.png](originals/covers/sh-rag-welcome.png) | `sh`, `rag-is-immortal`, `welcome` | `3159421eeccb9a33774fe4b021002c83d5edcc0cf5085a0cc7336b32dd4e783b` |
| [critical-thinking-people-langchain.png](originals/covers/critical-thinking-people-langchain.png) | `critical-thinking`, `people-not-ai`, `langchain-dissection` | `35454cee2aa92a945dc496996cf770bf6783c00fad8ad9e982e52b71eb50af91` |
| [durable-evals-railway.png](originals/covers/durable-evals-railway.png) | `durable-agent-workflows-are-just-data-pipelines`, `how-to-trust-evals`, unused mountain railway | `e033917fb086651fc60012fab05384de5d9b75830ca8ca543dcdbd0af9047ac7` |
| [cache-fidelity-birds.png](originals/covers/cache-fidelity-birds.png) | `router-cache`, `router-fidelity`, unused first version of the birds | `1e7af1feca1147466521e95900c1b7b0ad1dc8fb561f3c6b4a26502b546d192f` |
| [untangling-a-router.png](originals/covers/untangling-a-router.png) | `untangling-a-router` | `e0509ca331b72659343c00efd97f68ae611b17ecc10c42a205c407883f29513e` |
| [router-variation.png](originals/covers/router-variation.png) | `router-variation` | `8d4b3d7a2a7ab061c97a1e94828de670888b9d07921ebbee1aeaedb086decc0d` |

## Moving layers

The files in [src/assets/motion](../src/assets/motion) come from prints already listed here. No new artwork was generated.
[prepare-layers.py](motion/prepare-layers.py) makes all of them. It reads the wave originals in [design/splash/source](splash/source)
and the section image, [sections.png](originals/covers/sections.png).

| Layer | Contents |
| --- | --- |
| `sea-*` | The wave without its loose spray. The script repairs the paper behind each drop. |
| `spray-*`, `spray.json` | The original drops in one strip, with their positions in the print |
| `swell*` | How far each area may move |
| `mountain-hill`, `mountain-car`, `mountain-flag`, `ridge.json` | The MountainCar print in three layers, with the height of the slope |

## Project illustrations

The [project covers](../src/assets/project-art) came from five text prompts to OpenAI image generation.
Each shows an idea behind a project. These illustrations do not depict product interfaces.
No third-party image or screenshot was supplied. The site itself uses its existing light and dark wave images.

Each source measured 1254 × 1254 pixels. The first four used two columns and four rows.
The last used one column and two rows. Each crop omits four pixels along every edge.
Sharp limited the width to 940 pixels and encoded WebP at quality 85.
These hashes identify the original sheets before cropping. The rows match `sheet-1.png` to `sheet-5.png` in
[originals/projects](originals/projects), in order. The filenames below omit the WebP extension.

| Panels in reading order | Source SHA-256 |
| --- | --- |
| `humagen`, `humagen-cli`, `oag`, `sr`, `fsrc`, `anycontext`, `anyshot`, `dotfiles` | `82415cc4df82c998ec5e76329308902f4d836f7022d251870cf8af786e2940cc` |
| `streamsafe`, `gymnasia`, `openlearn`, `lazyspeak.nvim`, `languide`, `incipit`, `inkmap`, `jamalong` | `3824148ce12fd2f25569a898b7f1f6482a8bed95572aaed53e08f073cddd16a3` |
| `orchagent`, `vitrum`, `open-artifact-protocol`, `playscape`, `fiber`, `anchor`, `mnemonist`, `vultus` | `8eedf27b2d493f9db18722a1f5deb00f2910bdccaab5b5198fa7cd993b474371` |
| `whiteboardy`, `zigbee-skill`, `broadcast`, `zoro`, `lightning-kfold`, `chess-cli`, `flappy-bird`, `barter-trader` | `b559da3ea8558a529158a12c3ad52406e1b052ebff90a75c6928ee18fb7176c3` |
| `humagen-sdk`, `linear-gp` | `b42cc2b476cea2dc602dfcb6072772cefcd5dd35f90978bff492d8a5cdd5e1f3` |

## Router figures

The eleven SVGs came from the supplied closing bundle. Six Matplotlib exports omit trailing spaces in path data.
The embedded color grid in the evaluation matrix matches the one in the bundle.
The [source note](../public/images/route/router-figures/sources.md) identifies the brand marks and model documentation for the serving examples.
The marks identify their respective owners. The source note credits Simple Icons. The exact conversion tool is unknown.

## Project screenshot review

These seven captures were used for local comparison. The public cards use original project illustrations.
Each local file matched the exact Git blob linked below. This verifies origin only.
The five source repositories have Apache 2.0 notices at their roots. I found no separate permission covering these captures.
The site does not redistribute the seven images or apply its image terms to them.

| Local filename | Public source at the matching revision | Git blob |
| --- | --- | --- |
| `agents-light.png` | [humagen/showcase/agents-light.png](https://github.com/urmzd/humagen/blob/260b6a3c5276bd1809fadcf8f456083afec88e8a/showcase/agents-light.png) | `b9730bedd207d6f6468a074220d24ff563e98b6e` |
| `agents-dark.png` | [humagen/showcase/agents-dark.png](https://github.com/urmzd/humagen/blob/260b6a3c5276bd1809fadcf8f456083afec88e8a/showcase/agents-dark.png) | `b8b30e1e0cfc19a5eaff414a9a209df474904b15` |
| `approval-wide.png` | [humagen-cli/showcase/terminal/approval-wide.png](https://github.com/urmzd/humagen-cli/blob/41e47de3832f10c89bc96d7c5a503a3ff34f0e26/showcase/terminal/approval-wide.png) | `644655660c7f9fbc95104d25b234aabb9fb396c1` |
| `mathematics-chapter.png` | [openlearn/showcase/mathematics-chapter.png](https://github.com/urmzd/openlearn/blob/7b0eb0031c96b74926cfa95b220731536ebd4c21/showcase/mathematics-chapter.png) | `9d89f49b226034a287ea6eb8771a18add2205baa` |
| `inkmap.png` | [inkmap/showcase/demo-light.png](https://github.com/urmzd/inkmap/blob/bd59d284e13e0a3b64a62f40e4924441be530715/showcase/demo-light.png) | `7caf35c5847d940cd164215b9040b54591adcf7d` |
| `open-rooms-light.png` | [jamalong/showcase/open-rooms-light.png](https://github.com/urmzd/jamalong/blob/0c6ba576c5c1807e6309d40b5282d777cfb1fc40/showcase/open-rooms-light.png) | `1c5a868e3a3921e9492027da71492fb1f7016b51` |
| `open-rooms-dark.png` | [jamalong/showcase/open-rooms-dark.png](https://github.com/urmzd/jamalong/blob/0c6ba576c5c1807e6309d40b5282d777cfb1fc40/showcase/open-rooms-dark.png) | `71dc42e4a89b565068fc15eef82e6ebe3310d1de` |

[Openlearn](https://github.com/urmzd/openlearn/blob/7b0eb0031c96b74926cfa95b220731536ebd4c21/README.md#license)
reserves the terms of individual assets and linked resources.
[Inkmap](https://github.com/urmzd/inkmap/blob/main/src/inkmap/assets/THIRD_PARTY.md)
records the MakeHuman arm mesh under CC0 and the three.js library under MIT. Those notices describe the inputs.
Keep any future screenshot outside the release until its reuse terms and depicted content have been reviewed.
