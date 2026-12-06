# Treasury R13 — Local Falloff vs Dynamic Shadows Isolation (Checkpoint 1)

- **Branch:** `agent/treasury-r13-lighting` (branched from `origin/main` `fc16811d`; `agent/treasury-r12-lighting` `@ ade65190` and all prior branches preserved untouched)
- **Source key verified:** `treasury-target.png` (S05) SHA-256 `12e265ee3aa920b6f2beb6c162be66a9c7701579450b0d3688117ed499661ef6`
- **Active light budget in Area `4a`:** Maximum 2 lights (`treasury_wall_sconce_light` + player's actual `carriedTorchLight`; 1 light when sconce is unlit). Zero blanket fill or exposure changes.

## 1. Render-Path Code Audit: Which Paths Really Draw Shadows?
- **`src/core/engine.ts:471` (the real blockout game — ALL modes `live`/`autopilot`/`still` and ALL tiers `rough` Play, `preview`, `film`):** `this.renderer.shadowMap.enabled = false;` is hard-coded for every non-`heavy-test` scene.
- Only `src/testscene/scene.ts:85` (`heavy-test`, `preview`/`film` only) and `src/hands/sheetScene.ts:249` (tool sheet renderer) enable `renderer.shadowMap.enabled = true`.
- **Empirical proof:** Setting `castShadow = false` (Falloff-Only in `src/world/treasury/spec.ts` alone) produces **bit-for-bit identical** Film renders to R12 Trial A on `s05` (`d6440b7414c4`), `hall_control` (`fa1a6b68597f`), `chest_closed` (`966bb4158234`), `chest_revealed` (`f77102329c06`), and `chest_empty` (`d081e29e9fe6`). Dynamic shadow flags on `sconceLight` were completely inert under the existing Play and Film render paths.

## 2. Unchanged vs Falloff-Only (Play `tier=rough` & Film `tier=film`)
- **Falloff-Only change:** 3 numbers in `src/world/treasury/spec.ts` (`baseIntensity: 9.5`, `distance: 5.65`, `decay: 2.35`, `castShadow = false`).
- **Timing (headless Chromium + SwiftShader CPU WebGL, 1280x720; limitations: CPU software rasterizer scales linearly with pixel/multisample load and does not reflect discrete GPU parallelism):**
  - Play (`rough`) `s05`: Unchanged `1112.6 ms` median (12 runs) vs Falloff-Only `1137.0 ms` median (8 runs) — ~0% overhead (within run-to-run noise).
  - Play (`rough`) `walk_in`: Unchanged `549.3 ms` vs Falloff-Only `554.95 ms` — ~0% overhead.
  - Film (`film`) `s05`: Unchanged `17342.55 ms` vs Falloff-Only `17499.3 ms` — ~0% overhead.
  - Film (`film`) `walk_in`: Unchanged `8258.5 ms` vs Falloff-Only `8614.7 ms` — ~0% overhead.

## 3. Next Steps (Immediate)
1. Capture the **unlit starting state** (`sconceLit = false`, actual moving carried torch only) at Play and Film.
2. Capture **Treatment 2 (Falloff + Real Dynamic Shadows)** with `renderer.shadowMap.enabled = true` genuinely turned on for the comparison at Play and Film, inspecting east relief, jars, fallen figure, and chest closed/revealed/empty plus measuring true 6-face point-light shadow-map cost.
3. Produce final recommendation and narrow reproducible patch only if warranted.
