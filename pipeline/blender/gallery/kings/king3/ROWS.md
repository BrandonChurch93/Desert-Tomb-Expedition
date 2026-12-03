# King 3: rows for the lead (in work)

King 3 of the gallery of kings: rayed crown, mace and spear, teal diamond robe. The third figure from the left on the sheet `T-D`
(`references/approved/Desert Tomb Expedition - DS K1 - 2720x1530.png`). His place: "left 3" in `world/layout.json`, Area 7.
These rows are ready to be taken into `ASSETS.md` and `CREDITS.md`; this branch does not edit those files.

## Outside files (third-party)

| File | Source, version | Terms | Used for |
| --- | --- | --- | --- |
| `.tools/mpfb/mpfb2-v2.0.18.tar.gz` (installed by `pipeline/install_mpfb.sh`, never committed, never shipped; sha256 `2909fdf3de140d7ba13b024f3316e8c9862b312d80b39469dfeaba25af30d1c8`; asset packs used: none, only what the add-on bundles) | https://github.com/makehumancommunity/mpfb2/archive/refs/tags/v2.0.18.tar.gz | Bundled base mesh, targets and rigs: CC0 1.0 Universal. Code: build time only, never shipped. Already a row of `ASSETS.md` ("MPFB") and of `CREDITS.md`; nothing new is added by King 3. | King 3's head, hands, arms, neck, shoulders and feet: MPFB's base mesh set by 49 of its targets, posed on its `game_engine` rig, all by `build_king3.py` |
| Blender 4.5.17 LTS (`.tools/blender-4.5.17-linux-x64/`, never committed) | https://download.blender.org/release/Blender4.5/ | Build time only, never shipped. Already in `ASSETS.md`. | Runs every script below |

Nothing out of Blender Studio's Human Base Meshes bundle is in the figure. No asset pack. No picture-to-model service. No paid call.
The face is set by numbers to the sheet's king and is the likeness of no real person.

## Generated pictures

None. Every surface of King 3 (gold, the diamond lattice of gold lines, turquoise stone and red studs, the mark on the cheek, the dust)
is computed by `finish_king3.py` from the figure's own mesh (position, normal, part and occlusion baked on that mesh). No picture is generated
and no outside texture is used.

## Built assets (rows for `ASSETS.md`, "Built assets")

| File | What it is | Script or recipe |
| --- | --- | --- |
| `public/assets/gallery/kings/king3/king3.glb` | King 3 (left 3), in work: one mesh, 42,614 triangles, `UVMap` and `UVLightmap`, origin at the soles, 3.5 m to the crown's top, faces +Z (`gallery.gold-kings-eight-designs`) | `pipeline/blender/gallery/kings/king3/build_king3.py`, then `finish_king3.py` |
| `public/assets/gallery/kings/king3/maps/king3_albedo.png`, `king3_normal.png`, `king3_orm.png` | King 3's maps at 2048, computed on the figure's own mesh (albedo sRGB; normal and occlusion-roughness-metal linear) | `pipeline/blender/gallery/kings/king3/finish_king3.py` |
| `public/assets/gallery/kings/king3/fires_left_3.png`, `fires_left_4.png`, `fires_right_3.png`, `fires_right_4.png`, each with its `.json` | The fire light of King 3's place on his second UV set, one layer a torch, 1024, RGBM with the multiplier to the power 4 (`ramp.wall-torches-in-holders`, light group `fires`); first bake, with the layout's solids as plain blockers | `pipeline/blender/gallery/kings/king3/bake_king3_light.py` |
| `public/assets/gallery/kings/king3/manifest.json` | Bytes and sha256 of every file above | written by `finish_king3.py` and `bake_king3_light.py` |

## What came from the first bay (copied, not edited there)

| In King 3's files | Taken from |
| --- | --- |
| `bake_king3_light.py`: `write_rgbm_pow4_png()`, the Cycles settings of the light bake, the fire as a point light (colour 1.0, 0.50, 0.15; 260 W; soft size 0.11; 0.08 m above the flame point) | `pipeline/blender/look/bake_bay1_lightmap.py` |
| `src/world/gallery/kings/king3.ts`: the decode of a fire layer on `TEXCOORD_1` into the irradiance and into the indirect specular term, with the bay's factors (`+ vec3(0.055, 0.030, 0.010)`; `radiance += lm * 0.62 + vec3(0.085, 0.048, 0.016)`); the texture settings; the material's settings | `src/world/gallery/bay1/rgbm.ts`, `src/world/gallery/bay1/loader.ts` |
| `src/world/gallery/kings/king3.ts`: the way the staging figure is hidden (fragments discarded inside a box, nothing deleted) | `src/world/gallery/bay1/hideStaging.ts` |
| imported, unchanged: `smart_uv_unwrap`, `export_glb`, `load_gallery_layout` | `pipeline/blender/gallery/common.py` |
| imported, unchanged: `evaluateFlameState` (the flicker of a fire) | `src/world/gallery/bay1/flame.ts` |

## The factors at which the fire layers are bound (`src/world/gallery/kings/king3.ts`)

- `KING3_LIGHT_INTENSITY = 0.3` (the lead's rule of Dec 3, 2026, for every king until the hall's light is decided): the sum of the layers and the two warm floors below are multiplied by it. `king3.test.ts` holds it.
- A layer's light: its decoded value (RGB x alpha^4 x the layer's `range` from its `.json`) x the fire's flicker (`evaluateFlameState(...).flicker`, about 1; 0 when the torch is not lit).
- Into the irradiance: the sum of the four layers x 0.3, plus 0.3 x `vec3(0.055, 0.030, 0.010)` while any of the four burns.
- Into the indirect specular term: the sum x 0.3 x 0.62, plus 0.3 x `vec3(0.085, 0.048, 0.016)` while any of the four burns.
- `KING3_STONE_LIGHT_NEUTRAL = 0` (the lead's ruling of Dec 3, 2026, 07:19 MST: a fill with no thing behind it). The shader block behind it is not emitted at 0; `king3.test.ts` holds the 0. The maps keep the sheet's teal: `measure_teal.py` writes `teal_check.json` (the sheet's teal against the albedo's median on the stone texels).
- The light is the lead's from here: `src/world/gallery/lighting.ts` on the landing branch replaces this loader's own binding once its commit is named.
- The other numbers are the first bay's own (`src/world/gallery/bay1/rgbm.ts`). The bake's fire is the bay's too (a point light of 260 W).

## The lean as contact (`KING3_LEAN_CONTACT` in `src/world/gallery/kings/king3.ts`; `world/layout.json` is not changed)

- The lead's ruling of Dec 3, 2026: contact, never a body inside another; no vertex deeper than 0.005 m inside pillar left 3 or the plinth's top.
- `solve_lean.py` keeps x, searches the tilt, sets the lowest vertex on the plinth's top (y -2.80) and moves the figure along z until its deepest point lies 0.001 m in the pillar. "Smallest" is the largest distance any vertex moves from the layout's placing. Its numbers, the two other answers it found and the touch point are in `lean_contact.json`.
- The numbers are for the lead to enter in the layout; until then the loader adds them to the layout's placing. The staging king is hidden at the layout's own placing.

## The surface pass (`finish_king3.py`; `kit/04-LOOK.md`, 2, line 1)

- In the normal and roughness maps only: fine hammer marks, small dents, scratches. Dust, in creases and on open upward faces only, is in the roughness map only (the lead's ruling of Dec 3, 2026, 08:24 MST: nothing of dust in the albedo). The albedo and the metal carry none of the four.
- Stray texels mended by script (in the recipe, `finish_king3.py`, after the bake passes): where a small face lies on a UV island of its own and holds no texel centre, the bake's margin fills its texels from a neighbouring island (cause of the pale turquoise speck in the fold of the right elbow, MEASURED: a sliver face of about 1.7 cm2 took the robe's stone). Every face whose own part differs from the part map at its UV middle writes its own part, position and normal into the texels it touches. Every face also takes back the texels it touches whose baked place lies more than `STRAY_FAR` (0.010 m) beyond the face's own reach (an island's rim filled from another island). The log prints the count ("stray texels mended").
- The robe's lattice against the sheet (`measure_lattice.py` -> `lattice_check.json`; shares of a patch of the robe, cords' width in H, median colours; the same on a maps still when its path is given). Cords `LINE_HALF` 0.148 of the pitch, square red studs at the crossings only, cords' gold duller (roughness +0.20) and darker (`LATTICE_GOLD_TONE`) than the body's gold.
- The face: the heavy jowls are in the mesh (`JOWL_*` in `build_king3.py`). In the normal map: the folds from the nose's wings past the mouth's corners, two creases between the brows, the brows' ridges with fine grooves. The mark on the cheek (king's right) is in the albedo, the metal, the roughness and the normal map.
- The soles and the spear's butt against the plinth's top and the floor: `measure_contact.py` -> `contact_check.json`.
- The two dark smudges at the neck's base (the lead's mail of Dec 3, 2026, 09:12 MST): `measure_neck_seen.py` casts the pixels of the close view onto the mesh as he stands in the hall and names the face each meets, with every map's and every fire layer's texel there -> `neck_seen.json`. Cause: 64 faces of the skin between the pelvis and the thighs (up to 0.96 m long) ran inside the trunk, since the feet's scaling carries the thighs' tops up to 0.63-0.72 H; two of them came out through the neck's skin by 0.5 to 4.8 mm and were seen from their backs. `build_king3.py` cuts them after the robe is laid and stops if one is left. `measure_neck.py` -> `neck_check.json` reads the four fire layers, the normals and the fires' rays on the neck's open faces.
- Closed-off texels of the light sheet, mended by script (in the recipe, `bake_king3_light.py`, on the raw layers after the four bakes): texels whose four layers together hold less than 0.03, grown by 2 texels, take the mean of their open neighbours, 6 texels deep, so that linear filtering and the denoiser carry no dark over a rim. Each layer's json names the count (`closedOffTexelsFilled`). The raw layers are working files (`out/work/king3/fire_raw_<id>.npy`); `KING3_LIGHT_FROM_RAW=1` runs the mend again without a new bake.
- Faces made after a delete are named by themselves (`faces_now()`, `new_faces_since()` in `build_king3.py`), not by their place in bmesh's list: by place, one eye's ball was marked skin and 162 other faces were marked eye.
- The face against the sheet: `measure_face.py` reads the sheet's rows (and a clay still's, which is weak: grey on grey) -> `face_check.json`; `measure_face_mesh.py` reads the same rows on the mesh by rays from the front -> `face_mesh.json`. The MPFB targets' weights and the jaw line's lift are named constants in `build_king3.py`.
- The crown's rays against the sheet: `measure_rays.py` walks arcs round the fan's centre on the sheet and on a maps still -> `rays_check.json` (count, the radius from which the rays stand free, widths along the radius). On the maps still a ray's ridge splits it into a lit and a dark run, so the widths of the built rays are read on the clay still's outline (`measure_rays_clay.py` -> `rays_clay_check.json`). The plate's radius (`disc_R`, 0.080 H) and the rays' stations (`RAY_ROOT_SHARE`, `RAY_MID_*`, `RAY_FAR_*`) are named in `build_king3.py`.
- The spear's butt on the plane of both soles (the lead's mail of Dec 3, 2026, 11:03 MST): `build_king3.py` makes the shaft longer down its own line, the grip and the tip unchanged, until its end meets the least-squares plane of both soles (`SPEAR_BUTT_CLEAR`); `measure_footing.py` measures it again -> `footing.json` and `footing` in `manifest.json`.
- The eyes (same mail: they read as dark holes from the aisle): MPFB's eye balls lay 0.0056 H behind the lids' foremost edge; `build_king3.py` brings each forward until it lies `EYE_BEHIND_LIDS` (0.0034 H) behind it. `measure_eyes_seen.py` reads the balls' and their rims' luminance against the face's gold in a world close still -> `eyes_seen.json`.
- The ray tips: a station more near the tip (`RAY_NIB_*`), so each blade ends as a lancet as the sheet's do. `measure_rays_clay.py` walked round arcs until round 13 while `measure_rays.py` walks the sheet's narrowed arcs; it is mended, and clay numbers of earlier rounds at 0.95 R and beyond were read short by that.
- The fingers' closing: `FINGER_CURL` (degrees at the three joints), and the build prints each fingertip's distance from the shaft's line (`_fingers_closing` in `built_table.json`). A search that closed each finger by its own share knotted the ring and little fingers and is off (`KING3_FINGER_CLOSE`).

## Credits (row for `CREDITS.md`)

No new credit. King 3 stands on the MPFB row that `CREDITS.md` already has (MPFB v2.0.18, bundled base mesh, targets and rigs, CC0 1.0 Universal).

## The commands that make the figure again, from a clean clone

```
npm ci
bash pipeline/install_mpfb.sh                      # MPFB v2.0.18, pinned by sha256
BL=.tools/blender-4.5.17-linux-x64/blender         # Blender 4.5.17 LTS, with MPFB enabled as the install script leaves it
python3 pipeline/blender/gallery/kings/king3/measure_sheet.py          # the sheet's numbers -> sheet_table.json, SHEET_TABLE.md
$BL -b --python pipeline/blender/gallery/kings/king3/build_king3.py    # the form -> out/work/king3/king3_form.blend, built_table.json, BUILT_TABLE.md
$BL -b out/work/king3/king3_form.blend --python pipeline/blender/gallery/kings/king3/finish_king3.py   # UV sets, maps, king3.glb, manifest.json
$BL -b out/work/king3/king3_maps.blend --python pipeline/blender/gallery/kings/king3/solve_lean.py           # the lean as contact -> lean_contact.json; copy its numbers into KING3_LEAN_CONTACT (the test compares)
python3 pipeline/blender/gallery/kings/king3/measure_teal.py           # the stone's albedo against the sheet's teal -> teal_check.json
$BL -b out/work/king3/king3_maps.blend --python pipeline/blender/gallery/kings/king3/measure_contact.py      # soles and spear's butt against the plinth's top and the floor -> contact_check.json
$BL -b out/work/king3/king3_maps.blend --python pipeline/blender/gallery/kings/king3/bake_king3_light.py   # the four fire layers, the king placed by lean_contact.json
$BL -b out/work/king3/king3_form.blend --python pipeline/blender/gallery/kings/king3/render_king3.py -- clay out/work/king3/king3_clay_front.png 32
$BL -b out/work/king3/king3_maps.blend --python pipeline/blender/gallery/kings/king3/render_king3.py -- maps out/work/king3/king3_maps_front.png 48
node tools/build.mjs                               # the still tool rebuilds dist/ only when code changed: after new models or maps, build first
npm run still -- --view gallery.king3.close --tier film --size 2720x1530 --name king3_world_close
python3 pipeline/blender/gallery/kings/king3/measure_world_face.py out/work/stills/king3_world_close.png   # mean luminance of the face's gold pixels
$BL -b out/work/king3/king3_maps.blend --python pipeline/blender/gallery/kings/king3/measure_neck.py        # the fire layers, normals and rays on the neck -> neck_check.json
$BL -b out/work/king3/king3_maps.blend --python pipeline/blender/gallery/kings/king3/measure_neck_seen.py -- 1331,457 1402,432   # what lies under pixels of the close view -> neck_seen.json
python3 pipeline/blender/gallery/kings/king3/measure_face.py out/work/king3/king3_clay_front.png          # the face's rows on the sheet -> face_check.json
$BL -b out/work/king3/king3_form.blend --python pipeline/blender/gallery/kings/king3/measure_face_mesh.py  # the face's rows on the mesh -> face_mesh.json
python3 pipeline/blender/gallery/kings/king3/measure_rays.py out/work/king3/king3_maps_front.png          # the rays' count, free length and taper -> rays_check.json
python3 pipeline/blender/gallery/kings/king3/measure_rays_clay.py out/work/king3/king3_clay_front.png     # the rays' outline on the clay still (a ray's width from the clay's share of each arc) -> rays_clay_check.json (round 13: it walks the sheet's narrowed arcs as measure_rays.py does; before, it walked round arcs and read the low rays' tips short)
python3 pipeline/blender/gallery/kings/king3/measure_still_arm.py out/work/king3/king3_maps_front.png   # the upper arm's gold run on a maps still, taken as on the sheet
python3 pipeline/blender/gallery/kings/king3/measure_fingers.py out/work/king3/king3_clay_front.png       # the fingers' thickness (the creases' spacing in each fist) on the sheet and on the clay still -> fingers_check.json
python3 pipeline/blender/gallery/kings/king3/measure_eyes_seen.py after=out/work/stills/king3_world_close.png   # after the world close still: the eye balls' and their rims' luminance against the face's gold -> eyes_seen.json
python3 pipeline/blender/gallery/kings/king3/measure_robe_colours.py                                      # the robe's field, red and lines: median sRGB on the sheet and in the albedo (robe_albedo.json, written by finish_king3.py) -> robe_colours.json
$BL -b out/work/king3/king3_maps.blend --python pipeline/blender/gallery/kings/king3/measure_footing.py   # after the bake: the plane of both soles and the spear's butt, model and world -> footing.json and "footing" in manifest.json
npx vitest run src/world/gallery/kings/king3.test.ts
```

## Lines outside King 3's folders (each marked with a comment that names King 3)

- `src/world/gallery/index.ts`: none since the merge of `main` at `fa1d941`: the landing's shared `kings/loader.ts` loads and lights King 3 from his asset files; `king3.ts` is kept, with its test, and is not wired.
- `src/core/engine.ts`: the views `gallery.king3.close` and `gallery.king3.feet` (from the aisle at foot height: `npm run still -- --view gallery.king3.feet --tier film --size 2720x1530 --name king3_world_feet`).
