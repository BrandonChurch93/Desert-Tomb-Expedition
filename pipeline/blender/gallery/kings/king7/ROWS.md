# King 7 (gallery of kings, right 1): rows for the lead, in work

Notes of the build agent on branch `agent/king7-mpfb`. The figure is in work; the lead says what stands.
These rows are ready to be taken into `ASSETS.md` and `CREDITS.md`. This file changes neither.

## The figure

- Sheet: key `T-E`, `references/approved/Desert Tomb Expedition - SR1 Anchor Kings 5 to 8 - 2720x1530.png`, the third figure from the left (skull cap with a horned ring, two crossed blades, robe of dark red drops).
- Place (`world/layout.json`, Area 7): solid "Gold king, right 1: King 7", centre [3.85, -1.05, -75.4], size [0.8, 3.5, 1.0], on "Plinth, right 1" (top at y = -2.80). It faces the aisle (-X).
- Part: `gallery.gold-kings-eight-designs`.

## Row for ASSETS.md: outside files

| What | Source | Version | Terms | Where it goes |
| --- | --- | --- | --- | --- |
| MPFB (MakeHuman Plugin For Blender): the bundled human base mesh, its targets and the bundled `game_engine` rig. Head, hands and body of King 7 start from it and are shaped and posed by `build_king7.py`. Only what the add-on bundles; no asset pack. | https://github.com/makehumancommunity/mpfb2 (tarball `https://github.com/makehumancommunity/mpfb2/archive/refs/tags/v2.0.18.tar.gz`, sha256 `2909fdf3de140d7ba13b024f3316e8c9862b312d80b39469dfeaba25af30d1c8`, installed by `pipeline/install_mpfb.sh` into `.tools/mpfb/`) | v2.0.18 | Bundled assets and output: CC0 1.0 Universal (`https://github.com/makehumancommunity/mpfb2/blob/master/LICENSE.md`, section C; `LICENSE.ASSETS.md`). The add-on's code is GPLv3 and is used at build time only: it is not committed and not shipped. | Shaped into `public/assets/gallery/kings/king7/king7.glb` |
| Blender (the tool that runs the scripts and bakes the maps) | https://www.blender.org/download/ (`.tools/blender-4.5.17-linux-x64/`) | 4.5.17 LTS | A tool, not an asset: nothing of it is shipped. | Build time only |

Nothing else from outside goes into the figure. Nothing out of Blender Studio's Human Base Meshes bundle. No asset pack. No picture-to-model service. No paid call and no sign-up.

## Row for ASSETS.md: generated pictures

Six: one since round 11, five more since round 12 (the lead's ruling of Dec 3, 2026, 11:19 AM MST: the workspace's own picture generator, at most `work.takesPerAsset` = 4 takes of one sheet, references `T-E` and `LOOK` only). Its full recipe (model, prompt, inputs, takes, why kept, what is made from it): `pipeline/blender/gallery/kings/king7/generated/RECIPE.md`.

| File | What | Tool and model | Inputs | Takes | sha256 |
| --- | --- | --- | --- | --- | --- |
| `pipeline/blender/gallery/kings/king7/generated/king7_scale_inlay_gen.png` | The robe's scale inlay as a flat sheet, 2048 x 2048, kept untouched as generated | `generate_image`, model `nano_banana_pro`, `aspect_ratio` 1:1; prompt in `generated/RECIPE.md` | image 1: `references/approved/Desert Tomb Expedition - SR1 Anchor Kings 5 to 8 - 2720x1530.png` (`T-E`); image 2: `references/approved/Desert Tomb Expedition - R2 1B - 2720x1530.png` (`LOOK`) | 1 of 4 | `b1b73dd7227461a0e62baa6335ea963e0537b6732dd5748dc13b218ef21273ba` |
| `pipeline/blender/gallery/kings/king7/generated/king7_gold_hammer_gen.png` | The gold's hammer marks and brushing as a flat sheet, 2048 x 2048, kept untouched as generated (round 12) | `generate_image`, model `nano_banana_pro`, `aspect_ratio` 1:1; prompt in `generated/RECIPE.md` | image 1: `references/approved/Desert Tomb Expedition - SR1 Anchor Kings 5 to 8 - 2720x1530.png` (`T-E`); image 2: `references/approved/Desert Tomb Expedition - R2 1B - 2720x1530.png` (`LOOK`) | 1 of 4 | `daac50c9b4f60fb0de542b68eaeafdf86ddf3804ada849d21b7c91f93f3a6215` |
| `pipeline/blender/gallery/kings/king7/generated/king7_gold_hammer_gen_take2.png` | The gold's hammer facets and scratches as a flat sheet, 2048 x 2048, kept untouched as generated (round 13, take 2 of this sheet; the take that is laid) | `generate_image`, model `nano_banana_pro`, `aspect_ratio` 1:1; prompt in `generated/RECIPE.md` (2b) | image 1: `references/approved/Desert Tomb Expedition - SR1 Anchor Kings 5 to 8 - 2720x1530.png` (`T-E`); image 2: `references/approved/Desert Tomb Expedition - R2 1B - 2720x1530.png` (`LOOK`) | 2 of 4 | `da351a8bcee6e4248443c185bef485a3554a3c54d8de48e08f47798b320ad29d` |
| `pipeline/blender/gallery/kings/king7/generated/maps/king7_gold_hammer_relief_take2.png` | Map made from the row above (a new file): the facets as relief, grey, 2048 x 2048 | `python3 pipeline/blender/gallery/kings/king7/sheets_r12.py --maps pipeline/blender/gallery/kings/king7/generated/maps` (numpy, Pillow; only reads the picture) | `generated/king7_gold_hammer_gen_take2.png` | (made, not generated) | `c09e02ae6d92235f3a186860c4fad23aac86684f5e0ea3406db8bb396152f85f` |
| `pipeline/blender/gallery/kings/king7/generated/king7_dust_gen.png` | Tomb dust over gold as a flat sheet (where the dust lies), 2048 x 2048, kept untouched as generated (round 12) | `generate_image`, model `nano_banana_pro`, `aspect_ratio` 1:1; prompt in `generated/RECIPE.md` | image 1: `references/approved/Desert Tomb Expedition - SR1 Anchor Kings 5 to 8 - 2720x1530.png` (`T-E`); image 2: `references/approved/Desert Tomb Expedition - R2 1B - 2720x1530.png` (`LOOK`) | 1 of 4 | `23438d14ab86b040d25e0e4440213b58714f9793bd7bc36c644e4372ec1cc06f` |
| `pipeline/blender/gallery/kings/king7/generated/king7_collar_gen.png` | The neck band unrolled as a flat strip (its rims' relief), 2752 x 1536, kept untouched as generated (round 12) | `generate_image`, model `nano_banana_pro`, `aspect_ratio` 16:9; prompt in `generated/RECIPE.md` | image 1: `references/approved/Desert Tomb Expedition - SR1 Anchor Kings 5 to 8 - 2720x1530.png` (`T-E`); image 2: `references/approved/Desert Tomb Expedition - R2 1B - 2720x1530.png` (`LOOK`) | 1 of 4 | `b4d3dbf57745d93dde3e46be0c6368fc6aacc27eba4e89cb8657d7bb1516a38c` |
| `pipeline/blender/gallery/kings/king7/generated/king7_ring_gen.png` | The cap's studded ring unrolled as a flat strip (its rims' relief, the stones' colours), 2752 x 1536, kept untouched as generated (round 12) | `generate_image`, model `nano_banana_pro`, `aspect_ratio` 16:9; prompt in `generated/RECIPE.md` | image 1: `references/approved/Desert Tomb Expedition - SR1 Anchor Kings 5 to 8 - 2720x1530.png` (`T-E`); image 2: `references/approved/Desert Tomb Expedition - R2 1B - 2720x1530.png` (`LOOK`) | 1 of 4 | `969092025298d0477679f2690cf931aa0189ed3877521add85ec935906708ddc` |
| `pipeline/blender/gallery/kings/king7/generated/king7_dagger_gen.png` | A dagger blade's surface as a flat sheet (brushing, midrib), 1536 x 2752, kept untouched as generated (round 12) | `generate_image`, model `nano_banana_pro`, `aspect_ratio` 9:16; prompt in `generated/RECIPE.md` | image 1: `references/approved/Desert Tomb Expedition - SR1 Anchor Kings 5 to 8 - 2720x1530.png` (`T-E`); image 2: `references/approved/Desert Tomb Expedition - R2 1B - 2720x1530.png` (`LOOK`) | 1 of 4 | `46f36e5ac33c9aab7e7946a682c545544e3791c01de9cad32b4a81f238027c8b` |

Maps made from it (new files, each written by a script that only reads the picture): `sheet_tile.py` cuts one period out of its tall rows (one scale wide, two rows high, 371 x 664 px at 4000 px to the metre, held in memory only); `bake_king7.py` lays that tile on the robe and bakes it into `public/assets/gallery/kings/king7/king7_albedo.png`, `king7_normal.png` and `king7_orm.png` (rows below). From the picture: where gold, stone and field lie, the wire's relief, the stone's run of colour. Not from the picture: the gold's colour, metalness and roughness (the hall's one gold). Everything else on the figure (hammer marks, dust, the collar, the band, the gash) is still made by `bake_king7.py` with numpy and Blender's own nodes.

## Row for ASSETS.md: files made by this build

| File | What | Made by |
| --- | --- | --- |
| `public/assets/gallery/kings/king7/king7.glb` | The figure: one mesh, `UVMap` (TEXCOORD_0) and `UVLightmap` (TEXCOORD_1, for baked light), normals, tangents, a placeholder material. Vertices in world metres at the king's place. | `build_king7.py`, then `bake_king7.py` |
| `public/assets/gallery/kings/king7/king7_albedo.png` | Colour, sRGB, 2048 x 2048 | `bake_king7.py` (Cycles, emission bake on the figure's own mesh) |
| `public/assets/gallery/kings/king7/king7_normal.png` | Normal, tangent space (+Y), linear, 2048 x 2048 | `bake_king7.py` |
| `public/assets/gallery/kings/king7/king7_orm.png` | R occlusion, G roughness, B metal, linear, 2048 x 2048 | `bake_king7.py` |
| `public/assets/gallery/kings/king7/king7_fires_right2.png`, `king7_fires_left2.png`, and a `.json` beside each | The fire light of his place, one layer a fire (torch right 2, torch left 2), RGBM power 4, linear, 1024 x 1024, on `UVLightmap` | `bake_king7_light.py` (Cycles, DIFFUSE pass; the bay's light, settings and packing) |
| `public/assets/gallery/kings/king7/manifest.json` | Bytes and sha256 of the four files above, triangle count, the place | `bake_king7.py` |

## Row for CREDITS.md

| Credit | For | Terms |
| --- | --- | --- |
| MakeHuman Community: MPFB v2.0.18, bundled base mesh, targets and rig (https://github.com/makehumancommunity/mpfb2) | The human base of King 7 (head, hands, body), shaped and posed by script | CC0 1.0 Universal (no credit is required; it is given) |

## The commands that make the figure again, from a clean clone

```sh
git clone https://github.com/BrandonChurch93/Desert-Tomb-Expedition && cd Desert-Tomb-Expedition
git checkout agent/king7-mpfb
# Blender 4.5.17 LTS for Linux x64, unpacked to .tools/blender-4.5.17-linux-x64/ (as the first bay's scripts expect)
bash pipeline/install_mpfb.sh                       # MPFB v2.0.18, pinned by sha256, into .tools/mpfb/
B=.tools/blender-4.5.17-linux-x64/blender
K=pipeline/blender/gallery/kings/king7

python3 $K/measure_sheet.py                         # step 1: the sheet's numbers -> sheet_measure.json, SHEET_TABLE.md (python3 with numpy, scipy, Pillow)
$B -b --python $K/build_king7.py                    # step 2: the large form -> out/work/king7/king7.blend, geom.npz, built_landmarks.json
python3 $K/measure_scales.py                        # the sheet's scales (width, row pitch) -> sheet_scales.json, SCALES.md
python3 $K/measure_feet.py                          # the sheet's foot block, row by row -> sheet_feet.json, FEET.md
python3 $K/measure_face.py                          # the sheet's face, measured -> sheet_face.json
python3 $K/measure_built.py                         # the tables, sheet against built -> BUILT_TABLE.md (with the foot block's rows), FACE.md
$B -b out/work/king7/king7.blend --python $K/bake_king7.py   # steps 3 and 4: pattern, surfaces, maps, king7.glb, manifest.json
$B -b out/work/king7/king7_baked.blend --python $K/bake_king7_light.py   # the fire light of his place: two layers on UVLightmap, added to manifest.json
$B -b out/work/king7/king7_baked.blend --python $K/diag_baked.py -- public/assets/gallery/kings/king7/king7_orm.png out/work/king7/diag_baked.json   # the baked state, measured: shared texels, occlusion on the forearms

# stills (unmarked, 2720 x 1530)
$B -b out/work/king7/king7.blend --python $K/render_king7.py -- clay out/work/king7/king7_clay_front.png 100 32 centre
$B -b out/work/king7/king7_baked.blend --python $K/render_king7.py -- maps out/work/king7/king7_maps_front.png 100 48 sheet
npm ci && npm run build && npm run still -- --view gallery.king7.close --tier film --size 2720x1530   # always build fresh first
python3 $K/measure_world_face.py out/work/stills/gallery.king7.close.film.2720x1530.png   # mean luminance of the face's gold pixels, by code

# the test
npx vitest run src/world/gallery/kings/king7.test.ts
```

## In the world

- `src/world/gallery/kings/king7.ts`: `loadKing7()` (the model and its three maps from `public/assets/gallery/kings/king7/`) and `hideKing7CodeStaging()` (the code staging figure at right 1 is not drawn inside a world box over the plinth; no mesh is deleted, no flag is changed).
- `src/world/gallery/kings/king7.test.ts`: the manifest's bytes and sha256, the maps' size, both UV sets, the triangle count, the place (soles at y = -2.80, 3.5 m to the crown's top, on its plinth, facing -X), the staging box.
- Lines marked `King 7` in `src/world/gallery/index.ts` (load after the first bay, hide the staging figure, add to the group; capture waits for it) and in `src/core/engine.ts` (the view `gallery.king7.close`: a walker in the aisle at eye height).

## What is not there

- The baked fire light is a first bake: two layers (`king7_fires_right2.png`, `king7_fires_left2.png`, RGBM power 4, 1024, on `UVLightmap`), the layout's floor, walls, pillars, beams, ceiling and plinths as plain blockers of one sandstone colour, no other king, no torch holder. The last bake follows when the hall's architecture stands. The layers do not flicker with the flames; each is on or off with its torch.
- Taken from the first bay and copied into this king's own files (the bay's files are not edited): the light and the Cycles settings of `pipeline/blender/look/bake_bay1_lightmap.py` and its RGBM packing (in `bake_king7_light.py`); the binding of `src/world/gallery/bay1/rgbm.ts` and `loader.ts`, into the irradiance and into the indirect specular term with the bay's two constants (in `king7.ts`, `applyKing7Lightmaps`). No environment map.
- The gold of the maps is set to King 1's measured values (the lead's numbers: luminance about 0.80, metal about 0.88, roughness about 0.34). MEASURED on this king's maps, gold pixels: luminance 0.797, metal 0.892, roughness 0.353. No hammer marks.
- The fire layers are bound at 0.3 of the bay's strength (`KING7_LIGHT_INTENSITY` in `king7.ts`; the lead's rule of Dec 3 for every king until the hall's light is decided), light and warm floors alike.
- Hands, in work: closed fists round the grips, scaled 1.28 (set by eye, not measured), one curl direction per finger, the thumb folded joint by joint onto the index finger, the grips ending inside the fists. The thumb's fold is a little crumpled, and the knuckle rows lie slanted where the sheet's stand upright.
- The dark patches on the forearms in commit `4e046ad` (MEASURED by `diag_forearm.py` and `diag_forearm_maps.py`): not the robe's pattern. No texel of `UVMap` lay under both a robe face and a gold face. `smart_project` laid the crossed forearms and hands over each other, gold on gold (34,284 texels under two or more faces, against 15,453 on hidden faces before). The colour, metal and roughness bakes are EMIT bakes that take each texel from its own face; only the occlusion bake takes rays from other surfaces, so one face's occlusion (0.39 against 0.76) was written onto the other. `bake_king7.py` now projects the faces that lie over others again as islands of their own and packs all, and writes the count by round into `out/work/king7/bake_check.json`. MEASURED on the bake of this commit by `diag_baked.py`: 6 texels under two or more faces; in the forearms' band seen from the aisle no gold on a shared texel, occlusion on gold 0.805 in the mean, 301 cm2 under 0.3 (985 cm2 in `4e046ad`, 293 cm2 in `e9e8c14`).
- Foot block, round 6 (replaced in round 7, see above): measured on the sheet by `measure_feet.py` (`sheet_feet.json`, `FEET.md`) and lofted to its rows: sides nearly straight under the hem, swelling at 0.01 to 0.02 H on the sheet's right, lower edge rounded and worn, a chip at the sheet-left front corner, the toes' end rounded and 0.047 H forward. The sheet is a front view and gives no depth; it shows no groove between two feet that could be measured, so one rounded mass is built.
- Collar, round 6 (changed in round 7, see above): a narrow gold band laid along the surface of the shoulders and the chest from the neck's rim outward, with raised rim lines. Its rims meet the surface; its field stands a few millimetres over it. No pattern in the maps yet, and its reach is 0.143 H against the sheet's 0.153 H.
- Round 7, in work (the large form first):
  face: the sheet's face measured by `measure_face.py`; the mesh's by `face_measure` in the build (rays cast at the head from the front); table in `FACE.md`. The sheet's face is wider at the cheekbones (0.111 H) than brow to chin (0.083 H). The eyes are closed lids, each one carved almond set at the sheet's spacing and lid line. The mesh's nose width is not measured (the rule tried is not sound). Brow and nose base lie lower than the sheet's.
  cap: a round dome springing inside the band (0.80 of its width), a narrow band with 14 small studs set to the rows at the face's axis (0.909 to 0.924 H; the sheet's outline rows are 0.895 to 0.917 H, the sheet being seen from below the head), one scorpion standing on top with its pincers raised, nothing on the cap's front. The sheet's scorpion lies down the dome's front to the band with a beaded tail loop over the band; that lower body and the loop are left out, by the lead's word.
  shoulders and elbows: read with the sheet's own rules on the built outline (`measure_built.py`). Until round 7 the table compared the highest arm vertex and the elbow joints with the sheet's outline rows, which are other things.
  foot block: a block with a rounded-box plan, an upright band at the floor to 0.025 H and one straight slope from there to the hem, 0.047 H forward; no wear, no chip.
  collar: a plain field between two low rims, counted level to the sheet's reach, its lower rim lowest at the front.
  hands: each fist now carries on along its forearm and rises past the crossing, its knuckle row upright; the hand is set to a grip line 30 degrees nearer upright than the blade (`GRIP_SLANT`), and the blade still runs to the sheet's tip, so the blade leaves the fist at its outer top corner. The thumb is not laid over the fingers yet (a try that aimed it at the middle finger's second joint hid it behind the hand and was dropped). The fists' size is not measured against the sheet.
  head: the temples widened by 0.07 so the head fills the band; the jaw widened toward the sheet's (0.077 H against 0.082 H).
  the glow at the block's base in the world still: `diag_block_light.py` reads the two baked fire sheets at the block's texels; they hold less light at the block's base than higher up and no more than on the robe's gold. `src/world/gallery/bay1/flame.ts` (not this king's file) adds a point light of strength 34 at the left-2 torch "for a specular glint"; it is not bound at 0.3. Its share in the frame is not measured.
- Round 8, in work (the large form first; tables in `FORM.md`, `BUILT_TABLE.md`, `FACE.md`; `measure_form.py` reads the sheet and the mesh the same way):
  shoulders and upper arms: the front outline of round 7 already lay within 0.008 H of the sheet's along the shoulder line and within 0.007 H down the arm's outer edge, so the change went to mass: thicker upper arms (0.054 to 0.058 H at 0.65 H; the sheet's lit run is about 0.060 H), the full weight of the arm kept up to the shoulder joint, the chest's half width 0.084 H, the shoulder set 0.023 m lower. After: the arm's outer edge within 0.004 H from 0.560 to 0.730 H, but 0.007 H at 0.620 H and at 0.735 H; the shoulder line within 0.005 H from 0.055 to 0.135 H off the axis, but for the one column where a blade stands (0.125).
  robe: the width down the robe was within 0.007 H in round 7 and is within 0.004 H now. What was a tube was the depth: 0.164 H at 0.45 H to 0.134 H at 0.115 H in round 7, now 0.166 H to 0.105 H. The sheet is a front view and gives no depth; the depth follows the width by a rule of the build.
  foot form: the form now springs from the hem's own section without a rim, its upper side is convex, its lower edge turns under, its plan is squarer. Width rows within 0.004 H of the sheet's, except the lowest (0.006 H: 0.173 against 0.181). The scales now run down to 0.012 m over the hem (0.035 m before), as on the sheet, where they end at about 0.105 H over a dark seam; that plain band made the form seem taller. A pattern change in `bake_king7.py`; the gold's values are as they were.
  scorpion: it lies down the dome's front as on the sheet (body 0.929 to 0.968 H, legs 0.061 H across, pincers to the crown's top, the tail's beads in a loop over the band's front). On the sheet: pincer tips 0.999 H and 0.048 H apart by code; the rest from the crop's scale.
  face: older by MPFB's own targets (the cheeks' volume and inner cheeks taken down, age raised by 0.5, the lines from the nose's wings to the mouth's corners) and a narrower nose. The nose's width is now measured across the wings at half depth: 0.0320 H before, 0.0243 H after; the sheet's is 0.0229 H by another rule (the shadow under the nose), so the two are near and not the same measure. The brow still reads as a level shelf and the lids as smooth almonds; the sheet's face is gaunter than this one.
  thumbs: each thumb goes round the grip on the chest's side and its tip lies on the second joints of the fore and middle fingers, 0.020 m (times the hand's scale) behind them; from the front the fist's top is level and the grip's end shows between the fist and the blade. By code (printed by the build) the thumb's bone lines stay 0.099 m (right hand) and 0.096 m (left hand) off the grip's axis, whose radius is 0.024 m; the thumb against the fingers is not checked.
  not changed: the gold's surface, every light, the loader.
- Round 9, in work (table: `ROUND9.md`, sheet / before / after; also `FOOT_TOP.md`, `FOOT_RIDGE.md`, `FORM.md`, `FACE.md`):
  merge: `origin/main` (`fa1d941`, the first landing) is merged into this branch, this king's own newer files kept under `public/assets/gallery/kings/king7/`. The landed hall loads King 7 through its one loader, `src/world/gallery/kings/loader.ts`, from the same asset paths (two fire layers, torches 0 and 8). `src/world/gallery/kings/king7.ts` stays in the tree and is no longer wired in: `src/world/gallery/index.ts` is main's. `king7.test.ts` reads the landing's loader for the light. The view `gallery.king7.close` stands in `src/core/engine.ts`, in lines marked `King 7`.
  foot form: a ridge across the front where the sloped instep meets an upright band at the floor, as the sheet has it (within 0.005 H at seven columns); outline rows within 0.003 H, the lowest row too (0.178 against 0.181; it was 0.173); wear: the ridge wavers and falls to the sides, the lower edge lifts toward both front corners. Not made: the sheet's gash across the right front.
  face: the brow's shelf taken down (it stood 0.0077 H before the hollow under it, now 0.0033 H), the lower face set to the sheet's outline row by row, the cheeks hollowed at the sheet's row. The likeness of no real person: the numbers are the sheet's.
  hands: the stub over each fist was the forefinger's end joint, not the thumb (by vertex groups); fingers now curl square to the knuckle line. The thumb's skin lies on the fingers (0.001 to 0.002 m off, none inside; it hung 0.031 m off).
  collar: the sheet's order of lines across the band (rolled rim, fine line, plain field, stepped edge).
  one test of the landing fails on this branch after the merge: `src/world/gallery/bay1/bay1.test.ts`, line 82, which wants six old bay files pruned (`plinth_left1.glb`, `pillar_left2.glb`, `torch_left2.glb`, `wall_left_bay1.glb`, `floor_bay1.glb`, `fires_left2.png` under `public/assets/gallery/bay1/`). They came with this branch's base (`13515b7`), `main` never had them, so the merge kept them. They lie outside this king's folders and were left alone; the other 363 tests pass, `king7.test.ts` among them. The world still of round 9 before the new model (round 8's model in the landed hall) reads 0.229 on the face's gold (sRGB luminance), after it 0.234.
  not changed: the gold's surface, every light, the loader of the landing.
- Round 10, in work (table: `ROUND10.md`, sheet / before / after):
  foot block: a rectangle with rounded upright edges (radius 0.036 H, the sheet's strip of falling light beside each edge, `measure_foot_faces.py`, `sheet_foot_faces.json`), flat front and side faces, one flat sloped instep, and the sheet's gash cut into the front face (ends, length and breadth from the sheet; its depth is STATED, as deep as broad, a flat picture gives none). The mesh is read by `measure_foot_faces_mesh.py`.
  daggers and neck band: half of the blades' facets and the whole neck band were inside out in the exported mesh (Blender's rule for turning faces outward has no answer for an open sheet), so the fire sheets held no light on them. The build now turns them by hand and exports without the rule. Read by `measure_parts_maps.py` (run in Blender on `king7_baked.blend`), which reads the face numbers of the layer `k7_part` (1 blade, 2 neck band, 3 gash). Blades: roughness 0.46, ridge 0.020 m. Band: 0.12 of the dust, fine round brushing in the normal map.
  scorpion: reach unchanged (it was the sheet's), limbs fuller (`measure_r10_sheet.py`, `sheet_r10.json`).
  jaw: the jaw's lower edge beside the chin brought down by 0.0045 H. Seam: `measure_seam.py`, `sheet_seam.json`.
  the six old bay files of the base that `main` has pruned are removed on this branch; `npx vitest run` passes.
  a second view for stills, in lines marked `King 7` in `src/core/engine.ts`: `gallery.king7.feet` (`npm run still -- --view gallery.king7.feet --tier film --size 2720x1530`).
  commands, after the build and the two bakes above: `blender -b out/work/king7/king7_baked.blend --python pipeline/blender/gallery/kings/king7/measure_parts_maps.py -- <work folder> <out.json>`; `python3 pipeline/blender/gallery/kings/king7/measure_foot_faces.py`; `python3 pipeline/blender/gallery/kings/king7/measure_r10_sheet.py`; `python3 pipeline/blender/gallery/kings/king7/measure_seam.py`.
  not changed: the gold's colour and metalness, every light, the loader of the landing.
- Round 11, in work (table: `ROUND11.md`, sheet / before / after):
  merges: `origin/main` twice (`ee6c6ec` as `3a2c8e5`, then `f4335ff`, the hall's second landing, as `d785dc6`); this king's own newer files kept under `public/assets/gallery/kings/king7/`, his two views kept in `src/core/engine.ts` beside the new ones.
  gash: no longer cut into the mesh (the cut moved the vertices of a 5 mm square net along a slanted line and painted whole faces dark: stair-steps). The front face stays a plane; the build gives each vertex its metres along the gash's line and across it (`k7_ga`, `k7_gp`) and numbers the faces round it (`k7_part` 3); `bake_king7.py` carves a groove into the normal map from that line (a raised cosine across, running out at both ends), and colour, metalness, roughness and occlusion change only toward its depth. Read by `measure_gash_maps.py` (texel size on that face, the maps across the groove) and `measure_gash_render.py` (the sheet and a front still, the same way).
  foot block: the front face is two planes (`K7_FOOT_PLANE`): the ridge's waver is gone and the ridge falls toward the sides only on the rounded upright edges. Read by `measure_foot_plane.py`.
  eyes: a socket round each eye, a crease over the lid, the brow's edge brought forward, a larger and prouder lid with a lid line. Read by `measure_eyes.py` (front stills) and `measure_world_eyes.py` (the world close still).
  maps from the sheet: begun with the robe's scale inlay (the generated picture above, take 1 of 4).
  commands, after the build and the two bakes above: `python3 pipeline/blender/gallery/kings/king7/measure_foot_plane.py <geom.npz> ...`; `blender -b out/work/king7/king7_baked.blend --python pipeline/blender/gallery/kings/king7/measure_gash_maps.py -- <out.json>`; `python3 pipeline/blender/gallery/kings/king7/measure_gash_render.py <front still> ...`; `python3 pipeline/blender/gallery/kings/king7/measure_eyes.py <front still> ...`; `python3 pipeline/blender/gallery/kings/king7/measure_world_eyes.py <world close still> ...`; `python3 pipeline/blender/gallery/kings/king7/sheet_tile.py <look.png>` (the tile, repeated, for the eye; unmarked).
  not changed: the gold's colour and metalness, every light, the loader of the landing.
- A rule for world stills: `tools/still.mjs` builds `dist/` again only when the code changes, not when files under `public/` change. Run `npm run build` before every `npm run still`.
- No KTX2 maps: PNG, as in the first bay.

- Round 12, in work (table in `ROUND12.md`):
  merge: `origin/main` at `e964dbb` (the hall's third landing) as `e2c617c`; King 7's own files kept.
  fire sheets: `bake_king7_light.py` lights with the hall's emitter (`agent/gallery-architecture` at `41f56e5`, `bake_lightmaps.py`): a flame of 500 W over four spheres, three glow lights beside it, indirect clamp 6.0, not denoised, softened 3 x 3. `K7_LIGHT_EMITTER=point` gives the old 260 W point lights.
  instep: a ring every 0.0025 H where the foot block's plan turns into the hem's (`K7_FOOT_SMOOTH`); cause read by `measure_instep_bands.py` (`blender -b --python pipeline/blender/gallery/kings/king7/measure_instep_bands.py -- <out.json>`).
  gash: broader (rim to rim 2.1 times the sheet's dark run), its line strays and its edges are ragged (two noises along it), a raised bright rim beside it. Lid line 0.0027 H.
  maps from the sheet: five more generated pictures (rows above; `generated/RECIPE.md`, 2 to 6), read by `sheets_r12.py` and laid by `bake_king7.py` (`K7_SHEETS_R12`, on by default): the gold's marks, where the dust lies, the neck band's and the ring's relief, the stones' colours, the blades' brushing. Each map made from one is a new file with its recipe: `generated/maps/` (`MAPS.md`, `maps.json`; `python3 pipeline/blender/gallery/kings/king7/sheets_r12.py --maps pipeline/blender/gallery/kings/king7/generated/maps`). The bake lays the same arrays into `king7_albedo.png`, `king7_normal.png`, `king7_orm.png`.