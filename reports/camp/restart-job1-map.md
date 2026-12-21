# Restart Dec 21, job 1: the camp's map as a loose thing

Agent: king6_mpfb_figure_builder. Unit `camp`, area 1. Base: `origin/main` at `c51b3389`. Branch: `agent/camp-restart-dec21`.
Every figure is MEASURED by the tests named here unless marked otherwise. Code evidence, not a picture.

## What the kit asks
- kit/02-SUBJECT.md: "Reads the map | A hand | The map can be picked up from the table"; "Read at the table. A loose thing that can be picked up."
- kit/09-QA-GAUNTLET.md item 11: the map can be picked up, dropped and left; it gets no message; it is not needed to finish.

## State of the unit
The map mechanic is **staging in code**. It works in ordinary play only with the wiring patch in the tree. On this branch as committed, and on main, a press at the table still answers `none`.

## What is on the branch (inside `src/world/camp/`)
- `campMap.ts`: the rules. Where the map is (`table`, `main_hand`, `other_hand`, `ground`, `out_of_reach`), who wins a press (the nearest thing, as among the tools: 3.2 m in plan for the desktop, 0.35 m from the sheet for a tracked hand), which hand takes it (an empty one; else the thing in a hand goes to its riding place; else the map stays), how it is carried, and where it lands when let go (the desktop: 0.75 m ahead, or back in its place when he stands within 1.6 m of the table and faces it; a tracked hand: under the hand, on the table when the hand is over it; moved out of a solid; out of reach down the bridge shaft). The first take sets `campMapRead`.
- `mapSheet.ts`: parts the flat sheet from the two rolled maps it is merged with (one mesh in `camp_hero.glb` and one in the staged mesh).
- `index.ts`: the camp unit has `setMap(location, position, yaw)`; the sheet is its own mesh (`camp_map_sheet` staged; `camp_parchment_map_hero` keeps the sheet when the drawn model loads, the rolled maps become `camp_rolled_maps_hero`).
- `spec.ts`: `CAMP_MAP_REST` (23.926, -0.442, 52.515), the sheet's centre read from the model.
- `campMap.test.ts`: 10 tests; 3 of them are the ordinary-play walk and run only with the patch in.

## What is offered as a patch (outside my paths, not committed)
`reports/camp/restart-job1-map-wiring.patch`: 107 lines, 5695 bytes, sha256 `c9aa2c147fcaea3c70866a519f5845bf485b68da3bda1fd4177f39972557cafa`; 33 lines added, none removed; `git apply --check` exit 0 on this branch.
- `src/scenes/mechanisms.ts` (+9): `campMapLocation`, `campMapPosition`, `campMapYaw` in `MechanismState`, their start values, the copy in `cloneMechanismState`.
- `src/walk/live-step.ts` (+21): the map joins the press in `interactLive` (an unlit torch in hand at the lamp is lit first), goes first in `dropHeldLive`, and is carried once a tick in `stepLiveTicks`.
- `src/scenes/blockout.ts` (+3): `syncFromMechanisms` tells the camp unit where the map is.

## Ordinary play with the patch in (fresh walk from the start, the live step's own inputs, press and let-go only)
- Walked from the start to the state table's reading place in 96 ticks; press: `pickup_map`; `campMapRead` true; map in the main hand; the three tools still in the crate.
- Carried to (27.446, 56.938); let go: `drop`; it lies at (27.936, -1.190, 57.505). Messages 2 s after: the three "Take ..." messages of the tools, the same word for word as for a twin walker who never touched the map. No message about the map.
- Left there: three presses at the crate `pickup` x3, press at the lamp `light_torch`; walked 17.470 m from the map and stood a minute: messages `[]`, the map still on the ground where it was let go.
- With the tools taken first: at the table the first press is `light_torch`, the second `pickup_map` (pry bar to the belt, torch stays in the other hand); facing the table, let go: `place_on_table`, back in its own place; it can be taken again.
- A tracked hand: a use alone takes nothing; a press at the sheet takes it into that hand; let go under the hand on the floor.
- Not needed to finish: no gate reads it (`ALL_TOOL_IDS` has no map; the door seal and transition checks take the tools only). STATED from reading the code, not walked to the end.

## Gates
| Gate | Tree | Result |
|---|---|---|
| `npx tsc --noEmit -p .` | patch in | exit 0 |
| `npx vitest run src` | patch in | exit 0; 87 files, 567 tests |
| `npx tsc --noEmit -p .` | as committed | exit 0 |
| `npx vitest run src/world/camp/ordinaryPlay.test.ts src/world/camp/campMap.test.ts` | as committed | exit 0; 8 pass, 3 skipped (prints NOT WIRED) |
The whole `npx vitest run` and the build were not run.

## What went worse, plainly
1. The test I pushed at `5ec8a115` (`ordinaryPlay.test.ts`) had a type error (TS2339, a field that does not exist); vitest does not type-check, and I had not run tsc on it. Fixed in this commit.
2. The mechanic is not in the game until the 33 lines are applied by whoever may edit `src/walk` and `src/scenes`.
3. In a tracked hand the map rides at a fixed place ahead of the walker (0.5 m ahead, 0.18 m to the hand's side, 0.45 m under the eye), not on the hand model. On the desktop, looking level, only its far edge is in view (UNKNOWN until seen; worked out from the 50 degree view, not looked at).
4. No browser, headset or picture proof. The drawn-model branch of `setMap` (after `camp_hero.glb` loads) has run in no test; only the parting of its sheet has (116 triangles = 12 sheet + 104 rest).
5. Found, not changed: six names in `REPLACED_STANDIN_NAMES` (`index.ts`) match no staged mesh (`camp_map_parchment`, `camp_map_table_wood`, `camp_tent_poles`, `camp_tent_ropes`, `camp_crates_wood`, `camp_crate_straw`), so those staged meshes stay shown under the drawn model. I hide only the staged flat sheet when the drawn one takes over, so one map leaves the table and not two. This matters for job 2 (a lid that opens must open in both).
6. What the map's drawing shows is still not settled (kit); nothing was drawn on it.
