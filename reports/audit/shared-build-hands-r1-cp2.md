# Shared-Build Verification & Hands Round 1 — Checkpoint 2

- **UTC time:** 2026-12-06 05:08 UTC (elapsed ~33 min of 120-min round)
- **Trial branch:** `agent/still-fresh-plinth-key-trial` (based on `origin/main` `36cddee3`), sparse worktree `/tmp/plinth-key-wt`
- **Previous trial commit:** `17da4c3c` (restored `src/world/gallery/lighting.test.ts` byte-for-byte from `36cddee3` and moved all 5 plinth program-cache + load-order regressions into `src/world/gallery/lightingProgramCache.test.ts`)
- **Proof branch (never merged):** `agent/still-fresh-shared-proofs` at `d9ae7d47` (unchanged)
- **Untouched:** `agent/still-fresh` (`bde4524f`), `agent/still-fresh-proofs` (`e0b9f026`), `out/work/t98-pairs/`, `out/work/stills/`, `src/world/gallery/lighting.test.ts`, `src/core/fitViews.test.ts`, `tools/still-fresh.test.mjs`.

## 1. Checkpoint 1 Review Corrections (Completed at `17da4c3c`)

- `src/world/gallery/lighting.test.ts` restored byte-for-byte from `36cddee3` (`3/3` pass).
- All 5 plinth cache-key + load-order regressions live in `src/world/gallery/lightingProgramCache.test.ts` (`5/5` pass), including the `toFixed(4)` span-conflation proof (`[0.10004, 0.2, 0.30004, 0.4]` vs `[0.09996, 0.2, 0.30004, 0.4]`).

## 2. Numeric Projection Audit of `src/core/fitViews.test.ts` (Unchanged)

Diagnosed `src/core/fitViews.test.ts:28` without editing the test:

- `FILM_SHOTS['S09']` (`src/capture/filmShots.ts:224-237`):
  - `endPos = [0, -1.85, -88.5]`, `endLookAt = [0, -2.25, -96]`, `vfovDeg = 52`.
- `scorpionFitCamera()` (`src/capture/filmShots.ts:347-349`, called by `src/core/engine.ts:2174-2175` since `e4d96928`):
  - `pos = [0, -1.85, -88.5]`, `lookAt = [0, -2.25, -96]`, `vfovDeg = 52`.
- Exact `THREE.PerspectiveCamera(52, 16/9, 0.05, 400)` comparison:
  - `maxMatDiff` across both `matrixWorldInverse` and `projectionMatrix` = `0`.
  - Scorpion fight origin `[0, -2.25, -98.8]` projects to identical NDC `[0, 0.029664646719659075, 0.9905463779248725]` (`delta = 0`).
- **Conclusion:** `fitViews.test.ts:28` fails solely on a stale source-substring assertion (`expect(engineSrc).toContain('s09.endPos, s09.endLookAt, s09.vfovDeg')`) after `e4d96928` refactored `engine.ts` to call `scorpionFitCamera()`. Projection is numerically identical.

## 3. Isolation of the Remaining 1-Pixel Difference in `tools/still-fresh.test.mjs`

1. **Asset load-order perturbation test (read-only against `/tmp/plinth-key-wt/dist`):**
   - Forced 5 distinct GLB/texture load orders via 250 ms Playwright route delays (`pillar`, `beam`, `wall_side`, `plinth_broken`, `king`) on `gallery.look` at `128x72`:
   - All 5 runs produced bit-identical SHA-256 `8891da2208f83f5dac272b6048b06dc857b3ec70f1420ef3bc8e8f0341af9e27` (**0 diff pixels** across all 5 permutations). Asset load order is ruled out as the cause.
2. **Unchanged `tools/still-fresh.test.mjs` standalone run on `17da4c3c`:**
   - `npx vitest run tools/still-fresh.test.mjs`: **PASS (`1 passed (1)`, 206.52 s)** — **0 diff pixels** across all three transitions (`gallery.look.clay -> gallery.look`, `camp.test -> gallery.look`, `gallery.king5.close -> gallery.look`).
3. **Next:** Run the complete unchanged `npm test` on `17da4c3c` (with restored `lighting.test.ts`) to check whether the 1-pixel flip recurs under concurrent worker contention or was transient, and if it recurs, capture the exact transition and pixel coordinates.

## 4. Hands Audit (`b5b22b23` vs `agent/hands-look` `e271c3e8`, `kit/04-LOOK.md`, `config/showcase.json`)

- **Binary & source parity:** All 14 landed binaries (`hand_left.glb`, `hand_right.glb`, `hands_{albedo,normal,orm}.png`, `torch.glb`, `torch_{albedo,normal,orm}.png`, `prybar.glb`, `prybar_{albedo,normal,orm}.png`) match `agent/hands-look` (`e271c3e8`) and `36cddee3` byte-for-byte.
- **Exact camera (`hands.test`, `src/core/engine.ts:1607-1629`):**
  - Position `[0.0, -1.85, -78.2]`, lookAt `[0.0, -2.02, -88.2]`, `defaultVfov`, `PHASE3_STILL_TICK`, all 16 gallery wall torches unlit, carried torch active. Verified unmarked `2720x1530` film still pushed at `agent/still-fresh-shared-proofs` (`d9ae7d47`).
- **Torch (`T-A` / `DS T1`) — flat/dull basket root cause:**
  - `src/hands/heroLoader.ts:221-227` calls `applyNearLightKnee(material, 0.50, TOOLS_BESIDE_FLAME_SHARE /* 0.26 */, 'torch', 0.78)`.
  - `src/hands/nearLightKnee.ts:231` adds a wide wrap-diffuse term across the whole head (`y > 0.156 m`): `baseAlb * headMask * topWrap * camShade * headFalloff * 1.55 * vec3(1.0, 0.68, 0.34)`, lifting dark iron straps and burlap together into the `0.50` knee ceiling, then `nearLightKnee.ts:261-262` desaturates the head (`uChromaKeep = 0.78`, preserving only the brass collar at `1.0`). Result: dull matte grey-tan basket instead of `T-A`'s blackened hammered iron and dark resin-soaked linen.
- **Pry bar (`T-B` / `DS P1`) — grip gap & dark matte head root causes:**
  - **Grip gap:** `src/hands/loader.ts:297-308` applies `MPFB_GRIP_SPECS.prybar` (`f01: [0.58, 0.64, 0.60, 0.54]`, `f02: [0.98, 1.04, 0.98, 0.90]`, `f03: [0.84, 0.92, 0.86, 0.78]`) plus `group.position` offset `[+0.0031, -0.0040, +0.0066]` around the narrow shaft (`bboxMeters.size.x = 0.035 m`), leaving a visible air gap between the curled right-hand fingers and the cord wrap in `hands.test` (`kit/04-LOOK.md` §2 item 12).
  - **Dark/non-metallic head:** `public/assets/tools/prybar/manifest.json` has `metallicMean: 0.106` (`roughnessMean: 0.458`), and `src/hands/heroLoader.ts:198-199,221-227` further caps reflections (`specularIntensity: 0.32`, `envMapIntensity: 0.34`, knee ceiling `0.40`, `uChromaKeep: 0.44`).
- **Sun disc (`T-C` / `DS D1`):**
  - Reused existing `public/assets/tools/disc/disc.glb` (`4,640` tris, `metallicMean: 0.672`, `roughnessMean: 0.305`) per `reports/hands/r30-integration.md`; not shown in `hands.test` per `config/showcase.json:323`.
  - **Code bug found in `src/hands/heroLoader.ts:251`:** `toolPartMap` keys `'sundisc'` instead of `'disc'`, while `spec.id` is `'disc'`, so `toolPartMap[spec.id]` returns `undefined` (`partId` omitted from `mesh.userData` and `isPartStandIn(null)` called).

## 5. Disk Headroom & Film Block

- Free disk on `/`: `1,943,588,864` bytes (`1.81 GiB` / `1.94 GB`, 93% used), below `work.freeDiskGb` (`10 GB`).
- Integrated hands film render (`2720x1530` frame sequence + `ffmpeg` encode, ~350–700 MB peak) remains **blocked** on disk safety without forbidden cleanup; source changes, regressions, audit, and handoff commands are preserved.
