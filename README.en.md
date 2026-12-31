# Camo Generator

[日本語](README.md) | **English**

A web app that generates camouflage patterns from a seed value. Create patterns inspired by real-world camouflage, from woodland and flecktarn to digital, and export them as images, all in your browser.

**▶ [Open the app](https://camo-generator.suemura.app)** (no installation or sign-up)

<a href="https://camo-generator.suemura.app"><img src="docs/hero.webp" width="100%" alt="Six mannequins in different camouflage gear, each standing in front of fabric in the same pattern"></a>

## Features

- **Browse by decade**: Camouflage from around the world is stacked by the decade it was adopted, with the story behind each pattern
- **Reproducible**: The same seed and settings always produce the same pattern. All settings are stored in the URL, so you can share a pattern by sending a link
- **Recolorable**: Change the colors without changing the shapes. Pick from a color library that includes standards such as FS 595, RAL and BS 381C, or extract a palette from your own image
- **Fabric effects**: Lay a fabric (ripstop, twill, herringbone, canvas, nylon, knit or quilted) with adjustable relief, fading and dirt over the pattern without changing its shape, plus optional wear (washed, worn, mud, rain or snow) with adjustable strength, and optional creases (folds or crumples) with adjustable depth. They appear at the same scale on screen, in 3D and in exported images (not in SVG; the 3D vehicle skips the cloth weave and creases and takes fading, dirt and wear)
- **Seamless**: Generate tiles that repeat without visible seams, ready for fabric printing or 3D textures
- **Easy to preview**: View the cloth enlarged to fill the screen, the whole pattern without cropping, repeated tiling with a chosen number of columns and rows, or on a 3D model (fully equipped mannequin, vehicle, backpack, jacket, helmet, cloth or sphere). Full-screen mode hides the controls
- **Flexible export**: Save as PNG, JPG or WebP, sized in pixels (with wallpaper presets) or in physical units (mm / inch) with a DPI setting. Some patterns built on a cell grid, such as the MARPAT-inspired ones, can also be exported as SVG. With a fabric, wear or wrinkles selected, you can save the color map, normal map (OpenGL or DirectX) and roughness map as same-size PNGs for 3D and game engines
- **Private**: Generation, export and palette extraction all run in your browser. Your images are never uploaded

The interface is available in Japanese and English, with light and dark themes.

## Supported patterns

Every preset is *inspired by* the characteristics of a real pattern. None is a reproduction of an official design. There are more than 100; browse them all by decade in the app.

| Family | Examples |
| --- | --- |
| Woodland | Woodland (M81) / ERDL (US) / CCE (France) / DPM (UK) / Flecktarn (Germany) / JGSDF Type 2 (Japan) / TAZ 90 (Switzerland) |
| Desert | 3-Color Desert (DCU) / 6-Color Desert (DBDU) / Desert DPM (UK) / Wüstentarn (Germany) / Daguet (France) |
| Digital | MARPAT / AOR1 / AOR2 / UCP / CADPAT (Canada) / Type 07 (China) / EMR (Russia) / JASDF and JMSDF Digital (Japan) |
| Stroke | Tigerstripe / Rhodesian Brushstroke / Lizard TAP47 (France) / Strichtarn (East Germany) |
| Geometric / linear | Splinter (Germany) / M90 (Sweden) / Desert Night Camouflage (US) |
| Other | MultiCam / OCP (US) / MTP (UK) / Berezka KLMK (Soviet Union) / Schneetarn (snow) |

## How it works

The generator uses a different method depending on what characterizes each pattern.

| Method | Summary | Examples |
| --- | --- | --- |
| Patch quilting | Joins pieces of a source pattern along organic seams | Woodland, DPM, Lizard, AOR1 / AOR2 |
| Cluster growth | Grows clusters on a grid while keeping each color's share of the area | MARPAT, CADPAT, UCP, EMR |
| Spot placement | Overprints spots on a ground color, one color at a time | Flecktarn, Frog Skin, M05, Plane tree pattern, Erbsenmuster 44 |
| Geometric partition | Divides the plane into straight-edged polygons | Splinter, Sumpfmuster 43 (stippled along one side of the edges) |
| Shard merging | Merges a distorted triangle mesh into bent bands and large patches | M90 |
| Scale partition | Divides the plane into rounded scales around unevenly spaced points, separated by a light mesh | wz. 89 Puma |
| Leopard spots | Divides the plane into one cell per spot, then draws a broken ring or C-shape fitted to each cell | Zairean Leopard |
| Rain strokes | Scatters short, thin vertical dashes along columns | Strichtarn |
| Worm stripes | Stretches evenly spaced noise vertically into short stripes that join and fork | wz. 68 Moro |
| Grid with dropouts | Breaks up a uniform grid with dark blotches | Desert Night Camouflage |
| Dripping overprint | Overlaps vertically frayed patches, then adds dripping black arches and highlighted pebbles | Leibermuster 45 |
| Layered gradients | Places brushstroke-like shapes over a smoothly shifting ground | MultiCam, OCP, MTP, BME, Telo mimetico, Soldier 2000, JGSDF Type 1, Flächentarn, VSR-93, Flora, TTsKO, 2015M, MKK “Amoeba”, M89 Oak Leaf, M-MDU-02, vz. 95, vz. 60 Mlok, M59 Rocoso, Mitchell, Wine Leaf, M1964 Vertical Lizard, TAZ 90, Tigerstripe and Rhodesian Brushstroke (flat colors), Jigsaw m/56 (flat colors with one-sided edging) |
| Vine stripes | Overlaps meandering vertical strands into stripes with branches and gaps | Loreng Darah Mengalir |
| Branching bands | Picks routes through a mesh of points and draws them as unbroken, forking bands | Tundra |
| Leaf sheaves | Gathers broad leaves, blades, hairlines and stippling into sheaves that each share one direction, overprinted on sharp-cornered shards | South African Police 2nd Pattern |
| Speck competition | Lets every color compete for each rounded speck, so that specks alone build shapes of every size | NFP Green and Navy, Type 21 Starry Sky (square specks) |
| Overlapping flakes | Stacks jagged flakes from large to small, each taking its color from a field of light and shade | A-TACS AU |
| Stretched mesh | Prints clusters of hexagonal mesh, stretched outward from each center, over a blurred ground | Kryptek Highlander |
| Dot-blended areas | Lays out plain color areas first, then scatters non-overlapping round dots to both sides of each border, sized and spaced by distance from it | Punktmuster |
| Bursting patches | Place patches built from a few joined cores far apart, and break their edges into fine grains radiating outward | Bundeswehr Schneetarn |
| Straight-edged paint schemes | Tiles elongated polygons, or changes stripe direction and width from panel to panel, for aircraft and ship schemes | Lozenge, Dazzle |

For how methods are chosen and what was tried along the way, see the [method catalog](docs/01-tech-verification.md) (in Japanese).

## Run locally

You need Node.js 22 or later and pnpm 10.

```bash
git clone https://github.com/Suemura/camo-generator.git
cd camo-generator
pnpm install --frozen-lockfile
pnpm dev
```

To try only the generation algorithms without running the app, run `node prototype/build.mjs` and open the generated `prototype/index.html` in a browser.

## Development

The app is a single-page application built with React 19, TypeScript and Vite. The generation core, [`src/core/camo.js`](src/core/camo.js), is an ES module with no external dependencies that runs in both browsers and Node.js.

| Command | Description |
| --- | --- |
| `pnpm dev` | Start the development server |
| `pnpm check` | Check linting and formatting with Biome |
| `pnpm typecheck` | Check types |
| `pnpm test` | Run the tests, including checks that output is deterministic |
| `pnpm build` | Build for production (`dist/`) |
| `node tools/render.mjs <outdir> <seed> [scale]` | Render every preset to PNG |

| Directory | Contents |
| --- | --- |
| `src/` | The app and the generation core |
| `tools/` | Scripts for rendering, measurement and asset generation (usage is at the top of each file) |
| `tests/` | Vitest tests |
| `prototype/` | A test page for the generation algorithms |
| `docs/` | Design and operations documents |

The project documentation is written in Japanese:

- [Architecture](docs/architecture.md)
- [Specification](docs/02-spec.md)
- [Adding a camouflage preset](docs/04-add-preset.md)
- [Deployment](docs/03-deploy.md)
- [Working conventions](AGENTS.md) and [coding agent setup](docs/05-agent-workflow.md)

Reference images of real camouflage are not included in this repository for rights reasons. The app, the generator and the tests all work without them. If you use reference images during development, follow [`refs/README.md`](refs/README.md) (in Japanese) and do not commit them.

## Terms of use

Images you create with the app are free for personal and commercial use, with no credit required. The exceptions are JGSDF Type 2, DPM, Desert DPM and TAZ 83: because of the licenses of the original photos, you must include a credit when you publish or distribute them. The export panel lets you copy the credit. Third-party rights, such as trademarks, may still apply to pattern names and designs.

These terms cover the images you create. They do not license the code in this repository.

## Trademarks

MARPAT, MultiCam and other names are trademarks of their respective owners. This project is not affiliated with those owners or with any military or government body.

## Credits

Three of the source pattern files are derived from images that require attribution:

- `src/core/jgsdf2src.js` (JGSDF Type 2): converted to a reduced set of colors from [迷彩服2型の迷彩パターン.jpg](https://commons.wikimedia.org/wiki/File:%E8%BF%B7%E5%BD%A9%E6%9C%8D2%E5%9E%8B%E3%81%AE%E8%BF%B7%E5%BD%A9%E3%83%91%E3%82%BF%E3%83%BC%E3%83%B3.jpg) (photo by Crescent moon, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/))
- `src/core/dpmsrc.js` (DPM / Desert DPM): converted to a reduced set of colors from [DPM Combat 95 Camouflage Material MOD 45149982.jpg](https://commons.wikimedia.org/wiki/File:DPM_Combat_95_Camouflage_Material_MOD_45149982.jpg) (photo by Cpl Adrian Harlen RLC, UK MOD). Contains public sector information licensed under the [Open Government Licence v1.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/1/)
- `src/core/taz83src.js` (TAZ 83): stitched together from the fabric panels in [Alpenflage pants - front (14439007577).jpg](https://commons.wikimedia.org/wiki/File:Alpenflage_pants_-_front_%2814439007577%29.jpg) and converted to a reduced set of colors (photo by Andrew Toskin, [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/))

The following source pattern files are based on public domain or CC0 material:

- `src/core/m81src.js` (Woodland / CCE) and `src/core/dcusrc.js` (DCU / DBDU): US government patterns (public domain)
- `src/core/digsrc.js` (AOR1 / AOR2): swatch images [AOR-1](https://commons.wikimedia.org/wiki/File:Navy_Working_Uniform_%28NWU%29_Type_III_camouflage_pattern_swatch,_AOR-1.png) and [AOR-2](https://commons.wikimedia.org/wiki/File:NWU_Type_III_camouflage_pattern_swatch,_AOR-2.png) on Wikimedia Commons (U.S. Navy, public domain)
- `src/core/erdlsrc.js` (ERDL): swatch images from Wikimedia Commons (by Illegitimate Barrister, public domain)
- `src/core/vegetatosrc.js` (Vegetato): fabric photo "Vegetato deserto.jpg" from Wikimedia Commons (by Menelicche, public domain)
- `src/core/abusrc.js` (ABU): fabric photo "[ABU camouflage.jpg](https://commons.wikimedia.org/wiki/File:ABU_camouflage.jpg)" from Wikimedia Commons (by TravisAF, public domain)
- `src/core/wz93src.js` (wz. 93 Pantera): the uniforms in [U.S. Army photo 6904272](https://commons.wikimedia.org/wiki/File:Battle_Group_Poland_US_National_Guard_citizen_soldiers_teach_active_threat_response_(6904272).jpg) (photo by Adrian Patoka, U.S. Army, public domain)
- `src/core/auscamsrc.js` (Australian DPCU): [DPCU closeup, 2005.jpg](https://commons.wikimedia.org/wiki/File:DPCU_closeup,_2005.jpg) (photo by Larry Edmond, U.S. Army, public domain)
- `src/core/lizardsrc.js` (Lizard TAP47): [French Lizard Pattern Swatch from the 1950s.png](https://commons.wikimedia.org/wiki/File:French_Lizard_Pattern_Swatch_from_the_1950s.png) (CC0)

Other assets and references:

- 3D preview fabrics: [Fabric 036](https://ambientcg.com/a/Fabric036) from ambientCG (CC0, downscaled)
- 3D preview backgrounds: [Forest Slope](https://polyhaven.com/a/forest_slope) (Andreas Mischok), [Goegap](https://polyhaven.com/a/goegap) (Greg Zaal), [Horn-koppe Snow](https://polyhaven.com/a/horn-koppe_snow) (Grzegorz Wronkowski) and [Thompson's Beach Overlook](https://polyhaven.com/a/thompsons_beach_overlook) (Dario Barresi) from Poly Haven (CC0, modified)
- 3D rendering: [three.js](https://threejs.org/) (MIT)
- Parts of `prototype/experimental/`: informed by the algorithms in [camogen](https://github.com/glederrey/camogen) (MIT)
- Typefaces: [Murecho](https://github.com/positype/Murecho-Project), [Shippori Antique B1](https://github.com/fontdasu/ShipporiAntique) (SIL OFL 1.1)
