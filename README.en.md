# Camo Generator

[日本語](README.md) | **English**

A web app that generates camouflage patterns from a seed value. Create patterns inspired by real-world camouflage, from woodland and flecktarn to digital, and export them as images, all in your browser.

**▶ [Open the app](https://camo-generator.suemura.app)** (no installation or sign-up)

<p>
  <img src="public/thumbs/woodland.jpg" width="128" alt="Woodland-inspired pattern">
  <img src="public/thumbs/marpat.jpg" width="128" alt="Digital Woodland-inspired pattern">
  <img src="public/thumbs/tigerstripe.jpg" width="128" alt="Tigerstripe-inspired pattern">
  <img src="public/thumbs/flecktarn.jpg" width="128" alt="Flecktarn-inspired pattern">
  <img src="public/thumbs/splinter.jpg" width="128" alt="Splinter-inspired pattern">
  <img src="public/thumbs/multicam.jpg" width="128" alt="MultiCam-inspired pattern">
</p>

## Features

- **Browse by decade**: Camouflage from around the world is stacked by the decade it was adopted, with the story behind each pattern
- **Reproducible**: The same seed and settings always produce the same pattern. All settings are stored in the URL, so you can share a pattern by sending a link
- **Recolorable**: Change the colors without changing the shapes. Pick from a color library that includes standards such as FS 595, RAL and BS 381C, or extract a palette from your own image
- **Fabric effects**: Lay a ripstop grid, twill weave, fading and dirt over the pattern without changing its shape. They appear at the same scale on screen, in 3D and in exported images (not in SVG)
- **Seamless**: Generate tiles that repeat without visible seams, ready for fabric printing or 3D textures
- **Easy to preview**: View the result as a single cloth, as repeating tiles, or on a 3D model (jacket, helmet, backpack, cloth or sphere)
- **Flexible export**: Save as PNG, JPG or WebP, sized in pixels or in physical units (mm / inch) with a DPI setting. Some patterns built on a cell grid, such as the MARPAT-inspired ones, can also be exported as SVG
- **Private**: Generation, export and palette extraction all run in your browser. Your images are never uploaded

The interface is available in Japanese and English, with light and dark themes.

## Supported patterns

Every preset is *inspired by* the characteristics of a real pattern. None is a reproduction of an official design.

| Family | Presets |
| --- | --- |
| Woodland | Woodland (M81) / ERDL (US, lowland and highland) / Vegetato (Italy) / wz. 93 Pantera (Poland) / CCE (France) / Australian DPCU (Auscam) and DPNU (navy) / Type 99 Navy and Oceanic Woodland (Chinese navy) / K17 Navy and Coast Guard, K07 Coast Guard (Vietnam) / TAZ 83 Alpenflage (Switzerland) / TAZ 90 and MUT 16 (Switzerland) / JGSDF Type 2 (Japan) / Frog Skin (jungle side) / DPM (UK) / Flecktarn (Germany) / M/84 (Denmark) / Flectar-D (Russia) / M05 woodland (Finland) / Telo mimetico (Italy) / Erbsentarn M57 (Austria) / Plane tree pattern, summer side (Germany, 1937) / Erbsenmuster 44 (Germany) / Soldier 2000 (South Africa) / M/98 (Norway) / Leibermuster 45 (Germany) / JGSDF Type 1 (Japan) / Jigsaw m/56 (Belgium) / Flächentarn (East Germany) / VSR-93 (Russia) / NFP Green (Netherlands) / Flora (Russia, 1998) / TTsKO (Soviet Union, 1984) / 2015M (Hungary) / M89 Oak Leaf (Yugoslavia) / M-MDU-02 (Serbia) / vz. 95 (Czech Republic) / vz. 60 Mlok (Czechoslovakia) / M59 Rocoso (Spain) / Mitchell, clouds side, and Wine Leaf (USMC, 1953) |
| Desert | 3-Color Desert (DCU) / 6-Color Desert (DBDU) / Frog Skin (beach side) / Desert DPM (UK) / Wüstentarn (Germany) / Tibetarn (China) / Arid Flecktarn / M/01 and T/99 (Denmark) / TAZ 07 (Switzerland) / DPDU (Australia) / Daguet (France) |
| Digital | MARPAT (woodland and desert) / AOR1 / AOR2 / UCP / CADPAT (temperate woodland and arid, Canada) / Type 07 Universal, Ocean, Arid, Woodland, and Urban (China) / EMR (standard and desert, Russia) / NWU Type I (US Navy) / MM-14 (Ukraine, Army and Navy) / Doreng Layar (Indonesian Navy) / Granite B (South Korea) / JASDF Digital and JMSDF Digital (Japan) / Royal Malaysian Navy Digital / Philippine Coast Guard Digital / M-MDU-10 (Serbia) / M2008 Nano (Turkey) / ABU (US Air Force) / Type 21 Starry Sky (China) / WAVEPAT (ROK Marine Corps) |
| Stroke | Tigerstripe / Rhodesian Brushstroke / Lizard TAP47 (France) / Strichtarn (East Germany) / wz. 68 Moro (Poland) / Loreng Darah Mengalir (Indonesia) / M1964 Vertical Lizard (Portugal) / Blue Ripple (Chinese navy) |
| Geometric / linear | Splinter and Sumpfmuster 43 (Germany) / M90 (Sweden) / Desert Night Camouflage (US) |
| Other | MultiCam / OCP (Scorpion W2, US) / MTP (UK) / MMPU (Royal Australian Navy) / BME (France) / Berezka KLMK (Soviet Union) / MKK “Amoeba” (Soviet Union, 1938) / TTsMKK (Soviet Union, 1944) / Schneetarn (snow) / M/84 Urban / M05 snow (Finland) / wz. 89 Puma (Poland) / NFP Navy (Dutch Navy) |

## How it works

The generator uses a different method depending on what characterizes each pattern.

| Method | Summary | Examples |
| --- | --- | --- |
| Patch quilting | Joins pieces of a source pattern along organic seams | Woodland, DPM, Tigerstripe, AOR1 / AOR2 |
| Cluster growth | Grows clusters on a grid while keeping each color's share of the area | MARPAT, CADPAT, UCP, EMR |
| Spot placement | Overprints spots on a ground color, one color at a time | Flecktarn, Frog Skin, M05, Plane tree pattern, Erbsenmuster 44 |
| Geometric partition | Divides the plane into straight-edged polygons | Splinter, Sumpfmuster 43 (stippled along one side of the edges) |
| Shard merging | Merges a distorted triangle mesh into bent bands and large patches | M90 |
| Scale partition | Divides the plane into rounded scales around unevenly spaced points, separated by a light mesh | wz. 89 Puma |
| Rain strokes | Scatters short, thin vertical dashes along columns | Strichtarn |
| Worm stripes | Stretches evenly spaced noise vertically into short stripes that join and fork | wz. 68 Moro |
| Grid with dropouts | Breaks up a uniform grid with dark blotches | Desert Night Camouflage |
| Dripping overprint | Overlaps vertically frayed patches, then adds dripping black arches and highlighted pebbles | Leibermuster 45 |
| Layered gradients | Places brushstroke-like shapes over a smoothly shifting ground | MultiCam, OCP, MTP, BME, Telo mimetico, Soldier 2000, JGSDF Type 1, Flächentarn, VSR-93, Flora, TTsKO, 2015M, MKK “Amoeba”, M89 Oak Leaf, M-MDU-02, vz. 95, vz. 60 Mlok, M59 Rocoso, Mitchell, Wine Leaf, M1964 Vertical Lizard and TAZ 90 (flat colors), Jigsaw m/56 (flat colors with one-sided edging) |
| Vine stripes | Overlaps meandering vertical strands into stripes with branches and gaps | Loreng Darah Mengalir |
| Speck competition | Lets every color compete for each rounded speck, so that specks alone build shapes of every size | NFP Green and Navy, Type 21 Starry Sky (square specks) |

For how methods are chosen and what was tried along the way, see the [method catalog](docs/01-tech-verification.md) (in Japanese).

## Run locally

You need Node.js 22 or later and pnpm 10.

```bash
git clone https://github.com/Suemura/camo-generator.git
cd camo-generator
pnpm install --frozen-lockfile
pnpm dev
```

To try only the generation algorithms without running the app, download [`prototype/index.html`](prototype/index.html) and open it in a browser.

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

## Trademarks

MARPAT, MultiCam and other names are trademarks of their respective owners. This project is not affiliated with those owners or with any military or government body.

## Credits

Three of the source pattern files are derived from images that require attribution:

- `src/core/jgsdf2src.js` (JGSDF Type 2): converted to a reduced set of colors from [迷彩服2型の迷彩パターン.jpg](https://commons.wikimedia.org/wiki/File:%E8%BF%B7%E5%BD%A9%E6%9C%8D2%E5%9E%8B%E3%81%AE%E8%BF%B7%E5%BD%A9%E3%83%91%E3%82%BF%E3%83%BC%E3%83%B3.jpg) (photo by Crescent moon, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/))
- `src/core/dpmsrc.js` (DPM / Desert DPM): converted to a reduced set of colors from [DPM Combat 95 Camouflage Material MOD 45149982.jpg](https://commons.wikimedia.org/wiki/File:DPM_Combat_95_Camouflage_Material_MOD_45149982.jpg) (photo by Cpl Adrian Harlen RLC, UK MOD). Contains public sector information licensed under the Open Government Licence v1.0
- `src/core/taz83src.js` (TAZ 83): stitched together from the fabric panels in [Alpenflage pants - front (14439007577).jpg](https://commons.wikimedia.org/wiki/File:Alpenflage_pants_-_front_%2814439007577%29.jpg) and converted to a reduced set of colors (photo by Andrew Toskin, [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/))

The following source pattern files are based on public domain or CC0 material:

- `src/core/m81src.js` (Woodland / CCE) and `src/core/dcusrc.js` (DCU / DBDU): US government patterns (public domain)
- `src/core/erdlsrc.js` (ERDL): swatch images from Wikimedia Commons (by Illegitimate Barrister, public domain)
- `src/core/vegetatosrc.js` (Vegetato): fabric photo "Vegetato deserto.jpg" from Wikimedia Commons (by Menelicche, public domain)
- `src/core/abusrc.js` (ABU): fabric photo "[ABU camouflage.jpg](https://commons.wikimedia.org/wiki/File:ABU_camouflage.jpg)" from Wikimedia Commons (by TravisAF, public domain)
- `src/core/wz93src.js` (wz. 93 Pantera): the uniforms in [U.S. Army photo 6904272](https://commons.wikimedia.org/wiki/File:Battle_Group_Poland_US_National_Guard_citizen_soldiers_teach_active_threat_response_(6904272).jpg) (photo by Adrian Patoka, U.S. Army, public domain)
- `src/core/auscamsrc.js` (Australian DPCU): [DPCU closeup, 2005.jpg](https://commons.wikimedia.org/wiki/File:DPCU_closeup,_2005.jpg) (photo by Larry Edmond, U.S. Army, public domain)
- `src/core/lizardsrc.js` (Lizard TAP47): [French Lizard Pattern Swatch from the 1950s.png](https://commons.wikimedia.org/wiki/File:French_Lizard_Pattern_Swatch_from_the_1950s.png) (CC0)

Other assets and references:

- 3D preview fabrics: [Fabric 036](https://ambientcg.com/a/Fabric036) from ambientCG (CC0, downscaled)
- 3D preview backgrounds: [Forest Slope](https://polyhaven.com/a/forest_slope) (Andreas Mischok) and [Goegap](https://polyhaven.com/a/goegap) (Greg Zaal) from Poly Haven (CC0, modified)
- 3D rendering: [three.js](https://threejs.org/) (MIT)
- Parts of `prototype/experimental/`: informed by the algorithms in [camogen](https://github.com/glederrey/camogen) (MIT)
- Typefaces: [Murecho](https://github.com/positype/Murecho-Project), [Shippori Antique B1](https://github.com/fontdasu/ShipporiAntique) (SIL OFL 1.1)
