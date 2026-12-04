# Hall of Pillars + Side Treasury, round 1 (in work)

Branch `agent/pillars-treasury-blender`, cut from `origin/main` `66db1a4`. This branch holds `bpy` scripts and is
not for a direct merge into `main`.

## What is built

Both assets are built from `world/layout.json` numbers by code (areas with `id` `"4"` and `"4a"`; the layout has no
key named `area4_hall_of_pillars` or `area4a_treasury`).

| Asset | Holds | Replaces in the code-built unit |
| --- | --- | --- |
| `hall_pillars.glb` | 8 painted gilded columns with bell capitals and abacus blocks, 8 column blocks, 20 cracked lintel halves over the two rows, the sand-drifted flagstone floor, 5 wall relief panels | `pillars_gilded_columns`, `pillars_floor_sandstone` |
| `treasury.glb` | segmental arch and jambs on both faces of the treasury door, 7 chests (the top one open, without a lid), 12 gilded vessels and urns on the sand heap, offering table with an urn and a bowl, stone corbel and bronze bowl of the wall sconce | `treasury_chests_wood`, `treasury_chests_bronze`, `treasury_chests_iron`, `treasury_gold_offerings` |

Everything else stays the code-built unit's: walls, ceiling, far door leaves and seal, troughs, mirrors, flames,
lights, the hero chest's lid, cloth and jewel, jars, statue, wheel, creatures. No light code is changed.

## Maps

One 2048 px atlas per asset, three files each: albedo, normal, ORM. Albedo, the carved height (turned into the
normal map) and roughness / metal are painted by code into the atlas. Occlusion (ORM red) is a Cycles AO bake on the
asset's own mesh (32 samples). No emissive map; `emissive: false` in `manifest.json`.

Gold leaf carries metal 0.45 (columns) and 0.5 (vessels, bronze), lower than true metal, because the hall and the
treasury have no room capture for metal to mirror: at 0.72 the first world still drew the gold dark red.

## CHOSEN, not in the layout

- Capitals, abacus blocks, lintels (0.5 m deep under the ceiling) and the wall relief panels (4.2 m by 5.0 m).
- The segmental arch over the 1.2 m by 2.0 m treasury door (the opening itself is the layout's).
- The offering table at (11.3, -40.62), against the back wall and off the walker's path.
- The three support chests, copied from `src/world/treasury/spec.ts`.

## Run

```
B=.tools/blender-4.5.17-linux-x64/blender
$B -b --python pipeline/blender/pillars_treasury/build_hall.py -- 2048 32
$B -b --python pipeline/blender/pillars_treasury/build_treasury.py -- 2048 32
python3 pipeline/blender/pillars_treasury/write_manifest.py
$B -b --python pipeline/blender/pillars_treasury/render_beauty.py -- hall 2720 1530 40
$B -b --python pipeline/blender/pillars_treasury/render_beauty.py -- treasury 2720 1530 40
npm run build
npm run still -- --view pillars.s04 --tier film --size 2720x1530
npm run still -- --view treasury.s05 --tier film --size 2720x1530
```

The two still views are new in `src/core/engine.ts`; their cameras are the layout's P04 and P05, held equal by a
unit test. The hall view runs with the troughs lit and the beam on the seal, as SR1 04 shows.

## Runtime

`src/world/pillarsTreasury/blenderAssets.ts` reads the GLB and its three maps from `/assets/pillars_treasury/`.
Both units call it from their own builders (`blenderReady` resolves true or false). Only after a clean load are the
replaced meshes hidden; on any failed read nothing is hidden and the code-built unit stays.

## Known gaps at the end of round 1

See the round report; stills stay under `out/work/` and are not committed.
