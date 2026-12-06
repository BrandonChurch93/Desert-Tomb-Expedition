# Scorpion Round 29 Report

## Summary

Round 29 resolves the R28 sole-to-ground contact regression, eliminates the R28 `depthTest: false` shadow bleed through intervening plinths/pillars/body/nearer plated feet, removes the most visibly artificial remaining contact defect (pale-beige `arch_sand` cutouts over planted foot tips caused by un-instanced ground indexing), and preserves both the compact tapered foot and the part-aware finish (`SCORPION_PART_AWARE_FINISH`) as an independent trial. All R28 and earlier branches/originals remain untouched; all changes are clean, current-`main`-compatible (`origin/main` @ `0cc54135`), zero-emissive, and use unchanged global gallery lighting.

## Key Fixes

1. **Actual Curved-Sole Settling (`src/creatures/scorpion.ts`)**:
   - `refreshTibiaSolePoints()` extracts the 34 unique distal curved-sole vertices (`x >= 1.862 m`, `r <= 16 mm`, `maxX = 1.8788 m`) from the active Blender `scorpion_leg_tibia_mesh` (skipping procedural stand-in geometry tagged `geo.userData.proceduralStandIn = true`).
   - `solveAllLegsIK()` evaluates world-space clearance `(wy - sampleGroundY(wx, wz))` across all curved-sole vertices and applies a strictly world-Y shift weighted smoothly by lift (`soleWeight = clamp(1 - liftM / 0.05, 0, 1)`), keeping world XZ 100% locked (`0.00 mm` tip slide, `0.00 mm` low-lift swing slide, `0.00 mm` step-transition jump).

2. **Local Depth-Tested Occlusion Fix (`src/creatures/scorpionLoader.ts`)**:
   - Restored `depthTest: true` (`depthWrite: false`, `polygonOffset: true`, `renderOrder: 3` after `arch_sand = 2`) on `scorpion_foot_dust_fx`.
   - Subdivided all 19 shadow ovals (thorax, claws, 8 foot halos, 8 foot contact cores) into `3x3` surface-conformed grids (`writeConformedGrid`).
   - Verified in both player-side (`occlusion_player_plinth_t270`) and reverse (`occlusion_plinth_reverse_t270`, `occlusion_reverse` clip) views: zero shadow bleed through intervening statue plinths, painted gallery pillars, scorpion body, or nearer plated legs.

3. **Most Visibly Artificial Remaining Contact Fix (`src/creatures/scorpionGroundIndex.ts`)**:
   - Root cause: `arch_floor` and `arch_sand` in the gallery are `THREE.InstancedMesh`es (`src/world/gallery/architecture/loader.ts:645`), and `ScorpionGroundIndex.buildFromMeshes()` previously ignored `mesh.instanceMatrix` and did not mirror `applySandEdgeFeather()`'s GPU `sandLipT` vertex displacement. As a result, planted feet settled to `y = 0` beneath the displaced semi-transparent sand lip, letting `arch_sand` overdraw a crisp pale-beige 1.5 cm band onto dark leg tips.
   - Fix: `ScorpionGroundIndex.buildFromMeshes()` now iterates every `InstancedMesh` instance (`mesh.matrixWorld * instanceMatrix`) and applies the exact local-space `sandLipT` transform for transparent `arch_sand`. Planted feet now rest flush on the actual rendered sand drift with zero pale-beige cutout.

4. **Body-to-Pincer Definition & Independent Part-Aware Trial (`src/creatures/scorpionLoader.ts`)**:
   - Checked `hiss_t270_fit`, `close_3q_t270`, `first_step`, and `turn` under moving player light against approved `S09`, `T-G`, and `T-H`: foreground bronze-obsidian pincer domes separate cleanly from recessed dark shoulders/legs and segmented dorsal carapace tergites with zero emissive and unchanged gallery fires.
   - Preserved as an independent toggleable trial via `export const SCORPION_PART_AWARE_FINISH = true;`.

## Quantitative Foot Audit (R29 vs R28 vs R27 across 3 Routes)

Measured via `npx tsx tools/scorpion-r29-foot-audit.ts` (`7,490` total true stance samples across 3 routes):

| Route | Metric | R27 | R28 | R29 |
|---|---|---|---|---|
| **Primary (`seed 1922`)** | True curved-sole max pen / hover | n/a | 14.28 / 2.33 mm | **0.12 / 0.05 mm** |
| | Legacy `minY` max pen (combined / stone) | 1.20 / 0.25 mm | 4.93 / 4.03 mm | **0.05 / 0.05 mm** |
| | Legacy `minY` pen > 5 mm count | 0 | 0 | **0** |
| | Legacy `minY` downhill-edge hover (23° sand) | 5.90 mm | 6.63 mm | 13.72 mm* |
| | Tip slide / low-lift swing / step jump | 0 / 0 / 0 mm | 0 / 0 / 0 mm | **0 / 0 / 0 mm** |
| **Held-out 1 (`seed 4207`)** | True curved-sole max pen / hover | n/a | 7.45 / 2.72 mm | **0.05 / 0.05 mm** |
| | Legacy `minY` max pen (combined / stone) | 1.96 / 0.28 mm | 6.14 / 4.02 mm | **0.05 / 0.05 mm** |
| | Legacy `minY` pen > 5 mm count | 0 | 11 | **0** |
| | Legacy `minY` downhill-edge hover (steep sand) | 7.00 mm | 8.46 mm | 10.61 mm* |
| | Tip slide / low-lift swing / step jump | 0 / 0 / 0 mm | 0 / 0 / 0 mm | **0 / 0 / 0 mm** |
| **Held-out 2 (`seed 7331`)** | True curved-sole max pen / hover | n/a | 7.17 / 2.80 mm | **0.05 / 0.05 mm** |
| | Legacy `minY` max pen (combined / stone) | n/a | 5.80 / 4.44 mm | **0.05 / 0.05 mm** |
| | Legacy `minY` pen > 5 mm count | n/a | 11 | **0** |
| | Legacy `minY` downhill-edge hover (steep sand) | n/a | 7.63 mm | 9.48 mm* |
| | Tip slide / low-lift swing / step jump | n/a | 0 / 0 / 0 mm | **0 / 0 / 0 mm** |

*Note on legacy `minY` downhill-edge hover: on a ~23° sand slope, when the uphill rim of the 32 mm compact curved sole settles tangent to the sand at `0.00–0.05 mm` true curved-sole clearance, the opposite downhill vertex `(minX, minY, minZ)` is geometrically `32 mm * tan(23°) ≈ 13.6 mm` above the downhill sand. True curved-sole clearance (`min_{v in sole}(v.y - groundY(v.x, v.z))`) is `<= 0.05 mm` hover and `<= 0.12 mm` penetration across all 7,490 stance samples on all 3 routes.

- **CPU (`warmedRigStepUs` median)**: `122.7–175.4 µs` (`0.12–0.18 ms/frame`).
- **Clearance (`tools/scorpion-gallery-clearance.ts`)**: `0` plinth/statue intersections across all 6 phases (`3,466` overlapping bounds tested).
- **Tests**: `npm run typecheck` clean; `npx vitest run src/creatures/` 7/7 passing.
