# Gallery scorpion: walking, sliding and the open flank

Status 192, December 6, 2026. **Do not install this collision response.** Walking and running both found the expected lower leg at first contact, but holding forward then let the player's centre reach projected leg geometry. The open left flank and the burial doorway did not cause the failure. No game code, art or deployment changed.

## What was measured

The test ran 18 cases (5,331 fixed movement ticks) using the game's `WalkSimulation` and `stepLiveTicks`: 16 with the candidate (4,795 ticks) and two room-only controls. Walk speed was 1.3 m/s, run speed 2.6 m/s, tick rate 60 Hz and player radius 0.20 m. A separate trace then repeated only the two failing head-on cases; these are not additional independent trials.

The scorpion was held in its just-emerged pose. The test read the hero model and the [previously measured fixture](../compound-contact-status191/README.md), keeping the 30 separate player-height outlines. It retained 263 layout colliders and excluded only the old gallery box named `Giant scorpion`. The prototype was inserted in memory at the live movement collision call, not written to the game. A measurement independent of the slide code compared each proposed path segment with the model's projected, height-clipped triangles.

| Input and route | Result at walk and run speeds |
| --- | --- |
| First contact on six routes | All 12 comparisons agreed with the earlier mesh measurements: eight contacts matched the part and distance (within 0.00002 m); four correctly had no contact. This tests where contact starts, not where sliding ends. |
| Straight toward the scorpion, then reverse | Both first touched lower leg L2 after 1.43493 m. Holding forward then overlapped upper leg L1; the measurement later reached the full 0.20 m test radius at upper leg L2. Reversing started from overlap. Neither case proves passage through the whole creature. |
| Diagonal through the legs, then reverse | Both slid about 0.471 m after first touch, then moved less than 1 mm per tick for 190 walk ticks or 95 run ticks. Reversing moved about 0.65 m at either speed; no overlap was measured. The room-only controls reached within 1.8 cm of the intended endpoint. |
| Right lane, in and out | A claw forearm made first contact after 2.16613 m going in or 0.66613 m coming back. Neither direction completed the crossing during the held input. The room did not cause those contacts. |
| Left lane, in and out | All four straight traversals covered 6.50 m with 0.53241 m minimum clearance to the creature outlines and no room contact. The two longer routes continued through the layout's burial doorway and back to the start, without a defeat or setback. No barrier was added. |
| Near miss from the left | Both passed with 0.02016 m minimum outline clearance, then backed away. Neither touched, so neither counts as evidence of sliding. |

## Where the head-on slide fails

| First triangle overlap above tolerance | Walking | Running |
| --- | ---: | ---: |
| Tick while holding forward | 88 | 44 |
| Upper leg L1 overlap on that segment | 0.0082327 m | 0.0082327 m |
| First tick reaching the measurement ceiling, still holding forward | 137 | 69 |
| First reverse tick, already overlapping | 139 | 70 |

At the first failing segment the candidate registered upper leg L2, while the independent triangle check found overlap with upper leg L1. The endpoint was the same at both speeds: `(x, z) = (0.0900639, -97.6699764)` m. The 0.20 m maximum means the swept centre reached projected model geometry; this measurement cannot give a deeper physical penetration distance. No step exceeded the commanded distance, so checking speed alone would miss this failure.

Keep both head-on cases as regressions. Next, test the remaining sideways movement against every leg already touching the player and reject any step that enters another leg. Keep the diagonal retreat, the near miss, both clear-lane directions and the connected doorway route as controls. Live animated poses, player strikes, a defeat, browser input and visual quality remain unverified here.

## Evidence and reproduction

[Full measurements](results.json) include every route, first contact, distance, ending position, room contact, reverse input and comparison. [Head-on traces](front-trace.json) identify the first and worst overlaps while holding forward and while reversing.

From the project root, with the existing dependencies and the sibling Status 191 report available:

```sh
node reports/scorpion/movement-contact-status192/run.mjs .
node reports/scorpion/movement-contact-status192/run.mjs . --trace-front
```

The commands print JSON. Exit zero means the measurement completed, not that the candidate passed; a passing candidate must not overlap a projected triangle by more than 0.000002 m. No browser, renderer, sound service, installation or deployment is involved.
