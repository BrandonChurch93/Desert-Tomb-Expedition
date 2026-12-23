# Candidate: the camp's solids swept in three modes, and the stuck-spot check (494sp; briefs 50 item 2 and 4, 51)

Branch `candidate/camp-solids-sweep-494sp` (from `agent/camp-solids-sweep-494sp-105`), cut on the 105th merge
`join/candidate-494sr @ 7349ed82c9b5411f49d34b2dd30014d5a6a8486a`. Test commit
`33cb02ca0c71b25f623e581c8d33ce79f8b3da15`.

## What it is

One new tracked test and this note. No change to the game, to `world/`, to any tool or to any other test:
`src/world/camp/campSolidsSweep.test.ts` (+885 lines, 0 removed; 57,065 B, sha256
844c2dba337fdfc4e2949b757c630a896d413af9aaff4ad99ff82ed03c941250; MEASURED, `git diff --numstat 7349ed82 33cb02ca`).
0 bytes added to the site and to the first download (STATED from what the file is: a test; dist was not weighed).

It runs in node, with no page and no browser: 23 tests, about 132 s alone (MEASURED). It walks the game's own walker by
the game's own step against the camp's solid boxes as `world/layout.json` gives them, in three modes:

- desktop keys: the production `bindDesktopControls`; W, S, A, D, each walking and with Shift held;
- two controllers: a headset session's frames through `stepSessionFrame` (`src/walk/session-input.ts`); the left stick
  pushed away, pulled back, to the left and to the right, each plain and pressed (a run);
- tracked hands: the same frames with no controller: both arms swung against each other (1.320 m/s a walk, 2.400 m/s
  a run), both hands swept back (0.360 m a sweep), both hands swept to the left and to the right. A tracked hand has no
  run sideways or backward in the game (`handRun = forwardWalk && ...`), so there is none here.

It is node, not the software headset: the two headset modes are the session's frame code fed made frames. The same
lines walked again in the software headset (iwer 2.9.2) are in the addendum mailed after this note; they are not part
of this test. The emulator is not a headset. Real Quest 3: UNKNOWN.

## What it measures (all MEASURED, node, Dec 22, 2026, on 33cb02ca)

Sweeps: 13,719 in all, 2,676,855 ticks.

| mode | sweeps | ticks | deepest his round came into any solid box |
|---|---|---|---|
| desktop keys | 8,532 | 1,472,172 | 0.000076 m |
| two controllers | 2,994 | 504,657 | 0.000076 m |
| tracked hands | 2,193 | 700,026 | 0.000099 m |

The bound the test holds every tick to is 0.000100 m. That is the step's own figure (`WALKER_IN_SOLID_M`,
`src/scenes/colliders.ts` line 584): a step that would leave him deeper is undone and he stays where he stood. The
deepest of all, 0.000099 m, is tracked hands moving sideways at the tent's corner [18.612, 53.927]; it is 0.0000013 m
under the bound.

By solid, the deepest into a box in each mode (desktop keys / two controllers / tracked hands), with sweeps:

| solid | sweeps | deepest into a box, m | the drawn model's deepest reach into his round |
|---|---|---|---|
| the open tool crate | 594 / 312 / 222 | 0.000000 / 0.000000 / 0.000000 | 0.072 m |
| the closed crates (three) | 1,512 / 786 / 561 | 0.000076 / 0.000076 / 0.000099 | 0.039 m |
| the tent | 510 / 228 / 168 | 0.000073 / 0.000073 / 0.000083 | 0.200 m (the guy ropes and stakes; see below) |
| the map table | 636 / 324 / 234 | 0.000001 / 0.000001 / 0.000001 | 0.000 m |
| the canyon wall at the gap and the bend | 2,976 / 768 / 576 | 0.000000 / 0.000000 / 0.000000 | 0.000 m (no nearer than 0.239 m to his middle) |
| the canyon's inner walls | 2,304 / 576 / 432 | 0.000000 / 0.000000 / 0.000000 | 0.000 m (no nearer than 0.239 m to his middle) |

The drawn model's figures are reported, not held to a bound: they are how far a drawn piece lower than his eye comes
inside his 0.2 m round while the box holds him out. The tent's 0.200 m is its six guy ropes and stakes, drawn up to
0.80 m beyond the tent's solid box. Ruling 538rt: they stay walk-through; no change to `world/layout.json` and no new
solid. They are drawn in `pipeline/camp/build_canvas_tent.py` lines 168 to 180 (two sides by three: the rope at line
177, the stake at lines 178 to 180), in the model `public/assets/camp/camp_canvas_tent.glb`, loaded by
`loadCampCanvasTent`, `src/world/camp/loader.ts` line 1643.

Speeds on open sand, each 0.0000 degrees off its line:

| mode | forward | backward | sideways |
|---|---|---|---|
| desktop keys | 1.300 m/s, 2.600 m/s with Shift | 1.300, 2.600 | 1.300, 2.600 |
| two controllers | 1.300 m/s, 2.600 m/s pressed | 1.300, 2.600 | 1.300, 2.600 |
| tracked hands | 1.300 m/s, 2.600 m/s swung briskly | 0.668 m/s (the mean over 9 s; he moves in bursts) | 0.445 m/s (the same) |

Places he cannot leave: 24,082 free places probed (a 0.25 m grid over the sand slab and 10 m behind the cliff line;
0.1 m grids round the props, the gap and the straight canyon; the 3,491 places the sweeps ended; the start). At each,
W, then S, A and D on 16 headings for 2 s. 3 he cannot leave: [-16.752, 32.509], [-16.547, 32.366], [-16.342, 32.222].
0 of the 3 can be reached by walking. Stuck spots that can be reached: 0.

## The shut-in gap: not closed, proven not enterable

The three places lie in one shut-in gap between cliff boxes behind the outside of the bend: 1,132 places on a 0.01 m
grid, 0.113 m2 where his middle can stand (the 0.12 m2 of the earlier report was the same gap on a 0.025 m grid),
x -16.792 to -16.242, z 32.209 to 32.589, its middle [-16.607, 32.337]; 21.531 m from the canyon gap, 47.873 m from
the start.

It is not closed: closing it is a change to `world/`, which changes only by addendum. The test proves it cannot be
entered, two ways:

1. Solid lies all round it. The nearest free place outside it is [-27.722, 40.729], 13.628 m away (161 rings round its
   box at 0.1 m, then a 0.01 m grid round the nearest), joined to more than 2.5 m2 of free sand. Between the two his
   middle cannot stand anywhere. The longest step the game gives in one tick is 0.043 m (2.600 m/s at 60 ticks a
   second). 13.628 m is 314 times that.
2. Walkers sent at it. From the 16 nearest free places outside it (the test places them there; 13.652 to 13.932 m
   away), in all three modes, forward walking and running, backward, to the left and to the right: 240 lines, 186,960
   ticks. The nearest any came is 13.626 m. Ticks inside it: 0.

## Checks (all MEASURED on this machine, Dec 22, 2026)

| check | result | log (under `out/work/restart_dec21/c105/`), bytes, sha256 |
|---|---|---|
| `npx tsc --noEmit -p .` | exit 0 | `tsc-sweep.log`, 7 B, 19eaf43821a7660ec323a87c8457bf74823beb296c39f5e01aa8a683aa50f061 |
| the test alone | 23 of 23, exit 0, 132.47 s | `sweep-keys-105th.log`, 91,923 B, da220732a7f0f9bd4b4910e79c2a31d7ef6054e78b32a66d49c7a10767fa24cc |
| `npm run build` | exit 0, dist code 6fe0cc1f2abe | `build-494sp.log`, 1,190 B, 2d5bcd0e563cb78ea5050545b25206778b48901ee3fb08b3dfa7bfbc940e8deb |
| `node tools/gate.mjs --start` | 14 PASS, 0 FAIL, exit 0 | `gate-start-494sp.log`, 2,459 B, 9f38525e6d8288caaacf77f568ff22add5d36697599e0e13b367481ea508251c |
| whole suite, `npx vitest run --maxWorkers=1`, dist built first | 397 of 397 files, 2,218 of 2,218 tests, exit 0, 1,475.09 s | `suite-494sp.log`, 1,314,787 B, 6e001e340d9f4b4ac75d9c5034635c81a6a66475dc66c791d2775a2ffc4dbe02 |

The figures the test found are also kept as `camp-solids-sweep.json` (194,720 B, sha256
093fa5e02fd0d53a1883933b48a943fc935b9533799bc601edec3dd0d8eb191c), written only when `CAMPSWEEP_OUT` is set.

## What went worse, plainly

- The whole suite is longer by this test's run time: 133.3 s of the suite's 1,475.09 s (MEASURED, the suite's own line for this file).
- The two headset modes here are node, not a headset and not the software headset. The made frames for tracked hands
  are one way of moving the arms (the figures above); another wearer's arms give other speeds. Real Quest 3: UNKNOWN.
- The margin under the bound is small by design of the step (0.000099 m against 0.000100 m): the test would fail on a
  change that let him 0.0000013 m deeper at the tent's corner. That is the step's own limit, not slack of the test.
- The shut-in gap is still in the world. It is proven not enterable by walking; nothing here covers a walker put
  there by code.
- The drawn-model reaches (0.072 m tool crate, 0.039 m closed crates, 0.200 m tent ropes) are reported only. The tent's
  is ruled (538rt). The other two have no ruling and no bound.
- The attack lines at the shut-in gap start from places the test sets (TEST-placed), since no walk leads near it.
