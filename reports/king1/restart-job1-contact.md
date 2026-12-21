King 1, job 1 (contact in ordinary play), Dec 21, 2026, 12:00 PM MT.

All figures MEASURED, main `c51b3389`.

1. Contact holds. New test `src/world/gallery/bay1/contact.test.ts` (5 of 5 green): the kit's scripted walk runs from Dig Camp to the gallery door with nothing seeded (16,580 ticks, 276 s), then live steps with the layout colliders press the walker on King 1 from three sides.
- From the aisle he stops at x -2.450, his body edge 0.710 m short of the gold.
- From the door side, in the gap behind pillar left 1, he stops at z -74.600.
- From the far side he stops at z -76.200.
The plinth is the blocker each time. The drawn king (3.500 m, feet at -2.800) lies inside the plinth outline, so the body cannot pass through him. He overhangs his own statue box by 0.090 m toward the aisle; the plinth covers it.
Play-blocking defects found: 0.

2. Mechanic missing, outside my files: the gallery wall torches cannot be lit in ordinary play. After the same walk, lit torch in hand, 0.275 m from wall torch left 2, a press answers "Nothing within reach"; 0 of 16 lit; no prompt shown. `src/walk/live-step.ts` holds no gallery torch action. So King 1's five light sheets never switch on in play. Shall I build it? Job 2 runs meanwhile.

Checks: typecheck clean; gate start 14 PASS, 0 FAIL; bay1 tests 8 of 8.
