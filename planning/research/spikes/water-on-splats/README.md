# Water on splats test (flooded sample kitchen)

Written Tuesday Dec 1 2026, 21:54 MST (Mountain Time). Author: water-on-splats tester agent, for the Desert/Swamp VR manager.

Question: can code-drawn water sit convincingly on and in a Gaussian splat room (Spark 2.4.0, three.js 0.187)? Short answer and scores are in RESULTS.md.

## Test material only

- The room is the World Labs sample "rustic kitchen with natural light" (500k and 2m .spz), listed at https://docs.worldlabs.ai/marble/export/specs .
- Its reuse licence is UNCHECKED. It is test material only. Do not ship it, publish it, or put these stills in the film or the games.

## How to run

All commands run from this folder. Node 20. No accounts, no keys, no network needed after install.

- Final stills, 1920x1080, 500,000 splats, into `out/`: `node water.mjs`
- Contact sheet of everything in `out/`: `node sheet.mjs`
- One frame on the 2,000,000-splat file, into `out2m/`: `FILE=kitchen_2m ONLY=0,1 OUT=out2m node water.mjs`
- Fast drafts, 960x540, into `dev/`: `FILE=kitchen_500k W=960 H=540 OUT=dev node water.mjs` then `OUT=dev node sheet.mjs`
- Only some shots: `ONLY=3,3b,4 node water.mjs` (exact labels; `ONLY=6*` matches 6, 6b, 6c)
- Debug layers: `SHOW=1` below-water layer only, `SHOW=2` above-water layer only, `SHOW=3` mirror texture only
- Time a shot several times: `REPEAT=3 ONLY=1 node water.mjs`

Each run opens ONE headless Chromium (SwiftShader software renderer), draws the listed shots, saves JPEG quality 92 and writes per-pass times to `<OUT>/results.json`. Do not run two at once on this machine.

## Files

- `page.html`: the test page. Loads the splat room, splits it at the water plane, draws the passes and the water composite. Exposes `init`, `drawFrame`, `addBoat`, `makeCube`, `depthProbe`, `canvasPng` on `window`.
- `water.mjs`: runner and shot list (cameras, water settings per shot).
- `sheet.mjs`: contact sheet builder.
- `lib.mjs`: static server and browser launch, copied from `../torch-on-splats/lib.mjs`.
- `node_modules`: symlink to `../splat-software-render/node_modules` (three 0.187.0, @sparkjsdev/spark 2.4.0, playwright, sharp).
- `splats`: symlink to `../torch-on-splats/splats` (kitchen_500k.spz, kitchen_2m.spz).
- `out/`: final stills 1920x1080, contact sheet, `results.json`. Pictures of this test that show a vendor's sample splat are not in the public repo: NOT-IN-REPO.md names each one and says what it showed.
- `out2m/`: two frames on the 2,000,000-splat file and their `results.json`.
- `dev/`: 960x540 drafts and scratch crops. Not deliverables.
- `run.log`, `run2m.log`: console output of the final runs.
- `RESULTS.md`: method, measured times, verdicts, scores, unknowns.

## If the symlinks are missing

- `ln -s ../splat-software-render/node_modules node_modules`
- `ln -s ../torch-on-splats/splats splats`

## Scale and levels

- Scene is flipped 180 degrees about X. One scene unit is taken as 1.35 m. This is my own estimate from the worktop height (0.66 units, assumed 0.9 m), not a surveyed figure.
- Floor y = -0.98. Shallow water 0.35 m above floor (y = -0.72). Waist-deep water 1.0 m above floor (y = -0.24).
