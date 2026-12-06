# Gallery of Kings — R56B Final Report

- **Timestamp**: Sunday, December 6, 2026 (`06:06 AM MST`)
- **Clean candidate branch** (branched off `origin/main` @ `ede719fe`, 4 files):
  - `agent/gallery-r56b-sand-tongues` @ `ad6432ecd07ba3d4b6717635e16e2c90761085a3`
  - Files: `src/world/gallery/architecture/nearBaseContact.ts`, `src/world/gallery/architecture/nearBaseContact.test.ts`, `src/world/gallery/architecture/loader.ts`, `src/world/gallery/polish.ts`
  - Verification: `npm run typecheck` PASS; `npx vitest run` (4 files / 26 tests) PASS; `npm run build` PASS.
- **Proof branch** (separate, off `origin/main`): `agent/gallery-r56b-proofs` (see commit hash in handoff message).
- **Preserved prior branches (untouched; no claim R55B is installed)**:
  - R55B optimization (separate, reversible): `agent/gallery-r55b-rough-opt` @ `8822a12b1caa410a4d88758e4870d5131fc98e23`, `agent/gallery-r55b-proofs` @ `962ca1436427311c05d6fb138c250a3efc208546`.
  - R54B contact shade: `agent/gallery-r54b-rough-seam` @ `76075361290f1ef8f2b7072f674a8d60f55fe5d0`, `agent/gallery-r54b-proofs` @ `9ffe2d76b4de250c06e8f32663bd6bd1857c1c7d`.
- **Verified reference originals (SHA-256)**:
  - `Look-Pick.png`: `fc67a056c39a2b079e0b70def544ccb4212da34ea86d6f2ef0b789e2b23b3c65`
  - `04-LOOK.md`: `5c907eba7d0c23d9d2979b288846eebf551dc34a8332a8c7661dd5395cc8c96d`

## 1. Root Cause & Clay-First Form Selection
- On `origin/main` (`installed`), `plinth.glb` is a sharp-edged 48-vertex box intersecting the coarse 1,023-vertex `sand.glb` heightfield, creating a dead-straight lower line and pointed V-corner along both Bay 1 plinths (`Plinth, left 1` at `[-3.45, -3.15, -75.4]` and `Plinth, right 1` at `[+3.45, -3.15, -75.4]`).
- `R54B` (`polish.ts` local 4-sided seam contact shade) already seats the shaded outer/wall-side corners and Right 1's rear-aisle pocket; those spots are left untouched (`r56b/originals/r56b/traverse_left.png`, `traverse_right.png`, `reverse_lookback.png`).
- Using unmarked clay (`r56b/comparisons/cmp_clay_installed_vs_r56b.png`) first, we placed **5 asymmetric windward sand tongues** (`3` on Left 1: `L1_front_aisle_corner`, `L2_front_outer_drift`, `L3_aisle_mid_rear_lap`; `2` on Right 1: `R1_front_aisle_sweep`, `R2_front_mid_outer_drift`) with low, wide concave drift aprons (`peakRiseM = 0.072–0.108 m`, kept within the opaque `arch_sand` bank `reachM = 0.35–0.46 m` so zero outer toe edge shows on bare flagstones), paired with **subdivided worn/chipped lower stone contact edges** (`arch_plinth_near_left1` / `arch_plinth_near_right1`) strictly along the exposed lower sand-contact stretches between the tongues while keeping top faces exact for king seating.
- Clay-first iteration caught and resolved three early defects (`r56b/failures/cand_v1_clay_diagnostic.png`): inverted downward triangle winding on the tongues, detached front crests, and flat-faceted non-welded side normals.

## 2. Matched-Light Finish, Controls & Cost
- Sand tongues sample `sand.glb` triangles directly via barycentric interpolation (`createSandSurfaceSampler`) for exact height, `uv0` grain, and `uv1` baked firelight, sharing `arch_sand`'s exact textures, `sandTint`, `applyGalleryFireLight`, and `applyGalleryGrounding` (opaque `depthWrite: true` so they render cleanly in both clay and lit modes with zero tint seam).
- **Exact geometry/draw cost (no R55B LOD applied)**:
  - `gallery.look` (`rough` & `film`): `1,138,724 -> 1,144,196` triangles (`+5,472` tris / `+0.48%`), `251 -> 254` draw calls (`+3`: 2 near worn plinths + 1 merged sand-tongues mesh).
- **Matched-light & control pixel invariance (`r56b/metrics.json`)**:
  - `control_bay2_far` (`1.65 m` Bay 2–4 & far hall, `installed` vs `R56B`): `mean_abs = 0.00262`, `>2 = 0.0012%`, `>8 = 0.0000%`, `max_abs = 4` (Bays 2–8 untouched).
  - `gallery.look` film upper control (`y in [0..480]`, kings, gold, ceiling, dust, lighting): `mean_abs = 0.01611`, `>8 = 0.0000%`, `max_abs = 8`.
  - Localized Bay 1 near-base ROIs (`installed` vs `R56B` film): left `mean_abs = 10.27` (`>8 = 56.56%`), right `mean_abs = 9.57` (`>8 = 56.51%`); `R54B` vs `R56B` on 1.65 m traverse: left `>8 = 4.31%`, right `>8 = 3.11%`.
- **1.65 m live-clock walking clip** (`r56b/motion/r56b_walk_165m.mp4`, 72 frames @ 18 fps, 4.00 s, ticks `2..144`, no clock freeze; 6-frame unmarked strip `r56b/comparisons/r56b_walk_strip.png`): continuous forward approach -> traverse past Bay 1 with left/right glance -> reverse walk back. (Note: the bright entrance-doorway void visible in reverse look-back frames is pre-existing `origin/main` room culling, identical in `installed/reverse_lookback.png`.)

## 3. Failed Extremes Preserved (`r56b/failures/` & `r56b/comparisons/cmp_failed_extremes.png`)
1. **`extreme_overbuilt_ring`** (`riseScale = 2.25`, `chipScale = 2.6`): produces swollen mound collars and over-chewed stone bites that distort the architectural plinth silhouette.
2. **`extreme_dark_ring`** (`nearFloorContactKeep = 0.04, reach = 0.36`, `nearPlinthFootKeep = 0.04, reach = 0.28`, no 3D tongues/wear): produces an artificial charcoal ring while leaving the sharp geometric stone-to-sand cut unbroken.
