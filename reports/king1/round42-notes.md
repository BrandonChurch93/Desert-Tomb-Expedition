# King 1, round 42: notes

By code only. Nothing rendered, baked, captured, installed or deployed; no paid call. The approved parameters and the installed files were read, not changed. Rows and unit stay stand-in. Each claim is marked MEASURED, STATED or UNKNOWN.

## The question, answered

Does the package already hold a correctly indexed, self-shadowed sheet or capture for each fist, for the lamps that give no baked light on the one-sheet road (left 3, left 4, right 2, right 3)?

- Sheets: yes, for all four (and left 2), for both fists. MEASURED.
- Capture: no. The package holds none. MEASURED.
- The eleven lamps left 5 to 9 and right 4 to 9: no sheet of any kind. MEASURED.

## What the package holds (MEASURED, main at fd68798f; main moved to cf2f5732 during the round, changing only kit/CLOCK.json, kit/PROGRESS.md and out/status/status.txt)

`public/assets/gallery/bay1/sheets.json` states the sha256 of the model the sheets were baked on, cf3fb0c0...effd. That is the sha256 of the installed `king_left1.glb`. Five sheets, each 1024 x 1024, each in the manifest with the same sha256 as the file:

| sheet | torch index | lamp at that index in world/layout.json | range | bytes |
|---|---|---|---|---|
| fires_left2_king1.png | 0 | left 2, [-3.4, -1.0, -77.35] | 8.6818 | 828,872 |
| fires_left3_king1.png | 1 | left 3, [-3.4, -1.0, -80.85] | 0.4156 | 746,615 |
| fires_left4_king1.png | 2 | left 4, [-3.4, -1.0, -84.35] | 0.0326 | 711,987 |
| fires_right2_king1.png | 8 | right 2, [3.4, -1.0, -77.35] | 0.2093 | 809,194 |
| fires_right3_king1.png | 9 | right 3, [3.4, -1.0, -80.85] | 0.0813 | 839,997 |

The index in the sheets file, the index and fire place in each sheet's own notes file, and the lamp at that place in the sixteen flags (left 2 to 9, then right 2 to 9) agree for all five.

## Left 2 and right 2 at the fists (MEASURED; full table in round42-select/table42.txt)

Baked luma at the fist's points, decoded and times the sheet's range, before tint and gain; area-weighted. "Cut" is skin that faces the lamp while the straight line to it is stopped by his own triangles or by a pillar of the layout.

| | far fist, left 2 | far fist, right 2 | near fist, left 2 | near fist, right 2 |
|---|---|---|---|---|
| mean | 0.3396 | 0.0186 | 0.0186 | 0.0134 |
| max | 2.577 | 0.114 | 0.726 | 0.103 |
| share of skin with any light | 0.830 | 0.811 | 0.517 | 0.582 |
| share facing the lamp and clear | 0.235 | 0.237 | 0.028 | 0.209 |
| mean on clear skin | 1.109 | 0.0540 | 0.1148 | 0.0519 |
| mean on cut skin | 0.176 | 0.0084 | 0.0237 | 0.0046 |
| cut over clear | 0.159 | 0.155 | 0.207 | 0.090 |
| mean on skin turned away | 0.068 | 0.0071 | 0.0079 | 0.0024 |
| through the running sum pass (512 x 512) | 0.3116 | 0.0173 | 0.0150 | 0.0122 |
| through the one-sheet sampler (1024) | 0.3114 | 0.0173 | 0.0152 | 0.0123 |
| follows the left 2 lamp | +0.816 | +0.015 | +0.252 | +0.186 |
| follows the right 2 lamp | -0.091 | +0.850 | +0.080 | +0.865 |

- Self-shadowed: on both fists the right 2 sheet holds on cut skin 0.155 and 0.090 of what it holds on clear skin. Left 2: 0.159 and 0.207. The shadow is in the sheet.
- Indexed to the right lamp: "follows" is the correlation, over the fist's points, of the sheet with direct light worked from that lamp's place (cosine over distance squared, zero where cut). Right 2's sheet follows right 2 (0.85, 0.87) and right 3 (0.72, 0.81), which lies in nearly the same direction, and not the left lamps (0.19 at most). This test cannot tell left 2, 3 and 4 apart on the far fist (0.82, 0.78, 0.69 for left 2's sheet): they lie in one direction. Their index rests on the fire place written in each sheet's notes, which matches the layout.
- Right 2 is dim, not absent: on the far fist its mean is 5.5 % of left 2's; on the near fist 72 %. Right 2 stands 7.5 m from him, left 2 2.0 m.
- The running sum pass and the one-sheet sampler give the same means within 2 % (far fist 0.3116 and 0.3114, 0.0173 and 0.0173; near fist 0.0150 and 0.0152, 0.0122 and 0.0123). Both lie 7 to 8 % under the decoded texels on the far fist and 8 to 19 % under on the near fist for these two lamps (left 4 on the near fist: 30 to 34 %), because a linear sampler averages encoded texels with the unlit gap between islands. That holds for left 2 as for right 2; it is not a loss in selection.

## Where the running selection loses the sheets (MEASURED by reading the loader and by its test)

With the installed files, main's loader takes all five and `setLitTorches` switches each on by its own flag (`litFlags[torchIndex]`). Right 2 is not lost there. The test "with all five pictures there, right 2 burning alone lights from right 2's own sheet" holds before and after the trial.

The four further sheets are lost, and every lamp but left 2 gives no baked light on him, in three cases only:

1. `sheets.json` does not arrive, or is not JSON. The five pictures and their notes files are still there, but no notes file states the model, so nothing ties them to the model that loaded. Not eligible; left as it is.
2. Any one of the five pictures does not arrive. `Promise.all` rejects and the loader drops all five. This is the one place where existing, correctly indexed data is thrown away. The trial is here.
3. On my branch only (round 40): the sheets file states a different model. Those sheets are another model's; dropping them is right.

UNKNOWN: whether any of the three happened in a picture the lead has in mind. I drew and opened none.

## The trial (branch `agent/king1-round42-select`, commit 581ccbbb8f2e8be0d1ebd48012cf5a1a1c854b70; main and my work branch untouched)

`src/world/gallery/bay1/loader.ts`, 7 lines added and 1 replaced: `Promise.allSettled` in place of `Promise.all`; the sheets that arrived are kept, each still switched by its own torch index. If nothing but left 2's sheet arrived, the one-sheet road is taken as before. Which set is eligible is unchanged: same sheets file, same digest test, same commit test for the architecture folder.

`src/world/gallery/bay1/loaderIdentity.test.ts`: five new tests, sixteen in all. One older test lost its last clause ("one of its pictures is missing" then one sheet), which is the behaviour the trial changes.

| case | left 2 burning alone | right 2 burning alone, before | right 2 burning alone, trial |
|---|---|---|---|
| all five pictures arrive | left 2's sheet, same scale as the one-sheet road | right 2's sheet | right 2's sheet |
| right 3's picture missing (404, or no answer) | unchanged | no light | right 2's sheet, same scale as with all five |
| right 2's own picture missing | unchanged | no light | no light; the other four as with all five |
| none of the four further pictures | one sheet, as before | no light | no light |
| sheets file names another model (with or without a missing picture) | one sheet, as before | no light | no light; none of the four asked for |
| no sheets file | one sheet, as before | no light | no light |

- Before the loader change: 2 failed, 14 held (`round42-logs/red_before_change.txt` on the trial branch). After: 16 held (`green_after_change.txt`). Typecheck: exit 0 (`typecheck.txt`). MEASURED.
- Ran only `npx tsc --noEmit` and `npx vitest run src/world/gallery/bay1/loaderIdentity.test.ts`. No full suite, no build; no `dist` exists.
- Limits of the trial: the test answers requests from memory; no picture is decoded and nothing is drawn. A sheet that fails is dropped without a word, as the whole set was before. A texture that loaded but is not used (only left 2's arrived) is not disposed; the old code had the same gap when one picture failed.
- With the installed files the trial changes nothing: all five arrive on both.

## Cost and eligibility (MEASURED)

- Files: 3,936,665 bytes for the five sheets, 1,371 for the sheets file, 3,576 for the notes.
- On the card: 5 x 1024 x 1024 x 4 = 20.97 MB for the five, 4.19 MB for the single left 2 sheet, which is loaded even when the five are used, and 2.10 MB for the 512 x 512 half-float sum target. 27.3 MB together.
- Per frame: up to five additive quads over 262,144 pixels, only when a lit flag or the flicker changed.
- The trial adds no file, no request and no memory: it asks for the same five pictures and keeps fewer when some fail.
- Eligible: a set whose sheets file is at the bay's address (or the architecture folder's with the commit the loader names) and, on my branch, states the digest of the model that loaded or none.

## Why the other data cannot be reused (MEASURED)

- `public/assets/gallery/architecture/king1/`: five sheets baked on the model at 9dd1e3a (sha256 875b58af..., 28,711 points in its first primitive). None of the fists' 5,827 points on the installed model is found there with the same second UV. Read at the installed model's fist points, that set lights 9 to 19 % of the skin against 40 to 83 %, and its correlation with the right sheet for the same fire lies between -0.10 and +0.12. The loader never takes it (the commit it asks for is e3f9fe8). Another model's sheets.
- The sheets on my work branch belong to that branch's own model (sha256 314eb5e4..., 36,061 points): 162 and 196 of the fists' points share a second UV with it, none the place as well.
- The per-king capture is made while running, film tier only, camera within 14 m, one cube at his chest [-3.85, -1.05, -75.4], with him hidden. It holds no shadow of his own body and is not per fist or per lamp.
- Left 5 to 9 and right 4 to 9: the bake reached 10 m; those lamps stand 11.5 to 27.4 m from his box centre. No data exists to select. Giving them light would need a new bake, which this round forbids.

## Slips and limits of this round

- Checkpoint 1 said "follows ... not the left lamps (under 0.19)"; the largest is 0.186 (near fist, left 2 lamp). It stands.
- Checkpoint 1 gave "27 MB on the card" without its parts; they are above.
- Fist point lists are the round 37 lists for the installed model (far hand 2,906 points, near hand 2,921).
- No claim is made about how he looks.

left_1 in surface.ts is unchanged: exposure 0.94, contrast 1.75, roughnessFloor 0.32, mirrorFill 0.68, kneeStart 0.33, kneeCeiling 2.6, cavityFloor 0.6, grainRoughness 0.02, grainColour 0.02, paintContrast 0.
