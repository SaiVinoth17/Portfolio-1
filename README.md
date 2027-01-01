# Aevion Studio

Use Node 22.12 or later. Install with `npm ci`, run `npm run dev` for development, then `npm run build` for a TypeScript check and static production build. Run `npm run preview` to serve dist locally. Deploy dist at a domain root with HTTPS for clipboard access.

## Navigation

Scroll, swipe, use the chapter timeline or press arrow keys. Draw a circle on the frost to enter. Each star awards 100 XP once per page load. Pause switches to the static portfolio, which is also used for reduced motion or missing WebGL2.

## Structure

- src/data.ts holds studio and project information. public/aevion contains the brand mark and illustrative case-study assets.
- src/main.tsx manages navigation, project drawers, the studio profile and contact. House of Petalss is available from the studio chapter and menu.
- src/Hero.tsx handles loading and the orbit gesture.
- src/World.tsx and src/reference.ts render six scenes, the two imported camera tracks, animation mixers, and interactive map.
- src/path.ts maps scroll distances to chapters. src/FlightButton.tsx manages tap and hold controls.
- src/composite.frag, frost.frag, hand.frag, garden.frag and tunnel.ts control the scene effects.
- src/sound.ts decodes the 14 local files from public/reference/assets/audio after a pointer or keyboard gesture. The speaker toggles playback.
- public/reference contains the models, texture atlases and decoders. public/media supplies the fallback poster and video.

Tap a project to inspect it or hold to move on. Drag the city joystick to pan and click its center to reset the view.

## Adaptive graphics

Use the sliders icon at the upper left. Changing quality keeps the current chapter and stores the choice on this browser. A URL override such as `?quality=ultra` takes priority on page load. The legacy `balanced` URL selects HD.

| Mode | Output pixel budget | DPR ceiling |
| --- | ---: | ---: |
| Auto | Selects a tier from GPU, memory and touch capabilities | Selected tier |
| HD | 1920 × 1080 | 2 |
| High | 2560 × 1440 | 2.5 |
| Ultra 4K | 3840 × 2160 | 3 |

The budget preserves aspect ratio and respects native density and hardware limits. Adaptive scaling changes internal 3D resolution between 62% and 100% per axis while keeping the composited output and titles at the selected resolution. Two slow 30-frame windows lower resolution and six fast windows raise it. Timings use nonblocking WebGL GPU queries where available and animation frame intervals otherwise. Inspect `window.__AEVION_QUALITY__` for output and scene dimensions, sampling and timing mode.

The film uses the existing 1920 × 1080 H.264 source. A first-frame WebP covers decoder startup. To regenerate it, run from the repository root with FFmpeg and libwebp installed.

```sh
ffmpeg -i public/reference/assets/videos/stage2_background_video-desktop.mp4 -frames:v 1 -quality 90 public/reference/assets/textures/stage2-poster.webp
```

Run `node --experimental-strip-types --test tests/quality.mjs` with Node 22.12+. For the rendering checks, start Vite with `npm run dev -- --host 127.0.0.1 --port 4300 --strictPort`. With Python Playwright, Pillow and Chromium installed, run `python tests/render.py /path/to/captures` in another terminal. Set `SOFTWARE_GL=1` for SwiftShader. The captures use the renderer's own timeline and exclude HTML controls.
