# Candidate: "back in the camp" is said by the camp's cliff face, at any z, not by z alone (ruling 538pv item 2)

Branch `candidate/camp-back-in-camp-538pv` (working branch `agent/camp-back-in-camp-538pv`).
Base: `origin/join/candidate-494pl` @ `a26c783b0f52fe80313e743b287f775922ab5272` (the 69th merge, the newest audited head when the piece was cut, 7:29 AM MT).
Code commits, in order: `65a0a42c0b3648a5ae643bcd242b4221d3d37b0f` (the test, failing first), `068843ab057977f5cce5c3275e5c51d22d034a97` (the cure and the comment fix).
Builder: `/root/king6_mpfb_figure_builder`. Every figure is marked MEASURED (by me), STATED (by someone else) or UNKNOWN.
Everything here is the layout's numbers and the live step in node, the scripted walk, or the emulated Quest 3 (iwer). None of it is a headset: a real headset stays UNKNOWN.

## The ruling (the lead's words, 538pv item 2)

"`backInCamp` (`src/walk/live-states.ts:51`) still by z alone, and the stale comments at lines 24 to 27: measure first. Can `backInCamp` be true where `areaIdAtPosition` reads canyon, or false on reachable camp sand? Give the area in m2 and where. If the answer is above 0: failing test first, then the cure and the comment fix, as its own small candidate to the Judge; `src/walk/live-states.ts` is authorized under 538pv for that cure only. If it is 0: correct the comments only, same route."

## The measure, on the base (MEASURED, node)

`backInCamp` is what the three steps `return_to_camp_for_tools`, `return_to_camp_from_door` and `return_to_camp_for_missing_tool` ask for. The test asks those three steps themselves.

| Question | Answer on the base `a26c783b` |
| --- | --- |
| True where `areaIdAtPosition` reads an area other than 1 | 0 m2: 0 of 3,453,801 places, 0.1 m grid over the whole plan (x -60 to 90, z -130 to 100) |
| Reachable camp sand in front of the face (flood from the start, 0.05 m grid) | 179,828 places, 449.57 m2, every one area 1 |
| False on reachable camp sand | 6,256 places, 15.64 m2 (x 2.40 to 9.40, z 26.60 to 30.55), beside the canyon gap |
| ... of which more than 2 m in front of the face (wrong: past the return distance and still not counted back) | 1,901 places, 4.75 m2, east of the gap (x 5.35 to 9.40, z 28.10 to 30.55), the deepest 4.40 m in front of the face |
| ... the rest: the 2 m return band itself (meant) | 10.89 m2 |
| True less than 2 m in front of the face (counted back early) | 609 places, 1.52 m2, west of the gap (x 2.60 to 5.05, z 30.60 to 31.75) |

The answer is above 0, so: failing test first, then the cure.

## The order kept (MEASURED)

1. The test written and run on the base with no cure in the tree: 7:32:05 AM MT, 2 failed, 1 passed of 3, exit 1. The log and the test's text saved then. (One earlier run, `try1.log`, had a walk goal the dune feet keep the walker off; the goal was changed before the failing log was saved and before any cure.)
2. The test committed (`65a0a42c`).
3. The cure (`068843ab`). The test was not changed after the cure was seen (same sha256).

## What it changes (MEASURED, numstat `a26c783b..068843ab`)

- `src/walk/live-states.ts` +10 -5 (NOT my file; authorized by 538pv for this cure only).
  - `backInCamp` is now: not in the escape, and `areaIdAtPosition` reads 1, and the place is more than `LIVE_STATE_CAMP_RETURN_M` (2.0, unchanged) in front of the line of the cliff face. It was `z > 28.553 + 2.0`.
  - One import added: `CAMP_SAND_HALF_OUT_M` and `campSandLocal` from `src/world/camp/campSandEdge.ts` (mine; the same file `src/walk/live-step.ts` already reads the sand's edge from).
  - The comment over `LIVE_STATE_CAMP_RETURN_M` now says the line is the face, not z 28.553. The constant `CAMP_LINE_Z` and its comment ("the same as `areaIdAtPosition` has it") are removed: nothing reads it any more.
- `src/world/camp/campBackInCampByFaceLine.test.ts` +174 (new, mine): 3 tests.
- NOT touched: `src/walk/live-step.ts`, `src/scenes/colliders.ts`, any other line of `src/walk/live-states.ts`, `src/walk/live-states.test.ts`, `src/core/*`, `src/hands/*`, `src/perform/*`, `world/`, `kit/`, `config/`, `tools/`. `dropHeldLive` is not touched.

## Failing first, and after (MEASURED; logs under `out/work/restart_dec21/backincamp/`; the base's tool runs are those of my 538pa note, the same base head, under `out/work/restart_dec21/refused538pa/`)

| Run | Result | Log |
| --- | --- | --- |
| The new test on the base, before any cure was written (7:32:05 AM MT) | 2 failed, 1 passed of 3, exit 1 (the one that passed is the first row of the measure, true before as after) | `failing-first-a26c783b.log`, 4,487 bytes, sha256 ffcf4ca477675e170f549cba46f74dd20041dc5ed52abf9e68cff8bb2e6e350c; the test's text then and now: 11,027 bytes, sha256 ee8608ae883c1af38fd718816951f0811ba2f733f4080caf30504472c5dfe889 |
| The test with the cure, with `campAreaByFaceLine`, `campSandEdge` and all of `src/walk` | 3 of 3; 29 files, 326 of 326, exit 0 | `after-fix-test.log`, 29,112 bytes, sha256 eeb03914a9fe035606b2b6ae20b0a7d223f1185286b458c2394f64abd83cbc46 |
| `npx tsc --noEmit -p .` | exit 0 | `tsc-fix.log`, 7 bytes (the exit line only) |
| `npm run build` (deleted after) | exit 0, dist code 44f538c9a188 | `build-fix.log`, 1,032 bytes, sha256 36a09211aef51c2cadbd17fd367a8a068d50c41ec655fd3e8e3bcc2d3a8289dd |
| `npx vitest run --maxWorkers=2` (the whole suite, after the build) | 341 files of 341, 1,918 tests of 1,918, exit 0, 655.12 s | `suite-fix.log`, 720,456 bytes, sha256 b292bb133e6385010363f4a17ced73927cf48c18371e721ca7ba2bf1c881fe37 |
| `node tools/gate.mjs --start`, this candidate | 14 PASS, 0 FAIL, 0 LOOK, 0 WARN, 1 NOTE, exit 0 | `gate-start-068843ab.log`, 2,458 bytes, sha256 2fe403077613a5b053947a3025abc748238dff0fb52faf29e665e3aa0b7219bd |
| The same on the base `a26c783b` | 14 PASS, 0 FAIL, 0 LOOK, 0 WARN, 1 NOTE, exit 0 | `refused538pa/gate-start-base-a26c783b.log`, 2,458 bytes, sha256 f56389142c8648c80df92d2b2cb8ebfed8ac2649db388814b783ea4ae10b8d32 |
| `npm run walk` (the scripted walk), this candidate | 43 PASS lines, 0 FAIL, exit 0 | `walk-068843ab.log`, 6,720 bytes, sha256 0b5c719b7f280b932d9881306dae4d4740b12299d66ac4f1c94d130a614d2dbf; its `report.json`: `walk-report-068843ab.json`, 23,455 bytes, sha256 8cc5e04c892588978ca73565252a13e63688e886570225ad954f0b698e3637d6 |
| The same on the base `a26c783b` | 43 PASS lines, 0 FAIL, exit 0; the log and `report.json` are byte for byte the candidate's (the same two sha256) | `refused538pa/walk-base-a26c783b.log`, `refused538pa/walk-report-base-a26c783b.json` |
| `node tools/emulator-walk.mjs` (the kit's), this candidate | every check passed, exit 0; 212 session inputs sha256 49bd0f7d…1cda2e, end state sha256 f73c1af9…e5ba17 | `emulator-walk-068843ab.log`, 4,274 bytes, sha256 5cb631cdb76e0ab721882e5fd71ca501a257410a6862143b93d47c6c3e652ead |
| The same on the base `a26c783b` | every check passed, exit 0; the same inputs sha256 and the same end state sha256 | `refused538pa/emulator-walk-base-a26c783b.log`, 4,274 bytes, sha256 b96c4bc1093cf0709d09bf96f3299f8c662c395c86396715263b853b523236c6 |
| `node tools/first-download.mjs --runs 1`, this candidate | 13,747,796 bytes, 149 files, under the 15,000,000 cap, exit 0 | `first-download-068843ab.log`, 123 bytes, sha256 d78dcb8433fc4f560cbee9a5b3fb4578a9e63ee59384a77f2d2248cee5e9532e |
| The same on the base `a26c783b` | 13,747,795 bytes, 149 files, exit 0 | `refused538pa/first-download-base-a26c783b.log`, 123 bytes, sha256 8259ed2416bf098db5796fa534602c7f68d43ac860a15f02ea83f4f4e1e971da |

First-download bytes: +1 byte (13,747,795 to 13,747,796), the same 149 files.
Merge-tree of `068843ab` with the newest join I could see at 7:47 AM MT, `join/candidate-494pl` @ `a26c783b`: it is the base. Merge-tree with my other open candidate `candidate/camp-refused-files-538pa` @ `0bd78a5c`: clean, exit 0 (no file in common).
The logs are local evidence (not on this branch). The tracked record `tools/reports/phase-2/emulator-walk.txt` was restored, not committed (538pv item 4: not re-recorded). `dist` is deleted.

## What the test measures, before and after (MEASURED, node, the live step)

| What | Before (base) | After |
| --- | --- | --- |
| "Back in the camp" where the area is not 1, whole plan, 3,453,801 places | 0 | 0 |
| Reachable camp sand more than 2 m in front of the face (436.95 m2): not said on | 4.75 m2 | 0 |
| Reachable camp sand less than 2 m in front of the face (11.98 m2): said on | 1.52 m2 | 0 |
| Reachable camp sand where it is not said, in all | 15.64 m2 (x 2.40 to 9.40, z 26.60 to 30.55) | 12.30 m2 (x 2.40 to 8.75, z 26.60 to 31.75): the 2 m band in front of the face and nothing else |
| A walker goes in through the gap (`front_canyon_entry`), comes back out and walks east to [8.52, 29.52], 3.047 m in front of the face, highest z on the way 29.522 | stays `front_canyon_entry` while standing in area 1 | `camp_arrival` > `front_canyon_entry` > `camp_arrival` |

## What went worse, plainly

- **A shared walk file now reads one more thing from the camp's folder.** `src/walk/live-states.ts` imports `campSandLocal` and `CAMP_SAND_HALF_OUT_M` from `src/world/camp/campSandEdge.ts`. `src/scenes/colliders.ts` has the same face line of its own (private, 538ox item 3); I did not ask to export it, so the line is worked out in two places from the same layout slab. They agree on every one of the 179,828 reachable places (all read area 1).
- **Where a walker is counted back moves west of the gap too.** On 1.52 m2 he was counted back up to 2 m from the face by z and is now counted back a little later. The existing test of the to-and-fro (`src/walk/live-states.test.ts`, not edited) still holds; its line 143 still words the old rule ("z greater than 28.553 + 2.0") though the rule is now the face.
- **12.30 m2 of reachable camp sand still does not say "back in the camp"**: the 2 m band in front of the face. That is the band's purpose, and the builder's number 2.0 is unchanged.
- **The 0.39 m2 behind the face on the gap's west side that reads area 1** (accepted, 538pv item 3) cannot say "back in the camp": it is behind the face.
- **Only the three return steps read `backInCamp`** (MEASURED by search of `src/`). What follows from them is the state id `camp_arrival` being written at a different place; whatever reads the state id (sound events, press words) follows it. I did not go through those readers one by one; the whole suite, the scripted walk and the emulator walk read the same as the base.
- **The first run of the test had a walk goal the walker cannot reach** (`try1.log`); mended before the failing log was saved.
- **No picture was taken or opened.**
- **A real headset is UNKNOWN.**
