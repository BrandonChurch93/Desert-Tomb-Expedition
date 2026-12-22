# Candidate: state ids in hand play, re-cut on the join's tip (494lm and 494lq together; Ruling 538ns)

Branch `candidate/state-ids-recut-538ns` (working branch `agent/state-ids-494lm-recut2`).
Base: `origin/join/candidate-494lj-494lp-494ls @ 723e5d4e42ce81873109d26c727515e874a96a66`.
Builder: `/root/king6_mpfb_figure_builder`. Every figure is marked MEASURED, STATED or UNKNOWN.
State of the unit: staging in code.

It takes the place of both held candidates:

- 494lm, `candidate/walk-state-ids-538mh @ 12e13df3` (the follower), here as commit 1, picked onto the tip;
- 494lq, `candidate/state-ids-mouth-mask-494lm @ 3fe06334` (the last id waits for the mask), here as commit 2;
- commit 3 is the re-cut itself: what the tip has that the old base had not.

The three belong together. 494lm alone on this tip is red, as it was on 494kn (the last id written at the mouth
without the mask; see `reports/walk/candidate-state-ids-mouth-mask-494lm.md`). Join the branch's tip, not commit 1 alone.

## Why it was held (MEASURED on `e1f7a4ce`, the tip the Joiner stood on)

The two old commits picked onto `e1f7a4ce`, nothing else (on `723e5d4e` without the fix: not run, UNKNOWN; the
lines at that place are the same there): `src/walk/live-ramp.test.ts` + `src/walk/live-states.test.ts`,
20 tests, 3 failed, exit 1 (`out/work/restart_dec21/recut/before.log`, 6,655 bytes,
sha256 ed4005116e223feb3bf73ffab98bc46ff46c2388b878809c82fac092de78dbea).

1. `live-ramp.test.ts:208`, `expected 'ramp_brazier_lit' to be 'ramp_top'`. The Entry Ramp's hand play (Ruling 538ly)
   came into the join after my base. A foot on the raised stone sets the walker back to the top and
   `triggerSetBack` writes `ramp_top`. The brazier stays lit over a set-back, so on that same tick my follower found
   the top's own step (`light_ramp_brazier`) already true and wrote `ramp_brazier_lit` over the set-back's id.
2. `live-states.test.ts:186` and `:237`, `walk to (0, -28) stalled at (0.000, -2.513)`. My two tests walked straight
   down the ramp at x 0, over the stone (x -0.25 to 1.15, z -8.247 to -7.347). On the tip that is a set-back to the
   top each time, for ever. A fault of my tests' path, not of the follower.
3. Not in the Joiner's list, hidden behind 2: further on the same two tests pressed once for the four mirrors.
   On the tip each mirror has its own press at its own stand (Ruling 538ma). `expected 'none' to be
   'align_four_mirrors'` at the first press once the ramp was passed.

## What the re-cut changes (commit 3; MEASURED by `git diff --numstat`)

- `src/walk/live-step.ts` (+3 -1 on commit 2): the follower is not called on the tick of a set-back. That tick's id
  is the set-back's own return state; the follower goes on from the next tick. One line and its comment.
- `src/walk/live-states.test.ts` (+90 -2 on commit 2): the walk passes the stone on its left, by the two points
  of `src/walk/live-ramp.test.ts` and of `src/world/escape/escapeOrdinaryPlay.test.ts` ([-0.9, -6.5], [-0.9, -9.2]);
  the four mirrors are turned each at its own stand (the stands of `escapeOrdinaryPlay.test.ts`); and two new tests
  of the dart trap by hand: a foot on the stone (the id is `ramp_top` on the tick of the set-back,
  `ramp_brazier_lit` one tick later, then round the stone to `ramp_past_trap`), and the stone pressed with the pry
  bar from beside it (no set-back, straight over it to `ramp_past_trap`).
- this note.

No test of another builder is changed. `src/walk/live-states.ts` is as in 494lq, byte for byte.

## Hook lines outside my own files (the whole candidate against `723e5d4e`)

- `src/walk/live-step.ts`, line 43: `import { followLiveStates } from './live-states';`
- `src/walk/live-step.ts`, lines 369-371, the last lines of the loop in `stepLiveTicks`, after the gallery's state
  lines, the scorpion's strike and `syncScorpionCollider(...)`:
  two comment lines and `if (s.danger.setBackCount === setbacks) followLiveStates(sim);`
- `src/walk/simulation.ts`, `recordTargetState(targetStateId?: string, areaId?: string)`: the second, optional
  argument, handed on to `recordAreaAndState(node, areaId)` (+2 -2). Callers with one argument behave as before.
- `src/walk/live-motion.test.ts` lines 26-27 (+2 -1), as accepted with 494lm.

The join's own lines at that place are kept as they are and run first. The gallery's lines there write
`gallery_approaching`, `gallery_scorpion_fight` and `gallery_scorpion_defeated` themselves; the follower then finds
those ids already written and writes nothing over them (MEASURED: the whole walk's list has each of them once).

## Proofs (MEASURED)

On this tree (the tip `723e5d4e` + the three commits):

- `npx tsc --noEmit -p .`: exit 0 (`out/work/restart_dec21/recut/tsc.log`).
- `src/walk/live-ramp.test.ts` + `live-states.test.ts` + `live-motion.test.ts`: 3 files, 33 tests (12 + 10 + 11), all
  passed, exit 0 (`out/work/restart_dec21/recut/three-after.log`, 3,857 bytes,
  sha256 eab4483dba3ca67dae5a6bc27140859072deca2057fa66892851d2e164d74f93).
- The whole suite with two workers, `npx vitest run --maxWorkers=2` (Ruling 538ns), with `dist` in place:
  282 files, 1,546 tests, all passed, exit 0, 601.06 s
  (`out/work/restart_dec21/recut/full-2workers-run2.log`, 560,113 bytes,
  sha256 9d3cd53c64b9bfdffdd5aace00a92d646fa4b0e145931eb38844c709034e18d8).
- The same run before it, started with `dist` deleted: 282 files, 1 failed; 1,546 tests, 2 failed, exit 1, 693.26 s.
  Both failures are `tools/live-shader-guard.test.mjs`, `no built site at .../dist: run npm run build first`
  (`out/work/restart_dec21/recut/full-2workers.log`, 561,897 bytes,
  sha256 a79f176ca653e166c6be22924d4eb75e0fc291ec8d319405693fe4e4edf85174). That file alone once the suite had
  built `dist`: 2 tests, all passed, exit 0 (`out/work/restart_dec21/recut/shader-guard.log`, 600 bytes,
  sha256 3935c153038ea5fa00be695af5b39cebc825d14123b3717a3fc8817f7ce96acd).
- The whole walk by hand on this tree, from the test's own print: 30 ids on the way in, 15 in the escape, each
  escape id once and in the table's order, 0 set-backs; the dart set-back's list
  `ramp_top > ramp_brazier_lit > ramp_dart_trap > ramp_top > ramp_brazier_lit > ramp_dart_trap > ramp_past_trap`.

The logs are local evidence (not on this branch).

## What went worse, plainly

- The held candidate was mine and was green only on a base that the join had already left behind. The ramp's hand
  play and the mirrors' own presses were in the join line before the Joiner came to 494lm; I had not run it there.
- The first whole-suite run on this tree ended exit 1: `tools/live-shader-guard.test.mjs` needs a built `dist`, and I
  keep `dist` deleted between runs. Another test of the suite builds it, but later in the run. Nothing of this
  candidate is in those two tests.
- A press that lights the brazier from beyond the trap's line writes `ramp_brazier_lit` after `ramp_dart_trap`
  (the ramp press's own target id, `interactLive`); the follower writes `ramp_dart_trap` again on the next tick.
  MEASURED in the pry-bar test: `ramp_top > ramp_dart_trap > ramp_brazier_lit > ramp_dart_trap > ramp_past_trap`.
  Every id is a node of the table, but the list steps back once there. Not changed here: the press is the Entry
  Ramp's line.
- After a dart set-back with the brazier lit the id is `ramp_top` for one tick only, then `ramp_brazier_lit`.
- A headset: UNKNOWN. Run in node only; no emulator run for this (no hand or press path changes).
