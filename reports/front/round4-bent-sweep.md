# Round 4: the walker body against the bent faces (diagnostics only)

Branch `agent/front-bent-sweep-r4`, from `agent/front-bent-rotation-r3` `38636d7f` (its test and note are kept as they were). Nothing is changed: one test file, `src/world/front/bentWallSweep.test.ts` (7 tests), and this note. Run: `npx vitest run src/world/front/bentWallSweep.test.ts`.

## What was compared

- The body (MEASURED, code): `src/walk/live-step.ts` `moveTo` (line 74) tests a round body of radius `walk.bodyWidthM / 2` = 0.2 m, height 1.65 m, at the body's own centre; walk 1.3 m/s at 60 Hz, a step of 0.0217 m. There is no probe ahead of or beside the centre. The tests step the engine's own walker (`stepLiveTicks`).
- The faces (MEASURED, `world/layout.json` through `buildLayoutColliders`): the bent leg runs from the bend (0, 22) to the mouth (4.589, 28.553), 35 degrees off the straight leg; the line from the camp turns 4.633 degrees at the mouth. Drawn corners (x, z), left bent cliff: (-27.667, 40.457) (-1.454, 22.103) (3.565, 29.271) (-22.648, 47.625); right: (1.253, 21.61) (27.466, 3.256) (31.825, 9.482) (5.612, 27.836). As the collision test holds them: left (-22.648, 22.103) (3.565, 40.457) (-1.454, 47.625) (-27.667, 29.271); right (5.612, 3.256) (31.825, 21.61) (27.466, 27.836) (1.253, 9.482).
- Clearances (MEASURED): from the bent centre line each drawn face is 1.25 m off at every metre from 1 to 7 m from the bend (gap 2.5 m); a body on the line has 1.05 m each side. From the same line the solids the collision test holds are 10.3 to 13.7 m off.

## Result: a rotation error; not a probe offset, not the normal push-out

| What a stop off the drawn face could be | What it would show | MEASURED |
|---|---|---|
| normal push-out | centre stops 0.2 m off the drawn face, the same along the face | straight canyon walls (control): 0.2 m at z 12, 14, 16, 18, 20, both walls. Bent faces: no |
| probe offset | centre stops a constant distance other than 0.2 m off the drawn face | no: the bent faces do not stop the body at all at 1..7 m |
| rotation error | the face that stops the body is not parallel to the drawn one | yes: the body stops 0.2 m (one radius) off the mirrored solid at each free approach (left 3, right 2), and that line of stops lies 70 degrees (2 x 35) from the drawn face |

- Pressed square into the left bent face from the centre line at 1..7 m from the bend: the centre ends 2.374, 2.844, 3.314, 2.974, 2.303, 1.632, 0.961 m inside the drawn rock, held at x -1.24 by `Cliff, fill behind the outside of the bend, 1` (an unturned box behind the face), not by the bent cliff.
- Right bent face, the same: 3.147, 3.476, 3.795, 3.466 m inside, held at z 22.2 by the end of `Cliff, right of the straight canyon`; at 5, 6, 7 m nothing holds it in the 6.5 m asked (3, 2, 1 m inside when the walk was ended).
- The layout path on the centre line, in and back (10 m outside the mouth, mouth, bend, court mouth, foot of the drift): 1,522 ticks in and 1,523 back, pushed on 0, off the line by at most 0.01 m; body edge no nearer the drawn bent faces than 1.044 m. The centre line does not show the error.
- Through both bends hugging a side (forward with a full side push), from 7.4 m out on the bent leg to z 12.5 and back: in, to the walker's left: 2.887 m into the drawn left cliff; in, to the right: 4 m into the right cliff and out through it (ends at (23.298, 25.162)); back, to the left: 3.58 m into the right cliff (ends at (10.339, 23.806)); back, to the right: 3.646 m into the left cliff (ends at (-1.24, 31.916)).
- Open ground closed where no rock is drawn (body-centre places every 0.1 m, clear of every drawn solid by a radius): court 2.06 m2 within x 1.15..3.25, z 6.35..9.75 (a corner of the mirrored right bent cliff; `Loose rock 3` at (2.9, 8.6) lies in it); straight canyon 0; outside the mouth (x -2..16, z 29..40) 9.67 m2 within x -1.95..3.15, z 36.45..39.95 (the mirrored left cliff).

Scope of every number: the collision test as `src/scenes/colliders.ts` has it at this commit, the walker's floor band at y -1.2 (court: its sloped floor), body radius 0.2 m, areas 1 and 2. STATED, not measured here: what the film's own walk does. It moves by script with no collision test (`WalkSimulation.stepOneTick(moveStep)`, read in code), which is one reason the error did not show in film frames.

## Not reached

- The camp's point (24.795, 52.949) as the start: the straight line from it crosses the camp's map table and a crate, which hold the body there (MEASURED, 20,000 ticks pushed). The walk starts on the same line 10 m outside the mouth. That is the camp's ground, not looked into.
- Heights other than the floor band; the run speed (2 x the step); a headset's head shift.
