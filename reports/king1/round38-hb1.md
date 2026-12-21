Round 38 checkpoint 1, King 1, clock read 13:09 MT

MEASURED: the real loader ran (`src/world/gallery/bay1/loader.ts`, blob 02156b1d, same on main and my branch, unchanged), in node, on main's files at a1b436a3. Only its network calls were replaced by recorders; no picture decoded, nothing rendered. Gates not run: only `reports/king1/` changed.

Branch `agent/king1-round34`:
- `reports/king1/round38-loader/loader_decisions.r38.ts` (the test), `vitest.r38.config.ts`, `loader_decisions.json` (asked versus taken), `vitest_run.log`.
- Run: `npx vitest run --config reports/king1/round38-loader/vitest.r38.config.ts`

Observed loader decisions, MEASURED:
- Primary answers correctly: bay1's five sheets taken; architecture never asked; the paper's model digest equals the model loaded (cf3fb0c0).
- Primary `sheets.json` failing (404, no answer, a web page, or one picture missing): the architecture paper is asked and refused, its pictures never asked. Taken: one sheet, `bay1/fires_left2_king1.png`, the same bytes and range as the first of the five. Its notes hold no model digest.
- The architecture pictures are taken only with a made-up paper naming e3f9fe8; digest then differs (875b58af against cf3fb0c0).
- The loader never reads a digest: an architecture-shaped paper at the primary address is taken unchecked.
- In every case the round 37 lists address the same second UV in the loaded geometry.

So far: on main's files a fallback cannot bring the architecture sheets; it drops four torches' light. The cost to the hands: next.

UNKNOWN: what a hosted build serves.

`left_1` unchanged: exposure 0.94, contrast 1.75, roughnessFloor 0.32, mirrorFill 0.68, kneeStart 0.33, kneeCeiling 2.6, cavityFloor 0.6, grainRoughness 0.02, grainColour 0.02, paintContrast 0.
