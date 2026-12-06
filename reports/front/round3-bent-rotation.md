# Front R3, separate item: bent wall rotation disagreement

Branch `agent/front-bent-rotation-r3`, descends from `agent/front-quality-r3` 93bfc350. Adds one test file and this note. No path, collider, layout or shared code is changed.

## Name

**Turn sign of the collision test.** The engine draws a turned solid with `+turn_y_deg`; the collision test resolves it with `-turn_y_deg`.

## Where (MEASURED, read from the code)

- Drawn: `src/scenes/blockout.ts` line 773, `mesh.rotation.y = c.turnYRad`; `src/world/front/geometry.ts`, `makeTransform(..., turnYDeg * DEG2RAD, ...)`.
- Collision: `src/scenes/colliders.ts` lines 262 to 265 in `resolveHorizontalCollision`: `cos(-turn)`, `sin(-turn)` in `lx = dx*cos - dz*sin; lz = dx*sin + dz*cos`. That is the inverse of three.js `rotation.y = -turn`.
- So the solid a walker meets is the drawn box turned the other way about its own centre. At turn 0 the two agree.

## Reproduced (MEASURED, `npx vitest run src/world/front/bentWallRotation.test.ts`, exit 0, 7 tests)

Both bent cliffs are turned 35 degrees and are 32 m long.

| Solid | Points at 0.25 m | Rock as drawn, free to collision | Open as drawn, blocked by collision | Agreed rock | Collision equals box drawn with -turn |
|---|---|---|---|---|---|
| Cliff, left of the bent canyon | 19881 | 3178 (198.6 m2) | 3177 (198.6 m2) | 1302 | 19881 of 19881 |
| Cliff, right of the bent canyon | 19600 | 2906 (181.6 m2) | 2906 (181.6 m2) | 983 | 19600 of 19600 |

- Witness points, 2 m inside the mouth and 3 m off the bent centre line: (0.984, 28.635) left and (5.899, 25.194) right are rock as drawn; the collision test blocks neither.
- As drawn, the canyon is the gap between the two cliffs: 1.3 m off the centre line is rock, 1.2 m is free, the mouth (4.589, 28.553) is free.
- Bent centre line, 17 points from the bend to the mouth: free as drawn, 0 blocked by the collision test.
- Layout path, 11 points in areas 1 and 2: 0 in rock as drawn, 0 blocked by the collision test.
- Control: an unturned box (area 2) is the same solid to both. A body pressed into the mirrored solid is pushed out of the mirrored solid.

## What it means

- STATED: the route itself is not stopped, which is why it went unseen. The bent canyon's drawn walls do not hold a walker. About 380 m2 that lies outside these two boxes as drawn is blocked by them; whether another solid is drawn over that ground was not tested.
- STATED: the same sign applies to every turned solid in the layout (area 1 sand floor and camp props, area 2 bent floor, area 7 scorpion at 90, area 9 fallen king at -155.5, a boulder at 20). Only the two bent cliffs are tested here.
- UNKNOWN: which side is meant to be right. With `+turn` the layout is self-consistent (bent floor centre and both cliff centres fit one canyon toward the mouth), which points at the collision test's sign. I did not change it.

## Not reached

- No test of floor support for turned floors.
- No test in a running page with a walking body; the tests call the collision function directly with a body of no breadth.
