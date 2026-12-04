# Corridors kit (in work)

Stays on `agent/corridors-blender`; this folder is never merged into `main` (it needs `bpy`).

## What it builds

`build_corridors.py` reads `world/layout.json` and builds, in the layout's own coordinates:

| id | throat | opening in the layout | what the kit adds |
|---|---|---|---|
| 1 | ramp foot into the hall of pillars | `Foot of the ramp into the hall` | lining, stepped reveal, sill, lintel block on the ramp side, carved frame with a winged sun on the hall side |
| 2 | hall of pillars to the blade bridge | `Far door of the hall` | lining behind the door leaves, floor, carved frame with a row of stars on the bridge side |
| 3 | hall of pillars to the treasury | `Treasury door` | lining, floor |
| 4 | blade bridge to the key room | `Doorway on the far ledge` | lining up to the drop slab, floor |
| 5 | key room to the gallery | `Far door to the gallery` | floor only (the drop slab fills the 0.2 m wall) |
| 6 | gallery to the burial chamber | `Doorway to the burial chamber` | lining, floor |

and five bronze sconces at the wall torches the layout gives (ramp: three, key room: two).

Output: `public/assets/corridors/corridors_hero.glb` (two meshes, each with one sheet of albedo, normal and
ORM baked in Cycles and stored inside the file as JPEG) and `manifest.json`. Emissive is zero.

## Run

    .tools/blender-4.5.17-linux-x64/blender --background --python pipeline/blender/corridors/build_corridors.py
    .tools/blender-4.5.17-linux-x64/blender --background out/work/corridors/corridors.blend \
        --python pipeline/blender/corridors/render_corridors.py -- out/work/corridors/corridors_clay.png

The working `.blend` and the loose maps lie under `out/work/corridors/` and are never committed.
The clay still is a sheet of the kit's parts stood side by side, not a view of the world. Each portal stands in a plain
block of wall as thick as its wall in `world/layout.json` (the blocks and the board behind the sconces belong to
the sheet only, not to the kit).

## What was found in the staging (MEASURED by ray probe, `origin/main` 73704dfb)

- No throat has a floor of its own: between the rooms' floor boxes the ground was open (hall to bridge, treasury,
  bridge to key room, key room to gallery, gallery to burial chamber).
- The sides and heads of the throats are faces of each room's merged wall mesh (`pillars_walls_relief`,
  `treasury_walls_limestone`, `bridge_far_wall_stone`, `keyroom_walls_sandstone`, `burial_door_jambs`): plain boxes.
- `ramp_foot_wall` is a mesh of its own (three plain boxes): the loader hides it.

## CHOSEN

- The kit adds to the rooms; it hides one staging mesh (`ramp_foot_wall`). The other throat faces belong to
  merged wall meshes of other units and are lined 4.5 to 13 cm inside the opening instead of hidden.
- Carved frames stand only on faces where no room already has its own frame: the hall side of the ramp foot and
  the bridge side of the hall's far door.
- The hall's near wall is taken as 0.25 m thick behind the ramp's foot wall (`src/world/pillars/geometry.ts`).
- Lining thickness, frame widths, lintel heights, course heights, sconce shape.
- The carving (sun, wings, stars, stepped frames, courses) is real geometry; the stone's surface comes from
  procedural materials baked in Cycles. Nothing is baked down from a high mesh.
