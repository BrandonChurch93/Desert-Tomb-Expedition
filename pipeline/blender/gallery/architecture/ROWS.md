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
| `public/assets/gallery/architecture/*.glb` | thirteen part meshes, each with `UVMap` and `LightmapUV` | `build_hall.py --export` |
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
- The cobwebs (part `cobweb`, ten pillars): a sheet with alpha, drawn see-through from both sides. It has no rectangle
  of its own in the baked light and takes no part in the bake: each reads its pillar's rectangle (`lightFrom`).
- The light in the world: one sheet a torch (RGBM pow4, 1024 x 1024, Cycles, 96 samples, 4 diffuse bounces; light
  (1, 0.60, 0.27), 260 W, cut at 14.5 m with the window of the world's own torch lights). The world sums the sheets of
  the torches that burn into one half-float sheet, read on the second UV set into the irradiance and, as a small share,
  into the indirect specular term. A torch's sheet is fetched when the torch is first lit.
  The sheets hold the bake's flame colour; the loader weighs their channels by (1.0, 1.15, 1.45), which is the same
  as a bake with a paler flame of (1.0, 0.69, 0.39), since the bake is linear in the light's colour. Gain on the
  sheets 1.25. Both were set beside `LOOK`: with the bake's own colour and a gain of 2.2 the floor read orange and the
  hall flat and bright.
- The torch's own body holds its baked light at 1.5 (linear, hue kept): a hand from the flame the sheet holds the
  bake's clamp of 40, and the bronze bowl burned out to white. No other part is capped.
- The stills: `npm run still` builds `dist/` again only when `src/`, the config or the layout changes. After a change
  of a map or a model alone, delete `dist/build-record.json` (git ignores `dist/`) before the still.
- Set beside `LOOK` in the world, in the maps: the bell is painted along its surface up to the gold lip; the gold is
  deeper, with a few large soft clouds of duller leaf; the side walls' paint is duskier (less pure, the gold leaf kept); the beams' underside is dark
  stone; the ceiling's blue is deeper, (22, 42, 118) for (30, 50, 150); the sand drifts are deeper at the walls (0.26 to 0.53 m) and reach to 2.0 m from them.
- What the gold reflects: the scene sets no environment, so the loader takes one picture of the hall all round (a
  cube, 128 px a face) from the aisle at `[0, -1.85, -80.85]`, blurs it by roughness (PMREM) and gives it to the hall's
  materials as their mirror picture, weighted at each spot by the baked light there (a pillar in the dark does not
  shine with it). It is taken again when the set of burning torches changes. Its spread light is not used.
- The live lights of the fixed torches (PointLight distance 14.5 in the staging, 16.0 at the first bay's flame) give
  the hall's parts their glint only; their spread light is in the sheets. The first bay's flame of 34.0 is scaled to
  3.2 for that glint. Any other live light (the carried torch, distance 11.5) lights the hall in full.
- Hidden with the staging, and not mine: the surround of the door from the key room (two jambs, a lintel and a strip
  of trim at z -70.32) is merged into the staging meshes `gallery_carved_beams_and_doorways` and `gallery_gilded_trim`,
  which carry the staging's beams and pillar trim and are hidden whole. The wall at z -70.2 itself is not touched.
- Differs from the brief or the layout: the wall's face is made 5.5 m high (the rest lies behind the beam); the pillar's
  foot disc is 1.32 m and its bell rim 1.68 m across (the layout has a 0.9 m cylinder), and the bell enters the wall by
  0.39 m; the torch's bowl is 0.33 m across (layout box 0.15); the beams have their underside and inner face only; the
  maps are painted in the parts' own UVs by `paint_maps.py` and not baked by Cycles from materials; the pillar's base
  band is painted to 1.60 m (the pictured pillars are taller than the layout's 5.5 m, and the plinth hides 0.70 m).
