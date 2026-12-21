# Candidate: the stand-in rows of the Blade Bridge room (Ruling 538mh item 3)

King 1's builder, Dec 21, 2026 (Mountain Time). Branch `candidate/bridge-stand-in-rows-494kc`, on the mirror and beam candidate `220c8aa8`.

## What the judge found

On `494kc @ d4721a34` two rows of the unit "bridge" read `isStandIn: true` with meshes drawn: the shaft (6 meshes, 3 drawn) and the ledges (3 meshes, 2 drawn). Also `bridge_dust_motes`, with no part row, 1 drawn.

## What is true, row by row (MEASURED in the built page, rough tier, seed 7)

| Row | Meshes | Drawn | Flagged | Flagged and drawn |
|---|---|---|---|---|
| `bridge.shaft`, fires out | 6 | 2 | 3 | 0 |
| `bridge.shaft`, fires lit | 6 | 3 | 3 | 0 |
| `bridge.ledges-at-the-two-ends-of-the-bridge`, fires out and lit | 3 | 2 | 1 | 0 |
| `bridge_dust_motes`, fires out | 1 | 0 | 1 | 0 |
| `bridge_dust_motes`, fires lit | 1 | 1 | 1 | 1 |

- Shaft: the three flagged meshes are the code-built `bridge_chasm_walls`, `bridge_far_wall_stone` and `bridge_ceiling_stone`. The Blender shell hides them (`BK_BRIDGE_HIDDEN`, `src/world/bridge_keyroom/loader.ts:69`). Drawn and not flagged: `bridge_chasm_arches`, `bridge_shaft_void`, and with the fires lit `bridge_lit_air_glow`.
- Ledges: the flagged mesh is the code-built `bridge_ledges_stone`, hidden the same way. Drawn and not flagged: `bridge_entry_brink`, `bridge_far_pillars_painted`.
- From five eyes in the room with the fires lit, `standinsInView()` names no mesh of the shaft or of the ledges.
- Why the rows read true: `collectMeshInventory` took the row's flag from the first mesh it met, and in both rows that mesh is a hidden one (`bridge_chasm_walls`, `bridge_ledges_stone`).

So nothing was there to replace in these two rows. The row was put right, not the room.

## What changed

- `src/parts/register.ts`, `collectMeshInventory` (hook lines, shared file): each row now also carries `standInCount` and `visibleStandInCount`. `isStandIn` is true when any mesh of the row is flagged, whatever the order. No row that read true now reads false. A row is a stand-in on screen when `visibleStandInCount > 0`.
- `src/world/bridge/standInRows.test.ts` (new, 3 tests).
- `tools/bridge-standin-rows.mjs` (new): prints the table above from the built page and ends with 1 if a shaft or ledge mesh is drawn with the flag on. It saves and opens no picture.

No mesh, material, light or flag in the room was changed.

## Not put right here: the dust motes

`bridge_dust_motes` is drawn by code (`src/world/bridge/geometry.ts:1440`, the shared soft mote of `src/world/shared/softMotes.ts`) while a fire burns. It has no row in `parts/PARTS.json`, so the flag is on. The same holds by name for `keyroom_dust_motes`, `treasury_dust_motes`, `ramp_dust_motes` and `burial_dust_motes` (MEASURED: each was named by `standinsInView()` from the same eyes in my probe run at 1:52 PM). A ruling is asked from the lead: a part row as a code-drawn effect, or a card and a baked map as the Hall of Pillars and the Dig Camp have. Nothing was built for it.

## Tests (MEASURED)

- By folder (`src/walk src/world/pillars src/world/smallLife src/scenes src/parts src/core src/perform src/world/mechanisms src/world/bridge src/world/bridge_keyroom`): 64 files, 431 of 431.
- Type check: 0 errors. Start gate: 14 PASS, 0 FAIL.
- `node tools/bridge-standin-rows.mjs`: ends with 0.
- The whole-repo run is off for this builder (lead, after 12:40 PM); the joiner runs it at merge.

## UNKNOWN

- The headset.
- The rows at the film tier (rough tier only was read).
