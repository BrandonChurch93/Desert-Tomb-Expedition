# Candidate: small scorpions in the Hall of Pillars (4) and the Blade Bridge room (5)

Branch `candidate/pillars-bridge-small-scorpions-494kc`. King 1's builder, Dec 21, 2026, Mountain Time.
Lead order 12:30 PM item 4 and the order after 12:40 PM item 6(a).

## What it stacks on

- `origin/join/candidate-494kc @ d4721a34` (merge of record).
- `candidate/pillars-mirrors-hand-play-494kc @ 943b5e15` (my mirrors candidate, in the judge's order).
- `candidate/treasury-ordinary-play-mechanics-494kc @ 696ee4d3` (Treasury's candidate), merged in at `2c0c99a2`
  because 494kc alone has no `computeSmallCreaturePose`. The merge was clean (MEASURED: no conflict).

It can go in only after those two.

## What the walk state table asks

`src/walk/STATE-TABLE.md` line 146: "small scorpions (`pillars`) scatter away from walker's light".
Line 209: "Small scorpions (`bridge`): scatter away from walker's light". So the rows are required (MEASURED by reading).

## What is built

- 4 small scorpions on the hall floor, 3 in the bridge room (2 near ledge, 1 far ledge). Places are measured from
  `world/layout.json` by code: each home is open floor, each dark place is inside one solid (trough block, basin,
  wall, fire bowl), none on the walker's centre line, none over the shaft.
- They run when the walker's burning torch, in a hand or riding, comes within 3.5 m in the same room (my starting
  value, STATED). They also run from the room's own fire: the hall's trough fire as it passes each one, the basin on
  the near ledge, the far bowls on the far ledge. Once run they stay in the dark; no set-back brings them back.
- Treasury's functions are used, not copied: `computeSmallCreaturePose` and `SmallCreatureSpec` are imported from
  `src/world/treasury/spec.ts`; the scorpion file and its 3 maps are Treasury's (0 new asset bytes, MEASURED: no file
  added under `public/`). Treasury's own loader is tied to Treasury's list and one scatter time, so the room loader
  is a new file that takes a room's list; Treasury's files are not edited.

## Files

New: `src/world/smallLife/scatter.ts` (pure rules), `src/world/smallLife/roomScorpions.ts` (drawing, 1 instanced mesh
per room), `src/world/smallLife/smallScorpions.test.ts`.
Own area: `src/world/pillars/spec.ts`, `src/world/pillars/index.ts`, `src/world/bridge/spec.ts`,
`src/world/bridge/index.ts`, `src/walk/hand-play-areas456.test.ts`.

## Hook lines in shared files (all mine, minimal)

- `src/scenes/mechanisms.ts`: 34-35 and 55-56 (two fields, one flag per scorpion), 391-392 (start values),
  467-468 (copy). Escape's block (553-640 before this change) is not touched.
- `src/walk/simulation.ts`: 50 (import), 384-386 (one call each tick, after Treasury's lines).
- `src/scenes/blockoutCore.ts`: 41 (import), 2732 (hall), 2764 (bridge room).
- `src/parts/register.ts`: 198-199 (two mesh names to part `treasury.small-scorpions`).

## Tests (MEASURED, by folder, not the whole repo)

- `src/world/smallLife`: 15 of 15.
- `src/walk/hand-play-areas456.test.ts`: 29 of 29 (4 new: hall with troughs unlit, hall with trough fire, bridge
  room with basin, bridge room without basin through a fall and the crossing). All by live steps and presses.
- Folders `src/walk`, `src/world/pillars*`, `src/world/bridge`, `src/perform`, `src/scenes`, `src/world/smallLife`,
  `src/world/treasury`, `src/parts`: 66 files, 368 tests, all green. One Treasury wall-clock test
  (`textureTicks.test.ts`, 61 ms against a 50 ms limit) was red in the first run while the machine was overloaded
  and green 5 of 5 when run again.
- `src/core`, `src/hands`: 34 files, 177 of 177.
- `npx tsc --noEmit`: 0 errors. `node tools/gate.mjs --start`: 14 PASS, 0 FAIL.

## Not checked

- The drawn result in a browser: UNKNOWN. Draw calls rise by 1 per room and textures by 3 per room when the room is
  loaded (STATED from the code, not measured in a browser).
- On the scripted performer's path the scorpions run from the room fires only; the torch rule runs on the live tick.
- Sounds: wait for the sound pass.
