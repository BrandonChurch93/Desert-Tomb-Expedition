# Treasury Fallen Figure — Round 9 Report (`r9_collapsed`)

## Summary

- Built one independent anatomical change on top of `r8_grounded`: moved the figure's weight through the **hips, bent knees (`-18°/+22°` right, `-23°/+27°` left), slumped spine (`+10.5°` forward / `-10.5°` lateral curve), and wall-braced supporting right shoulder** so it reads as collapsed under its own weight (following the S05 large silhouette) rather than a rigid upright statue tilted against the north wall.
- Preserved exact Three.js intrinsic `XYZ` Euler loader bake (`0.000 mm` live-loader match, `0` BVH overlaps), protected `rough_13k` (`12,999` tris, smooth toes/collar/crown, `8 cm` wall-bearing lock), sole/robe contact, crown-wheel clearance, and the installed `dustFallenGold` finish.
- **Not shipped to `main`; room and part states untouched.** Both R8 candidates (`agent/treasury-figure-r8-art` `f1cb6918`, `agent/treasury-figure-r8-proofs` `4f2aba29`) and installed R5 remain preserved untouched.

## Live-Loader Quantified Metrics (Matched Light, Camera & Installed `dustFallenGold` Finish)

| Variant | Mesh Tris | Loaded Room Tris | Floor Gap (mm) | Wall Gap (mm) | Robe-Wall Bearing `<=3mm` (verts / span / area) | Robe-Wall Bearing `<=10mm` (verts / span / area) | Crown Clearance top-10cm / top-25cm (cm) | Nearest Wheel Vertex (cm) | Calls (walk / side / fixed) | Chest & Jewel |
|---|---:|---:|---:|---:|---|---|---|---:|---|---|
| **R5 Installed Film** | 31,822 | 49,773 | +0.083 | +0.046 | 24 / 6.71 × 5.12 cm / 14.86 cm² | 58 / 12.09 × 7.31 cm / 92.03 cm² | 10.10 / 2.03 | 3.94 | 27 / 35 / 36 | — |
| **R5 Installed Rough** | 13,000 | 30,951 | +0.083 | +0.051 | 24 / 6.71 × 5.12 cm / 14.86 cm² | 58 / 12.09 × 7.31 cm / 77.06 cm² | 10.10 / 2.03 | 3.94 | 27 / 35 / 36 | Pass |
| **R8 Grounded Film** | 31,822 | 49,773 | +0.080 | +0.079 | 20 / 7.03 × 5.38 cm / 18.88 cm² | 46 / 12.35 × 7.30 cm / 89.06 cm² | 13.80 / 3.62 | 9.50 | 27 / 35 / 36 | — |
| **R8 Grounded Rough** | 12,999 | 30,950 | +0.080 | +0.079 | 20 / 7.03 × 5.38 cm / 18.88 cm² | 46 / 12.35 × 7.30 cm / 89.06 cm² | 13.80 / 3.62 | 9.58 | 27 / 35 / 36 | Pass |
| **R9 Collapsed Film** | 31,822 | 49,773 | +0.080 | +0.079 | 14 / 5.87 × 3.99 cm / 4.87 cm² | 46 / 11.36 × 7.68 cm / 83.46 cm² | 17.34 / 6.82 | 12.22 | 27 / 35 / 36 | — |
| **R9 Collapsed Rough** | 12,999 | 30,950 | +0.080 | +0.079 | 14 / 5.87 × 3.99 cm / 4.87 cm² | 46 / 11.36 × 7.68 cm / 83.46 cm² | 17.14 / 6.82 | 12.25 | 26 / 35 / 34 | Pass (`28,890` post-pickup) |

- **Walking & exhibit checks:** Treasury Vitest suite `6 / 6` files, `35 / 35` tests passing; live chest pry (`pry_treasury_chest`) and jewel pickup (`take_treasury_jewel`, `28,890` post-pickup tris) pass cleanly; `0` BVH shell overlaps on both film and rough.
- **Visual assessment (`01_player_eye_walk_compare.png`, `02_matched_side_view_compare.png`, `03_full_room_s05_compare.png`, `04_r9_sole_shoulder_film_vs_rough.png`):**
  - At both the normal player eye (`1.65 m`) and matched side view, `r9_collapsed` replaces the rigid tilted-plank silhouette of R5 and R8 grounded with a coherent weight-collapsed S-curve from the wall-braced supporting shoulder through the dropped hips and bent knees into both grounded feet, matching in both rough (`13k`) and film (`31.8k`) under identical lighting and camera.
  - Wheel clearance widens to `12.25 cm` (`+2.67 cm` over R8 grounded, `+8.31 cm` over R5) and crown clearance sits cleanly at `17.14 cm` (top-10cm) / `6.82 cm` (top-25cm).
  - Note: because the curved upper spine concentrates immediate `<= 3 mm` contact on the braced supporting shoulder (`4.87 cm²`, `14` verts), the broader `<= 10 mm` bearing patch remains `83.46 cm²` (`46` verts), comparable to R5 (`77.06 cm²`) and R8 grounded (`89.06 cm²`).

## Branches, Commits & Original Proof Paths

- **Art branch:** `agent/treasury-figure-r9-art` @ `fbfca385` (`pipeline/blender/treasury/build_treasury_figure_r9.py`)
- **Proof branch:** `agent/treasury-figure-r9-proofs` (off `origin/main` `30b4333f`)
  - `proofs/treasury_figure_r9/REPORT.md`
  - `proofs/treasury_figure_r9/r9_live_loader_metrics.json`, `proofs/treasury_figure_r9/r9_build_metrics.json`
  - `proofs/treasury_figure_r9/01_player_eye_walk_compare.png`
  - `proofs/treasury_figure_r9/02_matched_side_view_compare.png`
  - `proofs/treasury_figure_r9/03_full_room_s05_compare.png`
  - `proofs/treasury_figure_r9/04_r9_sole_shoulder_film_vs_rough.png`
  - `proofs/treasury_figure_r9/trials/treasury_fallen_figure_r9_collapsed_film.glb`
  - `proofs/treasury_figure_r9/trials/treasury_fallen_figure_r9_collapsed_rough_13k.glb`
- **Provenance:** MPFB v2.0.18 CC0 (`mpfb2-v2.0.18.tar.gz`, sha256 `2909fdf3de140d7ba13b024f3316e8c9862b312d80b39469dfeaba25af30d1c8`), Blender `4.5.17 LTS`, verified S05 key `references/approved/Desert Tomb Expedition - SR2 05 Treasury - 2720x1530.png` (sha256 `12e265ee3aa920b6f2beb6c162be66a9c7701579450b0d3688117ed499661ef6`), external packs: `none`.
