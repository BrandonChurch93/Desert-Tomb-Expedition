# Gallery of Kings: the near end wall (`end_wall_south`) - how it is made

Unit: Gallery Hall, branch `quality3/hall`. Written Dec 11, 2026 (Mountain Time). Status: in work.

This is the recipe for the wall that closes the hall's near end round the doorway from the Key Room. It covers the
kept trials on the wall:

| Trial | Commit | What |
| --- | --- | --- |
| 1 | `f1b2b3f4b988292078436d7837c1489adf4d48d6` | the wall itself (50 triangles), its baked torch light, its placing |
| 2 | `6fac7e343ec5ec4a42bb2653d8775956a3c65017` | the panel over the door stands 0.075 m proud (54 triangles), light baked again |
| 15 | the commit that carries this line | the baked torch light pools round the doorway (step 5 below); glb, placing and triangles as before |

Looks only. No collision, layout, route, timing, sound or camera file is touched by any step.

## What the part is (MEASURED from the files)

- File: `public/assets/gallery/architecture/end_wall_south.glb`, 5,880 bytes, 108 vertices, 54 triangles,
  sha256 `5d154be8376966e54c04bfa91db9e4b7c6447f07bbb44a1a7382f9b0469bc712`.
- Placing (`placement.json`): position `[0, -3.5, -70.32]`, `turnYDeg` 180, so local z = -(world z + 70.32).
- Paint: none of its own. `mapsOf: wall_side` - it wears the side walls' three maps. No new texture.
- Light: the sixteen wall torches, baked into rectangle `[0.55, 0.25, 0.30, 0.19168]` of `lightmaps/pack_0..3.png`
  (30 texels a metre). That rectangle was empty before trial 1.
- Shape, in world terms: painted wall at z -70.25; jambs x +-0.5..0.9 at z -70.32; panel over the door
  x +-0.9, y -1.495..+0.65 at z -70.395; reveals back to the Key Room's shell at z -70.0; opening 1.0 x 2.005 m.
- Clear of the drawn door slab `hero_door_keyroom_exit` (z -70.362..-70.098): 33 mm before its front face, 150 mm over
  its raised top, 5 mm from its top and bottom planes. No face shares a plane with the slab or the Key Room shell.
- No sill: the doorway already has a drawn threshold (`corridors_portals_minor`), which is not the hall's.

## The scripts (`pipeline/blender/gallery_hall/`)

| Script | Runs under | Does |
| --- | --- | --- |
| `make_end_wall_south.py` | python3 + numpy | writes the glb and, beside it, `OUT.glb.surfaces.json` (the surface of each triangle) |
| `bake_end_wall_south.py` | Blender 4.5 (`-b --python`) | bakes each torch's light on the wall, the hall as it stands in `public/` standing by as the room; writes one `.npy` sheet a torch |
| `write_end_wall_south_light.py` | python3 + numpy + Pillow | cleans the sixteen sheets surface by surface and writes them into the rectangle of the four packs |
| `place_end_wall_south.py` | python3 | copies glb and packs into `public/`, enters part and placing in `placement.json`, names the part in `loader.ts` |
| `shade_end_wall_south_light.py` | python3 + numpy + Pillow | trial 15: scales the wall's front chart in the four packs by one field (pool of light round the doorway, contact shade beside the pier, dim foot, corners and head, uneven plaster) |

## Steps (from the repo's root)

```sh
G=pipeline/blender/gallery_hall
W=/dev/shm/q3            # scratch in memory: nothing below needs space on the disk

# 1. the wall. --hood = as committed (trial 2); without it = trial 1.
python3 $G/make_end_wall_south.py $W/end_wall_south.glb --hood

# 2. the torches' light on it. About 38 s a torch on 4 threads, 16 torches: about 10 minutes.
.tools/blender-4.5.17-linux-x64/blender -b --python $G/bake_end_wall_south.py -- \
  --placement public/assets/gallery/architecture/placement.json --out $W/raw \
  --res 1024 --samples 512 --threads 4 --torches all --only end_wall_south \
  --glbs "{\"end_wall_south\": \"$W/end_wall_south.glb\"}"

# 3. into the packs. PACKS_IN = the four sheets with the rectangle still empty (as at 1e771565).
mkdir -p $W/packs_in
for i in 0 1 2 3; do
  git show 1e77156519f58935c8a886fdf7c6b0f8b4da2170:public/assets/gallery/architecture/lightmaps/pack_$i.png > $W/packs_in/pack_$i.png
done
python3 $G/write_end_wall_south_light.py $W/raw $W/packs_in $W/packs 0.55,0.25,0.30,0.19168 $W/end_wall_south.glb 2.0

# 4. into the tree, then the inventory.
python3 $G/place_end_wall_south.py $W/packs $W/end_wall_south.glb 54
node tools/gallery-architecture-inventory.mjs --write

# 5. trial 15: the pool of light round the doorway. ONCE, on the packs of step 3 (= the packs as at 523077d0);
#    a second run on its own output would shade twice. Then the four sheets into the tree and the inventory again.
python3 $G/shade_end_wall_south_light.py $W/packs $W/packs_shaded
for i in 0 1 2 3; do cp $W/packs_shaded/pack_$i.png public/assets/gallery/architecture/lightmaps/pack_$i.png; done
node tools/gallery-architecture-inventory.mjs --write
```

Never run step 2 while a browser job or the tests run.

On a tree that has no `end_wall_south` yet (before trial 1), step 2 takes a placement file that already holds the part
and its placing; a copy of `placement.json` with the two entries of step 4 added serves.

## What was checked, and how

MEASURED on Dec 11, from this folder's scripts:

- Step 1 with `--hood` gives a file byte for byte equal to the committed glb (sha256 above). Without `--hood` it gives
  the glb of trial 1 (sha256 `ae3426e1422506699deeef84fa757bc423a0c230e8d56d1a8732f7bf82fc98c7`, 5,520 bytes,
  50 triangles), equal to the file at `f1b2b3f4`.
- Step 3, fed the raw sheets of the bake the commit came from, gives four packs byte for byte equal to the committed
  ones (sha256 begin `86ab9ef6fe3a7e86a5fd`, `cac6d039a43e33052f5a`, `a404f3acba2e14365743`, `a7c7af479a756b2a78d1`).
  The script itself refuses to run unless the rectangle is empty in the packs it is given, and asserts that no texel
  outside the rectangle and its margin changes.
- Step 4 run on the committed tree changes no tracked file.
- Lightmap, trial 2 against trial 1: texels changed per sheet 16,987 / 16,509 / 15,301 / 9,829; past the rectangle plus
  the 2-texel sampler margin: 0. Trial 1 against the base: 948 texels a sheet lie in that margin outside the exact
  rectangle (they were empty; nearest other content 78.7 texels away).

- Step 5 (Dec 12), fed the four packs as at `523077d0fdcf8b987d24173cd2b36625150cf567`, gives the four committed
  packs byte for byte (sha256 begin `bc7dd6fb1473abf6bca3`, `75045f3bce7a286ef176`, `c1f3b0f8f3d682e3cf40`,
  `c89b7bc54b00ad919b3f`). Texels changed per sheet 51,806 / 51,712 / 51,554 / 51,293, all inside the window of the
  front chart and its margin (columns 560..830, rows 569..771); outside it 0 (the script asserts this). The field runs
  from 0.116 to 7.976 (mean 1.553); the greatest channel in the window goes 105 -> 175 of 255. The reveals, the thin
  sides and the PNGs' side chunks keep their bytes. Report: `reports/gallery/q3-trial15-end-wall-light-pool.md`.

STATED, not measured:

- Step 2 was run from its earlier place in the builder's scratch. The file here differs from that one only in its
  header text and in the one line that finds the repo's root (it now derives it from the script's own place instead
  of a fixed path). It has NOT been run again from this folder.
- The look: see the pictures on branch `pictures/hall` (`pictures/hall/t01-end-wall-gallery-back-rough.jpg`,
  `pictures/hall/t02-door-hood-gallery-back-rough.jpg`). Only the judge's score counts.

UNKNOWN: whether a fresh bake (step 2) gives bit-equal sheets, on this machine or another. The check of step 3 above
used the raw sheets kept from the bake the commit came from.

## Cost (MEASURED, software renderer, 1280x720 rough, medians of 15 draws, one page, off / on / off / on / off)

| View | Trial 1: wall hidden -> shown | Trial 2: panel flush -> proud |
| --- | --- | --- |
| judge view `gallery-back-rough` | +1.4 % | +0.1 % |
| walking, near the door | +17.1 % | +0.6 % |
| walking, mid hall | +3.3 % | +0.8 % |

Trial 1's cost at the two walking views was accepted once by the lead (ruling C, Dec 11, 2:36 AM) with a win-back
trial owed; that trial is not yet made.

## Not in this recipe

- `ASSETS.md` has no row for the file yet: that row waits for integration and is the lead's to add.
- `src/parts/register.ts` has no `end_wall_south` entry (not the hall's file); gate and tests pass without it.
