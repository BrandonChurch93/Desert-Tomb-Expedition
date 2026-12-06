# Gallery Round 46B — Final Report (Isolated Floor + Side Sand)

- **Time**: 12:00 AM MST (Monday, Dec 7, 2026 — 59 minutes ahead of the 12:59 AM MST limit)
- **Asset branch**: `agent/gallery-r46b-floor-sand` (branched from `origin/main` `48221df3`; beams already installed on `origin/main` and untouched; pillars, arches, murals, statues, and lighting 100% untouched)
- **Final asset commit**: `6e76ff53` (Trial 5)
- **Separate limestone sill provenance**: `agent/gallery-r45b-sill` @ `4a662be0`, built directly on `origin/main` `48221df3` = `dedc068e` = `fcb1e81e` `end_wall` assets (bit-for-bit identical base); kept completely separate from this floor/sand branch.
- **Separate recipe branch**: `agent/blender-gallery-r46b` @ `ef086e5f` (`pipeline/blender/gallery/recipes/r46b_floor_sand_build.py` kept untracked on `agent/gallery-r46b-floor-sand`).

## Trial Progression & Root Cause Resolution

All trials (including failures) are preserved in git history and immutable proof-only orphan branches:
- **Baseline (`origin/main` `48221df3`)**: `agent/gallery-r46b-proofs-t1` @ `19a94328` (`r46b_baseline_main_48221df3.png`).
- **Trial 1 (`9bf3c23b`, failed — preserved)**: `agent/gallery-r46b-proofs-t1` @ `19a94328` (`r46b_trial1_9bf3c23b.png`). Produced black wedges beneath both near plinths, pink/green slab jitter, pillowy bevels, and blotches.
- **Independent Floor vs Sand Isolation (`1280x720`, rough tier, same camera)**: `agent/gallery-r46b-proofs-t2-t3` @ `cec6d082`:
  - `r46b_iso_floor_only.png` (new `floor.glb` + untouched `origin/main` `sand.glb`): **ZERO black wedges**.
  - `r46b_iso_sand_t1_only.png` (untouched `origin/main` `floor.glb` + Trial 1 `sand.glb`): **reproduces BOTH black wedges**.
  - **Root causes identified in `src/world/gallery/architecture/loader.ts`**:
    1. `sand.glb` `UV1` stepped onto unbaked `[0,0,0]` black texels in `lightmaps/pack_0..3.png` (not backface winding — `mean nrm Y = 0.9874` — and not dynamic shadows — `mesh.castShadow = mesh.receiveShadow = false`).
    2. `loader.ts:126` `lightmapUv` maps `v_png = 1 - (rect[1] + (1 - uv1.y) * rect[3])` (fixing Trial 4's right-plinth filter bug).
    3. `loader.ts:238` `applySandEdgeFeather` fades `arch_sand` alpha across `y in [0, 0.075m]`. Whenever new sand pulled back behind `origin/main`'s sand envelope (e.g. `rubble_dip` at `z = 4.95`), the transparent sand toe exposed `floor.glb`'s baked-black under-sand shadow.
- **Trial 2 (`f9c8acac`) & Trial 3 (`e80cd9e1`)**: `agent/gallery-r46b-proofs-t2-t3` @ `cec6d082`. Fixed pink/green tint, blotches, crisp worn bevels, and large plinth wedges; left a narrow dark toe lip and warm-orange center slabs.
- **Trial 4 (`747cf222`)**: `agent/gallery-r46b-proofs-t4-t5` @ `a0be41f6`. Shifted limestone albedo to cool-slate counter-tinted dusty stone, matching `LOOK`'s pale limestone; exposed `lightmapUv` V-flip bug on right plinth.
- **Trial 5 (`6e76ff53` — FINAL)**: `agent/gallery-r46b-proofs-t4-t5` @ `a0be41f6` (`r46b_trial5_6e76ff53.png`, `r46b_trial5_6e76ff53_floor_crop.png`, `r46b_main_vs_trial5_floor_crop.png`):
  - **Zero black wedges, zero black crescents, zero dark plinth patches**: `near-black (<12)` in left/right plinth zones = `0.02% / 0.05%` (matches `origin/main` `0.01% / 0.01%`).
  - **LOOK-matched dusty pale limestone**: `138` broad irregular flagstones across `27` courses with worn bevel planes catching firelight (no dark stripes). Center-aisle rendered RGB shifted from `origin/main` `[203.8, 145.7, 93.6]` (`R/G = 1.399`, `R/B = 2.177`) to `[152.1, 112.3, 84.2]` (`R/G = 1.354`, `R/B = 1.807`), breaking the orange flatness and redness without touching lighting or pillars.
  - **Asymmetric wind-blown side sand**: Breaks `origin/main`'s repeating symmetric sand ridges while keeping `y >= 0.095m` opaque over `floor.glb`'s dark baked under-sand shadow so `applySandEdgeFeather` feathers smoothly over bright flagstones.
  - **Walked floor height preserved**: `min = -0.0129 m`, `median = 0.0000 m`, `max = +0.0112 m`, `mean nrm Y = 0.9998`.

## Architecture-Only AND Total Visible Live Route Cost (`gallery.look`)

Measured from both `node tools/gallery-architecture-inventory.mjs` and live `Engine.still('gallery.look')`:

| Metric | `origin/main` (`48221df3`) | Round 46B Trial 5 (`6e76ff53`) | Delta |
|---|---:|---:|---:|
| Architecture-only placed triangles (`70` placements, limit `200,000`) | `86,972` | `147,584` | `+60,612` (`floor`: `2 -> 32,768`; `sand`: `1,722 -> 29,568`) |
| Total visible live `trianglesASample` (`rough` `1280x720`, 1 sample) | `1,151,650` | `1,212,262` | `+60,612` (`+5.26%`) |
| Total visible live `drawCallsASample` (`rough` `1280x720`, 1 sample) | `253` (`1,090` total) | `253` (`1,090` total) | `0` |
| Total visible live `trianglesASample` (`film` `2720x1530`, 16 samples) | — | `1,212,262` | — |
| Total visible live `drawCallsASample` (`film` `2720x1530`, 16 samples) | — | `253` (`9,069` total) | — |

## Validation Gates (All PASS on `6e76ff53`)

- `node tools/gallery-architecture-inventory.mjs`: **PASS** (`147,584` placed triangles; limit `200,000`; `70` placements)
- `npm run typecheck`: **PASS**
- `npx vitest run src/world/gallery/architecture/architecture.test.ts tools/gallery-output-manifest.test.mjs`: **PASS** (`15/15`)
- `npm run build`: **PASS** (`built dist/ in 29.1 s`)
- `npm run dist-check`: **PASS** (`378` files, `0` forbidden strings, `0` disallowed hosts)
- Solo `npx vitest run tools/still-fresh.test.mjs`: **PASS** (`1/1`, pixel-for-pixel deterministic)

## Immutable Proof Branches

- `agent/gallery-r46b-proofs-t1` @ `19a94328`: baseline `48221df3`, Trial 1 (`9bf3c23b`, failed), native floor crops, `MANIFEST.txt`.
- `agent/gallery-r46b-proofs-t2-t3` @ `cec6d082`: Trial 2 (`f9c8acac`), floor-only & sand-only isolation renders, Trial 3 (`e80cd9e1`), native floor crops, `MANIFEST.txt`.
- `agent/gallery-r46b-proofs-t4-t5` @ `a0be41f6`: Trial 4 (`747cf222`), final Trial 5 (`6e76ff53`), native floor crops, unmarked side-by-side comparisons, `MANIFEST.txt`.
