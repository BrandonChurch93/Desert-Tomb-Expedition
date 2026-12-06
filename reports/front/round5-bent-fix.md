# final — Front round 5: a front-only correction for the two bent canyon solids (trial; not applied)

Branch `agent/front-bent-fix-r5` (from the R4 trial tip `d817e8ff`). Nothing under `src/scenes/` is changed on any
branch. The patch is a file for the lead. The R4 global four-sign patch stays unapplied. Over 250 words (about 700 with the table).

## The patch (STATED from its text; MEASURED where marked)

`reports/front/round5-bent-fix.patch` — one file, `src/scenes/colliders.ts`, 14 lines added, 4 removed, sha256
`7ddf4c44…f8bf`. Inside `resolveHorizontalCollision` the turn of two solids, named in a set, is read the way the
drawing reads it; every other solid takes the same code path with the same number as before:

- `Cliff, left of the bent canyon, out to the face at the mouth`
- `Cliff, right of the bent canyon, out to the face at the mouth`

The collider list and each `turnYRad` are untouched. MEASURED: `git apply --check` exit 0 on this branch and on the
art branch; undo with `git apply -R`. For the browser test only, the patch was applied in my working tree, never
committed, built (exit 0) into a copy of `dist/`, and reverted with `git checkout`.

## Real browser walk, from the camp (MEASURED)

Page in live mode, rough tier, 480x270, software drawing. Two builds of one source: without the patch (code
`2854d851ce90`) and with it (`5f1f150f3848`). The walker starts at the camp's start (25.556, 55.011). `KeyW` is held
through the browser's keyboard, `ShiftLeft` too when running; the view is turned by mouse-move events handed to the
page's own handler. Places are read from the page's state each tick. Script and four full records (every tick's
place): `reports/front/round5-bent-fix/`.

| | without, walking | with, walking | without, running | with, running |
|---|---|---|---|---|
| pressed into the left bent face, 5 m from the bend: centre | 2.580 m inside drawn rock | held 0.200 m off the face | 2.559 m inside | held 0.200 m off |
| pressed into the right bent face | 2.547 m inside | held 0.200 m off | 2.654 m inside | held 0.200 m off |
| centre line camp → mouth → bend → court mouth → back out (15 legs) | all reached | all reached | all reached | all reached |
| body edge nearest a drawn bent face on that line | 0.850 m | 0.823 m | 0.916 m | 0.910 m |
| ticks; wall seconds | 4,530; 180 | 4,341; 255 | 2,360; 99 | 2,400; 93 |

Body radius 0.2 m, so "0.200 m off" is the body's edge on the drawn face.

## The engine's own step (MEASURED, `src/world/front/bentFix.test.ts`, exit 0, 4 tests)

The engine's own functions, given a list in which only those two solids' turn is negated (what the patch computes):

- 264 colliders; 2 differ; the other 262 are the same object in both lists, 13 of them in area 1 (the camp), and the
  one collider named for a creature.
- 60,000 seeded points over the outside: the answer changes only where a bent cliff is met; of 7,306 points on the
  camp's ground none changes.
- Pressed into each bent face at 1…7 m from the bend, walking and running: centre 0.200 m off the drawn face at all
  28; without the fix 0.17 m off to 3.8 m inside.
- Camp start → court mouth and back, down the middle, walking (2,458 ticks) and running (1,229): the same place at
  every tick with and without the fix.

## Screenshots (proof branch `agent/front-quality-r1-proof`, `proof/front_r5/`)

The page as it stood at the end of each press, 480x270, unmarked; listed in the round's final report.

## Not reached

- Pressing at other stations than 5 m in the browser (the engine test covers 1…7 m).
- The headset session; a walk through the door and beyond.

## What went worse, plainly

- The browser steering polls the page, so two browser runs are not tick-for-tick alike (camp legs 47 against 51
  ticks); the tick-for-tick comparison is the engine test, not the browser.
- Software drawing ran slower than real time (about 17 to 26 ticks a second); each tick's step is still the engine's.
- The fix reads two solids by name. If their names change, it silently stops applying.
- It leaves the other eight turned solids as they are (R4 sweep), by the brief.
