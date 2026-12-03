# Rows for the lead: the hall of the Gallery of Kings (Area 7), architecture

Branch `agent/gallery-architecture`. The hall is in work; the lead says what stands.

## Route

- Every part: `mesh` (built in Blender 4.5 by script, exported as `.glb`). The wall torches: `mesh-with-fire`
  (the flame is the world's; each torch's light is a sheet of baked light of its own that the world turns on).
- Parts that repeat are one mesh and one set of maps, placed by `placement.json` (made from `world/layout.json`).

## Rows for `ASSETS.md`: outside files

No new outside file. The maps start from four CC0 sets that already lie in the repo and already have their rows
(`ASSETS.md`, lines 370 to 373 on this branch):

| File in the repo | Source | Version | Licence | Used here for |
|---|---|---|---|---|
| `pipeline/blender/look/sources/coast_sand_01/` | https://polyhaven.com/a/coast_sand_01 | 1K PNG (diff, nor_gl, rough, disp) | CC0 | grain of the plinth stone, floor slabs, beams, sand, ceiling plaster |
| `pipeline/blender/look/sources/blue_plaster_weathered/` | https://polyhaven.com/a/blue_plaster_weathered | 1K PNG | CC0 | plaster of the side walls and the end wall |
| `pipeline/blender/look/sources/metal_plate_02/` | https://polyhaven.com/a/metal_plate_02 | 1K PNG | CC0 | bronze and iron of the torch and of the holder |
| `pipeline/blender/look/sources/green_metal_rust/` | https://polyhaven.com/a/green_metal_rust | 1K PNG | CC0 | verdigris on the bronze |

`old_sandstone_02` and `large_sandstone_blocks_01` are not read by these scripts.

## Rows for `ASSETS.md`: generated pictures

No new generated picture. One sheet that already lies in the repo is read, untouched:

| File | Recipe | Used here for |
|---|---|---|
| `pipeline/blender/look/generated/wall_left_bay1_painting_gen.png` | `pipeline/blender/look/generated/RECIPE.md`, part 3 | the painted figure of the side walls, cut from its blue field, set twice a bay (the second mirrored) |

Everything else on the maps (pillar bands, chevrons and leaves, stars, wall bands, frieze, slabs, cracks, soot) is painted
by `paint_maps.py` from numbers, with the fixed seed 1922. No words that can be read.

## Rows for `ASSETS.md`: what this branch makes

| Path | What | Made by |
|---|---|---|
| `public/assets/gallery/architecture/*.glb` | twelve part meshes, each with `UVMap` and `LightmapUV` | `build_hall.py --export` |
| `public/assets/gallery/architecture/placement.json` | every placing with its rectangle in the sheet of baked light | `build_hall.py --export` |
| `public/assets/gallery/architecture/maps/<part>_{albedo,normal,orm}.png` | maps in the parts' own UVs (orm: R occlusion, G roughness, B metal) | `paint_maps.py` |
| `public/assets/gallery/architecture/lightmaps/torch_<side>_<n>.png`, `lightmaps.json` | one sheet of baked light a torch, RGBM pow4 as the first bay's `rgbm.ts` | `bake_lightmaps.py` |
| `public/assets/gallery/architecture/manifest.json` | bytes and sha256 of every file above | `make_manifest.py` |

## Rows for `CREDITS.md`

Nothing new: the four Poly Haven sets and the generated wall sheet are credited there already (lines 9 to 12 and 18).

## The commands that make the hall again, from a clean clone

```
B=.tools/blender-4.5.17-linux-x64/blender        # Blender 4.5 LTS; python3 with numpy, Pillow, opencv-python
export PYTHONDONTWRITEBYTECODE=1
python3 pipeline/blender/gallery/architecture/measure.py                                  # step 1: measure.json, measure_table.md
$B -b --python pipeline/blender/gallery/architecture/build_hall.py -- --table --export    # meshes, placement.json, built_table.md
python3 pipeline/blender/gallery/architecture/paint_maps.py                               # maps
$B -b --python pipeline/blender/gallery/architecture/bake_lightmaps.py -- --torches look  # the six torches LOOK has lit
$B -b --python pipeline/blender/gallery/architecture/bake_lightmaps.py -- --torches all   # the other ten (keeps the six)
python3 pipeline/blender/gallery/architecture/make_manifest.py
$B -b --python pipeline/blender/gallery/architecture/measure_bell.py                      # rim to shaft through LOOK's camera
$B -b --python pipeline/blender/gallery/architecture/build_hall.py -- --clay out/work/arch/clay.png   # clay still, not committed
npm run still -- --view gallery.look --tier film --scene blockout
npm run still -- --view gallery.test --tier film --scene blockout
```

After `build_hall.py --export` the rectangles of baked light may move: bake every sheet again.

## Notes the lead may want in the parts' rows

- The wall holder for the walker's own torch: one, iron, on the left wall near the door from the key room, at
  `[-4.4, -2.15, -72.0]` (part `torch_holder`, placing "Wall holder for the carried torch"). None is pictured.
- The broken plinth at left 3 (part `plinth_broken`, centre `[-3.45, -3.15, -82.4]`): its flat top stays at y -2.80 from
  x -4.25 (wall side) to the break line, which runs between x -3.35 and x -3.13, over the full 1.2 m along the hall
  (z -83.0 to -81.8). That is 0.90 to 1.12 m of top across the hall, of the whole plinth's 1.6 m. From the line the
  rough face falls to the floor between x -2.87 and x -2.65; five pieces of rubble lie on the aisle side.
- The world side: `src/world/gallery/architecture/loader.ts` draws one instanced mesh a part; `hideStaging.ts` hides the
  hall's staging in code and the first bay's five parts of architecture without deleting them. The wiring in
  `src/world/gallery/index.ts` stands in lines marked `// architecture`.
- No king is in the bake of the light: no king casts a baked shadow on the hall, and none bounces light.
