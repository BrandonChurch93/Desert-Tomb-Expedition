Report 83 (King 1), Tue Dec 22, 7:56 AM MT. Ruling 538qa item 2, 538qd 2a.

Candidate `candidate/bridge-blade-drawn-in-step` @ `4f057ad2a54f23a142ef4907bb804a84c2b7a21c`, cut from the 69th (`a26c783b`). Files: `src/world/bridge/spec.ts`, `bridge.test.ts`, new `bladeDrawnWhereItActs.test.ts`. The drawn blades take the acting speed (1.4) and phases.

MEASURED, 12 cases (4 blades; deck middle, both edges), 3,600 ticks each, before to after; 12 of 12 failed first:
(a) set-back ticks with the drawn blade clear of the walker: 302-428 to 0 in all 12. Holds at the edges.
(b) ticks drawn blade inside walker, no set-back: middle 1,187-1,237 to 817-833; edges 1,557-1,661 to 1,266-1,341.
(c) longest lead: middle 46-56 to 17 ticks; edges 104-130 to 5-6.
Opposite sides of the middle: 1,834-2,757 to 0 ticks.
Worse: none measured. Left over: at an edge the drawn blade stays inside the walker up to 90 ticks a pass (swing sizes; 538qd 2b).

MEASURED: by-folder vitest 318 of 318 files, 1,749 of 1,749 tests; gate 14 PASS 0 FAIL; tsc 0; bridge-hand-play 9 of 9; built page, software-drawn, 300 frames: opposite sides 0. Not run: bridge-setback-hand-play.

MEASURED: join 494pm (`7071a925`): a trial merge has no conflict and 494pm touches none of the three files. Counts above are on the 69th.

Item 3 (STATED, by reading): `world/layout.json` lines 3380, 3410, 3440, 3459 state "Swings 1.75 to each side". `world/inventory.json` line 1598: the two near blades at the ends of their swing. No speed is stated.

Real headset UNKNOWN. Free disk 2206 MB.
