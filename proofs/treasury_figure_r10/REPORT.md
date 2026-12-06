# Treasury Fallen Figure R10 — Cloth-Only Pass on R9

Isolated art and live-loader proof package for Round 10. `main` (installed R5), R8 (`agent/treasury-figure-r8-art` / `proofs`), and R9 (`agent/treasury-figure-r9-art` / `proofs`) are preserved untouched.

## What Changed (Cloth-Only on R9)
- Identical R9 collapsed body pose (`apply_r9_collapsed_pose(rig)`), identical gold finish (`dustFallenGold`), torch, wheel, chest, room, and world placement (`world_rot_intrinsic_xyz_rad = [-0.34, -0.09, 0.34]`, `world_translation_m = [9.82, -3.52604, -41.77054]`).
- Lower skirt rebuilt with actual 3D cloth form (17 dense rings, no baked stripes):
  - Progressive damping of upper-thigh vertical flutes so ruler-straight organ-pipe fluting is broken below mid-thigh.
  - Cloth compression over the flexed knee with soft infrapatellar/popliteal tucks.
  - Four broad diagonal turning folds wrapping around the bent knee corner into a quiet, weighted hem (no busy hem).
  - Zero sole lift (`+0.080 mm` floor gap, `19` sole verts `<= 3 mm`, identical to R9).
- Trial 1 (`trials/t1_r10_cloth_rough_13k.glb`) showed minor upper-thigh quadric faceting in `rough_13k`; preserved in `trials/`. Final `rough_13k` adds `w = 0.90` skirt-fold protection during decimation so `12,999`-tri rough matches `32,158`-tri film smoothly.

## Live-Loader Verification (`origin/main` `30b4333f`, identical torch)
| Variant | Figure Tris | Room Tris | Headroom vs 35k | Floor Gap | Wall Gap | Crown Top-10cm | Wheel Clear |
|---|---:|---:|---:|---:|---:|---:|---:|
| R9 Control (film) | 31,822 | 49,773 | film | +0.080 mm (19 v) | +0.079 mm (14 v) | 17.34 cm | 12.22 cm |
| R9 Control (rough) | 12,999 | 30,950 | +4,050 | +0.080 mm (19 v) | +0.079 mm (14 v) | 17.14 cm | 12.25 cm |
| R10 Cloth (film) | 32,158 | 50,109 | film | +0.080 mm (19 v) | +0.081 mm (5 v) | 17.44 cm | 12.22 cm |
| R10 Cloth (rough) | 12,999 | 30,950 | +4,050 | +0.080 mm (19 v) | +0.081 mm (5 v) | 17.24 cm | 12.24 cm |

- BVH shell overlaps: `0` on both R10 film and R10 rough.
- Chest/jewel interaction (`pry_treasury_chest` -> `take_treasury_jewel`): verified on `r10_cloth_rough` (`30,950` -> `28,890` tris).
- Short silent pass past the shoulder (`1.65 m` player eye height, identical held torch): `r10_vs_r9_shoulder_pass_silent.mp4` (`1296x396`, `36` frames, `3.0 s`, H.264, zero audio stream) + `03_shoulder_pass_strip_r9_vs_r10.png`.

## Reproducing R9 and R10 on the Shared Build
See `MANIFEST.json` for exact paths, byte sizes, and SHA-256 hashes. Neither R9 nor R10 requires any transform change to `src/world/treasury/fallenFigureAsset.ts`:
- Shared loader transform: `footPivot: [9.76, -3.4629, -41.8606]`, `rotationOrder: 'XYZ'`, `rotRad: [-0.22, -0.12, 0.32]`.
- To reproduce **R9**: drop `proofs/treasury_figure_r9/treasury_fallen_figure_r9_collapsed_film.glb` -> `public/assets/pillars_treasury/treasury_fallen_figure.glb` and `treasury_fallen_figure_r9_collapsed_rough_13k.glb` -> `public/assets/pillars_treasury/treasury_fallen_figure_rough.glb`.
- To reproduce **R10**: drop `proofs/treasury_figure_r10/treasury_fallen_figure_r10_cloth_film.glb` -> `public/assets/pillars_treasury/treasury_fallen_figure.glb` and `treasury_fallen_figure_r10_cloth_rough_13k.glb` -> `public/assets/pillars_treasury/treasury_fallen_figure_rough.glb`.
