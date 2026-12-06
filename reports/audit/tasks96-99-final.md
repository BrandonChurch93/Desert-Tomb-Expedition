# final — Audit and Gates, Tasks 96 to 99 (and b5b22b23 hands check status)

Branch: `agent/still-fresh` (merged `origin/main` at `64dd01d9`; prior final report recorded verbatim at `reports/audit/tasks93-95-final.md` in `916d609e`; code head `b2eac8e7`).
Proof-only branch (never merged): `agent/still-fresh-proofs` at `e0b9f026`.
Sandbox free disk: `3.0 GB` available on `/` (`22G / 25G`, 88% used).
Rows in `world/layout.json` left `stand-in`; no files under `src/world/gallery/` were changed for Task 98 or Task 99 (only the 1-line `customProgramCacheKey` fix measured in Task 97 touched `src/world/gallery/lighting.ts`).

---

## Task 97 — Red Gate (`tools/still-fresh.test.mjs`): Root Cause by Measure and Mend

### What the measure found
1. **Per-session binary flip, not cross-view carry-over:** Within any single `Engine` session, `still('gallery.look')` was bit-identical across `afterClay`, `afterCamp`, and `afterKing5`. Across separate browser sessions, `still('gallery.look')` (128x72) landed in 4 exact output hashes (`fb91e1ad6990`, `72d80e5c972`, `a6c4459d1a43`, `10d0cb90e723`) driven by two independent binary flips:
   - **32-pixel cluster (exact same 32 coordinates every time, `y = 46..55`, `x = 1..127`, `maxDelta = 3`):**
     `(43,46) (45,46) (96,48) (30,49) (96,49) (97,49) (26,51) (14,53) (113,53) (1,54) (2,54) (3,54) (4,54) (5,54) (6,54) (7,54) (8,54) (9,54) (12,54) (118,54) (1,55) (3,55) (4,55) (6,55) (7,55) (8,55) (120,55) (123,55) (124,55) (125,55) (126,55) (127,55)`.
     Mesh & material drawing there: `arch_plinth` (Bay 1 plinth top faces) with `arch_plinth_mat`.
   - **Single pixel at `(91, 21)`:**
     Mesh & material drawing there: `arch_pillar [inst=11]` with `arch_pillar_mat`.
2. **Exact root cause of the 32-pixel cluster and env-capture cascade:**
   - Isolating `arch_plinth` alone with `envMap = null` still flipped between two hashes (`911b11d7` vs `dcccc20e`).
   - Diffing the compiled WebGL vertex and fragment shaders of `arch_plinth_mat` across a failing pair showed a 7-byte VS diff (`#define SHADER_NAME arch_plinth_broken_mat` vs `#define SHADER_NAME arch_plinth_mat`) and a 7-line FS diff at lines 2049–2055:
     - `arch_plinth` hardcodes `inpaintUv1Rect: [0.045, 0.645, 0.245, 0.925]` (`src/world/gallery/architecture/loader.ts:592-597`).
     - `arch_plinth_broken` hardcodes `inpaintUv1Rect: [0.035, 0.65, 0.255, 0.91]`.
   - Yet `applyGalleryFireLight()` in `src/world/gallery/lighting.ts:201` built `customProgramCacheKey` with only `${inpaintRect ? 'inp' : 'std'}` — omitting the four rectangle coordinates. Both materials therefore returned the identical cache key: `"gallery_fire_light_v2_inst_lin_inp_ground_plinth"`.
   - Because `loadGalleryArchitecture()` loads parts concurrently via `Promise.all` (`loader.ts:539`), `arch_plinth` and `arch_plinth_broken` race for the lower `material.id`. Whichever finishes first compiles the WebGLProgram for both meshes for the entire session, flipping `arch_plinth`'s rendered top face (`y = 46..55`) and cascading into `zoneEnvTarget` (`plinthEnv`: `3119ec64` vs `168fbd4d`) and all 6 `perGoldEnvTargets` (`king_left1_1`: `2ef1a690` vs `bf47dd72`).

### Mend and verification
- **Commit:** `b2eac8e7` (`fix(gallery): include inpaintUv1Rect in fire-light program cache key (Task 97)`), touching only `src/world/gallery/lighting.ts` (4 insertions, 1 deletion): encodes `inp_${inpaintRect.map((n) => n.toFixed(4)).join('_')}` into `customProgramCacheKey`.
- **Test untouched:** `tools/still-fresh.test.mjs` was not modified.
- **Verification on `b2eac8e7`:**
  - `npm run build`: PASS (`built dist/ in 18.9 s`, code `7d356a320463`).
  - `npm run typecheck`: PASS.
  - `npm run dist-check`: PASS (378 files, 0 forbidden strings, 0 disallowed hosts).
  - Unchanged `npx vitest run tools/still-fresh.test.mjs`: **2 consecutive passes, pixel-for-pixel (0 diff pixels)** (`202.30s` and `202.33s`).

---

## Task 98 — Chroma Mends (4 Views, One Commit Per View)

All four views were measured before and after with the same Lab/LCh boxes against the key pictures, rendered as unmarked 2720x1530 `film` pairs (`key | before | after`), and visually inspected.

1. **`front.fit`** — commit `07aad3d3` (`src/scenes/blockout.ts`, `src/core/engine.ts`)
   - Change: desaturated `front_sunset` sun (`#e4d4c0`) and hemi (`#8c9cb4` / `#444246`), canyon haze `0x322d2c`, density `0.018`.
   - Measure (whole frame vs key): `C*` `+20.72 -> +2.95`, `L*` `+3.39`.
2. **`mask.fit`** — commit `b76db520` (`src/world/burial/spec.ts`, `src/core/engine.ts`)
   - Change: desaturated `BURIAL_FIRE_LIGHTS` (`0xefe0cc` / `0xead6bc`, intensities `9.5` / `7.5`), haze `0x141313`, density `0.016`.
   - Measure (whole frame vs key): `C*` `+19.37 -> +6.44`, `L*` `+1.32`.
3. **`pillars.fit`** — commit `a073efa5` (`src/world/pillars/spec.ts`, `src/core/engine.ts`)
   - Change: desaturated `troughLightColor` (`0xe8d0b4`, `5.5`), `dayColor` (`0xf5efe6`, `13.0`), haze `0x10131a`, density `0.018`.
   - Measure (whole frame vs key): `C*` `+19.29 -> +10.05`, `h*` `-7.9 deg -> +1.8 deg`, `L*` `-2.53`.
4. **`escape.s12.fit`** — commit `5082c77e` (`src/core/engine.ts`; `src/world/gallery/` untouched)
   - Change: `carriedTorchColorOverride = 0xe8d8c4` in `escape.s12.fit` (reset in `reset()`), hall haze `0x131418`, density `0.018`.
   - Measure (bottom quarter vs key): `C*` `+36.31 -> +23.74`; whole `L*` `-16.86 -> -15.39`.

### Unmarked 2720x1530 proofs on proof-only branch `agent/still-fresh-proofs` (commit `e0b9f026`)
Originals kept in `out/work/t98-pairs/` and `out/work/stills/`. No large batch attached to mail per the 11:25 PM EST transfer rule.

- `proofs/tasks96-99/t98-01-front.fit.pair.2720x1530.png` — `5437269` bytes — sha256 `9d1ede90f838f3718a40f94641de172019cc5ae53fc47b1e4db7fca25e673d4f`
- `proofs/tasks96-99/t98-02-mask.fit.pair.2720x1530.png` — `6678587` bytes — sha256 `f29cb3e91c1877a08ea39f1f9b834bf5948f39a6a9342afaa0bbd78ec3442c8e`
- `proofs/tasks96-99/t98-03-pillars.fit.pair.2720x1530.png` — `6725383` bytes — sha256 `fb655af3a8564b2db2495867ef6ac71d60e13303fadbf7f3b089c423dc26f18d`
- `proofs/tasks96-99/t98-04-escape.s12.fit.pair.2720x1530.png` — `5700168` bytes — sha256 `1928d48764517a488da2e8f7ffa8cbb1ffcdec0208da7a10833cb4b44378bf7c`

---

## Task 99 — Why `escape.s12.fit` Top Quarter Is Black (Read-Only Code Diagnosis)

Owner folder: **`src/world/gallery/`** (no files edited for Task 99).

1. **Ceiling bounce Gaussian dies before `escape.s12.fit`:**
   - `src/world/gallery/polish.ts:62-64, 795-804` (`applyGalleryCeilingBounce`, wired in `src/world/gallery/architecture/loader.ts:622`) sets `ceilingBounce: 0.55`, `ceilingBounceZ: -77.0`, `ceilingBounceSpreadM: 5.4`.
   - The shader computes `exp(-pow(max(0.0, -77.0 - vGalleryCeil.z) / 5.4, 2.0))`.
   - `escape.s12.fit` places the camera at `z = -101` looking down `z = -100 .. -85`. At `z = -95`, the Gaussian factor has fallen to `1.5e-5` (effectively zero), leaving the far ceiling pitch black (`top_quarter L* = 0.20`, `99.6%` of pixels `< 20`).
   - **What the ceiling needs (in `src/world/gallery/polish.ts`):** extend the ceiling bounce envelope down the full hall length (or add a far-hall bounce term/floor covering `z = -85 .. -105` rather than decaying to zero past `z = -77.0` with a `5.4 m` Gaussian).
2. **Upper-shade attenuation further suppresses upper beams/capitals/wall tops:**
   - `src/world/gallery/polish.ts:41-43, 783-792` (`applyGalleryUpperShade`, applied to `beam`, `wall_side`, `end_wall`, `pillar` at `loader.ts:624`) multiplies `outgoingLight` by `mix(1.0, 0.74, smoothstep(0.3, 2.9, vGalleryUp.y))`, removing 26% of light from the upper band visible in the top quarter of `escape.s12.fit`.

---

## Items Not Run Before the 120-Minute Limit (04:41 UTC)

Per the brief ("at the limit return what you have"; "If the check cannot run safely before the limit, report that rather than implying it ran"), the following two items were **not** run in this round and are reported plainly as not yet run:

1. **Task 96 (`agent/still-fresh-join`):** Merging the 9 branches' newest heads, applying `parts/surface-test-ruling.patch`, running full gates (`typecheck`, `build`, `dist-check`, `test`), and measuring flagged share of `gallery.look` and `gallery.test` could not complete safely in the ~6.5 minutes remaining after Task 97's two verification passes finished at 04:33 UTC.
2. **Integrated hands check on `main` at `b5b22b23`:** Setting up a clean detached worktree at `b5b22b23` (with `3.0 GB` free on `/`) and running `npm run build`, `dist-check`, the full unchanged automated test suite (including `still-fresh.test.mjs` at ~202s), and the 2720x1530 `hands.test` film capture could not complete safely before the 04:41 UTC limit. It was not started and no result is implied.
