# Gallery R50B Final Report — Nearest-Two Statue Bases & Lower Uneven Sand Lap

Completed: 2026-12-06, 03:37 AM MST (within 120-minute budget ending 03:58 AM MST).

## Preserved Independent Controls (Untouched)
- **R48B**: `agent/gallery-r48b-integration` (`d9f40842`), `agent/gallery-r48b-floor-art` (`fc6d96ef`), `agent/gallery-r48b-proofs` (`a6fcda53`).
- **R49B**: `agent/gallery-r49b-plinth-ground` (`6698f1ce`: base `016fa8c5`, Treat A `ffc9c2cf`, Treat B `3da857f9`/`f57fa66f`), `agent/gallery-r49b-proofs` (`efb653b0`), `agent/blender-gallery-r49b` (`7dd899c3`).
- **Verified LOOK**: `references/approved/Desert Tomb Expedition - R2 1B - 2720x1530.png` (verified `OK` against `references/approved/MANIFEST.sha256`) and `kit/04-LOOK.md`.

## R50B Branches & Commits
- **Combined asset branch**: `agent/gallery-r50b-near-plinths` (branched from clean R48B baseline `016fa8c5`)
  - Change 1 ALONE (`c1_plinth`, sand untouched): `b248fc6a` (after fixing `Right-1` `turnYDeg=180` chip side and full 1,920-tri index buffer export caught on visual inspection)
  - Combined (`c1_plinth` + `c2_sand`): `08df1708`
- **Change 2 ALONE branch**: `agent/gallery-r50b-sand-alone` @ `4b0e9f75` (branched from `016fa8c5`, plinths untouched)
- **Recipe archive branch**: `agent/blender-gallery-r50b` @ `94b4151c` (`pipeline/blender/gallery/recipes/r50b_near_plinths.py`, never tracked on asset branches)
- **Proofs branch**: `agent/gallery-r50b-proofs` @ `1295ee09` (all stills, unmarked 2-way & 4-way comparisons, 1.65 m silent walks, controls, and `r50b/MANIFEST.txt`)

## Changes Tested Independently Before Combining

### Change 1 ALONE (`c1_plinth` @ `b248fc6a`, sand untouched)
- **Geometry**: Subdivided `016fa8c5` `plinth.glb` (30 -> 1,920 tris, `n=8`, exact UV0 & UV1 preserved) into asymmetric `plinth_near_l.glb` and `plinth_near_r.glb` for the two nearest statue bases (`Plinth, left 1` at `[-3.45, -3.15, -75.4]`, `turnYDeg=0`; `Plinth, right 1` at `[+3.45, -3.15, -75.4]`, `turnYDeg=180`). Carved 4 localized angular stone-spall edge chips per base (`max_chip=8.0 cm` left, `9.0 cm` right) on the camera-facing front-aisle corner, top-aisle arris, front top lip, and lower vertical corner while keeping the central statue bearing pad (`|x|<0.54, |z|<0.40, y>0.22`) untouched.
- **Materials**: Derived `plinth_near_{albedo,normal,orm}.png` directly from `016fa8c5` plinth maps so 100% of carved-limestone masonry grain and tooling marks remain intact, shifted to approved `LOOK`'s cooler weathered grey-ashlar tone (`albedo mean RGB=[106.8, 112.7, 124.7]`, `AO mean=0.76`, `rough mean=0.84`).
- **Rough-tier preservation**: `src/world/gallery/architecture/loader.ts` swaps `plinth_near_{l,r}.glb` back to the 30-tri `plinth.glb` via `tierSwaps` in `tier: 'rough'` -> **0 extra rough-tier triangles** (exact `8,608` rough tris, `147,590` placed tris < `200,000` limit).

### Change 2 ALONE (`c2_sand` @ `4b0e9f75`, plinths untouched)
- **Geometry**: In-place vertical displacement on `016fa8c5` `sand.glb` (exact `29,568` tris, `6,296` displaced verts, `max_dy=0.065 m`) and `sand_rough.glb` (exact `4,512` tris, `942` displaced verts, `max_dy=0.057 m`).
- **Profile**: Dips low (`+0.014..+0.020 m`) across mid-plinth faces so lower stone faces and contact shadow remain crisp and readable, rises unevenly (`+0.045..+0.065 m`) at windward/leeward corners and pillar pockets, and enforces `runner_guard = 0` inside `|x| < 1.85 m` so the central runner and paving joints stay completely clear.
- **Lighting/shaders**: Zero global light change, zero `polish.ts` change, zero guessed cause for the single pixel.

## Measured Results (`tier: 'film'`, `LOOK` camera & 1.65 m matched closeups)
| Build | Left-1 face RGB (`R/B`) | Right-1 face RGB (`R/B`) | Central runner mean abs diff vs `base` (0–255) |
| --- | --- | --- | --- |
| Approved `LOOK` | `(40.6, 22.3, 13.7)` (`2.955`) | `(47.5, 26.1, 12.9)` (`3.675`) | — |
| `base` (`016fa8c5`) | `(116.9, 62.1, 28.5)` (`4.108`) | `(123.6, 65.0, 27.2)` (`4.541`) | `0.000` |
| `c1_plinth` (`b248fc6a`) | `(91.4, 54.8, 35.6)` (`2.567`) | `(100.7, 59.4, 33.6)` (`2.996`) | `0.000` |
| `c2_sand` (`4b0e9f75`) | `(116.9, 62.1, 28.5)` (`4.108`) | `(123.6, 65.0, 27.2)` (`4.540`) | `0.071` |
| `combined` (`08df1708`) | `(91.4, 54.8, 35.6)` (`2.567`) | `(100.7, 59.4, 33.6)` (`2.996`) | `0.071` |
| `rough_ctrl` (`08df1708`, rough tier) | `(88.1, 52.5, 34.0)` (`2.594`) | `(98.3, 57.0, 31.9)` (`3.085`) | — |

## Verification & Controls
- **Tests**: `node tools/gallery-architecture-inventory.mjs` (`147,590` placed tris < `200,000` limit, 70 placements), `npm run typecheck` PASS, `npx vitest run src/world/gallery/ tools/gallery-output-manifest.test.mjs` **55/55 PASS**, `npm run build` PASS (`code 85b132a3b504`).
- **Controls inspected directly**:
  - `r50b_combined_rough_look.png`: rough tier clean, cooler ashlar tone active, 30-tri plinth + 4,512-tri sand_rough preserved.
  - `r50b_combined_end_wall_sill.png`: gallery end-wall & burial sill flush and clear.
  - `r50b_combined_keyroom_test.png` & `r50b_combined_burial_test.png`: neighboring rooms untouched.
  - `r50b_combined_walk165.mp4` (`1.65 m` eye height, silent, `tier: 'film'`): central runner & paving joints stay sharp and clear while passing both nearest chipped plinths and low uneven corner sand laps.

## Honest Trade-offs / What Is Better vs. Worse
- **Better**: Eliminates the warm terracotta mismatch on the two nearest statue bases (`L R/B 4.108 -> 2.567`, `R 4.541 -> 2.996`), adds real asymmetric 3D silhouette-breaking stone chips without losing masonry grain or touching statue feet, and grounds plinth corners with a lower uneven sand lap that keeps lower stone faces, contact shadow, and central runner/paving joints completely readable.
- **Trade-offs / limitations**:
  1. In `tier: 'rough'`, the two nearest plinths keep the cooler ashlar material but swap back to the 30-tri unchipped `plinth.glb` to preserve exact `8,608` rough-tier geometry; the 3D silhouette chips are film-tier only.
  2. Because Change 2 is intentionally kept low (`max_dy=6.5 cm` at corners, `+1.5–2.0 cm` mid-face) so it never hides the lower plinth faces or contact shadow, the sand lap is subtle in the wide `LOOK` frame compared to R49B's `15 cm` collars and reads primarily in the 1.65 m matched closeups and walk.
