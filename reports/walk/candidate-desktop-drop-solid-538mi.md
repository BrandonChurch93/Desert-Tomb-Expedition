# Candidate: a thing let go on the desktop stops short of a solid (whole-walk row G7)

Branch `candidate/desktop-drop-solid-538mi` (working branch `agent/desktop-drop-solid-538mi`), cut from
`join/candidate-494kn @ 0493e925bb38292b2ad2e52690351afbc672cf00`, as Ruling 538mi (lead, Dec 21, 2026, item 3)
orders. Not on top of my G2 or G6 candidates: this row needs none of their lines. The row is mine by Ruling 538mh.
Builder: `/root/king6_mpfb_figure_builder`. Every figure is marked MEASURED, STATED or UNKNOWN.
State of the unit: staging in code.

## The defect

STATED by King 7's builder (probe D4, mail of 1:14 PM): Q against the shut tomb door put the pry bar at z -0.207,
past the slab; it stayed `ground` with words above it and E took it back through the slab. The desktop's letting go
set the thing 0.75 m ahead with no test for a solid on the way.

MEASURED here: a walker held by the shut slab stands at z 0.540; 0.75 m ahead of him is z -0.210, free ground inside
the tomb. With the fix taken out, 4 of the 8 new tests fail
(`out/work/restart_dec21/ev/vitest_g7_file_without_fix.txt`, local evidence, not pushed).

The rule (`config/showcase.json`, `messages.note`): "behind a shut door or a dropped slab" is one of the places a
thing cannot be reached. Whether a thing put there by Q should instead come back after `returnSeconds` was not ruled;
this candidate takes the smaller way: the thing never gets there.

## What this candidate changes (one file of code, `src/walk/live-step.ts`, +15 -2)

Only inside the `if (!by) { ... }` block of `dropHeldLive` (the desktop's letting go; a headset hand takes the other
branch, untouched). Lines 638 to 652 of the new file:

- 638-641: four lines of comment.
- 642: `let ahead = 0.75;`
- 643-650: a loop of at most 76 points, 0.01 m apart, from the walker's feet out along his look. Each point is tried
  with the walker's own `resolveHorizontalCollision` (already imported) against the same solids the walker is held
  by, with a body 1 mm wide, so a point touches a solid only when it is in it. At the first such point,
  `ahead = max(0, (i - 1) * 0.01 - 0.1)` and the loop ends. If the walker's own point (i = 0) is in a solid, `ahead`
  stays 0.75 (see "What went worse").
- 651-652: the two old lines for `dropX` and `dropZ`, with `ahead` where `0.75` stood.

The shaft test and the landing height (floor + 0.08) below these lines are as they were and now read the shortened
point. Nothing else is touched: not `interactLive`, not the tick loop, not `src/hands/*`, not `src/ui/*`.

The builder's numbers, reversible: points 0.01 m apart; the thing lies 0.1 m short of the last free point; a walker
hard against a solid lets it go at his own feet (`ahead` 0).

## Proof (MEASURED; `src/walk/desktop-drop-solid.test.ts`, 8 tests)

The letting go is `dropHeldLive` with no hand (the Q key's path) and the walking is `stepLiveTicks` against the
layout's own solids as they start (every door shut). Run in node: no page, no headset, no emulator.

- The slab is where the layout gives it: centre [0, 1.6, 0.15], size [1.2, 3.2, 0.3].
- Walker walked into the shut slab by the live step, held at z 0.540: the pry bar lies at [0.000, 0.003, 0.450],
  0.090 m ahead of him, `ground`, on his side of the slab's outer face (z 0.3), at the floor + 0.08.
- Before the shut front, 20 places by 32 headings (640 lettings go): 347 landed short of 0.75 m, none at or behind
  z 0.3, none in a solid.
- Door open (slab and ring solids off, as the page has them): the thing lies exactly 0.75 m ahead, through the doorway.
- Open sand at Dig Camp (23.5, 50.6), 16 headings: exactly `x - sin(yaw) * 0.75`, `z - cos(yaw) * 0.75`, floor + 0.08
  (equal to the last bit, the old expressions).
- Walker held by the closed crate stack right of the tent at (19.604, 51.633): 0.75 m ahead of him was free ground on
  the far side of the stack; the pry bar now lies 0.180 m ahead of him, nothing solid between.
- All over the camp, 1712 lettings go (0.5 m apart, 8 headings): 1429 with a clear line landed 0.75 m ahead; 283 with
  a solid on the line landed short of it; none in a solid; nothing solid between the walker and the thing.

- A walker set by the test in the middle of the open tool crate: the thing lies exactly 0.75 m ahead, as before; after
  one walking tick he is out of the crate and the thing he lets go is in no solid.

With my neighbours' tests laid on this tree and taken off again (not in this candidate), MEASURED:
`src/ui/desktop-drop-key.test.ts` from `agent/keyroom-dropkey-r37 @ 34d9accc` (the Key Room builder's, 4 tests) and
my G6 `src/walk/doorway-heap-reach.test.ts` with its `simulation.ts` lines (6 tests): 10 of 10 green
(`out/work/restart_dec21/ev/vitest_g7_with_king2_and_g6.txt`, local). Not tried merged with G2 or with King 7's
Tomb Front candidate, which touches `dropHeldLive` just above this block: UNKNOWN.

Gates (MEASURED, on this branch):

- `npx tsc --noEmit -p .`: exit 0.
- `npx vitest run src/walk/desktop-drop-solid.test.ts src/walk/session-input.test.ts src/walk/out-of-reach.test.ts`:
  3 files, 31 tests, exit 0.
- `npx vitest run src`: 225 files, 1154 tests, exit 0, 216 s.

## What went worse, plainly

- The first whole run was red: 1 of 1153, `src/walk/session-input.test.ts` line 222 ("the desktop's press with no
  hand does what it did ... dropped 0.75 m ahead"). That test sets its walker at the pry bar's first place, which is
  inside the open tool crate's solid, and my first loop let the thing go at his feet there. I did not edit that test.
  The loop now leaves the plain 0.75 m when the walker's own point is in a solid. By the code read, the live step
  resolves him out of solids on every tick he moves, so this case is a test's, not play's; a walker standing still
  inside a solid is not moved out by a still tick (MEASURED: my first version of the new test showed it).
- My first test for "in a solid" used the hand branch's way (pushed further than the body's radius). It called a
  free corner between the cans and the crate stack a solid (two pushes add up). Replaced by the 1 mm body before
  anything was pushed.
- The desktop E still takes a thing from 3.2 m through a solid (`interactLive`); not this row, not changed.
- Not checked: the key room's slabs, the far door of the pillar hall and the escape's debris, each with its own
  drop test. The loop reads whatever solids the page has switched on, so they are covered by CODE only.
- The emulator and a headset: not run and not needed for this row (the headset hand takes the other branch).
