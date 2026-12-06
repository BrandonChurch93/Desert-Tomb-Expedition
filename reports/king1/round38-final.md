Round 38 final, King 1, clock read 13:13 MT

Read-only; no picture opened, nothing rendered, baked or changed. Gates not run: only `reports/king1/` changed.

MEASURED, the real loader (`src/world/gallery/bay1/loader.ts`, blob 02156b1d) run in node on main's files (a1b436a3), requests recorded:
- Primary answers: bay1's five sheets taken; architecture never asked; digest equal (cf3fb0c0).
- Primary failing four ways: architecture paper asked, refused, its pictures never asked. Taken: one sheet, `bay1/fires_left2_king1.png`, the first of five; no digest in its notes.
- Architecture pictures taken only with a made-up paper naming e3f9fe8; digest differs (875b58af).
- The loader reads no digest; either paper shape is taken unchecked at the primary address.

The hands (round 37 lists; round 36's record, not resampled):
- One-sheet fallback keeps 84% of the far hand's five-torch light, 53% of the near's. It dims; round 36's dark is in the five intended sheets.
- Architecture sheets, by geometry: 89% of far-hand and 86% of near-hand vertices lie over 2 texels (62%, 56% over 6) from any UV triangle of their bake model; STATED by its `model.json`, nothing is baked there.

Sign in a running build: `architecture/king1/sheets.json` is requested only after the primary fails.

UNKNOWN: what a hosted build serves.

Branch `agent/king1-round34`: `reports/king1/round38-notes.md`; `reports/king1/round38-loader/` (`loader_decisions.r38.ts`, `loader_decisions.json`). Run: `npx vitest run --config reports/king1/round38-loader/vitest.r38.config.ts`

`left_1` unchanged: exposure 0.94, contrast 1.75, roughnessFloor 0.32, mirrorFill 0.68, kneeStart 0.33, kneeCeiling 2.6, cavityFloor 0.6, grainRoughness 0.02, grainColour 0.02, paintContrast 0.

Details: `reports/king1/round38-details.md`, sha256 bd65f983284777643ebe46be58cf38d4476ab876270ee767a14cf7cded13875c.
