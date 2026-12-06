# Round 4: collision trial, the turn taken as it is drawn (a trial; nothing shared is edited)

Branch `agent/front-collision-trial-r4`, from `agent/front-bent-sweep-r4` `660b148d`. Not on the art branch. Files: `src/world/front/collisionTrial.test.ts` (6 tests), `reports/front/round4-collision-trial.patch`, this note. Run: `npx vitest run src/world/front/collisionTrial.test.ts`.

## What the trial is

- The patch (not applied; `git apply --check reports/front/round4-collision-trial.patch` exit 0): four signs in `src/scenes/colliders.ts`, `resolveHorizontalCollision`, lines 262, 263 (into the solid's own frame) and 295, 296 (the push back out). 1 file, 4 lines in, 4 out.
- Shared code was not edited: my standing rule forbids edits under `src/scenes/`. The lead applies the patch or not.
- The test makes the trial two ways and holds them to each other (MEASURED: 40,000 seeded points over x -35..40, z -2..58 at the floor, differ by 0 m): a copy of the function with the patch's four signs, and the engine's own function and walker given the colliders with each turn negated.

## Scope of the change (MEASURED)

- 225 solids the walker meets; 10 have a turn; the other 215 are answered exactly as before (0 m difference at the 40,000 points with the turned solids left out).
- The 10: the two bent cliffs (35 degrees); seven camp solids in area 1 (open crate 62.2, map table 8.2, tent 10, crate stack 35, two crates 35, cans 35); the giant scorpion in area 7 (90 degrees, 1.6 x 3 m).
- Of the 40,000 points the answer changes at 8,903 (the ground the bent cliffs and camp solids open or close).

## Controls (MEASURED, original against trial)

| Control | Result |
|---|---|
| original entrance: 10 m outside the mouth, mouth, bend, court mouth, drift foot, 2.2 m before the door | 1,744 ticks under each, places differ by 0 m |
| return walk: the same line back | 1,744 ticks under each, 0 m |
| straight canyon walls, 5 presses each | 0 m |
| court wall left, 4 presses | 0 m |
| recess cliffs, seated figures, door slab, 1 press each | 0 m |
| court wall right, 4 presses | 2 of 4 differ, by up to 1.742 m: under the original the press from (0, 8) meets the mirrored right bent cliff where nothing is drawn and slides to (3.3, 6.178); under the trial it goes straight to the wall and `Loose rock 3`, (3.3, 7.92) |
| fill behind the outside of the bend, 5 presses from the bent leg | all differ: under the trial the drawn left bent face stops the body before the fill |

## The bent faces under the trial (MEASURED)

- Pressed square into each bent face at 1..7 m from the bend: centre stops 0.2 m (one radius) off the drawn face at all 7 stations, both faces. Original: 0.961 to 3.795 m inside the drawn rock.
- Through both bends hugging a side, in and back, 4 walks: body at most 0.001 m into drawn rock (original 2.887 to 4 m). Going in, the side push holds the body once in each bend's corner, at (-1.158, 22.177) and (1.423, 22.203), until the side key is let go; the original holds it at the first of these too. Going back: no hold.

## Not reached, and what is UNKNOWN

- UNKNOWN: how the camp's own art draws its seven turned solids. If the camp draws them to match the collision as it is now, the patch would move their collision off their art. Not looked into: the camp is not mine.
- STATED, not measured: the scorpion's 1.6 x 3 m box turned 90 or -90 degrees covers the same ground.
- The patch was not run in the browser, and no walk past area 2 was stepped under it.
- The four turned solids that are floors or not active were not tested (the walk's floor height does not read the turn).
