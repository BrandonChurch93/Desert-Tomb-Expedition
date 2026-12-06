heartbeat 2, KEY ROOM, ROUND 18 (9:54 PM MT).
Freshness, isolated (the test file untouched, the assertion as it stands; each run alone):
- MEASURED on plain `main` 36cddee3, with none of the key room's look: five new engines drew `gallery.look` at 128x72, film tier, in three different pictures (three alike, one 1 pixel off, one 34 pixels off). Each engine drawn again at once repeated itself exactly.
- MEASURED on round 17's head: the same. Two new engines differ by 34 pixels; one engine after clay, camp.test, king5.close and again: the same hash eight times.
- The pixels are the same ones in both builds (x 91 y 21; rows 54 to 55 at both edges: the near plinths of the gallery), each by 1 to 4 levels. Round 17's two failures were 1 and 33 pixels.
So: no carry-over between views; two new engines of the shared build do not always draw alike, and the test compares two engines. Not the key room's. Cause inside the engine UNKNOWN. Logs: `reports/keyroom/round18-freshness/` (this commit), with the two helpers.
Slab, by code, 31 heights: the drawn slab equals the layout's box at each (0.000 m); 0.125 m to the lining; 0.363 m least to the far flame. The walk sets the walker back at 0.75 m of drop (20 s); below that, code only. From 2.4 m the tips pass under the floor (main's own clamp, -3.5).
Landing: three commits on main, by git, not yet pushed; lining and walls passed typecheck and the key room's tests. FOUND: on main, `src/core/fitViews.test.ts` line 28 fails by main's own e4d96928 (not the key room's 3 lines).
Now: the last step's build, still and tests on main. Then wheels and back wall.
