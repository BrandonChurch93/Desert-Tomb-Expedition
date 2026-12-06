# Gallery R60B — First Right-Hand Base Angular Cut Diagnosis & Near-Base Correction

## Branch & Scope
- Code branch: `agent/gallery-r60b-right-base-cut` (branched off `agent/gallery-r58b-combined`, independent of `agent/gallery-r59b-distance-opt`; R59B distance trial and its `too_cheap` failure remain 100% untouched).
- Proof branch: `agent/gallery-r60b-proofs` (originals retained under `r60b/originals/` so any failed attachment does not require re-rendering).
- Edited files (3 files only):
  - `src/world/gallery/architecture/nearBaseContact.ts`
  - `src/world/gallery/architecture/loader.ts`
  - `src/world/gallery/architecture/nearBaseContact.test.ts`
- Untouched: kings, lights, renderer, cross-room culling, burial unit, `film` tier, Bays 2–8, and all prior branches (`R55B`–`R59B`).

## Exact Source Mesh / Edge & Floor Intersection Diagnosis
1. **On `main`**:
   - `Plinth, right 1` (`plinth.glb`, local bbox `x=[-0.8, 0.8], y=[-0.35, 0.35], z=[-0.6, 0.6]`) is placed at `[3.45, -3.15, -75.4]` with `turnYDeg = 180` (world bbox `x=[2.65, 4.25], y=[-3.50, -2.80], z=[-76.00, -74.80]`).
   - Its sharp vertical front-aisle corner edge `(2.65, y, -74.80)` drops into `sand.glb`'s deepest local trough (`y = -3.4617` at nearest vertex `(2.583, -74.61)`, `y = -3.3852` at `(2.65, -74.80)` — only `11.5 cm` above floor `y = -3.50`), while `sand.glb` rises steeply along both adjacent faces (`-3.2231` at `(2.65, -75.55)` and `-3.1147` at `(4.25, -74.80)`), exposing a sharp downward-pointing V-cut.
2. **On `R58B`** (two compounding bugs):
   - **`turnYDeg = 180` rotation bug**: `buildWornNearPlinthGeometry` computed world coordinates and `isWallSide`/`onFront`/`onAisle` in unrotated local coordinates before `buildMergedAllPlinthsGeometry` rotated Right 1 by `180°` around Y — moving all of Right 1's lower-stone wear onto the hidden wall (`x = 4.25`) and rear (`z = -76.00`) faces, leaving the visible front (`z = -74.80`) and aisle (`x = 2.65`) faces 100% unworn.
   - **`arch_sand` `depthWrite = false` overdraw seam**: `applySandEdgeFeather` (`loader.ts`) sets `material.transparent = true` and `material.depthWrite = false` on `arch_sand`. Appending separate sand-tongue overlay patches (`R1`–`R3`, `L1`–`L3`) with `-0.018 m` tucked-below skirts caused the tucked skirts to overdraw right on top of `sand.glb` (which never wrote depth), creating the sharp dark curved cut directly in front of Right 1's corner on `passing_right` and `side_right`.

## Single Near-Base Correction (`R60B v2`)
- **Fixed `turnYDeg = 180` in `buildWornNearPlinthGeometry`**: rotate local `(v.x, v.z)` into world-oriented `(rx, rz)` for `sandSampler`, face selection, chips, and subtle front-aisle corner softening, then rotate the inward normal back into local space.
- **Replaced overlay tongue patches with in-place single-surface Bay 1 sand deformation (`buildDeformedBay1SandGeometry`)**: deforms `sand.glb`'s own Bay 1 vertices directly (`wz in [-76.4, -73.6], |wx| >= 1.95`), filling Right 1's deep `(2.583, -74.61)` / `(2.65, -74.80)` trough smoothly while keeping the feathered flagstone lip (`|wx| <= 2.12`) and Bays 2–8 (`wz < -76.4`) bit-identical (`0.0` delta).
- **Geometry cost**: `831,650` tris (`-384` tris vs R58B's `832,034`, `-307,074` vs `main`'s `1,138,724`), `251` draw calls (`+0` calls).

## Perceptual Assessment (Honest)
- **Perceptibly better**:
  - The sharp dark curved overdraw seam in front of Right 1's corner (and Left 1's base) on `R58B` is 100% gone across `passing_right`, `side_right`, `passing_left`, `entry_walk`, `gallery_look_rough`, and the native-speed silent walk MP4.
  - Right 1's front-aisle trough now settles smoothly into a continuous, natural wind-swept sand drift with zero collar/ring look and zero hard edge on the flagstones, matching `Look-Pick.png` much more closely.
  - Right 1's visible front and aisle lower stone edges now carry subtle organic wear instead of razor-straight CAD edges.
- **Where it is still off**:
  - On `passing_right` and `side_right`, Right 1's vertical chamfered stone corner `(2.65, y, -74.80)` still shows a mild inverted-V point where the low-poly plinth meets `sand.glb`'s coarse `0.49 m` Z grid (`-74.61` to `-75.10`), because lifting the drift higher without local sand subdivision produces a bulbous faceted shelf (proved by the `riseScale = 3.2` failed trial).
  - A faint crescent contour line in `sand.glb` between Right 1 and Right 2 near the flagstones remains — verified identical on `main` (`installed_passing_right`, `installed_side_right`), caused by `applySandEdgeFeather`'s inner-lip slide (`loader.ts` lines 272–274), not by R60B.
  - On `gallery_look_rough` vs `Look-Pick.png`, Right 1's stone face reads slightly brighter and slightly less deeply sunk than the painted Look Pick.

## Controls & Verification
- **Unit tests**: 14 test files / 70 tests passed (including new `turnYDeg = 180` Right 1 wear test and `buildDeformedBay1SandGeometry` Bay 2–8 / flagstone lip invariance test); `npm run typecheck` and `npm run build` clean.
- **`film` control**: `gallery_look_film` = `1,138,724` tris, `251` calls; `mean_abs = 0.000014` vs R58B/`main` film.
- **Live `rough -> film -> rough` switch**: `831,650 -> 1,138,724 -> 831,650` tris (`251` calls); `switched_film` diff `0.000014`, `switched_back_rough` vs initial `mean_abs = 0.000000`.
- **Far-bay control (`control_bay2_far`)**: `mean_abs = 0.005673`, `pct_gt_5 = 0.0001%` vs R58B.
- **Failed trial control (`riseScale = 3.2`)**: retained in `r60b/failures/`; creates a faceted bulging sand pillow and shelf in front of Right 1 (`passing_right` diff `1.436`, `side_right` diff `1.720`), proving why the bounded `riseScale = 1.0` fill is necessary.
- **Native-speed silent pass**: `r60b/motion/r60b_pass_turn_lookback_silent.mp4` (`960×540 @ 18 fps`, `5.0 s`, `1.99 MB`, `audio: 0 KiB`), walking at 1.65 m eye height from standing entry, passing Right 1, passing Left 1, turning freely in Bay 2, and looking back at both Bay 1 bases.
