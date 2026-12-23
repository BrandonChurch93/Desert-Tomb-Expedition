# Candidate: the shared arm-swing walk for emulator runs, with two checks (Rulings 538rh item 3, 538ri item 3, 538rl item 1)

Branch `candidate/tools-arm-swing-538rh` (from `agent/tools-arm-swing-538rh`), cut on the 87th merge
`join/candidate-494re @ 43fe31f861d6337abd0d5e002b3fff0282a1b475`. Merge code named by the lead: 494rj.

## What it is

One new file, no change to the game and no change to any other tool: `tools/arm-swing.mjs` (+371 lines, 0 removed;
21,896 B, sha256 8bfc5b67c768b662cae07f714542a78c8e72d08d87a01ab2168e1798be0a7474; MEASURED,
`git diff --numstat 43fe31f8 49338daa`). The tool commit is `49338daa4c1537de2151c23a48ad875258a81d94`.

A second commit, `fe74c27137709d8b697d4a5c9f69ab3a97de4ae9` (+3, 2 removed), mends a defect of the first found after the
Judge had cleared it: a run that broke off with an error printed "ERROR ..." and exited 0. It now exits 1. With it the
file is 22,011 B, sha256 64acf2201f09adc920ff20796ffc3da0d54646cced314408ed48c07977f7c80c.

An emulated wearer on tracked hands walks by truly swinging both arms. Only what a headset tracks is set: the head's
place and turn and the two hands' places. No stick, no controller, no game code imported. It drives the kit's own
`tools/lib/emulator.mjs` (iwer 2.9.2, Quest 3 profile) and is not in the page: 0 bytes added to the site and to the
first download (STATED from what the file is: nothing under `src/` or `public/` changes; dist was not weighed again).

From the shell (after `npm run build`):

    node tools/arm-swing.mjs --to x,z [--to x,z ...] [--run] [--place x,z[,yawDeg]] [--record file]
    node tools/arm-swing.mjs --to 26.4,52.7 --to 25.6,51.0 --check --toward 20.9,50.2

As a library: `armSwinger(e, w, config, opts)` gives `begin`, `rest`, `swingTo`, `walkWay(points, { stop, run, onLeg })`,
`lookToward`, `stopDistance({ mps })`, `bodyTurn({ seconds, sign, degrees, sideM, sideY })`.

Exit 0: every point reached and every check asked for held. Exit 1: held short of a point, a check failed, or the run
broke off with an error. Exit 2: a wrong argument.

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

The tool on Hands' joined head (`candidate/hands-joined-538rk-494rm @ 9d02175f`, which holds the 87th merge, 494qm,
494ri and 494ra), on a local branch that is not pushed; dist code 4b74d4482907:

| run | result | log, bytes, sha256 |
|---|---|---|
| camp walk and the two checks, the file as of 49338daa | the same as on 9751e643: 464 ticks; stop 0.023 m, at rest after 0.067 s, PASS; body turn 0.000 m four times, PASS; exit 0 | `tool-camp-walk-checks-494rm.log`, 2,302 B, 9e8a8b4d1c76cb172fba01c942432ffa263e8b43bbfc86df3cb1057021c0928b |
| the run to the canyon mouth, the file as of 49338daa | the browser closed during the fourth leg; the tool printed "ERROR ... browser has been closed" and exited 0: the defect | `tool-run-to-mouth-494rm.log`, 20,442 B, 2326e7cce7d73c61044a5fbdf5fa37b464d9a394c7478d418ed2b54e3ac7c8a6 |
| a run broken off on purpose (the browser killed 30 s in), the file as of fe74c271 | "ERROR ... browser has been closed", exit 1 | `tool-broken-off-494rm.log`, 506 B, a18b54e36fb6abecdc22e3b35508a551019eabac74a13ce14e4ad24f166770ac |
| the run to the canyon mouth again, the file as of fe74c271 | five points reached, 1,654 ticks (27.567 s), exit 0: the same as on 9751e643 | `tool-run-to-mouth-494rm-b.log`, 1,326 B, a0cfe3e3ed7c6d36f86383a19adf57515f67652606600e3405b63216f7a69bfe (the ARMSWING lines of the run's whole output) |

On fe74c271: `node --check tools/arm-swing.mjs` exit 0; `node tools/gate.mjs --start` "no line fails", 14 PASS, 0 FAIL,
exit 0 (`gate-start-tool-fix.log`, 2,458 B, fd3abfb3699188dc34a280286fa04f7011ed392f48922f524f2272cdf559ccd5).

## What went worse, plainly

- The first commit exited 0 on a run that broke off with an error. I found it only when a browser closed under a run,
  after the Judge had cleared a74fe6b8. Why that browser closed is UNKNOWN: the same run made again went through, but
  took about 10 minutes of the machine's time where the run on 9751e643 took about 3.
- After the mend only `node --check`, the gate's start check and the two runs above were made. The whole suite was not
  run again: no test in it runs this file.

- The tool was not run on this branch. The 87th merge holds neither Hands' arm-swing cure (494qm, 8ad8f312) nor the
  body-turn cure (494ri, 8376e94a). On a build without 494ri the body-turn check FAILS, and that is a true reading:
  0.335 m in 0.5 s and 0.215 m in 1.0 s on `de03b427` (`body-turn-de03b427.log`, 1,372 B,
  fc690a39de3debb51068fbe3429598722ff96aae564a6935170fe102ba826e40; read by the script the check was written from, not
  by this file). On a build before 494qm he walks on about 0.43 m after the arms stop: pass `--coast 0.43` there; the
  stop-distance check was not run on such a build (0.43 m would be over its 0.1 m limit).
- 494ri and 494ra together were measured only by this tool's walk and two checks (the table above); 494ra's own back
  and side sweeps are not exercised by it: the tool only swings forward.
- "Reached" means within the stop distance and 0.05 m more (0.35 m at the default), not at the point.
- The 0.3 m of room for a real step around the middle of his floor space gets used up over a long way; after that the
  last part of a leg is not made up.
- The first run of the tool (to the court) was killed by me at 1:55 PM for another job and gave no result.
- The straight way from [26.4, 52.7] to the middle of the open line is not open (the table): the camp's check line is
  reached through [25.6, 51.0].
- The gate's heading says "with changes not committed": the tree held one untracked folder not of this work
  (`pipeline/blender/gallery/__pycache__/`); `git status --short` showed nothing else.
- No test in the suite runs this file; it is a hand tool. The suite proves only that adding it breaks nothing.
