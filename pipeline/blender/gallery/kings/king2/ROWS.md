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

None. No picture was generated for King 2. Every surface is a procedural shader written in `bake_king2.py` and baked on the figure's own mesh. The only picture read is the approved sheet `T-D` (`references/approved/Desert Tomb Expedition - DS K1 - 2720x1530.png`), read by code for measures (`measure_sheet.py`, `measure_sheet_2.py`) and for the colour of each front scale (`build_king2.py`, `inlay_colour`); it is not changed and no part of it is copied into a map.

## Files made (for ASSETS.md)

| File | What | Made by |
|---|---|---|
| `public/assets/gallery/kings/king2/king2.glb` | the figure, one mesh, UV sets `UVMap` and `UVLightmap`, vertices in the world's coordinates | `build_king2.py`, `bake_king2.py` |
| `public/assets/gallery/kings/king2/king2_albedo.png` | 2048, sRGB | `bake_king2.py` (emission bake of the base colour) |
| `public/assets/gallery/kings/king2/king2_normal.png` | 2048, tangent space, linear | `bake_king2.py` (normal bake of the mesh's own bump) |
| `public/assets/gallery/kings/king2/king2_orm.png` | 2048, linear, R ambient occlusion, G roughness, B metallic | `bake_king2.py` |
| `public/assets/gallery/kings/king2/manifest.json` | bytes, sha256, triangles, the gold-is-metal check | `bake_king2.py` |

Bytes and sha256 of each file: `manifest.json` (checked by `src/world/gallery/kings/king2.test.ts`).

## Commands, from a clean clone of the branch `agent/king2-mpfb`

```
npm ci
bash pipeline/blender/test/fetch_blender.sh        # Blender 4.5.17 into .tools/
bash pipeline/install_mpfb.sh                      # MPFB v2.0.18 into .tools/mpfb/ and into Blender
B=.tools/blender-4.5.17-linux-x64/blender

python3 pipeline/blender/gallery/kings/king2/measure_sheet.py            # sheet_table.json, sheet_table.md
python3 pipeline/blender/gallery/kings/king2/measure_sheet_2.py          # sheet_table_2.json (cap edge, horns, feet, rows of scales)
$B --background --python pipeline/blender/gallery/kings/king2/build_king2.py   # out/work/k2/king2_build.blend, built_table.md
$B --background --python pipeline/blender/gallery/kings/king2/bake_king2.py    # the .glb, the three maps, manifest.json

# stills (out/work/, never committed)
$B --background --python pipeline/blender/gallery/kings/king2/render_king2.py -- clay out/work/k2/king2_clay_front.png 16
$B --background --python pipeline/blender/gallery/kings/king2/render_king2.py -- maps out/work/k2/king2_maps_front.png 24
npm run still -- --view gallery.king2.close --tier film --size 2720x1530 --name king2_world_close

npx vitest run src/world/gallery/kings/king2.test.ts
```

## The steps of the script, kept apart for the later cut at the waist

`build_king2.py` makes the figure in separate steps, each marked on its faces in the layer `k2_part` of `king2_build.blend` (1 body, 2 eyes, 3 head-dress, 4 beard, 5 robe, 6 cape, 7 what the hands hold): `make_body`, `make_eyes`, `make_headdress`, `make_beard`, `make_robe`, `make_cape`, `make_held`. The robe is one closed tube from the hem to under the cape; the cape is its own closed mantle. No work was done on the broken state.

## What is not there

No light is baked for King 2: the model carries the second UV set `UVLightmap`, and no lightmap is made for it yet. In the world it is lit by the hall's own lights only.
