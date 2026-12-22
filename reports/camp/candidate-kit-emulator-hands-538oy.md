# Candidate: the emulator hands run tries the lamp press where no touch can light the torch first (ruling 538oy, item 1)

Base: `join/candidate-494oo` @ `82733f241dbd8522ba60c260f170b8fdd94808ca` (the Joiner's join of 494oo `6a855ba6` onto `391318e2`). Its tree `35d4f28bc03e2dfdbc53ce82758fa2a72c8bc7eb` is the same tree as my local trial merge of `391318e2` and `6a855ba6` (MEASURED, `git rev-parse <ref>^{tree}`), so the runs named "391318e2 plus 494oo" below are runs on this base.
Code commit: `3ee5f0343aab0d3e1d350cab9e005a47f62bd32f`. One file: `tools/emulator-hands.mjs`, +76 −6. No game file is changed.
Each claim is marked MEASURED (by me), STATED (by someone else) or UNKNOWN. Emulated Quest 3 (iwer, the kit's `tools/lib/emulator.mjs`), not a headset. A real headset stays UNKNOWN.

## What is asked (ruling 538oy, item 1, the lead's words)

"Change only the setup of that step, not the game. The torch hand must start more than 0.65 m from the flame, so touch cannot light the torch before the line 114 input. Then assert by the lamp rule as built for that input type: a controller press from the torch-holding hand within 1.6 m is unlit before and lit after; a tracked-hand pinch is unlit before and still unlit after (touch-only with tracked hands stands under 538ox). Add one check that touch inside 0.65 m lights the torch with no press. Log the failing run before the change. Run the tool on base `3e057023` and on `391318e2` plus `494oo`, before and after, and state all four counts."

## The four counts (all MEASURED; each run is `node tools/emulator-hands.mjs` on a fresh `npm run build` of that tree)

| Tree | Tool | Checks | Exit |
| --- | --- | --- | --- |
| base `3e057023` | before (as on the base) | 69 of 70 | 1 |
| `391318e2` plus 494oo | before | 69 of 70 | 1 |
| base `3e057023` | after (this candidate's file) | 72 of 74 | 1 |
| `391318e2` plus 494oo | after | 74 of 74 | 0 |

- Before, both trees, the one failing line (the old lines 112 to 116): "torch | use | controller, trigger | check FAIL | walked … ticks to the map table, the torch held over the lamp; other hand use at tick 470: none (Nothing within reach); the torch is lit: true". The old setup put the torch hand on the flame, so the touch lit the torch one tick before the press, and the press then found nothing to do.
- After, on the base `3e057023`, two lines fail, and both are the game of that base, not the tool:
  - "torch | use | tracked hand, pinch | check FAIL | … unlit before the pinch: true; the empty right hand shut: main hand grab at tick 470: light_torch (Lit torch at camp oil lamp) … lit: true". On the base a pinch of the EMPTY hand, 1.298 m from the flame, lights the torch held in the other hand. This is what 494oo mended (a press counts only from the hand that holds the torch).
  - "torch | use | controller, trigger | check FAIL | … unlit before the press: false; other hand use at tick 474: none (Nothing within reach); the torch is lit: true". It follows from the line above: the torch was already lit.
- After, on `391318e2` plus 494oo: the three lamp lines read
  - "torch | use | tracked hand, pinch | check pass | the walker stands 1.298 m from the flame on the ground (a press lights within 1.6 m), the torch hand 1.552 m from the flame and the empty hand 0.947 m (the touch lights within 0.65 m); unlit before the pinch: true; the empty right hand shut: main hand grab at tick 470: none (Nothing within reach); opened: main hand release at tick 471: none (No tool held); the torch is other_hand, lit: false".
  - "torch | use | controller, trigger | check pass | walked 107 ticks toward the map table; … unlit before the press: true; other hand use at tick 474: light_torch (Lit torch at camp oil lamp); the torch is lit: true".
  - "torch | use | tracked hand, touch | check pass | walked 112 ticks to the map table, 0.924 m from the flame on the ground; the torch hand at the waist 1.178 m from the flame, unlit: true; then held toward the lamp, 0.505 m from the flame (the touch lights within 0.65 m) and 0.678 m from the head (an arm here is 1 m at most), one tick, no trigger pressed and no hand shut or opened: other hand use at tick 249: light_torch (Lit torch at camp oil lamp); the torch is lit: true".

## What the file now does

- Three numbers and one helper at the top, with where they come from: the lamp's fire point `[24.36, -0.2, 52.154]`, the touch reach 0.65 m, the press reach 1.6 m, `fromFlame`.
- The step's setup: the walker walks to 1.3 m from the flame on the line of the layout's stop at the table (`world/layout.json`, area 1, path point 3), not to the stop itself. The torch hand is put at the waist 0.25 m on the side away from the lamp (1.552 m from the flame); the empty hand 0.4 m toward the lamp at 1.3 m up (0.947 m from the flame). Both are checked by number to be more than 0.65 m from the flame, and the walker to be within 1.6 m.
- New check 1, "torch | use | tracked hand, pinch": tracked hands, torch unlit and held before; the empty hand is shut and opened; no `light_torch` action; torch still unlit and held after. The hand that holds the torch is already shut on it, so the pinch left to a tracked-hands player is the empty hand's.
- The old check, "torch | use | controller, trigger", now also needs: unlit before the press, exactly one action `light_torch` from the hand that holds the torch, lit after.
- New check 2, "torch | use | tracked hand, touch", in a second emulator session at the end of the run: the torch is taken from the open crate (this adds one reach check and one grab check, by the same helper as the first session uses), carried to the table stop, shown unlit at the waist 1.178 m from the flame, then held 0.505 m from the flame for one tick with no trigger pressed and no hand shut or opened. It must record exactly one action `light_torch` and read lit.
- So 70 checks become 74: the pinch, the touch, and the second session's reach check and grab check for taking the torch (the same two the first session makes).
- `const e` and `const w` became `let`, so the second session can use the same helpers.

## What went worse, plainly

- It is more than "the setup of that step". The touch check needs an unlit torch, and no code in the game puts a torch out (MEASURED by search of `src/` outside the tests: `lit: false` is written only in the starting table, `src/walk/state-table.ts`), so the touch is tried in a second session, about 4 s of emulated play, which adds a few seconds to the run. If that is more than was meant, the second session can be cut and the count becomes 71.
- 74 of 74 needs 494oo. On any tree without it the file reads 72 of 74. The base of this candidate has it.
- The first try of my own touch check was wrong (the hand stood 1.065 m from the head, more than an arm, and I had expected no action where the touch records one). That run read 73 of 74 and is kept as `hands-after-try1-trial-391318e2-494oo.log`.
- The tracked record `tools/reports/phase-2/emulator-hands.txt` is NOT updated by this candidate: it still reads "70 of 70" from the run on `3f052edf` (commit `18aead20`, Dec 16). I was given the tool file only. The four records of my runs are listed below.
- The whole test run was not run for this candidate: no test and no source file reads `tools/emulator-hands.mjs` (MEASURED: a search of the repo outside `planning/`, `out/` and `node_modules/` finds the name only in `package.json`, the 538or note and the file itself). `node --check tools/emulator-hands.mjs`: exit 0. The whole run on this candidate's tree: UNKNOWN (not run by me).
- First-download bytes: unchanged; nothing under `src/`, `public/` or `dist` inputs is touched (MEASURED from the diff: one file under `tools/`).

## Evidence (kept outside the code branch, under `out/work/restart_dec21/emuhands/`; bytes and sha256 MEASURED)

| File | Bytes | sha256 |
| --- | --- | --- |
| `hands-before-base-3e057023.log` | 27,414 | f51f38ea80c75fcb69103d9af287b20c663adcdae7f78697b89d4d1d73bf39d7 |
| `hands-before-trial-391318e2-494oo.log` | 27,414 | 570712695621f94eea629b62ed8be0bbdd33ff7949c5ae46d7685002eda48b32 |
| `hands-after-base-3e057023.log` | 30,210 | 925cfe45b78bce1de7083232733b7ef901f3496333cbb6b67aec504ccbee4bd3 |
| `hands-record-after-base-3e057023.txt` | 17,537 | d75b93bf36f2bf320595df5c161cc75b69048846f02269d3a693134dac57be42 |
| `hands-after-trial-391318e2-494oo.log` | 30,218 | 18a02b4d8a249a5f7aa40ed6489dbda0014015f1f15ee93218e773f292296066 |
| `hands-record-after-trial-391318e2-494oo.txt` | 17,541 | b3fd830dc9da5dc9b1e0662df07b913dcf4ed61e332739b6c9c76f4813890d47 |
| `hands-after-try1-trial-391318e2-494oo.log` | 30,165 | 7bdebc3a6a02f25c9a907bcd6b573c5d3e2254ef5a9ff13b4a2991d779d239dc |

The built code of the two trees, as the tool printed it: base `35c150ca523f`, `391318e2` plus 494oo `a8e2554ebd87` (MEASURED).
