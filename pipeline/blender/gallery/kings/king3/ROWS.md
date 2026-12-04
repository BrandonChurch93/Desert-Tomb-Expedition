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

## Generated pictures (rows for `ASSETS.md`; round 14, the lead's mail of Dec 3, 2026, 11:39 MST, point 5)

Two surface sheets were generated with the workspace's own picture generator (`generate_image`, model `nano_banana_pro`, named), with `T-D` and
`LOOK` from `references/approved/` passed as references. Each is kept untouched; its recipe (model, prompt, inputs, takes) is
`pipeline/blender/gallery/kings/king3/generated/RECIPE.md`. Both were generated and are not made by hand.

| file | what | size | bytes | sha256 |
|---|---|---|---|---|
| `pipeline/blender/gallery/kings/king3/generated/king3_lattice_robe_gen.png` | generated picture: the lattice robe, its fields and bars; take 2 of 4 kept (take 1 returned no picture); part `gallery.gold-kings-eight-designs`, King 3 | 2048x2048 | 7727491 | `c2c742fa320e5eb26013a8dc5e212251ef5e32590f3e6ccba5d14ee126471328` |
| `pipeline/blender/gallery/kings/king3/generated/king3_gold_wear_gen.png` | generated picture: the gold's wear; take 1 of 4 kept; part `gallery.gold-kings-eight-designs`, King 3 | 2048x2048 | 7536433 | `4512e7cfe134c6ce41599e307028ba236ff4333636bb9423ee882ddb55529288` |
| `pipeline/blender/gallery/kings/king3/generated/king3_lattice_robe_field_512.png` | map made from the robe picture by `make_gen_maps.py`: the stone of the fields, sRGB | 512x512 | 516085 | `e8e598b1fb9573b95c615cc1df28f63e43dd681a29cdab46fab205b2534abbf3` |
| `pipeline/blender/gallery/kings/king3/generated/king3_lattice_robe_relief_512.png` | map made from the robe picture by `make_gen_maps.py`: the relief of the fields, grey | 512x512 | 178937 | `3ebd558b0420a6954d922551a094b0b9bb116284fabd03a22ae3301fd756485d` |
| `pipeline/blender/gallery/kings/king3/generated/king3_gold_wear_relief_512.png` | map made from the gold picture by `make_gen_maps.py`: facets (R) and scratches (G) | 512x512 | 359008 | `f06739ea639eb32be3e900942769f01bc36c147e177b732c6efd00bdc670820c` |
| `pipeline/blender/gallery/kings/king3/generated/king3_lattice_robe_gen_t3.png` | generated picture (round 15): the lattice robe's bands of three twisted cords; take 3 of 4 of the robe's sheet, used for the cords beside take 2 for the fields; part `gallery.gold-kings-eight-designs`, King 3 | 2048x2048 | 8597446 | `c7fa3e9215dd76e775c131bd4e4a908ef83ef37ca0807dfe7d8a29fc924a1bd7` |
| `pipeline/blender/gallery/kings/king3/generated/king3_lattice_robe_bands_1024.png` | map made from the picture of take 3 by `make_gen_maps.py`: the cords' shade (R) and relief (G) | 1024x1024 | 1674197 | `fa33681e335bc94d5ac4ba1879d1477660cf08f61735cf666e55e75fa8651899` |
| `pipeline/blender/gallery/kings/king3/generated/king3_gold_wear_gen_t2.png` | generated picture (round 16): the gold's broad beaten planes and rubbed patches; take 2 of 4 of the gold's sheet, used beside take 1; part `gallery.gold-kings-eight-designs`, King 3 | 2048x2048 | 8558228 | `1b3524272e1779daa719b4a1fb0b79d83dfd3f0e8e722617153bf51fdb688721` |
| `pipeline/blender/gallery/kings/king3/generated/king3_gold_wear2_512.png` | map made from the picture of the gold's take 2 by `make_gen_maps.py`: the planes' relief (R) and the rubbed patches (G) | 512x512 | 118605 | `e69878a5abba0d0ddd188ff59ffbb30958e62db1b9d1ff76773957a4b556c6d0` |
| `pipeline/blender/gallery/kings/king3/generated/king3_gold_wear_gen_t3.png` | generated picture (round 18): the gold's satin grain and its hollows; take 3 of 4 of the gold's sheet, used beside takes 1 and 2; part `gallery.gold-kings-eight-designs`, King 3 | 2048x2048 | 8204952 | `5d9d2c5bb52cf53492a93badad2ae47145668c363fda7708246489719c80310f` |
| `pipeline/blender/gallery/kings/king3/generated/king3_gold_wear3_512.png` | map made from the picture of the gold's take 3 by `make_gen_maps.py`: the satin grain (R) and the hollows (G), for roughness and occlusion | 512x512 | 436493 | `9a5becbafc3738e04033ad1008fc9750409a7c28ea37ef7871840cb74d78480c` |

The three final maps (`maps/king3_albedo.png`, `king3_normal.png`, `king3_orm.png`) are made by `finish_king3.py` from the mesh and from
the three maps above; their rows below hold their bytes and sha256 as `manifest.json` gives them. What of the surface is still by script
alone: the places and widths of the lattice's bands, its studs and settings (measured on `T-D`; since round 15 the cords' twist and
furrows are take 3's), the gold's
albedo, the mark on the cheek, the face's furrows, the eyes' rims and iris line, the dust in the roughness.

## Built assets (rows for `ASSETS.md`, "Built assets")

| File | What it is | Script or recipe |
| --- | --- | --- |
| `public/assets/gallery/kings/king3/king3.glb` | King 3 (left 3), in work: one mesh, 43,554 triangles, `UVMap` and `UVLightmap`, origin at the soles, 3.5 m to the crown's top, faces +Z (`gallery.gold-kings-eight-designs`) | `pipeline/blender/gallery/kings/king3/build_king3.py`, then `finish_king3.py` |
| `public/assets/gallery/kings/king3/maps/king3_albedo.png`, `king3_normal.png`, `king3_orm.png` | King 3's maps at 2048, computed on the figure's own mesh (albedo sRGB; normal and occlusion-roughness-metal linear) | `pipeline/blender/gallery/kings/king3/finish_king3.py` |
| `public/assets/gallery/kings/king3/fires_left_3.png`, `fires_left_4.png`, `fires_right_3.png`, `fires_right_4.png`, each with its `.json` | The fire light of King 3's place on his second UV set, one layer a torch, 1024, RGBM with the multiplier to the power 4 (`ramp.wall-torches-in-holders`, light group `fires`); bake with the hall's flame emitter (500 W, clamp 6.0), with the layout's solids as plain blockers | `pipeline/blender/gallery/kings/king3/bake_king3_light.py` |
| `public/assets/gallery/kings/king3/manifest.json` | Bytes and sha256 of every file above | written by `finish_king3.py` and `bake_king3_light.py` |

## What came from the first bay (copied, not edited there)

| In King 3's files | Taken from |
| --- | --- |
| `bake_king3_light.py`: `write_rgbm_pow4_png()`, the Cycles settings of the light bake, the fire as a point light (colour 1.0, 0.50, 0.15; 260 W; soft size 0.11; 0.08 m above the flame point) | `pipeline/blender/look/bake_bay1_lightmap.py` |
| `src/world/gallery/kings/king3.ts`: the decode of a fire layer on `TEXCOORD_1` into the irradiance and into the indirect specular term, with the bay's factors (`+ vec3(0.055, 0.030, 0.010)`; `radiance += lm * 0.62 + vec3(0.085, 0.048, 0.016)`); the texture settings; the material's settings | `src/world/gallery/bay1/rgbm.ts`, `src/world/gallery/bay1/loader.ts` |
| `src/world/gallery/kings/king3.ts`: the way the staging figure is hidden (fragments discarded inside a box, nothing deleted) | `src/world/gallery/bay1/hideStaging.ts` |
| `bake_king3_light.py`, round 14: the hall's flame emitter (lamp colour 1.0, 0.60, 0.27; 500 W shared over four spheres up the flame; three glow lights; the reach window of 10 m; clamp indirect 6.0), copied | `pipeline/blender/gallery/architecture/bake_lightmaps.py` on `origin/agent/gallery-architecture` at `613cd4d` |
| `measure_plinth_gaps.py`: the column of stone faces under a point and the rule for "inside", copied | `pipeline/blender/gallery/architecture/measure_king3_contact.py` on `origin/agent/gallery-architecture` at `613cd4d` |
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

## Round 14 (the lead's mail of Dec 3, 2026, 11:39 MST), in work

- Merged: `origin/main` at `76b7899` (the third landing) as `d76d751`; King 3's asset conflicts kept as this branch's.
- The fire layers (point 3): baked again with the hall's emitter, copied from `pipeline/blender/gallery/architecture/bake_lightmaps.py`
  at `613cd4d`: `emitter: "flame"`, 500 W over four spheres, colour 1.0 / 0.60 / 0.27, the three glow lights, indirect clamp 6.0
  (before: one point light of 260 W, colour 1.0 / 0.50 / 0.15, clamp 1.0; `KING3_EMITTER=point` bakes the old way). MEASURED on the
  layers: `left_3` peak 11.17 -> 37.97, mean 0.308 -> 0.948; `left_4` 3.12 -> 6.59, 0.132 -> 0.275; `right_3` 1.40 -> 11.99,
  0.031 -> 0.052; `right_4` 1.45 -> 11.56, 0.029 -> 0.047. Each layer's `.json` now names `emitter`, `lightWatts`, `lightColor`, `indirectClamp`.
- The eyes (point 4): the lids' openings are found by rays on the mesh (1.7 r broad, 0.875 r high); an upper roll of 0.12 r and a lower
  one of 0.08 r are raised along them (`build_king3.py`, `eye_lids.json`); `finish_king3.py` draws a narrow dark rim under the upper lid,
  a faint one over the lower and a thin ring for the iris in the albedo and the relief. Set by hand, not measured from the sheet: the
  rolls' heights, the lines' widths and strengths, and the floor of 0.80 under the occlusion on the balls' open front.
- The dark speck by the mouth (point 4). MEASURED on the take of round 13: its face, 22637 of the skin, lay in the sheet far from the
  face's island (uv 0.957, 0.986 against 0.497, 0.727 beside it); its occlusion stood at 0.0 and its fire layers at 0.22 to 0.59
  against 2.25 beside it. On this round's mesh (unwrapped anew after the lids) that face lies in a strip of 26 faces, 6 texels broad,
  and holds occlusion 0.75 against 0.92 beside it. The mend, three passes: lone faces only (722) missed the strip; every face of
  every island smaller than 400 texels squared (7,738 faces of 1,297 islands) laid flat patches on the forearm in the world close
  still; kept: of those faces only the dark ones (occlusion below 0.15, or below 0.6 of the face they would take from; 4,728 faces)
  take the occlusion and the fire light of the largest face beside them across the seam (`tiny_islands.json`).
- The generated sheets (point 5): see "Generated pictures" above. In use: the robe's field colour and relief, the gold's facets and
  scratches (relief and roughness only; depth 0.0012, after 0.0040 read as crumpled foil in the maps still).
- The footing on the hall's shaped plinth: `plinth_gaps.json` (`measure_plinth_gaps.py`).
- `finish_king3.py` needs 3.8 GB and is run alone.

## Round 15 (the lead's mail of Dec 3, 2026, 12:34 MST), in work

- Merged: `origin/main` at `91e2206` (the fourth landing, with the broken plinth of `9e88367`) as `166db70`; King 3's asset conflicts kept as this branch's; the stills of this round stand on it.
- The hands (point 2), `build_king3.py`, `grip()`: the shaft's line is laid in the hand first, where a first segment at 65 degrees
  meets it at 0.6 of its length; the middle finger is then closed joint by joint until each segment's bone lies R from the shaft's
  line (R: the shaft's radius and half of the finger's half thickness, a closed fist's pressed flesh), and the other three fingers
  take its angles, so the four lie one beside the other; the thumb steps back where it meets the shaft. MEASURED, model metres
  before the figure's scale: spear hand R 0.0341, joints 45.2 / 59.2 / 48.2 degrees, the middle finger's three segments 0.0342,
  0.0341, 0.0341 from the line (before: 0.0224, 0.0254, 0.0110, inside the shaft's flesh at the tip and open at the root); mace hand R
  0.0300, joints 43.8 / 69.8 / 43.0, segments 0.0301, 0.0301, 0.0300 (before 0.0235, 0.0243, 0.0038). `KING3_GRIP_WRAP=0` closes
  them the old way. Set by hand, not measured on the sheet: the 65 degrees, the 0.6, the pressed half (`KING3_GRIP_PRESS`).
- The lids (point 3): the upper lid is drawn down over the ball before the rolls are raised (`LID_CLOSE`); MEASURED on the mesh by
  rays: the opening 1.7 r broad and 0.875 r high before, 0.55 r high after (height over breadth 0.51 -> 0.32). The sheet's is not
  measured by code.
- The arms and shoulders (point 3): from the neck down the generated gold's facets stand 1.8 times as deep (0.0022 m to 1.0) and a
  coarser set of facets, 9 cm apart and 2 mm deep, breaks the round forms into beaten planes (`finish_king3.py`, `KING3_BODY_HAMMER`,
  `KING3_BODY_FACET`); normal and roughness only. The mesh's own form of the arms and shoulders is not changed.
- The cords (point 4): see "Generated pictures", sheet 3 (`generated/RECIPE.md`, 3). In use: the cords' twist and furrows from take 3 (albedo shade and height on the
  robe's bands only); the bands' place and width, the studs and the settings are by script still. Takes: robe 3 of 4, gold 1 of 4.
- The gold's albedo stays the script's: `kit/04-LOOK.md` keeps the gold's marks in the normal and the roughness only, and the kit
  holds over the mail. The brow's furrows and the cheek's mark are by script still.
- The hall's cobweb across his face (point 5): `cobweb_place.json` (`measure_cobweb.py`).
- The lean: `solve_lean.py` on this round's hands found the offset [0, 0.0821, -0.2680]; the ruled `KING3_LEAN_CONTACT`
  ([0, 0.0821, -0.2678]) is kept in `lean_contact.json`, in `king3.ts` and in the layout (0.2 mm apart).
- Still open by measure: the ring and little fingers' tips lie 0.043 to 0.064 model m from the shafts' lines (R 0.030 to 0.034),
  so they do not lie on the shafts yet; the sheet's lid opening is not measured by code.
- The footing (points 1 and 6): `footing.json` (the soles' plane and the butt's point, model and world), `plinth_gaps.json`.

## Round 16 (the lead's mail of Dec 3, 2026, 13:13 MST), in work

- Merged: `origin/main` at `2f4855e` (the fifth landing: the flame's blue 0.24 to 0.42 in `config/look.json`) as `fb113a4`, and
  once more before the world stills (`origin/main` at `b3e0326`, the sixth landing with the newer broken plinth, as `554d7ef`; the world stills stand on it); King 3's asset conflicts kept as this branch's.
- The arms and shoulders in the mesh (point 2), `build_king3.py`, `ARM_FORM` (`KING3_ARM_FORM=0` gives round 15's): MPFB's own
  targets (upper arm muscle 1.0 and fat 1.0 -> 0.45, forearm muscle 0.8 and fat 0.5 -> 0.15, deltoid 0.7); the forearm tapered
  about its bone toward the wrist (`ARM_TAPER` 0.16); the skin of collar bone, upper arm and forearm smoothed without shrinking
  (30 steps, 1044 vertices, moved 0.0058 m at the median, 0.025 m at most); the arm's outer edge brought row by row (0.48 to
  0.66 H) to the sheet's, read from `arm_outline.json` (`measure_arm_outline.py`, the sheet's outline against the clay still's).
  MEASURED, outer edge from the centre line in H at rows 0.62 / 0.60 / 0.58: sheet 0.1650 / 0.1684 / 0.1750, before 0.1758 /
  0.1822 / 0.1810, after 0.1622 / 0.1659 / 0.1724 (clay still); mean |difference| over ten rows 0.0056 -> 0.0037 H. Forearm's
  radius along its bone in fifths: 0.0477 / 0.0478 / 0.0396 / 0.0299 / 0.0248 -> 0.0492 / 0.0457 / 0.0363 / 0.0269 / 0.0214 H.
  Still open: the upper arm from its outer edge to the robe on the viewer's right is 0.0784 against the sheet's 0.0947 (the
  robe's armhole edge stands farther out than the sheet's there).
- The fingers (point 3), `grip()`, `GRIP_OWN` (`KING3_GRIP_OWN=0` gives round 15's): index, ring and little finger are each
  closed by their own joints, within 32 degrees of the middle finger's, and keep that only where the tip comes nearer to R.
  MEASURED, tips from the shafts' lines, model m (index, middle, ring, little): spear hand (R 0.034) 0.0245 / 0.0393 / 0.0443 /
  0.0434 -> 0.0399 / 0.0390 / 0.0384 / 0.0420; mace hand (R 0.030) 0.0108 / 0.0345 / 0.0529 / 0.0636 -> 0.0359 / 0.0343 /
  0.0341 / 0.0633. The mace hand's little finger is not mended: the shaft runs along that finger, so its joints cannot bring it
  round; the hand would have to turn about the forearm.
- The lids (point 4): `measure_sheet_lids.py` -> `sheet_lids.json`. MEASURED on `T-D`: the opening's height over breadth 0.197
  (his right) and 0.251 (his left), mean 0.224, good to about 0.05 (the eye is 33 to 40 px broad). The mesh's is 0.32 (0.51
  before round 15); not changed this round.
- The right sole's edge (point 5): the one vertex of the foot's outer edge is raised 0.003 m (`SOLE_EDGE_LIFT`). MEASURED (`measure_plinth_gaps.py`, m, min / median / max): on the fourth landing's plinth the right sole 0.0007 / 0.0094 / 0.0153 (before -0.0010 / 0.0097 / 0.0153), none inside; on the plinth of `b3e0326` the right sole 0.0008 / 0.0030 / 0.0068, the left 0.0008 / 0.0030 / 0.0030, the butt 0.0030, none inside (`plinth_gaps.json`).
- The gold's wear (point 6): see "Generated pictures" and `generated/RECIPE.md`, 4. Take 2's broad planes replace the script's
  coarse cells from the neck down (0.012 m to 1.0, 0.60 m a tile) and its rubbed patches raise the roughness by 0.22
  (`finish_king3.py`, `KING3_GEN_GOLD2=0` gives round 15's); height, normal and roughness only. Takes: robe 3 of 4, gold 2 of 4.
- The gold's albedo is by script, as the lead's mails of 07:19 and 08:24 rule. The kit's own line on gold is `kit/04-LOOK.md`,
  line 29 ("Gold that pops. Hammered and polished ... with dust in the creases and on the upward faces only."); it names no map
  and does not speak of the albedo, so round 15's "the kit holds over the mail" said more than the kit does.
- The robe in the hall (point 1): `measure_world_robe.py` -> `world_robe.json`. MEASURED in the close still, median sRGB of the robe's field: (79, 90, 38), hue 72 degrees, blue over green 0.42 under the old light (`91e2206`); (82, 94, 58), hue 81 degrees, blue over green 0.62 on `b3e0326`; the sheet's and the albedo's (55, 110, 110), hue 180 degrees. No colour is changed for the hall.
- Not begun, as ruled (point 7): the second state, a lighter copy for the levels of detail.

## Round 17 (the lead's mail of Dec 3, 2026, 13:56 MST), in work

- Merged: `origin/main` at `d8def62` as `3dfb6e9`, and once more before the world stills (`75db655`, merge `89aaab6`); the world stills stand on it.
- The upper arms and shoulders (point 2). `measure_arm_inner.py` -> `arm_inner.json` reads the robe's outermost turquoise and the
  gold between it and the outer edge on the sheet and on stills with maps, the same way on both. The table's 0.0947 (viewer's
  right) holds the spear's shaft, which lies against the robe's edge there; read from pictures, rows 0.64 / 0.60, the gold
  between is 0.0741 / 0.0710 on the sheet's viewer's right and 0.0787 / 0.0810 on its left; round 16 stood at 0.0786 / 0.0831
  and 0.0794 / 0.0831, so both arms showed too broad, the right most, because the robe's edge lay too far in (0.078 to 0.084
  against the sheet's 0.082 to 0.098). `build_king3.py`: the robe's edge at each armhole (`ARMHOLE_L` 0.0967, `ARMHOLE_R`
  0.1047 H; 0.0917 on both before); each arm's outer edge fitted to its own side of the sheet; the upper arm's and the
  shoulder's depth, front to back about the arm's bone, to `ARM_DEPTH` 0.72 of what it was (rows 0.64 to 0.56, outside 0.11 H:
  0.132 / 0.151 / 0.155 / 0.141 / 0.134 H -> 0.096 / 0.127 / 0.131 / 0.115 / 0.105 H; the sheet gives no depth, the gold
  between is 0.07 to 0.08 H broad). After: gold between, rows 0.64 / 0.62 / 0.60, from the still with maps:
  viewer's right 0.0703 / 0.0771 / 0.0839 (sheet 0.0741 / 0.0817 / 0.0710), viewer's left 0.0733 / 0.0748 / 0.0801 (sheet
  0.0787 / misread / 0.0810); the robe's edge at row 0.64: 0.0823 left (sheet 0.0821), 0.0930 right (sheet 0.0890); at row
  0.60 on the viewer's right it reads 0.0847 against the sheet's 0.0982, where the spear's shaft lies on it in both pictures.
  The outer edge at row 0.64: left 0.1556 (sheet 0.1608), right 0.1633 (sheet 0.1631). The clay's outline, mean difference
  from the sheet (`measure_arm_outline.py`): 0.0037 -> 0.0035 H. The shoulders' tops still slope where the sheet's are round
  (STATED, by eye beside the sheet).
- The lids (point 3): `LID_CLOSE` 0.62 -> 0.43. MEASURED on the mesh by rays: the opening 1.7 r broad, 0.55 r -> 0.375 r high,
  height over breadth 0.32 -> 0.221; the sheet's 0.224 (`sheet_lids.json`).
- The fingers (point 4): the spear hand's fingers are thinner across (`KING3_FINGER_THICK_SPEAR` 1.30, the mace hand's stay at
  1.45): the creases between them stood 0.0189 H apart on the clay against the sheet's 0.0169, the mace hand's 0.0158 against
  0.0161 (`fingers_check.json`); the middle finger's second segment 0.0304 -> 0.0272 H. After, the creases' spacing: spear hand 0.0169 (sheet 0.0164 at this
  round's columns), mace hand 0.0166 (sheet 0.0160); fist heights 0.0872 and 0.0879 against the sheet's 0.0867 and 0.0890. The mace hand's little finger
  closes as the ring finger does (`GRIP_PINKY_FIST`), into the fist: its tip 0.0633 -> 0.0586 m from the shaft's line (R 0.030);
  it lies beside the shaft still, not round it.
- The gold's beaten planes (point 5): `measure_gold_relief.py` -> `gold_relief.json`: on both upper arms the luminance's band
  at the planes' scale (2 to 8 cm) and at the fine scale (0.5 to 2 cm), standard deviation over the mean. Sheet 0.519 / 0.277;
  round 15 0.435 / 0.268; round 16 0.544 / 0.346: the planes stood 1.05 of the sheet's and their sharp creases 1.25 of it.
  `finish_king3.py`: the planes' relief softened (`KING3_GEN_GOLD2_SOFT` 4: a box of 9 texels of the tile, three times) and
  0.0095 m to 1.0 (0.012 before). After: planes 0.548 (viewer's left 0.656 against the sheet's 0.568, right 0.441 against 0.471), fine 0.278: the
  creases stand at the sheet's, the planes' band did not come down on the viewer's left, where it reads the arm's own
  light and shade as well. A reading of pictures under their own lights, not a depth in metres.
- The face's still (point 6): `find_face_view.py` -> `face_view.json`; the view `gallery.king3.face` in `src/core/engine.ts`
  (lines marked King 3). The cobweb at pillar left 3 hangs as a sheet 0.24 m before his face. Three places were tried, each
  with a still: (a) 1.8 m, 65 degrees round toward -z, 5 degrees from below: clear of cobwebs, but his own spear's blade and
  the helmet's cheek piece hide the face; (b) 1.0 m, 60 degrees round toward +z, 30 degrees from below: clear of cobwebs,
  but the mace's head hides the face; (c), the one kept: camera [-3.231, -0.633, -81.796], aim [-3.53, -0.114, -81.822] (the
  face's middle), 50 degrees high, 0.6 m from the face, 5 degrees round toward +z, 60 degrees from below: none of the 416
  points of the face lies behind a cobweb, the nearest cobweb's vertex is 0.132 m from the camera, and nothing of his own
  stands between. By the search (0.5 to 2.4 m, within 40 degrees of straight before him, 60 below to 30 above) no place
  nearer to level than 55 degrees from below is clear. The face is seen from under the chin there: it is no view to judge
  the brow and the lids by; the still with maps from Blender shows the face from the front.
- The generator (point 7): no new take this round; the gold stands at 2 of 4, the robe at 3 of 4.
- Not begun, as ruled (point 8): the second state, a lighter copy for the levels of detail.

## Round 18 (the lead's mail of Dec 3, 2026, 14:43 MST), in work

- Merged: `origin/main` at `a9f5c5d` as `787d387`, and once more before the world still (`7c371d4`, merge `f1b4e47`); the
  world still stands on it. No colour was changed for the hall.
- The shoulders' tops (point 2). `measure_shoulder_top.py` -> `shoulder_top.json` reads the outline's height above the soles
  across each shoulder (columns 0.12 to 0.16 H from the middle line), the same way on the sheet and on clay stills.
  `build_king3.py`, `SHOULDER_TOP`: the outline's height in each column is fitted to the sheet's, measured on the mesh by
  the edges that cross the column (four passes; nothing within 0.105 H of the middle line is moved). From the clay stills:
  viewer's left, sheet 0.6891 / 0.6845 / 0.6769 / 0.6654 / 0.6432, round 17 0.6795 / 0.6750 / 0.6689 / 0.6538 / 0.6122,
  after 0.6909 / 0.6833 / 0.6742 / 0.6591 / 0.6153 (mean difference 0.0139 -> 0.0080 H; the outermost column is still
  0.028 H low); viewer's right, columns 0.14 to 0.16 (the spear hides the inner ones on the stills), sheet 0.6799 / 0.6692 /
  0.6501, round 17 0.6735 / 0.6659 / 0.6500, after 0.6818 / 0.6720 / 0.6538 (mean difference 0.0033 -> 0.0028 H).
- The right arm at row 0.60 (point 3). `ARM_INNER`: the upper arm's inner side is moved outward (rows 0.565 to 0.60; at most
  0.011 H on the viewer's left and 0.0184 H on the viewer's right), because the sheet's arm stands off the robe there
  (a dark line at 0.0985 H) and its inner edge runs outward going down, where ours ran inward. The reading did not move:
  gold between the robe's edge and the outer edge, viewer's right, rows 0.64 / 0.62 / 0.60: sheet 0.0741 / 0.0817 / 0.0710,
  round 17 0.0703 / 0.0771 / 0.0839, after 0.0711 / 0.0779 / 0.0839. What shows there beside the robe is the body's own
  side, not the arm: the robe's edge at row 0.60 reads 0.0847 before and after against the sheet's 0.0982. The mend is the
  robe's edge at that row, not the arm; it is not made yet.
- The mace (point 4). `measure_mace_shaft.py` -> `mace_shaft.json`: the shaft's lean from upright (the body's axis on a
  standing figure) in the picture's plane: sheet 15.8 degrees, round 17 16.78, after 16.87 (nothing was changed; the
  reading holds to about 1 degree). In depth the ball's centre is set 0.05 H behind the grip, so the shaft also leans back
  by about 12 degrees, which a camera below him reads as more slant; the sheet gives no depth. The little finger: a turn at
  its root (`GRIP_PINKY_YAW`, up to 32 degrees either way) and a closing about the shaft's line were tried and scored; the
  tip came to 0.043 to 0.046 m from the shaft's line, but the finger then lay along the shaft, pointing down out of the
  fist. None was kept: 0.0586 m before and after (the shaft's radius with the finger's half is 0.030).
- The gold (point 5): take 3 of 4 of the gold's sheet (`generated/RECIPE.md`, 5): its satin grain goes into the roughness,
  its hollows into the roughness and the occlusion (`finish_king3.py`, `USE_GEN_GOLD3`); take 2's broad dull patches stand
  back (0.22 -> 0.08), the form's own hollows are darker in the occlusion (0.22 + 0.78 AO in place of 0.35 + 0.65 AO).
  Nothing of it goes into the albedo or the height. The maps' gold: luminance 0.811, metalness 0.88, roughness 0.34.
  `measure_gold_relief.py`, on both upper arms in the still with maps under white light: planes, sheet 0.519, round 17
  0.548, after 0.605; fine, sheet 0.277, round 17 0.278, after 0.380. Both bands stand further from the sheet's than
  before: the grain adds to the fine band, and the fine creases were not kept at 0.278. In the hall's still the hollows at
  the armpits and beside the robe read darker than in round 17's, and the face's gold median is 0.610 -> 0.595. On the
  spear's blade the grain shows as bands across its narrow faces in the still with maps.
- The face from the front (point 6): `render_king3.py -- face` (his own scene, white light, camera level at 0.795 H, the
  frame 0.21 H high); `measure_face_front.py` -> `face_front.json`. Sheet / this still: the brow's shadow over the eyes'
  row 0.0109 / 0.0217 H high, its luminance over the cheeks' 0.615 / 0.332; the mouth's row under the eyes' row 0.0403 /
  0.0417; the eyes apart 0.0468 / 0.0465; the mouth's breadth 0.0474 on the sheet (0.037 to 0.041 by eye), 0.0325 on the
  mesh (its crease; the still's reading, 0.0183, breaks at the highlights and does not hold); the lids, height over
  breadth, 0.224 / 0.221 (mesh). The face's breadth at the nose's lower edge 0.1314 / 0.0985, at the mouth 0.1047 / 0.0995
  (`measure_face_mesh.py`). By eye beside the sheet: the brow's shadow is twice as high and darker, the face is furrowed
  where the sheet's is smooth and calm, the nose shorter, the mouth turned down.
- Footing, unchanged: right sole 0.0008 / 0.0030 / 0.0068 m, left 0.0008 / 0.0030 / 0.0030, butt 0.0030; none inside the
  stone. The lean stands as ruled; one vertex 0.002 m inside pillar left 3 (0.005 allowed), as before.
- Takes: the gold 3 of 4, the robe 3 of 4.
- Not begun, as ruled (point 7): the second state, a lighter copy.

## Round 19 (the lead's mail of Dec 3, 2026, 15:31 MST), in work

- Merged: `origin/main` at `57c9359` as `45db25e` (the eighth landing, addendum 008), and once more before the world
  still at `42ad271` (addendum 009); the world still stands on that. No
  colour was changed for the hall, no call was made to the sound service.
- The cobweb: `measure_cobweb.py` after the merge, from the camera of `gallery.king3.close` ([1.9, -1.85, -81.9]): no
  cobweb sheet lies before any of the 416 points of his face or before the crown's top; the web at pillar left 3 now hangs
  from y 0.6365 to 1.1, above the crown's top (0.632). The webs come from
  `public/assets/gallery/architecture/cobweb.glb`, placed by `public/assets/gallery/architecture/placement.json`.
- The face (point 1). The sheet's "breadth at the nose 0.131" is a reading that runs on over the cheek pieces (the sheet's
  face meets them with no dark slot, and `measure_face.py` walks outward to the first dark gap); between the cheek pieces
  the sheet's face is 0.0947 under the eyes, 0.1047 at the mouth, 0.0978 at the jowls (`face_check.json`).
  `build_king3.py`: the lower face broader (`JAW_WIDEN` 0.10 -> 0.14), the face's sides farther out from the mouth up
  (`FACE_WIDEN_EYES` 0.0045 -> 0.0060 H), the gap kept to the cheek pieces smaller (`FACE_GAP_LOW` 0.0085 -> 0.0040,
  `FACE_GAP_EYES` 0.0035 -> 0.0020 H); the brow lighter (`BROW_FROWN` 0.65 -> 0.40, `BROW_DOWN` 0.5 -> 0.3, forward 0.6 ->
  0.35); the mouth set by its own slot (`mouth-scale-horiz-incr`, `KING3_MOUTH_WIDE` 0.55 -> 0.25 with the jaw's widening; 1.0 and 0.70
  were built and seen on the clay first; 0.70 read 0.0555 along the lips' slot, over the sheet's 0.0474) and its corners less drawn down (`MOUTH_DOWN` 0.30 -> 0.15). `finish_king3.py`: the face's furrows stand at
  0.45 of their depth in the normal map (`FACE_FURROW`). Sheet / round 18 / after (`measure_face_mesh.py`,
  `measure_face_front.py`): breadth under the eyes 0.0947 / 0.0915 / 0.0925; at the mouth 0.1047 / 0.0995 / 0.1025; at the jowls 0.0978 /
  0.1005 / 0.1005; the mouth along the lips' slot (a new reading on the mesh) 0.0474 / unknown (round 18's blend is gone;
  its 0.0325 was a level row's reading that ends early at the corners and is not sound) / 0.0495; the brow's shadow over
  the eyes' row 0.0109 / 0.0217 / 0.0217, its luminance over the cheeks' 0.615 / 0.332 / 0.230 (`face_r19.png`): not
  mended. By the face still the dark band is the slot under the helmet's level rim, over the brow, not the brow itself.
  The picture's reading of the mouth on the face still (0.0183, 0.012 H off the middle line) is not sound.
  Still apart, by the clay beside the sheet: the helmet's opening reads as a box with a level upper edge where the sheet's
  cheek pieces are round and close on the face; the collar's top at the middle is 0.012 H low (0.6763 against 0.6883), so
  that a neck 0.047 H high shows under the chin where the sheet's heavy jaw sits on the collar.
- The mace's head (point 2). Measured before the build: the head's breadth, sheet 0.0657, round 18 0.0656; the mace
  fist's height, sheet 0.0890, round 18 0.0879: head over fist 0.74 against 0.75. The size held; what read as a plain ball
  was the ribs: broad and low (`rib_half` 0.17, `rib_h` 0.075), lost under the gold. Now narrow raised seams
  (`rib_half` 0.08, `rib_h` 0.06), as the sheet's. After: breadth 0.0647, top with knob 0.7624 (sheet 0.0657, 0.7639), fist 0.0879 (0.0890): head over fist 0.74. By the
  still with maps beside the sheet the seams read faintly; the sheet's are darker lines with red in them. The shaft from
  upright: sheet 15.8, round 18 16.87, now 17.02 degrees (`measure_mace_shaft.py`).
- The right arm (point 3). `measure_arm_rows.py` -> `arm_rows.json` (rays from the front on the mesh, each naming the
  part it meets) and `measure_arm_profile.py` -> `arm_profile.json` (the same rows on the sheet and on the still with
  maps, each pixel named turquoise, gold, dark or outside). At row 0.60 the sheet has: the spear's shaft's outer side at
  0.094, a dark slot with a sliver of turquoise to about 0.100, the arm (its inner side in shadow to 0.115) to the outer
  edge at 0.169: the arm itself 0.069 to 0.071. Ours, on the mesh: the shaft 0.082 to 0.099, the arm 0.099 to 0.169:
  0.070. The 0.0839 of the earlier reading is the arm with the shaft, which lies against it and closes the slot. At row
  0.65: the sheet's shaft's outer side at 0.104, its arm to 0.161 (about 0.056); ours the shaft to 0.113, the arm to
  0.1605 (0.0475, the shaft before it). At row 0.55 the outer edge: sheet 0.184, ours 0.1835. So the arm itself is not
  broader than the sheet's at these rows and was not slimmed. The spear's shaft stands 0.005 H (row 0.60) and 0.009 H
  (row 0.65) farther out than the sheet's; its lean from upright is 11.43 degrees against the sheet's 9.18
  (`BUILT_TABLE.md`). To set it by the sheet moves its butt 0.08 m (turned about the grip) to 0.12 m (turned about the
  tip) along the stone, away from the point the architecture's builder laid the stone to: not done; it waits for the
  lead's word.
- The gold (point 4). Take 3 is laid off (`KING3_GEN_GOLD3` 0 by default; its roughness and occlusion changes go with
  it); take 2's planes and dull patches stand as in round 17 (`KING3_GEN_GOLD2_DEPTH` 0.0095, `KING3_GEN_GOLD2_ROUGH`
  0.22). The fourth take was not made. On the spear's blade, above its socket, the generated sheets are not laid at all
  (`blade_m`, 21423 texels): the blade keeps the script's dents, scratches and fine grain. `measure_gold_relief.py`:
  planes, sheet 0.519, round 17 0.548, round 18 0.605, after 0.581 (left 0.673, right 0.488); fine, sheet 0.277, round 17 0.278, round 18
  0.380, after 0.339. It did not come back to round 17's numbers, though the gold's code and
  values are round 17's (compared by `git diff 3c90bb8`); the patches lie on the upper arms, whose inner sides round 18
  moved out (`ARM_INNER`): the likely cause, not proven.
- The crown's rays (point 5). A ray's breadth at mid-length (0.75 to 0.80 R): sheet 0.0128 / 0.0126; round 18, clay
  0.0136 / 0.0137, still with maps 0.0051 / 0.0057. The breadth held on the mesh; each ray was a rhombus in section,
  0.0045 H thick, and under the gold only its ridge's light read, as a spike. Now 0.0020 H thick (`KING3_RAY_THICK`): a
  flat blade with a low ridge. After: clay 0.0136 / 0.0137, still with maps 0.0057 / 0.0057 (by share 0.0108 / 0.0102): the rays' light still breaks into a narrow run under the
  gold; not mended in the still with maps.
- The left shoulder's outermost column (point 6). Two raises of the aim there were built and seen on the clay: +0.022 H
  read 0.6251 (0.018 low) with a square corner on the shoulder; +0.034 H read 0.6296 (0.014 low) with a spike. Neither
  is kept: the column lies on the outline's steep fall, where the clay's outer edge stands 0.005 H inside the sheet's
  (0.1556 against 0.1608 at row 0.64). After: 0.6153 against 0.6432, as in round 18 (0.028 low). The mend is the shoulder's breadth at that row; it is not made.
- Footing: `measure_plinth_gaps.py` on `main` `42ad271`: his right sole 0.0008 / 0.0030 / 0.0068 m over the stone (least, median,
  most), his left 0.0008 / 0.0030 / 0.0030, the butt 0.0030; none inside. The lean is `KING3_LEAN_CONTACT`, unchanged
  (`lean_contact.json` untouched; pillar left 3: one vertex 0.002 m inside, allowed 0.005; the plinth's top: none).
- Checks: `npx vitest run src/world/gallery` 41 of 41 (6 files); `npx tsc --noEmit` clean; `npm run build` fresh before the
  world still (`gallery.king3.close`, film tier, 2720x1530, on `main` `42ad271`). In it no web lies before his head, by
  eye as by code. The face's gold there (`measure_world_face.py`): median 0.496 (round 17 0.610, round 18 0.595), under the
  hall's light as merged; no colour and no light was changed by this branch. The fire layers were baked again on this
  take (`bake_king3_light.py`).
- Not begun: the second state, the lighter copy. Generator: gold 3 takes of 4 (take 2 in use, take 3 kept untouched and
  logged, the fourth not made), robe 3 of 4.

## Round 20 (the lead's mail of Dec 3, 2026, 20:53 MST), in work

- Merged: `origin/main` at `a3ca19a` as `994f3df`, and once more before the world still (`909beef` as `535d303`); the world still
  stands on that. No colour was changed for the hall, no paid call, no call to the sound service. The spear's shaft
  stays where it was (the lead's ruling); the lean is `KING3_LEAN_CONTACT`, unchanged.
- The face and the helmet's rim (point 2). `build_king3.py`: the helmet's front rim lifted by 0.004 H
  (`HELMET_RIM_LIFT`, `KING3_RIM_LIFT`) and the forehead's step back under the rim halved (`HELMET_RIM_STEP` 0.014 ->
  0.007 H), so that the dark slot under the rim is shallower and the light reaches the brow. `finish_king3.py`: the
  face's furrows at 0.20 of their depth in the normal map (`FACE_FURROW`, 0.45 before). Sheet / before (`be9a936`) /
  after (`measure_face_front.py` on the face still): the brow's shadow over the eyes' row 0.0109 / 0.0217 / 0.0110 H;
  its luminance over the cheeks' 0.615 / 0.230 / 0.494. The price: the helmet's brow edge stands at 0.8253 against
  the sheet's 0.822 (0.8214 before): 0.0033 H high. Not touched: the brow, the lids, the mouth (the mesh's readings in
  `face_check.json` stand as in round 19).
- The crown's rays (point 3). The cause of the thin reading was found on the mesh's shading, not in its breadth: the
  blades were shaded smooth across their sharp outline, so each blade's normals turned from the front to the sides and
  only a narrow run down the middle caught the light: a rod. Now the crown's faces that lie wholly beyond the plate are
  shaded flat (`RAYS_FLAT`, `KING3_RAYS_FLAT`; 272 faces); the breadth and the thickness of the mesh are round
  19's (`RAY_MID_HW` 0.0072 H, 0.0020 H thick). A ray's breadth at 0.75 / 0.80 R, sheet 0.0128 / 0.0126; still with
  maps, median of the gold runs: before 0.0057 / 0.0057, after 0.0094 / 0.0083; by the gold's share of the arc: sheet
  0.0136 / 0.0135, before 0.0108 / 0.0102, after 0.0126 / 0.0125 (`measure_rays.py`, 20 runs against the sheet's
  17: a few blades still break in two under the gold). On the clay (`measure_rays_clay.py`) 0.0152 / 0.0152 (0.0136 /
  0.0137 before): over the sheet's by 0.0024 H there. By the eye beside the sheet the rays now read as flat blades;
  their generated marks are coarser than the sheet's smooth blades.
- The collar (point 3). Five rings of the collar raised and leaned in (`COLLAR_RISE`, `KING3_COLLAR_RISE`, 0.014 H; a
  first take at 0.012 gave 0.6866). The collar's top at the middle: sheet 0.6883 / before 0.6763 / after 0.688
  (`BUILT_TABLE.md`). By the clay beside the sheet the collar reads as a round ring; the sheet's is a flat band.
- The left shoulder's outermost column (point 3). The earlier raises of the top's aim spiked because the outline at
  column 0.16 is the arm's outer side, not the shoulder's top. Now the outer side itself is moved out by row
  (`SHOULDER_OUT_ROWS` 0.595 to 0.685 H, at most 0.0055 H x `KING3_SHOULDER_OUT` 1.35, in full from 0.150 H from the
  centre line, none nearer than 0.120 H), before the top's fit. `measure_shoulder_top.py`, the outline's height at
  columns 0.12 to 0.16: sheet 0.6891 / 0.6845 / 0.6769 / 0.6654 / 0.6432; before 0.6909 / 0.6833 / 0.6742 / 0.6591 /
  0.6153; after 0.6909 / 0.6833 / 0.6735 / 0.6591 / 0.6379: 0.0053 H short still at 0.16 (a first take at 1.0 gave 0.6357 at 0.16). No spike by the clay beside the sheet; a soft corner shows where the shoulder's top meets the arm's outer side.
  The lean, checked again with the broader shoulder (`solve_lean.py`, the ruled placing kept): the figure still touches pillar left 3 at the crown, 3.17 m up; the solver's contact placing is [0, 0.0804, -0.2690] m against the ruled [0, 0.0821, -0.2678], so at the ruled placing the deepest vertex lies 0.002 m inside the pillar (0.005 allowed), as before, and none inside the plinth's top; `lean_contact.json` untouched.
- The gold (point 4). The blade's bands stay out (21267 texels). The fourth take was not made. Three trials from
  take 2, each a finish and a part render of the two upper arms' patches under the maps still's light
  (`measure_gold_relief.py`; sheet planes 0.519, fine 0.277): as it stood 0.5705 / 0.3382; the planes' depth 0.0095 ->
  0.0080 m with the hammer marks x1.8 -> x1.3: 0.5739 / 0.3397; take 2's dull patches 0.22 -> 0.08: 0.5794 / 0.3473. A
  fourth (depth 0.0045, hammer x0.8, fine marks halved) was killed for want of memory and not run again. The readings
  did not follow the maps' relief or roughness, so nothing was changed: the defaults are round 19's. By arm: sheet left
  0.568, right 0.471; ours left 0.654, right 0.487: the gap is on the viewer's left arm. The likely cause is the light
  on the arm's round form at the planes' scale, not the maps: not proven. After, on the round's still with maps: planes
  0.565 (left 0.643, right 0.487), fine 0.339 (before 0.581 / 0.339). Not mended.
- Working switches added this round, for trials only: `KING3_MAPS_BLEND` (`finish_king3.py`: the working blend's name)
  and `KING3_BORDER` (`render_king3.py`: a part of the frame). The stills sent are made without them.
- Checks: `npx vitest run src/world/gallery` 41 of 41 (6 files); `npx tsc --noEmit -p .` clean; a fresh `npm run build` before the world still.
- Footing after: `measure_plinth_gaps.py` on `909beef`, m, min / median / max: his right sole 0.0008 / 0.0030 / 0.0068, his left 0.0008 / 0.0030 / 0.0030, the spear's butt 0.0030; none inside the stone.
- In the hall (`gallery.king3.close`, film tier, after a fresh `npm run build`): the face's gold, median luminance 0.590 (0.496 before), mean 0.558 (`measure_world_face.py`); no cobweb sheet before his face or the crown's top (`measure_cobweb.py`).
- Missing: the gold's planes and fine marks by the sheet; the rays' marks finer; the collar flat as the sheet's; the
  helmet's brow edge 0.0033 H high; the second state and the lighter copy, not begun (the lead's word).
- Takes of the generator: the gold 3 of 4 (take 2 in use), the robe 3 of 4: none made this round.

## Round 21 (the lead's mail of Dec 3, 2026, 21:36 MST), in work

- Merged: `origin/main` at `ebfb516` (newer than the `20c155d` the mail names) as `79f62ab`, and once more before the
  world still (`acbb34e` as `909feb4`); the world still stands on that. No colour was changed for the hall, no paid call. The lean is
  `KING3_LEAN_CONTACT`, unchanged; the spear's shaft stays where it was.
- The collar. `build_king3.py`, `COLLAR_FLAT` (`KING3_COLLAR_FLAT`, on): the five rings of round 20 (a round roll standing
  0.003 H proud of the robe) are now one straight face from the robe's neck edge up and in to the neck (`COLLAR_LEAN`
  0.016 H in, 0.018 H up), with a bevel of 0.0015 H at each edge and a lip into the skin, and it lies at the robe's own
  offset from the skin (plus 0.0008 H): flush with the tunic's top. The collar's top at the middle: sheet 0.6883 / before
  0.688 / after 0.6943 (`BUILT_TABLE.md`): 0.006 H high now. By the clay beside the sheet: a flat band; narrower at the
  sides than the sheet's, which lies broad over the shoulders, and a small notch at its upper edge on the viewer's left.
- The gold: the diagnosis. The wiring of the exported material is sound (`finish_king3.py`: albedo sRGB to Base Color;
  the ORM, Non-Color, G to Roughness and B to Metallic; the normal map, Non-Color, through a Normal Map node on `UVMap`
  at strength 1; the same files the model carries). The normal map does change the still (hammer marks against smooth;
  mean absolute difference 5.4 of 255 on the arms' patches), but `measure_gold_relief.py` does not follow it. Part
  renders of the round-20 maps on the two arms' patches, planes (left, right) / fine; sheet 0.519 (0.568, 0.471) / 0.277:
  as it stood 0.565 (0.643, 0.487) / 0.340; normal map off 0.570 (0.640, 0.499) / 0.336; roughness one flat 0.34: 0.475
  (0.542, 0.408) / 0.237; roughness plus 0.12: 0.457 (0.517, 0.398) / 0.223; roughness times 0.78 plus 0.11: 0.516 (0.584,
  0.447) / 0.279. So the measure reads the key light's highlight on the round arms, and that follows the roughness: round
  20's trials changed the relief and one roughness term by a little, which is why they did not move it. The left arm reads
  high because the still's key light stands on the viewer's upper left (`render_king3.py`, the area light at (-5.5, -7.5,
  6.0)): its highlight lies on that arm.
- The gold: the mend. `finish_king3.py`: the gold's roughness laid to satin after the maps' means are set: contrast 0.78
  about a mean of 0.375 (`KING3_GOLD_ROUGH`, `KING3_GOLD_ROUGH_CONTRAST`), and the creases kept dull (+0.045 by the crease
  term, `KING3_GOLD_CREASE_DULL`): the mean over the gold's texels is 0.395. This leaves the 0.34 of the mail of 06:08 MST,
  by this round's order. The albedo is untouched (by script, luminance 0.80, the creases toward the deep gold as before);
  nothing of dust in it. Sheet / before (`e523cc5`) / after on the still with maps: planes 0.519 (left 0.568, right 0.471) / 0.565 (0.643, 0.487) / 0.516 (0.584, 0.448); fine 0.277 / 0.339 / 0.280.
- The spear blade's bands. On the sheet three thin rings lie round the shaft just under the blade. `build_king3.py`,
  `SPEAR_BANDS` (`KING3_SPEAR_BANDS`, on): three rings in the mesh in place of the one socket ring (radius 1.34 of the
  shaft's, each 0.004 H high, 0.003 H apart). The generated marks stay off the blade (20703 texels).
- The rays. The generated marks are laid at 0.35 on the crown (`KING3_CROWN_HAMMER`), so that each blade reads whole
  under the gold, and the blades' thickness is 0.0014 H (0.0020). With that the still reads the mesh's own breadth, so
  the half width at mid-length is set by the sheet: `RAY_MID_HW` 0.0072 -> 0.0063 H. A first take of this round at
  0.0080 overshot (0.0158 / 0.0162 with maps) and was made again. A ray's breadth at 0.75 / 0.80 R, sheet 0.0128 / 0.0126; still with maps: before 0.0094 /
  0.0083, after 0.0127 / 0.0125; by the gold's share: sheet 0.0136 / 0.0135, before 0.0126 / 0.0125, after 0.0130 / 0.0126. The taper from 0.55 to 0.95 R: sheet 0.0141 / 0.0139 / 0.0134 / 0.0132 / 0.0128 / 0.0126 / 0.0118 / 0.0111 / 0.0094; after
  0.0144 / 0.0140 / 0.0134 / 0.0132 / 0.0127 / 0.0125 / 0.0117 / 0.0111 / 0.0100 (`measure_rays.py`; 18 and 19 runs against
  the sheet's 17 at 0.75 and 0.80 R). On the clay 0.0137 / 0.0136 (0.0152 / 0.0152 before).
- The left shoulder. `SHOULDER_OUT` at rows 0.640 / 0.660 / 0.685: 0.0055 / 0.0040 / 0 -> 0.0080 / 0.0080 / 0.0020 H (x 1.35).
  The outline's height at columns 0.12 to 0.16: sheet 0.6891 / 0.6845 / 0.6769 / 0.6654 / 0.6432; before 0.6909 / 0.6833 /
  0.6735 / 0.6591 / 0.6379; after 0.6909 / 0.6833 / 0.6757 / 0.6576 / 0.6387: 0.0045 H short still at 0.16, and 0.0078 at
  0.15. The outer side's move no longer lifts that column; the cause is not found.
- The lean, checked again (`solve_lean.py`, the ruled placing kept): the solver's contact placing is [0, 0.0804, -0.2690] m
  against the ruled [0, 0.0821, -0.2678], as in round 20: 0.002 m inside pillar left 3 at the ruled placing (0.005
  allowed); `lean_contact.json` untouched.
- Footing after (`measure_plinth_gaps.py`), m, min / median / max: his right sole 0.0008 / 0.0030 / 0.0068, his left 0.0008 / 0.0030 / 0.0030, the spear's butt 0.0030; none inside the stone.
- In the hall (`gallery.king3.close`, film tier, after a fresh `npm run build`): the face's gold, median luminance 0.598 (0.590 before), mean 0.566
  (`measure_world_face.py`); no cobweb sheet before his face or the crown's top (`measure_cobweb.py`).
- Checks: `npm run typecheck` clean; `npm test` 397 of 397 (48 files); a fresh `npm run build` before the world still. The finish, the
  bake and each render ran one at a time.
- Working switches added, for the diagnosis only: `KING3_DIAG_NM` and `KING3_DIAG_ROUGH` (`render_king3.py`). The stills
  sent are made without them.
- Missing:  the collar's breadth at the sides and its top 0.006 H high; the left shoulder's columns 0.15 and 0.16;
  the helmet's brow edge 0.0033 H high; the second state and the lighter copy, not begun (the lead's word).
- Takes of the generator: the gold 3 of 4 (take 2 in use), the robe 3 of 4: none made this round.

## Credits (row for `CREDITS.md`)

King 3 stands on the MPFB row that `CREDITS.md` already has (MPFB v2.0.18, bundled base mesh, targets and rigs, CC0 1.0 Universal).

New, round 14: "King 3's robe fields and the hammer marks of his gold are made from two pictures generated with the workspace's picture
generator (model `nano_banana_pro`), with the kit's pictures `T-D` and `LOOK` as references; they are generated, not made by hand."

## The commands that make the figure again, from a clean clone

```
npm ci
bash pipeline/install_mpfb.sh                      # MPFB v2.0.18, pinned by sha256
BL=.tools/blender-4.5.17-linux-x64/blender         # Blender 4.5.17 LTS, with MPFB enabled as the install script leaves it
python3 pipeline/blender/gallery/kings/king3/measure_sheet.py          # the sheet's numbers -> sheet_table.json, SHEET_TABLE.md
$BL -b --python pipeline/blender/gallery/kings/king3/build_king3.py    # the form -> out/work/king3/king3_form.blend, built_table.json, BUILT_TABLE.md
python3 pipeline/blender/gallery/kings/king3/make_gen_maps.py          # the three maps made from the two generated sheets (generated/RECIPE.md); numpy, scipy, Pillow
$BL -b out/work/king3/king3_form.blend --python pipeline/blender/gallery/kings/king3/finish_king3.py   # run alone (it holds 3.8 GB; beside a render it was killed for memory on 8 GB): UV sets, maps, king3.glb, manifest.json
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
python3 pipeline/blender/gallery/kings/king3/measure_plinth_gaps.py    # the gap under each sole and under the butt on the hall's shaped plinth -> plinth_gaps.json
$BL -b out/work/king3/king3_maps.blend --python pipeline/blender/gallery/kings/king3/render_king3.py -- face out/work/king3/king3_face_front.png 48   # round 18: the face from the front, white light
(cd pipeline/blender/gallery/kings/king3 && python3 measure_shoulder_top.py ../../../../../out/work/king3/king3_clay_front.png)   # the shoulders' outline, sheet and clay -> shoulder_top.json
(cd pipeline/blender/gallery/kings/king3 && python3 measure_mace_shaft.py ../../../../../out/work/king3/king3_maps_front.png)     # the mace's shaft from upright, sheet and still -> mace_shaft.json
(cd pipeline/blender/gallery/kings/king3 && python3 measure_face_front.py ../../../../../out/work/king3/king3_face_front.png)     # brow's shadow, mouth, eyes: sheet and face still -> face_front.json
python3 pipeline/blender/gallery/kings/king3/measure_arm_inner.py out/work/king3/king3_maps_front.png     # the gold between the robe's edge and the arm's outer edge -> arm_inner.json
python3 pipeline/blender/gallery/kings/king3/measure_gold_relief.py out/work/king3/king3_maps_front.png   # the gold's planes and fine creases on both upper arms -> gold_relief.json
npx vitest run src/world/gallery/kings/king3.test.ts
```

## Lines outside King 3's folders (each marked with a comment that names King 3)

- `src/world/gallery/index.ts`: none since the merge of `main` at `fa1d941`: the landing's shared `kings/loader.ts` loads and lights King 3 from his asset files; `king3.ts` is kept, with its test, and is not wired.
- `src/core/engine.ts`: the views `gallery.king3.close` and `gallery.king3.feet` (from the aisle at foot height: `npm run still -- --view gallery.king3.feet --tier film --size 2720x1530 --name king3_world_feet`), and `gallery.king3.face` (his face close, no cobweb between: `npm run still -- --view gallery.king3.face --tier film --size 2720x1530 --name king3_world_face`).
