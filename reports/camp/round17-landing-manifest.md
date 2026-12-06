# Camp 17: landing manifest

Written 21:09 (sandbox clock, America/Boise), Dec 5 2026. Branch `agent/camp-look`. The camp's row stays `stand-in`. No new render was made for this file. Each claim is MEASURED, STATED or UNKNOWN.

## Commits

- Camp 17's tree (stills, gates, measures): `7a439d84`.
- Its report as mailed: `1f2eab20` (adds `reports/camp/round17-final.md` only).
- Shared main now: `87c5db46`. Merge base of the two: `f0fcff70`. The branch is 108 commits ahead of main and 12 behind (MEASURED).

## Changed path groups, branch against its merge base with main (MEASURED, `git diff --numstat origin/main...HEAD`)

1. `src/world/camp/` (the camp unit): 10 files.
   - new: `forms.ts` (+1885), `look.ts` (+1351), `envCapture.ts` (+291)
   - changed: `geometry.ts`, `index.ts`, `spec.ts`, `textures.ts`, `materials.ts`, `camp.test.ts`, `crate-tools.test.ts`
2. `reports/camp/`: 3 new files (`round16-final.md`, `round17-clay-checkpoint.md`, `round17-final.md`), plus this one.
3. Outside the camp unit, from earlier rounds (rounds 1 to 12; round 17 touched none of them):
   - `src/core/engine.ts` (+219, -6): the camp's look switched on for the camp's views, off on entering the escape; `campLookInWalk`.
   - `src/world/exterior/horizonLoader.ts` (+261, -0): the horizon's level terraces of round 5. Round 11 took back the far mesa's change only.
   - `src/hands/tools.ts` (+10, -7): the three crate tools' positions and turns of round 12.
   - `src/main.ts` (+2): the `camplook=walk` query switch.

## Landing: what a merge of main into this branch meets (MEASURED, `git merge-tree --write-tree HEAD origin/main`, nothing written to the tree)

- Two content conflicts: `src/hands/tools.ts` and `src/world/camp/crate-tools.test.ts`. Main changed both since the merge base (the tools' lay). The tool placement is the lead's; I did not resolve them.
- All other paths merge without conflict.

## Build result (MEASURED at `1f2eab20`, main tree, 21:07 to 21:08)

- typecheck: exit 0
- build: exit 0
- dist-check: PASS, exit 0

As recorded in `reports/camp/round17-final.md` for `7a439d84`: walk exit 0, 43 PASS, 0 FAIL; pixel hashes of `front.test`, `ramp.test`, `ramp.s03` unchanged; unit triangles rough 193,440 of 200,000, film 215,504.

## The `still-fresh` failure

- Round 17, `npm test` alone in a clean second worktree at `7a439d84`: exit 1; 76 of 77 files, 551 of 552 tests; the one red file is `tools/still-fresh.test.mjs` (STATED from my record of the run; the log lay in that worktree and was removed with it).
- Its text, MEASURED in round 16's kept log (`out/work/camp_r16/npmtest_clean.log`, git-ignored): `Engine.still() freshness across views (Task 80) > gallery.look after gallery.look.clay (and after other views) in one Engine matches a fresh Engine pixel for pixel`: "Test timed out in 300000ms", at `tools/still-fresh.test.mjs:18`. The same run prints "free disk: 0.7 GB; work.freeDiskGb asks 10 GB -- SHORT".
- It tests the gallery's views, not the camp's. Whether it also times out on main alone: UNKNOWN, not run. The file is untouched by this branch.

## Reports

- `reports/camp/round16-final.md` (`45374471`)
- `reports/camp/round17-clay-checkpoint.md` (`ed921b23`)
- `reports/camp/round17-final.md` (`1f2eab20`)
- Rounds 1 to 15: no report file in the repository; their text went by mail only (STATED).

## Stills of camp 17 (2720x1530, in place under `out/work/stills/`, git-ignored; sha256 as in the final report)

- `fin23_camp_fit_clay.png` 5ee367b65164e97d10d77eaa9c6baf074a3b97bd6f99aa886dea5092caac60f5
- `fin23_camp_fit.png` 0735dc217ee1ede6d64d12c19899ff284c6da99bf6ecc2b971a8fb2b72204d6f
- `fin23_camp_test.png` 375f821d7e4ce98e23ed4ce7baadf38258739555d70d54f58e29c2b3157ee51f
- `fin23_camp_walk_crate.png` ee6c73d815e25d2b72d7a1b2f7141c1c481038f1516a48ce4022679dfddfae1d
