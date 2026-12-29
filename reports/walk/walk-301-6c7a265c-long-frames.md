# Order 301: two headset walks on join/candidate-175-batch @ 6c7a265c (long-frames fix, Order 300)

Verdict: MIXED, not a clear gain. The two frames the fix aimed at are gone in both walks, but both walks count MORE frames over 250 ms than the Order 296 walks, and the controllers walk has a new 1.84 s freeze on the escape.

Written 3:32 PM MT, Dec 29, 2026, job 494xa, by the GPU and headset measurer. Measure only: nothing in the game was changed.
This is a software headset session on a cloud GPU (T4), not a physical Quest. Real Quest 3: UNKNOWN.
Every figure below is MEASURED unless it says STATED or UNKNOWN.

## What was run

- Head: `6c7a265cc4fa86a4671bfb438c86a0eb1b85faf2`, named by the Joiner's mail of 3:14 PM MT; the branch head read at the same minute was the same. `dca3ffd6` (fix/long-frames-300) is an ancestor of it.
- Change over fb7a3ed1: `src/core/engine.ts`, `src/world/pillars/index.ts`, `src/world/pillars/pillars.test.ts`; 22 lines added, 2 removed.
- Build: exit 0, code hash `0c602f2fb6a5`, 1,225 of 1,225 files identical to the build tree. Page code `assets/index-QNFNPDCG.js`.
- One walk each, no rerun, limit 900 s each. Same drive as Order 296 (`make-places-296.mjs`), mode `main301`: the whole walk as before plus three stills taken by head turns only, no extra walking.
- Controllers: call `fc-01MB1XZ3R5GWK42P9WN5QRE1F8`, sent 3:15:48 PM, result 3:21:09 PM.
- Hands only: call `fc-01MB1Y05JQ3HB1PP7JKT35XRMS`, sent 3:16:23 PM, result 3:30:31 PM.
- The earlier figures are the Order 296 walks on `8e0b7a3f` (not on fb7a3ed1, which was never walked). They are separate calls on separate cloud machines, so the comparison is one call against one call.

## Figures

| | Controllers, 8e0b7a3f (Order 296) | Controllers, 6c7a265c | Hands, 8e0b7a3f (Order 296) | Hands, 6c7a265c |
|---|---|---|---|---|
| Steps passed | 25 of 25 | 25 of 25 | 25 of 25 | 25 of 25 |
| Walk time | 190.0 s | 202.0 s | 606.3 s | 820.5 s |
| Enter VR allowed after | 24.4 s | 25.5 s | 23.4 s | 28.2 s |
| Set-backs / page errors | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 |
| Frames in session | 7,251 | 7,367 | 23,019 | 25,708 |
| Median / 95th frame | 16.8 / 58.7 ms | 16.9 / 61.1 ms | 16.5 / 78.2 ms | 18.9 / 103.6 ms |
| Frames over 250 ms | 4 | 11 | 7 | 10 |
| - on the way in | 3 | 6 | 2 | 9 |
| - on the escape | 1 | 5 | 5 | 1 |
| Frames over 300 ms | 2 | 5 | 6 | 1 |
| Frames over 500 ms | 1 | 4 | 5 | 1 |
| Frames over 1 s | 0 | 1 | 0 | 0 |
| Worst frame | 843.5 ms, Hall of Pillars, way in | 1,839.9 ms, Entry Ramp, escape | 779.2 ms, Gallery, way in | 544.1 ms, Dig Camp, last frame of the escape |
| Worst in Hall of Pillars, way in | 843.5 ms | 276.5 ms | 246.5 ms | 149.8 ms |
| Worst in Gallery, way in | 288.0 ms | 247.0 ms | 779.2 ms | 236.1 ms |
| Worst in Gallery, escape | 84.8 ms | 97.1 ms | 752.1 ms | 178.9 ms |

### Where the frames over 250 ms fall on 6c7a265c

Controllers, 11 frames:
- Way in, 6 frames, all between 254.7 and 298.7 ms: Dig Camp 1 (298.7), Tomb Front 2 (272.6, 269.2), Entry Ramp 1 (259.6), Hall of Pillars 2 (254.7, 276.5). Gallery of Kings 0.
- Escape, 5 frames: Blade Bridge 1 (784.6), Entry Ramp 1 (1,839.9; at the foot of the ramp, z -14.43, 3.1 s after the ramp came into use on the escape; no shader was linked in that frame), Tomb Front 2 (585.0, 588.7), Dig Camp 1 (311.9, of which 5.1 ms is the page's own work: the frame at the end of the session).

Hands only, 10 frames:
- Way in, 9 frames, all between 261.3 and 296.9 ms: Dig Camp 4, Tomb Front 3, Entry Ramp 2. Hall of Pillars 0, Gallery of Kings 0.
- Escape, 1 frame: Dig Camp 544.1 ms, of which 8.9 ms is the page's own work: the frame at the end of the session.

### Reading

- Better: the Hall of Pillars frame on the way in (843.5 ms -> 276.5 ms, controllers) and the Gallery frames (779.2 and 752.1 ms -> none over 250 ms, hands; 288.0 -> 247.0 ms, controllers).
- Worse: more frames between 250 and 300 ms in the first three areas, before the Hall of Pillars, in both walks (controllers 0 -> 4, hands 1 -> 9). In the Order 296 walks the worst frames of those areas sat at or just under the line (205 to 256 ms); now they sit just over it (255 to 299 ms).
- Worse: the controllers escape, 1 -> 5 frames, four of them over 500 ms, one a freeze of 1.84 s. The hands escape shows none of this (5 -> 1). Cause UNKNOWN; one call cannot say whether it repeats. Not replayed (the order allows no rerun for a finished walk).
- The hands call ran on a slower cloud machine (host memory 109 GB against 352 GB for the other three calls; median frame of the whole walk 18.9 ms against 16.5 ms, and the Dig Camp and Tomb Front are already slower). STATED: that explains most of the longer hands walk time (820.5 s against 606.3 s), and may add to the 250 to 300 ms frames of that walk.
- The stills did not cause long frames: the Hall of Pillars still was taken at about 62.7 s of the controllers page clock and the Gallery stills at about 150.7 s; the nearest frames over 250 ms are at 78.3 s and 182.1 s.

## Picture

- Unchanged in the views that both heads share. The same-named stills of the Order 296 walks, set against the new ones: controllers, mean pixel change 0.00 % (Hall of Pillars near), 0.04 %, 0.29 %, 0.56 %; hands, 0.00 % (two Hall of Pillars views), 0.89 %, 1.46 %, 2.14 % (the last two hold the moving scorpion).
- Hall of Pillars just after the oil lights (controllers, tick 4487, standing at 0.21, -36.80, looking down the hall): oil flames stand along both troughs, the pillars and the far door are gold-lit. pillarsOilLit true, fire 1.
- Gallery of Kings with 16 of 16 wall torches lit, scorpion defeated (controllers, standing at 2.40, -101.55): seen by eye in both walks, no king reads dark. Five kings of the far wall are in view: four read gold, one (the fourth pillar gap) reads duller, olive-gold with a dark headpiece, still lit. The near king of the walker's own wall reads blue with gold lines, lit, in the long view. Whether that olive and that blue are the meant designs: UNKNOWN to me.

## Other

- Loads: controllers 798 files, 110,310,022 bytes; hands 797 files, 110,137,163 bytes. Console: 0 errors, 2 warnings each (the known glGenerateMipmap line once; "Can't change size while VR device is presenting" once at the end). Failed requests: UNKNOWN (the tool counts finished loads).
- Machine: Tesla T4, driver 620.70.10, 15,360 MiB, both calls.

## Files

- Results on the measurer's sandbox (not pushed): `out/work/494xa/gpu/gpu-fx-ctrl-296-main301-can6c7.json`, `gpu-fx-hand-296-main301-can6c7.json`.
- Stills mailed (both eyes, 1280x720): `301-6c7a265c-controllers-hall-of-pillars-oil-lit-both-eyes.png` (sha256 8f7852125a9352ae...), `301-6c7a265c-controllers-gallery-kings-torches-lit-both-eyes.png` (sha256 e716b1c28efed971...).
- Tools: `tools/measure-494xa/make-places-296.mjs` (mode main301), helpers `tools/measure-494xa/helpers-296/f301.py`, `g301.py`, `h301.py`, `cmp301.py`.

No paid sound, nothing published, nothing pushed to main. No real Quest was used.
