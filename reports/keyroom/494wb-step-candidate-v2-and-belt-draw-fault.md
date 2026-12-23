# Job 494wb (538tw, 538uc): candidate pushed; one fault found, for a ruling

Candidate `agent/keyroom-jam-touch-538tw-494wb` at 8e5da658 (two commits on the 119th, 8ae83f59). Unit figures MEASURED, seeded, by the game's own step. The headset here is the simulated one's code path, not a real Quest 3 (UNKNOWN).

Changed tests (538uc point 3):

|file:line|change|overturns|
|-|-|-|
|src/walk/hands-carry-538rh.test.ts:348|set-up: bar held, touch|538ri 2c|
|src/walk/hands-followup-538rj.test.ts:49|set-up|538rj 4a|
|src/walk/hands-keyroom-538ro.test.ts:196|set-up|538ro test 2|
|src/walk/headset-session-parity.test.ts:302|set-up|538mi|
|src/walk/hands-oil-touch-538rh.test.ts:264|does not jam|538ri 2e|
|src/walk/hand-play-areas456.test.ts:512|does not jam|none named|
|src/hands/beltPriority494tz.test.ts:513|headset rows give `none`|538st|
|src/world/keyroom/gearsPressDuringLift494tw.test.ts:182, keyMessage.test.ts:126|set-up|mine|

Seven files outside my folder, not six (my miscount). In the tree copy: those 7 files 72 of 72 pass, my two 9 of 9, the new file 20 of 20.

FAULT, not changed: on the candidate, while the trap runs, a squeeze or pinch at the belt draws no pry bar ("Nothing within reach") when the belt point is within 0.86 m of the large gear's centre or 0.71 m of the small: walker x -2.40 to -2.30 before the gears (wall x -2.6). From x -2.25 it draws. Cause: `src/walk/live-step.ts:832` (gear clause) with `:1032` (world beats belt). Before 538tw that press jammed. Proposed: line 832 counts the gears only when the pry bar is in a hand (+1 -1).

Walk script: old lines 482-494 are now 482-528 (+34 below; Scorpion's 518-532 are 552-566).

Not reached: whole gate, both walks, part C (queued behind the part A rows).
