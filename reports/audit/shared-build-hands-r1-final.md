# Shared-Build Verification & Hands Round 1 — Final Report

- **UTC time:** 2026-12-06 05:15 UTC (within 120-minute round ending 06:35 UTC)
- **Shared-build base:** `origin/main` at `36cddee3` (isolated in same-repo sparse worktree `/tmp/plinth-key-wt`, `552 MB`; no full clone, no cleanup)
- **Preserved untouched:** `/home/user/workspace/repo` (`agent/still-fresh` `bde4524f`), `origin/agent/still-fresh-proofs` (`e0b9f026`), `out/work/t98-pairs/`, `out/work/stills/`, `src/world/gallery/lighting.test.ts` (byte-for-byte original from `36cddee3`), `src/core/fitViews.test.ts`, `tools/still-fresh.test.mjs`, `src/hands/heroLoader.test.ts`.

## 1. Isolated Plinth Program-Cache Key Trial (`agent/still-fresh-plinth-key-trial`)

- **Branch & commits:** `origin/agent/still-fresh-plinth-key-trial` (source fix `f89ce0ab`, original `lighting.test.ts` restored & 5 regressions split into `lightingProgramCache.test.ts` at `17da4c3c`, whole-suite record `50671e8f`).
- **Precision audit (`toFixed(4)`):** Proved that formatting only the 4 corners `[u0, v0, u1, v1]` with `.toFixed(4)` still conflates distinct emitted GLSL because `(u1 - u0).toFixed(4)` and `(v1 - v0).toFixed(4)` can differ even when the 4 rounded corners match (e.g. `[0.10004, 0.2, 0.30004, 0.4]` vs `[0.09996, 0.2, 0.30004, 0.4]` -> emitted `du` = `0.2000` vs `0.2001`). Fixed `src/world/gallery/lighting.ts` to format all 6 emitted GLSL literals (`u0, v0, u1, v1, du, dv`) once and reuse them in both `customProgramCacheKey()` and `inpaintBlock`.
- **Unit & focused tests:**
  - `src/world/gallery/lighting.test.ts` (unchanged original): **PASS (`3/3`, 5 ms)**
  - `src/world/gallery/lightingProgramCache.test.ts` (5 cache-key + load-order regressions): **PASS (`5/5`, 8 ms)**
- **Build & distribution:** `dist/` built at `5eb6a0ee59e4` (`399,240,829` bytes); `dist-check` **PASS**.
- **Clean whole-suite result (`npm test` on `6bfb28b5`, kept separate from `disc` fix and not claimed as proof on `main`):**
  - **Test Files:** `80 passed | 1 failed (81)`
  - **Tests:** `567 passed | 1 failed (568)` (`247.19 s`)
  - `tools/still-fresh.test.mjs` (unchanged Task 80 pixel-for-pixel freshness across `gallery.look.clay`, `camp.test`, `gallery.king5.close`): **PASS (`1/1`, 246,082 ms)** (also **PASS** standalone: `1/1`, `206.52 s`; plus 5/5 Playwright route-delayed load-order permutations for `pillar`, `beam`, `wall_side`, `plinth_broken`, `king` bit-identical at `8891da2208f83f5dac272b6048b06dc857b3ec70f1420ef3bc8e8f0341af9e27`, 0 diffs).
  - Sole failure: `src/core/fitViews.test.ts:28` (unchanged). Verified numerically that `scorpionFitCamera()` (`src/capture/filmShots.ts:347-349`, called by `src/core/engine.ts:2174-2175` since `e4d96928`) matches `FILM_SHOTS['S09']` (`endPos=[0,-1.85,-88.5]`, `endLookAt=[0,-2.25,-96]`, `vfovDeg=52`) with `maxMatDiff = 0` across view and projection matrices and `delta = 0` at scorpion origin `[0,-2.25,-98.8]`; line 28 is a stale literal-string assertion.

## 2. Minimal Separate Disc `partId` Correction (`agent/still-fresh-disc-partid-trial`)

- **Branch & commit:** `origin/agent/still-fresh-disc-partid-trial` at `19298ce8` (branched cleanly from `36cddee3`, completely separate from the plinth cache-key trial).
- **Change:** Replaced dangling key `'sundisc'` with `'disc'` in `toolPartMap` at `src/hands/heroLoader.ts:251` (`disc: 'hands.in-the-hand-bronze-sun-disc'`).
- **Loader/metadata regression:** Added `src/hands/heroToolPartId.test.ts` (keeping `src/hands/heroLoader.test.ts` untouched). Confirmed red failure on `36cddee3` (`expected undefined to be 'hands.in-the-hand-bronze-sun-disc'`), then green after the 1-line fix: verifies `loadHeroTool()` assigns `hands.in-the-hand-bronze-sun-disc` for `disc` and preserves unchanged `partId` and `isPartStandIn` mappings for `torch`, `prybar`, and `brush`.
- **Verification on `19298ce8`:** `npx tsc --noEmit` **PASS**; `npx vitest run src/hands/heroLoader.test.ts src/hands/heroToolPartId.test.ts src/hands/nearLightKnee.test.ts src/world/camp/crate-tools.test.ts` **PASS (`4/4` files, `14/14` tests)**.

## 3. Hands Audit (`b5b22b23` vs `agent/hands-look` `e271c3e8`, `kit/04-LOOK.md`, `config/showcase.json`)

- **Source & binary parity:** All 14 binaries in `b5b22b23` match `e271c3e8` and `36cddee3` byte-for-byte.
- **Verified unmarked still (`hands.test` exact camera `[0.0, -1.85, -78.2]` -> `[0.0, -2.02, -88.2]`):**
  - Proof branch (never merged): `origin/agent/still-fresh-shared-proofs` at `d9ae7d47`
  - Path: `proofs/shared-build-hands/hands.test.f89ce0ab.film.2720x1530.png`
  - Original length: `2,506,430` bytes
  - Original file SHA-256: `73b18a1828aa68d5f98961368cc203ed1c1cd9dfcee90e44344052243b39a962`
  - Pixels SHA-256: `89508e7a5303186237517e102d626e3dced1148a8376e20ffe44ec4dedd510ad`
- **Root causes documented (no geometry/material/camera changes made in this round):**
  - **Torch (`T-A` / `DS T1`):** Flat matte grey-tan basket caused by `src/hands/nearLightKnee.ts:231` additive wrap-diffuse (`1.55 * baseAlb`) lifting iron + burlap into the `0.50` knee ceiling (`src/hands/heroLoader.ts:223`), followed by `uChromaKeep = 0.78` desaturation (`nearLightKnee.ts:261-262`).
  - **Pry bar (`T-B` / `DS P1`):** Visible air gap between curled right-hand fingers and cord wrap caused by `src/hands/loader.ts:297-308` grip pose/offsets on the narrow shaft (`bboxMeters.size.x = 0.035 m`); dark matte head caused by `prybar/manifest.json` `metallicMean: 0.106` plus `heroLoader.ts:198-199,221-227` (`specularIntensity: 0.32`, `envMapIntensity: 0.34`, knee `0.40`, `uChromaKeep: 0.44`).
  - **Sun disc (`T-C` / `DS D1`):** Existing `disc.glb` reused per `reports/hands/r30-integration.md`; `partId` key mismatch fixed on `agent/still-fresh-disc-partid-trial` (`19298ce8`).

## 4. Disk Headroom & Handoff

- **Free disk on `/`:** `1,943,302,144` bytes (`1.81 GiB` / `1.94 GB`, 93% used, below `work.freeDiskGb` = `10 GB`).
- **Integrated hands film:** Not rendered (unsafe headroom; no cleanup performed).
- **Handoff commands (once disk headroom is restored):**
  - Plinth cache-key fix: `git cherry-pick f89ce0ab 17da4c3c` (or review diff against `36cddee3` on `agent/still-fresh-plinth-key-trial`: `src/world/gallery/lighting.ts` + `src/world/gallery/lightingProgramCache.test.ts`).
  - Disc `partId` fix: `git cherry-pick 19298ce8` from `agent/still-fresh-disc-partid-trial` (`src/hands/heroLoader.ts` + `src/hands/heroToolPartId.test.ts`).
