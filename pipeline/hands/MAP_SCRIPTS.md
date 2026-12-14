# Hands — Map Generation Scripts (Rule 56)

This document maps each shipping PBR texture of the built `hands` parts in `parts/PARTS.json` to its committed non-`bpy` script and records the pixel-identity reproduce check (`--check`, 0 differing pixels against `a760263d`).

## Committed Scripts

- `pipeline/hands/bake_torch_maps.py`: Offline Trial 35 burlap weave pass (`torch_albedo.png`, `torch_normal.png`, `torch_orm.png`) from git ref `a8848e89` + `public/assets/tools/torch/torch.glb`. Plain numpy/PIL (no Blender/`bpy`).
- `pipeline/hands/bake_prybar_maps.py`: Offline Trial 34 forged hammered iron and scraped steel pass (`prybar_albedo.png`, `prybar_normal.png`, `prybar_orm.png`) from git ref `f1bc5d8b` + `public/assets/tools/prybar/prybar.glb`. Plain numpy/PIL (no Blender/`bpy`).
- `pipeline/hands/bake_disc_maps.py`: Offline lossless PNG pass and pixel-identity verifier (`disc_albedo.png`, `disc_normal.png`, `disc_orm.png`) from committed base bake `c51b3389`. Plain numpy/PIL (no Blender/`bpy`).
- `pipeline/rstop1/retune_hands_maps.py`: Already-committed Review Stop 1 island-bleed, AO lift, and crease pass on `hands_{albedo,normal,orm}.png`. Plain numpy/scipy/PIL (no Blender/`bpy`).
- `pipeline/hands/bake_hands_nails_maps.py`: Offline Trial 33 fingernail catchlights and fingertip contact AO pass (`hands_albedo.png`, `hands_orm.png`) from git ref `153f6620`. Plain numpy/PIL (no Blender/`bpy`).

## Reproduce Check (`--check`, MEASURED Dec 14, 2026)

| Part ID | Output file | Script | Base ref | Differing pixels |
|---|---|---|---|---:|
| `hands.in-the-hand-torch` | `public/assets/tools/torch/maps/torch_albedo.png` | `pipeline/hands/bake_torch_maps.py` | `a8848e89` | 0 |
| `hands.in-the-hand-torch` | `public/assets/tools/torch/maps/torch_normal.png` | `pipeline/hands/bake_torch_maps.py` | `a8848e89` | 0 |
| `hands.in-the-hand-torch` | `public/assets/tools/torch/maps/torch_orm.png` | `pipeline/hands/bake_torch_maps.py` | `a8848e89` | 0 |
| `hands.in-the-hand-pry-bar` | `public/assets/tools/prybar/maps/prybar_albedo.png` | `pipeline/hands/bake_prybar_maps.py` | `f1bc5d8b` | 0 |
| `hands.in-the-hand-pry-bar` | `public/assets/tools/prybar/maps/prybar_normal.png` | `pipeline/hands/bake_prybar_maps.py` | `f1bc5d8b` | 0 |
| `hands.in-the-hand-pry-bar` | `public/assets/tools/prybar/maps/prybar_orm.png` | `pipeline/hands/bake_prybar_maps.py` | `f1bc5d8b` | 0 |
| `hands.in-the-hand-bronze-sun-disc` | `public/assets/tools/disc/maps/disc_albedo.png` | `pipeline/hands/bake_disc_maps.py` | `c51b3389` | 0 |
| `hands.in-the-hand-bronze-sun-disc` | `public/assets/tools/disc/maps/disc_normal.png` | `pipeline/hands/bake_disc_maps.py` | `c51b3389` | 0 |
| `hands.in-the-hand-bronze-sun-disc` | `public/assets/tools/disc/maps/disc_orm.png` | `pipeline/hands/bake_disc_maps.py` | `c51b3389` | 0 |
| `hands.walker-hands` | `public/assets/hands/hands_albedo.png` | `pipeline/rstop1/retune_hands_maps.py` + `pipeline/hands/bake_hands_nails_maps.py` | `153f6620` | 0 |
| `hands.walker-hands` | `public/assets/hands/hands_orm.png` | `pipeline/rstop1/retune_hands_maps.py` + `pipeline/hands/bake_hands_nails_maps.py` | `153f6620` | 0 |

## Sources Held Outside (Why Base Blender/MPFB2 Bakes Cannot Have Committed `bpy` Scripts)

- `hands.walker-hands` (`hand_left.glb`, `hand_right.glb`, and the initial 2048px MPFB2 Cycles bakes `hands_{albedo,normal,orm}.png` prior to `retune_hands_maps.py` and Trial 33): generated in Blender + MPFB2 (`agent/hands-mpfb`, `agent/hands-look`). Standing rule 7 forbids committing any file that imports `bpy`, Blender/MPFB2 are not installed in this sandbox, and the original `.blend` / MPFB2 human-asset pack is held outside the repo.
- `hands.in-the-hand-torch`, `hands.in-the-hand-pry-bar`, `hands.in-the-hand-bronze-sun-disc`: initial GLB exports and first-pass Cycles PBR bakes (`pipeline/blender/tools/` on `agent/tools-blender`) are likewise held outside the repo for the same `bpy` restriction; the sun disc had no later numpy pass beyond lossless PNG recompression (`ae337aee`).

## Follow-Up Wiring After Join 488 Lands

- Once `origin/candidate/hands-stack-485` (`75a6277f`) is in the join, `tools/build-playable-hand-maps.py` is in the repo to generate `hands_{albedo,normal,orm}_playable.png` from `hands_{albedo,normal,orm}.png` and can be appended to `hands.walker-hands` `script`.
- Once `origin/candidate/shared-flame-maps-486` (`f2f36282`) and `origin/candidate/hands-flame-maps-486` (`b3ed24af`) are in the join, `pipeline/shared/bake_flame_maps.py` can be wired for the carried torch flame maps.
