# Checkpoint 1 — Shared-Build Verification & Hands (`36cddee3` trial)

Branch: `agent/still-fresh-plinth-key-trial` (lightweight sparse same-repo worktree from `origin/main` at `36cddee3`; `agent/still-fresh`, `agent/still-fresh-proofs` at `e0b9f026`, all originals, tests, and prior reports left untouched).
Proof-only branch (never merged): `agent/still-fresh-shared-proofs` at `d9ae7d47`.

## 1. Plinth Program-Cache Key Isolation & `toFixed(4)` Precision Audit (`f89ce0ab`)
- **Precision audit finding:** Encoding only the four rounded corners `inpaintRect.map((n) => n.toFixed(4))` (as in `b2eac8e7`) can still conflate distinct emitted GLSL because `inpaintBlock` (`src/world/gallery/lighting.ts:289-290`) also emits `(u1 - u0).toFixed(4)` and `(v1 - v0).toFixed(4)`.
  - Concrete counterexample: `[0.10004, 0.2, 0.30004, 0.4]` vs `[0.09996, 0.2, 0.30004, 0.4]` both round corners to `0.1000_0.2000_0.3000_0.4000`, yet emit `(u1 - u0).toFixed(4)` as `0.2000` vs `0.2001` (same for vertical span).
- **Exact fix (`f89ce0ab`, `src/world/gallery/lighting.ts` only):** Formats all six emitted literals (`u0, v0, u1, v1, du, dv`) once with `.toFixed(4)` and feeds the exact same six strings into both `customProgramCacheKey` and `inpaintBlock` (`inp_${u0}_${v0}_${u1}_${v1}_${du}_${dv}` for `instanced && !decodeRgbmPow4`, `inp_var` for `instanced && decodeRgbmPow4`, `std` otherwise).
- **Unit & load-order regression (`src/world/gallery/lighting.test.ts`, 5 tests, 7 ms):**
  1. Equal rectangles share key and emitted VS/FS.
  2. `arch_plinth` vs `arch_plinth_broken` produce distinct emitted GLSL and distinct keys.
  3. Horizontal and vertical `toFixed(4)` span-conflation counterexamples produce distinct emitted GLSL and distinct keys.
  4. Full 1-to-1 bijection check across 10 combinations of `instanced`, `decodeRgbmPow4`, and `inpaintUv1Rect`.
  5. Parallel load-order invariance regression (`[plinth, broken]` vs `[broken, plinth]` through a shared program cache).

## 2. Measured Disk Plan & Full Verification Results on `f89ce0ab`
- Free disk before worktree: `2,905,403,392` bytes (`2.91 GB`).
- Sparse worktree `/tmp/plinth-key-wt` (excluding non-approved `references/` `669 MB` and `planning/` `74 MB`; `node_modules` symlinked): `551,778,808` bytes (`552 MB`); free disk `2.35 GB`.
- `npm run typecheck`: **PASS**.
- Focused tests (`lighting.test.ts`, `heroLoader.test.ts`, `nearLightKnee.test.ts`, `crate-tools.test.ts`, `hand-output-manifest.test.mjs`): **5/5 passed (20/20 tests, 6.19 s)**.
- `npm run build`: **PASS** (`18.9 s`, `dist/` = `399,240,829` bytes, code `5eb6a0ee59e4`); free disk `1.95 GB`.
- `npm run dist-check`: **PASS** (378 files, 0 forbidden strings, 0 disallowed hosts).
- Complete unchanged `npm test` (80 test files, 565 tests): **78 passed | 2 failed (563 passed | 2 failed)**:
  1. `src/core/fitViews.test.ts:28` (pre-existing on `36cddee3`): expects `src/core/engine.ts` to contain `'s09.endPos, s09.endLookAt, s09.vfovDeg'`.
  2. `tools/still-fresh.test.mjs:42`: `expected 1 to be +0`. The 32-pixel plinth cluster is eliminated (`32 -> 0`), leaving only the intermittent 1-pixel flip. A subsequent standalone capture of `fresh` vs `afterClay` (128x72) matched pixel-for-pixel (`diffCount = 0`, `pixelsSha256 = 8891da2208f83f5dac272b6048b06dc857b3ec70f1420ef3bc8e8f0341af9e27`). Next step: capture and preserve an actual 1-pixel failing pair and isolate the source of that 1 pixel.

## 3. Integrated `hands.test` Film Still & Initial Audit Against `kit/04-LOOK.md`, `T-A`, `T-B`, `T-C`
- Rendered on `f89ce0ab` via `npm run still -- --view hands.test --tier film --size 2720x1530` (`157.17 s`, 16 samples, `1.95 GB` free on `/`).
- Proof branch `agent/still-fresh-shared-proofs` commit `d9ae7d47`:
  - `proofs/shared-build-hands/hands.test.f89ce0ab.film.2720x1530.png` | `2506430` bytes | file sha256 `73b18a1828aa68d5f98961368cc203ed1c1cd9dfcee90e44344052243b39a962` | pixels sha256 `89508e7a5303186237517e102d626e3dced1148a8376e20ffe44ec4dedd510ad`
- Camera (`src/core/engine.ts:1622`): `[0.0, -1.85, -78.2]` -> `[0.0, -2.02, -88.2]`, `captureFovDegrees`, `walk.eyeHeightM` on gallery centerline, wall torches unlit, carried torch lit — matches `config/showcase.json`.
- Visual check against `T-A`, `T-B`, `kit/04-LOOK.md`:
  - Right-hand grip on pry bar: fingers curl open to the left of the cord-wrapped shaft with a visible gap instead of closing cleanly around the shaft (`kit/04-LOOK.md` item 12).
  - Pry bar head: dark/silhouetted with visible faceting on the curved hook and missing `T-B`'s bright worn steel claw highlights.
  - Torch head: iron straps and brass collar read somewhat flat matte grey-tan compared to `T-A`'s blackened hammered iron and richer brass; skin reads smooth/under-weathered.
  - Sun disc (`T-C`): absent from `hands.test` per SP15; `b5b22b23` reused the existing disc mesh (`reports/hands/r30-integration.md`).

Next: (1) audit `b5b22b23` hands files against `agent/hands-look` at `e271c3e8` and check `T-C` sun disc pose/camera in camp; (2) isolate and preserve the exact 1-pixel flip in `still-fresh.test.mjs` so we report its exact mesh/cause cleanly.
