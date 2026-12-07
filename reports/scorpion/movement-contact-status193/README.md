# Scorpion movement: stopping between two legs

The revised movement stops the player from sliding into a neighbouring leg in the two head-on cases that failed in [Status 192](../movement-contact-status192/README.md). The diagonal retreat still fails the original test at both speeds. The first backward step is shortened even though the model leaves it room; a full straight retreat from that position would actually cross another leg. The candidate is not installed. These are measurements of one fixed pose, not a playthrough or an assessment of artwork.

## What changed in the experiment

At each contact, the trial limits the remaining movement against all touching leg outlines together, rather than sliding along one and entering another. A separate calculation checks each accepted portion of the path, including stationary holds, against the original model triangles clipped to player height. Neither calculation changes the model or the game's source files.

The [measurement](results.json) used the same emerged pose, 30 body-part outlines, 20 cm player radius, 263 room colliders and 60 Hz input as before. Eighteen cases took 5,331 ticks: 4,795 with the candidate and the rest with only the room. All 12 first-contact or clear predictions matched. Of 5,374 audited segments, none exceeded the 0.000002 m triangle-overlap tolerance. No step exceeded the commanded length; no iteration limit was reached and there were no setbacks.

## Where the old slide entered a leg

At both speeds the first contact was lower leg L2, 1.43493 m from the start. In the previous test the first measured overlap was 8.23 mm against upper leg L1 at walk tick 88 or run tick 44; before reversal it reached the 20 cm measurement ceiling. In this trial, upper legs L1 and L2 constrained the same movement by walk tick 86 or run tick 43. At the old failure ticks the player held the same position, without overlap. Reverse input moved the player on its first tick (139 walking, 70 running), a full step, and produced 0.65 m of retreat without contact. Both old and new traces are retained.

## Why the diagonal check is false

Both cases touched lower leg L2, then slid 0.47121 m: the first-contact requirement and the requirement to slide more than 0.20 m both passed. The player then made less than 1 mm of progress per tick for 190 walk ticks or 95 run ticks while continuing to push forward. The failing part of the test is release, not initial contact, sliding distance or triangle overlap.

| Reverse-input requirement | Walking | Running |
| --- | ---: | ---: |
| First step must equal the commanded step within 0.000002 m | 0.0215481 vs 0.0216667 m | 0.0430962 vs 0.0433333 m |
| Net retreat must equal 0.65 m within 0.000002 m | 0.6464228 m | 0.6466108 m |
| No ticks with constraining contact | 21 | 11 |

Motion started immediately, but all three release conditions failed at both speeds. The first steps were short by 0.119 and 0.237 mm; net retreat was short by 3.58 and 3.39 mm. The independent room-only, head-on, near-miss and right-claw controls passed. The four 6.50 m left-lane crossings retained 0.53241 m clearance, both burial-door round trips returned to the starting point, and the glancing approach remained a 2.02 cm near miss.

## Does a straight retreat fit?

A [separate static measurement](retreat-geometry.json) queried the exact requested straight paths from the saved stopping positions. It did not step the walker, replay the test or alter its verdict. Clearances below are for the swept player disk, not just its centre. Positions were stored to seven decimal places in metres.

| Requested straight path from the diagonal stop | Model triangles | Collision outline |
| --- | ---: | ---: |
| First walking step, 2.17 cm | 14.45 mm clear | 2.26 mm overlap |
| First running step, 4.33 cm | 14.45 mm clear | 4.53 mm overlap |
| Entire 65 cm backward | 47.73 mm overlap, lower leg L3 | 47.73 mm overlap |

The outline of upper leg L2 is too conservative for the first step. Later along the same straight line, lower leg L3 is a real obstruction. By contrast, the full head-on retreat kept 16.72 mm of triangle clearance. None of the hypothetical overlaps in the table occurred on the path actually accepted by the candidate.

Next, keep this failed diagonal and the old head-on regressions intact. Compare a more closely fitted L2 outline against the clear first step; test a separate, independently verified open retreat direction for a full unobstructed release. Preserve the genuine contact with L3 and the open left flank. Animated poses and ordinary desktop controls still need evidence before installation; this trial does not establish a strike, a defeat or a working escape.

## Evidence

The [movement experiment](movement.ts) and its [in-memory runner](run.mjs) use the [Status 191 fixture](../compound-contact-status191/README.md). The [saved results](results.json) contain the case records, both head-on traces, controls and overall verdict. The [static query](inspect-retreat.mjs) reads those saved endpoints. Neither program is imported by the game. With the existing project dependencies, the runner accepts the project root as its argument and prints JSON; process success means the measurement finished, not that the candidate passed.
