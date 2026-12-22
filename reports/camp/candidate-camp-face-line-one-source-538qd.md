# Candidate: one source for the line of the dig camp's cliff face (ruling 538qd item 3d)

Branch `candidate/camp-face-line-one-source-538qd` (working branch `agent/camp-face-line-one-source-538qd`).
Base: `origin/join/candidate-494pq` @ `8490de1bcb437d2f17bf7921143c47b051f87dec` (the 74th merge, the newest join I had been told of when the piece was cut, 9:26 AM MT Dec 22, 2026).
Code commits, in order: `d650d46e32af759424eb5c6a536f125f61f30cd5` (the test, failing first), `74ccc666d759400b87fc40fd8e78a65f69621f76` (the change and the wording).
Builder: `/root/king6_mpfb_figure_builder`. Every figure is marked MEASURED (by me), STATED (by someone else) or UNKNOWN.
Everything here is the layout's numbers and the live step in node, the scripted walk, or the emulated Quest 3 (iwer). None of it is a headset: a real headset stays UNKNOWN. No picture was taken or opened.

## The ruling (the lead's words, 538qd item 3d)

"Then, as one small candidate: one source for the face line. `colliders.ts` reads it from your `campSandEdge.ts` in place of its private copy (this ruling lets you edit `colliders.ts` for that only), with a test that fails if the two ever differ; and fix the wording at `src/walk/live-states.test.ts` line 143 (wording only, no assertion changed). King 1 will touch `colliders.ts` line 280 for the blade swing; keep your change to the face-line lines so the two merge cleanly."

## What it changes (MEASURED, numstat `8490de1b..74ccc666`)

- `src/world/camp/campSandEdge.ts` +15 -2 (mine).
  - New export `onCampSideOfCliffFace(x, z)`: `campSandLocal(x, z)[1] >= -CAMP_SAND_HALF_OUT_M`. The same comparison `keepOnCampSand` already made in this file.
  - The file now reads `world/layout.json` itself and no longer reads `LAYOUT_AREAS` from `src/scenes/colliders.ts`. Reason: colliders.ts now reads this file, and this file works at load time (it finds the slab when it is first read), so reading colliders.ts back would make a ring of two files. The slab is found by the same rule as before (area `1`, the solid whose name begins "Open sand").
- `src/scenes/colliders.ts` +5 -14 (NOT my file; 538qd item 3d lets me edit it for this only).
  - One import added after the three that were there: `onCampSideOfCliffFace` from `../world/camp/campSandEdge`.
  - The private copy is removed: `CAMP_SAND_SLAB`, `CAMP_FACE_TURN_RAD`, `CAMP_FACE_SIN`, `CAMP_FACE_COS` and the private `onCampSideOfCliffFace`. The comment over them stays, reworded to say where the line now lives.
  - `areaIdAtPosition` is not edited: its line `if (z > 0.0) return onCampSideOfCliffFace(x, z) ? '1' : '2';` now calls the camp's function.
  - Nothing else in the file. The blade lines (`BRONZE_BLADE_NAME`, `BLADE_CHAIN_LENGTH_M`, 279 and 280 on the base) are not touched; they move down by one line because of the import.
- `src/walk/live-states.test.ts` +4 -1 (shared; wording only, as ruled). The comment before the to-and-fro now says "the line of the cliff face" in place of "the line ... inside the camp", and a three-line comment over the assertion `expect(s.walker.z).toBeGreaterThan(28.553 + LIVE_STATE_CAMP_RETURN_M)` says the rule is the face line, that this z is true of this one place and stays as written, and which test holds the rule. No assertion is changed, added or removed (MEASURED: the diff of that file has comment lines only).
- `src/world/camp/campFaceLineOneSource.test.ts` +112 (new, mine): 5 tests.
- NOT touched: `src/walk/live-states.ts`, `src/walk/live-step.ts`, any other line of `colliders.ts`, `src/core/*`, `src/hands/*`, `src/perform/*`, `world/`, `kit/`, `config/`, `tools/`. `dropHeldLive` is not touched.

The arithmetic is the same, operation for operation: the removed copy computed `(x - cx) * sin + (z - cz) * cos >= -size_z / 2` from the same slab, and `campSandLocal` computes `dx * SIN + dz * COS` with `CAMP_SAND_HALF_OUT_M = size_z / 2`.

## The test (5 tests; MEASURED)

| Test | On the base | With the change |
| --- | --- | --- |
| campSandEdge.ts gives the line as one function, the side its own keeping goes by (187,101 places, and the line itself) | FAILS: no such function | passes, 0 differ |
| colliders.ts reads the line from campSandEdge.ts and keeps no copy (its own text, comments taken out: the import is there; no function of that name made there; no "Open sand" lookup; no `CAMP_FACE_` or `CAMP_SAND_SLAB`) | FAILS | passes |
| campSandEdge.ts does not read colliders.ts back (no ring) | FAILS | passes |
| live-states.ts reads the same file and looks up no slab of its own | passes | passes |
| `areaIdAtPosition` against the line at every place: 2,240,700 places on a 0.05 m grid (x -60 to 100, z 0.05 to 35) and 44,800 on the line or within 1 mm of it (1 nm, 1 um and 1 mm to either side) | passes: 0 differ; 1,305,251 read the camp, 980,249 the canyon | passes: 0 differ; the same two counts |

The last row is the one that fails if the two ever differ in what they answer; the second row is the one that fails if a second copy is written back.

## Failing first, and after (MEASURED; logs under `out/work/restart_dec21/faceline/`)

| Run | Result | Log |
| --- | --- | --- |
| The new test on the base, before any change was in the tree (9:26:10 AM MT) | 3 failed, 2 passed of 5, exit 1 | `failing-first-8490de1b.log`, 25,932 bytes, sha256 86ade6240d7a6b0da992268c6ce94e5d272dc72bf6ea69c3d0190a51a773eb07; the test's text then and now: 6,181 bytes, sha256 147f9788fac1ac453f8b9b64a16f54f891a7c0d04eb6c22e5e3a13fe892f7641 (not changed after the change was seen) |
| `npx tsc --noEmit -p .`, the test alone on the base, and with the change | exit 0, exit 0 | `tsc-test.log`, `tsc-fix.log`, 7 bytes each |
| The test with the change, with `campSandEdge`, `campAreaByFaceLine`, `campBackInCampByFaceLine`, all of `src/walk` and the colliders tests of `src/scenes` | 5 of 5; 30 files, 334 of 334, exit 0 | `after-fix-test.log`, 29,689 bytes, sha256 93815b016a3641ff050bf529566467379bf2c6837cdd09c18959c01aa4e91c60 |
| `npm run build` (deleted after) | exit 0, dist code 4ef3b0ba2ced (base: d4521980faf8) | `build-fix.log`, 1,032 bytes, sha256 7518b4ea549c2830189ab833406157414371d0b29f2910b43b8400a0b37af6ae |
| `npx vitest run --maxWorkers=1` (the whole suite, after the build; one worker by the lead's machine note 538qi) | 353 files of 353, 1,979 tests of 1,979, exit 0, 1,199.93 s | `suite-fix.log`, 843,641 bytes, sha256 cfab44b55c5217dc623a23a61be8f327a111fd672a80e23d67ab22213346054a |
| `node tools/gate.mjs --start`, this candidate | 14 PASS, 0 FAIL, 0 LOOK, 0 WARN, 1 NOTE, exit 0 | `gate-start-74ccc666.log`, 2,458 bytes, sha256 e570b465e8921b9fabb867f87eb73550fe0aaea168a4fc6895f6d43b0f3e1c46 |
| The same on the base `8490de1b` | 14 PASS, 0 FAIL, 0 LOOK, 0 WARN, 1 NOTE, exit 0 | `gate-start-base-8490de1b.log`, 2,458 bytes, sha256 07d0ef13622afa0d7e66ec4deed17ba3ba2b82372b1f895a3926516aec1e918b |
| `npm run walk` (the scripted walk), this candidate | 43 PASS lines, 0 FAIL, exit 0 | `walk-74ccc666.log`, 6,720 bytes, sha256 0b5c719b7f280b932d9881306dae4d4740b12299d66ac4f1c94d130a614d2dbf; its `report.json`: `walk-report-74ccc666.json`, 23,455 bytes, sha256 8cc5e04c892588978ca73565252a13e63688e886570225ad954f0b698e3637d6 |
| The same on the base `8490de1b` | 43 PASS lines, 0 FAIL, exit 0; the log and `report.json` are byte for byte the candidate's (the same two sha256) | `walk-base-8490de1b.log`, `walk-report-base-8490de1b.json` |
| `node tools/emulator-walk.mjs` (the kit's), this candidate | every check passed, exit 0; 212 session inputs sha256 49bd0f7d…1cda2e, end state sha256 f73c1af9…e5ba17 | `emulator-walk-74ccc666.log`, 4,274 bytes, sha256 60935e8423748571ebb44f0d93526aa1d6deb23609aa65e989cc214373ffb4ce |
| The same on the base `8490de1b` | every check passed, exit 0; the same inputs sha256 and the same end state sha256 | `emulator-walk-base-8490de1b.log`, 4,274 bytes, sha256 c2542088bd08b61da8c7bf0a5c05e7279559964c40038decdbdce50d362cdce7 |
| `node tools/first-download.mjs --runs 1`, this candidate | 13,754,701 bytes, 149 files, margin +1,245,299 under the 15,000,000 cap, exit 0 | `first-download-74ccc666.log`, 123 bytes, sha256 8f3787b8ca5f0d1c40b611b5e68b844f915881a38995dad151a048ecfe5801a3 |
| The same on the base `8490de1b` | 13,754,884 bytes, 149 files, exit 0 | `first-download-base-8490de1b.log`, 123 bytes, sha256 198fd0087d4f8c7d6688a9983d68b4d0e060f3b747147c70c648f018d407a7e2 |

First-download bytes: 183 bytes fewer (13,754,884 to 13,754,701), the same 149 files.
The two emulator-walk records differ in two lines, both a count of session frames drawn before the test holds the clock (4 against 5; 4 against 6); every other line is the same. The tracked record `tools/reports/phase-2/emulator-walk.txt` was restored, not committed (538pv item 4: not re-recorded).
Memory available was read before each browser-backed run (538qi): 7,171 to 7,212 MB, one such run at a time.
Merge-tree of `74ccc666` with the newest join published when I pushed, `join/candidate-494ps` @ `bb0f3116163fcc49ce34b2a42e45d19cd7dbe745` (the 75th): clean, exit 0; that join changes no file this candidate changes.
The logs are local evidence (not on this branch). `dist` is deleted.

## What went worse, plainly

- **colliders.ts now reads a file of the camp's folder.** A shared scene file depends on `src/world/camp/campSandEdge.ts` (and through it on `campDuneFeet.ts`). `src/scenes/mechanisms.ts` already read `src/world/camp/spec.ts`; this is one more such line. If campSandEdge.ts ever fails to load (the layout without an "Open sand" slab in area 1), colliders.ts now fails with it at load; the removed copy answered "not the camp" in that case. The layout has the slab and a test of mine pins it.
- **campSandEdge.ts reads `world/layout.json` by its own import**, a second place where the layout's file is named in `src/` for the camp's slab (colliders.ts keeps `LAYOUT_AREAS` for everything else). It reads the same file; it does not copy a number.
- **The import in colliders.ts is one new line at line 7**, outside the face-line lines. It could not be avoided. King 1's change at line 280 (now 281) is 270 lines away; if King 1 also adds an import after line 6, the two will meet there and need a hand merge of two import lines.
- **The whole suite ran at one worker** (1,199.93 s against about 655 s at two), by the machine note.
- **The candidate is cut from the 74th join, not the 75th** (published while the suite was running). Merge-tree with the 75th is clean; I did not rerun the suite on the merge.
- **Nothing a player can see or do changes**: the walk's log and report are byte for byte the base's, and the area id reads the same at all 2,285,500 places asked.
- **A real headset is UNKNOWN.**
