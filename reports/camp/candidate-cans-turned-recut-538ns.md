# Candidate: the camp's props where they are drawn, re-cut on the join's tip (494mp and 494nb together)

Branch `candidate/cans-turned-recut-538ns` (working branch `agent/cans-turned-recut-538ns`).
Base: `origin/join/candidate-494md-494me-494nq @ aa4370344b028cf2e4f7cda8b5d1247c2f621cb9` (the join that has 494nq in it; the newest when the
suite began).
Builder: `/root/king6_mpfb_figure_builder`. Every figure is marked MEASURED, STATED or UNKNOWN.
State of the unit: staging in code.

It takes the place of two candidates that are gated in and not yet joined:

- 494mp, `candidate/drop-clear-of-cans-538mq @ b1eb21d3` (a thing let go never rests inside the cans);
- 494nb, `candidate/cans-turned-538my @ a2ba6372` (seven props' boxes turned as drawn, the two closed crates' boxes
  at the drawn place, the cans stop the walker again). 494nb was cut on 494mp and has it in it.

Four commits, picked onto the tip with no conflict: the trial tests of 494lv with 494ly (`77880acb`), 494mp
(`b1eb21d3`), 494nb (`a2ba6372`), and one mend of a test (`0c11c23c`, below). No line of code differs from the two
gated candidates. This is where the two crates' boxes, 0.381 m and 0.241 m off the drawn crates on the join, come
to the drawn place (Ruling 538ne item 1): the fix was made in 494nb and has been waiting to be joined.

## Why a re-cut (MEASURED)

I stacked every queued candidate of mine on the join `34b590f4` (494nq, 494mp, 494nb, 494ne, 494np), so that none
is held as 494lm was. 494nb as gated goes red there: `npx vitest run src` on the stack, 261 files, 1 failed; 1,432 tests, 1 failed, exit 1
(`out/work/restart_dec21/recut/src-stack-494nm.log`, 591,254 bytes,
sha256 9b472e14a6d18f58c9e52b38a08fdbe9b4fc94edf355c03a04fe54a2b3cf0193):

`src/world/camp/campCrates.test.ts:320`, `expected 'pickup_map' to be 'light_torch'`.

The same file alone at each step of the stack: the tip with 494nq, 6 of 6; with 494mp on it, 6 of 6; with 494nb on
it, 1 failed. Cause: that test (mine, joined with the camp's crates, 538ma) walks in a straight line from the far
side of the stack to the tool crate, through the two cans. On the join the cans are walked over (494ly). With
494nb they stop the walker again (538ne item 3): he is held at [21.019, 51.106], takes no tool, three presses say
"Missing: prybar", and the press at the lamp, with no torch in a hand, takes the map. 494nb's own base did not
have that test yet, so it was green there.

A fault of my test's path, not of the cans. The mend (`src/world/camp/campCrates.test.ts`, +2): the walk goes round
the stack and the cans on open sand by [21.5, 50.8], [21.9, 51.6], [22.6, 53.2]. It is the commit the trial stacks
have carried since 538ne (`0c11c23c`); it was never in a candidate, and that was my omission.

## Files against the tip (MEASURED by `git diff --numstat`): 10 files, +1063 -265

- `src/scenes/colliders.ts` +25 -6 (494nb; every line inside the camp's props)
- `src/walk/live-step.ts` +67 -5 (494mp and 494nb: the Q drop's line short of a solid and clear of the cans)
- `src/walk/desktop-drop-solid.test.ts` +38 -6
- `src/world/camp/campCornersAndDrop.test.ts` +763 (new)
- `src/world/camp/campCansWalkOver.test.ts` -245 (the walk-over cans' test; the cans stop the walker again)
- `src/world/camp/campCrates.test.ts` +2 (the mend above)
- `src/scenes/canyon-walls.test.ts` +4 -2 and `src/scenes/fallen-king-contact.test.ts` +1 -1 (the two test lines of
  other builders that 494nb changed and told them of: the count of solids turned as drawn)
- `reports/camp/trial-494lv-494ly-538mk.md` +51, `reports/walk/candidate-drop-clear-of-cans-538mq.md` +112

Hook lines outside my own files are those of 494mp and 494nb, unchanged: `colliders.ts` (the set of seven names,
the two drawn middles, the `drawnMiddle` and `drawnYaw` lines), `live-step.ts` (`dropHeldLive`, the desktop's Q).

## Proofs (MEASURED)

All on this branch's tree before the note was added (the note is the one file the last commit adds).

| Gate | Result | Log under `out/work/restart_dec21/recut/` |
| --- | --- | --- |
| `npx tsc --noEmit -p .` | exit 0 | `tsc-nb2.log`, 7 bytes, sha256 19eaf43821a7660ec323a87c8457bf74823beb296c39f5e01aa8a683aa50f061 |
| `npm run build` (for the shader guard's `dist`; deleted after) | exit 0 | `build-nb2.log`, 1,032 bytes, sha256 20fe0e2ce1ae2b4f68e8fa3f7e127dbabc00b9b5ba48090bf99d7ac8ef8dd9f6 |
| `npx vitest run --maxWorkers=2` (the whole suite) | 290 files, 290 passed; 1,600 tests, 1,600 passed; exit 0; 584.21 s | `full-2workers-nb2.log`, 582,879 bytes, sha256 6152c2d821ac646e7a539b569d2daeca06b9c4be7dd079580757128c05cf3ce3 |

The same four commits on the older join `34b590f4`, before 494nq was joined: whole suite 287 files, 1,576 tests,
exit 0, 581.80 s (`full-2workers-nb.log`, 579,644 bytes,
sha256 f5db2bcbc13176e5d88a38ce7348dd88bceb75d6512bc8487037978b022c98b4); `campCrates.test.ts`,
`campCornersAndDrop.test.ts` and `desktop-drop-solid.test.ts` alone: 3 files, 34 tests, exit 0 (`three-nb.log`,
26,067 bytes, sha256 5c614cb2e1a42cb9f55e698161cbfeee384409ffb06bf9a7874052e0d431518e).

The logs are local evidence (not on this branch).

## Layout correction for later (538ne item 2; not made, `world/layout.json` is not mine to edit)

| `world/layout.json` row | Row's middle | Drawn (and the box here) | Apart |
| --- | --- | --- | --- |
| Closed crate left of the tent | [19.042, -0.975, 53.892] | [19.12, -0.975, 54.12] | 0.241 m |
| Closed crate at the right edge | [24.804, -0.975, 52.38] | [25.18, -0.975, 52.32] | 0.381 m |

## What went worse, plainly

- 494nb would have been held by the Joiner as 494lm was. I had found the red test on my trial stack at 538ne and
  mended it there, but left the mend out of the candidate.
- A body squeezes one way through the 0.302 m gap between the cans and the crate stack on this tree alone (told
  with 494nb). 494ne (`candidate/walker-narrow-gap-538ng @ b9f306d2`) closes it and is still to be joined; it
  merges onto this with the one `moveTo` line the Judge has passed to the Joiner.
- A headset: UNKNOWN. Run in node only here; the emulator sessions of 494mp and 494nb were on their own trees.
