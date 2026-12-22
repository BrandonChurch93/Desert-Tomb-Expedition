# Candidate: the stand-in rows of the Blade Bridge room (Ruling 538mh item 3; re-cut under Ruling 538mj items 4 and 5)

King 1's builder, Dec 21, 2026 (Mountain Time). Branch `candidate/bridge-stand-in-rows-494kc`, code 494lo. First cut `86add092`, on the mirror and beam candidate `220c8aa8`. Re-cut about 2:40 PM: the first cut, then a merge of `join/candidate-494kn @ 0493e925`, then the changes under "The re-cut" below. The re-cut is a fast-forward of the first cut.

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

- `src/parts/register.ts`, `collectMeshInventory` (hook lines, shared file): each row now also carries `standInCount` and `visibleStandInCount`. On the first cut `isStandIn` was true when any mesh of the row was flagged; the re-cut below changes that. A row is a stand-in on screen when `visibleStandInCount > 0`.
- `src/world/bridge/standInRows.test.ts` (new; 4 tests on the re-cut).
- `tools/bridge-standin-rows.mjs` (new): prints the tables here from the built page and ends with 1 if a shaft or ledge mesh is drawn with the flag on. On the re-cut: `--tier rough,preview,film`, `--before-load` (holds the shell files back, then lets them through, then refuses them), `--count-refused`. It saves and opens no picture.

No mesh, material, light or flag in the room was changed.

## The re-cut (Ruling 538mj item 4): one rule for the row's flag

`collectMeshInventory` has one owner (this builder). Folded in:

- Key Room's rule (`agent/keyroom-standin-rows-r38 @ dcfad72b`): a mesh whose every material writes neither colour nor depth draws nothing and is not flagged for what it draws (`drawsNothing`, read in `isDrawnAsStandIn`). A row with no built part still flags it. A depth-only mesh (colour off, depth on) is still flagged.
- Key Room's and Treasury's row rule (Treasury's `c4d51eab` was never pushed; its builder sent the lines at 2:34 PM and STATED nothing more is needed): `isStandIn` of a row is true only when a mesh of the row that shows is flagged. Where no mesh of the row shows, it is true if any mesh of the row is flagged.
- One field name: `visibleStandInCount` (Key Room's `standInVisibleCount` is not used). `standInCount` stays.

What this changes for a reader: on the first cut the shaft and ledge rows read `isStandIn: true` with `visibleStandInCount: 0`. On the re-cut they read `isStandIn: false` once the shell has loaded. `visibleStandInCount > 0` and, for a row that shows, `isStandIn` now say the same thing.

## Film detail and before the Blender shell loads (Ruling 538mi, 538mj item 5; MEASURED in the built page, seed 7)

Rough, preview and film detail read the same:

| Row | Meshes | Drawn | Flagged | Flagged and drawn |
|---|---|---|---|---|
| `bridge.shaft`, fires out | 6 | 2 | 3 | 0 |
| `bridge.shaft`, fires lit | 6 | 3 | 3 | 0 |
| `bridge.ledges-at-the-two-ends-of-the-bridge`, fires out and lit | 3 | 2 | 1 | 0 |
| `bridge_dust_motes`, fires out | 1 | 0 | 1 | 0 |
| `bridge_dust_motes`, fires lit | 1 | 1 | 1 | 1 |

At each detail, from all five eyes, `standinsInView()` names `bridge_dust_motes` and no mesh of the shaft or the ledges.

As a player has it (`mode=live`, rough detail), with the two shell files `bridge.glb` and `keyroom.glb` held back:

| State | Group `bridge_keyroom` | Shaft: drawn / flagged / flagged and drawn | Ledges: drawn / flagged / flagged and drawn |
|---|---|---|---|
| Shell held back | ready false | 0 / 6 / 0 | 0 / 3 / 0 |
| Shell let through | ready true | 2 / 3 / 0 | 2 / 1 / 0 |
| Shell refused (the download fails) | ready true, failed false | 5 / 6 / 5 | 3 / 3 / 3 |

- Before the shell has loaded nothing of the room is drawn: the room's group is hidden until it is ready (`src/scenes/blockoutCore.ts`, `replaceAreaEntry` sets `group.visible = false`; `prepareAndShowGroupTree` shows it after `blenderReady`), and the hall's far door leaf stays solid and shut until then.
- Finding, not built: when the shell files fail to download, the room shows its code-built shell (`src/world/bridge/index.ts:904-907`, "the unit stays as built in code"), reads ready, and the door opens. In that state 5 flagged shaft meshes and 3 flagged ledge meshes are drawn. Whether a failed download should hold the door shut is the lead's and the judge's ruling.
- Before the hold the page had already asked for `bridge_iron_chains_*` (the hall uses them), `manifest.json`, and `bridge_blade.glb` with its maps. Those were let through.

## Not put right here: the dust motes

`bridge_dust_motes` is drawn by code (`src/world/bridge/geometry.ts:1440`, the shared soft mote of `src/world/shared/softMotes.ts`) while a fire burns. It has no row in `parts/PARTS.json`, so the flag is on. The same holds by name for `keyroom_dust_motes`, `treasury_dust_motes`, `ramp_dust_motes` and `burial_dust_motes` (MEASURED: each was named by `standinsInView()` from the same eyes in my probe run at 1:52 PM). A ruling is asked from the lead: a part row as a code-drawn effect, or a card and a baked map as the Hall of Pillars and the Dig Camp have. Nothing was built for it.

## Tests (MEASURED)

- By folder, re-cut (`src/walk src/world/pillars src/world/smallLife src/scenes src/parts src/core src/perform src/world/mechanisms src/world/bridge src/world/bridge_keyroom src/world/keyroom src/hands src/capture`): 92 files, 543 of 543.
- Type check: 0 errors. Start gate: 14 PASS, 0 FAIL.
- `node tools/bridge-standin-rows.mjs --before-load` on the re-cut: ends with 0; its last line counts 2 rows with a flagged mesh drawn in the refused state (the finding above).
- The whole-repo run is off for this builder (lead, after 12:40 PM); the joiner runs it at merge.

## UNKNOWN

- The headset.
- Key Room's two tests that need `drawsNothing` were not run here: they are on Key Room's branch.
- The before-load and refused readings at preview and film detail (rough detail only).

## Re-stacked, Dec 21 about 3:50 PM MT

The stack under this candidate was re-cut after the joiner returned 494kr. This head now holds, in order:
join 494kq @ `94f4604b`, trough reach 494mc @ `05fa6c23`, the re-cut mirrors 494kr @ `15cd52e7`, and the
re-stacked small scorpions, gutter run, key message proof, fire race and mirror beam. It also holds the far
door hold 494ma @ `ea47447a`, because that one changes what the refused reading of this tool reads.

Changed here: one line of `tools/bridge-standin-rows.mjs` (its last line no longer says the room falls back to
its code-built shell). The table row "Shell refused" above and the finding under it are as measured before
494ma. MEASURED on this head, `node tools/bridge-standin-rows.mjs --tier rough --before-load --count-refused`:

| State | Group `bridge_keyroom` | Shaft: drawn / flagged / flagged and drawn | Ledges: drawn / flagged / flagged and drawn |
|---|---|---|---|
| Shell held back | ready false, failed false | 0 / 6 / 0 | 0 / 3 / 0 |
| Shell let through | ready true, failed false | 2 / 3 / 0 | 2 / 1 / 0 |
| Shell refused | ready false, failed true | 0 / 6 / 0 | 0 / 3 / 0 |

It ends with 0 with `--count-refused` on. `bridge_dust_motes` is still named by `standinsInView()` with the fires
lit (1 mesh, no part row yet): Ruling 538mi, the next job but one.

Tests on this head (MEASURED): by folder, now with escape, treasury, burial, gallery and ramp, 210 files, 1,095
of 1,095. Type check 0 errors. Start gate 14 PASS, 0 FAIL. The whole-repo run is the joiner's.
