# Aevion Studio performance audit

The baseline is the silent production commit d63c59b. The working branch is local/asset-budget. New code uses the existing project assets identified by the owner as authorized. No reference site code or media was imported for this pass.

## What the creators documented and how it applies here

- [Codrops engineering article](https://tympanus.net/codrops/2026/07/17/zero-the-engineering-behind-a-defiant-interactive-narrative/) describes nine lifecycle segments across six stages, continuous input progress, a gesture origin for frost, frame-driven gates, selective passes, premultiplied animated lighting, early shader exits and high precision where needed. Aevion already had a shared progress curve, hand atlas interpolation and custom effects. Its one global loading promise delayed the first frame. The new loader groups assets by first use and limits synchronized text and camera progress to ready scenes. Native scroll, Lenis, accessible HTML text, keyboard navigation and reduced motion remain part of Aevion.
- [BUNQ engineering retrospective](https://bunqlabs.com/insights/codrops-case-study-zero-engineering) describes comparing texture encodings before shipping, self-hosting workers and separating the map. Aevion already had local Draco and Basis files, two workers per pool and eight ETC1S atlases. The 8192 × 4096 city texture alone was 3,154,849 bytes. It now starts at chapter position 3.05 and must be ready by 4.38 for the aerial reveal. The garden starts on the frame after the opening. Reverse travel reuses loaded assets. A failed scene switches to the existing accessible portfolio.
- [BUNQ mobile engineering guide](https://bunqlabs.com/insights/fast-webgl-websites-on-budget-phones) emphasizes early testing on a low-end phone, distinguishing transfer from decoded memory, reducing pixel work before removing content and checking sustained performance. The previous static pixel cap is now multiplied by 1, 0.82 or 0.66. Two slow 60-frame windows above 22 ms lower quality. Six windows below 17.3 ms restore it. The lowest tier bypasses blur. The content and input model stay available. The authors’ Android throughput is specific to their device.
- [BUNQ project page](https://bunqlabs.com/projects/why-zero) describes a six-stage education journey and credits WebGL, Three.js and shader work. It lists five months, while Codrops describes four months of development. These may cover different scopes. Neither duration is an Aevion claim.
- [Atul Khola’s product account](https://www.atulkhola.com/zero/) explains why user effort, recognizable places and a clear next action mattered to the story. For Aevion, interactions lead to real portfolio projects, map cards and contact options. A visitor can still bypass motion. The account covers product design and growth as well as the launch experience.

## Pipeline and limits

11 of 13 original GLBs declared Draco. The tunnel now uses Draco with 16-bit positions. Its round trip preserved 296 vertices, 888 indices and the position and normal streams. The camera-only file needs no geometry compression. The pipeline leaves already compressed rigs intact. Four 1024² occlusion maps now occupy one 1024² atlas with four-pixel gutters. The shader samples a separately baked light probe indexed by surface direction. The original skinned hand lighting still interpolates authored atlas frames. The origami uses diffuse lighting, so specular response can differ from the former standard material.

WebP and PNG use asynchronous bitmap decoding with a texture loader fallback where the API is absent. Uploads run one texture per animation frame at an idle opportunity with a 48 ms timeout. Each KTX2 is uploaded whole. The article’s 256-pixel subuploads would require a different compressed texture layout or lower-level upload path. Large uploads can still stall. Scene and glass programs use compileAsync ahead of use. Shader compilation may be synchronous on drivers without parallel compile support. Glass buffers shrink outside their chapter. The frost output has no depth attachment. Inactive sample images were moved into tools/sources and excluded from the build.

## Reproduce locally

Run from the release checkout with Node 22, Chrome and npm. Tool dependencies are isolated. The bundled Basis binary is invoked directly, avoiding its optional CPU detection build. Set BASISU to a compatible binary on other platforms.

~~~sh
npm ci
npm ci --prefix tools --ignore-scripts
node tools/encode.mjs
npm run dev -- --host 127.0.0.1 --port 4260
~~~

Open [the local comparison](http://127.0.0.1:4260/tools/compare.html). Select a candidate, inspect each fold and toggle the amplified error image. The tool compares red-channel error over four 1024² source images after actual GPU transcoding and bilinear sampling. PSNR is an aid to review, especially sensitive to changes near UV seams. VRAM estimates assume opaque 4 bpp compressed blocks versus mipmapped RGBA8. Other hardware may transcode differently.

| Tile and ETC1S quality | Atlas bytes | Estimated MiB | PSNR in dB |
|---|---:|---:|---:|
| Original four WebPs | 116,242 | 21.33 | — |
| 512 Q100 | 68,739 | 0.50 | 25.05 |
| 512 Q200 | 91,352 | 0.50 | 25.26 |
| 1024 Q100 | 211,981 | 2.00 | 29.80 |
| 1024 Q200 | 252,982 | 2.00 | 30.20 |

512 Q100 was selected because the models are small during the fly-through. The larger tiles retain finer edge detail. The apply step accepts only the reviewed 512 layout used by the shader. The original assets remain in tools/sources. The comparison files and dependencies are outside the production build.

~~~sh
node tools/apply.mjs ao-512-100.ktx2
node tools/bake.mjs
npm run build
node tools/measure.mjs ../baseline-silent before
node tools/measure.mjs dist after
~~~

The saved baseline folder is a local copy of the original dist. In a fresh checkout, build d63c59b separately and pass its output directory instead. Run one benchmark at a time. GPU process counters require Windows. A null reading means the operating system did not expose a measurement.


## Local measurements

Chrome on Windows, AMD Radeon Graphics through ANGLE D3D11 at 1280 × 800. The values below use medians across three fresh browser contexts per build except for the Windows GPU counter, sampled in the first run only. The runs share a browser process within each build, so caches and device load influence timing. See [baseline data](tools/before.json) and [optimized data](tools/after.json).

| Metric | Baseline | Local branch |
|---|---:|---:|
| All dist bytes | 22,273,836 | 15,713,091 |
| All JS bytes including decoder files | 2,240,350 | 2,243,981 |
| JS gzip bytes | 578,968 | 580,415 |
| CSS bytes | 51,306 | 51,306 |
| GLB bytes | 1,687,364 | 1,679,376 |
| PNG, WebP and KTX2 bytes | 13,068,290 | 6,511,902 |
| First scene transfer, bytes | 9,349,838 | 1,253,847 |
| Opening + 1.5 s transfer, bytes | 9,349,838 | 4,358,667 |
| Final scene transfer, bytes | 9,349,838 | 9,295,303 |
| First scene ready, ms | 1,427 | 582 |
| Mean frame interval, ms | 7.24 | 8.43 |
| Median frame interval, ms | 6.90 | 6.90 |
| 95th percentile frame interval, ms | 7.20 | 7.40 |
| Chrome GPU committed, opening MiB | 289.62 | 172.80 |
| Chrome GPU committed, end MiB | 415.26 | 352.57 |
| Tracked WebGL first frame, MiB | 72.97 | 58.66 |
| Tracked WebGL opening + 1.5 s, MiB | 72.97 | 89.06 |
| Tracked WebGL end, MiB | 194.02 | 154.22 |

The opening starts at navigation and ends at the first WebGL draw that fires worldready. The second sample includes another 1.5 seconds of automatic loading without scrolling. Transfer sums browser Resource Timing transferSize entries and navigation bytes on localhost. The figures exclude outstanding requests, can omit media ranges and vary with HTTP compression and caching. The sub-10 MB target applies to the initial visit. The full build includes fallback resources and files visitors may never request.

Frame intervals come from requestAnimationFrame while jumping to each of five chapter anchors with 1.6 seconds at each. These measure presentation opportunities, not isolated GPU execution time. Windows TotalCommitted covers the entire Chrome GPU process, including driver allocations. The first counter reading follows the 1.5-second sample. Tracked WebGL memory instead estimates logical allocations from observed calls using webgl-memory. Neither measurement isolates physical VRAM residency or a peak. Phone and tablet layouts were emulated on the desktop GPU. No physical low-end Android measurement is available.

The main saving is deferral. Moving six unused sample images out of public explains most of the smaller dist directory. Those images were already unused on the immersive route. The controller adds JavaScript. The full route still requests the full-resolution city. The probe is a 409-byte losslessly compressed PNG. The geometry viewer rotates both decoded tunnel meshes together. Draco saves 7,988 transfer bytes but the browser's mesh buffers grew from 8,880 to 10,656 bytes due to the wider decoded index representation.

## Interpretation

The median first draw arrived about 59% sooner. The first run of each fresh Chrome process went the other way, 2,477 ms before versus 2,953 ms after. Browser process warm-up and the small sample mean the median gain cannot be assumed for a first visit. The opening, including 1.5 seconds of background work, used 4.36 MB in this test. The baseline already fell below the 10 MB target. By the final chapter transfer differed by only 54,535 bytes.

GPU memory moved in both directions. The tracked WebGL allocation at the settled opening increased because next-scene textures were already on the GPU. It ended about 40 MiB lower after the gallery and map. The Windows process measurement also declined. Frame intervals had the same median, a 0.2 ms higher 95th percentile and a 1.19 ms higher mean. This sample shows a startup and memory improvement with a frame pacing tradeoff. It does not isolate the cause of the longer frames.

A synthetic slow-to-fast frame sequence exercised both downgrade and recovery paths, producing resolution scales of 1 → 0.82 → 0.66 → 0.82 → 1. Physical phone performance is still unverified.
The final Chrome check captured 49 rendered states at 1280 × 800, 390 × 844 and 768 × 1024. It exercised the map, project drawer, hold navigation, motion toggle, four fallback projects, comparison options and amplified error view. The run recorded zero console or page errors. A separate geometry check exercised the paired rotation control. TypeScript, Vite and source lint passed.
