# Treasury R13 — Local Falloff vs Dynamic Shadows Isolation (Play & Film)

- **Branch:** `agent/treasury-r13-lighting` (no push to `main`; `agent/treasury-r12-lighting` `@ ade65190` and all prior branches preserved untouched)
- **Source key verified:** `treasury-target.png` (S05) SHA-256 `12e265ee3aa920b6f2beb6c162be66a9c7701579450b0d3688117ed499661ef6`
- **Light budget & look guard:** Maximum 2 lights in Area `4a` (`treasury_wall_sconce_light` + player's actual `carriedTorchLight`; 1 light when sconce is unlit). Zero blanket fill, zero exposure change, zero extra lamps, zero marked images.
- **Verification on HEAD:** `npm run typecheck` clean; targeted vitest suite (`src/world/treasury/`, `treasury-chest.test.ts`, `pillars.test.ts`, `blockout.test.ts`) **8/8 files, 45/45 tests passed**.

---

## 1. Which Render Paths Really Draw Shadows? (Code & Empirical Verification)

- **`src/core/engine.ts:471` (the real game — `live`, `autopilot`, and `still` across ALL tiers: Play `rough`, `preview`, and `film`):**
  `this.renderer.shadowMap.enabled = false;` is hard-coded for every non-`heavy-test` scene.
- Only `src/testscene/scene.ts:85` (`heavy-test`, `preview`/`film`) and `src/hands/sheetScene.ts:249` (tool sheet renderer) enable `renderer.shadowMap.enabled = true`.
- **Empirical proof:** Isolating **Falloff-Only** (`src/world/treasury/spec.ts` alone, `castShadow = false`) produces **bit-for-bit identical** Film renders to R12 Trial A on `s05` (`d6440b7414c4`), `hall_control` (`fa1a6b68597f`), `chest_closed` (`966bb4158234`), `chest_revealed` (`f77102329c06`), and `chest_empty` (`d081e29e9fe6`). Dynamic shadow flags on `sconceLight` were 100% inert on current `main` in both Play and Film.

---

## 2. Three-Way Isolation at Play (`rough`) & Film (`film`) + Unlit Starting State

All unmarked captures (`1280x720`, PNG + JSON manifests) are stored under `reports/treasury-r13-lighting/`:
- `unchanged-play/` & `unchanged-film/` — unmodified `origin/main` (`baseIntensity: 12.0, distance: 12.0, decay: 2.0`, `shadowMap.enabled = false`)
- `falloff-only-play/` & `falloff-only-film/` — **Falloff-Only** (`spec.ts` only: `baseIntensity: 9.5, distance: 5.65, decay: 2.35`, `castShadow = false`, `shadowMap.enabled = false`)
- `shadows-play/` & `shadows-film/` — **Falloff + Real Dynamic Shadows** (experimental test with `engine.ts:471` `shadowMap.enabled = true`, `sconceLight.castShadow = true`, `512x512` PCF cubemap, `receiveShadow = true` on opaque treasury meshes, `castShadow = true` on `chest|wheel|table|jar|doorway` + `fallenFigureAsset.ts`)
- `unlit-play/` & `unlit-film/` — **Unlit starting state** (`sconceLit = false`, 1 light = player's actual moving `carriedTorchLight` only; mathematically identical across all three treatments because `sconceLight.intensity = 0`)

### Visual Effects on Key Subjects
- **East relief (`x = 11.6`) & north-east corner:** On both Play (`60fa8d7b0ecd`) and Film (`d6440b7414c4`), **Falloff-Only** smoothly attenuates the north carved wall across the wheel and fallen figure into deep warm shadow before `x = 11.6` with zero hard corner seam. Turning on real dynamic shadows (`1288465fb8e5` Play, `b02039b07cb0` Film) makes almost no visible difference on the east relief because `distance: 5.65` already attenuates the sconce to near-zero before `x = 11.6`.
- **Fallen figure & wheel:** Under Falloff-Only, the fallen figure reads cleanly in warm directional light on both Play and Film (`walk_in` and `s05`). With real dynamic shadows enabled (`shadows-play/`, `shadows-film/`), the figure casts a subtle soft leg shadow behind it on `s05`, but picks up a minor dark PCF self-shadow acne blotch on its right upper chest/shoulder in `walk_in` (`ecca24a853a6`).
- **Jars & chests through actual pickup / empty return (`chest_closed`, `chest_revealed`, `chest_empty`):** In both lit (`falloff-only`) and unlit (`unlit-play`, `unlit-film`) runs, the player's actual moving carried torch illuminates the clay jars, closed lid, gleaming gold-and-lapis scorpion jewel on dark cloth, and empty cloth lining cleanly on both Play and Film; enabling sconce dynamic shadows produces no meaningful visual improvement on the chest trio (`184e3a9d9635` / `2dfaf4c5100e`).
- **Walk out (`walk_out`) & neighbouring Hall (`pillars.s04`):** Falloff-Only trims the hot doorway jamb highlight in `walk_out` and removes slight stray through-wall sconce bleed in `pillars.s04` (`e543256137a1` Play, `fa1a6b68597f` Film), with identical Hall control between Falloff-Only and Shadows.

---

## 3. Small Cost Measurement & Limitations

Measured in headless Chromium (`1280x720`, SwiftShader CPU WebGL) via `performance.now()` around `window.__DTE__.draw()` after warmup (`runs = 12` Unchanged, `8` Play / `3` Film for Falloff-Only and Shadows):

| Setting & View | Unchanged (median ms) | Falloff-Only (median ms) | Falloff + Real Shadows (median ms) | Shadow Overhead vs Falloff-Only |
|---|---:|---:|---:|---:|
| Play (`rough`) `s05` | 1112.60 | 1137.00 | 1231.45 | **+94.45 ms (+8.3%)** |
| Play (`rough`) `walk_in` | 549.30 | 554.95 | 605.55 | **+50.60 ms (+9.1%)** |
| Film (`film`) `s05` | 17342.55 | 17499.30 | 19199.40 | **+1700.10 ms (+9.7%)** |
| Film (`film`) `walk_in` | 8258.50 | 8614.70 | 9828.20 | **+1213.50 ms (+14.1%)** |

**Measurement limitations:**
- Captured on headless Chromium SwiftShader (CPU software WebGL rasterizer), not a discrete GPU or standalone VR headset. Absolute millisecond values are far higher than hardware GPU frame times, and Film multisampling multiplies every per-draw shadow pass across jitter samples.
- Relative cost direction is still structurally meaningful: **Falloff-Only adds zero extra passes (~0% overhead)**, whereas enabling a `512x512` 6-face PointLight shadow cubemap adds 6 depth passes per draw plus PCF sampling on every lit fragment (+8.3% to +14.1% here).

---

## 4. Verdict & Narrow Reproducible Patch

- **Dynamic shadows are NOT warranted** for Area `4a`: the real game currently keeps `renderer.shadowMap.enabled = false` in both Play and Film, turning shadows on globally costs +8.3% to +14.1% per frame, introduces minor self-shadow acne on the fallen figure's shoulder, and adds negligible visual gain on the east relief, jars, or chest trio beyond what local falloff already achieves.
- **Falloff-Only IS warranted** as a minimal, zero-cost improvement across both Play and Film:
  - **Narrow patch:** `reports/treasury-r13-lighting/treasury-falloff-only.patch` (3 numeric fields on `TREASURY_SCONCE` in `src/world/treasury/spec.ts`: `baseIntensity: 9.5`, `distance: 5.65`, `decay: 2.35`).
  - Applied cleanly on `agent/treasury-r13-lighting` HEAD (no `engine.ts` or `index.ts` shadow-flag edits).
