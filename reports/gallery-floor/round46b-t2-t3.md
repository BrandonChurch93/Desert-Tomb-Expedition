# Gallery Round 46B — Heartbeat #2 (Isolation + Trial 2 + Trial 3)

- **Time**: 11:37 PM MST (Sunday, Dec 6, 2026)
- **Branch**: `agent/gallery-r46b-floor-sand` (branched from `origin/main` `48221df3`; beams already installed, limestone sill kept separate on `agent/gallery-r45b-sill` @ `4a662be0`, pillars/arches/murals untouched)
- **Trial commits preserved**:
  - Trial 1 (failed — preserved): `9bf3c23b` (`agent/gallery-r46b-proofs-t1` @ `19a94328`)
  - Trial 2: `f9c8acac` (`agent/gallery-r46b-proofs-t2-t3` @ `cec6d082`)
  - Trial 3: `e80cd9e1` (`agent/gallery-r46b-proofs-t2-t3` @ `cec6d082`)

## Root Cause Isolation of Black Wedges Beneath Near Plinths

Independent same-camera (`gallery.look`) isolation tests (`1280x720`, rough tier, pushed on `agent/gallery-r46b-proofs-t2-t3` @ `cec6d082`):
- `r46b_iso_floor_only.png` (Trial 2 `floor.glb` + untouched `origin/main` `sand.glb`): **ZERO black wedges** on either side of the aisle.
- `r46b_iso_sand_t1_only.png` (untouched `origin/main` `floor.glb` + Trial 1 `sand.glb`): **reproduces BOTH black wedges** beneath the near plinths.
- **Exact cause**: Neither coverage gaps nor backface winding (`mean nrm Y = 0.983`). The baked lightmaps (`public/assets/gallery/lightmaps/pack_0..3.png`) inside `sand`'s `lightmapRect [0.002, 0.002, 0.064875, 0.505729]` only have baked illumination on `origin/main`'s 3 wavy sand UV1 islands; 30–56% of that rectangle is unbaked `[0,0,0]` black. Any `sand.glb` vertex whose `UV1` steps outside `origin/main`'s lit island texels — or sits right on the boundary where bilinear filtering blends with `[0,0,0]` — renders pitch black.

## Visual Critique of Trial 3 (`e80cd9e1`) vs `LOOK`

1. **Large plinth black wedges eliminated**: Projecting `sand.glb` `UV1` onto `origin/main`'s baked sand islands removed the large Trial 1 plinth wedges (`near-black <12` in left/right plinth zones dropped to `0.02% / 0.04%`, matching `origin/main` `0.01% / 0.01%`).
2. **Remaining defect #1 (thin dark sand-toe crescent)**: A narrow black lip still appears along the inner sand-to-floor toe (most visible on the left mid-bay near the rubble and foreground left plinth) because projecting onto `origin/main`'s raw island boundary vertices still samples dark border texels via bilinear filtering. **Trial 4 fix**: project `sand.glb` `UV1` strictly onto `origin/main` island vertices whose 3x3 lightmap neighborhood is strictly lit (`min luma > 25`), eliminating 100% of dark-edge bleed.
3. **Remaining defect #2 (center slab warmth/redness vs `LOOK`)**: Even with cool-neutral `floor_albedo.png` (`mean RGB = [147, 147, 141]`), the warm orange 6-torch lighting (`R:G:B` ~ `2.2:1.56:1.0`) makes Trial 3 center slabs render at `RGB [183.9, 128.7, 82.5]` (`R/G = 1.428`, `R/B = 2.229`), still noticeably warmer/redder than `LOOK` (`RGB [125.4, 106.1, 92.6]`, `R/G = 1.182`, `R/B = 1.354`). **Trial 4 fix**: counter-tint `floor_albedo.png` (and `sand_albedo.png`) cooler slate-taupe (lower R, higher B) so the lit render lands directly on `LOOK`'s dusty pale limestone without touching lighting or pillars.

## Live Route Geometry & Draw Counts (`gallery.look`)

- **Architecture-only (`node tools/gallery-architecture-inventory.mjs`)**: `147,584` placed triangles across `70` placements (limit `200,000`; `floor.glb` = `32,768` tris, `sand.glb` = `29,568` tris).
- **Total visible live route (`still('gallery.look')`, film tier `2720x1530`, 16 samples)**:
  - `trianglesASample`: **`1,212,262`**
  - `drawCallsASample`: **`253`** (`drawCalls`: `9,069` total across 16 samples + post/shadow passes)
- Rough-tier (`1280x720`) paired whole-scene measurement (`origin/main` `48221df3` vs Trial 4) will be captured and reported next.

## Immutable Proof Branches

- `agent/gallery-r46b-proofs-t1` @ `19a94328`: baseline `48221df3`, Trial 1 (`9bf3c23b`, failed), crops, `MANIFEST.txt`.
- `agent/gallery-r46b-proofs-t2-t3` @ `cec6d082`: Trial 2 (`f9c8acac`), floor-only & sand-only isolation renders, Trial 3 (`e80cd9e1`), native floor crops, unmarked side-by-side comparisons, `MANIFEST.txt`.
