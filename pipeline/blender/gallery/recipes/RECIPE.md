# Gallery Architecture Procedural Recipe (R42B, R43B, R44B)

Archived on script-only branch `agent/blender-gallery-bay1` (never on script-free `agent/gallery-weathering-r20` or `main`).

## Tool Versions
- Python: `3.14.8`
- NumPy: `2.5.5`
- Pillow (PIL): `13.0.0`
- Blender: not required for these procedural mesh/texture scripts (pure Python + NumPy + Pillow GLB/PNG writers).

## Round 43B Reproduction (`agent/gallery-weathering-r20` at `41413412` / `66d24a74`)

### Run Order & Input Revisions
1. Start from `agent/gallery-weathering-r20` at R41B/R42B base geometry (`floor.glb` 91,980 tris & `sand.glb` 80,580 tris, both with verified `uv1`: `u1 = (x + 4.40) / 8.80`, `v1 = (17.15 - z) / 34.30`; see `r41b_geom.py` and `r42b_fix_uv1.py`).
   - Note on `wall_side_albedo.png`: `r43b_maps.py` reads the existing `public/assets/gallery/architecture/maps/wall_side_albedo.png` in place and shifts only the blue ground pixels toward `LOOK`, preserving the mural artwork from the repository tree.
   - Note on `r42b_geom.py` (`pillar.glb` in 43B): `r42b_geom.py` exported `pillar.glb` with `POSITION`, `NORMAL`, and `TEXCOORD_0` ONLY (omitting `TEXCOORD_1`). That omission is repaired in `r44b_geom.py` (see below).
   - Note on lightmaps (`lightmaps/pack_0..3.png`, `lightmaps.json`): not re-baked by R42B/R43B/R44B scripts; preserved verbatim from the repository tree.
2. `python3 pipeline/blender/gallery/recipes/r42b_geom.py` -> produced 43B `pillar.glb` (4,256 tris, missing `TEXCOORD_1`) and chipped `plinth.glb`.
3. `python3 pipeline/blender/gallery/recipes/r43b_geom.py` -> produced 43B `beam.glb` (8,708 tris, with `TEXCOORD_1`), `floor.glb` (91,980 tris, preserving `uv1`), `sand.glb` (80,580 tris, preserving `uv1`), and `plinth.glb` split `uv0`.
   - Deterministic hashes/seeds: analytic trig hashes (`sin(col*78.233 + row*37.719)*43758.5453`, etc.) baked inline in script.
4. `python3 pipeline/blender/gallery/recipes/r43b_maps.py` -> produced 43B `pillar_*`, `beam_*`, `floor_*`, `sand_*`, `plinth_*`, `plinth_broken_*`, and `wall_side_albedo.png`.
   - RNG seeds (`np.random.default_rng`): `101, 102, 103` (pillar), `201, 202` (beam), `301, 302, 303` (floor), `401, 402` (sand), `501, 502` (plinth).

## Round 44B Reproduction (`agent/gallery-weathering-r20` at `fb508948`)

### Run Order & Input Revisions
1. Input revisions read directly via `git show`:
   - `66d24a74:public/assets/gallery/architecture/sand.glb` (80,580-tri topology + central crack cone)
   - `origin/main:public/assets/gallery/architecture/end_wall.glb` (base 14-tri end wall before adding the 6-tri visual threshold sill)
   - `public/assets/gallery/architecture/floor.glb` (91,980-tri topology + verified `uv1`)
   - `public/assets/gallery/architecture/placement.json` (`turnYDeg = 0` restored on all 18 pillars to match `origin/main` baked lightmaps)
2. `python3 pipeline/blender/gallery/recipes/r44b_geom.py` -> produces:
   - `pillar.glb` (2,592 tris, **WITH `TEXCOORD_1`**: `-X` seam, CW angular convention matching `origin/main` with `0.0000` error, exact `0.004..0.996` inset)
   - `beam.glb` (8,708 tris, continuous carved stone without repeated coffer panel boxes, verified `uv1`)
   - `floor.glb` (91,980 tris, 5x9 courses/v, flatter broad faces, varied per-edge relief, chipped edges/corners, verified `uv1`)
   - `sand.glb` (80,580 tris, loose irregular sand skirts around plinths, zero parallel grooves, verified `uv1`)
   - `end_wall.glb` (20 tris, adds ONE visual stone threshold sill `x in [-1.10, +1.10], y = -3.500, z in [-104.998, -104.502]`, `2.00 mm` clearance, 0 coincident top faces)
3. `python3 pipeline/blender/gallery/recipes/r44b_maps.py` -> produces 44B `pillar_*` (overlapping flame-shaped cap petals), `beam_*` (dark shadowed stone), `floor_*` (5x9 courses/v, crisp dark crevices, compact pale sand, restrained glints), and `sand_*` (isotropic granular sand, zero parallel ripples).
   - RNG seeds: `101, 102, 103` (pillar), `201, 202` (beam), `301, 302, 303` (floor), `411, 412, 413` (sand).

## Honest Dependency Audit
- Exact reproduction of `floor.glb` (91,980 tris) and `sand.glb` (80,580 tris) depends on the subdivided topology already committed on `agent/gallery-weathering-r20` (created by `r41b_geom.py`, included here, and `uv1`-fixed by `r42b_fix_uv1.py`, included here).
- Exact reproduction of `wall_side_albedo.png` in `r43b_maps.py` depends on the prior `wall_side_albedo.png` mural texture in git history; it is not synthesized from scratch.
- Baked lightmap packs (`pack_0..3.png`, `lightmaps.json`) are untouched repository assets and are not re-baked by these scripts.
