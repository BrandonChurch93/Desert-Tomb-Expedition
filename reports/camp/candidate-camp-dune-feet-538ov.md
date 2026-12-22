# Candidate: the walker stops at the dune feet and stays on level sand (ruling 538ov)

Branch `candidate/camp-dune-feet-538ov` (working branch `agent/camp-dune-feet-538ov`).
Base: `origin/join/candidate-494om-494on` @ `391318e22774b6ec24d21d0ef9a1c8758164d402` (the 55th join, the newest Judge-cleared tip when the piece was cut).
Code commit: `166c6bcce126dc5d15cd7f535b07d93ca90231fe`.
Builder: `/root/king6_mpfb_figure_builder`. Every figure is marked MEASURED (by me), STATED (by someone else) or UNKNOWN.
Everything here is the live step in node, or the emulated Quest 3 (iwer). None of it is a headset: a real headset stays UNKNOWN.

## The ruling (the lead's words)

"option (b). The walker stops at the dune feet and stays on level sand… Terms: 1. The edge follows the dune feet. 2. It never blocks the camp apron, the path corridor or the canyon gap. 3. Proof: the same 24-heading test, plus 0 places inside the walkable area where the drawn sand stands more than 0.05 m above the floor. 4. It is its own piece, after 538or, cut on the newest Judge-cleared tip. 5. No change to world/ or sound/cues.json."

## What was wrong on the base (MEASURED from the model by code, no picture opened)

- The first edge (494ok) kept the walker on the layout's slab, 64 m by 55 m. The slab's floor is level at -1.2. The drawn sand (`public/assets/camp/camp_sand_dunes.glb`, mended by the camp loader's own `healCampCanyonApproachSandCrease`, as the browser mends it) is not: of its 4,209 points 3,023 stand more than 0.05 m over the floor, the highest 1.988 m.
- On the base the walker walked through those dunes. With the final test on the old code: 958,234 of the places the old edge leaves alone (0.05 m grid) have drawn sand more than 0.05 m over the floor; 22 of 24 headings end on a dune.

## What it changes (MEASURED, numstat of the code commit)

- `src/world/camp/campDuneFeet.ts` +31 (new, mine): the level sand as a table. A cell of the model's grid (68 cells along the cliff by 60 out; 0.9412 m by 0.9167 m) is level when its four corners stand no more than `CAMP_DUNE_FEET_LEVEL_M = 0.05` over the floor; the model is flat between its points, so nowhere in a level cell does the sand stand higher. The table holds the level cells joined to the walk's start, one run to a row: 546 cells in 48 rows, 471.06 m2 of the slab's 3,520 m2. The browser cannot read the model before the first step, so the rows are written out; the test works them out again from the model and fails, printing the model's rows, if the two differ.
- `src/world/camp/campSandEdge.ts` +31 -15 (mine): `keepOnCampSand(x, z)` now gives a place on a dune or past the slab back as the nearest place of the level sand (it was: the nearest place 1.0 m inside the slab). The edge lies on the cell lines, with no margin. Behind the line of the cliff face a place is still given back as it came. `CAMP_SAND_EDGE_KEEP_M` is removed (only the old test read it).
- `src/world/camp/campSandEdge.test.ts` +379 -86 (mine): 14 tests (were 9).
- `src/walk/live-step.ts`: NOT touched. The two hook lines of 494ok stand as they are (ruling 538ot). No collider is added. No file of `world/`, `sound/`, `kit/`, `config/`, `tools/`, `src/core/`, `src/scenes/`, `src/hands/` or `src/perform/` is touched. `dropHeldLive` is not touched (the test calls it).
- It reads no wall clock and no random source (a test reads the two source files for them).

## The ruling's proof (MEASURED by the test, `npx vitest run src/world/camp/campSandEdge.test.ts`)

1. The same 24-heading test (from the start, W and Shift held 60 s on each of 24 headings, the drawn sand under him read at every tick): 24 end on level sand, 0 outside, 0 on a dune; the farthest 33.84 m from the start (base: 47.02 m); the drawn sand under him at any tick up to 0.050 m over the floor. No set-back.
2. Places inside the walkable area where the drawn sand stands more than 0.05 m above the floor: **0** of 188,687 places on a 0.05 m grid (471.72 m2; highest 0.050 m), and 0 of the 560 points of the model that lie in it. 15 of those places lie on the model's rim at the face line, where the model ends a hair inside the slab; they are read 5 mm in. 0 are off the model.
3. Term 2, never blocked: every place of the camp apron (5.8 m round [21.2, 52.8], the drawn sand's own apron: 10,551 places on a 0.1 m grid), of the path corridor (2.6 m either side of the gap's line, from the face to the apron: 15,582 places) and of the canyon gap (2.5 m wide, 3 m either side of the face: 6,120 places) is left as it came and is level: 0 moved.
4. The gap both ways on the live step: start to 1 m inside the gap in 824 frames (13.73 s), area 2, `front_canyon_entry`; back out to the camp's path 15 m from the gap in 358 frames (5.97 s) for 15.60 m.
5. Nothing outside the camp changes: behind the face line 38,848 places on a 1 m grid from -120 to 160, 0 changed; 99 path points of all areas, camp props and the door seal, 0 moved; 1,940 places on the camp's path and up to 1 m beside it, 0 moved.
6. At a foot: from the start on a run along the cliff he stands still at the foot 3.65 m on (drawn sand under him 0.038 m; 0.5 m further it is over 0.05 m); at 45 degrees he slides along it at 0.919 m in 0.5 s (run 2.6 m/s at 45 degrees = 0.919); S takes him off it at once; a headset head's own 4 m step onto the dune is held at the same foot.
7. The camp is closed: a flood from the start on a 0.25 m grid, each step kept as the live step keeps it, finds 7,187 places on level sand (449.19 m2), 1,475 in the canyon and the court, 0 outside or on a dune.

## Failing first, and after (MEASURED)

| Run | Result | Log under `out/work/restart_dec21/dunefeet/` |
| --- | --- | --- |
| The new test on the old code, as first written | 11 failed, 3 passed of 14, exit 1 | `dunefeet-before.log`, 1,238,865 bytes, sha256 1f176fb4c0ff1d3d7123e556358c2e3f225c0cff89a06d60b55a1808e5ca7603 |
| The test as committed, on the old code (see "worse" below) | 9 failed, 5 passed of 14, exit 1 | `dunefeet-before-final-text.log`, 1,236,578 bytes, sha256 0b46d0fe1900088b8aec4201647dc3035f7b4ca1275b0dc39d8ee9da44b589a9 |
| The test as committed, on the new code | 14 of 14, exit 0 | `dunefeet-after-final.log`, 10,991 bytes, sha256 b4155e066aa71a8b6fa84b4ddd91df7337c9866607de47cf6aaf64776cb4a2a7 |
| `npx tsc --noEmit -p .` | exit 0 | `tsc-538ov.log`, 7 bytes, sha256 19eaf43821a7660ec323a87c8457bf74823beb296c39f5e01aa8a683aa50f061 |
| `npm run build` (deleted after) | exit 0, dist code d7dc660b9064 | `build-538ov.log`, 1,025 bytes, sha256 ae06555931283f1fa202d723af5b47d6b7a5e844261a295763b1336075a5bce2 |
| `npx vitest run --maxWorkers=2` (the whole suite, after the build) | 324 files of 324, 1,835 tests of 1,835, exit 0, 632.22 s | `whole-538ov.log`, 702,044 bytes, sha256 d02d491ec0817e5f9142045c81f08bfcaa72390d62e2f89ee671089aa283a2cc |
| `node tools/emulator-walk.mjs` (the kit's) | every check passed, exit 0 | `emulator-walk-538ov.log`, 4,274 bytes, sha256 a8504561499032d7e3be63ded5221d208b4cc50e1da1ad76baed46367e6f8f17 |
| `node tools/emulator-hands.mjs` (the kit's, as on this base) | 69 of 70, exit 1: the same one line as on the base before this piece (the lamp press, mended by 494ox, not on this base) | `emulator-hands-538ov.log`, 27,414 bytes, sha256 8a08f20b8f7a0ec5ab288617d6ce9602dba7f9fae128037ab869f2294cb016d1 |
| The camp start to finish by touch, controllers (my local script, one waypoint moved, see "worse") | 46 of 46 checks, 8 of 8 mechanics, exit 0, 5,130 ticks | `xr-camp-touch-controller-538ov.log`, 9,745 bytes, sha256 ce1fa4cc53483fb4f24412feee7340ddb8eaeb346d74afe3774d25e92d290512 |
| The same, tracked hands | 46 of 46 checks, 8 of 8 mechanics, exit 0, 5,188 ticks | `xr-camp-touch-hand-538ov.log`, 9,736 bytes, sha256 32a1a81d4ba71d1751cc9338b16d0658274969a990894b1846f49274af9589ee |
| `node tools/first-download.mjs --runs 1`, this candidate | 13,556,521 bytes, 146 files, under the 15,000,000 cap, exit 0 | `first-download-538ov.log`, 123 bytes, sha256 03e40fed1a45e050d2b2e66209af93c0ecf2bab3fb8790f4e720becaa25bc2a7 |
| The same on the base `391318e2` | 13,555,877 bytes, 146 files, exit 0 | `first-download-base-391318e2.log`, 123 bytes, sha256 bb845456338dec58a29464c1745d3b8420811a01840c70d5fee6e8b0eadaef8d |

First-download bytes: +644 bytes (13,555,877 to 13,556,521), the same 146 files.
Merge-tree of the code commit with the newest join I could see, `join/candidate-494pd-494pe` @ `51c2ef23`: clean, exit 0 (MEASURED). Not run together with it.
The logs are local evidence (not on this branch). The tracked records under `tools/reports/phase-2/` that the kit's two tools rewrite were restored, not committed.

## What went worse, plainly

- **The walkable camp is much smaller, and tight round the start.** 449 m2 can be walked (the base: 3,315 m2). In front of the start there are 2.11 m to the nearest foot; on 7 of the 24 headings he ends less than 4 m from the start (2.17 m to 3.97 m). The camp's middle has 5.95 m to the nearest foot. This is what "stays on level sand" gives with this model; it is the ruling's choice, stated so the lead can weigh it.
- **A thing let go facing a dune lies on rising sand (known limit).** The desktop's let-go key puts a thing 0.75 m ahead of him. At a foot that place is past the edge: MEASURED in the test, the disc lies where the drawn sand stands 0.075 m over the floor, its own height y -1.120. It is still taken up again by the key. The old edge kept a 1.0 m margin for this; with a margin the edge would no longer follow the feet (term 1) and the corridor, 2.82 m either side, would narrow to 1.82 m, inside the 2.6 m that term 2 keeps open. `dropHeldLive` is not mine to change (ruling 538oe).
- **The edge is square-cornered.** It runs on the model's cell lines, so on the plan it steps in 0.94 m by 0.92 m stairs. He slides along a side and stops in an inner corner until he turns.
- **The failing log was first saved for an earlier text of the test.** After `dunefeet-before.log` I changed the test's own measuring, not what it asks: the height read of the drawn sand (a triangle with no area is skipped; the highest of the triangles at a place is kept; a place on a triangle's side counts as on it; the neighbour cells are counted in whole cells), places on the face line itself are counted on the edge's own side only, the corridor's first sample, the aim of the walk back out, and the walk back from the foot (toward the start for 0.5 s, not toward the camp's middle for 1 s, where a prop stood in the way). So I ran the test as committed on the old code as well, by putting the old `campSandEdge.ts` back for that one run: 9 failed, 5 passed. That run is a put-back after the fix, not a first run.
- **My local play-through script had a waypoint on a dune.** Its far place for the "far" pick-up line, [26.5, 46.0], is now past a foot: he stopped at [24.621, 47.316], 3.4 m from the torch, and both parts read 44 of 46 (logs kept as `…-old-waypoint.log`). I moved that one waypoint to the camp's own path ([20.33, 47.56]); then 46 of 46 in both parts. The kit's far distance of 4 m is still reachable in the camp, but not in every direction from the table.
- **A comment in a file I may not edit is now a little stale.** `src/walk/live-step.ts` line 222 says "he stops short of its three open sides". The code line is right; the words describe the old edge. For the file's owner.
- No stills were taken (the ruling asks for none; no picture was opened).

## The z-only split, re-probed on the new edge (ruling 538ox item 3; MEASURED, `zsplit-reprobe.log`, 588 bytes, sha256 082f0c70895d21231acdadaece82095393a9f91d3286e2fa9e20c4e8509b69ae)

- My three spots, [30.098, 10.961], [18.316, 22.026] and [24.002, 20.027]: none is reachable any more. Each stands on a dune (the edge gives them back 27.22 m, 11.22 m and 17.09 m away) and none is in the flood from the start.
- The split itself is still there, smaller: of the 449.57 m2 a walker can reach in front of the face line (0.05 m flood), 4.53 m2 still read an area other than 1. They lie beside the gap, x 4.60 to 9.15, z 26.60 to 28.55 (the lookup says area 2 for any z of 28.553 or less). One of the 24 headings ends there: heading 30 degrees, [7.79, 26.56], on camp sand, area 2, `front_canyon_entry`. That is the next piece's.
