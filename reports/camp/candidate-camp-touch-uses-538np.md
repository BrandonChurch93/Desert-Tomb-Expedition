# Candidate: the camp's two uses by touch in a headset session (Ruling 538np)

Branch `candidate/camp-touch-uses-538np` (working branch `agent/camp-hand-touch-uses`), cut from
`join/candidate-494lh @ 225907f904df0405c626219488ce01cf2df7dcd3` (committed 2026-12-22T02:12:05Z, MEASURED by git),
the newest join at 7:30 PM MST, Dec 21, 2026. As Ruling 538np (lead, 7:32 PM) orders: "no-press use for a held tool
(unlit torch held at the lamp flame lights; pry bar held at a shut lid levers it), failing-first test, cut from the
newest join origin/join/candidate-494lh @ 225907f9. You may add the one hook in src/walk/session-input.ts: keep it
additive, change nothing in the desktop keys path or the controller trigger path".
Builder: `/root/king6_mpfb_figure_builder`. Every figure is marked MEASURED, STATED or UNKNOWN.
State of the unit: staging in code.

## The gap

MEASURED in the headset emulator on the trial stack `agent/walker-trial-all-538ng @ 4e21d30b` (reported 7:30 PM): a
wearer with tracked hands, the torch in one hand and the pry bar in the other, had no use left in the camp. A tracked
hand has no trigger and both hands were shut already. The unlit torch held 0.05 m over the lamp's flame for 30 ticks
stayed unlit; the bar held at a shut lid for 30 ticks opened nothing. The torch lit only by the pinch of the other,
empty hand near the lamp, and a lid opened only by the pinch of an empty hand at it with the bar on its loop. The Key
Room's and the gallery's wall torches already light by touch (`tryTouchLightKeyRoomTorch`,
`tryTouchLightGalleryTorch`); the camp had nothing of the kind.

## What this candidate changes

`git diff --numstat 225907f9 HEAD` (code commit `2b2bf0c9cfbbfc3a10444e8d4433900894a40cea`):
`src/walk/session-input.ts` +5 -0, `src/world/camp/campTouchUse.ts` +74 (new), `src/world/camp/campTouchUse.test.ts`
+302 (new).

`src/world/camp/campTouchUse.ts` (my own file), `campTouchUses(state, handAt)`:

- The torch is unlit and in a hand, and that hand is within `CAMP_LAMP_TOUCH_M = 0.65` m (three dimensions) of the
  lamp's fire point [24.36, -0.2, 52.154]: `lightWalkerTorch`, action `light_torch`, detail "Lit torch at camp oil
  lamp" (the press's own words).
- The pry bar is in a hand, and that hand is within `CAMP_CRATE_BAR_TOUCH_M = 0.46` m (three dimensions, by
  `distanceToCrateBox`) of a camp crate that is shut and has nothing standing on it: its lid opens, the count follows,
  action `pry_camp_crate`, detail "Levered open the <crate>" (the press's own words). The nearest such crate; one a
  call.
- The two reaches are the tools' own lengths, up to the next 10 mm: the torch's model is 0.624 m long and the pry
  bar's 0.456 m (MEASURED from `public/assets/tools/*.glb` by the test). Neither has a key in
  `config/showcase.json`: the builder's numbers.
- Only the hand that holds the tool counts. A lit torch, a torch on the ground, a bar on its loop, an open crate and
  the two crates under the stack do nothing.

`src/walk/session-input.ts` (shared), the hook lines outside my own files, all new, nothing removed or changed:

- line 9: `import { campTouchUses } from '../world/camp/campTouchUse';`
- lines 282-285, in `stepSessionFrame`, after the gallery's touch-light block and before `for (const e of events) {`:

```ts
  // Area 1 (camp): the hand that holds the unlit torch at the lamp's flame lights it, the hand that holds the pry bar at a shut crate levers its lid, with no press.
  for (const u of campTouchUses(sim.state, (slot) => { const h = sample[slot === 'main' ? MAIN_SIDE : OTHER_SIDE]; return h ? sessionToWorld(st, sample, w, h.position) : null; })) {
    out.actions.push({ hand: u.hand, kind: 'use', at: u.at, action: u.action, detail: u.detail });
  }
```

The desktop keys path (`interactLive` without a hand), the controller's trigger path (`useOnly`), `mapSessionSample`,
`interactLive` and `dropHeldLive` are not touched: every press does what it did. Nothing in `world/layout.json`,
`config/*` or `kit/*` is touched. The lines were mailed to Hands (`/root/hands_unit_builder`), the session's builder
(`/root/headset_session_builder`) and the Judge at 7:40 PM, before any push.

## Tests

`src/world/camp/campTouchUse.test.ts`, new, 10 tests. The two plays (tracked hands, and controllers) are hand-driven:
a fresh walk, session frames alone through `stepSessionFrame` (the head, two hands, the other hand's stick, a squeeze
or a pinch). No walker is placed and nothing is set in them. The three checks under "what does not light or lever"
set a state by hand, and say so.

Failing first (MEASURED): the same test file on `join/candidate-494lh @ 225907f9` without the fix: 6 failed, 4
passed, exit 1 ("expected [] to deeply equal [ [ 'other', 'use', ... ] ]" at the lamp; "right_edge: expected [] to
deeply equal [ [ 'main', 'use', 'pry_camp_crate' ] ]" at the first crate).

## Proof in node (all MEASURED on this candidate, `stepSessionFrame`, both kinds of hand the same)

1. He takes the torch into the other hand, the disc to where it rides, the pry bar into the main hand: both hands shut.
2. At [24.318, 51.175], 1 m south of the lamp, hands hanging, the torch hand is 1.052 m from the flame: unlit. Held
   0.700 m from the flame for 30 ticks (0.663 m from the head): unlit. Held 0.600 m from it (0.711 m from the head):
   lit at that tick, `other hand use: light_torch`, no press. 30 ticks on: no further action.
3. The three crates that can be opened, the bar carried at the shoulder on the way. Crate at the right edge: he stands
   at [25.607, 52.398], the bar hand 1.022 m from the box: shut; the bar hand at the lid (0.386 m from the head,
   0.030 m from the box): lids 00000 > 00001. Top crate of the stack: at [20.279, 51.006], 0.607 m: shut; at the lid
   (0.694 m from the head): 00001 > 00101. Crate left of the tent: at [19.502, 54.332], 1.030 m: shut; at the lid
   (0.434 m from the head): 00101 > 00111. Each one `main hand use: pry_camp_crate`; 30 ticks on at the open crate:
   no action.
4. Every action after the things were taken: use light_torch, use pry_camp_crate three times. No hand was opened or
   closed.
5. What does not: the torch lit already; the torch on the ground; the unlit torch in the main hand hanging 1 m off
   and the empty other hand at the flame (then the main hand at the flame: lit). The bar on its loop; the bar in the
   other hand hanging and the empty main hand at the lid. The bar hand 0.50 m over the lid: shut; 0.44 m over it:
   levered. The bar hand 0.1 m beyond the far end of a crate under the stack, more than 0.46 m from the top crate:
   nothing opens in 30 ticks.

## Proof in the headset emulator (MEASURED; iwer 2.9.2, Quest 3 profile, rough tier; not a headset)

The whole camp start to finish by headset hands, one session each, nothing seeded, no walker placed, no mechanism
set (`out/work/restart_dec21/trial/xr-camp-playthrough-touch.mjs`, a trial script, not in the tree).

On the trial stack `agent/camp-touch-trial-538np @ ac187e9c` (local; the camp stack `agent/walker-trial-all-538ng @
4e21d30b` merged with this candidate, which brings join 494lh with it):

- Controllers: 46 of 46 checks, 8 of 8 steps, exit 0, 5,123 ticks.
- Tracked hands: 46 of 46 checks, 8 of 8 steps, exit 0, 5,178 ticks.
- Before this candidate, same stack, the earlier script: controllers 37 of 38 and 7 of 8; tracked hands 38 of 39 and
  7 of 8 (the one FAIL in each was the script's own arm bound at the stack, mended in this script: the way now ends
  at the stack's long side and the hand at its lid is 0.756 m from the head).
- The lamp. He stands at [24.328, 51.170], 0.985 m from the lamp, the torch hand at his waist 0.924 m from the flame:
  unlit. The hand is brought toward the flame 0.02 m a step, no press. Controllers: unlit for 12 steps, lit when the
  session reads the hand 0.649 m from the flame; one step before, at 0.669 m, unlit. Tracked hands: unlit for 10
  steps, lit at 0.639 m; one step before, at 0.659 m, unlit. `other hand use: light_torch`; 30 ticks on: no action;
  the state id is `camp_torch_lit`.
- The crates. Standing 0.200 m outside each box for 30 ticks with the bar at his shoulder (1.000 m, 0.686 m and
  1.000 m from the box): shut. The bar hand at the lid, no press: `main hand use: pry_camp_crate`, lids 00000 > 00001
  > 00101 > 00111, the hand 0.474 m, 0.756 m and 0.474 m from the head. 30 ticks on at each open crate: no action.
  The two under the stack stay shut.
- The rest as before: the three things taken by closing a hand; the map taken, read, carried and laid back; the lit
  torch let go, its line after 3 s, the far line once, taken back lit; held at the tent's side; the run to the canyon
  mouth in 751 ticks (12.517 s) and back.

On this candidate's own tree (`agent/camp-hand-touch-uses @ 2b2bf0c9`, dist code `0c8c3615...`), the quick part of
the same script (the start, the taking, the lamp, the crates; the state ids are told and not checked, because this
tree has `camp_arrival` where the stack has `camp_tools_taken`), at 1280x720:

- Controllers: 26 of 26 checks, 4 of 4 steps, exit 0, 1,513 ticks.
- Tracked hands: 26 of 26 checks, 4 of 4 steps, exit 0, 1,544 ticks.
- The lamp as on the stack: controllers unlit for 12 steps, lit at 0.649 m, one step before at 0.669 m unlit;
  tracked hands unlit for 10 steps, lit at 0.639 m, one step before at 0.659 m unlit.
- The crates: the bar at his shoulder 1.001 m, 0.589 m and 1.000 m from the box for 30 ticks: shut; the bar hand at
  the lid, no press: lids 00000 > 00001 > 00101 > 00111, the hand 0.389 m, 0.694 m and 0.451 m from the head. On
  this tree he comes to 0.067 m, 0.013 m and 0.167 m outside the crates' boxes (0.200 m on the stack): the solids of
  this join are not the stack's.
- Two unmarked pictures of the session, both eyes, the head at 1.6 m, were taken in each run: the torch lit at the
  lamp, and the stack's top crate with its lid up. They are not in the tree.

Records (not in the tree; `out/work/restart_dec21/mail/`, bytes, sha256):

- `xr-camp-touch-record-controller-stack.txt`, 9,260, a4dff0adc7c27786a8dbf2fe1701d73c4c84d9dcadb8273ab85822442c183aed
- `xr-camp-touch-record-hand-stack.txt`, 9,251, 59b2f1cdab0ef2197df4c9499879b0c200a4f4b08e3ad6f913f4994e5b80e615
- `xr-camp-touch-quick-record-controller-candidate.txt`, 5,918, 74a56a813a419927fea94186251579018ca82d1005c1e02e2efcadc93a0f4d4c
- `xr-camp-touch-quick-record-hand-candidate.txt`, 5,907, a2c69be65404a64e62f15195945bc47a13e0ec754761107e19d7c74c63460921
- `xr-camp-playthrough-touch-v2.mjs`, 26,562, b143d748fd1396a77fa8b8867ea43c190ceeab1574042f54ab032025993e1691

## Gates (MEASURED)

- `npx tsc --noEmit -p .`: exit 0.
- `npx vitest run src/world/camp/campTouchUse.test.ts`: 10 of 10, exit 0.
- `npx vitest run src` on this candidate's tree: 245 files, 1324 tests, all passed, exit 0, 243.48 s.
- Trial stack `agent/camp-touch-trial-538np @ ac187e9c`: `npx tsc --noEmit -p .` exit 0;
  `npx vitest run src/world/camp src/walk/session-input.test.ts`: 12 files, 95 tests, all passed, exit 0 (the camp's
  keys-only play-through among them). The whole suite was not run on the trial stack this time.

## What went worse, plainly

- The touch is measured from the hand, not from the tool's tip, and takes no note of where the tool points. A hand
  that holds the bar within 0.46 m of a shut crate's box levers it, whichever way the bar lies. A bar carried low
  opens a crate he walks up to: at the stack the top crate's lid is 0.90 m over the sand, and a hand at the waist
  over it is within reach (STATED from the boxes' numbers; in the plays the bar is carried at the shoulder for that
  reason). An unlit torch carried within 0.65 m of the flame lights whether he means it or not. Nobody ruled on that;
  it follows the kit's "read by where things end up, not by a precise gesture".
- Where the session reads a hand is not where the emulator's hand is set: a controller's grip is 0.052 m off and a
  tracked hand's wrist 0.127 m off (MEASURED in the emulator). The reaches are measured from the grip and from the
  wrist. My first emulator run of this script set the hand 0.700 m from the flame and expected the torch unlit; with
  tracked hands it lit, because the wrist was nearer. The script now reads the action's own place. In a real headset
  the wrist's place against the palm is UNKNOWN.
- The full emulator play-through is on a trial stack, not on this candidate's own tree: the script checks state ids,
  the drop lines and the cans from candidates that are gated in but not yet joined (538mh, 538mi, 494mp, 494nb,
  494ne). On this candidate's own tree only the quick part was run (above).
- The trial merge had one conflict, in `src/walk/live-step.ts`, `dropHeldLive`: the join's `if (deskHolder) { ... }
  else if (!by) {` against the drop code of 494mp and 494nb (`if (!by) {` with the line short of a solid and clear of
  the cans). I kept both: the holder first, then my drop code under `else if (!by)`. The Joiner will meet the same
  conflict when 494mp or 494nb is joined. This candidate does not touch those lines.
- The treasury chest is opened with the same pry bar. Whether a bar held at its lid opens it with no press was not
  looked at: UNKNOWN, and not my area.
- Nothing new is drawn or heard at the touch: the torch's flame and the lid's tip are the press's own.
- A real headset: UNKNOWN. Every figure above is from node or from the emulator.
