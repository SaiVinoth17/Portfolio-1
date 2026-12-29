# Aevion Studio

Use Node 22.12 or later. Install with `npm ci`, run `npm run dev` for development, then `npm run build` for a TypeScript check and static production build. Run `npm run preview` to serve dist locally. Deploy dist at a domain root with HTTPS for clipboard access.

## Navigation

Scroll, swipe, use the chapter timeline or press arrow keys. Draw a circle around the bloom to enter. Each star awards 100 XP once per page load. Pause switches to the static portfolio, which is also used for reduced motion or missing WebGL2.

## Structure

- src/data.ts holds studio and project information. public/aevion contains the brand mark and illustrative case-study assets.
- src/main.tsx manages navigation, project drawers, the studio profile and contact. House of Petalss is available from the studio chapter and menu.
- src/Hero.tsx handles loading and the orbit gesture.
- src/World.tsx drives the camera and render targets. src/realms.ts and src/objects.ts construct the six environments.
- src/lettering.ts draws chapter titles on curved planes. src/surfaces.ts creates material textures and animated particles.
- src/passage.ts handles portal geometry. src/cinema.ts contains sky and lens shaders. src/path.ts maps scroll progress to camera and caption motion.
- src/depth.css styles the chapter captions and accessible headings alongside the existing CSS.
- public/media contains the fallback poster, video and earlier procedural studies. The main experience renders live in WebGL2.

