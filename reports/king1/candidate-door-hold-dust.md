# Candidate: the door-hold cue's falling dust as a made card and a baked map (Ruling 538mi)

King 1's builder, Dec 21, 2026 (Mountain Time). Branch `candidate/door-hold-dust-made-538mi`, on my stack `764c4b48` (494mn, 494ms, 494mu, 494mw) with `join/candidate-494mi-494mj-494mk @ 504fd4c0` merged in (`e96a9272`, merge only).

Ruling 538mi: "a row is a visible stand-in when a flagged mesh is drawn in any state a player can reach".

## What was there

When a door is asked open and the rooms behind it have not downloaded (Ruling 538ml), the door stays shut and after 300 ms a cue shows at its lintel: a glow that breathes and 28 grains of dust falling. The grains were 28 points made in code (`door_hold_lintel_dust`, unit `world`): a flagged mesh, drawn. Report 71 read it at the far door of the Hall of Pillars: flagged and drawn 1, in live play, while the bridge section loads.

## What changed

- `public/assets/shared/door_hold/door_hold_dust_card.glb` (1,148 bytes, sha256 `bc626ca5…9a0a2`) and `door_hold_dust.png` (2,311 bytes, 64 by 64, sha256 `cea1f062…c8c03`): a round card 0.055 m wide and its baked soft dot. Written by the Entry Ramp's script, not changed: `python3 pipeline/ramp/build_dust_motes.py --out-dir public/assets/shared/door_hold --name door_hold_dust --radius 0.0114583`. No new pipeline file.
- `src/world/pillars/doorHoldDust.ts` (new, 106 lines): 28 made grains as one mesh `door_hold_lintel_dust_made`, part `pillars.door-hold-dust`, unit `pillars`. Each grain is put where the cue puts its point, every frame; the cue's own fall, seeds and timing are not changed. If either file is refused, nothing is handed over and the files are asked for again with the section rule's waits (`quietReAsk`, 494mu) until they load or the scene is gone.
- `parts/PARTS.json`: one new row, `pillars.door-hold-dust`. `ASSETS.md`: one new section.
- `src/world/pillars/doorHoldDust.test.ts` (new, 6 tests); `tools/door-hold-dust-made.mjs` (new, the page reading below).

Hook lines in `src/scenes/blockoutCore.ts` (+13, −1; Gallery Hall also edits this file for Ruling 538nr):

1. The import of `loadDoorHoldDustMade` and `DoorHoldDustMade`, after the import of `../world/pillars/spec`.
2. The field `private doorHoldDustMade: DoorHoldDustMade | null = null;` with one comment line, after `doorHoldDustSeeds`.
3. In `startPrefetchChain()`, after `this.prefetchChainStarted = true;`: one comment line and the call `loadDoorHoldDustMade((made) => { … }, () => this.disposed);` (6 lines).
4. In `updateDoorHoldCue`, where the cue is hidden: `this.doorHoldDustMade?.hide();`.
5. At the end of `updateDoorHoldCue`: `pts.visible = true;` became one comment line, `this.doorHoldDustMade?.show(arr);` and `pts.visible = !this.doorHoldDustMade;`.

The points made in code are kept as the flagged fallback: they are drawn only while the made card has not loaded. No light touched. No line of `src/walk`, `src/core` or `src/parts`. No other unit's row.

## MEASURED

`npx tsc --noEmit`: 0 errors. By-folder tests (the 19 folders of my standing run, 11:03 PM): 245 files, 1,309 of 1,309. `node tools/gate.mjs --start`: 14 PASS, 0 FAIL. The whole-repo run was not run (the joiner's).

Unit tests (`doorHoldDust.test.ts` 6, and the scene test `pillars-fardoor-hold-cue.test.ts`): with no file loaded the row `world / door_hold_lintel_dust` reads drawn 1, flagged and drawn 1; with the made grains handed over the row `pillars / pillars.door-hold-dust` reads drawn 1, flagged 0, and the points row reads drawn 0; each made grain sits at its point's place; cue and grains go when the section arrives.

Built page, live play, rough, emulated Quest 3 session, far door of the Hall of Pillars asked open by the test, `bridge.glb` refused so the door holds (`node tools/door-hold-dust-made.mjs`, 10:53 to 10:58 PM, 10 checks of 10; this line said 11 until 11:40 PM, a miscount of mine, the result line counted as a check):

| Arm and moment | Made grains: drawn / flagged and drawn | Points made in code: drawn / flagged and drawn | Flagged and drawn, units pillars and world | Askings for the two dust files |
|---|---|---|---|---|
| Served, door holding (walker held at z −52.80, hold 2,533 ms) | 1 / 0 | 0 / 0 | 0 | 0 refused, 2 served |
| Served, 5 s on | 1 / 0 | 0 / 0 | 0 | 0 refused, 2 served |
| Served, `bridge.glb` let through (section ready 135.5 s later) | 0 / 0 | 0 / 0 | 0 | — |
| Refused, door holding | no row | 1 / 1 | 1 | 24 refused, 0 served |
| Refused, asked for again | no row | 1 / 1 | 1 | 27 refused, 0 served |
| Refused, then served (30.4 s later) | 1 / 0 | 0 / 0 | 0 | 27 refused, 2 served |
| 5 s on | 1 / 0 | 0 / 0 | 0 | 27 refused, 2 served |

The assets: two runs of the script gave the same bytes. The map's bytes are the same as the Entry Ramp's dust map.

### The other four doors (Ruling 538ok item 4), added 11:40 PM on `candidate/door-hold-dust-doors-538ok`

`node tools/door-hold-dust-doors.mjs` (new; a tool only, no line of `src`): the same 10 checks at doors 1, 2, 4 and 5, built page, live play, rough, emulated Quest 3 session, 11:22 to 11:38 PM. At each door the code file of a room behind it is held back (a slow download, not a refusal) so that the section is not ready; the walker is put 0.15 m before the door and pushes at it. 40 checks of 40.

| Door (gate z, section held) | Held at / hold counted | Served: made grains drawn / flagged; points drawn | Section let through | Refused: points drawn / flagged | Dust files served again | Askings in the refused arm |
|---|---|---|---|---|---|---|
| 1 Tomb Entrance (12.0, `ramp_corridors`) | z 12.00 / 933 ms | 1 / 0; 0 | ready 85.7 s on; neither drawn; walker through to z 10.70 | 1 / 1 | made 1 / 0 after 7.9 s; points 0 | 14 refused, 2 served |
| 2 Pillars Hall Entry (−18.0, `pillars_treasury`) | z −18.00 / 933 ms | 1 / 0; 0 | ready 60.3 s on; neither drawn; through to z −19.30 | 1 / 1 | made 1 / 0 after 9.7 s; points 0 | 13 refused, 3 served |
| 4 Gallery South Door (−69.6, `gallery_hall`) | z −69.60 / 933 ms | 1 / 0; 0 | ready 174.5 s on; neither drawn; through to z −70.90 | 1 / 1 | made 1 / 0 after 9.6 s; points 0 | 13 refused, 2 served |
| 5 Burial Chamber Seal (−103.5, `burial`) | z −103.50 / 933 ms | 1 / 0; 0 | ready 57.4 s on; neither drawn; through to z −104.80 | 1 / 1 | made 1 / 0 after 6.1 s; points 0 | 15 refused, 2 served |

In the served arm the two dust files were asked once each (2 askings) at every door, and 5 s on nothing more was asked in either arm. At door 2 the refused arm counted 3 served askings, not 2; which file was asked twice is UNKNOWN.

Play note, not this candidate's and not changed: at these four doors the cue (word and dust) shows only while the walker pushes at the door. With the stick let go and the section still not ready, neither kind of grain was drawn (MEASURED at all four). At the hall's far door the cue stays while the walker stands in front of it.

## STATED

How a grain is drawn differs: it was a square point whose width on screen followed the view angle; it is a round soft card 0.055 m wide whose brightest point has the points' colour (0xd8bd8a), opacity 0.78, no depth write. No claim on its look; no picture opened.

The cue is one for all five doors (`DOOR_HOLD_SPECS`), so the made grains show at whichever door holds. The part's row sits under `pillars` because this builder made it.

## UNKNOWN

- A headset. Preview and film detail (read in rough only).
- Why a refused round counts an odd number of askings (27): not looked into.
