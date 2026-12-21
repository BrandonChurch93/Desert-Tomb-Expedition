# King 1, round 30: notes

Unit stays `stand-in`. Nothing is installed: `public/assets/gallery/bay1/` is as on `main`; every state below is a trial drawn from a copy and restored. `left_1` in `surface.ts` is unchanged (exposure 0.94, contrast 1.75, roughnessFloor 0.32, mirrorFill 0.68, kneeStart 0.33, kneeCeiling 2.6, cavityFloor 0.6, grainRoughness 0.02, grainColour 0.02, paintContrast 0). Each claim is marked MEASURED, STATED or UNKNOWN.

## 1. Which finger and wrist surfaces show in the walk (MEASURED, `round30-logs/vis30.py`, `vis30_W.log`)

Twenty walk cameras, mean a frame (1360 wide). Hand z+ fist 474 px: finger outer ends (knuckle side) 34%, thumb 22%, groove sides 21%, palm/back blocks 21%, fronts 3%; index 7 px, middle 81, ring 93, little 92; cuff 3 px; forearm skin at the wrist 150 px. Hand z- fist 552 px: palm/back blocks 52%, thumb 27%, groove sides 13%; fingers 4, 16, 21, 75 px; cuff 148 px; forearm 811 px. Close approach (1.5 m): z+ 10,664 px (outer ends 41%, grooves 24%, thumb 24%), z- 13,197 px (blocks 71%). Front (T-D's framing): 5,450 and 7,899 px.

## 2. Trial M: local fist material maps (not installed; `pipeline/kings/king1/fistmaps_king1.py`)

MEASURED before (`m30probe.log`): each fist's eight pieces lay 17 deep on one patch of about 58 texels (occlusion flat 205, no pits, normal grain 3.5-4.1); the forearm beside them has pits and wear (occlusion 65/77/91 at the 10th/50th/90th hundredth, roughness 72/85/105, normal grain 6.3, about 240 texels a metre).
What M does: the fist pieces get charts of their own (box projection in the hand's frame, 240 texels a metre) in four unused 256 squares of the same atlas; the squares are filled from a forearm square's gold. No finger, knuckle, nail or line is drawn. Shape, normals, second UV set and every other piece stay equal (logged true); maps change only inside the four squares; base colour of the gold is not changed.
- First M ("square", state WM205): the arm's square laid as it is. STATED: tone steps showed at chart seams. Kept as a control.
- M2 ("space", states WM2, WE4M2, WE5M2): the arm's fine grain only, plus broad wear laid as one field in space (wavelengths 0.05-0.22 m), so neighbouring charts agree. Occlusion level 205 as before; a variant at 240 (WM2o240) was drawn too.
Cost MEASURED: W 36,061 points, 2,808,916 bytes; W+M2 39,166 points (+3,105 doubled on chart seams), 2,982,796 bytes; W+E4+M2 39,925 points, 3,025,296 bytes (8 texels under more than one triangle); W+E5+M2 40,459 points, 3,055,200 bytes (19 texels).

## 3. Trial E: broad form of the fists, separate from M (not installed; `pipeline/kings/king1/fistform_king1.py`)

The fist, cuff and nearest forearm rings are taken as one solid, blurred in space; fist points move a share of the way to the level surface of the blur. Points next to the rod are held (7 to 22 mm). No map is touched; cuff, arm, rods, face and every other piece are equal (logged true).
- E (0.8, 8 mm), E2 (0.85, 9 mm, hold 7-22), E3 (buried points not held): built, not drawn (E held most points; E3 left fragments in my own preview).
- E4 (0.85, 9 mm; points inside a neighbour sent under the form): 3,868 points moved (heartbeat 2 said 3,865; the log says 3,868), median 2.3-2.8 mm, 90th centile about 15 mm, most 18.7 mm. Drawn in clay and gold.
- E5 (1.0, 13 mm): 3,900 points, median 3.9-4.3 mm, most 22.0 mm. Drawn in clay; gold with M2.
- E6 (as E4, farthest move 45 mm instead of 22): 5,742 points, most 38.2 mm; groove share no better than E4 (z+ 17.5%, z- 11.8%); not drawn. It was made with one more step of the walk to the surface (24) than the committed script now takes (23).
Normals of moved points turn by 10.8 degrees on average in E4 (most 66.6), 15.2 in E5 (most 156.4) and 16.9 in E6 (most 163.1): in E5 and E6 some points sent under a neighbour turn right over. The forearm's skin is not moved (0 points); only the fists' sixteen pieces move.
Rod contact MEASURED: pairs touching kept 30 of 30 (z+) and 31 of 31 (z-) in E4, E5 and E6; the count of rod-surface samples inside pieces changes a little (E4, z+ block3 139 to 130, index 98 to 100; E5, z+ block3 139 to 125).

## 4. Numbers

Picture measures (`round30-logs/fist30.py`, full table `fist30.log`), fist minus adjoining wrist:

| state | walker's eye L50 | hue | close approach L50 | front L50 | z+ "line" at walker's eye |
|---|---|---|---|---|---|
| C (installed) | -14.8 | -6.6 | +1.6 | -4.0 | 0.30 |
| W | -16.2 | -7.0 | +1.8 | -4.5 | 0.39 |
| W+A (round 29) | -17.0 | -7.8 | | | 0.37 |
| W+B (round 29, still WB2) | -8.9 | -3.5 | | | 0.45 |
| A+B (round 29) | -11.3 | -4.8 | | | 0.32 |
| W+M first | -12.1 | -5.7 | -0.1 | -0.9 | 0.38 |
| W+M2 | -10.1 | -4.7 | +2.6 | +1.4 | 0.05 |
| W+M2, occlusion 240 | -4.6 | -2.2 | +5.0 | | 0.07 |
| W+E4 | -14.5 | -6.3 | +0.8 | -4.6 | 0.30 |
| W+E4+M2 | -7.8 | -4.0 | +1.3 | +1.5 | 0.05 |
| W+E5+M2 | -7.4 | -3.9 | 0.0 | | 0.07 |

"line" is how far the finger-width shading of the fist runs one way (0 = every way alike, 1 = all parallel). No fist pixel is clipped in any still (0.0%). The wrist itself is the same in every state (walker's eye L50 62.0, span 64.6, hue 71.2).
In clay the fists are not darker than the wrist at walker's eye (C +1.8, W +1.9, E4 +2.2, E5 +2.5): the gap in gold comes with the gold material. The picture "ridge" and "line" measures do not move in clay between W, E4 and E5 (close z+ ridge 2.31, 2.23, 2.13; line 0.56, 0.56, 0.57): clay is lit too flat for them; so the form is measured from the shape instead.

Form from the shape (`round30-logs/groove30.py`, `groove30.log`): the fist seen from the walker's eye as a height field in 1 mm cells; share of the seen area lying more than 3 mm under its own closing by a 60 mm disc, and the 90th centile of that depth.

| shape | z+ share | z+ q90 mm | z- share | z- q90 mm |
|---|---|---|---|---|
| C | 20.6% | 8.2 | 12.1% | 3.8 |
| W | 26.6% | 10.1 | 14.4% | 4.7 |
| W+A (round 29) | 26.3% | 10.5 | 16.7% | 6.2 |
| W+E4 | 16.2% | 5.8 | 12.2% | 4.1 |
| W+E5 | 10.3% | 3.2 | 12.9% | 4.4 |
| W+E6 | 17.5% | 6.6 | 11.8% | 4.0 |

Across the walk (`round30-logs/walk30.log`; eleven of the 20 frames of each walk; W's walk is round 28's, W+E4+M2's was drawn this round at 30.5-31.9 s a frame for its last frames, film tier): fist minus wrist L50 W -14.7 to -16.5, W+E4+M2 -5.8 to -9.0; hue W -6.6 to -7.0, W+E4+M2 -3.6 to -3.9; z+ "line" W 0.21-0.41, W+E4+M2 0.01-0.18. The z+ fist's own L50 rises from 43-47 (W) to 56-58 (W+E4+M2); the z- fist's stays (44-52 in both).

## 5. Reading (STATED, from the whole frames and my own enlargements of them)

- At close approach every state's fists are as light as the arm (the carried torch lights them); M2 gives them the arm's mottle, so fist and forearm read as one worn gold there. W's fists are smooth beside a mottled arm.
- At walk distance W's z+ fist reads as a dark, striped mitt. M2 lifts it toward the arm and the stripes fade; E4 alone softens the stripes a little and leaves it dark; E4+M2 reads nearest to the arm, with the faintest stripes. E5+M2 is not clearly different from E4+M2 at that distance.
- In clay, close: E4 keeps four broad fingers with shallow grooves; E5 nears a plain lump. Hand z- (palm and back blocks toward the walker) is hardly changed by any take.
- In the front frame beside T-D every state's fists still read as ridged fists; T-D's are hands with separate fingers. This round narrows the gold gap and softens the grooves; it does not make T-D's hands.
- Occlusion 240 closes more of the L50 gap, but it is a brightness change only; I do not take it as a better match on that number alone.

## 6. Disk

Free space ran near the 750 MB reserve. To keep the reserve without removing work (`out/work/king1/r30_freed.log`): 23.1 MB of copies in `out/work/king1/attach/` from round 23 were removed, each after its byte-identical twin under `out/work/stills/` was checked by sha256 (the twins stay); 104 MB of byte-identical twins from closed King 1 rounds were joined as hard links (every path keeps its bytes). One pair that was not King 1's was made two files again at once. No original, scene or unpushed work was removed.

## 7. Gates and what stayed

MEASURED after every render had ended, on tree `1a028d86` (main `a4468e49` merged, no rebase; `dist` re-built first): typecheck exit 0, dist-check exit 0, `tools/still-fresh.test.mjs` exit 0 (`round30-logs/gates30.md`). `public/assets/gallery/bay1/` and `src/world/gallery/kings/surface.ts` differ from round 29's tip `c3db2ca9` by 0 lines: the branch still carries C (glb sha256 `314eb5e4...c30a`), as the comparisons' "current installed figure". Face: every trial logs all points outside the fists and every other piece equal to W's. Earlier takes kept: C, S, U, W, W+A, WA16, W+B at three levels, WB1 (negative control), A+B, and this round's first M and E, E2, E3, E6 (built, not drawn). Refs of rounds 27 to 29 are where they were.

## 8. Open and UNKNOWN

- Live frames a second with any trial: UNKNOWN (not measured this round).
- Whether E4's fists read as fingers to the lead and to Brandon: UNKNOWN; the reading above is mine.
- Hand z-: no form take changed it by measure; its stepped blocks wrap the rod. Open.
- The fists against T-D's hands: open, as above.
- Trial maps are not installed; a full 4096 set is about 10.8 MB and stays under `out/work/king1/maps30/` (sha256 in `round30-logs/maps30_sha256.txt`); the script rebuilds each set from the installed maps. Every trial set is kept whole on the work branch in a small form under `pipeline/kings/king1/trial30/<set>/`: the four 256 squares of each map (the only pixels M changes; `squares30.py cut` logged installed map + squares = trial map in every pixel, true for all five sets; `squares30.py join` writes the full maps again), with `set.json` (sha256 of the full files as drawn) and the fill tiles `fist_gold_*.png`.
