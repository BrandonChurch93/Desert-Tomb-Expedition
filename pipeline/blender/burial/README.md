# Burial chamber (area 8): hall and sarcophagus, built in Blender

State: in work. Branch `agent/burial-blender` only; this folder is not merged into `main`.

## Run

```
B=.tools/blender-4.5.17-linux-x64/blender
$B --background --python pipeline/blender/burial/build_burial.py
$B --background --python pipeline/blender/burial/render_burial.py -- clay room out/work/burial/burial_clay.png
$B --background --python pipeline/blender/burial/render_burial.py -- beauty room out/work/burial/burial_beauty.png
```

`build_burial.py` reads `world/layout.json` (area 8: bounds, floor, walls, star band, raised floor and step,
sarcophagus box and lid, fire channel and the two short troughs, the doorway) and writes
`public/assets/burial/chamber/`: three meshes (`burial_chamber.glb`, `burial_sarcophagus_base.glb`,
`burial_sarcophagus_lid.glb`), six map sets (albedo, normal, orm), one sheet of baked firelight and `manifest.json`.
The working `.blend` and every still go under `out/work/burial/` and are never committed.

## What is what

- The lid is a mesh of its own. Its origin is the layout's rest centre of the lid, so the loader hangs it under the
  unit's lid group and `setLidSlide()` moves it along +x as before.
- Map sets are drawn by code (numpy) and wrap on the first UV set; they are not baked down from a high mesh.
  The firelight is baked in Cycles (diffuse, direct and bounced) onto the second UV set from three sheets of flame
  that stand where the layout's three fires are; those sheets are not exported.
- Emissive is zero on every material. The baked firelight is shown only while the fires burn.
- CHOSEN, not in the layout: the sun discs' places and the braziers' and torch holder's places (taken from
  `src/world/burial/spec.ts`), the door piers (0.22 wide, 0.30 deep, five courses), the gold panels (2 rows,
  3 across the back wall, 4 along each side wall), the plinth course and cornice of the sarcophagus (0.07 and 0.03
  beyond the layout's 1.5 x 2.75 box), the lid's rim (0.03 beyond).
- Budget: at most 40,000 triangles and under 15 MB for the folder; `manifest.json` states the totals and
  `src/world/burial/chamber/chamber.test.ts` checks them.

## Round 2

- The near wall has an outer face on the layout's bound, with return jambs and a soffit at the doorway; the wall's
  inner faces and the piers stand 0.02 inside it (CHOSEN), so no two faces share a plane and nothing stands open
  from the passage.
- The lid's top field lies 0.014 under the top of the layout's lid box; a cartouche ring with its tie bar rises to
  that top (not past it), with gold let in: a border line, a line inside the ring and five glyph bosses (CHOSEN).
- In the browser the built chamber brings its own trench fire and haze (`src/world/burial/chamber/fire.ts`, after
  the gallery's torch fire) and hides the staging's cone flames, flat smoke sheets and flat cobweb sheets.
- Measured against S10 (patch means): the star band and the upper gold are darker than the picture, the floor and
  the lower gold brighter, and the light redder. Light gain stays 1.0; a trial at 0.8 darkened the upper gold further.
