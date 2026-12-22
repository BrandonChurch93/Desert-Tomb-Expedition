# Candidate: the walker is kept on the dig camp's drawn sand (hand-driven play)

Branch `candidate/camp-sand-edge` (working branch `agent/camp-sand-edge`).
Base: `origin/join/candidate-494my @ 82efe2b8a44676f80e69f050584279da841fbba5` (the newest join at the cut).
Builder: `/root/king6_mpfb_figure_builder`. Every figure is marked MEASURED, STATED or UNKNOWN.
Standing order of the restart brief (Dec 21, 2026): "Game and mechanics first … Build what is missing."

## What was missing (MEASURED on the base, live step in node, no headset)

The camp had no outer edge. `world/layout.json` draws the camp's floor as one slab, "Open sand from the cliff out
past the camp", 64 m along the cliff and 55 m out from it, turned 35 degrees. The cliffs stand along its near side
with the 2.5 m canyon gap between them (in the slab's own frame the gap lies at along 0.000, out -27.500). Nothing
stood at its two ends and its far side, and `floorHeightAt` gives -1.2 everywhere with z >= 7.

From the start `[25.556, 55.011]` with W and Shift held for 60 s, the walker ran up to 156 m on a straight line,
round the ends of the cliffs and on outside the tomb's walls. The area and the state ids follow his place alone
there: heading 0 degrees ended at `[32.02, -91.89]`, area 7, `gallery_approaching`, no set-back; one heading reached
`gallery_scorpion_fight`. A person on the keys or on a headset's stick could pass the whole tomb by.

## What it changes (MEASURED, numstat of the one code commit)

- `src/world/camp/campSandEdge.ts` +58 (new, mine): `keepOnCampSand(x, z)`. It reads the slab from
  `world/layout.json` through `LAYOUT_AREAS` (read, not written) and gives a step past one of the slab's three open
  sides back as the nearest place `CAMP_SAND_EDGE_KEEP_M = 1.0` m inside it (my number: the desktop's let-go key puts
  a thing 0.75 m ahead, so a thing let go at the edge still lies on the drawn sand). A place behind the line of the
  cliff face comes back as it came: the canyon and the tomb keep their own walls.
- `src/walk/live-step.ts` +2 (shared file, hook lines): the import (line 10, above the camp map's import, two lines clear of the
  import 494og adds), and the first line of `moveTo`:
  `[x, z] = keepOnCampSand(x, z);`. `moveTo` is the one path of the keys' step and of a headset head's own step.
- `src/world/camp/campSandEdge.test.ts` +254 (new, mine): 9 tests.

No collider is added (the list stays as it was), and no file of `kit/`, `config/`, `world/`, `tools/`, `src/core/`,
`src/perform/` or `src/hands/` is touched. `dropHeldLive` is not touched (the test calls it). The scripted walk does
not go through `moveTo` of the live step and none of its points moves: all path points of all areas, the camp's
props and the door seal are given back as they came (99 places, MEASURED by the test).

## Failing first, and after (MEASURED)

- Before the two hook lines: 4 failed, 5 passed of 9, exit 1 (`sandedge-before.log`, 6,737 bytes, sha256
  3158c68d2c6e889ff6d57f96307ac93cd5e69619f18d7e17c1a8cdd6483bdeda). The four: the 24 headings
  (`heading 0: expected [ '1', '2' ] to include '7'`), the slide along the far side, the head's step, the let-go.
- After: 9 of 9, exit 0 (`sandedge-after.log`, 6,464 bytes, sha256
  53cbde507896ea246fb0b16fa65cab244810c58b4e3df442dc61583c92a5dbff).

After, by the test's own lines:
- 24 headings, 60 s on a run each: 24 end on the sand, 0 outside; the farthest 47.02 m from the start (was 156 m).
- Slides along the far side at the part of his speed that lies along it (1.84 m in a second at 45 degrees), stands
  still in the corner, backs out with S at once, and runs back toward the camp at full speed (13.00 m in 5 s).
- A headset head's own step 4.3 m past the left end: he stands 1.0 m inside it.
- The way to the canyon is as before: start to 1 m inside the gap in 13.73 s, area 2, `front_canyon_entry`.
- A thing let go with the key at the far side lies 0.25 m inside the slab's edge, 0.75 m from him, and the key takes
  it up again.
- Flood from the start on a 0.25 m grid, each step kept as the live step keeps it: 53,045 places on the sand
  (3,315 m2), 1,475 in the canyon and the court, 0 outside. (This one test passes before the hook too: it proves the
  rule closes the camp, the others prove the live step has the rule.)

| Gate | Result | Log under `out/work/restart_dec21/sandedge/` |
| --- | --- | --- |
| `npx tsc --noEmit -p .` | exit 0 | `tsc-sandedge.log`, 7 bytes, sha256 19eaf43821a7660ec323a87c8457bf74823beb296c39f5e01aa8a683aa50f061 |
| `npm run build` (deleted after) | exit 0 | `build-sandedge.log`, 1,032 bytes, sha256 0e397d1165649bf737095c1b17fb9bc3d8e4d84f3e757b9d15225b75ee6aa7f6 |
| `npx vitest run --maxWorkers=2` (the whole suite) | 316 files, 1,791 tests, all passed, exit 0, 606.36 s | `full-2workers-sandedge.log`, 688,720 bytes, sha256 3bdf34fc5cd06aedce54c74dc6c966a3f1c31a98e69047b11ce308ea826efb42 |
| After the import line was moved (below): tsc, then `campSandEdge.test.ts` and `src/walk/live-states.test.ts` | exit 0; 2 files, 19 tests, exit 0 | `sandedge-final.log`, 9,991 bytes, sha256 f0527df57495a93580a74693aa8730b8b07ccfa2226375cb53c4ace4301c6c36 |

Worse, plainly: the whole suite ran with the import one line lower in `src/walk/live-step.ts` (below the camp
crates' import). There it would have met the import 494og adds at the same place, so I moved it up by two lines
after the run. Only tsc and the two test files above were run again on the commit as it stands; the whole suite was
not run a second time.

Merge-tree of the code commit with 494og `75fc440a`, 494oh `073b89ba` and 494oi `a535a446`: clean, no conflict
(MEASURED). Not run together with them.

The logs are local evidence (not on this branch).

## What it does not do, plainly

- **The drawn sand is not level, and the walker's floor is** (MEASURED by code from
  `public/assets/camp/camp_sand_dunes.glb`, 1,085 vertices, no picture opened): 756 vertices stand more than 0.05 m
  over the walker's floor of -1.2, 260 more than 1.0 m, 32 more than his eye height of 1.65 m; the highest 1.99 m.
  The nearest such vertex is 7.83 m from the camp's middle `[21.2, 52.8]`. On the slab outside the camp's apron and
  the corridor to the gap he walks through the drawn dunes. This piece does not change that. It is the next piece.
- On the camp's own sand east of the gap, wherever z <= 28.553 (the cliff face runs at 35 degrees), the walker reads
  area 2 and `front_canyon_entry` (MEASURED: `[30.10, 10.94]`, 26 m from the gap). `areaIdAtPosition` and
  `src/walk/live-states.ts` split camp from canyon by z alone. Not mine; not touched; no tomb state fires from there.
- What the slab's edge looks like from 1 m inside it is UNKNOWN (no picture opened, no look work).
- A real headset: UNKNOWN. The emulator was not run on this branch.
- `engine.placeWalkerInSession` (a test's own call) and the scripted walk can still put a walker anywhere.
