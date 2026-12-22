# Candidate: the camp's props where they are drawn, cut again on the join that has 494ns and 494nw (takes 494nt's place)

Branch `candidate/cans-turned-recut3-538oe` (working branch `agent/cans-turned-recut3-538oe`).
Base: `origin/join/candidate-494nv-494nw-494mn @ d3cfae55ec24d3e16e274fee4308a95164d28d22` (the newest join when the
suite began; it has Burial's 494ns and 494nw in it).
Builder: `/root/king6_mpfb_figure_builder`. Every figure is marked MEASURED, STATED or UNKNOWN.
State of the unit: staging in code.

It takes the place of 494nt, `candidate/cans-turned-recut-538ns @ 9d0cf16cde5668a2238e662ff7305757afa7d0cc`, which the
Joiner held (Judge's mail, 10:50 PM MT, Dec 21). The older note `reports/camp/candidate-cans-turned-recut-538ns.md`
is carried along unchanged and still tells what 494mp and 494nb are.

## Why it was held (MEASURED)

On `join/candidate-494ns-494nu-494ml @ 06004c5f583f5bdd9ad234c14579980f848ec0eb` one test of mine failed:
`src/world/camp/campCornersAndDrop.test.ts:681`, `1:1:Cliff, left of the straight canyon: expected
[ -16.25, 13.8, 16.15 ] to deeply equal [ -16.25, 13.8, 16 ]`. My own run of the stack on that join shows the same
single failure: 302 files, 1 failed; 1,683 tests, 1 failed; exit 1 (`full-2workers-stack-ml.log`, 605,189 bytes,
sha256 852bbe55350d8f74ca8d592690ccff82325680ab74f7600b3c696e8367a22d2f).

Cause: that test checked that every other box of the whole world has its layout row's middle. Burial's 494ns
(Ruling 538nw) moves boxes by name on purpose (`SEAM_CLOSURE_OVERRIDES`, the camp's left cliff among them). The test
was too wide; the code was not at fault.

## What differs from 494nt (MEASURED)

1. `src/world/camp/campCornersAndDrop.test.ts` +8 -5 (commit `2691c373`): the "no other box moved" check is the
   camp's eight props only (six besides the two crates), with a comment naming Ruling 538nw. Rocks, the floor and
   other areas are no longer this test's business.
2. `src/scenes/colliders.ts`, the merge with 494ns and 494nw: `CAMP_WALK_OVER_CANS` and the row
   `['1', new Set([CAMP_WALK_OVER_CANS])]` are deleted (the cans stop the walker again, Ruling 538ne item 3);
   `WALK_OVER_FLOOR_BY_AREA` ('4a', '7') and every row of `SEAM_CLOSURE_OVERRIDES` stay as Burial wrote them. A seam
   override comes first, then the two crates' drawn middle, then the layout's row. No override names a camp prop.
3. No other line differs: the same picks as 494nt (`8181b271`, `6ec98e35`, `7da440a1`, `7414028c`, `9d0cf16c`).

`dropHeldLive` in `src/walk/live-step.ts`: the lines here are 494mp's and 494nb's, as gated, not touched again
(Ruling 538oe: the headset fix of that function is Entry Ramp's).

## Files against the base (MEASURED by `git diff --numstat`, before this note): 11 files, +1155 -264

- `src/scenes/colliders.ts` +27 -5
- `src/walk/live-step.ts` +67 -5
- `src/walk/desktop-drop-solid.test.ts` +38 -6
- `src/world/camp/campCornersAndDrop.test.ts` +766 (new)
- `src/world/camp/campCansWalkOver.test.ts` -245
- `src/world/camp/campCrates.test.ts` +2
- `src/scenes/canyon-walls.test.ts` +4 -2, `src/scenes/fallen-king-contact.test.ts` +1 -1
- `reports/camp/trial-494lv-494ly-538mk.md` +51, `reports/walk/candidate-drop-clear-of-cans-538mq.md` +112,
  `reports/camp/candidate-cans-turned-recut-538ns.md` +87

## Proofs (MEASURED), on this branch's tree before the note was added

| Gate | Result | Log under `out/work/restart_dec21/recut/` |
| --- | --- | --- |
| `npx tsc --noEmit -p .` | exit 0 | `tsc-recut3.log`, 7 bytes, sha256 19eaf43821a7660ec323a87c8457bf74823beb296c39f5e01aa8a683aa50f061 |
| `npm run build` (deleted after) | exit 0 | `build-recut3.log`, 1,032 bytes, sha256 d72dfde667cd7c70ca0be976f69b2bd3403134330bf7047d4169398c0feb4765 |
| `npx vitest run --maxWorkers=2` (the whole suite) | 302 files, 302 passed; 1,680 tests, 1,680 passed; exit 0; 565.13 s | `full-2workers-recut3.log`, 592,675 bytes, sha256 08bf4aae4fb55f21d31a22982a1ee20e798666208b8347a79382354be07be49b |

The same six commits on `06004c5f` (the join the Judge named): tsc exit 0; `campCornersAndDrop.test.ts` 20 of 20;
whole suite 300 files, 1,664 tests, exit 0, 564.11 s (`full-2workers-recut2.log`, 590,926 bytes,
sha256 ee80ac9f3f7554f36511d8bab5348ce7624b1e2b883cee0157a7a4bfc343b842). That tree conflicts with 494nw in
`colliders.ts`, so it was not sent.

`git merge-tree` against the next join, `join/candidate-494nx-494mm-494mq @ ff050b1a80e014cf3480fd80aa720386d36da547`:
no conflict (exit 0). The suite on that merge: UNKNOWN (not run).

The logs are local evidence (not on this branch).

## What went worse, plainly

- Two holds of the same work, both from tests of mine: the crates test's path (494nb), then this too-wide check.
- The join moved twice while the suite ran; the first re-cut (on `06004c5f`) was green and already stale.
- A headset: UNKNOWN. Node only here.
