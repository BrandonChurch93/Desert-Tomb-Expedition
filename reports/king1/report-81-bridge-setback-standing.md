Report 81, King 1 (Blade Bridge), 5:39 AM MT Dec 22. Candidate `candidate/bridge-setback-hand-play @ 8ccc27f056110a3efe017c58e49cadd4ef6cb070`, on join `51c2ef23` (carries Burial's 494pe). 4 files: `src/walk/live-step.ts`, `src/walk/blade-standing.test.ts`, `tools/bridge-setback-hand-play.mjs`, `reports/king1/bridge-setbacks-by-hand.md`.

FINDING (MEASURED): a blade set back only a walker who strode into it. Standing at [0,-3.5,-57.4], blade 1's line: 0 set-backs in 1,200 ticks.
CURE: the blade is asked on a standing tick too (`bladeReachesStandingWalker`). Kit 02-SUBJECT line 292.

MEASURED on 8ccc27f0:
- `blade-standing.test.ts` 4 of 4 (2 of 4 fail without the cure).
- By-folder with `tools`, `dist` built: 299 of 299 files, 1,610 of 1,610 tests.
- Gate `--start`: 14 PASS, 0 FAIL. tsc 0.
- `tools/bridge-hand-play.mjs`: 9 of 9.
MEASURED on 558aed53 (no file under src/walk, src/world/bridge, src/scenes, src/core, config, world differs since): `tools/bridge-setback-hand-play.mjs` 10 of 10; standing in the line, set back after 65 ticks to [0,-3.5,-55.0].

FOR THE PLAYER:
- Today: someone who stands still in a blade's line is not set back; nothing happens to him (MEASURED by state). Whether the drawn blade is seen passing through him: UNKNOWN, I open no picture. With the cure he is set back to the near ledge.
- Recorded test walk (`node tools/walk.mjs`): route and time unchanged. 24,532 ticks, 408.87 s, 43 PASS, output identical line for line with and without the cure.

Free disk: / 2240 MB, /dev/shm 3646 MB.
