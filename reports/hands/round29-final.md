final

Hands & Torch — Round 29 final report
Branch: `agent/hands-look` | Head: `c9591c43` (merged `origin/main` `76569997`, pushed to `origin/agent/hands-look`).
Untouched as ruled: carried light (`16 cd`, `#ff9838`), `HANDS_UNDER_BASKET_SHARE` (`0.46`), `HANDS_SLEEVE_FLOOR_BOUNCE_GAIN` (`0.055`), no wrap term on the sleeve, `world/layout.json`, `tools/still-fresh.test.mjs`, gallery rubble, and `parts/PARTS.json` (rows remain `stand-in`).

## Measurements (R28 vs R29 vs T-A, identical boxes)

- Sheet frame L*: T-A `mean 30.30, p95 57.63` | R28 `mean 24.94, p95 54.59` | R29 `mean 25.03, p95 55.20`
- Film `hands.test` frame L*: R28 `mean 5.82, p95 28.80` | R29 `mean 6.25, p95 30.60`
- Flame (`x=[0.05..0.32], y=[0.00..0.52]`): T-A `max L* 98.3, >L*90 21.29%, height 590 px` | R28 `max L* 99.2, >L*90 15.48%, height 794 px` | R29 `max L* 99.2, >L*90 23.86%, height 765 px`
- Iron straps (`x=[0.12..0.38], y=[0.34..0.60], L* 6..32, C* < 12`): T-A `med L* 19.7, C* 5.5, hue 60.5 deg` | R28 `med L* 14.3, C* 1.7, hue 74.4 deg` | R29 `med L* 14.3, C* 1.7, hue 74.4 deg`
- Burlap cloth (`x=[0.12..0.38], y=[0.34..0.60], L* 18..55, C* >= 12, hue 30..85`): T-A `med L* 31.6, C* 20.5, hue 66.0 deg` | R28 `med L* 33.1, C* 26.8, hue 66.4 deg` | R29 `med L* 32.1, C* 23.2, hue 63.8 deg`
- Film brass collar (`x=[0.16..0.26], y=[0.63..0.72], L* > 18`): R28 `med L* 39.5, C* 22.0, hue 76.5 deg` | R29 `med L* 29.0, C* 38.1, hue 70.6 deg`

## Code findings and changes (Items 1-9)

- Item 1 (flame): Replaced the 5 straight outer ribbon tubes and 92x core blob with one cohesive domain-warped 3D FBM turbulent flame envelope, calibrated yellow-white foot heart, orange-gold torn upper tongue, and billowing grey smoke plume (`src/hands/models.ts`, `src/hands/sheetScene.ts`).
- Item 2 (cage): Rebuilt as 6 heavier riveted hammered iron straps (`10.4 mm` wide) biting into the burlap (`R = 0.0256 m` vs cloth crest `0.0292 m`), with thick forged iron hoops at head top and foot and rusty-brown patina (`pipeline/blender/tools/build_tools.py`).
- Item 3 (cloth): Sculpted 3D wrapped burlap folds into the head mesh (visible in grey clay) with dirty, soot-stained burlap albedo darkening toward the flame.
- Item 4 (head vs handle length, measured): T-A `0.301` (`452.6 px` head / `1503.0 px` handle); R28 `0.250` (`0.122 m` / `0.488 m`); R29 `0.300` (`0.132 m` head `Z = 0.156..0.288 m` / `0.440 m` handle `Z = -0.284..+0.156 m`).
- Item 5 (handle and grip): Thickened shaft (`R = 0.0155..0.0188 m`) with dark charred wood grain; replaced the red-brown wavy sleeve and white zigzag stitches with dark worn leather, raised vertical seam, creases, and subtle dark waxed cord stitches.
- Item 6 (brass collar pale grey in hall — by code): `src/hands/nearLightKnee.ts:238` added untinted `brassSpec * 1.35 * vec3(1.0, 0.84, 0.52)` without multiplying by `baseAlb`, then `uChromaKeep = 0.78` (`src/hands/heroLoader.ts:226`) desaturated it and `knee = 0.50` compressed it to pale grey. Fixed by multiplying brass diffuse and specular by `baseAlb` and bypassing knee desaturation on `collarMask`; hall collar chroma moved from `22.0` (R28) to `38.1` (R29).
- Item 7 (left hand orange-red and black fingertips — by code): Black fingertips came from `pipeline/blender/hands/bake_hand_weathering_r5.py:493-507`, which darkened `nail_groove` by `86-90%`, painted `grit_col = [0.09, 0.07, 0.05]` at `86%` weight over `nail_grit`, and clamped AO to `0.04` (`10/255`), then `src/hands/loader.ts:143` amplified it with `aoMapIntensity: 1.85`. The orange-red glove cast came from `src/hands/nearLightKnee.ts:247` adding an orange-red terminator boost `vec3(1.0, 0.46, 0.28)`. Fixed by reducing `nail_groove` darkening to `0.28-0.32`, warming `nail_grit` to `[0.34, 0.27, 0.21]` at `0.24`, raising the AO floor to `0.38`, lowering `aoMapIntensity` to `0.42`, removing the orange-red terminator boost, and tuning hand albedo (`#b6a596`), `specularIntensity: 0.30`, and `chromaKeep: 0.64`.
- Item 8 (pry bar head): Rebuilt as a thicker forged dark steel claw with tight bevelled edge (`build_tools.py`) and lowered `envMapIntensity: 0.34`, `specularIntensity: 0.32` (`src/hands/heroLoader.ts`).
- Item 9 (short pale dash at hall frame center — by code): Located at `x = [1297..1417], y = [851..852]` (`121x2 px`). Casting the `hands.test` camera ray from `[0, -1.85, -78.2]` along `-Z` hits `z = -104.5..-105.0, x ≈ 0, y = -3.50`, which is the doorway threshold seam between Area 7 (`gallery`) and Area 8 (`burial`). Not ours (`hands`), so left untouched.

## Budgets

- `torch.glb`: 5,800 tris, 1 draw call, 377.8 KB
- `prybar.glb`: 4,176 tris, 1 draw call, 242.5 KB
- `disc.glb`: 4,640 tris, 1 draw call, 284.5 KB

## Gates on `c9591c43`

- `npm run typecheck`: exit `0`
- `npm run build`: exit `0` (`code f501cccefd0a`)
- `npm run dist-check`: exit `0` (`PASS`)
- `npm test`: exit `1` (`76 passed | 1 failed (77)`, `552 passed | 1 failed (553)`). All `src/hands/*` tests pass (`hands.test.ts` 5/5, `heroLoader.test.ts` 3/3, `nearLightKnee.test.ts` 7/7, `tools.test.ts` 7/7). The sole failure is `tools/still-fresh.test.mjs` (`gallery.look after gallery.look.clay` differed by 34 px on run 1 and 35 px on run 2 — non-deterministic across identical runs, outside `src/hands/`, and untouched per brief).

## Stills (unmarked 2720x1530 copies under `out/work/hands_r29/attach/`, sha256 taken in place)

- `torch.sheet.r29.clay.2720x1530.png`: `c3025f51d14b8e52deb717d4de754215b60ef5ac71d83655bf97f70a9e4edb33`
- `torch.pair.TA_vs_r29.2720x1530.png`: `7c1bf5b862a9dac2c8c9f8d7a00d88ba92d8337831caccdda550ca9b79a30fcf`
- `hands.test.r29.film.2720x1530.png`: `b5d693d6a2db5bd6026dc8b6ded23e83f21e5efe166e41c2b4afc98f3efbae7e`
- `hands.left.r29.close.2720x1530.png`: `e15d5dd4289e2b97ee6d366560dbee9c56599987ee8513cdf09a5af6c1f397b1`

## Plainly not reached

- On the neutral sheet key, the iron cage straps still measure darker and less rusty (`med L* 14.3, C* 1.7`) than T-A's (`med L* 19.7, C* 5.5`), so the rusty-brown warmth and worn bright bevel highlights on the hammered straps remain subtler than T-A.
- The sheet flame height (`765 px`) is still taller than T-A's (`590 px`), and the grey smoke plume above the flame is softer/subtler on the sheet than T-A's denser wisp.
- `npm test` exited `1` solely on untouched `tools/still-fresh.test.mjs` (`gallery.look after gallery.look.clay`, 34-35 px non-deterministic diff).
- Rows remain `stand-in`.
