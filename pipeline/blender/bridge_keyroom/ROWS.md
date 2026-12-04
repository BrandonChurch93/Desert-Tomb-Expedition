# Blade Bridge and Key Room, Blender-made parts — round 2 (in work)

State: in work. Branch `agent/bridge-keyroom-blender` (not for `main` as it stands: `pipeline/blender/` holds `bpy`).

## Commands

```
B=.tools/blender-4.5.17-linux-x64/blender
$B --background --python pipeline/blender/bridge_keyroom/build_bridge_keyroom.py      # models, maps, manifest
BK_ONLY=metal $B --background --python pipeline/blender/bridge_keyroom/build_bridge_keyroom.py   # re-bake one set
$B --background --python pipeline/blender/bridge_keyroom/render_beauty.py -- bridge out/work/stills/bridge_blender_beauty_r1.png
$B --background --python pipeline/blender/bridge_keyroom/render_beauty.py -- keyroom out/work/stills/keyroom_blender_beauty_r1.png
npm run still -- --view bridge.test --tier film --size 2720x1530 --name bridge_blender_r1
npm run still -- --view keyroom.test --tier film --size 2720x1530 --name keyroom_blender_r1
```

## What is made

| file under `public/assets/bridge_keyroom/` | what |
| --- | --- |
| `bridge.glb` | `bk_bridge_shell` (side walls, far wall with the doorway and its 1 m reveal, both ledges and their fronts down the shaft, ceiling), `bk_bridge_plank_0..4` (the deck's five parts), `bk_bridge_blade` (one for the four) |
| `keyroom.glb` | `bk_keyroom_shell` (floor, four walls, both doorways, gear recess, fixed ceiling), `bk_keyroom_doorframes`, `bk_keyroom_pedestal`, `bk_keyroom_slab`, `bk_keyroom_spike` (one for the 45) |
| `blocks_{albedo,normal,orm}.png` | 2048 px, a 4 m tile of sandstone blocks (4 across, 8 courses), repeats without a seam |
| `slab_{albedo,normal,orm}.png` | 1024 px, a 2 m tile of plain worn sandstone, repeats without a seam |
| `metal_{albedo,normal,orm}.png` | 1024 px, the blade (both faces, yoke, eyes) and the spike, each on its own part of the sheet |
| `manifest.json` | triangles, draw calls, bytes, MB and sha256 of each file; `emissive: false` on every surface |

The models carry no pictures inside; the maps are put on by `src/world/bridge_keyroom/loader.ts`. Soot, grime and
the shaft's fall into dark ride on vertex colour (`COLOR_0`), since a tile cannot carry them.

## Where the numbers come from

Every place and size is read from `world/layout.json` by the build script: bounds of Areas 5 and 6, ledges, deck,
blade (1.5 x 0.7 x 0.08), doorways (1.2 x 2.2, 1.0 x 2.0), pedestal (0.8 x 1.0 x 0.8), slab (3.0 x 0.45 x 2.5),
gear recess. Cameras of the stills are the layout's P06 and P07. Block size (about 1.0 x 0.5 m) is chosen by eye
from the approved picture; it is not measured.

## Runtime

`buildBridgeUnit` and `buildKeyroomUnit` call the loader in the browser only. The stand-ins that are replaced
are hidden, not deleted; planks, blades, slab and spikes keep their runtime meshes and only change shape and
surface, so swing, drop, break and descent run as before. Any failure (no file, a node missing) leaves the unit
as built in code. `blenderReady` on each unit settles when that is decided; stills wait for it.

The engine gained two views, `bridge.test` and `keyroom.test` (named in `config/showcase.json`, not built on
`main` before), with the layout's cameras.

Two faults of the rooms as they stand on `main` showed in those views and are dealt with there:
- `bridge.test`: the camera of S06 stands in the hall of pillars, and the hall's far door was shut in front of
  it (a black picture). The view opens the leaves.
- `keyroom.test`: `keyroom_dust_sheets` are flat sheets drawn without light; on dim walls they read as pale
  glowing panels. They are taken out of the unit while the Blender-made parts are on and put back by undo (grains and
  motes stay).

## Known gaps of round 1 (seen in the stills, beside the approved pictures, unmarked)

- Block joints are too dark and too wide; the pictures' joints are fine and the faces more worn and chipped.
- The blade reads brown with a bright brass sun; the picture's blade is darker, larger in the frame, with a
  finer engraved sun and a heavier yoke.
- The pedestal is a plain rounded block; the picture's is rough-hewn with chipped corners.
- The spiked slab sits above the frame in P07 at the layout's 0.7 m drop; the picture shows its broken edge.
- Sandstone goes orange under the rooms' fire lights; the pictures are paler and more golden.

## Round 2 (in work): what changed

- Stone: albedo moved from burnt orange to golden ochre (blocks tile median sRGB 198,167,112; round 1 was
  173,136,95). Joints are thin (about 9 mm), warm dusty taupe (146,124,98), set back 10 mm in the normal map, and
  their baked shade is light (0.22, was 0.65). No emissive.
- Blades: a ground bevel from 0.86 of the radius to the cutting edge, a tight pair of rings at its shoulder so
  it stays crisp; honed pale bronze there (roughness 0.22). The layout's 1.5 x 0.7 x 0.08 m box is kept. The
  layout holds four blades; all four carry the bevel.
- Pedestal: inside the layout's 0.8 x 1.0 x 0.8 m box: a plinth of two steps, a base chamfer, a shaft, a
  chamfered cornice, and on the level top a bronze band sunk 14 mm round the 0.5 m key plate. The band is the
  spike bronze (its own corner of the metal sheet), so the pedestal has two surfaces and the key room 7 draw calls.
  The approved SR1 07 shows a rough-hewn block with chipped corners and no bronze: this follows the order's
  words, not the picture, and the report says so.
- Runtime: `bridge_cobwebs` (four pale unlit planes, the two near ones the grey wedges of the round 1 still) is
  hidden while the Blender parts are on, and comes back on undo. The bridge's fires (basin, gutter, two bowls,
  wall torches) are sculpted tongues (`makeFlameTongueGeometry` in `src/world/bridge/geometry.ts`) in place of
  six-sided cones, coloured by height; fire is still the only thing that glows.
- `origin/main` (`1246ca89`) merged in; one conflict in `src/main.ts` (both sides' waits kept).

Seen in the round 2 in-world stills (`bridge_world_r2.png`, `keyroom_world_r2.png`, unmarked):

- The two grey wedges are gone; the fires are tongues; the joints read as thin warm lines.
- The stone still reads orange in the world: the units' fire lights are deep orange, the albedo is not.
- The bevel reads as a pale rim on the near blade, faintly on the middle one, and not on the far right one,
  whose near face is in shadow (the fires stand behind it and the room has no reflection capture).
- The pedestal's cornice and sunk band are in the P07 frame; its stepped plinth is below the frame's lower edge.
- The yoke's lower 2 cm still takes the blade's sun and bevel colours (a small flaw of the metal sheet).

## Where this differs from the order's words

- The order names `area5_bridge` and `area6_keyroom`; the layout's ids are `"5"` and `"6"`, the units `bridge`
  and `keyroom`.
- The order says "hieroglyphic walls" for the key room. The approved picture SR1 07 shows plain sandstone blocks
  with no carving. The picture wins: no hieroglyphs are made.

## Not made in this round (the runtime's stand-ins stay)

Pillars, the gilded door and its sun disc, fire bowls, chains, gears, the key, torches, cobwebs; baked light.
The beauty render's bowls, torch heads and flames exist for that picture alone and are not exported.

## Rows for `ASSETS.md`

| asset | source | made by | licence |
| --- | --- | --- | --- |
| `public/assets/bridge_keyroom/*.glb` | made in this repo by script | `pipeline/blender/bridge_keyroom/build_bridge_keyroom.py` (Blender 4.5) | own work |
| `public/assets/bridge_keyroom/*_{albedo,normal,orm}.png` | baked from procedural surfaces by the same script | same | own work |
