Report 84, King 1, 7:33 AM MT Dec 22. Ruling 538qa item 4, measure only. Trial branch `zz-trial-blade-swing` off `a26c783b`, local, never pushed: `BLADE_MAX_ANGLE_RAD` asin(1.75/7.45), `BLADE_CHAIN_LENGTH_M` 7.45: acting swing 1.75 m.

(i) MEASURED: `node tools/walk.mjs` 43 PASS, 24,532 ticks, `report.json` byte for byte as today. Walker x, y, z, state and set-back count traced over all 24,532 ticks: identical. No tick differs. STATED (reading): the recorded walk never reads the blade colliders (`src/walk/simulation.ts` has no `hitBridgeBlade`); blades act only in live play.

MEASURED, same trial, the five hand-walk test files that cross the bridge (40 tests, green today on that tree): 17 fail in 4 files (`blade-standing` 4, `live-states` 1, `burialPlayThrough` 8, `escapeOrdinaryPlay` 4). Their walkers wait for a blade 2.6 m off, reckoned with 4.2 m; a 1.75 m swing never gets there.

(ii) MEASURED, deck middle, 3,600 ticks, all four blades. Today: in reach 23 to 24 ticks a pass, safe window 111 to 112. Trial: in reach 48 to 49, safe window 85 to 86. Crossing a blade's reach (0.48 m at 1.3 m/s) takes 23 ticks.

(iii) STATED (reading): 0.85 rad, `83393b5e`, Dec 3, "Phase 2 steps 1-4: blockout scene, tools/messages, headless walk simulation, and tools/walk.mjs". 4.2 m, `e53a460d`, Dec 10, "Phase 4: sync bridge blade colliders and gate tomb-front boulder heap". Neither message names the swing; 3.16 is 4.2 x sin 0.85.

UNKNOWN: real headset. Report 83 follows the cure.s full run. Disk 2220 MB.
