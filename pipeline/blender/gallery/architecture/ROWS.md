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
| `public/assets/gallery/architecture/lightmaps/pack_<0..3>.png`, `lightmaps.json` | baked light, four torches to a sheet, one channel a torch (`packed4_pow4`) | `bake_lightmaps.py` |
| `public/assets/gallery/architecture/king1/fires_<side><n>_king1.{png,json}`, `sheets.json` | King 1's own baked light, one sheet a torch that reaches him, RGBM pow4 as the first bay's | `bake_lightmaps.py`, `make_manifest.py` |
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
- The kings in the bake of the light (follow-up 3): King 1 stands in it as his own model, the first bay's
  `public/assets/gallery/bay1/king_left1.glb` at `c677056` (merged whole and unedited into this branch, commit
  `cbb1436`; 45,684 triangles, in world coordinates), and casts his shadow into every sheet. At the other fifteen
  places the layout's own solid stands (0.8 x 3.5 x 1.0 m, taken at 0.7 of its width and depth, upright, dark and
  matt): no other king's model is on this branch. King 3 leans in the world and stands upright in the bake.
- King 1's own light: for each torch whose reach (10 m) covers him, one sheet on his second UV set, in the first bay's
  form (`fires_<side><n>_king1.{png,json}`, RGBM pow 4, 1024 x 1024, top row first), under
  `public/assets/gallery/architecture/king1/`, with `sheets.json` as their list. Five torches reach him: left 2
  (1.44 m, range 5.72), left 3 (4.94 m, 0.54), left 4 (8.44 m, 0.18), right 2 (6.94 m, 0.40), right 3 (8.39 m, 0.32).
  The hall stands round him in that bake, so the pillars shadow him. In this branch's stills `loader.ts`
  (`adoptFigure`) sums those sheets for the torches that burn and binds them into his material like the hall's.
- The cobwebs (part `cobweb`, ten pillars): a sheet with alpha, drawn see-through from both sides. It has no rectangle
  of its own in the baked light and takes no part in the bake: each reads its pillar's rectangle (`lightFrom`).
- The sheets since follow-up 3: four torches to a sheet, one channel a torch (`lightmaps/pack_<0..3>.png`,
  `encoding: packed4_pow4`): light = flame colour of the bake x range (12) x (channel / 255)^4, dithered by half a
  step so that the dark holds no bands. The number kept is the sheet as a multiple of the flame's colour (least
  squares): the colour that bounced light took from a wall is given up. The six torches `LOOK` has lit lie on
  `pack_0` and `pack_1`. What follows describes the rest, which is unchanged.
- The light in the world: one sheet a torch (RGBM pow4, 1024 x 1024, Cycles, 96 samples, 4 diffuse bounces; light
  (1, 0.60, 0.27), 500 W, cut at 10 m by the window (1 - (d / 10)^4)^2; every number is in the table below). The world sums the sheets of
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

## Every number of the hall's light, in one table

| number | value | where | 
|---|---|---|
| flame colour in the bake | (1.0, 0.60, 0.27), linear | `bake_lightmaps.py` `LIGHT_COLOR` |
| flame weight at run time | (1.0, 1.15, 1.45) on the sheets, so the flame reads as (1.0, 0.69, 0.39) | `loader.ts` `uArchTint` |
| torch strength in the bake | point light 500 W, radius 0.11 m, 0.08 m over the flame point | `LIGHT_W` |
| reach and falloff in the bake | inverse square times (1 - (d / 10 m)^4)^2 | `LIGHT_REACH` |
| bake | Cycles, 96 samples, 4 diffuse bounces, indirect clamp 2.5 (was 1.0: more of the floor's bounce reaches the plinth faces), 1024 x 1024 | `bake_lightmaps.py` |
| sheets | four torches to a sheet, one channel each, range 12, pow 4, dithered; King 1's own sheets RGBM pow 4, value clamp 40 | `PACK_OF`, `PACK_RANGE` |
| shadow casters in the bake | the hall's own parts; King 1's model; the other 15 king solids of the layout at 0.7 width and depth | `KING1_GLB`, `KING_BOX` |
| gain on the summed sheets into the irradiance | 1.25 | `uArchGain` |
| share of the sheets into the indirect specular | 0.3 | `uArchGlow` |
| mirror picture | cube, 128 px a face, half float, from [0, -1.85, -80.85], PMREM; `envMapIntensity` 1.6 | `ARCH_MIRROR_AT`, `mirror` |
| knee of the mirror | mirrored light times L / (L + 0.2), L the baked light at the spot | `uArchEnv` |
| cap on the torch body's own baked light | 1.5 (no other part capped) | `ARCH_TORCH_LIGHT_CAP` |
| live lights of the fixed torches | glint only; distances 14.5 and 16.0; the first bay's 34.0 scaled to 3.2 | `uArchFixed` |
| constant term | none: `iblIrradiance` is set to zero; a part no sheet lights is black | `loader.ts` |
| exposure | 1.12 (`config/look.json`, `exposure.byArea.gallery`; the lead's, not set here) | engine |

## Memory on the graphics card (by code from the files' sizes; the formats are those the loader asks for)

| what | size and format | bytes |
|---|---|---|
| 33 maps (albedo, normal, orm of 11 map sets) | RGBA8 with mips | 165,347,988 (157.7 MiB) |
| before follow-up 3: all sixteen sheets, one a torch | 16 of 1024 x 1024 RGBA8 (RGBM), no mips | 67,108,864 (64.0 MiB) |
| now: all sixteen torches, four to a sheet | 4 of 1024 x 1024 RGBA8, no mips | 16,777,216 (16.0 MiB) |
| now: the six torches of `LOOK` | 2 of those sheets | 8,388,608 (8.0 MiB) |
| King 1's own light | 5 sheets of 1024 x 1024 RGBA8 (20,971,520) and his summed sheet, RGBA16F (8,388,608) | 29,360,128 (28.0 MiB) |
| the summed sheet | 1024 x 1024 RGBA16F, no mips | 8,388,608 |
| mirror picture | cube 128 px RGBA16F (786,432) and its PMREM sheet, 384 x 512 RGBA16F (1,572,864) | 2,359,296 |
| meshes | 13 parts, 73,006 triangles placed, 475,216 bytes of glb | about 500,000 |
| before: the hall, sixteen torches lit | | about 243,700,000 (232.4 MiB) |
| now: the hall, sixteen torches lit | | about 193,400,000 (184.4 MiB) |
| now: the hall and King 1's light, sixteen lit | | about 222,700,000 (212.4 MiB) |
| now: the hall and King 1's light, six lit (`LOOK`) | | about 214,300,000 (204.4 MiB) |

Against the kit: `kit/03-METHOD.md`, What has to be true of any technique, asks that no shipped file is over
`repo.hostedFileMaxMb` (10 MB): the largest file here is `maps/floor_albedo.png`, 4,982,832 bytes. `budgets.rough`
(the Quest's, for the world) has `textureMb` 256: this hall alone took 232 MiB of it and takes 184 MiB now, 212 MiB
with King 1's light (his own three maps are the bay's and not counted). That is still too much for the headset tier.
A king's light in this form costs 28 MiB: sixteen kings so would not fit, and want the hall's packing and 512 px.
Said, not solved: the maps of the flat parts (walls, floor, ceiling, beams) at
half size would take about 60 MiB off. `budgets.site.firstLoadMb` is 25: the hall's maps are 25.4 MB on disk.

## The even light, measured (follow-up 2)

`measure_patches.py` takes 15 patches (`quality.measures.patchesPerView`) of a still at `gallery.look` and the same
patches of `LOOK`, through the layout's camera, with no line drawn on either; `patch_table.md` is its table for the
sheets of this commit. With the reach of 14.5 m the beam undersides stood at 1.75 times `LOOK`'s share, the ceiling at
2.28 and the beam past the lit torches at 8.70. A first cut to 6.5 m and 400 W (commit `fafa901`) overshot: floor
mid-hall 0.38, plinth face 0.05. The sheets of this commit have 10 m and 500 W and the king solids as shadow casters:
floor 0.85 and 0.86, beam undersides 1.17, walls 0.52 to 1.18, ceiling 2.21, beam past the lit torches 4.74. No gain
was touched.

## The gold's surface (follow-up 2)

`paint_maps.py`, `gold_layer`: hammer marks (round dimples 1.3 to 2.6 cm across), 16 dents, 46 hairline cracks, in
the normal map and the roughness; pale dust in those creases and on the upward faces of bell, rings and foot only;
between the marks the gold keeps a roughness near 0.2 and metal 1.

## Follow-up 3: surfaces

- Gold (`gold_layer`): hammer marks 1.0 to 2.2 cm across and a third as deep as before, 9 dents of 7 to 17 cm, a
  third as deep, normal strength 3.4 (was 4.2).
- Cobwebs (the lead, 08:24: finer strands, a finer alpha, a grey-brown albedo; not raised on this branch's light):
  strands of 0.8 to 1.7 px on the map (about 1 to 4 mm), the fall threads and wheels 0.5 to 1.2 px, alpha 0.50 to
  0.75 on a strand and 0.20 at most on the veil, grey-brown (0.40, 0.355, 0.30). They take their pillar's baked light
  and no other. How they read under the hall's one light is judged on the landing, not here.
- Wall figures: saturation x 1.10 and value x 1.40 before the ageing; a line of gold leaf (metal) round each whole
  figure; then worn as the wall is and more: rubbed down to 0.74 in blotches, flaked in scales to the plaster inside
  the figures, crazed, dusked by half, sooty above each torch.
- The side walls' gold stars are taken out (the lead, 08:24). They came from the brief's words (part 4: "Painted
  side wall: blue with stars and figures over red, green and gold bands") and from no `keys` picture: `LOOK` shows
  none on the walls. The blue field is blotched (0.82 to 1.42) where it was near flat.
- Ceiling: the stars' leaf worn to 0.62 of its cover (the stars, 3.6 % of the field, carried about half of the
  ceiling's light in the still). Ceiling blue (8, 13, 34), less blue, beam underside (0.245, 0.21, 0.168), plinth stone's mean (0.74, 0.715, 0.655), its
  sides darkened toward the floor by 0.10 (was 0.20). A first try at the plinth changed the tint handed to `stone`,
  which the painter overrides: it had no effect, and was found by measuring the map's mean.

## Follow-up 4: sheets after the paint, shafts, floor, sand banks

- The sixteen sheets and King 1's five were baked again after the last repaint and the last change of the sand's
  mesh, in one process (`bake_lightmaps.py -- --torches all`): sheets, meshes and paint are of one state.
- `measure_shafts.py` (with `measure_patches_lib.py`): the first pillars' shafts at six heights and the floor's and
  the sand's colour, `LOOK` against a still, through the layout's camera; its table is `shaft_table.md`.
- Pillars (`paint_pillar`): the paint is duller (saturation 0.90, value 0.94), flaked wider, thinned to a dusty film
  in blotches (up to 0.24), and sooty toward the top (up to 0.38 off above 2.6 m over the floor, full at the lip); the
  gold above the flame's height carries a soot film (albedo up to 0.22 off, roughness up to 0.16 on). The pale peak
  that `LOOK` has on the shaft over each flame is the flame's glare and the light's cap and knee, not paint.
- Floor (`paint_floor`): slabs a pale near-neutral stone (tint 0.60, 0.59, 0.58), sand pale (0.78, 0.725, 0.62, the
  tint set a channel so that the source's yellow does not come through), sand on the map from about 2.0 m out.
- Sand banks (`extras.py`, `part_sand`): against the walls about 0.2 m at the pillars to about 0.55 m in the bays
  (the mesh's top is 0.554 m over the floor), about 1.8 to 2.5 m wide, so that they stand about 0.2 to 0.3 m up the
  plinths' aisle faces with the toe about 1.9 to 2.6 m from the centre line; five rows across; 1,162 triangles. They
  read the floor map's strip that is sand for sure. The brief names them (part 4: "sand in drifts along both sides
  between walls and plinths").
- Measured on the take (`patch_table.md`, `shaft_table.md`), shares of the still over `LOOK`: floor near and mid 1.06,
  beam undersides 1.03 and 0.98, ceiling 1.09, left wall beside torch 2 0.53, plinth face 0.45, floor past the lit
  0.39, beam past the lit 5.00 (0.0055 against 0.0013, both near black: the 10 m reach, which stands). The sand at
  the walls in bay 1 is dark (0.013 against 0.08 to 0.10): it lies in the shadow of pillar and king.
- Side walls: the field a little lighter (0.88 to 1.48). The two mirrored wall patches beside torch 2 differ 1.8
  times in `LOOK` itself (0.145 left, 0.081 right): one map serves both walls and cannot meet both.

## Follow-up 5: the fill, the emitter, the sand's edge, the ceiling's blue, the shafts' wear

- Indirect light. The bake takes 4 diffuse bounces. Share of the six lit sheets' sum that is indirect at the take of
  follow-up 4 (a direct-only bake against it, `measure_sheets.py`): low shaft left 2 0.69, left wall beside torch 2
  0.54, plinth left 1's face to the aisle 0.55, floor past the lit 0.25, top band 0.44, bell 0.32. Twelve bounces
  without a clamp moved these patches under 4% on one torch: more bounces do not do it. The fill: in the bake each
  surface bounces 1.6 times its painted colour, never over 0.93 (`BOUNCE_GAIN`), and the indirect clamp is 6 (was 2.5).
- The emitter. The fire on `agent/gallery-fire` at `f8b6d95` roots its flame at y -1.11 (`torchFire.ts`); its builder's
  130 by 65 px at left 2 are 0.67 m by 0.34 m through the layout's camera (193.7 px a metre there). The bake's emitter:
  four spheres from y -1.16 to -0.44 (`FLAME`), 500 W together, reach 10 m as before; and three small lights up the
  shaft's aisle side (`GLOW`: 260, 150 and 95 W at y -0.32, 0.0 and +0.40, 0.40 m toward the aisle, reach 1.5 m), which
  put into the sheet the glow that `LOOK` reads on the shaft over each flame. That glow is the picture's glare, not
  a flame's physics.
- `bake_lightmaps.py` with `ARCH_PROBE=1` writes the sheet's place of every measured point (a ray from the layout's
  camera to the hall's mesh; no picture is touched); `measure_sheets.py` reads the raw sheets there, before the
  world's light code. Trial switches: `ARCH_PASS`, `ARCH_BOUNCES`, `ARCH_CLAMP`, `ARCH_EMITTER`, `ARCH_FLAME`,
  `ARCH_GLOW`, `ARCH_BOUNCE_GAIN`, `ARCH_RAW`, `ARCH_LIGHT_OUT`, `ARCH_KING_SHEETS`.
- By that ray two patches of the earlier tables were misnamed: the point given for "sand at the wall, bay 1" lies
  behind the first plinth and the patch reads the plinth's face to the camera; the point given for "left wall between
  torches 2 and 3" lies behind pillar left 2 and the patch reads its top band. The rows carry their true names now.
- Sand (`extras.py`, `paint_floor`): the banks are lower and hollow across (0.16 m at the pillars to 0.42 m in the
  bays at the wall, six rows, about 0.1 m up the plinths' aisle faces; on `LOOK` the colour turns 0.05 to 0.2 m up
  them). The banks read the floor's map at their own place; the map's sand thins out over 0.9 m, broken by a fine
  noise, lies in the joints into the aisle and is sand for sure from 2.75 m out, so the toe ends on no line. Grain:
  a fine tooth in the normal map where sand lies.
- Ceiling (`paint_ceiling`): the field takes more blue ([16, 24, 53] from [8, 13, 34]); the stars' leaf (0.28 from
  0.62) and the pale flakes (0.32 from 0.5 of the cover) carry less. A first pass at [20, 30, 66] with leaf 0.42 stood
  at 1.74 times `LOOK`'s share under the new fill; this one stands at 1.35, [57, 41, 40] against [40, 34, 40].
- Sand's colour (`paint_floor`): the tint lowered to [0.66, 0.61, 0.52] (was [0.78, 0.725, 0.62]): beside plinth
  left 1 the sand stood at 1.96 times `LOOK`'s value, now 1.37. Soot on the bell 0.18 (was 0.38).
- Two full bakes this round: the first with the first pass of the paint (look still sha256 f9f7346f...), the second
  after the second pass. The second is the take. `sheet_table.md`: the sheets' own values, before the world's light.
- Open, MEASURED on the take: the top band and bell stand at 0.42 and 0.08 of the flame's height in the still
  (`LOOK` 0.97 and 0.27) though the sheets hold 1.03 and 0.50 there: the bands' paint is dark, and the still clips
  the shaft above the flame. Pillar left 2 near its top band holds a hot patch of the glow (sheet 11.9; 3.0 times
  `LOOK`'s share). The beam's underside past the lit stands at 6.5 times `LOOK` (0.0096 against 0.0013). The first
  plinths' faces to the camera stand at 0.22 to 0.26 of `LOOK`: no torch reaches them directly.
- Shafts (`paint_pillar`): clouds of dark patina and 26 small dark dings on the bare gold.

## Follow-up 6: King 1's sheets on his mesh at `9dd1e3a`, King 3's plinth, the darks over regions, dents by measure

- King 1 (`bake_lightmaps.py`, `king_uv.py`): the five fire sheets are baked on his model as it stands on
  `agent/blender-gallery-bay1` at `9dd1e3a`, read from a copy under `out/work/` (this branch's own `bay1` folder is
  not changed and still holds the mesh of `c677056`):
  `mkdir -p out/work/arch/k1 && git show 9dd1e3a:public/assets/gallery/bay1/king_left1.glb > out/work/arch/k1/king_left1_9dd1e3a.glb`.
  Every sheet's json and `king1/sheets.json` carry `modelVertices`, `modelSha256` and `uv2Sha256`;
  `python3 pipeline/blender/gallery/architecture/king_uv.py` (after the bake) writes `king1/model.json` with the UV
  check: the share of the second UV set's triangles' texels that the bake covered, and the share of baked texels that
  lie on his triangles. Vertices by file, MEASURED: `9dd1e3a` 34,566; `34b5f85` 35,477; `c677056` 35,547.
- King 3's plinth (`extras.py`): the top breaks across; the part away from his pillar is a slab tipped with the plane
  of his soles (18 degrees, 2 mm under them), and a block of the broken top lies under the spear's butt. His numbers
  are his manifest's `footing` (`agent/king3-mpfb` at `c091f7c`); he is not moved. `measure_king3_contact.py` writes
  `king3_contact.md`: the gaps under both soles and the butt, now and before, his manifest's points against the
  stone, and the chunks' distance from the walker's path of `world/layout.json`.
  `render_king3_feet.py`: a close still at his feet, a Blender render with a light of its own (he is not on this
  branch), his model and maps read from copies under `out/work/arch/k3/`.
- Regions (`ARCH_REGIONS=1 blender -b --python bake_lightmaps.py` writes `out/work/arch/region_map.npz`: for every
  fourth pixel of the layout's camera the hall's part and world point it sees; `measure_regions.py` reads `LOOK` and
  the stills through it): medians and p95 over the soffits, the beams' inner faces, the aisle's floor before, at,
  between and past the fires, and both walls' lower band; `regions_table.md`. No picture is touched.
- Paint by those measures (`paint_maps.py`): the beams' underside stone (0.125, 0.107, 0.086) (was 0.245, 0.21,
  0.168); the beams' gold lines and the walls' two gold bands are worn ochre paint, no metal (they mirrored the lit
  hall: p95 at 5 to 35 times `LOOK`'s); the dado `RED * 0.40` (was 0.72); the floor's slabs (0.47, 0.46, 0.45) (was
  0.60, 0.59, 0.58); the bell's pigment 1.55 times paler. Bake: the top glow light 60 W (was 95 W).
- Dents (`measure_dents.py`, `dents_table.md`): fine marks and dents on the bare gold of the first four shafts as
  contrasts in two bands, `LOOK` against the stills; the heights of the hammer marks, dents and dings are brought
  down by the measured ratios (0.63 and 0.60). The albedo is not changed by it.
- MEASURED on this take (`regions_table.md`, `before_now_table.md`, `dents_table.md`, `sheet_table.md`): the soffits
  among the fires stand at 0.79 of `LOOK`'s median (before 1.99), the aisle's floor at 0.87 before, 0.81 at and 0.67
  between the fires (before 1.62, 1.28, 1.17: the floor is now under `LOOK`), the left wall's lower band at 1.49
  (4.15), the right at 0.47 (0.94: under `LOOK`). Worse: the floor past the fires, 0.13 of `LOOK`'s median (0.23);
  it is the light's reach, and the darker slabs take from it. Not moved: the patch at pillar left 2's top band (2.73
  times `LOOK`'s share, before 3.03), the right wall beside torch 2 (1.73, before 1.88), the bell (0.10 of the
  flame's height, `LOOK` 0.27). The dents' measure did not move with the heights (fine marks 0.300 against `LOOK`
  0.114, before 0.297; dents 0.337 against 0.176, before 0.342): the shafts' contrast in those bands is not the
  normal map's.
- King 1 in this branch's own stills is the bay's mesh of `c677056` (the `bay1` folder is not this builder's to
  change) under sheets baked for the mesh of `9dd1e3a`: his light in these stills is not valid.
- The broken plinth reads as one block with a tipped top and one block under the spear: it is not yet broken into
  several blocks at other heights as `S08` shows it. Chunks on the floor: 0.719 m from the path's line.

## Follow-up 7: the plinth of left 3 in several blocks, the warmth of stone, the gold's wear

- The plinth of left 3 (`extras.py`, `part_plinth_broken`; 962 triangles): the top course past the break has tipped
  with the plane of King 3's soles and is cracked across between them into two blocks, the far one shorter and
  thinner; under it two stepped blocks of the base course; on the pillar's side the plinth stands to its full height
  with its aisle face broken away; before it a low block, a fallen block that leans, and eleven chunks on the floor.
  Break faces: every face is a grid whose inner points are knocked in or out on their own; edges stay closed.
- King 3's footing is read from `king3_footing.json`, which `take_king3_footing.py` takes from his manifest by fetch
  (`agent/king3-mpfb` at `05472ba`: the butt 0.0013 m off the plane of both soles). The block under the butt is out;
  the butt's point lies over the same block as the sole on the pillar's side. MEASURED (`king3_contact.md`): his
  point of the butt 0.0065 m over the stone; the soles' own points 0.0006 to 0.0071 m; one vertex of him 0.0010 m
  inside the stone. His `king3.glb` on that branch (sha256 `747b5b2b…`, to `5f2e881`) is the file of `de37ed9` still:
  in it the butt's lowest vertices stand 0.098 to 0.102 m over the stone. The feet render shows that file.
- The chunks: 0.757 m from the path's line (the leg (2.6, -80.85) to (-2.6, -84.35)); before 0.719 m.
- Warmth (`measure_warmth.py`, `warmth_table.md`): hue and saturation of the median colour over the aisle's floor,
  the plinths' faces and tops and the soffits. MEASURED at `41f56e5`: this hall stood yellower than `LOOK` (floor
  between the fires hue 30 against 24 degrees), more saturated (0.68 against 0.57), and darker (0.67); the floor
  darker down the middle than at its sides (0.73 where `LOOK` has 1.08). Changed: the stone's albedo
  (`paint_maps.py`), not the light's colour (the flame's colour is the loader's and stays): slabs (0.60, 0.525, 0.485)
  with a worn pale walk down the middle (0.87 + 0.23 at the axis), sand (0.70, 0.615, 0.53), the soffits' stone
  (0.172, 0.116, 0.100), the plinths' tops 0.60 / 0.55 / 0.52 of what they were, their faces 1.10 / 1.02 / 0.98.
  The saturation stays over `LOOK`'s: `LOOK`'s blue is higher at the same red and green, which is its haze and a
  paler flame, neither of them the stone's.
- Wear (`measure_wear.py`, `wear_table.md`): three ragged patches on the drum where the leaf is gone to the dark
  ground, with a halo of dull patina. The measure does not part wear from the mirror's picture of the dark hall.
- Bake: the top glow light 24 W (was 60 W). The bell's pigment 2.1 times (was 1.55).
- Not from a clean bake: the floor's walk (first 0.80 + 0.46) and the drum's patches (first seven, then five) were
  painted again after the bake of this take; the sheets hold the bounce of the first paint. A clean run of the
  commands bakes with the last paint.

## Follow-up 8: the merge, the bake after the paint, the two patches' cause, chipped places, King 3 at `125aa08`, the emitter's sheet

- Merged: `origin/main` at `e6cc299` (`0a2cbb4`). Main's side for the lead's files, `src/core/engine.ts`,
  `src/world/gallery/index.ts`, this hall's loader and its test (rewritten on main onto `src/world/gallery/lighting.ts`)
  and all of `bay1`; this branch's side for the hall's assets and scripts. The stills of this round, before and now,
  are taken under the merged light code; "before" is `9e88367`'s assets under it.
- One bake, after every repaint of the round; nothing was painted after it.
- The cause of the two patches (`measure_patches.py` holds its points at fixed places of the picture):
  - "pillar left 2, top band" at (0.253, 0.273): in `LOOK` that place shows the wall and a cobweb behind the pillar,
    in the still the top of the gold shaft and its band. By the shaft's own heights (`measure_shafts.py`, "top band
    (+0.50)") the band stood at 0.42 of `LOOK`'s, not over it. The top glow light, cut to 24 W for that patch, is
    60 W again.
  - "right wall beside torch 2" at (0.861, 0.129): in `LOOK` that place shows a king's crown and the wall, in the
    still a gold block of the frieze. The frieze's gold was full leaf colour; it is half as light now.
- The plinths' aisle faces stand at x 2.65 on either side, the flames at x 3.4: no flame of a plinth's own side
  lights its aisle face. Their light is the far side's flames at 6.6 m (window 0.66) and bounce. The faces' albedo
  is at the cap now (0.89, 0.79, 0.68); the tops 0.40 / 0.365 / 0.345 of the base.
- The far floor (`far_floor_reach.py`, `far_floor_table.md`): by the emitter's own law, direct light only. With no
  window at all the far floor would take 6.0 times what it takes at a reach of 10 m and the soffits there 5.5 times;
  `LOOK`'s soffits there are black (0.0015) where its floor stands at 0.118. No reach brings both.
- Wear: three small chipped places round the drum (about one to a face), down to a dark brown ground, with bright
  smooth leaf beside each; the dings half as dark. `measure_wear.py` now also counts worn places: dark patches with a
  hard edge (ring outside over 1.8 times the ring inside). `LOOK`'s compact dark patches have edges of 1.1 to 1.44:
  none hard; at `9e88367` this hall's stood at 3.3 to 18.
- King 3's footing is taken at `125aa08` (`king3_footing.json`); `king3_contact.md` holds the butt's point and both
  soles against the stone. `main` holds his older file (sha256 `747b5b2b…`): for the feet still his files of
  `125aa08` were laid over the working tree and taken off again; they are not in this branch's commits.
- `EMITTER.md`: the hall's emitter for a king's builder.
- MEASURED, `LOOK` / before (`9e88367` under the merged code) / now, at `gallery.look`:
  - pillar left 2's top at the fixed point, still over `LOOK` by shares: 2.76, now 2.64; the same band by the shaft's
    own height: 0.344 / 0.144 / 0.172 (0.42, now 0.50 of `LOOK`'s);
  - right wall beside torch 2: 1.89, now 0.46: the frieze's gold at half is too deep (overshot);
  - plinths' faces (median over `LOOK`'s): 0.49, now 0.63; tops 1.60, now 0.91;
  - floor past the fires 0.29, now 0.30; between the fires 0.83, now 0.85; soffits among the fires 0.92, now 0.94;
  - dark patches on the four shafts, share and number: 0.009 and 1.5 / 0.063 and 3.0 / 0.053 and 2.5; with a hard
    edge: none / 0.060 and 2.2 / 0.050 and 2.0. Kings stand before right 2, left 3 and right 3 in the still and are
    counted. Left 2, the one shaft with no king before it: 1 / 3 / 2 patches (0.003 / 0.044 / 0.013), hard 0 / 1 / 0.
- Not reached: the chipped places read as small dark dots, not as `LOOK`'s broken places with stone showing; the
  long crack is black and wider than `LOOK`'s; the plinths' faces stay under `LOOK`'s; the far floor stays dark.

## Follow-up 9: the bake by regions, the bands, the floor's sides, grey plinths, King 3's seats, every king in the bake

- Merged: `origin/main` at `d39472b` (`f1edcea`), at `66e6423` (`4cedb8f`: record files only) and, after the bake and
  before the stills, at `531611c` (`c522662`), which holds the fourth landing (`91e2206`: the audit's light in
  `config/look.json` and `src/world/gallery/lighting.ts`, the kings' newest files, the hall as of `9e88367`). The hall's
  files of this branch stand over the landing's older copies; the merge changed no file in this branch's three folders.
  The stills stand on `531611c`. The "before" still is the take `0eeed2d` drawn again under that same light.
- What in the bake carries each region: `carries_table.md` (trial bakes, six torches, sheet values at points).
  Taken from it: the stone bounces 3.0 times its painted albedo (1.6 before), 8 bounces (4 before); 72 samples (96
  before). The emitter's parts, watts, reach and clamp are unchanged. Against what that raises: the beams' undersides'
  albedo at 0.62 of what it was; the wall's upper field at 0.78, darker upward, its gold leaf at a third of the metal.
- The frieze: its gold at 0.62 of leaf colour (0.50 before, which overshot; full until follow-up 8), its red and green
  duller.
- The pillars' bands (`measure_bands.py`, `bands_table.md`): gold between the colours (the chevrons' gaps 0.082 m, the
  bell's 0.062 m, the top bars at half their pitch, lines of 0.032 m), the bell's pigment deep again (it was made
  2.1 times paler in follow-up 7 for a luminance point; that read bright and flat), more places flaked to the gold,
  less red in the bell. A first trial with duller, chalkier pigment read pastel beside `LOOK` and was dropped.
- The floor: the slabs 7 percent deeper from 1.4 m out to the plinths; a drift of sand in the floor's map at each
  plinth's aisle face, 0.35 to 0.75 m into the aisle. By `measure_regions.py` the aisle's sides stand to its middle as
  0.86 in `LOOK` and 0.90 at `0eeed2d`: by that measure `LOOK`'s floor falls little to the sides within the aisle.
- The plinths: neutral grey stone (base 0.705, 0.70, 0.685), a grain of the map's own pixel (2.8 mm) in tone and
  height. The broken plinth: every block's face is a grid of 5 by 5 with its inner points knocked in and out by up to
  45 mm (3 by 3 and 30 mm before), the rubble 3 by 3; the break faces take the fresh stone at the map's full scale
  (353 px to the metre; packed side by side they had 0.20 to 0.60 of it).
- King 3's soles (`king3_contact.md`, `king3_soles.json`): his soles are not flat: their vertices stand up to 15 mm
  over the plane fitted through them, so no flat stone holds them all within 7 mm. Under each sole the stone is now
  cut to it: a low pad of the block's own top, 3 mm under each sole vertex, straight under it. The tipped block runs
  0.05 m past the line where it met the flat top, so the vertex that lay 1.0 mm inside the stone is over it.
  The gaps are so by construction; the king is not moved.
- The bake script takes any king (`ARCH_KINGS`; `EMITTER.md`, "Every king"). Tried with King 3 at `125aa08` and one
  torch at low settings; no full bake with other kings has been run.
- MEASURED at `gallery.look` on `main` `531611c` (the audit's light), my regions (`measure_regions.py`, `regions_table.md`),
  median of the still over `LOOK`'s, before (`0eeed2d` drawn again under the same light) then now:
  soffits among the fires 0.48, 0.31; past the fires 0.96, 1.06; frieze 0.40, 0.54 (p95 0.31, 0.44); upper walls 0.54, 0.29
  (p95 4.28, 1.56); columns' sides to the camera, away from the flame 0.26, 0.28; columns' sides to the aisle 1.35, 1.37;
  floor past the fires 0.25, 0.26; floor's aisle sides 0.80, 0.81, its middle 0.79, 0.80; plinths' faces 0.56, 0.72
  (saturation 0.88, 0.79 against `LOOK`'s 0.65), their tops 0.55, 0.53; the right wall's fixed point 0.27, 0.44.
- Not reached: under the audit's light the soffits among the fires went further under `LOOK` (their albedo was cut to
  0.62 while the older, stronger light was on `main`); the columns' sides away from the flame and the far floor rose by
  a tenth or less in the still though their sheets rose 1.49 and 1.69 times: the shaft is metal and shows the room's
  capture, and the far floor's light is the reach's; the capitals still read brighter and more saturated than `LOOK`'s;
  `measure_bands.py` finds 7 and 18 band rows in the new still against `LOOK`'s 33 and 133, so its numbers do not stand;
  the frieze and the blue field at the near bays still stand out; the broken plinth's break faces read warm and mottled
  under the fire, with dark speckle on one block's edge; no full bake with a king other than King 1.

## Follow-up 10: under the fifth landing's light; the soffits' glow, grey-brown plinths, the floor, the cobwebs, the bands' measure

In work. Merged `origin/main` at `4beafc2` (the fifth landing `2f4855e`: the audit's task 17, the flame's colour) before
the stills; the take's stills stand on it. The before still is `d00abea`'s assets drawn again under that light.

- The beams' undersides: a fourth glow light a flame (240 W, 1.0 m under the beam's underside, 0.9 m out from the flame
  toward the aisle, reach 2.6 m; `EMITTER.md`), and the soffits' albedo at 0.80 of the beam's map (0.62 before). It is the
  picture's glare put into the sheet, not a flame's physics. Two new regions in `measure_regions.py`: the soffits within
  0.6 m of a flame along the hall, and those further than 1.15 m from each.
- `sample_clamp_indirect` 12 (6 before): by a trial the plinths' faces to the aisle were cut by the clamp (1.38 times without).
- The plinths: grey-brown stone (base 0.62, 0.585, 0.54; faces no longer lifted 1.15 times), worn arrises (0.66, 0.62,
  0.57), chips (0.58, 0.545, 0.50); the break faces' fresh stone (0.50, 0.475, 0.45), cooler and no lighter than the
  faces. The tops 0.60 of the stone's tone (0.40 before: under the new light they stood at 0.56 of `LOOK`'s).
  A first take with the base at (0.56, 0.515, 0.465) put the faces at 0.27 of `LOOK`'s median and was dropped. `LOOK`'s
  median over the faces holds the sand that lies against them there: the measure and the eye part here, STATED.
- The floor: the 7 percent step at 1.4 m dropped; the slabs fall by 0.20 from 2.0 m to 2.7 m out, the sand half as
  much; the slabs less red (0.94, 1.06, 1.18 a channel); more thin drifts and streaks across the paving; sand in the
  map 0.8 to 1.2 m out from each plinth's aisle face. With the paler sides the worn walk down the middle stands at
  0.87 to 1.115 of the slab's tone (0.87 to 1.10 before): a take with 0.87 to 0.99 gave 0.86 in the still, the middle
  under the sides. The walk's strength is set from the map (linear median, middle over sides, 1.24) and the still's
  0.864 of the map's ratio in that take.
- The sand: banked 0.12 m higher within 0.45 m of each column's drum; at each plinth the bank stands about 0.23 m up
  the aisle face (0.10 m before), its plan unchanged (toe about 0.55 m into the aisle), and the floor's map is sand
  0.8 to 1.2 m out from the face. Two takes with a wider bank (toe 0.83 and 1.2 m into the aisle) read with a dark
  rim at the toe: the bank's light sheet is laid out by the distance from the wall, and the wider bank read texels
  that no bake had written. Dropped; a wider bank needs its own bake.
- Changed after this round's bake had begun, said plainly: the plinths' base tone and tops, the slabs' tint, the sand's tone at the sides,
  the bank's height at the plinths. The sheets hold the bounces of the maps as they stood at 13:23 and the light of
  the lower bank at the same place in plan. The next bake takes them in.
- The cobwebs: every sheet hangs high between the pillar's crown and the wall or the beam (its lowest point y +0.636;
  the kings' faces end at y +0.15, King 3's at +0.164). `check_cobwebs.py` (`cobweb_table.md`): eyes in the aisle at
  x -1.5, 0 and +1.5, y -1.85, every 0.5 m along the hall within 9 m of the king; sight lines to nine points of each
  king's face; a line that meets a web triangle before the face counts. A face is a rectangle toward the aisle at the
  layout box's aisle side, y -0.55 to +0.15, 0.2 m to each side; for King 3 the point his builder measured. The web's
  cards count whole. No king's mesh is read. Before: 1,149 of 14,985 lines crossed, 482 of 999 at King 3 by the web
  at pillar left 3. Now: 0 of 14,985.
- The bands' measure (`measure_bands.py`) mended: a band is the run of rows from the 5th to the 95th percentile of the
  rows that hold paint, every pixel read; the rows the layout gives stand beside. Then the mend: the base chevrons'
  gap 0.095 (0.082), the bell's zigzags fewer and wider (pitch a 3.6th of the bell's length, 5.2th before; the gold
  between them 0.47 of the pitch), all pigment 13 percent toward its own grey (8 before), the bell's 18 percent more.
- The take: `dcc68fe` (assets, once), merged with `origin/main` `d8def62` (the sixth landing) as `903d774`; the stills
  stand on `d8def62`. The before still (`d00abea`'s assets) was drawn on `4beafc2`: between the two, by diff, `main`
  changed no light and no world code, only this hall's assets at `d00abea`, King 3's files and his close view.
  76,404 triangles; 37,780,620 bytes (`manifest.json`).
- MEASURED at `gallery.look`, my regions (`measure_regions.py`, `regions_table.md`), median of the still over `LOOK`'s,
  before then now: soffits among the fires 0.33, 0.76 (p95 0.15, 0.49); within 0.6 m of a flame along the hall 0.36,
  1.47; further than 1.15 m from each 0.45, 0.74 (`LOOK` itself: over 0.0339, between 0.0330 by median; 0.173, 0.112
  by p95); soffits past the fires 1.12, 1.37; frieze 0.56, 0.75; upper walls 0.33, 0.37 (p95 1.57, 1.72); columns'
  sides away from the flame 0.32, 0.33; to the aisle 1.42, 1.46; floor at the fires 0.90, 1.05, between 0.71, 0.87,
  past 0.57, 0.65; aisle sides 0.83, 1.08; middle 0.81, 0.95; the middle over the sides (`measure_warmth.py`) `LOOK`
  1.08, before 1.16, now 1.07; plinths' faces 0.75, 0.38 (sRGB `LOOK` [104, 65, 36], before [96, 54, 30], now
  [72, 36, 17]; saturation 0.65, 0.69, 0.76); plinths' tops 0.56, 1.14.
- The bands (`bands_table.md`), `LOOK` / before / now: base band L 23.0 / 20.5 / 21.0, S 0.78 / 0.85 / 0.85, gold
  0.26 / 0.21 / 0.21; top band and bell L 26.7 / 14.7 / 16.4, S 0.68 / 0.78 / 0.81, gold 0.54 / 0.21 / 0.22,
  coloured share 0.88 / 0.45 / 0.54. The mend moved them little: not reached.
- King 3 at `main` `d8def62` (his `king3.glb`, sha256 `7afd63eb...`): soles 0.0008 to 0.0030 m over the stone, none
  inside (`king3_contact.md`); the stone is unchanged.
- Not reached, the large things first: the overshoot over the flames (1.47 of `LOOK`'s median) with glow 4, which also
  lights the bells and the frieze near each flame (the frieze rose 0.56 to 0.75; the near-left frieze was not
  touched and still stands out); the plinths' faces by my measure stand far under `LOOK`'s and warmer (0.38; saturation
  0.76 against 0.65), while `LOOK`'s median there holds banked sand: which holds, the eye says; the bands' top and
  bell; the columns' sides away from the flame (0.33) and the far floor (0.65); a wider bank of sand needs a bake of
  its own; several maps and the bank's height were changed after the bake had begun; item 7 (every king's sheets,
  a full bake) was not begun.

## Follow-up 11 (in work)

- Merged `origin/main` twice: `1a1dde4` as `6cf1866` at the start, `a9f5c5d` as `8dff010` before the stills; the stills
  stand on `a9f5c5d`. Since `d8def62` (the before still's commit) `main` changed kings 3, 6 and 7, the camp, the hands,
  `src/scenes/blockout.ts` and planning files; no light (by diff).
- The broken plinth's sides, the cause MEASURED (`measure_break.py`, `break_table.md`): the part's second coordinates were
  its first ones, so 2,390 triangles of the break (8.30 m2 of stone) shared one square of 1.44 m2 in the light's sheet at
  66 mm a texel: 275 of 576 texels lay under triangles more than 30 degrees apart, up to 16 triangles under one. Beside
  it the plinth's normal map stood 50 degrees (median) off the face, and the break's own triangles 22 degrees. The
  mend (`extras.py`, `paint_maps.py`): each face of the break has its own rectangle in a light chart of its own, the
  break is smooth-shaded and milder, the map's grain is lower. Now: 5 of 2,182 texels under triangles more than 30
  degrees apart, at most 2 under one; the normal map 11.1 degrees off the face on the break, 4.7 on hewn sides and tops.
  View `gallery.plinth3.aisle` (`src/core/engine.ts`): camera (-0.60, -3.10, -81.30), aim (-3.20, -3.20, -82.45), 42
  degrees, 0.40 m over the floor. Seen in it: the sides read as plain stone; three small lumps on the sand show dark
  under-edges, as thin sheets. King 3's soles 0.0024 to 0.0031 m over the new stone, none inside (`king3_contact.md`).
- The plinth tops: the strokes are out of the tone and the height; the share of the top's normal-map energy at their
  wave (pitch 39 mm, slant 28.5 degrees) 0.0592 at `dcc68fe`, 0.0016 now.
- The beams' undersides: glow 4 from 240 W and 2.6 m of reach to 110 W and 2.2 m, a fifth glow light 0.4 m under the
  underside with a reach of 1.1 m (`EMITTER.md` names what each stands for in `LOOK`). MEASURED at `gallery.look`,
  median over `LOOK`'s, before then now: over the flames 1.47, 1.43 (p95 0.47, 0.68); between them 0.74, 0.63 (p95 0.35,
  0.30); the frieze 0.75, 0.79, its sheet value between pillars 2 and 3 1.400, 1.382. The median over the flames is
  not at `LOOK`'s: the pool is deeper, the level beside it stays.
- The plinths' faces, upper 0.30 m (where `LOOK` holds stone): 0.36 of `LOOK`'s before, 0.87 now, saturation 0.78 then
  0.69 against `LOOK`'s 0.68; to the aisle 0.74, 0.92; along the hall 0.36, 0.93; hue 21 against 25 degrees.
- The bands: by the layout's rows over the top band and bell 0.55 of the pixels stood dark (L to 8) before and 0.46 now,
  none unsaturated; `LOOK` 0.05 dark. The coloured share is missing light on the sides turned to the camera, not colour
  in the paint. Pigment there 1.2 times as light (1.5 read pastel beside the flame), the gilding from the shaft's top
  upward matt (0.55 of the metal), the top band's bars narrower, more gold in the bell. The near-left frieze: 0.77 of
  `LOOK`'s median before, 0.84 now; its red toward ochre, colour [79, 26, 7] then [77, 29, 8] against `LOOK`'s
  [65, 45, 17]: still redder.
- The sand: the bank keeps its shape and has a thin apron 0.38 to 0.70 m further into the aisle, baked with this take
  (its chart reaches 3.15 m from the wall); no dark rim at its toe in the still. Lower and browner than `LOOK`'s.
- The floor's middle over its sides: `regions_table.md` holds middle 0.95 and sides 0.96 of `LOOK`'s; `warmth_table.md`
  holds 1.26 against `LOOK`'s 1.10 (before 1.27) on this round's region map: the two differ, which holds is not known.
- Tones repainted after the bake had begun (the sheets hold the older maps' bounces): the plinths' base and faces, the
  break's stone, the pillar's pigment and gilding, the frieze's red and green.
- Not begun: a full bake with other kings' sheets (`ARCH_KINGS`).

## Follow-up 12 (in work)

In work; nothing here is called built. Take baked from 14:57 (bake13: sixteen torches and King 1, 1024 px, 72 samples).

- The hall's light and dark by L* (`measure_lstar.py`, `lstar_table.md`): median L* of each region at `gallery.look`,
  `LOOK` against the take before and this one, with saturation and chroma of the median colour. The regions are this
  builder's (`measure_regions.py`'s map); the audit's bounds are not known here, so the numbers stand beside its table.
- Whose each region's light is: a still of take `6d23832` was drawn with the carried torch's light at zero (one number in
  `src/core/engine.ts`, kept local, not committed). Carried share of the region's luminance: plinth fronts 0.23,
  columns' sides to the camera 0.28, lower walls 0.15, right wall behind King 1 0.14, upper walls 0.09, left wall 0.02,
  soffits 0.01, ceiling, far floor, columns' sides to the aisle 0.00. All else is the sheets' and the maps'.
- The emitter (`EMITTER.md`): glow 4 to 80 W, glow 5 to 30 W; glow 6 and 7 light the underside between two flames;
  glow 8 to 11 light the shafts' sides turned to the camera and away. No trial of their own.
- Maps repainted after the bake had begun (the sheets hold the older maps' bounces): the walls' field from deep blue
  [24, 37, 121] to a dark slate [30, 46, 82], a fifth lighter; the dado from [63, 14, 11] to [84, 32, 26]; the frieze's
  red to [128, 84, 46]; the ceiling's field greyer ([16, 32, 56]); the sand paler ([0.76, 0.685, 0.60]).
- The columns' split: hairlines to 7 mm (a stroke 19 mm wide before), deep brown; two angular chips on it, each a
  recess down to the ground under the leaf with the lip's shadow above, a pale lit edge below and a rubbed-bright
  edge of leaf under it, a soft dark smudge round it; dings and worn places take the same lip and edge, smaller.
  View `gallery.crack.close` (`src/core/engine.ts`): camera (-2.10, -1.35, -76.20), aim (-3.72, -1.38, -76.96), 40
  degrees: the pillar at left 2 from the aisle, 1.8 m off.
- The broken plinth: the break's faces painted in facets (cells 5 to 10 cm, each its own plane, dark seams in hollows,
  pale arrises on ridges) and tilted in the height map; the break's roughness of form 0.022 to 0.032 m; the five
  smallest lumps are out, the others lifted onto the sand; the sand's banks 1.2 times as high.
- Not begun: a full bake with other kings' sheets (`ARCH_KINGS`); KTX2 and levels of detail (the lead's ruling).
- MEASURED at `gallery.look` (`lstar_table.md`, median L*; `LOOK`, take `6d23832`, this take under the `look.json` of
  that take (main `7c371d4`), this take under the landed `look.json` (main `57c9359`: glow 0.16 to 0.05, mirror 1.15 to
  1.25, the live torches' specular scale 0.22 to 0.08)): plinth fronts 31.79, 28.51, 35.02, 35.20; soffits among the
  fires 21.80, 15.82, 18.28, 13.86; over the flames 21.56, 26.28, 22.96, 17.59; between them 21.19, 15.90, 21.36, 16.00;
  ceiling 9.96, 7.55, 10.16, 7.80; upper walls 6.09, 3.08, 4.67, 4.55; lower walls 4.01, 1.76, 3.60, 3.93; far floor
  41.35, 31.23, 32.41, 32.18; the shafts' sides to the camera 60.59, 37.34, 62.43, 46.87, to the aisle 58.86, 68.59,
  77.06, 59.35; the wall behind King 1 left 3.91, 3.56, 5.45, 5.52 (saturation 0.50, 0.55, 0.27, 0.30), right 8.06,
  1.87, 3.32, 2.97. The plinths' faces were made 1.2 times as light in the map's own (sRGB) numbers, which is 1.57 times
  in luminance: over `LOOK`'s by this measure now.
- Seen in `gallery.plinth3.aisle`: the break reads facetted; three lumps beside it still show dark under-edges (lifted
  onto the sand they are open sheets from below). Not mended this round.
- King 3's soles: 0.0008 to 0.0030 m over the stone, none inside (`king3_contact.md`).

## Follow-up 13 (in work)

- Main `a3ca19a` merged. Maps were repainted and the broken plinth rebuilt before the bake began; nothing was painted
  after.
- Maps: `beam_albedo.png` lighter and less red (median RGB (37, 26, 21) to (39, 32, 26); inner faces a further 1.08);
  `ceiling_albedo.png` field (18, 36, 62) to (19, 40, 63); `plinth_albedo.png` faces 1.2 to 1.09 (median (179, 167,
  148) to (167, 156, 139)). The walls' map is as it was: by the raw sheets the left and right walls differ by the
  bake's king stand-in, not by the map (see `EMITTER.md`).
- Bake: glow lights of single torches (table in `EMITTER.md`); king stand-ins at 0.45 of the layout's box.
- Lumps: of the five lumps before the broken plinth only the large block (0.34 m) stays; the four smaller, three of
  which showed dark under-edges where they stood in the sand, are out.
- Not begun: a full bake with other kings' models (`ARCH_KINGS`); KTX2 and levels of detail (they wait, by the lead).

## Follow-up 14 (in work)

- Main `909beef` (ninth landing) merged; its copies of the hall's assets were of the take before and the files stand as
  in `f69e8aa`. The landing changed `look.json` (glow 0.05 to 0.15, the live torches' specular scale 0.08 to 0.22):
  "before" in this round's tables is `f69e8aa` drawn again under it.
- Maps, all painted before the bake began, nothing after: plinth faces 1.09 to 1.03; the ceiling's field [17, 36, 57]
  to [16, 33, 56]; the walls' field [30, 46, 82] to [28, 43, 70], the dado [78, 44, 38] to [62, 40, 36].
- Bake: torch 4 without soffit glows, the others' a third weaker; floor lights past torch 4 stronger and a third one;
  two small fills by the first right king (table in `EMITTER.md`).
- Not begun: a full bake with other kings' models (`ARCH_KINGS`); KTX2 and levels of detail (they wait, by the lead).

## Follow-up 15 (in work)

- Main `acbb34e` (tenth landing) merged, and what main carried after it while the round ran. The landing changed
  `look.json` (gain 1.22 to 1.35, glow 0.15 to 0.20, and more): "before" in this round's tables is `aac8e06` drawn
  again under it.
- Maps, all painted before the bake began, nothing after: plinth faces 1.03 to 1.00; the ceiling's field
  [16, 33, 56] to [15, 31, 54]; the walls' field [28, 43, 70] to [26, 40, 65], the dado [62, 40, 36] to [55, 36, 32];
  the beams' soffit tint 7 percent darker, their inner faces 1.08 to 1.16.
- Bake: a shade overhead past the fires and a factor on the beams' and the ceiling's texels there; a shade on the wall
  behind the first left king; the far floor's fills without bounce; lower glow watts (table in `EMITTER.md`).
- Not begun: a full bake with other kings' models (`ARCH_KINGS`); KTX2 and levels of detail (they wait, by the lead).
- While the bake ran main moved again (eleventh landing `fb53b45`, merged here at `56d45b1`: seven kings' models, new
  shafts). `look.json` stood, the picture did not: MEASURED with `aac8e06`'s sheets under it the far floor reads
  37.70 (45.45 under the tenth landing), upper walls 6.41 (7.06), right wall 7.39 (9.08), lower walls 4.53 (5.13).
  The watts of this round were set against the tenth landing's picture. `lstar_table.md` has `aac8e06` under
  `56d45b1` as "before"; the other tables of this round have it under `acbb34e`.
- MEASURED at `gallery.look` (median L*, `LOOK` / before / now): soffits past the fires 1.37 / 5.63 / 1.35; soffits
  among the fires 21.80 / 25.66 / 22.64; ceiling 9.96 / 12.98 / 10.56; left wall 3.91 / 5.99 / 3.56. Under `LOOK`
  after this round: far floor 41.35 / 37.70 / 33.12; upper walls 6.09 / 6.41 / 4.69; right wall 8.06 / 7.39 / 6.54;
  lower walls 4.01 / 4.53 / 3.21; plinth fronts 31.79 / 32.61 / 30.70. Still over: soffits over the flames 21.56 /
  30.17 / 27.22; ceiling at z -82 to -90 about twice `LOOK`'s luminance (six to ten times before).
- STATED, for the next bake: the floor's fills past torch 4 back up (20 / 45 / 32 W were too low; the floor at z -93 to
  -97 has a third of `LOOK`'s luminance), the right 2 wall fills up from 8 W, the glows that also light the walls
  (torch 2's at +0.70 and +1.75) not lower than before, the walls' field not darker.

## Follow-up 16 (in work)

- Main `bf8c2b4` and `04f8fb4` merged (logs only since `56d45b1`; the scene is the eleventh landing's). "Before" in
  this round's tables is `aa8488a` as drawn for report 22.
- Map, painted before the bake began, nothing after: the walls' field and dado back to follow-up 14's
  ([28, 43, 70], [62, 40, 36]); the file is byte for byte `aac8e06`'s. Beams, ceiling, plinths as in `aa8488a`.
- Bake: the far floor's fills 32 / 82 / 100 W; the right wall behind the first king 1.16 of the torches 2, the left
  0.50; overhead as it stood (notes in `EMITTER.md`).
- Not begun: a full bake with other kings' models (`ARCH_KINGS`); KTX2 and levels of detail (they wait, by the lead).
- While the bake ran main moved again (twelfth landing `b348fb5`, merged here: all eight kings' models, a lower haze,
  `look.json`'s `stoneEnvScale` 4.8 to 6.8). MEASURED with `aa8488a`'s sheets under it: the far floor 31.54 (33.12
  under the eleventh), plinth fronts 30.58 (30.70), every other row of the table as it stood. `lstar_table.md` has
  `aa8488a` under `b348fb5` as "before"; the other tables of this round have it under the eleventh landing.
- MEASURED at `gallery.look` (median L*, `LOOK` / before / now): right wall 8.06 / 6.54 / 8.06; left wall 3.91 / 3.56 /
  3.72; upper walls 6.09 / 4.69 / 5.38; lower walls 4.01 / 3.21 / 3.88; far floor 41.35 / 31.54 / 38.99. Overhead as
  it stood: soffits past the fires 1.37 / 1.35 / 1.35; ceiling 9.96 / 10.56 / 10.60; soffits among the fires 21.80 /
  22.64 / 22.66; plinth fronts 31.79 / 30.58 / 30.70.
- Still under `LOOK`: the far floor, most at z -86.1 to -89 (0.84 of `LOOK`'s luminance; 0.93 and 0.92 beyond); upper
  walls, though each side alone is near (the row is the median of both walls behind the first kings together, and
  `LOOK`'s two sides are spread otherwise than ours). Still over: soffits over the flames 27.22 against 21.56.

## Follow-up 17 (in work)

- Main merged as it stood (logs only since the twelfth landing `b348fb5`). "Before" in this round's tables is
  `45391db` as drawn for report 23.
- No map is painted this round. Bake: the glows over the flames 12 W and 0 W (50 and 30 before); the far floor's
  fills 60 / 92 / 100 W (table in `EMITTER.md`). Walls' shades, overhead shade and factor as they stood.
- Not begun: a full bake with other kings' models (`ARCH_KINGS`); KTX2 and levels of detail (they wait, by the lead).
- While the bake ran main moved again (thirteenth landing `bb390b8`, merged here at `792c2b1`: sixteen kings' models,
  scorpion, hands; `look.json` as it stood). MEASURED with `45391db`'s sheets under it: every row as in report 23
  (right wall 8.05 for 8.06). `lstar_table.md` has that picture as "before".
- MEASURED at `gallery.look` (median L*, `LOOK` / before / now): far floor 41.35 / 38.99 / 41.91; soffits over the
  flames 21.56 / 27.22 / 22.07; soffits among the fires 21.80 / 22.66 / 21.31; between the flames 21.19 / 22.34 /
  22.08; past the fires 1.37 / 1.35 / 1.37; ceiling 9.96 / 10.60 / 10.47; left wall 3.91 / 3.72 / 3.68; right wall
  8.06 / 8.05 / 8.52; upper walls 6.09 / 5.38 / 5.33; lower walls 4.01 / 3.88 / 3.88; plinth fronts 31.79 / 30.70 /
  30.95.
- The right wall moved 0.47 though no light of it was changed. MEASURED: the sheets' mean on that stretch of wall is
  0.992 of what stood (six lit torches summed); pixel by pixel the picture's wall there is 0.875 to 1.233 of before
  (5th to 95th percentile), and by band: upper (y 0 to 0.95) 1.19 in the mean, middle 1.03, lower 0.99. The cause is
  UNKNOWN: it was not found this round. The commit message of `1f4563c` names the bake's noise; that is a guess,
  not a measurement.
