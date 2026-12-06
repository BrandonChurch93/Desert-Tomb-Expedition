# final

Tomb Front, Round 3. Unit: entrance and bent canyon. State of every part named here: **staging in code** (rows stay stand-in). No row changed, no state promoted, no merge, no deployment, no paid call, no sound, no change to references or main, no force push. Each claim is marked MEASURED, STATED or UNKNOWN. This report is over 250 words.

- Art trial: branch `agent/front-quality-r3`, source tip `69c245109158e6fd33b0e82f1bdccbaead4a4408` (passes a `3ee50ccf`, b+c `93bfc350`, d `6ae90199`, e `69c24510`), descends from the R2 tip `0dd12e2c`. Build code hash `56b7528e2fa5`, the hash the final stills carry (MEASURED). Later commits on the branch change only reports.
- Bent wall rotation, separate: branch `agent/front-bent-rotation-r3`, tip `38636d7f3fe1417f27b5dc9a6f30e8415fcc5425`, descends from `93bfc350`. One test file and one note; no source changed.
- Stills: proof-only branch `agent/front-quality-r1-proof`. Immutable Round 3 proof commits, each on top of the last: `395ae8d6` (pass a), `f4869354` (pass c), `84e31f0d` (pairs c), `77296446` (upright material pair), `03935bd7` (pass d), `4df7f882e7f4ba9c31dd197f52f5e12009aef4c5` (pass e, final). All Round 1 and Round 2 originals are still in the tree (`proof/front_r1/`, `proof/front_r2/`), history `afb4ba7d` to `b51dba9a` unchanged underneath (MEASURED).
- Files changed against R2: `src/world/front/forms.ts`, `index.ts`, new `shade.ts`. Nothing outside `src/world/front/` and `reports/front/` (MEASURED, `git diff --stat`).
- Read: `kit/04-LOOK.md`, `kit/sheets/front.md`. S02 key file hash equals `f33dfd62b5033e336ac2eaaed3f2a052fa70517083a6699ac6962a30ae97481d` (MEASURED); no other key opened this round.
- Brief kept word for word at `out/work/front_r3/brief-front_r3-01.md` (git-ignored).

## The four named things, near and approach

1. **Side shadow.** MEASURED: these views have no shadow maps, and their sun is the camp's (elevation 34, azimuth 68), not the sheet's. STATED: so the shadow is drawn in this unit's own materials (`shade.ts`), per pixel, with that same sun: it takes away direct light only, from a leaning rim on the right, the rock right of the recess, the lip over the frieze and the two figures. The near still shows a hard slanted edge across the court sand and up the left dressed flank, and a figure-shaped shadow on the wall behind each statue. The approach still shows the same slanted edge on the sand beyond the slot.
2. **Sandstone strata.** STATED: thin bedding lines and partings per pixel, full on rock, faint on the carved face, none on sand. The near still shows them on both cliffs and faintly on the flanks; the approach still shows them on the lit cliff over the door and, dimly, on the slot walls.
3. **Little cube kerbs.** Taken out (MEASURED in code: the kerb and chips are no longer built). The stills show a few small rounded pale rocks at the flank feet instead, and sand that rises 0.16 m to the wall foot.
4. **Right cliff teeth.** The flank tops are level and the strip beside the recess is planar at all heights; the stills show both corners beside the carved face as straight edges. Lost blocks in the cliffs are eased into hollows (pass d).

## Measured

- **Banks outside the reachable route.** 51,990 reachable points (0.05 m, flood through the walker's collision test): bank rise max 0. Sand over the walker's floor +0.001..+0.017 m (rough tier up to +0.020), none over 0.020; bent floor 0.000 on 7,357 points; 14,971 reachable points outside the layout's bent corridor with nothing of this unit under them, as in R2. Run on pass d's source; pass e changed `shade.ts` only.
- **Neighbours.** `camp.test` and `ramp.test` at 1360x765 on the final code: pixel hashes `cb83810d…a2e8` and `b67e63d2…2a3d`, equal to baseline.
- **Slot wall colour in the approach still.** Mean rgb (26, 6, 2) left and (30, 7, 2) right, up from (18, 2, 0) before pass e. The sheet asks #3A1F18..#542E23, that is (58, 31, 24)..(84, 46, 35). Still too dark and too red.
- **Clay.** `front.test` clay not blank: 162 colours, std 41.7.

## Dark upright by the right statue: R2 was wrong

My R2 report called it the right figure's own lower limb. That is wrong. R2 probed columns 762 to 773 of 1360; the upright's own columns are 772.5 to 782.

- MEASURED: of 35 sight lines through it, 13 meet `torch_holder_stake_iron` first: the hands unit's iron torch stake (`holder_door_seal`, material `hands_forged_iron`, metalness 0.86, roughness 0.68, no environment map; the scene has no environment). It stands inside the right statue's box, in front of its arm.
- MEASURED, face orientation and normals: the statue file has no materials or vertex colours; the 25 statue triangles in R2's box wind with their normals (0 flipped) and face the sun more than the mirrored left ones. No thin tall piece exists among the statues' 63 welded pieces.
- MEASURED, material comparison in the running page, nothing hidden, no file changed: the same view drawn twice, the second time with a copy of the stake's material at metalness 0. 360 pixels change, all inside the upright's own columns and rows; mean luma there 56.1 to 61.9. The pair shows the stake going from black to dark grey and nothing else changing.
- STATED: it is dark because it is dark iron with nothing to reflect. Not this unit's to edit. The statues are kept as they are.

## Bent wall rotation (separate branch, note `reports/front/round3-bent-rotation.md` there)

Name: **turn sign of the collision test**. MEASURED: the engine draws `rotation.y = +turn` (`src/scenes/blockout.ts` line 773); `resolveHorizontalCollision` resolves `-turn` (`src/scenes/colliders.ts` lines 262 to 265). `npx vitest run src/world/front/bentWallRotation.test.ts`: exit 0, 7 tests. Left bent cliff: 3,178 of 19,881 points (198.6 m2) are rock as drawn but free to the collision test, 3,177 the other way; right: 2,906 and 2,906 of 19,600. The collision solid equals the box drawn with -turn at every point of both. Centre line 0 of 17 blocked; layout path 0 of 11 blocked. Path, colliders and layout untouched. UNKNOWN: which side is meant to be right.

## Gates on `agent/front-quality-r3` at `69c24510` (exit codes, MEASURED)

`npm run -s typecheck` 0; `npm run build` 0; `npm run -s dist-check` 0; `npx vitest run src/world/front` 0 (5 of 5).

## Stills (proof branch path, bytes, sha256 of the original; all unmarked)

| path | bytes | sha256 |
|---|---|---|
| proof/front_r1/base_front_test.png (original near) | 2682270 | 8f1e91c3dbee50606bed5017823e5e14680a34956370c5b36f8fc6c545346ed2 |
| proof/front_r1/base_exterior_front.png (original approach) | 2816106 | 8eb34de141556289b615ec9dd5f60fa347f9e30e94c223f5a5d6a1a2e3a5676b |
| proof/front_r3/r3e_front_test.png (fixed near) | 2394007 | 328ad5500b420926010d7b8373233bca4618698dc514c2ca653681a6f9d69843 |
| proof/front_r3/r3e_exterior_front.png (fixed approach) | 1495601 | 758e6118d2f0fcdd42aa7f4e4f4a049946dabd9afd912b9f8937735ff45a58a7 |
| proof/front_r3/r3e_pairs.png (both originals beside both fixed) | 2959474 | 923c09ced9e4346e9689ab25194af80d930acd07572cde9a04418a7990d94834 |
| proof/front_r3/r3e_front_test_clay.png | 905904 | 2ad65eda332d007d96d887c22b34aefbe19fec45d5d733a2d487d711b3158936 |
| proof/front_r3/r3_stake_material_pair.png | 202512 | 5a82f5350e47a2718d454a09286e35632aee0e632d28026fd8b67a5983ac0ba8 |

Earlier Round 3 passes (a, c, d) are kept beside them in `proof/front_r3/`.

## Not reached

- A computed shadow from the real cliffs. The shadow is drawn.
- The sheet's sun (11.5 degrees, azimuth 248). The light code is shared and not mine to change.
- A drift banked across the court as in S02: the court is reachable, so the sand there stays within 0.02 m of the walker's floor.
- Rough-hewn, cracked flanks and water-worn fluting on the slot walls.
- The bent leg past z 22: still not built, for the reason named above.
- Floor support for turned floors and a walking-body test of the rotation.
- No port branch this round.

## What went worse, plainly

- The shadow falls from the right; S02's falls from the left. It follows the engine's sun so that it agrees with how the statues and door are lit.
- The door and the statues do not take the drawn shadow. The figures' shadows stop at the door's edge.
- The approach still is darker than S02: 70 % of its pixels are under 16 of 255, against 48 % in S02.
- The cliffs are a more saturated orange-red than S02, and their relief still reads as big stacked ledges with a few faceted edges.
- The court sand is flat.
- My R2 finding on the dark upright was wrong and stood for a round.
