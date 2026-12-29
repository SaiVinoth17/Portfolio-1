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
