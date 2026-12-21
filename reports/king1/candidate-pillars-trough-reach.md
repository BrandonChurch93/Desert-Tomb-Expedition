# Candidate: Hall of Pillars oil troughs, reach by distance alone (Ruling 538mm)

Branch `candidate/pillars-trough-reach-494lg`, cut from the join head `join/candidate-494lg @ 16210299`. King 1.

## What changed

- The oil troughs light when the walker carries the lit torch and stands less than **3.5 m** (on the floor plan)
  from the trough point [-1.9, -29.6], in whichever area he stands. Before, he also had to be inside the hall
  (z at or below -28.0), so a player standing 0.06 m outside the doorway got no answer.
- The area line is not moved (`areaIdAtPosition`, z -28.0).
- The prompt "E: Light oil trough" asks the same question as the action (`withinPillarsTroughReach`), so the
  two never disagree. Before, the prompt showed up to and including 3.5 m and the action answered below 3.5 m.
- From the entrance stand point [0, -27.94] the trough point is 2.52 m away.

## Hook lines (all in `src/walk/live-step.ts`)

- New exports `PILLARS_TROUGH_POINT`, `PILLARS_TROUGH_REACH_M`, `withinPillarsTroughReach`.
- The trough action taken out of the area-4 block into its own block 5a, placed just before the area-4 block.
- The prompt line taken out of the area-4 block.
- The mirrors and the far door are untouched.

## Tests

`src/walk/pillars-trough-reach.test.ts` (new): 6 tests, on `stepLiveTicks` + `interactLive` (desktop keys)
and `stepSessionFrame` (headset stick and trigger). The route's script only brings the walker to the ramp
(`ramp_past_trap`); the rest is walked by the forward key.

## MEASURED

- Final reach: 3.5 m on the floor plan from [-1.9, -29.6], strictly less than. Entrance stand point
  [0, -27.94] (area 3) is 2.52 m from the trough point.
- New test file, 6 of 6: by desktop keys the prompt is up on exactly the ticks the walker is within reach
  (first shown between 3.4 and 3.5 m), and E lights the troughs from the stand point with the walker in
  area 3; from the last tick beyond the reach (3.5 to 3.6 m) no prompt and E does not light, and from the
  first tick within it E lights; with the torch not lit, nothing; by headset stick and controller trigger
  the troughs light from area 3 and a trigger press from beyond the reach does not light.
- Treasury side: every point of x 4 to 12, z -42.25 to -37.25 at 0.05 m steps is beyond the reach, the
  nearest more than 9.5 m from the trough point; E at four Treasury and doorway points does not light.
- Negative control: with the area-4 test put back on the action, 3 of the 6 fail (the two desktop walks
  and the headset one). Put back, 6 of 6.
- By-folder tests (walk, pillars, smallLife, scenes, parts, core, perform, mechanisms, bridge,
  bridge_keyroom, keyroom, hands, capture, treasury, escape): 134 files, 636 of 636. `tsc --noEmit`: 0
  errors. `node tools/gate.mjs --start`: 14 PASS, 0 FAIL.
- UNKNOWN: real Quest 3. Not run by me: the whole-repo test run (the joiner's).

## Notes

- My queued 494kr changes the mirror lines just below these in `live-step.ts`; I settle that when 494kr is
  re-cut.
- King 7's ramp hand-play candidate adds area-3 presses before this block. A ramp press that answers within
  reach of the troughs would be taken first; none is known to me. UNKNOWN until the two meet.
