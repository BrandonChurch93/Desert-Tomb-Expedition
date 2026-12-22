# Candidate: the shared arm-swing walk for emulator runs, with two checks (Rulings 538rh item 3, 538ri item 3, 538rl item 1)

Branch `candidate/tools-arm-swing-538rh` (from `agent/tools-arm-swing-538rh`), cut on the 87th merge
`join/candidate-494re @ 43fe31f861d6337abd0d5e002b3fff0282a1b475`. Merge code named by the lead: 494rj.

## What it is

One new file, no change to the game and no change to any other tool: `tools/arm-swing.mjs` (+371 lines, 0 removed;
21,896 B, sha256 8bfc5b67c768b662cae07f714542a78c8e72d08d87a01ab2168e1798be0a7474; MEASURED,
`git diff --numstat 43fe31f8 49338daa`). The tool commit is `49338daa4c1537de2151c23a48ad875258a81d94`.

An emulated wearer on tracked hands walks by truly swinging both arms. Only what a headset tracks is set: the head's
place and turn and the two hands' places. No stick, no controller, no game code imported. It drives the kit's own
`tools/lib/emulator.mjs` (iwer 2.9.2, Quest 3 profile) and is not in the page: 0 bytes added to the site and to the
first download (STATED from what the file is: nothing under `src/` or `public/` changes; dist was not weighed again).

From the shell (after `npm run build`):

    node tools/arm-swing.mjs --to x,z [--to x,z ...] [--run] [--place x,z[,yawDeg]] [--record file]
    node tools/arm-swing.mjs --to 26.4,52.7 --to 25.6,51.0 --check --toward 20.9,50.2

As a library: `armSwinger(e, w, config, opts)` gives `begin`, `rest`, `swingTo`, `walkWay(points, { stop, run, onLeg })`,
`lookToward`, `stopDistance({ mps })`, `bodyTurn({ seconds, sign, degrees, sideM, sideY })`.

Exit 0: every point reached and every check asked for held. Exit 1: held short of a point, or a check failed. Exit 2:
a wrong argument.

The two checks of Ruling 538ri item 3, made where he stands after the walk (they need about 2.5 m of open floor ahead):

- stop distance: both arms swung at 1.0 m/s for 2 s, then both hands still: the metres he still moves (limit 0.1 m,
  `--stop-limit`);
- body turn: hands at his sides and turning with him, no swing, the body turned 90 degrees in 0.5 s and in 1.0 s, to
  the left and to the right: the metres he moves (limit 0.05 m, `--turn-limit`).

The emulator is not a headset: no number below is a headset's. Real Quest 3: UNKNOWN.

## Checks (all MEASURED on this machine, Dec 22, 2026)

On this branch (the 87th merge and the tool, 49338daa):

| check | result | log (under `out/work/restart_dec21/armswing/`), bytes, sha256 |
|---|---|---|
| `npm run build` | exit 0, dist code 6530cc6855eb | `build-87th-tool.log`, 1,032 B, 7a28ed27d8de7c1ae8bc186edf4f43966afc91fd4c0385d2bbef1b2b1d7266cd |
| `node tools/gate.mjs --start` | "no line fails", 14 PASS, 0 FAIL, exit 0 | `gate-start-tool.log`, 2,458 B, 7c26531e4ecdd697861b42b9b7975c4162ed71f254605cffd641de8f774ee63f |
| whole suite, `npx vitest run --maxWorkers=1`, dist built first | 366 of 366 files, 2,052 of 2,052 tests, exit 0, 1,248.03 s | `suite-87th-tool.log`, 1,221,782 B, 34a16f012483006594b506bf6b7ed036e06d0a430b599ec54596af1da14639e3 |

The tool itself, run on a local merge that is not pushed (`trial/arm-swing-tool-on-494ri @ 9751e643`: the 85th merge
33ffe0a3, Hands' body-turn cure 8376e94a under code 494ri, and this same file, byte for byte; dist code a7bf62315f66):

| run | result | log, bytes, sha256 |
|---|---|---|
| `npm run build` | exit 0 | `build-trial-9751e643.log`, 1,032 B, b4c0bc0d2fb1b0a740b227332413597484cb1876e5fa29bef7e2e868e9c42c74 |
| camp walk and the two checks: `--to 26.4,52.7 --to 25.6,51.0 --check --toward 20.9,50.2` | both points reached in 464 ticks (7.733 s); stop distance: walked 2.063 m at 1.040 m/s, then 0.023 m more, at rest after 0.067 s, PASS; body turn 0.5 s and 1.0 s, left and right: 0.000 m each, PASS; exit 0 | `tool-camp-walk-checks-9751e643.log`, 2,302 B, c8933884e65e6b037779351b2dbb2964b62e344efe2bda864607ad122374ce20 |
| a point he cannot reach (the tent's middle [17.497, 52.397]) | held 2.083 m from it, "NOT REACHED", exit 1 | `tool-held-at-tent-9751e643.log`, 1,203 B, 87cb1e123094e557203ee6bff55f4373a495ed1f487f0b989efcebf26e169e42 |
| a run from the camp's start to the canyon mouth: `--to 26.4,52.7 --to 25.6,51.0 --to 22.5,49.5 --to 4.589,28.553 --to 4.2,27.5 --run` | five points reached, 1,654 ticks (27.567 s), exit 0 | `tool-run-to-mouth-9751e643.log`, 1,326 B, 9cfb07781d482b78b0c480530bb2e188cce4a26ce8f0dd0dd781a4a86596c8f2 |
| a wrong argument: `--to nonsense` | exit 2 | `tool-bad-argument.log`, 40 B, 1e10b90c66edab33c10cd378442b8614a24e7f3f9f8511682cdcee2594862e93 |

## What went worse, plainly

- The tool was not run on this branch. The 87th merge holds neither Hands' arm-swing cure (494qm, 8ad8f312) nor the
  body-turn cure (494ri, 8376e94a). On a build without 494ri the body-turn check FAILS, and that is a true reading:
  0.335 m in 0.5 s and 0.215 m in 1.0 s on `de03b427` (`body-turn-de03b427.log`, 1,372 B,
  fc690a39de3debb51068fbe3429598722ff96aae564a6935170fe102ba826e40; read by the script the check was written from, not
  by this file). On a build before 494qm he walks on about 0.43 m after the arms stop: pass `--coast 0.43` there; the
  stop-distance check was not run on such a build (0.43 m would be over its 0.1 m limit).
- 494ri and 494ra (de03b427) together were not measured when this note was written.
- "Reached" means within the stop distance and 0.05 m more (0.35 m at the default), not at the point.
- The 0.3 m of room for a real step around the middle of his floor space gets used up over a long way; after that the
  last part of a leg is not made up.
- The first run of the tool (to the court) was killed by me at 1:55 PM for another job and gave no result.
- The straight way from [26.4, 52.7] to the middle of the open line is not open (the table): the camp's check line is
  reached through [25.6, 51.0].
- The gate's heading says "with changes not committed": the tree held one untracked folder not of this work
  (`pipeline/blender/gallery/__pycache__/`); `git status --short` showed nothing else.
- No test in the suite runs this file; it is a hand tool. The suite proves only that adding it breaks nothing.
