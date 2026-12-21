# Candidate: the walk does not end at the canyon mouth without the mask (a fix to 494lm, row G2)

Branch `candidate/state-ids-mouth-mask-494lm` (working branch `agent/state-ids-mouth-mask-494lm`).
Base: `candidate/walk-state-ids-538mh @ 12e13df3ca…` (gated IN as 494lm, not joined yet) merged onto
`join/candidate-494kn @ 0493e925` (trial merge `613c1e8e`), since the defect shows only where the two meet.
Builder: `/root/king6_mpfb_figure_builder`. Every figure is marked MEASURED, STATED or UNKNOWN.
State of the unit: staging in code.

## What was wrong (MEASURED)

Found while stacking all my gated candidates on one tree to play the camp start to finish
(494kn + 494lr + 494ly + 494lv + 494mp + 494kv + 494lb + 494lf + 494lm + 494lp): `npx vitest run src` there gave
233 files, 1213 tests, 2 failed, exit 1.

1. A person who lets the mask go in the canyon and walks out to the mouth without it ended the walk.
   The Escape builder's rule (Ruling 538ly, in the join line since 494kn: `src/walk/live-step.ts`, `moveTo`, "mask in
   a hand and z >= 28.5") holds the last id back until he has the mask. My follower of 494lm
   (`src/walk/live-states.ts`, `walk_to_canyon_mouth_end`) wrote `escape_canyon_mouth` by the place alone, so it
   wrote the id the rule holds back. On the plain merge of 494lm onto 494kn (`613c1e8e`, nothing else):
   `src/world/escape/escapeOrdinaryPlay.test.ts:367` fails, `expected 'escape_canyon_mouth' not to be
   'escape_canyon_mouth'`; 13 tests, 1 failed, exit 1. So the join of 494lm would have gone red there.
2. My own whole-walk test of 494lm walked to within 0.35 m of [-1.2, -55.2] and then asked for `bridge_near_ledge`,
   whose line is z -55.0. A stop 0.35 m short of that point can lie at z -54.97, short of the line. Whether it does
   hangs on the tick the walker arrives on, and that shifts with any change to the way through the camp. On the
   stacked tree it fell short: `src/walk/live-states.test.ts:249`, `expected 'pillars_mirrors_aligned' to be
   'bridge_near_ledge'`. On `613c1e8e` alone it did not fall short. A fault of the test, not of the follower.

## What this candidate changes (2 code files, +23 -3 on `613c1e8e`; with this note, 3 files)

- `src/walk/live-states.ts` (+8 -1): `walk_to_canyon_mouth_end` holds only when the walker is at the mouth and the
  mask is in one of his hands (the end state's own words in `src/walk/state-table.json`: "gold burial mask in main
  hand"). Without it the id waits; with it, it is written as before. No other step is touched.
- `src/walk/live-states.test.ts` (+15 -2): the walk to the near ledge goes to within 0.1 m of its point; and in the
  whole walk the mask is let go in the canyon (the desktop's letting go), the walker goes out to the mouth and stands
  a second there (the id stays `escape_tomb_front`, `escape_canyon_mouth` is not in the list), goes back, takes the
  mask up with the press, goes out again, and the id is written. All fifteen escape ids, each once, in the table's
  order, as before.

No hook line outside my own two files. No new part. No asset. Nothing drawn changes.

## Proofs (MEASURED)

- `npx tsc --noEmit -p .`: exit 0 (`out/work/restart_dec21/stack/tsc_fix_b.txt`).
- `npx vitest run src`: 225 files, 1154 tests, all passed, exit 0, 217.66 s
  (`out/work/restart_dec21/stack/vitest_src_fix.txt`, 518349 bytes, sha256 0beee052b09127d1c0f7cd9c89fde214515cbe1285cc0728155fe9715ba487f0).
- The two files alone, before the fix on `613c1e8e`: 13 tests, 1 failed, exit 1
  (`out/work/restart_dec21/stack/vitest_two_before_fix.txt`, 5222 bytes, sha256 077f1a4df5207c08c4b1865f769a476550bb1e29a88963753d377d3e8a1cad3c).
- The two files alone, with the fix: 13 tests, all passed, exit 0
  (`out/work/restart_dec21/stack/vitest_two_after_fix.txt`, 3353 bytes, sha256 14d6c2762bc953ea94cad8c78be73ea752f45342f6802fad7570c2eef9ec6d18).
- The stacked tree before the fix: 233 files, 1213 tests, 2 failed, exit 1
  (`out/work/restart_dec21/stack/vitest_src_stack.txt`, 545885 bytes, sha256 e1e49603db0ca4c53d3ddbf3644cda85052fe518b87a05429c9e4a9bbbefee18).

The logs are local evidence (not on this branch).

## What went worse, plainly

- The defect was in a candidate of mine that is already gated IN (494lm). It was green on its own base
  (`join/candidate-494kk`), which did not yet have the Escape builder's rule; I did not test it against the join line
  as it then stood.
- On the candidate's own base alone (`12e13df3`) the new lines of the test cannot be green: there `moveTo` still
  writes the last id by the place alone. That is why this candidate stands on the merge with 494kn.
- The stacked tree with this fix on it is not yet run in full (next, on my own machine; reported when it has run).
- A headset: UNKNOWN. Run in node only; no emulator run for this (no hand or press path changes).
