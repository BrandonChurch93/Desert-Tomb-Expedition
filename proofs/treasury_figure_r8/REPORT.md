# Treasury Fallen Figure — Round 8 Report

## Summary

- Rebaked the lower-shoulder silhouette (`r8_slump`, `[-18.91°, -5.73°, +27.50°]`) and an independent less-tilted weight-bearing stance (`r8_grounded`, `[-18.33°, -5.16°, +19.48°]`) using the exact Three.js intrinsic `XYZ` Euler loader matrix (`T(t) @ Rx(rx) @ Ry(ry) @ Rz(rz)`), achieving a **0.000 mm** match between Blender and the live `origin/main` Three.js loader (`src/world/treasury/fallenFigureAsset.ts`, with installed `dustFallenGold` finish).
- Built protected `~13,000`-triangle playable rough reductions for both variants (`r8_slump_rough_13k` = `13,000` tris, `r8_grounded_rough_13k` = `12,999` tris), hard-locking both feet/toes (`<= 24 cm` above floor) and the upper-back robe wall-bearing patch (`<= 3 cm` from north wall) while soft-protecting head/face/crown and broad collar/chest (`vertex_group_factor = 0.60`).
- **Not installed on `main`.** Installed R5 (`public/assets/pillars_treasury/treasury_fallen_figure*.glb`) and all R6 trials (`agent/treasury-figure-r6-*`) remain untouched. Asset rows stay staging/stand-in.

## Live-Loader Quantified Metrics (`origin/main` shared loader, `dustFallenGold` finish)

| Variant | Mesh Tris | Loaded Room Tris | Floor Gap (mm) | Floor Span XZ `<=3mm` (cm) | Wall Gap (mm) | Robe-Wall Bearing `<=3mm` (verts / span / area) | Robe-Wall Bearing `<=10mm` (verts / span / area) | Crown Clearance top-10cm / top-25cm (cm) | Nearest Wheel Vertex (cm) | Calls (fixed / walk) | Chest & Jewel |
|---|---:|---:|---:|---|---:|---|---|---|---:|---|---|
| **R5 Installed Rough** (control) | 13,000 | 30,951 | +0.083 | 2.65 × 3.76 | +0.051 | 24 / 6.71 × 5.12 cm / 14.86 cm² | 58 / 12.09 × 7.31 cm / 77.06 cm² | 10.10 / 2.03 | 3.94 | 36 / 27 | Pass |
| **R8 Slump Film** | 31,822 | 49,773 | +0.080 | 9.28 × 4.74 | +0.080 | 17 / 5.49 × 4.90 cm / 16.37 cm² | 56 / 12.31 × 8.73 cm / 88.26 cm² | 12.77 / 3.18 | 5.67 | 36 / 27 | — |
| **R8 Slump Rough** | 13,000 | 30,951 | +0.080 | 9.28 × 4.74 | +0.080 | 17 / 5.49 × 4.90 cm / 16.37 cm² | 56 / 12.31 × 8.73 cm / 88.26 cm² | 12.77 / 3.19 | 5.58 | 34 / 26 | Pass (`28,891` post-pickup) |
| **R8 Grounded Film** | 31,822 | 49,773 | +0.080 | 1.65 × 4.02 | +0.079 | 20 / 7.03 × 5.38 cm / 18.88 cm² | 46 / 12.35 × 7.30 cm / 89.06 cm² | 13.80 / 3.62 | 9.50 | 36 / 27 | — |
| **R8 Grounded Rough** | 12,999 | 30,950 | +0.080 | 1.65 × 4.02 | +0.079 | 20 / 7.03 × 5.38 cm / 18.88 cm² | 46 / 12.35 × 7.30 cm / 89.06 cm² | 13.80 / 3.62 | 9.58 | 34 / 26 | Pass (`28,890` post-pickup) |

- Both `r8_slump` and `r8_grounded` have **0 BVH shell overlaps** and **0.000 mm** Euler mismatch (fixing R6's `-26.9 mm` live wall penetration).
- Both rough reductions preserve **100%** of the film wall-bearing area (`16.37 / 88.26 cm²` on `r8_slump`, `18.88 / 89.06 cm²` on `r8_grounded`) and sit `4,049–4,050` tris under the `35,000` unit-sheet rough ceiling with `26–34` draw calls (`<= 35`).
- Treasury Vitest suite: `5` test files, `31 / 31` tests passing.

## Visual Comparison (`r8_slump` vs `r8_grounded`)

- **Toes & collar on `rough_13k`:** All 10 toes and the broad pectoral collar ridges stay smooth and clean on both `r8_slump_rough` and `r8_grounded_rough`, matching their film counterparts at close range (`03_shoe_hem_sole_compare.png`, `04_shoulder_crown_wall_compare.png`).
- **Weight-bearing stance:** At `27.5°` lean (`r8_slump`), the left foot still lifts noticeably in the close-range shoe/hem view (`03_shoe_hem_sole_compare.png`). Reducing the lean to `19.5°` (`r8_grounded`) brings the left foot down much closer to the floor, increases `<= 3 mm` robe-wall bearing area to `18.88 cm²`, and widens wheel clearance to `9.58 cm` while keeping the fallen diagonal against the north wall (`01_full_room_s05_compare.png`, `02_player_walk_pass_compare.png`).

## Branches, Commits & Original Proof Paths

- **Art branch:** `agent/treasury-figure-r8-art` @ `f1cb6918` (`pipeline/blender/treasury/build_treasury_figure_r8.py`, `pipeline/blender/treasury/build_treasury_figure_r8_rough.py`)
- **Proof branch:** `agent/treasury-figure-r8-proofs` (off `origin/main` `5ad5da4a`)
  - `proofs/treasury_figure_r8/01_full_room_s05_compare.png`
  - `proofs/treasury_figure_r8/02_player_walk_pass_compare.png`
  - `proofs/treasury_figure_r8/03_shoe_hem_sole_compare.png`
  - `proofs/treasury_figure_r8/04_shoulder_crown_wall_compare.png`
  - `proofs/treasury_figure_r8/r8_live_loader_metrics.json`
  - `proofs/treasury_figure_r8/r8_film_metrics.json`, `proofs/treasury_figure_r8/r8_rough_metrics.json`
  - `proofs/treasury_figure_r8/trials/treasury_fallen_figure_r8_slump_film.glb`
  - `proofs/treasury_figure_r8/trials/treasury_fallen_figure_r8_slump_rough_13k.glb`
  - `proofs/treasury_figure_r8/trials/treasury_fallen_figure_r8_grounded_film.glb`
  - `proofs/treasury_figure_r8/trials/treasury_fallen_figure_r8_grounded_rough_13k.glb`
- **Provenance:** MPFB v2.0.18 CC0 (`mpfb2-v2.0.18.tar.gz`, sha256 `2909fdf3de140d7ba13b024f3316e8c9862b312d80b39469dfeaba25af30d1c8`), Blender `4.5.17 LTS`, verified S05 key `references/approved/Desert Tomb Expedition - SR2 05 Treasury - 2720x1530.png` (sha256 `12e265ee3aa920b6f2beb6c162be66a9c7701579450b0d3688117ed499661ef6`), external packs: `none`.
