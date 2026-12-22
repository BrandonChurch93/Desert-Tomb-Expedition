# Candidate: a quiet re-ask for the hall's made parts whose files failed to load (Ruling 538mt)

King 1's builder, Dec 21, 2026 (Mountain Time). Branch `candidate/pillars-quiet-reask-538mt`, on the mirror beams head `51f10534` (494ms, gated in at 5:26 PM), which holds `join/candidate-494kx @ 4e18b9b9` and my stack through 494mk and 494ms. Merges only.

Ruling 538mt: "A quiet re-ask for the picture is welcome if it is a few lines in King 1's own files, not required." Its first line is kept as it is: a lit trough always shows fire; with the picture refused the flagged fallback flame stays drawn.

## What was there

The flame picture of the hall's troughs and the two files of the mirror beam were asked for once when the hall loaded (each picture up to 3 times inside that one ask, the page's own rule for pictures). If they failed, the part stayed drawn by code and counted as a stand-in until the page was loaded again.

## What changed

- `src/world/pillars/quietReAsk.ts` (new, 23 lines): after a failed first ask, in live play, the files are asked for again in the background with the waits of the section rule (1 s, 2 s, 4 s, 8 s, 16 s, then 30 s each time; `sectionRetryWaitMs` in `src/core/sectionLoadRetry.ts`, read, not changed) until they load or the hall is gone. It holds no door and shows no cue. Where the scene has set no rule (capture, tests, the film) nothing is asked again.
- `src/world/pillars/index.ts`, hook lines: the import; in `loadHallTroughFlames` and in `loadHallMirrorBeams` the one ask is wrapped as `once` and followed by `if (!(await once())) quietReAsk(once, () => disposed);`. The hall is ready after the first ask, as before; it does not wait for the re-ask.
- `src/world/pillars/quietReAsk.test.ts` (new, 6 tests). `tools/pillars-quiet-reask.mjs` (new): the page reading below.

Shared files: none but the new tool. No row, no asset, no line of `src/core`, `src/scenes`, `src/walk` or `src/parts`. No light touched. The two loaders are not changed.

Not built here: the same for the two files of the Blade Bridge's dust motes (494mn is not under this branch).

## MEASURED

Unit tests (6 of 6), with a file reader that refuses a set number of times and a clock the test holds:

- Flame picture refused twice: the hall is ready after the first ask with both flames drawn by code (flagged, visible); asks after waits of 1,000 and 2,000 ms; on the third ask the picture is on, both flags off, flames still visible; no further wait is begun.
- Beam model refused once, 2 legs drawn: after the 1,000 ms wait the made legs are on, flagged and drawn 0, still 2 legs drawn; a third mirror then draws 3.
- No rule set: each file asked once.
- Hall gone during a wait, or the scene's rule says stop: nothing more is asked.

Built page, live play, rough, 640 by 360, the three files refused as a failed download (`node tools/pillars-quiet-reask.mjs`, two runs, the same counts):

| Moment | Flames flagged | Beam flagged | Asks refused (flame picture, beam model, beam map) | Served |
|---|---|---|---|---|
| The hall's section loaded | 2 | 1 | 6, 2, 6 | 0 |
| 4 s on, still refused | 2 | 1 | 9, 3, 9 | 0 |
| Files served again | 0 | 0 after 2.5 s (2.9 s in the first run) | 9, 3, 9 | 1, 1, 1 |
| 5 s on | 0 | 0 | 9, 3, 9 | 1, 1, 1 |

The page's own notice of a failed picture (`src/core/imageFetchRetry.ts`, not mine, not changed) was up while refused ("2 texture assets failed to load after 3 attempts") and was gone once the files had loaded.

## Tests (MEASURED)

- By folder (`src/walk src/world/pillars src/world/smallLife src/scenes src/parts src/core src/perform src/world/mechanisms src/world/bridge src/world/bridge_keyroom src/world/keyroom src/hands src/capture src/world/treasury src/world/escape src/world/burial src/world/gallery src/world/ramp parts`): 216 files, 1,134 of 1,134.
- Type check: 0 errors. Start gate: 14 PASS, 0 FAIL.
- `node tools/pillars-quiet-reask.mjs`: every check holds, ends with 0, twice.
- Trial merge onto `join/candidate-494ky @ a2e6aefb` (the newest join head seen): clean. The tests were not run again with 494ky in.
- The whole-repo run is off for this builder; the joiner runs it at merge.

## UNKNOWN

- How the swap looks when it happens in the middle of play: no picture was opened. The flames get a new material at the swap (one shader to build at that moment); the beam keeps its material.
- The headset: the re-ask was not read in the Quest 3 software session, only in live play on the desktop page and in unit tests.
