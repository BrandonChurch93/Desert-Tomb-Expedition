Round 39 checkpoint 1, King 1, clock read 13:18 MT

The regression is in and fails on the unchanged loader. The loader is not yet touched.

Branch `agent/king1-round34`:
- `src/world/gallery/bay1/loaderIdentity.test.ts`: runs the real loader on made-up files held in memory (no picture, no git, no render).
- `reports/king1/round39-logs/regression_before.log`: the run.

MEASURED, on loader blob 02156b1d (as on main):
- FAILS, as meant: a sheets file at the bay's own address that states another model's sha256 (the architecture shape, "at 9dd1e3a") has its five maps taken.
- Hold already, and must still hold after the change (6 checks): the correct primary gives the five bay sheets and never asks the architecture folder; a sheets file with no digest is taken; a model whose digest cannot be told changes nothing; a missing, unanswered or non-JSON primary, or a missing picture, gives the one bay sheet; the architecture file for another commit is refused; the architecture file for e3f9fe8 is taken.
- Typecheck exit 0 with the new file.

Next: the smallest check in `src/world/gallery/bay1/loader.ts`, on my branch only: a sheets file that states a `modelSha256` is taken only if that equals the sha256 of the model the bay loads. This round's brief asks for it; earlier rounds kept loaders untouched.

Until that lands the branch's own `npm test` has this one failing test.

`left_1` unchanged: exposure 0.94, contrast 1.75, roughnessFloor 0.32, mirrorFill 0.68, kneeStart 0.33, kneeCeiling 2.6, cavityFloor 0.6, grainRoughness 0.02, grainColour 0.02, paintContrast 0.
