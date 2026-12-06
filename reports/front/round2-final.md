# final

Tomb Front, Round 2. Unit: entrance and bent canyon. State of every part named here: **staging in code**. No row changed, no state promoted, no merge, no deployment, no paid call, no sound. Each claim is marked MEASURED, STATED or UNKNOWN. This report is over 250 words.

- Source: branch `agent/front-quality-r2`, source commit `3dd8400a` (later commits change only reports). Build code hash `2ceaaefae36c`, the same hash the final stills carry (MEASURED).
- Port, not merged: branch `agent/front-port-r2`, commit `01d91bab`, on shared main `2e686bf5`.
- Stills: proof-only branch `agent/front-quality-r1-proof`, commit `b51dba9a`, folders `proof/front_r1/` (all Round 1 originals kept, both blank clay approach stills among them) and `proof/front_r2/`.
- Brief kept word for word at `out/work/front_r2/brief-front_r2-01.md` (git-ignored). References S02, S13, S13b: file hashes equal the config keys (MEASURED in this clone).

## Findings

1. **Chest rod, MEASURED.** 60 sight lines of `front.test` through the dark upright all meet `front_colossi_hero` first (shared `tomb_front_hero.glb`). In the file it is a round form about 0.13 m across at x 0.71..0.84, y 0.54..0.87, z 0.89..0.99, part of one welded piece of 4,816 triangles that widens below and runs forward to z 1.7: the right figure's own inner lower limb, not a separate mesh, not of this unit. Winding agrees with the stored normals. Why it draws black: UNKNOWN. The shared figures are kept as they are; the dark upright is still in the picture.
2. **Round 1's 0.354 m, reproduced, MEASURED.** Round 1 source (`490651c8`) run again: sand function at (3.30, 1.35) is 0.1222 over a floor of -0.2314, gap +0.3536 m; by actual triangles +0.353 m at (3.30, 1.30). **Reachable**: the walker's collision test leaves (3.30, 1.35) unmoved and it joins the path by a 0.05 m flood. Round 1's court by triangles: 10,820 of 19,360 reachable points over 20 mm, 5,073 over 50 mm.
3. **Contact now, MEASURED** (topmost drawn triangle of this unit under each point, minus `floorHeightAt`; reachable set = 51,990 points at 0.05 m, flood-filled through the walker's collision test):
   - reachable court, 19,360 of 19,360 points: **+0.003 to +0.017 m, mean +0.010, none over 0.020** (rough tier: up to +0.020).
   - straight leg and bend: sand +0.001..+0.017 m; bent leg inside the layout's corridor: the first bent floor, 0.000 m (7,357 points).
   - 14,971 reachable points have nothing of this unit under them: see 5.
   - high drift: rises only inside the right figure's box and the right flank's box, behind a kerb of fallen stones, capped at y 0.28; its rise on every reachable point is 0.
4. **Neighbours, MEASURED.** `camp.test`, `ramp.test` and `escape.s13b` at 1360x765: baseline (`87c5db46`) and current give the same pixel hash and the same file hash, each of the three. To get there the forms' sand on the bent leg had to come off: with it, `camp.test` differed in 28 pixels at the foot of the canyon's mouth. It is written and off (`FRONT_BENT_LEG_SAND`).
5. **Bent leg past z 22: not built; shown why, MEASURED.** The walker's collision test turns boxes by `-turnYRad`; the layout and the drawn stand-ins turn them by `+35`. So the two bent-leg cliff boxes stand mirrored for the walker, who past z 22 can stand from x -1.2 to at least x 6.95 at z 23..26, not in the layout's 2.5 m corridor. Walls built to the layout stood over 1,401 reachable sample points. The walls are written and off (`FRONT_BENT_LEG_WALLS`). Colliders, cameras, statues and route untouched. `escape.s13b` is the same picture pixel for pixel at baseline and now; by eye (STATED) it shows open desert and the camp, no canyon. Whether any other existing view shows the bent leg: UNKNOWN (`escape.s13a` not drawn).
6. **Clay.** `front.test` clay: matched camera, not blank (MEASURED: 163 colours, std 41.9). `exterior.front` clay: still only two flat grey fields (95 colours, as at baseline). MEASURED cause: the first surface on that camera's centre line is the camp's `camp_canyon_cliffs_hero`, back-facing, 2.67 m ahead; clay draws both sides. Not obtainable from that camera inside this unit.

## What the stills show (STATED, by eye, unmarked side by side)

`front.test`: striped banding gone; the court's walls are large ledged blocks with crisp edges; a darker broken band of rock over the frieze; flanks broader, pale, with shallow hollows and a few jagged teeth at the right flank's upper edge; flat rippled sand; small stones round the right figure's base with a low pale bank behind; chips along the wall feet. `exterior.front`: the slot's walls are big smooth faces with a few ledges; small square chips at their feet. Against S02 it is still far off: no battered rough-hewn flanks, no fine strata or cracks, no banked drift across the court, no raking light.

## Port (staged, not merged)

`agent/front-port-r2` `01d91bab`: three files under `src/world/front/` (`forms.ts` 792 lines, `index.ts` +16, `textures.ts`), TypeScript only, no script, no bpy line added (MEASURED). Carved face and ledged rock only; sand, ground, figures, door, loose rocks as on main. Checked there: typecheck 0, front tests 5 of 5 (exit 0), build 0, dist-check 0; `camp.test` pixel hash equals baseline (MEASURED). Not checked there: ramp, clay, contact.

## Gates on `agent/front-quality-r2` (exit codes, MEASURED)

`npm run -s typecheck` 0; `npm run build` 0; `npm run -s dist-check` 0; `npx vitest run src/world/front` 0 (5 of 5). Triangles drawn by this unit's code at film, hero file not counted: 132,530.

## Stills (proof branch path, bytes, sha256 of the original)

| path | bytes | sha256 |
|---|---|---|
| proof/front_r1/base_front_test.png | 2682270 | 8f1e91c3dbee50606bed5017823e5e14680a34956370c5b36f8fc6c545346ed2 |
| proof/front_r2/r2f_front_test.png | 2487612 | c02e4fb79a49d6b484e6e72e66c3309f042459914c3db03856b9f5de9fa4945f |
| proof/front_r1/base_exterior_front.png | 2816106 | 8eb34de141556289b615ec9dd5f60fa347f9e30e94c223f5a5d6a1a2e3a5676b |
| proof/front_r2/r2f_exterior_front.png | 1702223 | f53f8f369a0171d07930ada06c6805669a50d9b356782438929d76d7459ad6b8 |
| proof/front_r1/base_front_test_clay.png | 801474 | 46e84ef9368a831360b2d617a430f5d95ab48c40775533968180581eb382c604 |
| proof/front_r2/r2f_front_test_clay.png | 1055483 | fefe1927e51e97daea5ddbcabd4489719f4f8fc857a0929631189df1a87b01bb |
| proof/front_r1/base_exterior_front_clay.png | 53251 | da638fd234ae3cf163a6a1e796b04c4b5510d858ff3dadb08506df9fbc8880ee |
| proof/front_r2/r2f_exterior_front_clay.png | 54408 | 54770d7dbbfd222dd5ce70e298fa6723f6ebaa347fe0367269e146cf9d5ee809 |
| proof/front_r2/basen_camp_test.png and r2fn_camp_test.png | 734218 | 351f00835a56c15b1569e6db5fe16a455df98e9050eb6bd974e556bcc6dd341a |
| proof/front_r2/basen_ramp_test.png and r2fn_ramp_test.png | 1285422 | 96f5fd94fcf9048b15040a89b4e493abdac02e87bf29ae0a4acf704a0863e395 |
| proof/front_r2/basen_escape_s13b.png and r2fn_escape_s13b.png | 462684 | 26119865b551e6dd7014a4a333d94d1b56f5d88e6ac9803c1bd84606e9739e95 |
| proof/front_r2/port_front_test.png | 895177 | 2be0325d5a91d889243e23a8bca9f667d6b0eea4b24f971e84a687523a7b8705 |
| proof/front_r2/port_camp_test.png | 734218 | 351f00835a56c15b1569e6db5fe16a455df98e9050eb6bd974e556bcc6dd341a |

Film stills are 2720x1530; neighbour and port stills 1360x765. Earlier working looks `r2b_*` and `r2_*` are also in `proof/front_r2/`.

## Not reached

- The bent leg past z 22: no walls, no new sand drawn (5, 4).
- A true matched clay of `exterior.front` (6).
- A look of the bent leg with its walls on.
- Any figure work: no MPFB source on this machine (no Blender here, STATED); the swept-solid figure trial stays off.
- The cause of the dark upright (1).
- Port: ramp, clay and contact checks.
- No judgement against S13 or S13b: the files were verified and `escape.s13b` drawn (unchanged); `escape.s13a` was not drawn.

## What went worse, plainly

- The look is still well short of S02; this round removed defects more than it added quality.
- The sand in the court is flat to within 17 mm, so S02's wind-banked court is gone; that is the cost of the floor rule.
- The kerb reads as a scatter of small cubes, and the slot's chips as small bricks.
- The right flank has a few jagged teeth where rock meets dressed stone.
- Three look passes were spent where one was planned; the first two were not good enough to keep as finals.
- My first bent-leg sand changed the camp's view; found only at the neighbour comparison, late.
- `textures.ts` on the R2 branch still builds a `beddedRock` set that nothing uses (removed in the port).
- 14,971 reachable sample points beyond the layout's bent corridor have no ground of this unit beneath them; that is unchanged from baseline in kind (the first bent floor is 2.5 m wide) and comes from the collider clash, which is not this unit's to fix.
