# Candidate: the camp's sand reads as the dig camp at any z, by the line of the cliff face (ruling 538ox item 3)

Branch `candidate/camp-area-by-face-line-538ox` (working branch `agent/camp-area-by-face-line-538ox`).
Base: `origin/join/candidate-494pi` @ `dda6f9d3fb0a99c270a8ad366d6a19a407dfc723` (the newest join head when the piece was cut, 6:07 AM MT; the Judge's yes of 6:15 AM MT says this base is fine).
Code commits, in order: `1e563d08037b46c8a6a01c8341f9d736ca8667fd` (the test, failing first), `295bf12b816b0ace1e0e25c78c147c2af8d400ab` (the fix).
Builder: `/root/king6_mpfb_figure_builder`. Every figure is marked MEASURED (by me), STATED (by someone else) or UNKNOWN.
Everything here is the live step in node, the scripted walk, or the emulated Quest 3 (iwer). None of it is a headset: a real headset stays UNKNOWN.

## The ruling (the lead's words)

"3. The z-only split (camp sand reading as area 2, front_canyon_entry). Yours, as its own piece, after 538ov. Order inside the piece: write the failing test and save its failing log BEFORE any fix (no stash-after this time), then the smallest fix. You may edit your own line src/walk/live-states.ts:45. For src/scenes/colliders.ts:487-488 send the exact proposed lines to the Judge first and edit only on the Judge's yes. Say plainly which other areas' lookups the change can touch and show they read the same before and after (your probe at each area's doorway points, plus the full run, gate start and walk). After 538ov lands, re-probe your three spots on the new edge and state which are still reachable. State first-download bytes."

The Judge's yes (6:15 AM MT, STATED): "Approved exact diff: Add the 14 lines above `areaIdAtPosition` … Keep line 488 (`if (z > 28.553) return '1';`) unchanged; change line 489 only to `if (z > 0.0) return onCampSideOfCliffFace(x, z) ? '1' : '2';`; nothing below line 489 touched. Update your own `src/walk/live-states.ts:45` (`outOfCamp`) to `areaIdAtPosition(s.walker.x, s.walker.z) !== '1'`".

## The order kept (MEASURED)

1. The test written and run on the base with no fix in the tree: 6:12:03 AM MT, 3 failed, 4 passed of 7, exit 1. The log and the test's text saved then.
2. The test committed (`1e563d08`).
3. The exact lines mailed to the Judge, 6:13 AM MT. Nothing in `src/scenes/colliders.ts` edited before the yes of 6:15 AM MT.
4. The fix (`295bf12b`). The test was not changed after the fix was seen.

## What it changes (MEASURED, numstat `dda6f9d3..295bf12b`)

- `src/scenes/colliders.ts` +16 -1 (NOT my file; the Judge's yes). The 14 approved lines above `areaIdAtPosition` (`CAMP_SAND_SLAB`, `CAMP_FACE_TURN_RAD`, `CAMP_FACE_SIN`, `CAMP_FACE_COS`, `onCampSideOfCliffFace`), one blank line after them, and the one changed line: `if (z > 0.0) return onCampSideOfCliffFace(x, z) ? '1' : '2';`. No new import. The line `if (z > 28.553) return '1';` is as it was; nothing below the changed line is touched. The face is read from `world/layout.json` (Area 1's "Open sand" slab: centre [20.362, -1.35, 51.08], size [64, 0.3, 55], turned 35 degrees); its near side, 27.5 m out from the centre, passes through the canyon gap [4.589, 28.553].
- `src/walk/live-states.ts` +1 -1, line 45 (my own line, by 538ox): `outOfCamp` is `areaIdAtPosition(s.walker.x, s.walker.z) !== '1'` where it was `s.walker.z <= CAMP_LINE_Z`.
- `src/world/camp/campAreaByFaceLine.test.ts` +252 (new, mine): 7 tests.
- NOT touched: `src/walk/live-step.ts`, any other line of `src/walk/live-states.ts`, `src/core/*`, `src/hands/*`, `src/perform/*`, `world/`, `sound/`, `kit/`, `config/`, `tools/`. `dropHeldLive` is not touched.

## Which lookups the change can touch, said plainly

`areaIdAtPosition(x, z)` can now give a different answer only where **0 < z <= 28.553 and the place is on the camp's side of the face line**: there it gives `1` where it gave `2`. At z over 28.553 and at z of 0 or below the function runs the same lines it ran before, so areas 3, 4, 4a, 5, 6, 7 and 8 cannot read differently. The only two areas whose answers can move are 1 (dig camp) and 2 (canyon and tomb front), and only in the one direction 2 to 1.

Who reads 1 against 2 (MEASURED by search of `src/`): the walker's state `areaId` and the state table's `outOfCamp` (`src/walk/live-states.ts`), the camp's press words (`src/walk/press-words.ts:99`, mine), the sound events (`src/audio/soundEvents.ts` 61-68 and 367-371), and the record's target state. For a walker standing on the camp's sand east of the gap below z 28.553 these now read "camp" where they read "canyon".

Shown the same before and after (MEASURED, `npx vitest run src/world/camp/campAreaByFaceLine.test.ts`; the "before" is the same lookup by z alone, written out in the test):

| What | Before (base) | After |
| --- | --- | --- |
| 15 doorways of the layout, each read as its listed area | 15 of 15 | 15 of 15 |
| 161 path points, doorways, openings and box corners of the 10 areas | 0 differ from z alone | 0 differ from z alone |
| Grid 0.25 m over the whole plan, x and z from -120 to 160: 1,256,641 places | 1,256,641 read as by z alone | 1,194,951 read as by z alone; 61,690 read 1 where z alone read 2, every one in front of the face at z 28.553 or less; 0 read 2 where z alone read 1; 0 differ any other way; 0 differ at or below z 0 |
| The canyon and the court flooded from the bend [0, 22] with the tomb's door shut, 0.1 m grid: 8,854 places (88.54 m2) | 39 read 1 (z over 28.553, up to 0.644 m behind the face) | 39 read 1, the same 39 |
| Through the gap and back: 824 frames to 1 m inside the gap, 710 back to the table | area 2 `front_canyon_entry` at [4.93, 27.53]; area 1 `camp_arrival` at [23.87, 51.77] | the same |

## Failing first, and after (MEASURED)

| Run | Result | Log under `out/work/restart_dec21/zsplit/` |
| --- | --- | --- |
| The new test on the base, before any fix was written (6:12:03 AM MT) | 3 failed, 4 passed of 7, exit 1 (the 4 that passed are the guards of the other areas, true before as after) | `failing-first-dda6f9d3.log`, 8,334 bytes, sha256 0ee23d59c8bb8eeba608115acabf105660cf4d5bd01fd5e311bb69f374c6bd94; the test's text then: `campAreaByFaceLine.test.ts.failing-first.txt`, 15,897 bytes, sha256 5713d9d319710a68533b92a8bcce28152af34732a3a8632ad995e480361be5b4 |
| The test with the fix, and 3 neighbour files (`campSandEdge`, `live-states`, `press-words`) | 7 of 7; 4 files, 40 of 40, exit 0 | `after-fix-test.log`, 21,414 bytes, sha256 c463f62d15365128e41e29d4b794dc393132eebe27830d04e95bfb0f4e5ab1d6 |
| `npx tsc --noEmit -p .` | exit 0 | `tsc-fix.log`, 7 bytes (the exit line only) |
| `npm run build` (deleted after) | exit 0, dist code 2336461aa12d | `build-295bf12b.log`, 1,032 bytes, sha256 21c4511dd7cddc36429c8c8f56be538770bcc64780c3b0dbd534bd32a572fd40 |
| `npx vitest run --maxWorkers=2` (the whole suite, after the build) | 338 files of 338, 1,901 tests of 1,901, exit 0, 670.66 s | `suite-295bf12b.log`, 722,190 bytes, sha256 7fc27043415da18e2faf431d38e23ebfec174de9778ae3d5397bf5308992f890 |
| `node tools/gate.mjs --start`, this candidate | 14 PASS, 0 FAIL, 0 LOOK, 0 WARN, 1 NOTE, exit 0 | `gate-start-295bf12b.log`, 2,458 bytes, sha256 d14a1b8eb534d45bcdf5076b0798d4c9de0a035bf19e6add70bf325c78e1b6c3 |
| The same on the base `dda6f9d3` | 14 PASS, 0 FAIL, 0 LOOK, 0 WARN, 1 NOTE, exit 0 | `gate-start-base-dda6f9d3.log`, 2,458 bytes, sha256 967e715d1a5d77d88bd578eb9122ece76ad143bb3b63f14b2874b6983ccf1496 |
| `npm run walk` (the scripted walk), this candidate | 43 PASS lines, 0 FAIL, exit 0 | `walk-295bf12b.log`, 6,720 bytes, sha256 0b5c719b7f280b932d9881306dae4d4740b12299d66ac4f1c94d130a614d2dbf; its `report.json`: `walk-report-295bf12b.json`, 23,455 bytes, sha256 8cc5e04c892588978ca73565252a13e63688e886570225ad954f0b698e3637d6 |
| The same on the base `dda6f9d3` | 43 PASS lines, 0 FAIL, exit 0; the log and `report.json` are byte for byte the candidate's (the same two sha256) | `walk-base-dda6f9d3.log`, `walk-report-base-dda6f9d3.json` |
| `node tools/emulator-walk.mjs` (the kit's), this candidate | 20 checks, every one passed, exit 0; 212 session inputs sha256 49bd0f7d…1cda2e, end state sha256 f73c1af9…e5ba17, run twice the same | `emulator-walk-295bf12b.log`, 4,274 bytes, sha256 fd35fb2938a25b763fa02a780b2c3c74d308640c43b2bbc4eda4c9032dac9dc2 |
| The same on the base `dda6f9d3` | 20 checks, every one passed, exit 0; the same inputs sha256 and the same end state sha256 f73c1af9…e5ba17 | `emulator-walk-base-dda6f9d3.log`, 4,274 bytes, sha256 4c63fef3e5ea2e6eaee3eff8d3a29abaffa6b27f77f29a0dc083284b3cc7640f |
| `node tools/first-download.mjs --runs 1`, this candidate | 13,746,911 bytes, 149 files, under the 15,000,000 cap, exit 0 | `first-download-295bf12b.log`, 123 bytes, sha256 25b6b8cd89e55621960c9c4a55ee7bd188944ccd5590ddcc9c01d14d32b07dcd |
| The same on the base `dda6f9d3` | 13,746,647 bytes, 149 files, exit 0 | `first-download-base-dda6f9d3.log`, 123 bytes, sha256 8090e1366ca768f6ab68e1315082f2138bb7022a6142825e59135cfb3567f739 |

First-download bytes: +264 bytes (13,746,647 to 13,746,911), the same 149 files.
Merge-tree of `295bf12b` with the newest join I could see at 6:33 AM MT, `join/candidate-494pk` @ `67994181415562b74bc5a4b16d177131af87e3e9`: clean, exit 0, tree `814a18e3b5ed22c455b5ec78172adf8b6742e2d1` (MEASURED). Not run together with it.
The logs are local evidence (not on this branch). The tracked record `tools/reports/phase-2/emulator-walk.txt` that the kit's tool rewrites was restored, not committed. `dist` is deleted.

## What the test measures on the camp's side (MEASURED, node, the live step)

| What | Before (base) | After |
| --- | --- | --- |
| Every place a walker can come to from the start, in front of the face (flood, 0.05 m grid): 179,828 places, 449.57 m2 | 1,812 places (4.53 m2; x 4.60 to 9.15, z 26.60 to 28.55) read area 2 | 0 read an area other than 1 |
| From the start, W and Shift held 60 s on heading 30 degrees: ends [7.79, 26.56], 0.199 m in front of the face, 2.00 m below the z of the gap | area 2; states `camp_arrival` then `front_canyon_entry` | area 1; `camp_arrival` only |
| Through the gap's middle: where `front_canyon_entry` is written | [4.582, 28.543], 0.012 m behind the face | the same |
| Along the gap's east side (0.80 m from its middle) | [5.561, 28.546], 0.552 m IN FRONT of the face | [5.238, 28.085], 0.012 m behind the face |
| Along the gap's west side (0.80 m from its middle) | not printed in the failing log (the run stopped at the east side's check) | [3.604, 28.541], 0.575 m behind the face |

## The three spots of the 538ov report, on the new edge (MEASURED; reported with 538ov, said again here)

The three spots of the first probe, [30.1, 10.94], [18.31, 22] and [24, 20], which read area 2 `front_canyon_entry` then: since 538ov (494pg) none of the three can be reached; the sand's edge keeps the walker off them. What 538ov left reachable and reading area 2 was the 4.53 m2 beside the gap in the table above; with this candidate that is 0.

## What went worse, plainly

- **A strip behind the face on the gap's west side still reads the dig camp.** At z over 28.553 the old line is kept as the Judge approved it, so 0.39 m2 behind the face (the 39 places, x 3.35 to 4.50, z 28.60 to 29.10, up to 0.644 m behind) read area 1, before and after alike. A walker going in along the gap's west side has `front_canyon_entry` written 0.575 m behind the face, not at it. Mending it would mean changing line 488 too; I did not ask for that (the smallest fix).
- **`backInCamp` is still by z alone** (`src/walk/live-states.ts` line 51, `z > CAMP_LINE_Z + 2.0`; not my line, not touched). Going out of the canyon the camp's state comes back by z, not by the face.
- **Comments in `src/walk/live-states.ts` lines 24-27 are now stale**: they say the camp line is "z 28.553, the same as areaIdAtPosition has it". Not my lines, not touched.
- **The gap's own door point [4.589, 28.553] lies 0.059 mm behind the line** by the arithmetic and reads 2, as it did. A change of rounding in the layout's numbers could tip it.
- **Most of what changed cannot be stood on.** 61,690 grid places (about 3,856 m2 of the plan) change from 2 to 1; only 4.53 m2 of that can be reached. The rest is dune, cliff and off the model. Anything that asks the area of a place nobody stands on (a prop, a sound's place) in that region now gets 1; I found no such reader, by search, but did not prove there is none.
- **`src/scenes/colliders.ts` shows +16 -1**, not +14 -1: the 14 approved lines, one blank line after them, and the changed line.
- **The kit's emulator-walk record in the tree is not what the tool writes today**, on the base and on the candidate alike: the tracked record's end state sha256 is 435c8c75…e7250f, both runs here give f73c1af9…e5ba17. The cause is UNKNOWN to me (not measured); it is not this change, since the base gives the same. The record is left as tracked.
- **The suite took 670.66 s** against about 620 s before; not looked into.
- **No picture was taken or opened.** The proof is the lookup, the live step and the tools' lines.
- **A real headset is UNKNOWN.**
