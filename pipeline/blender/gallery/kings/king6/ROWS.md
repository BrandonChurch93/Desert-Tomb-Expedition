# King 6: rows for the lead to take

King 6 of the gallery of kings (plinth "left 2", Area 7), on the MPFB route. In work. Branch `agent/king6-mpfb`.
Nothing here is in `ASSETS.md` or `CREDITS.md` yet: the rows below are ready to be taken as they stand.

## Outside files (for `ASSETS.md`, "Outside files")

No new outside file. The figure uses one outside thing, which already has its row:

| File | Address | Licence | Credit | Date |
| --- | --- | --- | --- | --- |
| `.tools/mpfb/mpfb2-v2.0.18.tar.gz` (installed by `pipeline/install_mpfb.sh`, never committed; add-on version `v2.0.18`; sha256 `2909fdf3de140d7ba13b024f3316e8c9862b312d80b39469dfeaba25af30d1c8`; MakeHuman asset packs used: none, only what the add-on bundles) | https://github.com/makehumancommunity/mpfb2/archive/refs/tags/v2.0.18.tar.gz | Bundled assets CC0 1.0 Universal, source GPLv3 and used at build time only (STATED by the row already in `ASSETS.md`, "MPFB"; not read again by this agent) | None required; credited to the MakeHuman Team | Dec 3, 2026 |

What King 6 takes out of it: the base mesh (head, neck, hands), the bundled macro and face targets, and the default rig
for the pose. Nothing out of Blender Studio's Human Base Meshes bundle is in the figure. No picture-to-model service,
no paid call.

## Generated pictures (for `ASSETS.md`, "Working and generated pictures")

Two, since Dec 3, 2026 (the lead's word of 11:19 AM MT on step 5 of follow-up 9, and follow-up 10, item 5). Their
recipes (model, prompt, inputs, takes) are in `pipeline/blender/gallery/kings/king6/generated/RECIPE.md`.

| File | What it is | Tool and model | Inputs | Takes | Recipe |
| --- | --- | --- | --- | --- | --- |
| `pipeline/blender/gallery/kings/king6/generated/king6_stones_gen.png` (2048x2048, sha256 `6ffa703d2917a18cd4e8d08e76897798e909b62331ba59edbe0b5237136b6bbf`, untouched as generated) | Surface sheet of King 6's inlay stones: lapis in the upper half, turquoise in the lower (`gallery.gold-kings-eight-designs`) | `generate_image`, `nano_banana_pro` | `T-E` and `LOOK`, both from `references/approved/` | 1 of 4, take 1 kept | `pipeline/blender/gallery/kings/king6/generated/RECIPE.md` |
| `pipeline/blender/gallery/kings/king6/generated/king6_gold_gen.png` (2048x2048, sha256 `a25d10ed64bdafc1e2285c3287ac3f3ec9e295baf9d9f89642f5a49fcba6e9b8`, untouched as generated) | Surface sheet of King 6's hammered gold: hammer facets, soft dents, fine scratches, darker hollows (`gallery.gold-kings-eight-designs`) | `generate_image`, `nano_banana_pro` | `T-E` and `LOOK`, both from `references/approved/` | 2 of 4, take 1 kept | `pipeline/blender/gallery/kings/king6/generated/RECIPE.md` |
| `pipeline/blender/gallery/kings/king6/generated/king6_gold_gen_take2.png` (2048x2048, sha256 `13d878df53a41dc0f6394b2db991c377ea80f41e46e25b9437263111e3a29e8c`, untouched as generated) | Second take of the surface sheet of King 6's hammered gold; not used, no map made from it (`gallery.gold-kings-eight-designs`) | `generate_image`, `nano_banana_pro` | `T-E` and `LOOK`, both from `references/approved/` | 2 of 4, not used | `pipeline/blender/gallery/kings/king6/generated/RECIPE.md` |
| `pipeline/blender/gallery/kings/king6/generated/king6_beard_gen.png` (2048x2048, sha256 `36d9c25b4017cbeea9971fb2a90fc72553928576eba92d4c84e34f0561b51596`, untouched as generated) | Surface sheet of King 6's beard: small round curls of gold in level rows, twelve across and down (`gallery.gold-kings-eight-designs`) | `generate_image`, `nano_banana_pro` | `T-E` and `LOOK`, both from `references/approved/` | 1 of 4, take 1 kept | `pipeline/blender/gallery/kings/king6/generated/RECIPE.md` |
| `pipeline/blender/gallery/kings/king6/generated/king6_tower_gen.png` (2048x2048, sha256 `a23586d359ef3defaaa36bfc453db4118f3804ecac9202352003820daccbc02f`, untouched as generated) | Surface sheet of the gold walls of King 6's tower: calm beaten gold, soft creases, a few dents (`gallery.gold-kings-eight-designs`) | `generate_image`, `nano_banana_pro` | `T-E` and `LOOK`, both from `references/approved/` | 1 of 4, take 1 kept | `pipeline/blender/gallery/kings/king6/generated/RECIPE.md` |

The maps made from them:

| File | What it is | Script or recipe |
| --- | --- | --- |
| `public/assets/gallery/kings/king6/king6_albedo.png` (2048x2048) | King 6's albedo; its stone texels take their variation from `king6_stones_gen.png`, each half divided by its own median, so that the picture gives the variation only; all else composed by code | `pipeline/blender/gallery/kings/king6/bake_king6.py` (`stones_picture`), `generated/RECIPE.md` |
| `public/assets/gallery/kings/king6/king6_normal.png` (2048x2048) | King 6's normal map; the gold's hammer marks are the relief read from `king6_gold_gen.png`, the tower's from `king6_tower_gen.png`, the beard's curls (and the single curls on the cheeks over its edge) from `king6_beard_gen.png`, each laid on by position; all else composed by code | `pipeline/blender/gallery/kings/king6/bake_king6.py` (`gold_picture`), `generated/RECIPE.md` |
| `public/assets/gallery/kings/king6/king6_orm.png` (2048x2048) | King 6's occlusion, roughness and metal; the gold's roughness takes the specks and hollows of `king6_gold_gen.png`, the tower's those of `king6_tower_gen.png`, the beard's those of `king6_beard_gen.png`, the occlusion their hollows; all else composed by code | `pipeline/blender/gallery/kings/king6/bake_king6.py` (`gold_picture`), `generated/RECIPE.md` |

Everything else is still made by script on the figure's own mesh (`bake_king6.py`): the gold's colour, the zigzag's
course, the beard's curls, the rope's twist, the tower and the dust. Nothing of the gold's picture is in the albedo.

## Built assets (for `ASSETS.md`, "Built assets")

| File | What it is | Script or recipe |
| --- | --- | --- |
| `public/assets/gallery/kings/king6/king6.glb` | King 6 (left 2): one mesh in world coordinates, soles at y = -2.80, 3.5 m high, facing +X, with `UVMap` and `UVLightmap` (`gallery.gold-kings-eight-designs`) | `pipeline/blender/gallery/kings/king6/build_king6.py` |
| `public/assets/gallery/kings/king6/king6_{albedo,normal,orm}.png` | Three maps at 2048 baked on the figure's own mesh (albedo sRGB; normal and ORM linear; ORM = occlusion, roughness, metal) | `pipeline/blender/gallery/kings/king6/bake_king6.py` |
| `public/assets/gallery/kings/king6/king6_fires_left2.png` + `.json`, `king6_fires_left3.png` + `.json` | The fire light of his place on `UVLightmap`, one layer a fire (torches "left 2" and "left 3"), Cycles, 1024, RGBM with the multiplier to the power 4, range in the json; group `fires`. Since follow-up 10 baked with the hall's emitter (flame, 500 W, indirect clamp 6.0, 96 samples; the json names them) | `pipeline/blender/gallery/kings/king6/bake_king6_light.py` |
| `public/assets/gallery/kings/king6/manifest.json` | Each file of King 6 with its part id, bytes and sha256 | `pipeline/blender/gallery/kings/king6/write_manifest.py` |

## For `CREDITS.md`

No new line. King 6 rests on the line that stands: "MPFB (MakeHuman Plugin For Blender) v2.0.18 by the MakeHuman Team
... bundled human base mesh, targets, and rigs released under CC0 1.0 Universal".

## What came from the bay (agent/blender-gallery-bay1), copied into King 6's own files

| From | Into | What |
| --- | --- | --- |
| `pipeline/blender/look/bake_bay1_lightmap.py` | `bake_king6_light.py` | Cycles settings (64 samples, 4 diffuse bounces, no glossy bounce, indirect clamp 1.0, denoise), the light (colour 1.0, 0.50, 0.15; 260 W; size 0.11; 0.08 m over the flame point), DIFFUSE pass without colour, the RGBM power 4 packing and its json |
| `pipeline/blender/gallery/architecture/bake_lightmaps.py` at `41f56e5` (`agent/gallery-architecture`) | `bake_king6_light.py` (`hall_emitter`) | Since follow-up 10, in the place of the bay's 260 W point light: the hall's flame emitter, number for number (colour 1.0, 0.6, 0.27; 500 W over four flame spheres; three glow lights of 260, 150 and 60 W; reach 1.5 m; indirect clamp 6.0; 96 samples) |
| `src/world/gallery/bay1/rgbm.ts` | `src/world/gallery/kings/king6.ts` | The shader patch: the layer sampled on `TEXCOORD_1`, decoded, added into the irradiance and into the indirect specular term with the bay's factors (0.62; 0.055, 0.030, 0.010; 0.085, 0.048, 0.016); widened to two layers |
| `src/world/gallery/bay1/loader.ts` | `src/world/gallery/kings/king6.ts` | The material (maps, `aoMapIntensity` 0.7) and the way a layer's texture is set (linear, alpha not premultiplied, no mipmaps) |
| `public/assets/gallery/bay1/maps/*_albedo.png` | `bake_king6_light.py` | The blockers' plain colours: the mean of the bay's wall, floor, pillar and plinth albedo maps, measured by code |
| `public/assets/gallery/bay1/maps/king_left1_{albedo,orm}.png` | `bake_king6.py` | The gold's values: sRGB about 220, 199, 133, metalness 0.88, roughness 0.34 |

## The commands that make the figure again, from a clean clone

```
bash pipeline/blender/test/fetch_blender.sh        # Blender 4.5.17 LTS into .tools/
bash pipeline/install_mpfb.sh                      # MPFB v2.0.18 into .tools/mpfb/, sha256 checked
npm ci

B=.tools/blender-4.5.17-linux-x64/blender
# 1. measure the sheet (plain Python with Pillow and numpy; writes sheet_table.json)
python3 pipeline/blender/gallery/kings/king6/measure_sheet.py
python3 pipeline/blender/gallery/kings/king6/measure_sheet_2.py
python3 pipeline/blender/gallery/kings/king6/measure_zigzag.py
python3 pipeline/blender/gallery/kings/king6/measure_widths.py      # the outline's width by height, dust kept (writes widths_table.json)
# 2. shape, pose, dress, export (writes king6.glb, built_table.json, out/work/king6/king6.blend, a clay still)
$B --background --python pipeline/blender/gallery/kings/king6/build_king6.py -- --clay out/work/king6/clay.png
# 2b. the mesh's widths beside the sheet's (writes widths_built.json)
$B --background out/work/king6/king6.blend --python pipeline/blender/gallery/kings/king6/measure_mesh_widths.py
python3 pipeline/blender/gallery/kings/king6/measure_foot.py        # the foot block's rows, sheet beside mesh (writes foot_table.json)
# 3. the maps, on the figure's own mesh (writes the three maps and a still with maps, framed as on the sheet)
$B --background --python pipeline/blender/gallery/kings/king6/bake_king6.py -- --still out/work/king6/maps.png
# 3b. the zigzag and the stones' colours on the sheet, on that still and in the albedo (writes zigzag_table.json)
python3 pipeline/blender/gallery/kings/king6/measure_zigzag_2.py out/work/king6/maps.png public/assets/gallery/kings/king6/king6_albedo.png
# 3c. one finger's height on the sheet and on that still, at the rod and at the rope (writes fingers_table.json)
python3 pipeline/blender/gallery/kings/king6/measure_fingers.py out/work/king6/maps.png
# 4. the fire light of his place, on the second UV set (writes the two fire layers and their json)
$B --background --python pipeline/blender/gallery/kings/king6/bake_king6_light.py
# 5. the manifest
python3 pipeline/blender/gallery/kings/king6/write_manifest.py
# 6. test, and the world still
npx vitest run src/world/gallery/kings/king6.test.ts
npm run build   # first: the still is drawn from dist/, and a change of the model or its maps alone does not rebuild it
npm run still -- --view gallery.king6.close --tier film --size 2720x1530 --name king6_world
npm run still -- --view gallery.king6.face --tier film --size 2720x1530 --name king6_face
python3 pipeline/blender/gallery/kings/king6/measure_world_still.py out/work/stills/king6_world.png
# 7. the stones', the gold's and the eyeballs' colour in the hall (and King 1's blue stripes), read from a world still
python3 pipeline/blender/gallery/kings/king6/measure_hall_colours.py out/work/stills/king6_world.png close king6
python3 pipeline/blender/gallery/kings/king6/measure_hall_colours.py out/work/stills/king6_face.png face king6
npm run still -- --view gallery.look --tier film --size 2720x1530 --name king6_look
python3 pipeline/blender/gallery/kings/king6/measure_hall_colours.py out/work/stills/king6_look.png look king1
```

## In the world (on this branch only)

- `src/world/gallery/kings/king6.ts`: the loader, the fire layers' binding, and the hiding of the staging figure at
  the plinth "left 2" (it is not deleted: its fragments inside a box round the place are discarded).
- `src/world/gallery/index.ts` and `src/core/engine.ts`: lines marked `// King 6` (the loader's wiring, the lit
  flags passed on to the fire layers, the view `gallery.king6.close`).

## Known, in one place

- The zigzag's two turns under the crossed arms are CHOSEN: the sheet hides them. The stones follow the sheet by
  height (`measure_sheet_3.py`): turquoise below 0.155 H, lapis to 0.195, turquoise to 0.275, lapis to 0.355,
  turquoise to 0.435, lapis from there up to the arms; the V on the chest (0.64 to 0.71 H) is turquoise on the sheet
  (MEASURED); between 0.52 and 0.64 H, where the arms hide the bands, turquoise is CHOSEN.
- The ceiling blocker's colour in the light bake is CHOSEN (the bay has no ceiling map yet).
- The fire layers are a first bake against plain blockers; the last bake follows when the hall's architecture stands.
- The fire layers are bound at 0.3 of the bay's strength (`KING6_LIGHT_INTENSITY` in `king6.ts`): the lead's rule of
  Dec 3 for every king, until the hall's light is decided.
- The rope's thickness (0.010 of H) is STATED by eye on an unmarked crop of the sheet, not measured by code.
- Depths (front to back) are CHOSEN: the sheet is one view.
- The beard's upper rings are laid on the base's face by rays toward the head's axis; the base's neck is drawn in
  under the jaw so that the beard is the outline's narrowest row there, as on the sheet.
- The outline's widths at shoulder, elbow, hip, knee and hem: `widths_table.json` (sheet) beside `widths_built.json`
  (mesh).
- The tower's battlements: merlons on every tier, the gaps open notches. The top tier's three a side are the sheet's runs (MEASURED); four a side on the two lower tiers and their height of 0.010 H are CHOSEN, not counted on the sheet.
- The world still is drawn from `dist/`: run `npm run build` after a new model or new maps, or the still shows the old ones (MEASURED: three stills came out byte for byte the same until the build was run).
- The chest and the upper arms are one block (the lead, Dec 3, 07:19): the robe's section is squarer between 0.555 H
  and 0.69 H (`robe_exp` in `build_king6.py`), and the upper arms lie in it as low relief. The outline's widths are
  unchanged (`widths_built.json`).
- The eye rims and the brows are raised tubes laid on the face by rays from the front. The base's eye opening is
  found on the mesh by code (0.0165 H wide); the rim's width (0.0216 H) and the brow's height and reach are STATED by
  eye from an unmarked crop of the sheet, not measured by code.
- Fine hammer marks, small dents and scratches are in the normal and roughness maps only; the albedo and the metal
  of the gold stay calm. Dust lies on upward faces and in creases only, and in the roughness map only: the albedo
  holds no dust and no dirt (the lead's rule of Dec 3, 8:02 AM MT).
- Lapis and turquoise are set to the sheet's median colours (`measure_lapis.py` writes `lapis_table.json`, sheet
  beside albedo map). For follow-up 10 alone they were set for the hall's light; follow-up 11 ruled them back, see
  the last entries.
- The face (follow-up 4): the band's lower edge stands at the sheet's 0.841 H less 0.0015 in front and comes down to 0.830 H at the sides (sheet 0.826), so that a strip of forehead
  shows between band and brows; the eyes' targets are at the add-on's full weight and the brow ridge is halved; the
  brows' arch (0.011 H over the eye's middle at the nose, 0.014 at its highest, 0.004 at the temple) and the sheet's
  eye of about 0.023 H are STATED by eye on an unmarked crop, not measured by code; the beard's bare place is the
  mouth only.
- Below the arms the robe's section is squarer (exponent 3.2): a flat front between two corners, as the sheet's.
- Between 0.54 H and 0.65 H the robe's front stands 0.006 to 0.011 H further out (CHOSEN, a depth), so that the
  crossed forearms lie half sunk in the chest as one block and not as rods in front of it. The outline is unchanged.
- The beard's curls: rows 0.0047 H high, curls 0.0045 H wide, in the normal and roughness maps (STATED by eye beside
  the sheet, not counted).
- Follow-up 5 (the lead, Dec 3, 8:03 AM MT). The shoulder line: `measure_shoulder.py` reads the neck's base and the
  shoulder corner from the two outline tables and writes `shoulder_table.json` (the corner's drop under the neck's
  base, sheet beside mesh). The elbows are drawn in to 0.104 H from the middle and the chest's section is squarer up
  to 0.73 H, so the arms lie inside the block.
- The foot block is a wedge: flat sole, a top that slopes straight to the front from the hem, an upright toe face,
  square in plan. Width at the hem and at the sole and the height are the sheet's; the reach to the front (0.196 m)
  and the toe face's height (0.030 H) are CHOSEN: the sheet is a front view and gives no depth.
- The eyes are widened on the mesh to the sheet's opening (0.023 H, STATED by the lead), by scaling the base's eye
  region in the front plane about each eye's middle; the build prints the opening it finds by rays.
- The zigzag band between its two gold edges, across the band: `measure_sheet_3.py` on the sheet and on the front
  still with maps (`sheet_table_3.json`, `built_table_3.json`).
- The gold's surface is measured on the baked maps by `measure_surface.py` (`surface_table.json`): the normal map's
  tilt and the roughness over the texels whose metal is above 0.8. The same code on King 1's maps at `c677056` gives
  other numbers than its builder's (roughness mean 0.344 against 0.433): the two masks or channels differ, UNKNOWN which.
- The albedo holds no dark lines either: the cut lines, the tower's courses, the staff's ticks, the rope's twist and
  the joints between the stones are in the height and roughness only.
- Triangles: the face's one level of subdivision reaches only as far out as the eyes' outer corners (0.041 H), and
  the skull's faces inside the closed cap are left out.
- Follow-up 6 (the lead, Dec 3, 9:12 AM MT). The beard: `measure_beard.py` reads its outline on the sheet by the
  carved field's grain (`beard_table.json`); the rows before were the outline's, which under 0.745 H is the shoulders'
  and made the beard too broad below (half width at 0.74 H: 0.0495 before, 0.033 on the sheet). Its upper edge on the
  cheek is read column by column by `measure_face.py` (`face_table.json`). The lump beside the mouth was the step
  where the beard's edge fell from the cheek's height to the lip's; the mesh is the same on both sides (mirror test,
  0.0008 H at most), the clay's light showed it on one. The edge now slants from the ear to the mouth's corner.
- The beard's surface: low round ridges 1.7 mm high in place of rings with pits and strands with sharp grooves 3.4 mm
  deep; the roughness is the gold's own. The deep narrow gaps mirrored the dark hall as a grille.
- The gold: `measure_sheet_4.py` reads the mid tones of each king's gold on the sheet (`sheet_table_4.json`). King 6's
  albedo is set to stand to King 7's (STATED by the lead: [1, 0.634, 0.190]) as the sheet's King 6 stands to its
  King 7: [1, 0.549, 0.149]. CHOSEN: the sheet is lit warm and its own ratio ([1, 0.381, 0.086]) is no albedo. The
  roughness's base goes from 0.421 to 0.328: on the sheet King 6's highlights stand further over its mid tone than
  King 7's (roughness 0.341, STATED by the lead). This leaves follow-up 5's mark (King 1's 0.433) for the sheet.
- The zigzag's stones: across the band nearly every row holds one stone; the stone changes by height. The stretch
  from the arms down to 0.42 H is lapis on the sheet (turquoise before, from 0.52 up).
- The normal map's specks: smart projection left 338 islands (524 faces: lids, nostrils, ears, between the fingers)
  under 4 texels or thinner than one; no texel's centre lay in them and the bake's margin filled them from the nearest
  island. `weld_sliver_islands` in `build_king6.py` lays each such face into one neighbouring island.
- The face: `measure_face.py`. Lip line 0.772 H on the sheet (mesh 0.768 before); nose's underside 0.7855 (mesh 0.786);
  brow's upper edge 0.826 to 0.828 (mesh 0.827); fuller cheeks are STATED by eye (one view gives no depth).
- `measure_face.py` with a front still of the maps reads the same rows on the still (`face_table.json`): brow's upper
  edge 0.828 and 0.826 H on the sheet, 0.827 and 0.825 on the still; nose's underside 0.7855, 0.784; lip line 0.772,
  0.773. The dark widths and the beard's edge it prints for the still hang on the still's light and are not to be
  set beside the sheet's. `measure_mesh_beard.py` cuts the beard on the mesh (`beard_built.json`).
- With the slivers welded the bake prints the normal map's tilt part by part: of the texels over the 99th hundredth,
  56 % lay on the rope's twist and 39 % on the inlay's edges, 0.2 % on head and fists. The twist is 2.0 mm deep now
  (3.0 before) and the inlay's steps two thirds of before: tilt p99 0.3735 -> 0.3533 (weld) -> 0.2568.
- Follow-up 7 (the lead, Dec 3, 9:52 AM MT). The branch holds `main`'s first landing (`fa1d941`); the hall loads
  King 6 through `src/world/gallery/kings/loader.ts`, which reads this folder's maps and the metalness map.
- Shoulders: `measure_mesh_widths.py` had counted the staff's top beside the neck (to 0.755 H) in the rows over
  0.727 H; the sheet's rows there are the neck's and the shoulders'. With the staff left out the mesh stood at
  0.740 H 0.0703 against the sheet's 0.0833, at 0.735 0.1076 against 0.1019, at 0.725 0.1653 against 0.1588. The
  shell has a ring at 0.741 H and one at 0.726 H now and its ring at 0.736 is 0.0472 H half wide: 0.0837, 0.1029,
  0.1586. No row from 0.740 to 0.090 H differs by more than 0.004 H (`widths_built.json`). The upper arm's own
  width (outline to the crease at the chest) could not be read on the sheet: UNKNOWN. CHOSEN (depth): the upper
  arms stand 20 mm further to the front, so that they read as arms from the aisle.
- The tower (`measure_tower.py`, `tower_table.json`): on the sheet 0.101 H high over the cap (base 0.899 H), 0.0724 H
  wide at the top tier and 0.0918 at the lowest, three merlons 0.015 to 0.019 H wide. The mesh was within 0.005 H.
  What read as brick was the bake: masonry courses in the height map and windows and a door that were dark and
  not metal. The courses are gone; the door is a gold niche and the windows are gold slits. The albedo, metal and
  roughness of the tower are the cap's (the bake prints them part by part).
- In the hall the tower's front is as light as the chest's front (linear luminance 0.065 and 0.061 in the world
  still, `measure_world_parts.py`) and darker than the cap's flare (0.172): the two fires stand 1.5 m under the
  tower and strike its upright front at 81 and 83 degrees from the normal (from `world/layout.json`).
- The stones (`measure_stones.py`, `stones_table.json`): lapis and turquoise are metal 0.000 in the ORM, roughness
  0.41 inside the stones (0.45 with the joints); the gold is metal 0.878, roughness 0.344. Nothing to mend. Under
  the bake's lamp colour [1.0, 0.5, 0.15] the lapis albedo (0.014, 0.021, 0.127) gives back next to nothing and the
  turquoise (0.091, 0.314, 0.337) gives back green: STATED from the numbers, the light is not this folder's.
- The beard (`measure_curls.py`, `curls_table.json`): small curls in level rows, 0.0056 H high and 0.0050 H wide,
  domes 1.3 mm, in the place of strands. Its upper edge stood 10 to 28 mm off the skin; now 2 to 16 mm.
- The face's depth is CHOSEN (one view): sockets 0.0040 H back under the brow, cheekbones 0.0030 H forward.
- Tilt p99 0.2568 -> 0.192 (King 1: 0.1969): rope twist 1.4 mm, inlay's steps and the cap's beads lower.
- Follow-up 8 (the lead, Dec 3, 10:32 AM MT). Robe below the arms (`widths_table.json` / `widths_built.json`), sheet
  and mesh: 0.50 H 0.2630, 0.2640; 0.40 0.2304, 0.2312; 0.30 0.1977, 0.1979; 0.20 0.1961, 0.1954; 0.10 0.1665,
  0.1672. Nothing to close. In the hall the body still read narrow: the plan below the arms is squarer now
  (superellipse power 4.0, 3.2 before; depth is CHOSEN, the widths are the same).
- The foot block (`measure_foot.py`, `foot_table.json`): the sheet is 0.165 to 0.168 H wide from 0.090 down to
  0.050 H and widens to 0.175 at 0.030 H (a dust heap on the viewer's left at 0.045 H); below 0.025 H the rows read
  the floor: UNKNOWN. The mesh widened straight from the hem to 0.177 and stood up to 0.0073 H too wide (0.040 H);
  with its rings at the sheet's rows the largest difference is 0.0050 H (the heap's row).
- The zigzag (`measure_zigzag_2.py`, `zigzag_table.json`; the sheet's band on the viewer's right, the left one lies
  under a glare and the staff). Sheet / before / after: breadth square to the band 0.0080 / 0.0106 / 0.0078; outer
  turns 0.0682 / 0.0654 / 0.0675; inner turns 0.0285 / 0.0299 / 0.0290; amplitude 0.0397 / 0.0355 / 0.0385; period
  0.0794 (left band 0.084) / 0.082 / 0.0822; begins 0.7035 / 0.7058 / 0.7043; ends 0.0981 / 0.0991 / 0.1006; centre
  band 0.0346 / 0.037 / 0.0343, its two lines raised rolls now (cuts before). The sheet's band is thinner than the
  mesh's was, not broader; its stones lie in two rows across it (one row before) and a second fine gold line runs
  outside its border (STATED from an unmarked crop). Chevron at the shoulder, height and distance from the middle
  line: sheet (0.704, 0.066), (0.661, 0.030), (0.638, 0.051); mesh (0.706, 0.072), (0.662, 0.031), (0.637, 0.051).
- The stones' sRGB medians by the same mask: sheet lapis [36, 44, 101], turquoise [85, 152, 157]; albedo before
  [32, 40, 99] and [84, 151, 155], after [36, 44, 101] and [85, 152, 157]. (`measure_lapis.py`, another mask, reads
  the sheet's lapis as [32, 40, 100].)
- The face (all CHOSEN, one view; the likeness of no real person): each eye is a closed gold lid, a dome inside the
  rim with a fine roll for the lid's edge, in the place of an open socket that read as a dark hole in the hall;
  the mouth is closed and narrower (the base's mouth width target 0.15 -> 0, lip volumes 0.30 and 0.20 -> 0.05 and
  0); the moustache lies level over the lip and droops past the mouth's corners into the beard (seen from the
  aisle its level ends read as a grin).
- The beard (`measure_mesh_beard.py`, `beard_built.json`): bottom 0.707 H on sheet and mesh; from the lip line
  (0.772 H) to its end 0.065 H; half widths, sheet and mesh: 0.760 H 0.0421, 0.0409; 0.744 0.0365, 0.0367;
  0.732 0.0304, 0.0320. The chin under it is UNKNOWN on the sheet. It stands further off the neck (wrap table in
  `build_king6.py`) and its curls are 1.5 mm domes (1.3 before; at 1.7 the tilt p99 passed King 1's).
- The hands: the base's finger diameter target is 1.0 (0.60 before); the fists stay solved to the sheet's height
  (0.060 H). The sheet's finger thickness itself is not measured by code: UNKNOWN.
- Tilt p99 0.1916 -> 0.1931 (King 1: 0.1969). Triangles 40,650 -> 41,310 (King 1: 40,676).
- The view `gallery.king6.face` in `src/core/engine.ts` (lines marked `// King 6`): the face from the aisle.
- Follow-up 9 (the lead, Dec 3, 11:07 AM MT). The eyes are open: an upper and a lower lid (raised rolls, the upper
  1.4 and the lower 0.75 of 0.0013 H) round a plain gold ball without iris or pupil; the ball's depths are CHOSEN.
  The brow roll is 0.0030 H thick at the nose (0.0019 before), thinning to the temple and at its end by the nose.
  The fists are solved to 0.0630 H high (0.0600 before) after `measure_fingers.py`, which finds the creases between
  the fingers on the sheet and on the front still; its strips spread by about 0.003 H. The zigzag's first turn under
  the arms stood at 0.512 H in code against the sheet's 0.4973, which was the cause of the long period; the turns below
  the arms are now set so that the front still reads them at the sheet's heights (period 0.0794 on the sheet, 0.0822
  before, 0.0792 after; every turn within 0.0008 H; `zigzag_table.json`).
- Since the merge of the gallery's second landing (`origin/main` `f4335ff`), the view `gallery.king6.close` is main's;
  this branch keeps `gallery.king6.face` in `src/core/engine.ts` (lines marked `// King 6`).
- Follow-up 10 (the lead, Dec 3, 11:44 AM MT). The branch holds `main`'s third landing (`76b7899`).
  The stones in the hall (`measure_hall_colours.py`, the close view, sRGB medians of the still's pixels under the
  stones): with the albedo at the sheet's medians the lapis showed [30, 14, 14] and the turquoise [50, 61, 28]. Their
  metal is 0.000 and their roughness 0.46: they mirror nothing. The hall's fire light holds little blue, and a stone
  shows its albedo times that light. The albedo is now set for that light (CHOSEN, `LAPIS` and `TURQ` in
  `bake_king6.py`): lapis [27, 79, 248], turquoise [77, 168, 255]; in the hall they show [33, 44, 103] and
  [60, 100, 102] (the sheet: [36, 44, 101] and [85, 152, 157]). This departs from "the albedo keeps the sheet's
  colours" for the stones alone; under white light (the front still with maps) they are brighter than the sheet's.
  King 1's blue stripes (albedo [38, 61, 255], metal 0.05, roughness 0.34) show [3, 2, 13] at the look view.
- The eyeballs: occlusion 0.25 -> 0.85, roughness 0.345 -> 0.52, metal as the gold's. In the face view they showed
  [173, 68, 5] before and [176, 68, 5] after (linear luminance 0.131, 0.130; the cheeks under them 0.057, 0.062): by
  this measure the balls were not darker than the face on the third landing, before or after.
- The fire sheets are baked with the hall's emitter (`hall_emitter` in `bake_king6_light.py`, from
  `pipeline/blender/gallery/architecture/bake_lightmaps.py` at `41f56e5`): left 2 peak 5.847 -> 11.707, mean 0.0976 ->
  0.2258; left 3 peak 3.248 -> 6.168, mean 0.0812 -> 0.1736. In the hall (`measure_world_parts.py`, linear luminance):
  tower front 0.0600 -> 0.0646, cap front 0.1744 -> 0.2053, chest front 0.0571 -> 0.0727.
- The fingers (`measure_fingers.py`): the fists are solved to 0.0645 H (0.0630 before; 0.0660 read 0.0126 at both).
  Sheet 0.0117 at the rod and 0.0123 at the rope; the front still 0.0122 and 0.0122 (0.0112 and 0.0111 before).
- The gold's hammer marks come from the generated sheet `generated/king6_gold_gen.png` (take 1 of 4): relief into the
  normal map, specks and hollows into the roughness, hollows into the occlusion. Tilt p99 0.1931 -> 0.1932 (King 1:
  0.1969); the robe's mean tilt 0.0306. Triangles 41,182 (King 1: 40,676).
- Follow-up 11 (the lead, Dec 3, 12:29 PM MT). The branch holds `main` at `d39472b`. Ruled: a king's colours are
  his sheet's. The stones' albedo is back at the sheet's medians: lapis [32, 39, 99], turquoise [83, 149, 154]
  (`lapis_table.json`; the sheet [32, 40, 100] and [85, 152, 157] by the same rule). The hall values of follow-up 10
  ([27, 79, 248], [77, 168, 255]) stay in `bake_king6.py` (`LAPIS_HALL`, `TURQ_HALL`, used by nothing) and in
  `generated/RECIPE.md` as the measure of what the light lacks. The fire sheets stay baked with the hall's emitter.
- The beard's curls and the tower's blocks now come from two generated sheets (take 1 of 4 each, references `T-E` and
  `LOOK`): `generated/king6_beard_gen.png` (12 curls across and 12 down, by Fourier; a curl 0.0050 H wide, a row
  0.0056 H; relief into the normal map, depth 2.264 mm, hollows into roughness and occlusion) and
  `generated/king6_tower_gen.png` (hammered blocks; depth 0.585 mm). The gold and the stones stay at 1 take of 4 each:
  no new take was made in this round. Recipes: `generated/RECIPE.md` sections 3 and 4.
- The beard's edge on the cheeks. Cause of the seam, by the mesh: the beard's first ring stood 4 mm under the skin and
  its closing face shared one normal with it; the line where beard and cheek cross followed every facet of the face.
  Now (a) one more ring, 10 mm deeper in the head, carries the closing face; (b) the first two rings lie 1.5 and 2.5
  mm over the skin, so the edge is the ring's own even line and its upper strip faces as the cheek under it; (c) the
  curls thin out curl by curl toward the upper edge (kept on 0.859 of the beard's texels) and single curls stand on
  the cheek up to 0.008 H over it (2,597 of 5,431 cheek texels in that strip).
- The tower. Its albedo is the cap's gold (linear [0.955, 0.524, 0.142]). `measure_tower_light.py` (the fire sheets
  and the occlusion, faces looking to the aisle): fire light on the tower's front 0.124, on the cap's 0.966, on the
  chest's 0.473; green over red of that light 0.44 on the tower, 0.57 on the cap (the emitter itself 0.60). The
  tower's aisle face is flat and looks down the aisle; both fires stand at the wall to either side of it, 81 to 83
  degrees off its normal, so it gets almost no direct light, and what it gets has bounced off gold, which is redder.
  Its sides get 0.70 to 0.75 against the cap's 1.46 to 1.92. The occlusion of the tower was lifted (0.60 + 0.40 x
  bake, CHOSEN: mean 0.661 -> 0.844 on those faces), which gives +17 % and no more. The dark red is the light's place,
  not the map; it goes to the audit with the blue.
- The fist is solved to 0.0620 H (0.0645 before; the sheet 0.058 to 0.062). The bands' turn at the arms 0.2983 ->
  0.2980 H (one map, mirrored, serves both sides; the two sides of the still read one row of pixels apart).
- Against King 1 (`measure_against_king1.py`, 2,000,000 points by area, gold = metal over 0.8). King 6 binds two fire
  sheets (left 2 and left 3: he stands at z -78.9 between fires at -77.35 and -80.85); fire light on his gold, mean
  0.764 (0.444 + 0.320). King 1 at `ae2f89d` binds five, mean 0.3015 (0.274 from left 2; his next fire is 5.46 m
  off). King 1 as `main` draws him: one sheet, 0.116, baked with the older point light (range 3.41), since
  `public/assets/gallery/architecture/king1/sheets.json` names another model than the loader asks for and the loader
  falls back. Occlusion mean 0.702 / 0.697 / 0.678; roughness 0.362 / 0.208 / 0.253; metal 0.878 / 0.899 / 0.900;
  albedo sRGB median [250, 192, 105] / [220, 191, 110] / [222, 198, 123] (King 6, King 1 at `ae2f89d`, King 1 on
  main). So the fire sheets carry the difference (6.6 x main's King 1, 2.5 x `ae2f89d`'s), by his place between two
  fires; the maps differ in roughness and in the albedo's red.
- After, by measure (stills `king6_world_40`, `king6_face_40`, `king6_look_40`; front still with maps `maps_38`):
  bands' period 0.0794 on both sides of the front still (the sheet 0.0794 at the viewer's right; before 0.0794 and
  0.0808); fingers 0.0114 at the rod and 0.0118 at the rope (the sheet 0.0117 and 0.0123; before 0.0122 and 0.0122);
  the fists' height 0.0617 H by the build's pose pass. In the hall, close view, sRGB medians: lapis [37, 19, 22],
  turquoise [65, 83, 41] (the sheet's stones [36, 44, 101] and [85, 152, 157]; with the hall values of follow-up 10
  [33, 44, 103] and [60, 100, 102]); gold [200, 100, 11], linear luminance 0.226. Tower front 0.0691 (0.0646 before),
  cap front 0.2057, chest front 0.0704. Look view: King 6's gold 0.2587, King 1's 0.0719. Fire sheets: left 2 peak
  11.401, mean 0.2237; left 3 peak 6.178, mean 0.1690. Tilt: beard mean 0.0864, p99 0.2859; robe mean 0.0305; the
  whole's p99 0.1880. Triangles 41,246.
- Seen in the face still (STATED, by eye, unmarked): the jagged line across the cheeks is gone; the beard now begins
  at one even edge. The curls read in the beard's lower half; at the cheeks they do not read in the hall's light, and
  the edge is a line, not curls growing out of the cheek as on the sheet. That is still missing.

### Follow-up 12 (the lead, Dec 3, 1:10 PM MT)

- Merged `origin/main` twice: `da11177` (`5a75c31`) and `4beafc2` (`4d60393`, the fifth landing `2f4855e` with the
  flame's blue at 0.42 linear in `config/look.json`). King 6's assets: this branch's side kept. The world and face
  stills of this round stand on main `4beafc2`.
- The stones in the hall under the new light (MEASURED, `measure_hall_colours.py`, close view, sRGB medians), sheet |
  under main `da11177`'s light | now: lapis [36,44,101] | [37,19,22] | [39,20,28]; turquoise [85,152,157] | [65,83,41] |
  [68,79,52]; blue over red of the linear means: lapis 0.182 to 0.332, turquoise 0.042 to 0.188. The gold [200,100,11] to
  [192,93,16], luminance 0.2262 to 0.2032. No colour was changed for the hall: the albedo's medians are the sheet's.
- The beard as form (`build_king6.py`): a shell of knobs, one to a curl of the generated beard sheet (0.0050 H across
  round the beard's upright axis, 0.0056 H down, 3.0 mm high; CHOSEN), over the wedge, over the face's own skin up the
  cheeks to the ears and over the moustache's roll, inside the field read on the sheet (upper edge 0.780 H over the
  lip, 0.781 at 0.021 H from the middle, 0.786 at 0.035, 0.797 at 0.045, 0.803 at the ears; STATED by eye beside
  `measure_face.py`'s 0.776 to 0.797). 309 curls stand, 5 are left out in the first row; 3,037 nodes, 388 of them on
  the skin and the roll. Beard 6,536 triangles (828 before), the figure 46,954 (41,246 before; the test allows 48,811).
  `bake_king6.py` lays each curl of the sheet on its knob (`beard_axis.json`) and draws no curl on the cheeks' skin
  any more: that strip of drawn curls over the beard's edge was the line across the cheeks.
- Found in the round and mended: the shell is an open sheet and came out of `recalc_face_normals` inside out (the
  beard's occlusion mean 0.273 in the bake against 0.649 for the round's first shell); turned face by face, 135 steep faces beside the mouth
  stayed inside out and stood as dark holes in the hall's face still; now each connected sheet of the beard is turned
  as a whole by the vote of its faces (occlusion mean 0.656).
- `measure_face_forms.py` (`face_forms_table.json`), the sheet | before (the still of follow-up 11) | after, MEASURED on
  front stills with the maps. The beard's grain over the face's brightness: under the mouth 0.2807 | 0.1058 | 0.1573;
  on the cheeks 0.1243 and 0.1379 | 0.0735 and 0.1085 | 0.1345 and 0.1569; on the bare cheek under the eyes 0.0583 |
  0.0680 | 0.0713. Breadth from outline to outline: at 0.800 H 0.1152 | 0.1167 | 0.1167; 0.790 0.1097 | 0.1129 |
  0.1129; 0.785 0.1066 | 0.1091 | 0.1091; 0.780 0.1035 | 0.1045 | 0.1045; 0.775 0.0942 | 0.0862 | 0.0862; 0.770
  0.0926 | 0.0847 | 0.0831; 0.765 0.0911 | 0.0824 | 0.0816. The upper lid's dark rows: viewer's left 0.828 | 0.831 to
  0.829 | 0.831 to 0.817; viewer's right 0.826 to 0.820 | 0.826 to 0.824 | 0.826 to 0.824. The line between the lips
  0.772 | 0.773 | 0.773; it runs dark 0.0210 and 0.0132 H to the sides on the sheet and 0.000 and 0.003 on the still.
  The build's own table: brow 0.8300 | 0.8271, mouth 0.7710 | 0.7699, face 0.0970 | 0.0963, head with ears 0.1198 |
  0.1220.
- Still missing, by these measures: the jaw under the ears is 0.008 to 0.0095 H narrower than the sheet's (0.765 to
  0.775 H) and the head 0.0015 to 0.003 H broader at the ears' height; neither was changed in this round. The curls
  are 0.0050 H across where the sheet's are about half that (STATED by eye; the sheet's own autocorrelation gives no
  peak, 0.069: UNKNOWN by measure), the grain under the mouth 0.157 against the sheet's 0.281, and the sheet's lower
  rows run in waves where the built rows are level. The lips are fuller than the sheet's and the line between them is
  not dark to the sides.
- The gold's hammer marks and wear: take 2 of the gold's sheet was generated (`generated/king6_gold_gen_take2.png`,
  recipe section 5) and is not used; take 1 is kept (CHOSEN beside the sheet, unmarked; measures in the recipe). The
  relief of take 1 is laid on half as steep again (`GOLD_TILT` 0.14 to 0.21, CHOSEN; depth 1.38 to 2.07 mm): the robe's
  tilt mean 0.0303 to 0.0419, p99 0.1659 to 0.1891; the head's mean 0.0108 to 0.0138; the whole's p99 0.1979 to 0.2044.
  Takes: gold 2 of 4, stones 1 of 4 (no new take in this round), beard 1 of 4, tower 1 of 4.
- In the close view after the round (MEASURED, `measure_world_parts.py`): the tower's front 0.0513 (0.0691 before),
  the cap's 0.1971 (0.2057), the chest's 0.0539 (0.0704): the new light, no map of these parts was darkened.
- Fire sheets after the round: left 2 peak 11.194, mean 0.2081; left 3 peak 6.165, mean 0.1613.
- The second state and a lighter copy for the levels of detail: not begun, as ruled.

## Follow-up 13 (Dec 3, 2026, 1:56 PM MT): the jaw and ears, the eyes and lips, the beard's curls, the gold's wear

Labels as in the reports: MEASURED, STATED, UNKNOWN, CHOSEN. The figure is in work.

- Merges of `origin/main`: `d8def62` (`f5a3c94`), `75db655` (`8062092`), `75414a1`, the seventh landing (`ec69df8`),
  and `a9f5c5d` (`d9ae89e`) before the world stills. The stills of this round stand on `d9ae89e` (main `a9f5c5d`).
- Run again on the state of `7135de8` before any change (item 1, MEASURED): widths sheet | built: shoulder 0.705 H
  0.2381 | 0.2380; shoulder low 0.2591 | 0.2586; upper arm 0.2833 | 0.2829; elbow 0.2996 | 0.2986; hip 0.2304 | 0.2312;
  knee 0.1953 | 0.1946; hem 0.1665 | 0.1672. Shoulder: neck base 0.7329 | 0.733, corner 0.7024 | 0.7042. Foot rows
  0.030 to 0.100 H within 0.005 H (0.045: -0.0050; 0.040: +0.0048); the sheet's rows under 0.025 H are its plinth.
  Tower steps: sheet 0.904, 0.902; built 0.960, 0.936, 0.904, 0.902. Surface: tilt p99 0.2044 (King 1 STATED 0.1969).
  The look still was taken on `f5a3c94` (`king6_look_44`) and again after the round (`king6_look_47`).
  After the round: the widths, the shoulder, the foot rows and the tower's steps read as before
  (the same numbers to the last place; the tower's lowest step 0.1022 for 0.1007); surface: tilt mean 0.0314, p99 0.1775,
  roughness mean 0.398 (0.0324, 0.2051, 0.367 before; King 1 STATED 0.0402, 0.1969, 0.433). Look view, hall sRGB
  medians, before (`king6_look_44`) | after (`king6_look_47`): King 6's lapis [127, 72, 37] | [127, 72, 38], turquoise
  [124, 83, 44] | [125, 82, 44], gold [186, 98, 26] | [187, 99, 26]; King 1's blue stripes [4, 3, 27] | [4, 3, 27].
- Item 2, `measure_face_forms.py`, breadth from outline to outline, the sheet | before | after (MEASURED on front
  stills with the maps): 0.800 H 0.1152 | 0.1167 | 0.1152; 0.795 0.1128 | 0.1152 | 0.1129; 0.790 0.1097 | 0.1129 |
  0.1098; 0.785 0.1066 | 0.1091 | 0.1060; 0.780 0.1035 | 0.1045 | 0.1030; 0.775 0.0942 | 0.0862 | 0.0923; 0.770 0.0926
  | 0.0831 | 0.0923; 0.765 0.0911 | 0.0816 | 0.0908. How: the jaw's sides under the ears stand 0.0046 H farther out
  (0.742 to 0.7815 H; CHOSEN from the table), and what stands farther out than 0.047 H between 0.770 and 0.812 H (the
  ears; 592 points) is drawn in by up to 16 % of its reach. The base's own group for the ears held no point on the
  built mesh (0 found): the first try moved nothing and the selection is now by place.
- Item 3, the eyes. MEASURED on the sheet at the eyes' middle columns: the opening is dark from 0.826 to 0.810 H, its
  middle at 0.818, 0.016 H tall; the base's opening stood at 0.8118 H, 0.0090 H tall. Now the rim is drawn 0.0045 H
  higher and 0.0160 H tall (0.0224 H wide), finer (0.0010 H), round a flat plate set back 0.0028 H at its edge
  (CHOSEN), and the base's ball and lids inside it (304 points an eye) are set behind the plate; the brow stands
  0.0029 H higher. The plate's albedo is the gold's times the sheet's own ratio of eyeball to forehead in linear light
  (0.38, 0.25, 0.17; the sheet's medians [135, 87, 47] and [208, 166, 114]; an even colour, no dust), its roughness
  0.60: CHOSEN, and for the lead's ruling, since follow-up 10 named the ball plain gold. The lid's dark rows (rows
  under 0.6 of the forehead's brightest), the sheet | before | after: viewer's left 0.828 | 0.831 to 0.817 | 0.821 to
  0.818; viewer's right 0.826 to 0.820 | 0.826 to 0.824 | none under the threshold. Tried in the round and dropped: a
  shallower plate with a hollow between brow and lid gave no dark row on the right and 0.827 alone on the left.
- Item 3, the lips: `mouth-lowerlip-volume-decr` 0.45, `mouth-upperlip-volume-decr` 0.60 (CHOSEN beside the sheet,
  unmarked; no measure of fullness stands yet: UNKNOWN by measure); the seam between the lips is cut in as form
  (0.0030 H deep, full to 0.015 H from the middle, out at 0.021 H; 609 points) with a hollow under the lower lip.
  The line between the lips at 0.772 | 0.773 | 0.7725 H; dark to the sides 0.0210 and 0.0132 | 0.000 and 0.0031 |
  0.0130 and 0.0122 H. The sheet's dark runs on the middle line are three (under the nose 0.789 to 0.782, the lips'
  line, under the lower lip 0.766 to 0.762); the built face holds the lips' line only (the script prints it under
  the name of the nose's underside, because nothing under the built nose is dark).
- Item 4, the beard. The form carries each curl's place and size and the rows' waves: 724 curls, 0.0032 H across by
  0.0035 H down (0.0050 by 0.0056 before; CHOSEN nearer the sheet's), each row half a curl aside of the one above,
  waves 0.020 H long, 0.0008 H high on the cheeks growing to 0.0022 H in the lower rows, a knob 3.2 mm high, each
  cell cut through its raised node, the low edges between the curls sharp, no curl left out, the height growing from
  0.35 at the upper edge to full 0.006 H under it, the rim 0.8 mm under the skin (2.5 before). 3,317 nodes (445 on
  the skin and the moustache); beard 7,042 triangles (6,536 before), the figure 47,460 (46,954; the test allows
  48,811). The normal map carries each curl's turns, from `generated/king6_beard_gen.png` (take 1) on the same
  lattice (`beard_axis.json`). Grain over brightness, the sheet | before | after: under the mouth 0.2807 | 0.1573 |
  0.2198; cheeks 0.1243 and 0.1379 | 0.1345 and 0.1569 | 0.1588 and 0.1438; bare cheek 0.0583 | 0.0713 | 0.0462.
  Curl to curl under the mouth (autocorrelation's peak): the sheet none (0.069) | before 0.0038 H across (0.50),
  0.0053 down (0.585) | after none across (-0.020), 0.0038 down (0.105): the level grid no longer stands by measure.
- Item 4, the dark specks at the upper edge (`measure_beard_edge.py`, `beard_edge_table.json`): a band 0.004 H over
  and under the beard's upper edge; a speck is a connected patch under half the band's median. Front stills: the
  sheet 0, before 0, after 0. In the hall's face still: before 12 specks (0.0055 of the band under half
  its median), after 4 (0.0027); the sheet 0. STATED: they were
  the steep faces at the shell's rim, 2.5 mm under the skin, and curls left out in the first row; the rim now lies
  0.8 mm under the skin and no curl is left out.
- Item 5, the gold (`measure_hall_hammer.py`, `hammer_table.json`): grain is the fine brightness's spread over the
  median in a patch, mirror the 99.5th hundredth over the median. Front stills, the sheet | before | after: cheeks
  grain 0.0445 | 0.0682 | 0.0493, mirror 1.241 | 1.291 | 1.241; forehead grain 0.1213 | 0.0826 | 0.1001, mirror 1.543 |
  2.867 | 2.864; crown grain 0.1287 | 0.0245 | 0.0296, mirror 2.082 | 1.826 | 1.631. In the hall's face still, before
  | after: cheeks grain 0.1616 | 0.1693, mirror 3.162 | 2.798; forehead grain 0.1030 | 0.1072, mirror 4.452 |
  5.204; crown grain 0.0513 | 0.0424, mirror 2.041 | 1.742. By these the gold does not yet read hammered in the hall
  as on the sheet: the forehead's grain is near the sheet's (0.107 against 0.121), the crown's a third of it, and the
  forehead mirrors more than the sheet's (5.2 against 1.5).
  What was changed: the head's share of the gold sheet's relief 0.35 to 1.0, the cap's to 2.0 (CHOSEN); roughness
  plus 0.09 in the gold sheet's hollows (dull in the hollows); head, cap and tower no smoother than 0.40. Tilt of the
  normal map, before | after: head mean 0.0138 | 0.0325, p99 0.0814 | 0.1350; cap mean 0.0740, p99 0.3077 after;
  robe 0.0419 | 0.0406; beard 0.0980 | 0.0601; the whole's p99 0.2044 | 0.1774 (King 1's 0.1969 STATED). Roughness
  means: head 0.393 | 0.470; cap 0.379 | 0.450; robe 0.352 | 0.369; beard 0.412 | 0.432; tower 0.446 after.
- Item 6, takes: gold 2 of 4 (take 1 kept), stones 2 of 4 (take 1 kept), beard 2 of 4 (take 1 kept), tower 2 of 4
  (take 2 used: its step p99 0.113 against take 1's 0.036; `TOWER_TILT` 0.09, slow tone taken out over an eighth).
  Rows for `ASSETS.md`, generated pictures (model `nano_banana_pro`, references `T-E` and `LOOK`, recipe
  `generated/RECIPE.md` sections 6 to 8):
  - `pipeline/blender/gallery/kings/king6/generated/king6_beard_gen_take2.png`, sha256
    `51d5d788214f8da9a7b310abe5ac0d7dcb93560238b910898278c37d2c984fa8`, not used.
  - `pipeline/blender/gallery/kings/king6/generated/king6_tower_gen_take2.png`, sha256
    `79c9bf14b4b15c25e9f1f29b778c2aad806fdc36a64bdf0cf51ecd05d1346caf`, used.
  - `pipeline/blender/gallery/kings/king6/generated/king6_stones_gen_take2.png`, sha256
    `86f855e0d3638eda332f516acc7f197abdb6eb0289a21486b581d52982ef4b08`, not used.
  Maps made from one: `public/assets/gallery/kings/king6/king6_normal.png` and `king6_orm.png` (by `bake_king6.py`):
  the tower's relief, roughness and hollows from `king6_tower_gen_take2.png`; the gold's from `king6_gold_gen.png`,
  the beard's from `king6_beard_gen.png`; `king6_albedo.png`: the stones' variation from `king6_stones_gen.png`.
- In the hall after the round (MEASURED, no colour changed for the hall): close view, sRGB medians, before | after:
  lapis [39, 20, 28] | [38, 20, 28]; turquoise [68, 79, 52] | [67, 79, 51]; gold [192, 93, 16] | [192, 92, 15],
  luminance 0.2032 | 0.1988; face view gold luminance 0.1422 | 0.1316; the eyes' plates [83, 15, 2] beside the cheeks'
  [99, 30, 4] in the face view. The tower's front 0.0513 | 0.0517, the cap's 0.1971 | 0.2023, the chest's 0.0539 |
  0.0487. STATED from the world still, unmarked: the eyes now read open, and as dark hollows from afar.
- Still missing, by these measures: the right eye holds no row under the threshold and the left's rows stand 0.005 H
  lower than the sheet's; a fold of the base's lid still crosses the lower part of each opening (STATED from the
  clay). Nothing is dark under the nose (the sheet 0.789 to 0.782) nor under the lower lip (0.766 to 0.762). The
  jaw at 0.775 H is 0.0019 H narrower than the sheet's. The crown's grain 0.0296 against 0.1287 and the forehead's
  mirror 2.864 against 1.543: the generated gold sheet's relief is broad dents, the sheet's wear is fine. The grain
  under the mouth 0.220 against 0.281. A bare strip of jaw stands between ear and beard (the beard's field ends at
  0.050 H): not mended.
- The second state and a lighter copy for the levels of detail: not begun, as ruled.

## Follow-up 14 (Dec 3, 2026, 2:43 PM MT): almond eyes of the face's gold, the mouth, the upper arms, the gold's third take

In work. Labels: MEASURED, STATED, UNKNOWN, CHOSEN. Build 61, bake 47, stills `_49` (the fourth pass of this round; the third, build 60, bake 46, stills `_48`, is commit `2eee5ef`). Before = `daf60e6` (build 59, bake 45).

- Ruling kept: the round rim round each eye is gone; the eye's plate and its darker colour are gone (the albedo's
  factor 0.38, 0.25, 0.17 and the eye's own roughness 0.60 are out of `bake_king6.py`). The eye is of the face's
  gold. Its dark is form (the ball 0.0032 to 0.0042 H behind the skin, the upper lid's edge 0.0008 H in front of it)
  and the occlusion map (the bake's own, held between 0.40 and 0.55 in the opening, mean 0.468; the sheet's ball
  stands at 0.39 to 0.47 of its forehead: CHOSEN from that).
- Corrected (MEASURED on the sheet, `measure_mouth.py`, rows 0.001 H apart at the eyes' middle columns): a dark band
  under the brow 0.826 to 0.820 H, the upper lid's bright edge 0.819, the ball 0.818 to 0.809, the lower lid's
  bright edge 0.808. The opening is 0.009 H tall with its middle at 0.813 H. Follow-up 13's "0.016 H tall" took the
  band under the brow and the opening as one; the round rimmed opening followed from that error.
- Eyes as built (MEASURED on the mesh, the build's log): each a sheet of 24 by 16 points over the face (14 by 16 in the third pass); the opening
  almond, 0.0232 H wide, 0.0090 H tall, its middle at 0.8115 H, the same numbers for both eyes (level: difference 0).
  In the maps' front still (neutral light), sheet | before | after: the left eye's dark band 0.826 to 0.820 | 0.821 to
  0.812 | 0.819 to 0.818; the ball over the forehead 0.465 | 0.777 | 0.669; the right eye: 0.826 to 0.820, ball 0.385
  | no row under 0.6 of the forehead | none (darkest 0.632). Not reached: in neutral light a gold ball of the face's
  colour does not stand at the sheet's 0.39 to 0.47.
- Mouth (MEASURED): on the mesh the lower lip's front stood 0.0010 H behind the upper lip's front before and stands
  0.0018 H behind it now; the hollow under the lower lip is 0.0035 H deeper (middle 0.7632 H), the hollow under the
  nose 0.0040 H (0.790 down to 0.7825 H; 0.0055 H in the third pass), depths CHOSEN. In the maps' front still, sheet | before | after: dark rows
  under the nose 0.789 to 0.782 | none | none; the lips' line 0.773 to 0.771 | 0.773 to 0.772 | 0.773 to 0.772; the
  lower lip 0.770 to 0.767 (0.004 H high) | from 0.771, no dark row ends it | the same; dark under it 0.766 to 0.762
  | none | none. Not reached by this measure. The script's lower lip's width does not hold (it reads the sheet's
  highlight alone, 0.012, and finds no end on the built mouth); by the columns read at follow-up 14's start the
  sheet's lower lip is about 0.024 H wide and the built about 0.026 (before; not measured again).
- Upper arms (MEASURED): 20 sides (10 before), the shoulder's cap in nine rings (five); 1,432 triangles (672). The
  robe's 44 sides are unchanged. Triangles 48,590 (47,460 before; 47,990 in the third pass; cap 48,811).
- Gold: take 3 of 4 (`generated/king6_gold_gen_take3.png`, sha256
  `167308bdb0219484236a967b9d6ece6490b9bec615eeb332de8527692dcdd6d6`, recipe `generated/RECIPE.md` section 9) on the
  head and the cap, 0.36 m to its width (a dent about 10 mm, 0.0028 H: CHOSEN), and on the cap once more at 0.09 m
  as fine grain. Front still of the maps (`measure_hall_hammer.py`), sheet | before | after: crown grain 0.1287 |
  0.0296 | 0.0465, mirror 2.082 | 1.631 | 1.442; forehead grain 0.1213 | 0.1001 | 0.1116, mirror 1.543 | 2.864 |
  2.262; cheeks grain 0.0445 | 0.0493 | 0.0340, mirror 1.241 | 1.241 | 1.218. Roughness means: head 0.470 | 0.611,
  cap 0.450 | 0.466. Tilt at the 99th percentile: head 0.1350 | 0.1172, cap 0.3077 | 0.2578, whole 0.1774 | 0.1705.
  Not reached: the crown's grain is 0.36 of the sheet's, the forehead's mirror 1.47 times the sheet's.
  Hall, face view (`_47` | `_49`): cheeks grain 0.1699 | 0.1286, mirror 2.699 | 2.427; forehead 0.1092 | 0.1214,
  5.201 | 4.467; crown 0.0428 | 0.0442, 1.753 | 1.607.
- Jaw (MEASURED, `measure_face_forms.py`), sheet | before | after: 0.780 H 0.1035 | 0.1030 | 0.1037; 0.775 H 0.0942 |
  0.0923 | 0.0938; 0.770 H 0.0926 | 0.0923 | 0.0923; 0.800 H 0.1152 | 0.1152 | 0.1167 (0.0015 H wide there now).
- Takes so far: gold 3 of 4, stones 2, beard 2, tower 2.
- Rows for `ASSETS.md` (the lead writes them):
  - `pipeline/blender/gallery/kings/king6/generated/king6_gold_gen_take3.png`: generated picture, `nano_banana_pro`,
    references `T-E` and `LOOK`, sha256 as above, used on the head and the cap, untouched as generated.
  - Maps made from it: `public/assets/gallery/kings/king6/king6_normal.png` (the head's and the cap's dents and the
    cap's grain) and `king6_orm.png` (their specks and hollows in the roughness, hollows in the occlusion), by
    `bake_king6.py`. Nothing of it is in `king6_albedo.png`.
- Not mended (MEASURED, `measure_beard_edge.py`, hall face still, as the script runs now): specks 7 (share 0.0029) on
  `_47`, 11 (share 0.0042) on `_49`; the sheet 0. The "4" of the report before is not reproduced by this run. The
  bare strip between ear and beard: unchanged, the beard's field still ends at 0.050 H and 84 degrees to each side.
- Hall (MEASURED; no colour changed for the hall), stills `_49` on `origin/main` `a9f5c5d`: close view lapis
  [37,19,28], turquoise [66,79,51], gold [192,92,15] luminance 0.1993 (0.1988 before); eyeballs [167,58,5] 0.1105
  beside the cheeks under the eyes [132,43,5] 0.0774 (before: plates [83,15,2] beside cheeks [99,30,4]). Face view:
  gold 0.1337, eyeballs [169,61,5], cheeks [118,37,4]. Tower's front 0.0522, cap 0.2048, chest 0.0486.
- Seen, unmarked (STATED): from the walker's place the eyes read as two almond forms of the face's gold under the
  brows, nearer closed than open; no rim, no dark holes. In the face view the eye's sheet still shows as a panel
  with straight edges round each eye, with facets in the hollow under the brow and slivers beside the nose; the
  fourth pass has fewer facets than the third, the panel's edges stand in both. Not reached.

- After the merge of `origin/main` `57c9359` (merge commit `70ed5bb`; the hall's lightmaps and `config/look.json`
  came with it), stills `_50` stand on it (MEASURED, no colour changed for the hall): close view lapis [36,19,27],
  turquoise [66,78,51], gold [185,86,14] luminance 0.1791 (0.1993 on `a9f5c5d`: the hall's change, not the king's);
  eyeballs [158,58,6] 0.1010 beside the cheeks under the eyes [125,40,4] 0.0687. Face view: gold 0.1238, eyeballs
  [160,60,7], cheeks [115,36,4]; cheeks grain 0.1213, mirror 2.396; forehead 0.1271, 4.623; crown 0.0451, 1.633;
  specks 12 (share 0.0048).

## Follow-up 15 (Dec 3, 2026, 8:53 PM MT): the base's own eyes, the mouth under a moustache's band, the strip before the ears, the gold's grain

The figure is in work. Build 62 (last step "62h"), bake 49, stills `_53` (hall, on `origin/main` `c7fe5b1`, merged as `2cc8041`; `_52` stand on `a3ca19a`). No paid
call, no new take (gold 3 of 4 as before, stones 2, beard 2, tower 2); the maps are refined from the takes at hand.
No colour changed for the hall. `src/world/gallery/kings/king6.ts` unchanged since `ae960a2`.

- Merge (item 1): `origin/main` `a3ca19a` merged as `2a6c27d`.
- Eyes (item 2, CHOSEN): the laid-over eye sheets are no longer made (`EYE_SHEET = False`); they were the panels
  with straight edges, the facets under the brows and the slivers beside the nose. The eye is the base's own lids
  and ball, untouched, of the face's gold; its dark is form and occlusion alone (bake: 2,087 texels of the opening,
  occlusion mean 0.505). MEASURED on the mesh by rays: opening 0.0232 H wide, 0.0090 H tall, middle 0.8118 H, both
  eyes from one mirrored half (the sheet: lid edge 0.819, lower lid 0.808). Frees 1,380 triangles.
  `measure_mouth.py` on the maps' front still, sheet | before (`8a7542f`, maps 47) | after (maps 49): the eye's
  darkest over the forehead, left 0.341 | 0.516 | 0.735, right 0.249 | 0.632 | 0.803. Not reached: the sheet's
  eye stands darker under a raised upper lid (the sheet is lit from above, the maps' still evenly; UNKNOWN how much
  is light); no raised lid ridge is built.
- Mouth and moustache (item 3, CHOSEN from one view): the moustache's roll lies on the upper lip (its middle 0.0032 H
  over the lips' line, 0.0062 before; ends drooping 0.0100 H) and is covered by the beard's curls, which run on into
  the beard beside the mouth (the lips' corners lie under curls; bare to 0.0205 H before, to 0.0125 H now). The
  band's two lowest rows carry no curl and end in one even edge on the lips' line. The seam is cut 0.0016 H deep
  (0.0030), the lower lip's front 0.0004 H behind the upper's (0.0018), the bare lower lip a half round closing
  0.0105 H under the line. `measure_mouth.py`, sheet | before | after: lips' line 0.773 to 0.771 | 0.773 to 0.772 |
  0.773 to 0.772; dark under the nose 0.789 to 0.782 | none | none; lower lip's end 0.767 | none found | none found;
  dark under the lip 0.766 to 0.762 | none | none. Not reached: the moustache is the beard's curl shell over a roll
  moved by code, not a sculpted band; small dark ticks stand in the lips' line where the shell's edge dips in;
  the sheet's dark rows under nose and lip are not found by the measure on the evenly lit still.
- The bare strip (item 4, CHOSEN): the curl field runs to 96 degrees round the head (84) and up before each ear to
  0.846 H, within 0.0065 H of the head's own outline (MEASURED on the mesh, ears left out); beyond 84 degrees the
  beard's wedge takes curls above 0.765 H. STATED from the stills, unmarked: from the front the beard now climbs
  before the ear to the brow's end; from the side (debug clay view, not sent) that strip is a narrow column with
  bare temple and jaw between it and the ear. Not reached from the side.
- Specks (item 4, MEASURED, `measure_beard_edge.py`, hall face still; the run's numbers as the script stands now):
  sheet 0 | `_50` 17 (share 0.0065; it gave 12 with the table of `8a7542f`: the band moves with the built table) | `_52` (hall of `a3ca19a`) 19 (0.0083) | `_53` (hall of `c7fe5b1`) 6 (0.0028). Not removed; the fall from 19 to 6 is the hall's light, not the king's. The first curls under the beard's upper edge begin at 10 % of their height
  (35 %) and reach full height 0.009 H under it (0.006).
- Gold (item 4, refined from take 3, no new take; CHOSEN): the cap's second layer of take 3 at half the tile (a dent
  about 5 mm; a quarter before), 3.0 mm deep (1.0), its roughness following that relief by up to 0.15; the forehead
  from 0.828 H up no smoother than 0.76, the head elsewhere 0.62 (0.58). `measure_hall_hammer.py`, maps' front
  still, sheet | before | after: crown grain 0.1287 | 0.0465 | 0.0693, mirror 2.082 | 1.442 | 1.361; forehead grain
  0.1213 | 0.1116 | 0.1062, mirror 1.543 | 2.262 | 1.825; cheeks grain 0.0445 | 0.0340 | 0.0300, mirror 1.241 | 1.218 |
  1.207. Not reached: the crown's grain is 0.54 of the sheet's, the forehead's mirror 1.18 times the sheet's; the
  crown's mirror moved away from the sheet's.
  Hall, face view, `_50` (as reported at `8a7542f`) | `_52` (hall of `a3ca19a`) | `_53` (hall of `c7fe5b1`): cheeks grain 0.1213 | 0.1170 | 0.0983, mirror 2.396 | 2.304 | 1.965; forehead 0.1271 | 0.0977 | 0.0820, 4.623 | 4.240 | 3.320; crown 0.0451 | 0.0652 | 0.0609, 1.633 | 1.665 | 1.553.
- Jaw (item 4, MEASURED, `measure_face_forms.py`): the outline at the ears' height is the ears'; their reach is drawn
  in row by row. Sheet | before | after: 0.800 H 0.1152 | 0.1167 | 0.1152; 0.795 H 0.1128 | 0.1137 | 0.1121; 0.790 H
  0.1097 | 0.1106 | 0.1091; 0.785 H 0.1066 | 0.1060 | 0.1060; 0.780 H 0.1035 | 0.1037 | 0.1045; 0.775 H 0.0942 |
  0.0938 | 0.0938; 0.770 H 0.0926 | 0.0923 | 0.0923.
- Triangles (MEASURED on the mesh): 48,260 (48,590 before; cap 48,811). Head 24,352, beard 8,090.
- Mended on the way: shell points that end in no quad were made and removed, their places taken by later points,
  so some faces counted to no part; such points are no longer made (the build prints any face of no part: none).
- Hall (MEASURED; no colour changed for the hall), stills `_53` on `c7fe5b1` (`_52` on `a3ca19a` in brackets; `_50` on `57c9359` before: gold 0.1791): close view lapis [112,53,42] ([37,20,28]), turquoise [122,100,63] ([66,78,51]), gold [214,116,21] luminance 0.2685 ([184,86,14] 0.1788); eyeballs [177,67,7] 0.1325 beside the cheeks under the eyes [161,58,7] 0.1180. Face view: gold [191,87,16] 0.2009 (0.1235), eyeballs [183,73,8] 0.1472, cheeks [151,54,7] 0.1113. The change from `_52` to `_53` is the hall's on main (same king, same maps).
- Rows for `ASSETS.md`: none new (no new generated picture; `king6_normal.png` and `king6_orm.png` are baked anew
  from the same takes by `bake_king6.py`; nothing of them in `king6_albedo.png`).
- Second state and lighter copy: not begun, as ruled.
- Checks on `2cc8041` (MEASURED): `npm run typecheck` exit 0; `king6.test.ts` 8 of 8; whole suite 391 of 392: the one
  failing is `src/world/gallery/bay1/bay1.test.ts` (pruned bay 1 files such as `public/assets/gallery/bay1/pillar_left2.glb`
  stand on this branch and not on main; in the branch at `8a7542f` already; not King 6's files, not touched; UNKNOWN
  how they came onto the branch); fresh `npm run build` (dist removed first) passes, the glb in dist equals the
  branch's.
- Seen, unmarked (STATED): in the hall's face still the eyes are two almond forms of the face's gold in the base's
  own lids, no panel, no facets, no slivers of a sheet; thin dark creases of the base's own form stand beside the
  nose's root. The mouth is a closed line under a band of curls with the lower lip under it; the line still reads
  darker and taller than the sheet's and carries small ticks. The crown reads hammered.

## Follow-up 16 (Dec 3, 2026, 9:38 PM MT): lid rims, a sculpted moustache, the jaw's side, the crown's grain, bright specks

In work. One level of detail, one state. No paid call, no new take (gold 3 of 4, stones 2, beard 2, tower 2), no
colour changed for the hall, `src/world/gallery/kings/king6.ts` untouched (unchanged since `ae960a2`).

- Item 1 (MEASURED): `origin/main` `ebfb516` merged as `2f94d07`; 22 pruned bay 1 files that stood on this branch and
  not on main (`public/assets/gallery/bay1/`: `fires_left2.json`/`.png`, `floor_bay1.glb`, `pillar_left2.glb`,
  `plinth_left1.glb`, `torch_left2.glb`, `wall_left_bay1.glb` and their 15 maps) removed in `c4712b8` on the lead's
  order (outside King 6's folders: STATED). Main moved on twice in the round: `786da4f` merged as `38741f3`, `5b41b47`
  as `dbfe81e` (King 6's own asset files, which main carries from an earlier landing, stay the branch's; own folders
  unchanged by the merges: MEASURED).
- Lid rims (CHOSEN, form): per eye two raised ridges, the upper and the lower lid's edge, along the opening's edge
  found by rays on the base's own lids; radius 0.0011 H at the middle, thinning to the corners,
  0.0005 H before the skin; about 272 triangles in part "uraeus". Eyes' darkest over the forehead, maps' front
  still, sheet | before (`f816d82`) | after: left 0.341 | 0.735 | 0.610; right 0.249 | 0.803 | 0.629 (MEASURED,
  `measure_mouth.py`). Not reached: the sheet's eyes are darker still (its painted top light; no colour is changed).
- Moustache (CHOSEN, form, from one view): the curl shell's strip over the lips and the round roll under it are gone.
  A band lofted from 17 rings of 8 points lies over the upper lip: half length 0.0215 H, 0.0040 H half height beside
  the middle with a shallow notch under the nose, thinning by 72 % to its ends, which drop 0.0105 H and run under the
  beard's curls; 0.0020 H deep (0.0028 H in the first build read as a lip from below in the hall). Its strands are
  ridges 0.0032 H apart along the band, 1.8 mm from groove to ridge, grooves 0.10 rougher: normal and roughness maps
  only. Lips' line, sheet | before | after: 0.773 to 0.771 | 0.773 to 0.772 | 0.773 to 0.772 (MEASURED). The sheet's
  dark row under the nose (0.789 to 0.782) is not in the maps' neutral-lit still (none before, none after).
- The jaw's side behind the beard (STATED plainly: closed in the maps only, not in the mesh, and weakly). The head's
  skin behind the shell's last column and before the ear's front, 0.765 to 0.803 H, and the temple's strip before
  the ear up to 0.846 H (8,246 texels, MEASURED) carry the beard sheet's curls in the normal and roughness maps
  (bake 51). Seen from the side with the normal map alone, unmarked: a low texture under the head's hammer grain,
  not curls. Two trials were withdrawn. (a) In the mesh (the shell run on to 108 degrees on the jaw's band, build
  63c, not committed): +296 triangles for a patch at the band's upper part alone, with loose bits where the beard's
  wedge lies before the skin; the whole gap is about 1,900 triangles by the lattice's count (CHOSEN estimate) against
  611 free under the cap. (b) In the maps (bake 52, commit `ddefbd6`: each cell a round knob 2.0 mm high): in the
  hall's face still the whole face then read faceted and the specks rose (bright 29 to 33, dark 35 to 36, stills
  `_56`, `_57`); with bake 51's maps on the same hall they are 7 and 6 (`_58`), so the cause was that bake, not the
  hall (MEASURED; a trial with main's older line of `lighting.ts` changed nothing; UNKNOWN why knobs on the jaw
  reach the whole face). The maps and `bake_king6.py` stand again as in `ef60bad`. Not reached: a closing in form.
  Jaw breadth unchanged (MEASURED, `measure_face_forms.py`, sheet | before | after): 0.800 H 0.1152 | 0.1152 |
  0.1152; 0.795 0.1128 | 0.1121 | 0.1121; 0.790 0.1097 | 0.1091 | 0.1091; 0.785 0.1066 | 0.1060 | 0.1060; 0.780
  0.1035 | 0.1045 | 0.1045; 0.775 0.0942 | 0.0938 | 0.0938; 0.770 0.0926 | 0.0923 | 0.0923.
- The crown's grain (MEASURED, `measure_hall_hammer.py`, maps' front still, sheet | before | after): grain 0.1287 |
  0.0693 | 0.1154 (the order: 0.11 to 0.128), mirror 2.082 | 1.361 | 1.392. The cap's second layer of take 3: 0.4 of
  the tile (a dent about 4 mm), 7.0 mm deep in the normal map (3.0), roughness following the relief by up to 0.36
  (0.15), gain 1.5; a first bake at 4.8 mm and 0.26 gave 0.0958. CHOSEN by that measure. Forehead 0.1213 | 0.1062 |
  0.1054, mirror 1.543 | 1.825 | 1.809; cheeks 0.0445 | 0.0300 | 0.0300, 1.241 | 1.207 | 1.207. Not reached: the
  crown's mirror.
- Bright specks on the face. Done: take 3's specks no longer in the head's roughness; along the beard shell's whole
  border the row next to the edge carries no curl (0.6 mm before the skin) and the next row curls of 45 % height.
  New measure `measure_bright_specks.py` (window and threshold CHOSEN, eyes with their rims left out), hall's face
  still, before `_53` (`f816d82`, hall of `c7fe5b1`) | after `_58` (hall of `5b41b47`): 8 specks, 183 pixels, share
  0.00207 | 7 specks, 66 pixels, share 0.00075. Dark specks at the beard's edge (`measure_beard_edge.py`, the band
  as it now lies): 3 | 6. Not reached: the specks are fewer pixels, not cleared (single bits at the nose's wings,
  an eye's corner and the beard's upper edge).
- Hall (MEASURED; no colour changed for the hall), `_53` | `_58`: close view gold [214,116,21] luminance 0.2685 |
  [213,117,23] 0.2694; lapis [112,53,42] | [109,55,47]; turquoise [122,100,63] | [122,105,70]; eyeballs [177,67,7]
  0.1325 | [174,68,8] 0.1416; cheeks under the eyes [161,58,7] 0.1180 | [159,60,9] 0.1191. Face view gold 0.2009 |
  0.2078. Hammer, hall's face still `_53` | `_58`: crown grain 0.0609 | 0.1273, mirror 1.553 | 1.776; forehead
  0.0820 | 0.0917, 3.320 | 3.209; cheeks 0.0983 | 0.0790, 1.965 | 1.870.
- Triangles (MEASURED on the mesh): 48,200 (48,260 before; cap 48,811). Head 24,352, beard 7,694, uraeus 1,024.
- Rows for `ASSETS.md`: none new (no new generated picture; the maps are baked anew from the same takes; nothing of
  them in `king6_albedo.png`).
- Second state and lighter copy: not begun, as ruled.
- Seen, unmarked (STATED): a crease stands down the middle of the forehead and the nose's bridge (there before; not
  in this order); other files that main pruned earlier still stand on this branch outside King 6's folders
  (`pipeline/blender/gallery/build_bay1.py` and others; UNKNOWN whether wanted gone; not touched).
