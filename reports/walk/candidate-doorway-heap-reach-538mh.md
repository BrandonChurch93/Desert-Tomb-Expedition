# Candidate: a thing left inside when the tomb front falls comes back (whole-walk row G6)

Branch `candidate/doorway-heap-reach-538mh` (working branch `agent/doorway-heap-reach-538mh`), cut from
`join/candidate-494kn @ 0493e925bb38292b2ad2e52690351afbc672cf00`, as Ruling 538mi (lead, Dec 21, 2026, item 3)
orders. Not on top of my G2 candidate: this row needs none of its ids. The row is mine by Ruling 538mh.
Builder: `/root/king6_mpfb_figure_builder`. Every figure is marked MEASURED, STATED or UNKNOWN.
State of the unit: staging in code.

## The defect

STATED by King 7's builder (probe E5, mail of 1:14 PM): the mask let go in the doorway at z 1.45, the front fell
(heap on), and the mask stayed `ground` at 4 s and 12 s, with no return. `markThingsOutOfReach` in
`src/walk/simulation.ts` had cases for a dropped key-room slab and for the sand of the escape, none for the heap.

MEASURED here: with the new case switched off, 3 of the 6 new tests fail (mask stays `ground`; pry bar and headset
mask never come back): `out/work/restart_dec21/ev/vitest_g6_file_without_case.txt` (local evidence, not pushed;
that run was on 494kk, where I first cut this, before the lead named 494kn).

The rule (`config/showcase.json`, `messages.note`): a thing that cannot be reached "is back at returnsTo after
returnSeconds, with no message, so nobody is stuck ... the places named are the known ones, not the whole rule."

## What this candidate changes (one file of code, `src/walk/simulation.ts`, +35 -1)

1. Import: `import { ESCAPE_DOORWAY_HEAP } from '../world/escape/spec';` (that file imports nothing; the heap's box
   there is the layout's: centre [0, 0.05, 1.65], size [6.0, 2.5, 2.7]; MEASURED by the test against
   `world/layout.json`).
2. New exported `TOMB_FRONT_HEAP_SOLID_FROM = 0.85` and `thingIsBehindFallenFront(escapeActive, collapseProgress,
   x, z, walkerZ)`, above `class WalkSimulation`. True when the escape is on, the front has fallen 0.85 or more (the
   number the heap's collider is switched on by, `src/scenes/blockoutCore.ts:2924`), the walker is out past the heap
   (z > 3.0), and the thing lies either in the tomb behind the heap (z < 0.3) or under the heap's box
   (z 0.3 to 3.0, x -3 to 3).
3. In `markThingsOutOfReach`: the sand case now ends with `continue` after it marks a thing (no change in what it
   does), and after it the new case calls `thingIsBehindFallenFront` and marks the thing with the existing
   `markToolUnreachable`. The return after `messages.returnSeconds` (8 s) is the tool system's own, untouched.

No other file of code is touched: not `live-step.ts`, not `src/hands/*`, not `src/world/escape/*`.
My G2 candidate (494lm) changes two lines of this same file in `recordTargetState`; these lines are apart from
those. Not tried merged: UNKNOWN.

## Proof (MEASURED; `src/walk/doorway-heap-reach.test.ts`, 6 tests)

The escape is seeded by the test (walker set in the doorway with the escape on and the thing in his hand). The
letting go is `dropHeldLive` (the desktop's, and one case with a headset hand) and the walking is `stepLiveTicks`
against the layout's own solids, the heap switched on as the page switches it.

- The heap is where the layout gives it.
- Places: under the heap and behind it count; beside the heap on the court (x 3.2), on the court side (z 3.05),
  the front not yet at 0.85, no escape, or a walker not yet clear of the doorway do not.
- Desktop, mask let go at z 1.45 facing out: it lies at z 2.200 and stays `ground` every tick until the heap is
  solid (walker at z 7.452); that tick it is `unreachable`; it is back in the main hand 408 ticks after the walker
  stopped at z 9.012 (`returnSeconds` 8 s is 480 ticks; the ticks he spent walking from 7.452 to 9.012 were not
  counted apart); no words for it at any tick.
- Desktop, pry bar let go facing in from z 0.9: lies at z 0.150, behind the heap; rides again within 8 s; no words.
- Headset hand (other hand) lets the mask go at (0.3, 1.75): back in the other hand within 8 s.
- A mask let go out on the court at z > 3.0 stays where it lies after the front falls.

Gates (MEASURED, on this branch):

- `npx tsc --noEmit -p .`: exit 0.
- `npx vitest run src/walk/doorway-heap-reach.test.ts`: 6 tests, exit 0.
- `npx vitest run src`: 225 files, 1152 tests, exit 0, 222 s (on 494kk, before the recut: 223 files, 1142 tests,
  exit 0).

## What went worse, plainly

- The escape is seeded, not walked from the start: no whole hand walk in this test. This base has no helper for
  one (my G2 test, 494lm, has it; not on this base).
- I built and first gated this on 494kk (Ruling 538mh), then moved the same change, unaltered, to 494kn when
  Ruling 538mi named it, and ran the gates again there.
- Every thing lying on the ground anywhere in the tomb (z < 0.3) now comes back 8 s after the front falls, not only
  one in the doorway. That is the rule as I read it ("inside after the tomb front falls"); the reading is mine: STATED.
- The first cut of my test was wrong twice (it read the fall one tick early, and set a hand without `lastHand`);
  both were test faults, mended in the test.
- A thing beside the heap but against the tomb's front wall (|x| > 3, z 0.3 to 3.0) is left as reachable; whether
  fallen stone covers it in the picture is UNKNOWN (no render looked at).
- The headset case uses a hand position given by the test; a real Quest 3 is UNKNOWN. No browser.
- Not tried merged with 494kl, 494kv, 494lb, 494lf, 494lm or King 7's Front candidate: UNKNOWN.
