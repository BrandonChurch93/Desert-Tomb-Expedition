# Candidate: the state id follows the walker in hand play (whole-walk row G2, with the escape leg)

Branch `candidate/walk-state-ids-538mh` (working branch `agent/walk-state-ids-538mh`), cut from the judge-clean head
`join/candidate-494kk @ b2e7e75d9f63d7b0b80092404ae44cd2c21fd0fc`, as Ruling 538mh (lead, Dec 21, 2026) orders.
Builder: `/root/king6_mpfb_figure_builder`. Every figure is marked MEASURED, STATED or UNKNOWN.
State of the unit: staging in code.

## What was missing (MEASURED on the base, by reading the code and by the new test)

In hand play (the live step and the interact paths; the scripted performer does not count) the state id was written
in four places only:

- a press that does a thing (`interactLive` in `src/walk/live-step.ts`, the `targetStateId` of each `performAction`:
  `pillars_lit`, `pillars_mirrors_aligned`, `bridge_lit`, `bridge_extended`, `keyroom_trap_active`,
  `keyroom_unlocked`, `gallery_scorpion_defeated`, `burial_lit`, `burial_unlocked`, `burial_lid_open`,
  `escape_burial_start`);
- a set-back (`WalkSimulation.triggerSetBack`, `src/walk/simulation.ts:498`);
- the two gallery ids of the escape (`src/walk/simulation.ts:380-390`);
- the canyon mouth at the end (`src/walk/live-step.ts:176-178`, z >= 28.5).

So the id stayed `camp_arrival` from the camp to the first press in the hall of pillars, no id that stands for a place
(`ramp_top`, `bridge_near_ledge`, `gallery_entry` and the like) was ever written, and of the fifteen escape ids four
fired: `escape_burial_start`, `escape_gallery_start`, `escape_gallery_run`, `escape_canyon_mouth` (MEASURED by the
Escape builder, `/root/escape_unit_builder`, mail of 1:28 PM; the same seen here).

## What this candidate adds

`src/walk/live-states.ts` (new, 182 lines). Once a live tick it looks at the transitions the state table
(`src/walk/state-table.json`) gives for the state the walk is in, and records the next state as soon as what that step
asks for has come true. It writes no id of its own: every id is a node of the table, reached along the table's own
transitions, through the simulation's own `recordTargetState`.

- `LIVE_STATE_STEPS`: one condition for each `act` of the table that is not a set-back (60 steps, 59 acts; the 12
  set-back steps stay with `triggerSetBack`; MEASURED by the test). A condition is either a thing done, read from the
  mechanisms and the tools (`doorSealBrushed`, `pillarsOilLit`, `keyTaken`, torch lit and with the walker, ...), or a
  place reached, read from the walker's position: going in, `z <=` the z of the state's own point in the table;
  in the escape, `z >=` it.
- `nextLiveState(state)`: the state's own steps first, in the table's order; if none holds, a step of a state further
  on may be taken, passing over at most 2 states whose own step has not come true. Never over a way back, never over
  a set-back.
- `followLiveStates(sim)`: records each state that has come true, in order, each with the area the walker stands in
  (the table files all escape states under area 9; hand play keeps the area by position, as the base did for the
  two gallery ids).

### The escape leg (the Escape builder's eleven ids, in this same candidate)

All eleven now fire, each when the walker, going out, comes to the z of its own point (the places the Escape builder
mailed): `escape_burial_run` -107.375, `escape_keyroom_start` -70.0, `escape_keyroom_run` -68.0,
`escape_bridge_start` -65.0, `escape_bridge_ledge_run` -64.0, `escape_bridge_span_run` -59.5,
`escape_pillars_start` -53.0, `escape_pillars_run` -40.0, `escape_ramp_start` -28.0, `escape_ramp_run` -14.0.
One differs from the mail: `escape_tomb_front` fires at z >= 1.1, not at its own point 16.882. The table's step reads
"Clear the threshold [0, 0, 0] onto the sand drift [0, -0.1, 1.1]", and the Escape builder allowed "or tomb doorway
exit"; at 1.1 the id is written as he comes out of the door, before the front falls, not 15 m later in the court.
The old gallery lines (`simulation.ts:380-390`) and the canyon-mouth line (`live-step.ts:176-178`) are left as they
were; they and the follower write the same ids and neither writes one twice.

## Lines outside my own files (Ruling 538ma: each listed)

`src/walk/live-step.ts`, two lines added:

1. line 26: `import { followLiveStates } from './live-states';`
2. line 222, the last statement of the tick loop of `stepLiveTicks`, after `afterEachLiveTick?.();`:
   `followLiveStates(sim); // the state id follows the walker through the state table (whole-walk row G2)`

`src/walk/simulation.ts`, two lines changed in `recordTargetState` (lines 272 and 275), so that a caller may give the
area the walker stands in, as the private `recordAreaAndState(node, s.areaId)` at line 387 already does for the two
gallery ids. With no second argument it does what it did:

3. `recordTargetState(targetStateId?: string): void {` became
   `recordTargetState(targetStateId?: string, areaId?: string): void {`
4. `if (node) this.recordAreaAndState(node);` became `if (node) this.recordAreaAndState(node, areaId);`

`src/walk/live-motion.test.ts` (not my file; from the Dec 7 escape work), one expectation changed and one added, in
"records each outward gallery milestone once without replacing the physical room". The test puts a walker at
z -104.8 with the escape on and the id `escape_burial_start`, walks him out four ticks and expected the id unchanged.
He is past -107.375 there, so under this row the id is `escape_burial_run`:

5. line 26: `expect(s.stateId).toBe('escape_burial_start'); // room edge precedes the checkpoint` became
   `expect(s.stateId).toBe('escape_burial_run'); // room edge precedes the gallery checkpoint; past -107.375 the burial run is on (row G2)`
6. line 27, new: `expect(s.visitedStates).not.toContain('escape_gallery_start');` (keeps what the old line was
   there to prove: the gallery checkpoint is not yet written at the room's edge).

The rest of that test stands as it was and is green: each gallery id once, the room by position, and
`visitedAreas` without '9'. My first cut failed that last line (it recorded the table's area 9); lines 3 and 4 are
the mend.

No line of `interactLive`, `dropHeldLive`, `moveTo`, the table, or any other file is touched.
Against King 7's Front candidate and my press-words (494lf) the two live-step lines sit apart from theirs (theirs are
at the top of the tick loop, after `stepOneTick`, and in `interactLive` / `dropHeldLive`); not tried merged: UNKNOWN.

## Proof (MEASURED; `src/walk/live-states.test.ts`, 8 tests, all through `stepLiveTicks` and `interactLive` alone)

- The table and the follower fit: every act that is not a set-back has its condition and no condition is for an act
  the table lacks; at the start nothing has come true.
- Camp, no tools: `camp_arrival > front_canyon_entry`, and 2 m back inside the camp `camp_arrival` again; a step to
  and fro on the line writes nothing more.
- Camp, tools then torch: `camp_arrival > camp_tools_taken > camp_torch_lit > front_canyon_entry`.
- Camp, torch alone: `camp_arrival > camp_torch_lit > front_canyon_entry`.
- Camp, map read then out: `camp_arrival > camp_map_read > front_canyon_entry` (the flag is set by the test: this
  base has no hand path to the map; my map candidate 494kv adds one).
- A fall off the near ledge with no bridge: set back to (0, -55.0), id `bridge_near_ledge`, and the follower does not
  write `bridge_crossing`.
- The whole walk by hand, start to the canyon mouth at night, one run: 30 ids on the way in, in the table's order,
  `camp_arrival > camp_tools_taken > camp_torch_lit > front_canyon_entry > front_door_seal > front_seal_cleared >
  front_door_open > ramp_top > ramp_dart_trap > ramp_past_trap > pillars_entry > pillars_lit >
  pillars_mirrors_aligned > bridge_near_ledge > bridge_lit > bridge_extended > bridge_crossing > bridge_far_ledge >
  keyroom_entry > keyroom_trap_active > keyroom_unlocked > gallery_entry > gallery_approaching >
  gallery_scorpion_fight > gallery_scorpion_defeated > burial_entry > burial_lit > burial_unlocked > burial_lid_open >
  escape_burial_start`; then all 15 escape ids in the table's order, ending `escape_canyon_mouth`; 0 set-backs on
  the way in and 0 in the escape on this route; the area is never '9'.

Gates (MEASURED, on this branch):

- `npx tsc --noEmit -p .`: exit 0.
- `npx vitest run src/walk/live-states.test.ts src/walk/live-motion.test.ts`: 2 files, 19 tests (8 mine), exit 0.
- `npx vitest run src`: 223 files, 1144 tests, exit 0, 212 s (the first full run, before lines 3 to 6, was 1 failed of
  1144: the `live-motion.test.ts` test named above).

## What went worse, plainly

- The pass-over rule is mine, not the table's. The table has no step from `camp_map_read` or `camp_tools_taken`
  straight to the canyon, yet a walker can leave the camp from either. Without a rule the id would stick; with it
  the follower takes the next step on that has come true and leaves the passed states unwritten (they are not in
  `visitedStates`). The numbers 2 (states passed over at most) and 2.0 m (how far back into the camp counts as back)
  are the builder's own: STATED, not from the brief.
- `ramp_brazier_lit` is written only if the brazier is lit while the id is `ramp_top` (the table's one way to it).
  Lit later, nothing is written. The whole-walk test does not light it.
- Leaving the treasury records the table's target as it stands: `exit_treasury_to_hall` goes to `pillars_lit` even
  when the oil is not lit. The treasury steps are covered by the fit test only; no hand walk through the treasury is
  in the test: UNKNOWN in play.
- A press with a `targetStateId` can set an id that is earlier or later than the follower's (for one, the key taken
  from a state before `keyroom_entry`). The follower then goes on from where that left it. Not seen on the tested
  route; other orders UNKNOWN.
- The follower runs after `afterEachLiveTick`, so that callback sees the id one tick late.
- An existing test went red on my first full run (`src/walk/live-motion.test.ts`, 1 of 1144) and I changed one of
  its expectations (lines 5 and 6 above). That is another builder's test; the change is the least I could find that
  keeps what it proves.
- `recordTargetState` also writes the node's unit into `state.unit`, so the unit named in hand play now follows the
  id. The mask press itself still records `escape_burial_start` under the table's area 9 (base behaviour, untouched),
  so `visitedAreas` holds '9' after the mask in a real walk, as before.
- A test set-up that puts a walker deep in the tomb with the id still `camp_arrival` (the second test of
  `live-motion.test.ts` does; how many others do is UNKNOWN) now gets `front_canyon_entry` written, since he is out
  of the camp. No older test minded (the full run is green); a real walk cannot get there.
- `src/walk/desktopEncounter.ts:114` still writes `stateId` straight; not mine, not touched.
- The only reader of the id on the page that I found is the status readout (`src/core/engine.ts:3320`). Nothing was
  looked at in a browser or a headset: a real Quest 3 is UNKNOWN.
- The dart set-back on the ramp was not reached by my test walker (it did not tread the stone in 400 ticks), so the
  set-back proof is the bridge fall only.
- The dark way over the bridge (`pull_bridge_chain_dark`, chain pulled with the oil unlit) is in the fit test only.
- Not tried merged with 494kl, 494kv, 494lb or 494lf.
