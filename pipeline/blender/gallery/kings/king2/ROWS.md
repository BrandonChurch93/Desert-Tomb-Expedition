# King 2: rows for ASSETS.md and CREDITS.md, and the commands that make the figure again

State: in work. Nothing here says the figure is ready; the lead decides what stands.

## Outside files (for ASSETS.md and CREDITS.md)

| What | Source | Version | Licence | Where it goes | Shipped |
|---|---|---|---|---|---|
| MPFB (MakeHuman Plugin For Blender): the bundled human base mesh, its macro and detail targets, the `game_engine` rig and its weights | https://github.com/makehumancommunity/mpfb2/releases/tag/v2.0.18 (tarball sha256 `2909fdf3de140d7ba13b024f3316e8c9862b312d80b39469dfeaba25af30d1c8`, pinned by `pipeline/install_mpfb.sh`) | v2.0.18 | bundled assets and output CC0 1.0 Universal; the add-on's code GPLv3, used at build time only | `.tools/mpfb/` (ignored by git); the body, head, hands and feet of `public/assets/gallery/kings/king2/king2.glb` are shaped from this base | the shaped mesh only, never the add-on |

No other outside file is used: no asset pack, no texture set, no HDRI, nothing out of Blender Studio's Human Base Meshes bundle, no picture-to-model service. The same MPFB row already stands in `CREDITS.md` (line "MPFB ... v2.0.18") and `ASSETS.md` ("MPFB (MakeHuman Plugin For Blender)") for King 1; King 2 adds the file names below to it.

Suggested line for `CREDITS.md`, under "Build-time human base mesh":

- King 2 (`public/assets/gallery/kings/king2/king2.glb`): body, head, hands and feet shaped and posed by script (`pipeline/blender/gallery/kings/king2/build_king2.py`) from the MPFB v2.0.18 bundled base (CC0 1.0 Universal); cap, horns, beard, cape, robe, scales, rod and sickle made by the same script; external MakeHuman asset packs used: none.

## Generated pictures

Seven by follow-up 13 (stones 1 take, gold wear 3, beard 2, steel 1; the rows below hold the count). The first two were made on Dec 3, 2026 under the lead's ruling of follow-up 11 with the workspace's own picture generator (`generate_image`, model `nano_banana_pro`), one take each of the 4 that `work.takesPerAsset` allows. Both lie untouched in `pipeline/blender/gallery/kings/king2/generated/`, with model, prompt and inputs in `generated/RECIPE.md`. The references passed to both were the sheet `T-D` and `LOOK`, both from `references/approved/`. The generator's own notes say each generation uses the credits of the chat it runs in (STATED). No other picture was generated; nothing of the sheet is copied into a map.

Rows for `ASSETS.md` ("Generated and working pictures"):

| File | SHA-256 | Tool, model | Inputs | Takes | Recipe | Maps made from it |
|---|---|---|---|---|---|---|
| `pipeline/blender/gallery/kings/king2/generated/king2_scale_stones_gen_take1.png` (2048x2048) | `e570baa87d6ee7d301d39f069c3292909d77a41fb1e7e985acf89351b40a50cb` | `generate_image`, `nano_banana_pro` | `T-D`, `LOOK` | 1 of 4, take 1 kept | `generated/RECIPE.md`, 1 | `king2_albedo.png` (the three stones' cloud, veins and flecks, over the colour named from `T-D`), by `bake_king2.py` |
| `pipeline/blender/gallery/kings/king2/generated/king2_gold_wear_gen_take1.png` (2048x2048) | `d8b820fb29d986ed362145f40529852175509708afc85e9fdc49a0db160aef7c` | `generate_image`, `nano_banana_pro` | `T-D`, `LOOK` | 3 of 4, take 1 of them; not used since follow-up 13 | `generated/RECIPE.md`, 2 | `king2_normal.png` and `king2_orm.png` (roughness) only, nothing in the albedo, by `bake_king2.py` |
| `pipeline/blender/gallery/kings/king2/generated/king2_gold_wear_gen_take2.png` (2048x2048) | `2aa991e77e1f5b9bb0e75da9f05e74ae95591aee273671d7cdf2d3fc714ebd05` | `generate_image`, `nano_banana_pro` | `T-D`, `LOOK` | 3 of 4, take 2 of them; not used | `generated/RECIPE.md`, 2 | none |
| `pipeline/blender/gallery/kings/king2/generated/king2_gold_wear_gen_take3.png` (2048x2048) | `4450af2cd748af9e7de29f74c9a3ec428b3f811ab36ad133a5e8df3c26326dfc` | `generate_image`, `nano_banana_pro` | `T-D`, `LOOK` | 3 of 4, take 3 kept | `generated/RECIPE.md`, 2 | `king2_albedo.png` (the gold's dark patina in its hollows), `king2_normal.png` and `king2_orm.png` (roughness), by `bake_king2.py` |
| `pipeline/blender/gallery/kings/king2/generated/king2_beard_lapis_gen_take1.png` (2048x2048) | `8808fb1cbe9b70eec7b34d9199f04f9d278fe538623c09bf411c8aea05fffa27` | `generate_image`, `nano_banana_pro` | `T-D`, `LOOK` | 2 of 4, take 1 of them; not used since follow-up 13 | `generated/RECIPE.md`, 3 | `king2_albedo.png` (the beard's and the moustache's strands, veins and flecks as tone over the colour measured on `T-D`) and `king2_normal.png`, by `bake_king2.py` |
| `pipeline/blender/gallery/kings/king2/generated/king2_beard_lapis_gen_take2.png` (2048x2048) | `b9b44e16d6912f94ba64a8b48092ffeba9e76a895b420827f48c2f25bbffc5d0` | `generate_image`, `nano_banana_pro` | `T-D`, `LOOK` | 2 of 4, take 2 kept | `generated/RECIPE.md`, 3 | `king2_albedo.png` (the strands' tone on the beard and the moustache; the colour stays the sheet's) and `king2_normal.png`, by `bake_king2.py` |
| `pipeline/blender/gallery/kings/king2/generated/king2_blade_steel_gen_take1.png` (2048x2048) | `9602d53962ae4868342f06ac956cf75947a9aa60fcdb58d92b78874dc55200ad` | `generate_image`, `nano_banana_pro` | `T-D`, `LOOK` | 1 of 4, take 1 kept | `generated/RECIPE.md`, 4 | `king2_albedo.png` (the blade's scratches, pits and stains as tone over its grey), `king2_normal.png` and `king2_orm.png` (roughness), by `bake_king2.py` |

The approved sheet `T-D` (`references/approved/Desert Tomb Expedition - DS K1 - 2720x1530.png`) is also read by code for measures (`measure_sheet.py` to `measure_sheet_8.py`) and for the colour of each front scale (`build_king2.py`, `inlay_colour`); it is not changed.

## Files made (for ASSETS.md)

| File | What | Made by |
|---|---|---|
| `public/assets/gallery/kings/king2/king2.glb` | the figure, one mesh, UV sets `UVMap` and `UVLightmap`, vertices in the world's coordinates | `build_king2.py`, `bake_king2.py` |
| `public/assets/gallery/kings/king2/king2_albedo.png` | 2048, sRGB | `bake_king2.py` (emission bake of the base colour) |
| `public/assets/gallery/kings/king2/king2_normal.png` | 2048, tangent space, linear | `bake_king2.py` (normal bake of the mesh's own bump) |
| `public/assets/gallery/kings/king2/king2_orm.png` | 2048, linear, R ambient occlusion, G roughness, B metallic | `bake_king2.py` |
| `public/assets/gallery/kings/king2/king2_fire_right2.png`, `king2_fire_right2.json` | baked light of the wall torch on pillar right 2, on `UVLightmap`, 2048, RGBM power 4, with its range | `bake_king2_light.py` |
| `public/assets/gallery/kings/king2/king2_fire_right3.png`, `king2_fire_right3.json` | the same for the wall torch on pillar right 3 | `bake_king2_light.py` |
| `public/assets/gallery/kings/king2/manifest.json` | bytes, sha256, triangles, the gold-is-metal check | `bake_king2.py`, `bake_king2_light.py` |

Bytes and sha256 of each file: `manifest.json` (checked by `src/world/gallery/kings/king2.test.ts`).

## Commands, from a clean clone of the branch `agent/king2-mpfb`

```
npm ci
bash pipeline/blender/test/fetch_blender.sh        # Blender 4.5.17 into .tools/
bash pipeline/install_mpfb.sh                      # MPFB v2.0.18 into .tools/mpfb/ and into Blender
B=.tools/blender-4.5.17-linux-x64/blender

python3 pipeline/blender/gallery/kings/king2/measure_sheet.py            # sheet_table.json, sheet_table.md
python3 pipeline/blender/gallery/kings/king2/measure_sheet_2.py          # sheet_table_2.json (cap edge, horns, feet, rows of scales)
python3 pipeline/blender/gallery/kings/king2/measure_sheet_3.py          # sheet_table_3.json (scales across the robe's front)
python3 pipeline/blender/gallery/kings/king2/measure_sheet_4.py          # sheet_table_4.json (the horn at five stations, the blues, the cape's scales)
$B --background --python pipeline/blender/gallery/kings/king2/build_king2.py   # out/work/k2/king2_build.blend, built_table.md
$B --background --python pipeline/blender/gallery/kings/king2/bake_king2.py    # the .glb, the three maps, manifest.json
$B --background --python pipeline/blender/gallery/kings/king2/bake_king2_light.py   # the two fire layers; always after bake_king2.py, which writes the manifest anew

# checks by code (no picture opened)
$B --background out/work/k2/king2_build.blend --python pipeline/blender/gallery/kings/king2/count_scales.py   # mesh_scales.json
$B --background out/work/k2/king2_build.blend --python pipeline/blender/gallery/kings/king2/measure_horn_mesh.py   # mesh_horn.json (the horn as the sheet's is read, the cape's scales)
$B --background out/work/k2/king2_baked.blend --python pipeline/blender/gallery/kings/king2/check_cheek.py    # cheek_check.json

# stills (out/work/, never committed)
$B --background --python pipeline/blender/gallery/kings/king2/render_king2.py -- clay out/work/k2/king2_clay_front.png 16
$B --background --python pipeline/blender/gallery/kings/king2/render_king2.py -- maps out/work/k2/king2_maps_front.png 24
# The still tool builds dist/ anew only when the code changed. After a bake alone, bring the new files into dist/ first,
# or the still shows the maps of the last build:
cp public/assets/gallery/kings/king2/* dist/assets/gallery/kings/king2/
npm run still -- --view gallery.king2.close --tier film --size 2720x1530 --name king2_world_close

npx vitest run src/world/gallery/kings/king2.test.ts
```

## The steps of the script, kept apart for the later cut at the waist

`build_king2.py` makes the figure in separate steps, each marked on its faces in the layer `k2_part` of `king2_build.blend` (1 body, 2 eyes, 3 head-dress, 4 beard, 5 robe, 6 cape, 7 what the hands hold): `make_body`, `make_eyes`, `make_headdress`, `make_beard`, `make_robe`, `make_cape`, `make_held`. The robe is one closed tube from the hem to under the cape; the cape is its own closed mantle. No work was done on the broken state.

## What came from the first bay (branch `agent/blender-gallery-bay1`, read with `git show`, its files not edited)

| Taken | From | Where it is now |
|---|---|---|
| the way of baking fire light: Cycles, black world, one torch a layer, diffuse pass without colour. Until follow-up 11 as a point light (colour 1.0, 0.50, 0.15; 260 W); since follow-up 11 with the hall's flame emitter (four spheres, colour 1.0, 0.60, 0.27; 500 W; indirect clamp 6.0; `agent/gallery-architecture` at `41f56e5`), without its glow lights | `pipeline/blender/look/bake_bay1_lightmap.py` | `bake_king2_light.py` |
| the packing: 8-bit RGBA, RGBM power 4, unassociated alpha, the fields of the layer's JSON | the same script, `public/assets/gallery/bay1/fires_left2.json` | `bake_king2_light.py` |
| the binding: decode on the second UV set, added to the irradiance and, times 0.62 plus a warm floor, to the indirect specular term | `src/world/gallery/bay1/rgbm.ts` (`applyRgbmPow4Lightmap`) | `src/world/gallery/kings/king2.ts` (`applyKing2FireLayers`) |
| the type of the layer's data | `src/world/gallery/bay1/rgbm.ts` (`LightmapMeta`) | imported as a type in `king2.ts` |

King 2's own, and different from the bay: two layers in place of one (right 2 at 1.62 m, right 3 at 2.00 m, the nearest of the six torches the look view lights); 2048 where the bay has its own size, 128 samples without the denoiser where the bay has 64 with it, 4 texels of bake margin where the bay has 12; `KING2_LIGHT_INTENSITY` 0.3 where the bay has 1.0 (at 1.0 the gold blew out to flat yellow in the film-tier still); no flicker; no envMap.

## The gold

Set to King 1's values as the lead's audit measured them (sRGB luminance 0.80, metalness 0.88 or above, roughness 0.34): the patina of the folds and the dust lie in albedo and roughness and leave the gold metal; hammer marks, dents and scratches lie in the normal and roughness maps only; what the maps hold is in `manifest.json` (`goldIsMetalCheck`).

## What was found by code, and what is not there

- Scales across the robe's front: the sheet has 8 (7 to 10 by row; `measure_sheet_3.py`, `sheet_table_3.json`); the mesh has 8 to 9 of 18 round (`count_scales.py`, `mesh_scales.json`).
- Scales across the cape: on the sheet a pitch across of about 0.0135 of H where no beard or arm covers it, about 18 across its 0.244 of H (`measure_sheet_4.py`; rough: thin rims are partly missed, so the true pitch is nearer 0.017); the mesh has 6 rows of 30 to 45 round, 21 to 23 on the front half, pitch 0.017 to 0.019 (`measure_horn_mesh.py`). Until follow-up 6 the mesh had 149 scales at a pitch of 0.031.
- The horn: its thickness at five stations is read the same way on the sheet's mask and on a mask of the mesh made by code (`horn_stations.py`); the numbers stand in `sheet_table_4.json` and `mesh_horn.json`.
- The blue: median sRGB on the sheet, beard (76, 77, 115), blue scales (43, 42, 74); in the albedo map, beard (73, 74, 122), blue scales (49, 47, 96) (`measure_sheet_4.py`).
- Scratches: at a line width under a texel of the 2048 maps (first tries) they baked as bright specks on the arms in the close view; they are now broad and shallow (about 8 mm), so they read faint. Fine scratches need a larger map or a detail map in the shader.
- The moustache is the beard's blue stone, a tone lighter, as the sheet shows it; it is not gold.
- The cheek's patches in the close view, found by `check_cheek.py` on the first layers (1024): the head had 60 texels a metre on `UVLightmap` (a face of the mesh 0.12 texel; `UVMap` 267 a metre), and the baked value stepped 32 % (median) across the island seams of the head against 2 % across edges inside an island. The denoiser and the samples were not the cause (the patches stayed at 192 samples without it). Changed for it: head islands 2.2 times larger and hidden shells smaller on `UVLightmap`, layers at 2048, 8 texels between islands, 4 of bake margin. What `cheek_check.json` holds now is the measure after the change.
- Blue stone (beard, blue scales) reads brown in the world: the torch colour holds 15 % blue, and the light's share of 0.3 dims the stones with the gold. The albedo is the sheet's; the hall's light is the lead's to decide.
- The fire layers are a first bake: the blockers are the layout's plain boxes (floor, walls, plinth, ceiling, pillars 1 to 4), not the hall's architecture. The last bake follows when the hall stands.
- The four other torches of the look view are not baked as layers.
- The second state (broken at the waist): no work was done on it.

## Follow-up 7: what was found by code and changed

- The head-dress from the front already matched the sheet (spread, first turn, stations, the horn's area seen from the front: 0.0043 of H squared on the sheet, 0.0044 on the mesh; `horn_stations.py`). The fault was in depth, which the sheet's front view does not show: `measure_depth_glb.py` reads it from the exported model. Cap, front to back: 0.717 m at `c3156a2` against 0.525 m across, now 0.568 m (the skull's back half is drawn in under it). Horn, front to back: 0.294 m, now 0.455 m (the section is 1.45 times deeper than it is wide seen from the front, and the horn starts further back and comes further forward).
- The cap's upper edge: the full width ends at 0.982 of H on the sheet (0.988 on the mesh until now), and the dome over it is at 0.990 at 0.052 of H from the middle (0.997 until now): both are now the sheet's.
- The face: the eyes stand 0.055 of H apart on the sheet (read in its face), 0.047 on the mesh until now, 0.054 now. The nose ends 0.035 of H under the eyes on the sheet and 0.041 on the mesh: it is not made longer. `sculpt_face` moves MPFB's own face: brow ridge out, sockets and eyes back, bags, lines beside the mouth.
- The beard: 18 strands that wave from side to side, in three rows; its albedo is unchanged.
- The steel: albedo median sRGB (152, 157, 165), the cutting edge up to (219, 222, 227), roughness 0.41 (edge 0.25), metalness 1.0.
- No dust in the albedo: the dust on faces that look up is in the roughness only. The dark patina in creases and folds stays in albedo and roughness.
- Knuckles: the fingers swell at their joints along the mesh's own normals; nails are MPFB's own and were not worked.
- The walker's view in Blender, unmarked, for the large form: `render_king2.py -- clay <out.png> 16 walk [zoom]`.
- The head-dress's depth: `blender --background --python pipeline/blender/gallery/kings/king2/measure_depth_glb.py -- public/assets/gallery/kings/king2/king2.glb`.

## Follow-up 8 (Dec 3, 2026): what was measured and changed

- Horn's root: `measure_sheet_5.py` reads the sheet's right horn with a mask of all that is not the backdrop (the
  figure's own mask leaves out the horn's pale highlight); `horn_root.py` reads the sheet's and the mesh's masks the
  same way; `measure_horn_mesh.py` writes the mesh's values to `mesh_horn.json`, the sheet's are in `sheet_table_5.json`.
- Ridges: `measure_sheet_5.py` counts 11 to 12 across the first turn's 0.080 H on the sheet (pitch 0.0067 H);
  `HORN_RIDGE` in `build_king2.py` sets the mesh's pitch, three rings a ridge.
- Beard's blue: `bake_king2.py` names the blue stones in the third channel of its own check pass, measures the
  albedo's median by part and scales the beard's and the moustache's texels so the beard's median is the sheet's
  (76, 77, 115); `albedo_blue.json` holds before and after.
- Eyes: the sheet's eye boxes are gold (shares 0.95 and 0.99), with no blue, pale or dark inlay
  (`sheet_table_5.json`); the eyeballs stay gold. Lid rims and creases: `LID_OUT`, `LID_CREASE`.
- Hands and feet: `KNUCKLE` 0.008 m; `DETAIL` makes the small forms MPFB's own hands and feet carry (nails, joints'
  creases, the toes' partings) stand out more. Nothing is added from outside.

## Follow-up 9 (Dec 3, 2026): what was measured and changed

- The landed hall: `origin/main` (`fa1d941`) is merged; King 2's own newer files are kept. The hall loads King 2
  through `src/world/gallery/kings/loader.ts` (the lead's), not through `king2.ts`; the two close views
  (`gallery.king2.close`, `gallery.king2.face`) stay in `src/core/engine.ts`, lines marked `// King 2`.
- What that loader gives the beard's stone, read from its code and from this king's maps: one standard material
  for the whole figure, metalness and roughness taken from `king2_orm.png` at factor 1.0 (the beard's texels:
  metalness 0.00, roughness 0.63, AO 0.83, written to `albedo_blue.json` by `bake_king2.py`), the normal map at
  0.35, the light sheets `king2_fire_right2` (torch 8) and `king2_fire_right3` (torch 9) summed and tinted to the
  flame's colour, linear (1.0, 0.69, 0.39), and the hall's own capture for the mirror. The beard's albedo, the
  sheet's (76, 77, 115), times that flame colour is sRGB (76, 64, 73): no blue is left in it.
- Ankles: `measure_ankle.py` cuts the exported model every 1 cm from over the toes to 3 cm under the hem and reads
  the outline's steps; `mesh_ankle.json` holds before and after. `ANKLE_SMOOTH` evens the band where the calf's
  and the foot's scales meet; the feet's `DETAIL` now fades out above the toes.
- Fingers: `KNUCKLE` 0.006 to 0.004 m, the other joints' swelling 0.6 to 0.25 of it, `DETAIL_HAND` 0.45 to 0.30.
- The face's fine lines and the scratches are in the normal and roughness maps only (`bake_king2.py`): wavy lines
  on the forehead, two upright lines between the brows, arcs under each eye, short lines from the eyes' outer
  corners, placed from the eyes (`k2_eye_l`, `k2_eye_r`, `k2_cap_edge_z`, written on the object by
  `build_king2.py`); a third direction of scratches, all three deeper.
- The lead's look (10:18 AM MT) reordered the round: moustache, blade, fingers, ankles, lines, scratches.
- Moustache: `measure_sheet_6.py` writes the face's rows between nose and beard to `sheet_table_6.json` (runs of
  pale stone, and the rows' colours every 6 px). The stone is flecked with gold and the runs are noisy, so the path
  was read by hand from the rows' colours and is STATED, not MEASURED: start under the nose's wings at 0.008 H from
  the middle line, height 0.850; corner beside the mouth at 0.034, 0.840; the hanging end's tip at 0.029, 0.805;
  the nose's base 0.852. `MOUSTACHE_PATH` in `build_king2.py` holds it; the heights are moved by what the mesh's
  nose ends lower than the sheet's. The roll is sunk into the lip (it stood 1.2 cm proud of the face).
- Blade: `measure_sheet_6.py` reads the sheet's blade (far from the backdrop's colour, weak in colour): median
  sRGB (166, 150, 144), saturation 0.12. Built: albedo median (152, 157, 165), metalness 1.00, roughness 0.43
  (the honed edge 0.24). A picture gives no metalness or roughness. The steel is left as it is.

## Follow-up 10 (Dec 3, 2026, read 10:46 AM MT)

- Moustache and mouth: `MOUSTACHE_PATH` now starts at the face's middle line and is a flat band over the whole upper
  lip (radius half the sheet band's 0.0104 H, `MOUSTACHE_DEEP` 0.55 of it in depth), its ends flat on the beard
  (found by a ray on the beard's own front). The beard's upper edge lies low under the mouth between the hanging
  ends, rises to the moustache's corner and runs on to the ears, so beard and moustache join at both sides.
- Eyes: MPFB's own eye-height targets close the lids a little (`EYE_LID` 0.15; 0.7 and 0.35 read as shut from the
  aisle), and the upper lid's edge is drawn down over the eyeball (`LID_DROP` 0.07 of the eyes' distance). A sliver
  of the lid's fold still stands before each eyeball's outer part; an evening of the corner did not take it away
  and was left out again.
- Fingers: `measure_sheet_7.py` reads the four fingers' pitch down the fist on the rod: 0.0146 H (17 px). The mesh's
  fingers (twice the median distance of the middle part's vertices from the bone's line) were 0.0163 H in the mean;
  each finger is drawn in toward its bones' lines by 0.895. Knuckle swelling 4 mm to 2 mm, `DETAIL_HAND` 0.30 to
  0.12, MPFB's finger-distance target 0.5 to 0.25.
- Blues: `measure_sheet_7.py` reads the pixels of hue 200 to 260 degrees alone: beard median sRGB (76, 77, 116),
  saturation 0.34; blue scales (43, 42, 75), saturation 0.45; in the moustache's box 5 such pixels only (pale stone
  flecked with gold). `bake_king2.py` reads the same in the albedo, part by part, and scales each part's texels so
  the median of its blue-hued texels is the sheet's (`albedo_blue.json`: sheet, before, now).
- Blade: `STEEL_SRGB` (128, 152, 198), `STEEL_METAL` 0.30, roughness 0.46 to 0.60 (the edge 0.34); before
  (158, 163, 172), 1.00, 0.36 to 0.50 (0.24). Tried on the landed hall by changing the blade's texels in `dist/`
  only: the blade's box in the face view read median sRGB (60, 29, 14), saturation 0.79 before; (59, 42, 34), 0.41
  with these values; the cap's gold beside it 0.92. In neutral light the albedo is bluer than the sheet's blade.
- Face lines: cut three times as deep in the normal map (bump distance 0.010 to 0.030), roughness +0.40, and they
  carry the folds' dark patina in the albedo (`FACE_LINE_DARK` 0.70); the gold in them stays metal.
- `render_king2.py -- clay <out> <samples> face [zoom]`: the world's face view, for working looks.
- On the landed hall after a fresh build, this take (boxes measured by code on the stills, before / after): the
  blade in the face view median sRGB (60, 29, 14), saturation 0.79 / (58, 41, 33), 0.44; in the close view
  (48, 22, 16), 0.74 / (47, 29, 20), 0.44; the cap's gold beside it (167, 85, 12), 0.92; the beard (30, 13, 8) /
  (31, 13, 8). Albedo, blue-hued texels alone, before / now: beard (71, 72, 119), 0.405 / (76, 77, 116), 0.347;
  blue scales (49, 47, 95), 0.51 / (43, 42, 75), 0.446; moustache (82, 84, 121), 0.328 / (88, 90, 118), 0.263.
- Two `npm run still` started at the same moment each build `dist/` and collide: start the second after the first
  has begun to draw.

## Follow-up 11 (Dec 3, 2026, read 11:39 AM MT)

State: in work.

- Merged `origin/main` twice, keeping King 2's own newer files: `6a4042b` (as `b70be81`) and `76b7899`, the third landing
  (as `a6e35af`). Every hall still of this round is made on `76b7899`'s hall and light.
- The beard's blue by the lit ridges (`measure_sheet_8.py`, `sheet_table_8.json`, MEASURED on `T-D`): the upper
  quarter by lightness of the beard's blue-hued pixels has the median sRGB (99, 100, 139), saturation 0.284, hue
  238.6 degrees; the lower quarter (56, 56, 91); all (76, 77, 116). `bake_king2.py` now sets the ridge and the groove
  colour apart (`BEARD_RIDGE`, `BEARD_GROOVE`) and scales the beard's texels so that the upper quarter's median is
  the sheet's. Albedo after the bake (`albedo_blue.json`): beard ridges (99, 100, 139), grooves (62, 61, 96);
  moustache ridges (99, 100, 139). The beard's roughness went from 0.62 to 0.80 (`BEARD_ROUGH`), metalness 0, so the
  stone gives less of the warm mirror.
- Fire sheets (`bake_king2_light.py`): baked again with the hall's emitter as measured by the audit
  (`agent/gallery-architecture` at `41f56e5`): four flame spheres over the fire point, 500 W together, colour
  (1.0, 0.60, 0.27), indirect clamp 6.0. Before: one point light, 260 W, colour (1.0, 0.50, 0.15), clamp 1.0. The
  JSON beside each sheet now names `emitter`, `lightWatts`, `lightColor`, `lightReachM`, `indirectClamp`; the lead's
  loader reads `lightColor`. The hall's small glow lights (reach 1.5 m) are left out.
- Eyes: the iris ring and the pupil are cut into the eyeball's maps (`IRIS_R`, `IRIS_DOWN`), dark, looking down to the
  aisle; the lids' rolls are stronger (`LID_OUT` 0.065 to 0.095, `LID_LOW` 0.6 to 0.9). They are MPFB's own lids,
  moved; no lid is made new. Seen in the clay face look: at each eye's outer corner a small tongue of skin still
  stands before the eyeball; two tries to mend it by script (evening the corner; moving only the skin that faces
  the aisle) did not help or tore the upper lid, and were taken out again.
- Fingers: MPFB's own joints and nails made to stand out more (`DETAIL_HAND` 0.12 to 0.22, `KNUCKLE` 0.002 to 0.003).
- Maps from the sheet: two generated surface sheets, one take each of 4 (see "Generated pictures" above and
  `generated/RECIPE.md`). Scales: the stone's cloud and veins from the generated sheet over the colour named from
  `T-D`, a lighter heart inside the gold rim (`HEART`). Gold: the wear sheet in roughness and normal only.
- In the hall of `76b7899` (MEASURED by `measure_hall_11.py` on unmarked stills, `hall_table_11.json`; the stills
  themselves stay under `out/work/`): face view, beard box: median sRGB (30, 13, 9), its upper quarter by lightness
  (95, 62, 54), no pixel of blue hue (200 to 260 degrees). The albedo's ridges have blue over red 1.40; in the hall
  0.57: the hall's warm light takes it down to 0.41 of the albedo's. The fire's colour is (1.0, 0.60, 0.27): an
  albedo needs blue over red above 3.7 to keep a blue hue under it alone; the sheet's ridges have 1.40. King 1 at the
  look view: the blue-hued pixels inside his projected box have the median (5, 3, 26) against his albedo's blue
  (39, 63, 237), blue over red 5.2 against 6.1; the box also holds the painted wall behind him, which is not
  separated (UNKNOWN which pixels are his stripes).
- Fire sheets, before and after (MEASURED from the bake): right 2: peak 4.69 to 10.64, mean 0.0230 to 0.0492;
  right 3: peak 2.91 to 8.69, mean 0.0195 to 0.0410. On him in the hall, face view, cap gold: (167, 85, 12) on the
  hall of `fa1d941` before, (184, 103, 17) on the hall of `76b7899` now; the hall changed between the two as well.
  Blade, face view: (58, 41, 33) before, (64, 45, 36) now.
- Gold check after the bake (`manifest.json`): metalness mean 0.906, roughness mean 0.356. Triangles 40,170.
- Commands for the stills: as in "Commands" above; the look view for King 1's stripes:
  `npm run still -- --view gallery.look --tier film --size 2720x1530 --name king2_look_w`, then
  `python3 pipeline/blender/gallery/kings/king2/measure_hall_11.py <face still> <world still> <look still>`.

## Follow-up 12 (Dec 3, 2026, read 12:29 PM MT)

State: in work.

- Merged `origin/main` at `d39472b` (as `67f961d`), keeping King 2's own newer files. Every hall still of this round
  is made on that hall and light.
- The skin tongue at each eye's outer corner. Its cause, found by building with one constant changed at a time and
  looking at unmarked clay looks: the lids' rolls (`LID_OUT`), two bands (the upper roll and the lower rim) that ran
  across the eye's whole width, over both corners, and met at the outer corner; with `LID_OUT` 0 it was gone. MPFB's
  eye targets and `LID_DROP` did not make it. What the two mends of follow-up 11 did: (1) the corner's vertices were
  evened toward the mean of their neighbours three times: no change to the eye, since the rolls' bands pushed the same
  vertices out again; (2) only skin whose normal faces the aisle was moved: the tongues stayed and the upper lid tore
  (a dark split over the eye). Both were taken out. Now (`build_king2.py`, `sculpt_face`): after the large-form pass
  the eye's opening is measured on the mesh by rays from the front (where the eyeball shows between the lids): 0.41 of
  the eyes' distance d wide, 0.21 to 0.22 d high. The rolls follow the measured upper and lower edges and end before
  the corners (`LID_REACH`: full to 0.50 of the opening's half width, none from 0.88), so the corners' vertices stay
  where MPFB's base and its targets put them.
- The eyes' large form: brow ridge `BROW_OUT` 0.10 to 0.15 d; the eyes less deep `EYE_IN` 0.06 to 0.035 d; the eyeball
  fuller `EYE_FULL` 0.04 to 0.065 d; the upper lid's edge less far down `LID_DROP` 0.07 to 0.03 d; the lower rim
  `LID_LOW` 0.9 to 0.5 of the upper roll. MEASURED in the scene by `measure_eyes_12.py` (rays from the face still's
  camera at a net over each eyeball's disc), `dedd0cb` against now: the part of the disc that shows 0.187 and 0.178
  (left, right) to 0.341 and 0.291; the opening's height 0.170 d to 0.206 d; its width 0.285 and 0.257 d to 0.431
  and 0.380 d. The sheet's eyes are gold on gold: their line lies at 0.8995 H, their distance is 0.055 H; the
  opening's height on the sheet is not measured by code (UNKNOWN).
- The nose's base: the sheet 0.852 H, before 0.840 H, now 0.8524 H (measured on the mesh by the moustache's step).
  The lower face between the lower lids and the chin is moved in height as one (`NOSE_BASE_SHEET`, `NOSE_LIFT_GAIN`);
  the nose keeps its length. The beard's top went from 0.850 to 0.854 H with it (the sheet 0.851).
- The hands: MPFB's own detail at the hands `DETAIL_HAND` 0.22 to 0.26, at the fingers' last parts (its own nails)
  `DETAIL_NAIL` 0.55 (before 0.22, as the hand); the knuckles' swell `KNUCKLE` 3.0 mm to 4.5 mm (the other joints a
  quarter of it). The joints' folds are in the normal and roughness maps only (`bake_king2.py`, `FOLD_W`): at each of
  the 20 middle and end joints one fold across the finger and a fainter one to each side, 3.2 mm half width, from the
  joints' places and planes that `build_king2.py` stores (`k2_folds`). The fingers' thickness stays the sheet's
  0.0146 H. Knuckles, folds and nails are not measured on the sheet (a fist is about 40 pixels there): UNKNOWN.
- Maps from the sheet: two more generated sheets, one take each of 4 (rows above, `generated/RECIPE.md` 3 and 4): the
  beard's strands and the blade's steel. Each gives its tone only; the beard's colour stays the sheet's: albedo ridges
  (99, 100, 139) against the sheet's (99, 100, 139), grooves (57, 56, 86) against (56, 56, 91), all (77, 77, 111)
  against (76, 77, 116). Gold: metalness mean 0.905, roughness mean 0.357. Takes so far: stones 1 of 4, gold wear 1
  of 4, beard 1 of 4, steel 1 of 4.
- Levels of detail (read by code; nothing made): `config/showcase.json` `budgets.rough` gives the rough tier 200,000
  triangles, 100 draw calls and 256 MB of textures for the whole view; `kit/03-METHOD.md` asks for "lighter copies.
  The same things at lower triangle counts and smaller maps". King 2 has one copy: 40,170 triangles, three maps and
  two fire sheets at 2048. Eight kings at that weight are 321,360 triangles, over the rough budget alone. Needed: a
  lighter copy of about 10,000 triangles or fewer with maps at 1024 or 512 and its normal map baked from the full
  mesh, and the fire sheets baked on its own second UV set. None is made.
- The second state (read by code; no work done on it): `world/layout.json` has the solid "Fallen king across the aisle
  (King 2 in P12), broken open at the waist", centre [0.677, -3.15, -101.137], size [3.5, 0.7, 1.0], turned -155.5
  degrees, basis ESTIMATED, only in 13a, 13b and P12. `parts/PARTS.json` has `escape.king-lying-broken-across-the-aisle`,
  "King lying broken across the aisle (a second state of King 2)", state "stand-in", method "mesh", area 9.
- In the hall of `d39472b` (MEASURED by `measure_hall_11.py` on unmarked stills that stay under `out/work/`), follow-up
  11 against now: face view, beard box median (30, 13, 9) to (28, 11, 8), its upper quarter (95, 62, 54) to
  (87, 56, 49), no pixel of blue hue in either (the audit's task 17; the albedo stays the sheet's); the blade
  (64, 45, 36) to (64, 45, 37); the cap's gold (184, 103, 17), the same. Fire sheets baked again on the new mesh:
  right 2 peak 14.69, mean 0.0506; right 3 peak 11.15, mean 0.0415.
- Commands added: `blender --background out/work/k2/king2_build.blend --python pipeline/blender/gallery/kings/king2/measure_eyes_12.py`.
- Working looks only (not part of the recipe): `K2_SET="NAME=value,..."` sets constants of `build_king2.py` for one
  run and `K2_BLEND` names the build's file, read by `render_king2.py` too.

## Follow-up 13 (Dec 3, 2026, read 1:10 PM MT)

State: in work.

- Merged `origin/main` twice, keeping King 2's own newer files: at `da11177` (as `a49ff7a`) at the round's start, and
  at `b3e0326` (as `e42536f`) before the hall stills. `config/look.json` there has `galleryLighting.flameColorLinear`
  [1.0, 0.56, 0.42] (0.24 at `da11177`). Every hall still of this round stands on `b3e0326`.
- Measured on `T-D` by code (`measure_sheet_13.py`, table `sheet_table_13.json`; d is the eyes' distance, 64 pixels):
  the eye's opening between the lids' two dark lines 6 pixels, 0.094 d, 0.0052 H, both eyes; the upper lid's plate
  from its edge to the dark line under the brow 0.094 d; the gold face's width at 0.870 H 0.1177 H; the fingers'
  pitch on the fist round the roll (the dark gaps between the fingers) 21 pixels, 0.018 H; the gold arm's lightness
  p05 0.066, p50 0.273, p95 0.406 (p05 over p50 0.241). The knuckles' height over the hand's back cannot be read from
  a front view; no number is given for it.
- The face's large form (`build_king2.py`, `sculpt_face`): the cheeks widened at the cheekbones (`CHEEK_WIDE` 0.03,
  `CHEEK_FULL` 0.05): the mesh at 0.870 H 0.1152 H to 0.1176 H (the sheet 0.1177 H); the brow `BROW_OUT` 0.15 to
  0.18 d (0.22 read as a block); the sockets `EYE_IN` 0.035 to 0.045 d. The baked face lines that cut the face
  (the lead: "sharp creases", "a mask") are faint and soft now (`bake_king2.py`: `FACE_LINE_DARK` 0.70 to 0.25, their
  bump 30 mm to 10 mm, wider ramps, the arcs under the eyes at 0.45 and fewer).
- The lids: the upper lid's plate and its crease by the sheet's measure (`LID_PLATE` 0.094 d; the crease lay 0.16 d
  over the edge until then). A first try closed the opening to the sheet's (0.12 d) and laid the lids on the
  eyeball's dome: from the walker's place 0.07 of the eyeball's disc showed and the eyes read shut, and the lids'
  rims crumpled; taken out. From the walker's place now (`measure_eyes_12.py`): the opening 0.166 d high (0.206 d in
  follow-up 12; the sheet, from the front, 0.094 d), 0.427 and 0.376 d wide; 0.255 and 0.219 of the disc show (0.341
  and 0.291 before: the brow is heavier and the eyes lie deeper).
- The nails as form: on each of the ten fingers' last parts, on the side away from the palm, the nail's plate is laid
  flat and sunk by `NAIL_SINK` 0.10 of the finger's half thickness; its root and sides are a groove in the normal and
  roughness maps (`k2_nails`, `bake_king2.py`). From the front the nails face the body and the fists' undersides: they
  do not show in the front stills. The fingers' pitch on the mesh between the middle joints, in 3D: 0.026 H (the
  sheet's 0.018 H is read in the picture's plane; not like for like); the fingers' thickness stays 0.0146 H.
- The gold: wear from the generated sheet, take 3 of 4 (rows above; `generated/RECIPE.md`, 2). Its dark patches are a
  patina in the albedo and in the roughness; the hollows' patina from the mesh's own creases is wider and darker.
  Metalness mean 0.906 (0.905), roughness mean 0.468 (0.357). On the maps still in neutral light the arm's lightness
  is p05 0.275, p50 0.372, p95 0.857, p05 over p50 0.738 (follow-up 12: 0.286, 0.394, 0.973, 0.727): the mirror's
  peak is down, the hollows are not as dark as the sheet's 0.241, whose darks are also its light's shadows.
- The beard: generated sheet, take 2 of 4 (wavy strands). Its colour stays the sheet's: albedo ridges (99, 100, 139),
  grooves (58, 56, 82), all (75, 74, 107). Steel 1 of 4 and stones 1 of 4 as before; no new take of them this round.
- The fire sheets were baked again on the new mesh after the maps (a first run in this round read the old mesh's
  file and was thrown away): right 2 peak 10.10, mean 0.0486 (follow-up 12: 14.69, 0.0506); right 3 peak 13.07, mean 0.0400 (11.15, 0.0415).
- In the hall of `b3e0326` (`measure_hall_11.py` on unmarked stills that stay under `out/work/`): face view, follow-up 12 (flame blue 0.24) against now (0.42): the beard box median (28, 11, 8) to (26, 10, 10), its upper quarter (87, 56, 49) to (88, 53, 63), no pixel of blue hue in either; the blade (64, 45, 37) to (58, 40, 38); the cap's gold (184, 103, 17) to (165, 80, 16). The albedo stays the sheet's; no colour is set for the hall.
- Not begun, as ruled: the second state and a lighter copy.
- Commands added: `python3 pipeline/blender/gallery/kings/king2/measure_sheet_13.py out/work/k2/maps_f13.png`.

## Follow-up 14 (Dec 3, 2026, read 2:00 PM MT)

State: in work.

- Merged `origin/main` twice, keeping King 2's own newer files: at `d8df2fc` (as `7caa956`) at the round's start, and
  at `a9f5c5d` (as `cfbf1ec`) before the hall stills. Every hall still of this round stands on `a9f5c5d`. No colour is
  set for the hall.
- The lids, built to the sheet from its own view (`build_king2.py`: `LID_OPEN` 0.094 d, `LID_LOW_SHARE` 0.25,
  `LID_OPEN_TRIM`, `LID_HOOD` 0.05 d; `render_king2.py` has a working look `front`, level with the eyes;
  `measure_eyes_14.py` measures from both places; d is the eyes' distance, 0.189 m). Only the lids' outer skin is
  drawn before the eyeball, and only where the opening was higher than the sheet's; the rims stay behind it; the
  hooded fold lies over the lid's plate, heavier outward. A first try pushed the socket's faces before the eyeball
  and shut the eyes; a second scaled the whole opening and narrowed its width; both taken out.
  The opening, sheet 0.094 d from its own view: front, level: 0.169 d before, 0.092 (left) and 0.095 (right) d
  after, 0.305 d wide (0.397), 0.088 of the eyeball's disc shows (0.234). From the walker's place: 0.166 and
  0.169 d before, 0.092 and 0.089 d after, 0.344 and 0.299 d wide (0.424, 0.377), 0.091 and 0.076 of the disc
  (0.254, 0.219). From the walker's place the eyes read shut in the hall still (the face still of this round is
  that view); the lead rules on it.
- The jaw (`JAW_IN` 0.09, heights 0.790 to 0.876 H): the head's width before the ears at 0.855 H 0.1155 to 0.1091 H
  (the sheet's outline 0.1117 H at 0.855 H, 0.1005 to 0.1057 H at 0.860 to 0.865 H). The cheeks at 0.870 H stay
  0.1176 H (0.1177). The bare face's length over its greatest width stays 0.80 (the sheet 0.77; the length 0.107 H
  on both); the head with the ears 0.134 H wide (0.138 H); the ears' lower end 0.865 H (the sheet near 0.87 H).
- The beard rising to the ears (`beard_on_jaw()`): the head's own skin under the sheet's line (`BEARD_LINE`,
  `BEARD_LINE_TOP` 0.8575 H), before the ears, cut by a plane and given the beard's material, 6 mm out; 218 faces.
  On the maps still (`measure_sheet_14.py`, `sheet_table_14.json`) the blue reaches up to 0.860 H at the sides
  (0.845 before; the sheet 0.855); its width at 0.850 and 0.855 H is 0.129 and 0.131 H (the sheet 0.112: mine is
  wider there). The jaw's beard is a smooth panel beside the strands. The moustache is thinner (radii 0.0034 to
  0.0040 H).
- The fingers' pitch (`FINGER_PITCH` 0.018 H; the fingers drawn together along the row of their middle joints,
  the roots stay): in the front view's plane 0.0241 (left) and 0.0258 (right) to 0.0174 and 0.0186 H; between the
  middle joints in 3D 0.0260 to 0.0188 H; the sheet 0.018 H. The thickness stays 0.0146 H.
- The gold's hollows (`bake_king2.py`): the hollows' ramp wider and its mix toward the patina 0.80; the creases'
  patina 0.72 on gold; a third, wide occlusion (0.30 m) on gold only, 0.60 in the albedo and in the roughness. All
  in albedo and roughness; metalness mean 0.905 (0.906), roughness mean 0.515 (0.468); the gold's albedo median
  (213, 183, 111) to (160, 137, 84). The arm on the maps still in neutral light: p05 0.219, p50 0.316, p95 0.796,
  p05 over p50 0.692 (before 0.275, 0.372, 0.857, 0.738; the sheet 0.066, 0.273, 0.406, 0.241). Not reached: the
  median and the peak came down with the hollows. The sheet's darkest fifth lies where its own light casts shadow
  (stated, not measured).
- The beard's middle (`measure_beard_14.py`; the faces of the beard's middle third, its sides and the gold cheeks
  found on the mesh, sampled in the albedo and in the two fire sheets):
  the sheet's middle (84, 84, 122), ridges (108, 108, 144); the albedo there (73, 73, 107) before, (73, 73, 109)
  after, ridges (106, 107, 148); the sides (74, 74, 109). Under a white light: front (63, 63, 87); the walker's view
  (61, 61, 84), ridges (78, 78, 105): blue. In the hall, the walker's view: (19, 6, 5) before and after, ridges
  (44, 22, 28). The fire sheets right 2 and right 3 together, mean linear RGB: the beard's middle (0.185, 0.090,
  0.032), its sides (1.323, 0.768, 0.338), the gold cheeks (0.916, 0.517, 0.216): the middle gets 0.14 of the
  sides' light and a sixth of its red in blue. The light makes it black, not the map. The map's part: the creases'
  patina on the beard and the moustache 0.62 to 0.10; the albedo's middle is 0.87 of the sheet's middle by its red
  and green and is left there (the whole beard's median (76, 76, 110) against the sheet's (76, 77, 116)).
- In the hall of `a9f5c5d` (`measure_hall_11.py`): the face view's beard box (26, 10, 10) to (25, 9, 10), its upper
  quarter (88, 53, 63) to (83, 49, 59), no pixel of blue hue; the blade (58, 40, 38) to (60, 41, 41); the cap's gold
  (165, 80, 16) to (144, 65, 12).
- The fire sheets, baked again on the new mesh: right 2 peak 13.76, mean 0.0440 (10.10, 0.0486); right 3 peak
  14.10, mean 0.0373 (13.07, 0.0400). Triangles 40,962 (40,170).
- Generator: no new take this round. The gold's wear 3 of 4 (take 3 in use), the beard 2 of 4 (take 2), steel 1,
  stones 1.
- Not begun, as ruled: the second state and a lighter copy.
- Commands added: `blender --background <a build's .blend> --python pipeline/blender/gallery/kings/king2/measure_eyes_14.py`;
  `python3 pipeline/blender/gallery/kings/king2/measure_sheet_14.py out/work/k2/maps_f14.png`;
  `blender --background out/work/k2/king2_baked.blend --python pipeline/blender/gallery/kings/king2/measure_beard_14.py`,
  then `python3 pipeline/blender/gallery/kings/king2/measure_beard_14.py <maps still> <walker's view, white light> <hall face still>`.

## Follow-up 15 (Dec 3, 2026, read 2:43 PM MT)

State: in work.

- `origin/main` stood at `a9f5c5d` at the round's start (in this branch since `cfbf1ec`) and at `57c9359` before
  the hall stills: merged as `6826ff2`, keeping King 2's own newer files. Every hall still sent this round stands
  on `57c9359`. No colour is set for the hall.
- Two takes this round: `b5fb906` had 43,598 triangles, 17.4 % over King 1's, and the test of the files failed
  there (it allows 15 %); `35ea035` is the take again with the jaw's beard cut once, not twice: 41,970 triangles,
  7 tests pass. The numbers below are the second take's.
- A correction of my own number. The sheet's eye opening that I gave as 0.094 d was the upper lid's plate (crease
  to edge), not the opening. Measured again by code (`measure_sheet_15.py`, `sheet_table_15.json`; d is the eyes'
  distance, 64 px on the sheet): the opening, upper lid's edge to lower rim, is 0.172 d (the left eye on the sheet)
  and 0.156 d (the right), mean 0.164 d; the lid's plate above it 0.078 and 0.094 d. The eyes are built to 0.164 d
  (`LID_OPEN` 0.164, `LID_OPEN_TRIM` 0.010), not to 0.094 d.
- The eyes by measure (`measure_eyes_14.py`): front, level: 0.092 and 0.095 d high before, 0.157 d after, 0.397 d
  wide (0.305), 0.218 and 0.217 of the eyeball's disc shows (0.088). From the walker's place: 0.092 and 0.089 d
  before, 0.148 d after, 0.424 and 0.377 d wide (0.344, 0.299), 0.231 and 0.198 of the disc (0.091, 0.076): 1.06
  and 0.91 of the front's share (the rule asks for a half at least). In follow-up 14's take the walker's share was
  1.03 and 0.86 of the front's as well: the share was not what made the eyes read shut, the opening was too low.
  The eyeball was not moved (`EYE_FULL` 0.065) and the lid's edge was not thinned.
- The head's form (`measure_sheet_14.py` on the maps still, `sheet_table_14.json`): the bare face's length over its
  greatest width 0.80 to 0.77 (the sheet 0.77; the length 0.107 H on both); the head with the ears 0.134 to
  0.139 H (0.1383); the blue's width at 0.850 H 0.129 to 0.1117 H (0.1117), at 0.855 H 0.131 to 0.110 (0.1117).
  The ears (`EAR_END` 0.866 H, `EAR_WIDE` 0.16): the lobes end at 0.866 H (0.847 before; the sheet 0.865 to
  0.870) and the ears stand wider; under them the head is drawn in to the jaw. The jaw's loop reaches further
  (1.25 d). Still apart: the gold's width at 0.865 H 0.120 H (the sheet 0.106).
- The beard's middle, what takes the light (`measure_beard_15.py`: 8 rays from each face of the beard's middle
  third to the flames of torches right 2 and right 3, which stand 1.55 m and 1.95 m to his sides and only 0.45 m
  before his middle, so their light falls at about 7 degrees to the beard's front). Before: 0.028 of the rays arrive;
  0.536 leave faces that look away; 0.425 are stopped by the beard itself (the next strand, 8.5 mm away at the
  median); 0.012 by the body; none by the fists, the roll or the sickle. The scales under the beard: 0.33 arrive.
  The cause: the grooves' depth (10 mm each way at 20 mm from ridge to ridge). The mend: the grooves 2 mm each way
  (`BEARD_GROOVE_DEEP`), the locks' steps 6 mm (`BEARD_LOCK_DEEP`); the strands are carried by the maps. After:
  0.206 of the rays arrive, 0.178 stopped by the beard. The fire sheets' light, mean of linear RGB: the beard's
  middle 0.102 to 0.310; its sides 0.809 to 1.484; the scales under it 0.238 to 0.208. The middle now takes 1.5
  times the light of the scales under it (0.43 before).
- The jaw's beard (`BEARD_ON_JAW` 0.003 m, `BEARD_JAW_OUT` 0.055 H, `JAW_STRAND` 0.0015 m at a pitch of 0.020 m):
  the panel ends before the ear lobes, is cut finer (612 faces) and raised in upright ridges at the beard's own
  pitch. The ridges are shallow: in the clay the jaw's beard and the beard's front still read nearly smooth.
- The gold's dark (`bake_king2.py`): the wear sheet's dark patches darken the albedo only where the mesh's own
  cavity is (occlusion within 0.15 m, ramp 0.12 to 0.50); a tenth of them is left on the rounds. The creases'
  patina on gold 0.72 to 0.88; the wide occlusion (0.30 m) ramp 0.22 to 0.62, its mix 0.60 to 0.88. Albedo and
  roughness only: metalness mean 0.906 (0.905), roughness mean 0.520 (0.515). The arm on the maps still: p05
  0.293, p50 0.468, p95 0.871, p05 over p50 0.626 (before 0.219, 0.316, 0.796, 0.692; the sheet 0.066, 0.273,
  0.406, 0.241). Not reached: with the patches off the rounds the arm's median rose; the arm is a round with few
  cavities of its own. The fourth take of the gold's wear was not made: a wear sheet does not move the cavities.
- The fire sheets, baked again on the new mesh: right 2 peak 19.99, mean 0.0460 (13.76, 0.0440); right 3 peak
  13.48, mean 0.0381 (14.10, 0.0373). Triangles 41,970 (40,962).
- In the hall of `57c9359` (`measure_hall_11.py`), the face view (the walker's place): the beard's box (25, 9, 10)
  to (59, 33, 43), its upper quarter (83, 49, 59) to (123, 82, 103); the blade (60, 41, 41) to (60, 41, 40); the
  cap's gold (144, 65, 12) to (169, 86, 18). The values before stood on `a9f5c5d`; `57c9359` changes 4 lines of
  `config/look.json`, which is not King 2's (on `a9f5c5d` the first take gave the same beard box, (59, 33, 43)). The beard's middle is no longer black; under the warm light its hue
  is 337 degrees (violet), and no pixel of it has a blue hue (200 to 260 degrees). No colour was changed.
- Generator: no new take this round. The gold's wear 3 of 4 (take 3 in use), the beard 2 of 4 (take 2), steel 1,
  stones 1.
- Not begun, as ruled: the second state and a lighter copy.
- Commands added: `python3 pipeline/blender/gallery/kings/king2/measure_sheet_15.py` (the eye's opening on the
  sheet); `blender --background out/work/k2/king2_baked.blend --python pipeline/blender/gallery/kings/king2/measure_beard_15.py`
  (the rays), then `python3 pipeline/blender/gallery/kings/king2/measure_beard_15.py` (the fire sheets' light there).

## Follow-up 16 (Dec 3, 2026, read 8:53 PM MT)

State: in work.

- `origin/main` `a3ca19a` merged as `70f2e4a` at the round's start; `f2e7c96` (records only: `audio/LEDGER.csv`,
  `kit/CLOCK.json`, `kit/PROGRESS.md`, `out/status/status.txt`) merged as `a86c68e` before the hall stills. Every
  hall still sent this round stands on `f2e7c96`. No colour is set for the hall.
- The mouth (`build_king2.py`): MPFB's `mouth-angles-down` 0.6 to 0.25 (`MOUTH_DOWN`); new: `mouth-lowerlip-volume-decr`
  0.6, `mouth-upperlip-volume-decr` 0.3, `mouth-scale-vert-decr` 0.35. Seen in the clay: a closed line, nearly
  level. No number of the sheet's mouth was measured: its mouth lies under the moustache.
- The eyes out of the brow's shadow: the brow's ridge stands out less (`BROW_OUT` 0.18 to 0.14), the eyes lie less
  deep (`EYE_IN` 0.045 to 0.030). In the maps: the eyeball's patina 0.72 to 0.45 of the grime, the iris' ring 0.9
  to 0.75; the wide hollows' dark weighs 0.50 on the head (0.88 before). The opening stays the sheet's, as ruled
  (`measure_eyes_14.py`): front, level 0.157 to 0.160 d high (the sheet 0.164), 0.397 d wide, 0.218 to 0.222 of the
  eyeball's disc; from the walker's place 0.148 and 0.151 d, 0.427 and 0.380 d wide, 0.236 and 0.202 of the disc.
- The gold at 0.865 H: the ear lobes end at 0.869 H (`EAR_END`, 0.866 before) and the head's sides are drawn in
  under them (`NECK_GOLD` 0.104 H, between 0.856 H and the lobes). On the mesh 0.1047 H; on the maps still
  (`measure_sheet_14.py`) 0.120 to 0.1117 H (the sheet 0.1057). At 0.870 H 0.1237 (the sheet 0.1314). The face's
  length over width stays 0.77, the head with the ears 0.1383 H, the blue at 0.850 H 0.1117 H.
- The beard's strands as form: four columns a strand (`NU` 37 to 73): the groove's foot 4.5 mm behind
  (`BEARD_GROOVE_DEEP`, 2 mm before), two shoulders, the crown 1.5 mm before them (`BEARD_CROWN`); the shoulders'
  and the grooves' edges are sharp. The beard's back and top are cut four columns wide (they do not show).
  Triangles 41,970 to 42,708 (the test allows 42,724).
- The beard's blue (`measure_sheet_16.py`, `sheet_table_16.json`: one box, (1020, 400, 1105, 455), in the sheet
  and in the maps still, the blue-hued pixels alone). The sheet: (89, 88, 122), hue 241.5 degrees (p10 to p90
  235.5 to 253.0), saturation 0.287, value 0.478. The maps still before: (65, 65, 89), 240.0 degrees, 0.265, 0.349.
  After: (69, 69, 108), 240.0 degrees, 0.363, 0.424. By this measure the albedo's hue was the sheet's already
  (240 against 238.6 to 241.5 degrees; red equals green in both); the violet of the hall stills is the hall's warm
  light on a blue stone. What stood apart in the same kind of picture was value and saturation, and those were
  raised in the albedo (`BEARD_HUE` 238.6, `BEARD_SAT` 1.28, `BEARD_VAL` 1.30, beard and moustache): the albedo's
  median (77, 78, 113) to (87, 89, 144), saturation 0.313 to 0.391, its ridges (100, 101, 142) to (115, 116, 181).
  The sheet's whole beard is (76, 77, 116), 0.34; its ridges (99, 100, 139): the albedo now stands above the
  sheet's pixels, so that the lit still comes nearer to the sheet's (its value is still under: 0.424 against 0.478;
  its saturation is over: 0.363 against 0.287). The stones of the scales were the yardstick that the still's light
  is the sheet's (red 0.40 against 0.376, green 0.31 against 0.275, blue 0.29 against 0.29 in value).
- The gold's hollows on the arms (`bake_king2.py`), two takes of the maps. First: the wide occlusion 0.30 to
  0.45 m, its ramp 0.22-0.62 to 0.14-0.50, its weight 0.88 to 0.97 on the body: the arm's p05 over p50 0.626 to
  0.598 only. Seen from the front an arm's faces look at open air; only its turning sides look at the chest, the
  other arm and the cape. Second (in use): between the waist and the shoulders a second ramp of the same occlusion
  begins at 0.05 (`ARM_TURN` 0.05 to 0.30, weight 0.72). The arm on the maps still (`measure_sheet_13.py`): p05
  0.293 to 0.235, p50 0.468 to 0.465, p95 0.871 to 0.824, p05 over p50 0.626 to 0.506 (the sheet 0.066, 0.273,
  0.406, 0.241). Not reached. Albedo and roughness only: metalness mean 0.905 (0.906), p05 0.902; roughness mean
  0.526 (0.520). The sheet's arm is darker as a whole (p50 0.273 against 0.465) and its dark lies on the arms'
  lower halves, where the sheet's light does not reach; the gold's own tone was not changed (the lead's 0.80).
- The fire sheets, baked again on the new mesh: right 2 peak 9.23, mean 0.0444 (19.99, 0.0460); right 3 peak
  12.23, mean 0.0371 (13.48, 0.0381).
- The beard's middle and the fires (`measure_beard_15.py`): 0.206 to 0.226 of the rays arrive, 0.178 stopped by the
  beard (0.178); the fire sheets' light on the middle 0.310 to 0.342, the sides 1.484 to 1.420, the scales under
  it 0.208 to 0.207. The deeper grooves took no light from the middle.
- In the hall of `f2e7c96` (`measure_hall_11.py`), the face view: the beard's box (59, 33, 43), hue 337 degrees, to
  (61, 34, 57), hue 309 degrees; its upper quarter (123, 82, 103) to (133, 92, 136); the blade (60, 41, 40) to
  (61, 42, 42); the cap's gold (169, 86, 18) to (168, 85, 18). The world view's beard (70, 41, 54) to (75, 44, 73).
  Under the warm light the beard still reads violet there, and no pixel of it has a blue hue (200 to 260 degrees).
- Checks: `npx tsc --noEmit -p .` clean; `npx vitest run src/world/gallery/kings/king2.test.ts` 7 pass;
  `npm run build` fresh, the files in `dist/` equal to `public/` for King 2.
- Generator: no new take this round. The gold's wear 3 of 4 (take 3 in use), the beard 2 of 4 (take 2), steel 1,
  stones 1.
- Not begun, as ruled: the second state and a lighter copy.
- Command added: `python3 pipeline/blender/gallery/kings/king2/measure_sheet_16.py out/work/k2/maps_f16.png`
  (the beard's blue, the sheet against the maps still).

## Follow-up 17 (Dec 3, 2026, read 9:40 PM MT)

State: in work.

- `origin/main` `0b2cef9` merged as `953a23e` at the round's start; `786da4f` (the tenth gallery landing: pillars,
  flames, King 6, records) merged as `2ebb7a1` before the hall stills. Every hall still sent this round stands on
  `786da4f`. No colour is set for the hall and no lighting code is touched.
- The beard's albedo back to the sheet's (`bake_king2.py`: `BEARD_SAT` 1.28 to 1.09, `BEARD_VAL` 1.30 to 1.027, hue
  238.6 degrees as before). The albedo's median (87, 89, 144), saturation 0.391, to (75, 76, 114), 0.338 (the sheet
  (76, 77, 116), 0.34); its ridges (115, 116, 181) to (98, 99, 143) (the sheet (99, 100, 139)); the moustache
  (78, 79, 117). On the maps still (`measure_sheet_16.py`, the box (1020, 400, 1105, 455)): (69, 69, 108), saturation
  0.363, value 0.424, to (62, 62, 87), 0.295, 0.341, hue 240.0 degrees (the sheet (89, 88, 122), 0.287, 0.478).
- The forehead's lines as form (`build_king2.py`, `FOREHEAD_LINES`): three level grooves at 0.9135, 0.9180 and
  0.9225 H, cut into the mesh by planes (each groove's foot and two shoulders), 7.5 mm deep, 7.7 mm wide, rising
  4 mm over each brow, fading out between 0.38 and 0.64 of the eyes' distance from the middle. 269 vertices on the
  cuts, 91 at the feet. The cuts left slivers without area beside old vertices, whose normals stood as dark
  notches at the lines' ends in the first clay look: vertices closer than 0.6 mm are welded and what has no area is
  dissolved. The maps' patina line follows the same heights (`k2_forehead_w` on the object). The sheet's lines:
  about four between brows and cap, about 0.0043 H apart (STATED, by eye; not measured by code).
- The moustache (`MOUSTACHE_PATH`): radii 1.3 times, the ends hang down beside the mouth to 0.804 H. Gold run in
  the face's middle rows on the maps still (`measure_sheet_14.py`; the sheet / before / after, H): at 0.850
  0.012 / 0.0447 / 0.0189; at 0.845 0.0369 / 0.0619 / 0.0369; at 0.840 0.0704 / 0.061 / 0.0464; at 0.835 0.0412 /
  0.0567 / 0.055; at 0.830 0.043 / 0.0404 / 0.0387.
- The chin's join to the beard: the beard's upper edge in the middle 0.003 H higher (`BEARD_UNDER_LIP` 0.020 to
  0.023), its edge between the moustache's ends fixed apart from the moustache's path (`BEARD_GAP`). The lowest row
  of bare gold stays 0.830 H in the 0.005 H rows (the sheet 0.830). The blue's width at 0.825 to 0.845 H 0.096 to
  0.100 H (the sheet 0.108 to 0.111): not changed.
- The gold at 0.865 H (`NECK_GOLD` 0.104 to 0.098 H): on the mesh's own row 0.1047 to 0.0993 H; on the maps still
  0.1117 to 0.110 H (the sheet 0.1057). Not reached: 0.0043 H are left. The still's outline at that height did not
  follow the mesh's row; the cause is not measured (UNKNOWN). At 0.870 H 0.1237 (the sheet 0.1314).
- The arms' finish (`bake_king2.py`): a patina over the arms' gold, in albedo and roughness only (`ARM_PATINA`
  0.30 of the grime's mix, between the waist and the shoulders, the body's part only), and the turning sides' ramp
  wider and heavier (`ARM_TURN` (0.05, 0.30, 0.72) to (0.03, 0.22, 0.88)). The arm on the maps still
  (`measure_sheet_13.py`): p05 0.235 to 0.173, p50 0.465 to 0.378, p95 0.824 to 0.664, p05 over p50 0.506 to 0.457
  (the sheet 0.066, 0.273, 0.406, 0.241). Not reached. Metalness mean 0.905 to 0.906, p05 0.906; roughness mean
  0.526 to 0.527.
- Unchanged by measure: the eyes' opening 0.160 d front (the sheet 0.164), 0.148 and 0.151 d from the walker's
  place, the shares 0.222, 0.236 and 0.202; the face's length over width 0.77; the head with the ears 0.1383 H.
- Triangles 42,708 to 42,650 (the test allows 42,724): the moustache's tube 12 to 9 sides, the beard's rows 14 to 12.
- The fire sheets, baked again on the new mesh: right 2 peak 13.82, mean 0.0441 (9.23, 0.0444); right 3 peak 6.73,
  mean 0.0368 (12.23, 0.0371). The beard (`measure_beard_15.py`): 0.238 of the middle's rays arrive (0.226); the
  sheets' light on the middle 0.335 (0.342), on the sides 1.393 (1.420), on the scales under it 0.187 (0.207).
- In the hall of `786da4f` (`measure_hall_11.py`), the face view: the beard's box (91, 49, 49), its upper quarter
  (151, 102, 116), the blade (110, 72, 70), the cap's gold (197, 111, 26); the world view's beard (96, 53, 58). The
  hall's light changed with the tenth landing (the cap's gold was (168, 85, 18) on `f2e7c96`), so these do not
  stand against follow-up 16's numbers like for like. No pixel of the beard has a blue hue there.
- Generator: no new take this round. The gold's wear 3 of 4 (take 3 in use), the beard 2 of 4 (take 2), steel 1,
  stones 1.
- Not begun, as ruled: the second state and a lighter copy.

## Follow-up 18 (Dec 3, 2026, read 10:17 PM MT)

State: in work.

- `origin/main` `a4beb8b` (holds `5b41b47`, the eleventh gallery landing) merged as `4eba686` at the round's start
  (King 2's public files conflicted and were kept as this branch's); `beaca9e` (records only) merged as `3c0fd68`
  before the hall stills. Every hall still sent this round stands on `beaca9e`. No colour is set for the hall and no
  lighting code is touched.
- By the lead's order in follow-up 18, outside this king's folders: the 22 stale files of `13515b7` under
  `public/assets/gallery/bay1/` removed as `8cc2fa6`; that folder's list now equals `main`'s. `npm test` after it:
  48 files, 391 tests pass, 0 fail (one failed in `bay1.test.ts` before).
- The forehead's fourth line (`build_king2.py`): `FOREHEAD_LINES` (0.9135, 0.9180, 0.9225) to (0.9135, 0.9170,
  0.9205, 0.9240) H, 0.0035 H apart (the sheet's about 0.0043 H: STATED, by eye; not measured by code); the highest
  is the fainter fourth (`FOREHEAD_LINE_PART` 0.6 of 7.5 mm); each groove 0.0018 H wide (0.0022). Tried and left: a
  fourth line under the three (at 0.9090 H, then at 0.9115 H with 0.0040 H between) cut dark notches over the
  brows, where the brow's slope and the mesh's old vertex row lie; and with only the cuts' vertices moved, an old
  vertex inside a groove stood as a tick. Now every vertex of the cut region moves by the grooves' profile at its
  height, and the region's border stays. The cuts reach 0.74 of the eyes' distance (1.15): 174 vertices on the
  cuts, 56 at the feet. The maps' patina follows each line's share (`k2_forehead_part` on the object).
- The arms' gold (`bake_king2.py`, `ARM_UNDER` (0.05, 0.60, 0.78)): the arms' faces that look down take the patina
  by the normal's downward share, in albedo and roughness only (roughness toward 0.72 by 0.25). The arm on the maps
  still (`measure_sheet_13.py`; the sheet / before `e1e570f` / after): p05 0.066 / 0.173 / 0.102; p50 0.273 / 0.378
  / 0.298; p95 0.406 / 0.664 / 0.664; p05 over p50 0.241 / 0.457 / 0.343. Two bakes this round: the weight 0.60 gave
  0.128, 0.322, 0.399; 0.78 is the take. Gold metalness mean 0.906, p05 0.906 (0.906, 0.906); roughness mean 0.531
  (0.527).
- Unchanged by measure: the beard's albedo median (75, 76, 114), saturation 0.338; the beard's box on the maps
  still (62, 62, 88), saturation 0.295, value 0.345; the gold's run in the face's middle rows and at 0.865 H (0.110;
  the sheet 0.1057); the eyes' opening 0.160 d front (the sheet 0.164), 0.148 and 0.151 d from the walker's place;
  the face's length over width 0.77; the head with the ears 0.1383 H.
- Triangles 42,650 to 42,464 (the test allows 42,724).
- The fire sheets, baked again on the new mesh: right 2 peak 9.38, mean 0.0438 (13.82, 0.0441); right 3 peak
  15.82, mean 0.0363 (6.73, 0.0368).
- In the hall of `beaca9e` (`measure_hall_11.py`), the face view: the beard's box (92, 50, 50), its upper quarter
  (153, 103, 117), the blade (111, 74, 71), the cap's gold (199, 114, 27); the world view's beard (97, 55, 59)
  (on `786da4f`: (91, 49, 49), (151, 102, 116), (110, 72, 70), (197, 111, 26), (96, 53, 58)). No pixel of the beard
  has a blue hue there. The forehead's lines are fine form: whether they read from the walker's place is not
  measured (UNKNOWN).
- Checks on `3c0fd68`: `npm run typecheck` clean; `npm test` 48 files, 391 tests, 0 fail; fresh `npm run build`;
  the nine files of `dist/assets/gallery/kings/king2/` equal the public ones byte for byte.
- Generator: no new take this round. The gold's wear 3 of 4 (take 3 in use), the beard 2 of 4 (take 2), steel 1,
  stones 1.
- Not begun, as ruled: the second state and a lighter copy.
