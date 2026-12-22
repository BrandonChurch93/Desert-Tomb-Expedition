# Candidate: a headset press lights the torch only from the hand that holds it, within 1.6 m (Ruling 538or)

Branch `candidate/camp-lamp-hand-press-538or` (working branch `agent/camp-lamp-hand-press-538or`).
Base: `origin/join/candidate-494og-494oh-494nj @ 3e0570238207628045883226f47c33167441e583`, the first join that
carries 494og (lamp key reach) and 494oh (map keeps hand). Code commit `5408ccac96f2d2f1d30bf281e7ba3f65475399ed`.
Builder: `/root/king6_mpfb_figure_builder`. Every figure is marked MEASURED, STATED or UNKNOWN.
State of the unit: staging in code. A real headset: UNKNOWN. Nothing here is a number from a headset.

## The fault (MEASURED, failing first)

On the base a hand's press in a headset session lit the unlit torch whenever the walker stood within 3.0 m of the
lamp's flame, from either hand. The new test on the old code: 4 failed, 1 passed, exit 1
(`lamppress-before.log`, 6,269 bytes, sha256 c16578d796cc5ae48e5cc9d7ebea74db6771cbc7e0446ac82667ea394ee0ccc6):
the torch hand's trigger lit the torch from 1.692 m, and the empty hand's trigger lit it from 1.497 m.

## The change

- `src/world/camp/campTouchUse.ts` +20 -3 (mine): `CAMP_LAMP_HAND_PRESS_REACH_M` (3.0) is gone. New
  `campLampPressLights(tools, walker, pressBy?)`: the torch is unlit and in a hand; if the press has a hand, it is
  the hand that holds the torch; the walker is less than `CAMP_LAMP_KEY_REACH_M` (1.6 m) from the flame, measured
  on the ground from the walker, the same way as the key under 494og.
- `src/walk/live-step.ts` +2 -4, the hook lines outside my own files (the build team's file):
  - line 12, the import: `import { CAMP_LAMP_KEY_REACH_M, campLampPressLights } from '../world/camp/campTouchUse';`
    (it was `import { CAMP_LAMP_HAND_PRESS_REACH_M, CAMP_LAMP_KEY_REACH_M } from ...`).
  - line 670, in `pressLive` step 2: `if (campLampPressLights(s.tools, s.walker, by?.hand)) {` in place of the
    three lines `const lampDist = ...`, `const torchLoc = ...` and the old `if (lampDist < (by ? ... : ...) ...) {`.
  - Nothing else in that file. `dropHeldLive` is not touched.
- `src/world/camp/campLampHandPress.test.ts` +175 (new, mine, hand-driven: a fresh session, the session's own input
  events, nothing set): 5 tests.

Which rule (Ruling 538or item 1, "say which you did"): the default. The control map as built gives each press its
hand (`src/walk/session-input.ts`: a `use` or `grab` event carries `main` or `other`), so the map is kept and the
press counts only from the hand that holds the torch. An empty hand's press at the lamp lights nothing.
The desktop key has no hand: it lights with the torch in either hand, within 1.6 m, as 494og left it.
The touch use (the torch's hand within 0.65 m of the flame, no press) is exactly as it was: no line of it changed.

## After (MEASURED)

- The new test: 5 of 5, exit 0 (`lamppress-after.log`, 2,372 bytes, sha256
  79a0dad37dde8b0f281b32171c243d9fcf783415dc1e7a7ef96c051ae0a4d8d4). Torch in the left controller and, in a second
  pair, in the right: at 1.692 m the holder's trigger gives `none (Nothing within reach)`, torch unlit; at 1.497 m the
  empty hand's trigger gives none and its squeeze lights nothing (it takes the brush from the belt), torch unlit;
  then the holder's trigger gives `light_torch`, state id `camp_torch_lit`. Constants: 1.6 and 0.65.
- `npx tsc --noEmit -p .`: exit 0 (`tsc-lamppress.log`, 7 bytes, sha256
  19eaf43821a7660ec323a87c8457bf74823beb296c39f5e01aa8a683aa50f061).
- `npm run build`: exit 0, dist code ba3fbafec32f (`build-lamppress.log`, 1,032 bytes, sha256
  efee43f35bc2308837602f58f0b5083cf6f046a518c0eed1dd0debbfc7668dcc).
- Whole suite, `npx vitest run --maxWorkers=2`, after the build: 319 files passed of 319, 1,795 tests passed of
  1,795, exit 0, 607.10 s (`full-2workers-lamppress.log`, 686,791 bytes, sha256
  08f9841506d8235b06c8720a79890ff56e6da51487eebeb247aa38ed9ae26459). No test of mine or of another owner needed
  a mend.
- Merge with the newest join, `join/candidate-494nk-494oj-494ok @ 0c84075fbaaa18ffb7552b1bffe0d585c817fe41` (it
  carries 494ok, whose two lines are in the same file): `git merge-tree --write-tree` exit 0, no conflict. The
  suite was not run on that merge.

All logs lie in `out/work/restart_dec21/lamppress/` on the builder's machine (not in the repo).

## Emulated Quest 3 sessions (iwer 2.9.2, profile metaQuest3, dist code ba3fbafec32f of this branch; MEASURED)

The emulator is not a headset.

| Session | Result | Log, bytes, sha256 |
| --- | --- | --- |
| The press rule, controllers (`xr-camp-lamp-press.mjs`, mine, local) | 6 of 6 checks, exit 0. 1.667 m: holder's trigger `none`; 1.540 m: empty hand's trigger and squeeze `none`; 30 ticks, no touch (hands 1.443 m and 1.814 m from the flame); holder's trigger `light_torch`, id `camp_torch_lit` | `xr-camp-lamp-press-controller-538or.log`, 1,876, cba56a8f29fa7d44ef457f87fcc74b38cbd8d184067d61da1be1153ff30f02ff |
| The press rule, tracked hands (same script) | 4 of 4 checks, exit 0. The empty hand's pinch at 1.667 m and at 1.540 m lights nothing | `xr-camp-lamp-press-hand-538or.log`, 1,841, e645838b9dddde04b0e5d092352e732e9f9413e4cd6057247eadcc933af8f532 |
| The camp start to finish by touch, controllers (`xr-camp-playthrough-touch.mjs`, mine, local) | 46 of 46 checks, 8 of 8 mechanics, exit 0, 5,123 ticks | `xr-camp-touch-controller-538or.log`, 9,745, 40bd41418f984f54f2fa9f526821dddbc1e745371322be62e78039a93328346d |
| The same, tracked hands | 46 of 46 checks, 8 of 8 mechanics, exit 0, 5,178 ticks | `xr-camp-touch-hand-538or.log`, 9,736, 4205939c1692294b000df2cfe5c276c27fd1b089ee81c02822b82782271da0e2 |
| `node tools/emulator-messages.mjs` (the kit's) | 32 of 33 checks, exit 1. See below | `emulator-messages-538or.log`, 19,857, a86a218d2788ba75499c66b19a54ae73b5f12d44f4212b4b517567ffb9c8b34f |
| `node tools/emulator-hands.mjs` (the kit's) | 69 of 70 checks, exit 1. See below | `emulator-hands-538or.log`, 27,414, cdee9e92e343255c2a42b40cb09a007d49a56bd5d3d07222346f4176b2248cb3 |

The two kit runs rewrote their tracked records under `tools/reports/phase-2/`; copies were kept beside the logs and
the tracked files were restored with `git checkout --`. Nothing under `tools/` is changed by this candidate.

### The let-go point at `tools/emulator-messages.mjs` line 208 (report only; the file is not mine)

Line 208 still names the crate's old middle, `[24.804, -0.975, 52.38]`. The crate's box in the code is middle
`[25.18, -0.975, 52.32]`, size 0.8 x 0.45 x 0.5 m, turned 35 degrees (`src/world/camp/spec.ts`,
`closed_crate_edge_right`).

- MEASURED in this run: the walker was held 0.566 m from the old middle; the hand let go at
  `[24.827, -0.900, 52.498]`; the session answered `drop_unreachable (Dropped disc out of reach (inside Folding
  trestle map table, Closed crate at the right edge))` and put the disc at `[24.876, -0.916, 52.503]`. All four
  checks of "drop out of reach" pass.
- MEASURED by code against the box: the let-go point is still inside the moved crate, 0.009 m from its nearest
  face (the west end). The point where the session put the disc is inside by 0.046 m. The old middle itself is
  inside by 0.058 m.
- So: yes, still inside, by 9 mm. A walker held a little differently by the crate would put the hand outside it.

### The two failed checks of the kit's runs (not from this change by reading; UNKNOWN on the base: the base was not run)

- `tools/emulator-hands.mjs` line 116, "torch | use | controller, trigger": `other hand use at tick 470: none
  (Nothing within reach); the torch is lit: true`. Line 112 puts the torch hand 0.07 m over the flame; the touch use
  (in the joins since the 494np line of work) lights the torch at that tick, so the trigger of line 114 finds a lit
  torch. The stand (path point `[24.795, 52.949]`, about 0.9 m from the flame) and the hand (the left, which holds
  the torch) are inside this rule. Mend, for its owner: keep the torch hand farther than 0.65 m from the flame
  `[24.36, -0.2, 52.154]` when the trigger is pressed, or take the touch as the lighting.
- `tools/emulator-messages.mjs` line 247, "arrive without a tool | no words about the missing tool before the way
  forward is tried": `2 messages: "Take the pry bar." (take), "Your pry bar is still at the camp." (leftBehind)`.
  The left-behind words now stand when the walker reaches the shut seal (`src/walk/STATE-TABLE.md` line 81), before
  the trigger. This is at the door seal, not in the camp, and no lamp line is on that path.

## Ruling 538or item 2: the search for presses that light the torch

Search run: `rg -n -l "light_torch|Lit torch at camp oil lamp|lightWalkerTorch" --glob '!planning' --glob
'!node_modules' --glob '!out' --glob '!reports' --glob '!dist' .`, then each hit read.

Lit by a hand's press (three places; all from the hand that holds the torch, within 1.6 m; none needs a mend for
this rule, so this candidate has no dependency on another owner's change):

- `src/walk/headset-session-parity.test.ts` line 158: torch in the left controller, walk to `[24.8, 53.0]` stop
  0.25, the left trigger. MEASURED: passes in the whole suite.
- `tools/emulator-hands.mjs` lines 110 to 116: torch in the left controller, about 0.9 m from the flame, the left
  trigger. MEASURED: run, see above (its failed check is the touch lighting first).
- `tools/emulator-interior.mjs` lines 71 to 77: torch in the left hand, walk to `[24.8, 53.0]` stop 0.3,
  `w.use('left')`. By reading inside the rule. Not run: UNKNOWN. If its hand rests within 0.65 m of the flame
  there, the touch lights first, as in the hands run.

The other hits light by the key (`live-front-seal`, `live-ramp`, `live-reach-keys`, `live-states`,
`escapeOrdinaryPlay`, `campCrates`, `campMap`, `campMapKeepsHand`, `campLampReach` tests: all pass in the suite),
by touch (`campTouchUse.test.ts`) or by the scripted performer (`tools/walk.mjs` line 166,
`tools/lib/seal-doorway-check.mjs` line 40).

## What went worse, plainly

- The fix was written before its test. The failing-first log was taken afterwards, by stashing the two source
  files and running the new test on the old code.
- With tracked hands no press can light the torch any more: the hand that holds the torch is shut on it and the
  empty hand's pinch counts for nothing. Touch (0.65 m) is the only way with tracked hands. MEASURED in the
  emulator: the tracked-hand play-through lights it by touch.
- The first emulator run I started was my older camp script (`xr-camp-playthrough-hands.mjs`, written before the
  touch use). Its crate checks are stale (the lids open by touch before its trigger). I stopped it and ran the
  touch play-through instead. About 15 minutes lost.
- The kit's two emulator runs each fail one check on this branch (above). I did not run them on the base, so
  whether they fail there too is UNKNOWN; by reading neither comes from this change.
- `tools/emulator-interior.mjs` was not run.
- The suite was not run on the merge with the 53rd join, only a conflict check.

## Known limits (as before)

The camp touch is measured from the hand (0.65 m torch at the lamp, 0.46 m pry bar at a shut crate; Ruling 538nv).
A real headset stays UNKNOWN.
