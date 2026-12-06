# Round 33 heartbeat 1: the camp's sun and sky in the key room

No source, light or settings change; no picture made. Evidence: `agent/keyroom-look-proofs-r33` `b98dd6f058524767bc782d831f8d12a64af04c5f`, `proof/keyroom/round33/probe-sun-sky.txt`, `picture-measure.txt`. A code measurement is not a picture.

Where it comes from (MEASURED in code; camp, culler and engine lines the same on origin/main `0a012183`):
- `src/world/camp/index.ts`: `camp_sunset_sun` directional 2.6, `camp_open_sky` hemisphere 1.05; neither has a range.
- `src/scene/roomCulling.ts` line 229: the culler takes the camp's meshes out of the drawing and leaves its lights on.
- `src/core/engine.ts` line 474: no shadow maps. Nothing in `src/world/keyroom/` handles either light.
- `world/layout.json`: the key room opens to the bridge and the gallery only.

Light arriving on key room faces in the walking frame (node, real handlers, 0 draws):
- Dark look at the way in, tick 15583, wall torches unlit: sun 0.55 / sky 0.55 / bridge fires 0.79 / carried torch 0. Sun and sky 58 %; floor 92 %.
- Lit, tick 15661: far wall torch 34.4 / right wall torch 2.2 / sun 0.89 / sky 0.55. Sun and sky 3.7 %; floor 11 %.
- Reach test: a built thing stands between the sun and 110 of 111 sun-facing faces; 1 of 3936 upward lines is open.
- Escape: sun and sky stay at day strength; `escape_night_moon` 0.85 is added.

Next: LOOK and S07 comparison, existing round 24 pictures, the smallest deciding test.

Gates: no build, render or `npm test`; probe exit 0.
