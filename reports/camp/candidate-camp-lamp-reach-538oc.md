# Candidate: the key lights the torch from beside the camp lamp only (Ruling 538oc item 2)

Branch `candidate/camp-lamp-reach-538oc` (working branch `agent/camp-lamp-reach-538oc`).
Base: `origin/join/candidate-494na-494ob @ 0f13cecba18983df2d24034bf2d8532b032a78b1` (the newest join when it was cut;
it has 494ob, 494ne, 494np and 494nx in it).
Builder: `/root/king6_mpfb_figure_builder`. Every figure is marked MEASURED, STATED or UNKNOWN.
State of the unit: staging in code.

## The fault (MEASURED, failing first)

The desktop key lit the unlit torch whenever the walker stood within 3.0 m of the lamp's flame
(`src/walk/live-step.ts`, two uses of `3.0`). The camp's entry is 3.097 m from the lamp. A fresh walk from the
entry on W toward the open crate with the key at every tick, on the base:

`tick 1, lamp 3.086 m: pickup (torch); tick 9, lamp 3.000 m: pickup (disc); tick 10, lamp 2.989 m: light_torch`

The torch was lit 0.22 m past the entry, 2.989 m from the lamp, by the press that was meant for the pry bar, with
the lamp across the camp. The new test on the old code: 1 failed, `a press lit the torch 2.989 m from the lamp`
(`lamp-before.log`, 2,155 bytes, sha256 d7f4c5cbcb486b8b827a24243cf0cbac19a1bc84848b8774182cb52d39a17b57).

## The change

- `src/world/camp/campTouchUse.ts` +9: `CAMP_LAMP_KEY_REACH_M = 1.6` (the same 1.6 m from which the key takes the map
  and lays it back) and `CAMP_LAMP_HAND_PRESS_REACH_M = 3.0` (a hand's press in a headset session, as it was).
- `src/walk/live-step.ts` +3 -2, the hook lines outside my own files: one import line; in `pressLive` the line of
  `torchWaitsAtLamp` reads `< CAMP_LAMP_KEY_REACH_M` instead of `< 3.0`; the line of the lamp's press reads
  `lampDist < (by ? CAMP_LAMP_HAND_PRESS_REACH_M : CAMP_LAMP_KEY_REACH_M)` instead of `lampDist < 3.0`.
- `src/world/camp/campLampReach.test.ts` +96 (new, hand-driven: a fresh walk, the live step's own press, nothing set).
- `src/walk/live-states.test.ts` +6 -2 (mine): the three walks light the torch from the state table's stand at the
  table (24.303, 53.293), 1.14 m from the lamp, and from (25.0, 51.3) on the lamp's far side, not from 1.85 m.
- `src/world/escape/escapeOrdinaryPlay.test.ts` +4 -2 (Escape's; told by mail at 00:34 MT, Dec 22):
  in `walkUnseededToMaskLift()` the stand (23.0, 53.4) becomes (24.303, 53.293), the comment follows, and one line
  after the lighting walks back to (23.0, 53.4) so nothing after it changes.

Hands are not changed: the touch use (494np: the torch's hand within 0.65 m of the flame, no press) and a hand's
press (the walker within 3.0 m) are as they were.

## After (MEASURED)

The same walk on this branch: the three tools are taken (ticks 1, 9, 19), the torch stays unlit; at 2.634 m from the
lamp the press answers `none`; by (25.3, 53.9) toward the lamp, 1.693 m off the press does not light it (it levers
the crate at the right edge, the bar being in a hand), 1.498 m off it answers `light_torch` and the id is
`camp_torch_lit`.

| Gate | Result | Log under `out/work/restart_dec21/recut/` |
| --- | --- | --- |
| `npx tsc --noEmit -p .` | exit 0 | `tsc-lamp.log`, 7 bytes, sha256 19eaf43821a7660ec323a87c8457bf74823beb296c39f5e01aa8a683aa50f061 |
| `npx vitest run src` | 282 files, 1,566 tests, all passed, exit 0, 271.42 s | `src-lamp2.log`, 653,443 bytes, sha256 c4277d114b83c7f42fbc811cabb719b1540edcb601f2b2397134ce8542e0e29b |
| `npm run build` (deleted after) | exit 0 | `build-lamp.log`, 1,032 bytes, sha256 7d19ed999cedafde222bd347ec032e3df5a535802942c037ffc5e008ba7084b8 |
| `npx vitest run --maxWorkers=2` (the whole suite) | 311 files, 1,739 tests, all passed, exit 0, 568.22 s | `full-2workers-lamp.log`, 657,865 bytes, sha256 bcd67e741f884fd6291a102c13f96146b991cd16b3b22ba9305de3ec186d36e1 |

The first `src` run with the change, before the two other tests were mended: 3 files failed, 10 tests
(`src-lamp.log`): 6 in `src/walk/live-states.test.ts` and 4 in `src/world/escape/escapeOrdinaryPlay.test.ts`, each
`expected 'pickup_map' (or 'camp_crate_blocked') to be 'light_torch'`, plus a syntax slip of my own in the new test.

The logs are local evidence (not on this branch).

## The join moved while the suite ran (MEASURED)

The newest join at 00:44 MT is `origin/join/candidate-494nz-494of-494mu @ d60b3d03d4a1b52812b7f93e4e3977c0bc941653`
(494od, 494nz, 494of and 494mu on top of this base). `git merge-tree --write-tree` of this branch with it: exit 0,
no conflict. On a local trial merge of the two: `npx tsc --noEmit -p .` exit 0, and `npx vitest run src`
287 files, 1,606 tests, all passed, exit 0, 310.43 s (`src-lamp-trial.log`, 680,363 bytes, sha256 9c84f64bcdfdc2d63a0ebebb1eae43ac2961489090b7022370e50a4e23d8174c).
The whole suite was not run on that merge; the trial branch is local and not pushed.

## Known limits, plainly

- A hand's press still lights the torch with the walker up to 3.0 m from the lamp (MEASURED in code, not changed:
  the ruling's "same method" left hands as they were for the map). In a headset the touch use needs no press.
- West and north of the table there are stands where the sheet is within the key's 1.6 m and the lamp is not
  (the two are 0.56 m apart): there, with an unlit torch in a hand, the press takes the map and the next press a
  step nearer lights the torch. Before, the 3.0 m lamp reach covered every such stand.
- The silent map drop of the same ruling is the next piece, not mended here.
- The emulator was not run on this branch. A headset: UNKNOWN.
