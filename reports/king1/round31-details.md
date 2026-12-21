# King 1, round 31: details

Rows stay `stand-in`. Trials only: nothing installed, no acceptance asked, no score. Words: MEASURED = read by code from the mesh, the scene or a still; STATED = my own reading of a picture or of a cause; UNKNOWN = not established.

## What the round asked, and what was done

| The brief asked | What was done | Kind |
|---|---|---|
| Preserve every round-30 shape and gold finish | No round-30 shape, map or setting was changed; `left_1` unchanged; nothing installed | MEASURED (`git status` clean under `public`, `src`, `pipeline` after the last job) |
| Work on the actual finger shape around both rods, not another gold-only pass | Trial H lays the fists anew as hands (joints, knuckle row, slim thumb, palm, back slab); no map made or touched | MEASURED (hand logs: UVs, triangles equal; points moved) |
| In untreated clay, match T-D and `kit/04-LOOK.md`: where each finger bends round or goes behind the rod, the thumb crosses, the fingers meet the palm | Clay stills of WH, WH2zm, WH3b, WH3e at walk, close, front; T-D beside W and WH3e at the front still | MEASURED shares and rod cover by code; the match itself is STATED |
| Start with the side which did not change | Hand z- measured first; take WH2zm is z- only | MEASURED |
| One structural variation, not sharper or darker lines | One variation (H) in ten kept takes; no line drawn, nothing sharpened or darkened | MEASURED (no map changed) |
| Silhouettes and gaps at walking height and on a real passing view at normal speed | `sil31.py` through the stills' cameras; 18-frame pass at walking height and walk speed for W and WH3b, whole frames, silent film at 12 frames a second | MEASURED; WH3e's pass not drawn (disk reserve) |
| A crop may diagnose but cannot stand in | Proofs are whole unmarked frames; readings from my own enlargements are named as such | STATED |
| Keep face, rod shape, hand placement, forearm material | Forearm skin points moved 0; rods, discs, cuffs, wrist blocks, face untouched; fists stay inside W's outer box | MEASURED |
| If the change only reads enlarged, report it and keep the baseline | Reads at the front still's own size, weakly in the passing view, only enlarged at the walk still; nothing installed, W stays the baseline for comparison | STATED reading; nothing installed is MEASURED |
| Existing MPFB geometry and branch, scoped kit rules; free space before writing; no expensive bake; references untouched | Numpy only on the built glb; every job counted against a 600 MB reserve; no bake; references read only (hashes below) | MEASURED |
| Keep failed attempts and originals unmarked | All ten takes and every still kept; nothing drawn on any picture | MEASURED |
| Push progress text and newest proofs every 20 minutes | Heartbeats 06:58, 07:19, 07:36 and the final; proof ref moved six times | MEASURED |

## Commits, refs and exact files

Work branch `agent/king1-round31` (never merged into main by me):
- b88b36ebda6c5c5f5ef4631d53b29ffda6f1c095 Merge remote-tracking branch 'origin/main' into agent/king1-round31
- 7608c5445748a6f04cb794dffd3aee6de5cd0cf5 King 1 round 31: logs after the render queue ended (room, budget, queue, hands carried to M2)
- 67af222f5503380b7e8293244caa3883a509113c King 1 round 31: heartbeat 3, wording under the word limit
- 3618ecfcceb3ce2ede89d85d8d317cb7f56630c8 King 1 round 31: heartbeat 3 corrected (rod points inside finger pieces, exact counts)
- 933129efa8d1f1b7309ef1385e884f8a0075ef99 King 1 round 31: heartbeat 3, takes H3d and H3e of trial H measured, logs
- 33f209669d9ba55685ee269019a67b6e1380f046 King 1 round 31: heartbeat 2 and logs
- 36251cbbff29a48d5a21bf230912395452bafc51 King 1 round 31: third take of trial H (the hand's back as one slab out to the knuckle row), measuring tool and logs
- 4b5589446ff0d90f48661c630f3c95444b6f9072 Merge remote-tracking branch 'origin/main' into agent/king1-round31
- 9bc0198a4ac38f8dc1339f08b83c6c2828c04df2 King 1 round 31: trial H hand build (fingers as three joints from a knuckle row) and heartbeat 1

Proof ref `agent/king1-proofs-round31` = 9b4fbbab2542f07c2f233a0df5b867fa19b9a521 (earlier commits of the ref are kept under it).

Earlier refs, unmoved (read from the remote now):
- agent/king1-round30 = 55d8637b1fbb188821db494dd1a49dccfe8fde1e
- agent/king1-proofs-round30 = d3d5a2a6ec0f2ce10801b449d1249142259ef7d0
- agent/king1-round29 = c3db2ca94c52fd28d8c232efdb799c52fa83b2ff
- agent/king1-proofs-round29 = 9f27bce71efeaeaf43f3d7ba92713d4bb52fe246
- agent/king1-round28 = e5ba5777725dc5445cdeea793d7f740cd88d337d
- agent/king1-proofs-round28 = 57da49c9a81de93836b2725bed10479a2e54c2ce

main as merged: f83ab78e88798d1fe2c2da91823df4094b1f1d82

The commit that carries the notes, this file and the final report is named in the final report's last line.

## Notes as written through the round

Unit stays `stand-in`. Nothing is installed this round: `public/assets/gallery/bay1/` is as my round-30 branch left it (MEASURED: no difference under `public` or `src/world/gallery` between `agent/king1-round30` and this branch; the installed `king_left1.glb` is still round 25's, sha256 314eb5e4...). Every state below is a trial drawn from a copy and restored. W is the trial shape of round 28 that rounds 29 and 30 built on (sha256 795e0d41...); it is the baseline for comparison and was never installed. Correction: these notes first said `bay1` is "as on `main`" (round 30's notes say the same) and heartbeat 3 said the branch "shows baseline W"; both were wrong: `main`'s `bay1` was last changed at d15ac655 (round 10) and this branch's at 482707b3 (round 25), and the installed king is not W. `left_1` in `surface.ts` is unchanged (exposure 0.94, contrast 1.75, roughnessFloor 0.32, mirrorFill 0.68, kneeStart 0.33, kneeCeiling 2.6, cavityFloor 0.6, grainRoughness 0.02, grainColour 0.02, paintContrast 0). Round 30's shapes and gold maps are untouched; no map was made or changed and no bake was run. Words: MEASURED = read by code from the mesh, the scene or a still; STATED = my own reading of a picture or of a cause; UNKNOWN = not established.

## 1. What the fists of W are (MEASURED on `shape28/W/king_left1.glb`, each hand's own frame)

Frame: e away from the wrist, n out of the hand's back, b along the row of fingers. Each finger is a closed tube, 56 to 60 mm thick in the plane it curls in, laid as one even loop round the rod; the four loops are set off along the row like stairs (52 mm on hand z+, 28 mm on z-). The thumb is one arch 86 to 114 mm thick. The block of the hand's back is a dome standing 15 mm over the fingers. Rod radius 8.9 mm. Hand z- is the side round 30 left unchanged; the work began there (take WH2zm, z- only).

## 2. Trial H, the one structural variation (`pipeline/kings/king1/handbuild_king1.py`, not installed)

Same points, triangles, both UV sets, the one material; only places and normals of the fist pieces change. No line is drawn, nothing is sharpened or darkened.
- Fingers: each tube is laid anew as three straight joints: it leaves the far edge of the back at a knuckle, runs over the rod, turns, comes back under the rod, and its end joint lies to the heel of the palm. Knuckles on one soft arc (no stairs); the little finger the shortest.
- Thumb: slim (radius 27 to 19 mm against 43 to 57), from the heel along the first finger's outer side, crossing before the rod where the rod leaves the fist.
- Palm: the block inside the closed fingers fills the hollow and runs on under the finger ends as the heel.
- Back (takes H3 on, `back_slab=1`): the back block becomes one broad slab level with the knuckles, as wide as the four fingers, so the back reads as one plane that ends in the knuckle row and the fingers turn away from its edge.

Takes, all kept under `out/work/king1/shape31/` (table in the details file): WH (first take; front still read as a lump with ridges because the back was still a dome), WH2 and WH2zm (shallower grooves, thumb root in), WH3 (back slab, boxy), WH3b (slab rounded; the take with the passing view), WH3bzm, WH3c (back lower; no change seen from the walker's eyes), WH3d0 (thumb stood out: failed), WH3d (shorter visible fingers), WH3e (as WH3d with the last two joints opened by 10 degrees and the little finger a little longer, so the fingers stand clear of the rod). Arguments: `round31-logs/h3b.args`, `h3d.args`, `h3e.args`.

MEASURED per take (`round31-logs/hand_*.json`): forearm skin points moved 0 in every take; other pieces, unmoved points, UVs and triangles equal. WH3b and WH3e move 5,856 points in 14 pieces, the farthest 75.4 and 77.9 mm. The fist's outer box does not grow on any side in WH3b or WH3e (it shrinks by 12 to 35 mm in e, about 10 to 11 mm in n and 9 to 12 mm in b). Rod surface samples inside finger pieces, z+ and z-: W 151 and 98; WH3b 59 and 103; WH3e 23 and 0. Pairs of pieces touching: 23 to 21 (z+), 23 to 22 (z-).

## 3. What a walker's eye gets, by code (`round31-logs/sil31.py`; no picture is written or marked)

The whole model is drawn by depth through each still's own camera; areas in pixels of a 1360 x 765 frame.
- Walk still, seen fist area: z+ 456 (W), 390 (WH3b), 395 (WH3e); z- 519, 346, 360. Fists are about 21 to 34 px across.
- Front still, share of the seen fist that is the back: z+ 28 (W), 43 (WH3b), 47 (WH3e) per cent; z- 29, 34, 36. Thumb's share: z+ 36.4, 19.2, 16.4; z- 21.8, 9.2, 6.5. First finger's share: z+ 2.1, 11.4, 11.0; z- 1.3, 7.6, 7.4.
- Passing view, frames 00/06/12/17: z+ area 860/876/785/632 (W), 715/708/636/522 (WH3b), 710/692/607/490 (WH3e); z- 1242/1406/1487/1463, 910/1071/1181/1212, 893/1053/1164/1197. Back's share on z+ 21 to 22 (W), 31 to 37 (WH3b), 33 to 43 (WH3e) per cent.
- Gaps: cells inside a fist's outline where something farther shows through are under 0.1 px in every state and view (no hole through a fist before or after).
- Rod at the front still, of the rod's own cells in the fist's window, hidden behind a finger: z+ 25 (W), 33 (WH3b), 31 (WH3e) per cent; z- 53, 62, 66.
- Grooves (`groove30.py`): share of the seen fist under grooves deeper than 3 mm, z+ and z-: W 26.6 and 14.4 per cent; WH3b 29.2 and 19.0; WH3e 25.2 and 17.7. The change is in the arrangement, not in more or deeper grooves.

## 4. Reading of the pictures (STATED; whole unmarked frames first, my own enlargements only to diagnose)

- Walk still at its own size (fists about 25 px): the change is hardly seen. Neither state shows countable fingers there; H's nearer fist is a little smaller and more wedge-shaped, W's a rounder lump.
- Passing view, whole frames at walking height and walk speed (W beside WH3b): the fists are flatter and smaller with a few straight finger shadows; W's are two round lumps with one bright roll. Fingers do not count out in either state at that size. In my enlargements of the same frames WH3b reads as a hand (back, finger row, thumb) and W as coils.
- Front still at its own pixels (the size of T-D, 2720 x 1530, not enlarged; I could look at it only through a window of the frame): W shows loops and an arch; WH3b and WH3e show a flat back toward the viewer, a knuckle edge, a row of short fingers turning away behind the rod and the thumb along the top, which is the arrangement of T-D's fists. WH3e's finger ends are shorter, nearer T-D's proportion.
- Against T-D at the same size: T-D's fists are larger against the forearm, their finger gaps are darker, and its rods run on below the fists. H's fists look somewhat small beside the untouched wrist block and cuff (seen area down 13 to 33 per cent).
- Gold with round 30's M2 maps (hands carried over by `handover31.py`, no bake): the hand arrangement holds, but the maps were made for W's grooves, so the new finger gaps are shown by form alone and stay pale.

## 5. Answer to the brief's test

The change does not read only enlarged: at the front still's own size it reads without enlargement. In the passing view it reads weakly (outline and flatness, not fingers), and at the walk still it reads only enlarged. By the brief's rule the baseline is kept: nothing is installed, W stays the shape to compare against, and no acceptance is asked. WH3e (clay and gold stills) and WH3b (with the passing view) are offered for the lead's eye.

## 6. Disk and budget (MEASURED, `round31-logs/budget_r31.log`, `room.log`)

Every job was counted before it was started against a reserve of 600 MB (the watcher's floor 500). Two passes were refused by the reserve (WH3b once, then drawn after room was made; WH3e not drawn). Room was made only by removing local second copies of comparisons already on a pushed proof ref, each checked against its pushed blob, and my own working enlargements. Free space after the last job: 599 MB, at the reserve, so no further job was started.

## 7. Open and UNKNOWN

- UNKNOWN: live frames a second; whether the lead's eye takes H's fists as hands in the passing view.
- Not drawn: WH3e's passing view (disk reserve); H in gold in the passing view.
- STATED next steps, none taken: an occlusion map made for H's own grooves would darken the finger gaps in gold (a bake, so not run this round); the fist's size against the wrist block could be raised within the same trial; the wrist block and cuff were left as they are.

## Takes of trial H (MEASURED from each glb and its hand log; all kept, none installed)

| take | glb sha256 | bytes | points moved | forearm skin moved | most mm | UVs and triangles equal | fist box change low/high mm (e, n, b), z+ then z- | pairs touching after (z+, z-) | rod points inside finger pieces before -> after (z+, z-) | drawn |
|---|---|---|---|---|---|---|---|---|---|---|
| WH | d03182ac5fb810400379c7787be4b6576a38b04e8885063d126fb7e3a6d8895f | 2808912 | 5336 | 0 | 69.6 | True | [[-9.6, 0.0, 0.0], [-9.2, 0.0, -3.2]]; [[5.0, 0.0, 0.0], [-18.5, 0.0, -0.8]] | 21, 22 | 151 -> 5; 98 -> 11 | clay walk, close, front |
| WH2 | 866055a2a96b3f92d4af8a1b66f6be622763190333a5213f05fcd30a883fac82 | 2808912 | 5336 | 0 | 69.6 | True | [[-21.0, 0.0, 0.0], [-7.4, 0.0, -2.8]]; [[-6.5, 0.0, 0.0], [-16.6, 0.0, -0.4]] | 21, 22 | 151 -> 0; 98 -> 21 | not drawn |
| WH2zm | fc727029722373e9aedcf087f8811452b9e63a89a35774cf49e0dec1850429c5 | 2808912 | 2668 | 0 | 62.4 | True | [[-6.5, 0.0, 0.0], [-16.6, 0.0, -0.4]] | 22 | 98 -> 21 | clay walk, close, front (z- only) |
| WH3 | 3e5ec83f8b8f474b75331626d65e01d9a4fa7b8bf1db5ed3ed4f1718364cc4df | 2808916 | 5856 | 0 | 81.4 | True | [[-34.7, 0.0, 0.0], [-12.4, -11.3, -11.7]]; [[-20.1, 0.0, 0.0], [-21.6, -10.0, -9.4]] | 21, 22 | 151 -> 59; 98 -> 103 | not drawn |
| WH3b | ef2990a2b523ca4b879563054736bf64915fdc61983c4f32376af408daa6c51f | 2808912 | 5856 | 0 | 75.4 | True | [[-34.7, 0.0, 0.0], [-12.4, -11.3, -11.7]]; [[-20.1, 0.0, 0.0], [-21.6, -10.0, -9.4]] | 21, 22 | 151 -> 59; 98 -> 103 | clay walk, close, front, pass; gold walk, front (as WH3bM2) |
| WH3bzm | 6dd25ecc5bd78e318e611b0040bd215095cd5d491a74a2c03c4e7f6e38bb15a9 | 2808912 | 2928 | 0 | 72.8 | True | [[-20.1, 0.0, 0.0], [-21.6, -10.0, -9.4]] | 22 | 98 -> 103 | not drawn |
| WH3c | cabfadc24ed756815a72b4ce16ab956275542b7cfe6bf8c0fe1ea84c14426a00 | 2808912 | 5856 | 0 | 74.4 | True | [[-34.7, 0.0, 0.0], [-12.4, -11.3, -11.7]]; [[-20.1, 0.0, 0.0], [-21.6, -10.0, -9.4]] | 21, 22 | 151 -> 59; 98 -> 103 | not drawn |
| WH3d0 | e11f33200547a3c24b94be7f8d7e80fc386b86c6d3b4b8cbee29b66e3bcef2e1 | 2808916 | 5856 | 0 | 77.9 | True | [[-46.7, 0.0, 0.0], [-0.4, -11.3, -11.7]]; [[-32.1, 0.0, 0.0], [-9.6, -10.0, -9.4]] | 21, 22 | 151 -> 57; 98 -> 91 | not drawn |
| WH3d | cfd44e1d0a20797690478c58e68c6834390ac2b973e4743c0ddbef2eca4cbcc7 | 2808916 | 5856 | 0 | 77.9 | True | [[-34.7, 0.0, 0.0], [-24.5, -11.3, -11.5]]; [[-20.1, 0.0, 0.0], [-33.7, -10.0, -9.2]] | 21, 22 | 151 -> 57; 98 -> 91 | not drawn |
| WH3e | 7d6eef934dd48d3f506b66798e283b41b1fc26e2da9faadc1c1defe1ac1371b1 | 2808916 | 5856 | 0 | 77.9 | True | [[-34.7, 0.0, 0.0], [-24.1, -11.3, -11.5]]; [[-20.1, 0.0, 0.0], [-33.3, -10.0, -9.2]] | 21, 22 | 151 -> 23; 98 -> 0 | clay walk, close, front; gold walk, front (as WH3eM2) |

WH3bM2: shape31/WH3b/king_left1.glb carried onto shape30/WM2/king_left1.glb; sha256 31ed17322417665359bd1b5fd51cbd90941dbfe58ebed214fd08693cb65e60fa, 2982792 bytes; points moved 8644 of 39166; UVs and triangles equal to round 30's state True; unmoved points equal True; other pieces equal True.

WH3eM2: shape31/WH3e/king_left1.glb carried onto shape30/WM2/king_left1.glb; sha256 45168bb8e760689f53d44bf051cd78129bb12aeb6d0692f987c10a0724ff4c6e, 2982796 bytes; points moved 8644 of 39166; UVs and triangles equal to round 30's state True; unmoved points equal True; other pieces equal True.

## Outlines and gaps through each still's camera (MEASURED; `round31-logs/sil31.py`)

```
== shape28/W/king_left1.glb
  walk still    hand z+: px  456.4 (23.4 x 27.8)  solid 0.974  holes  0.00 px  share back 18.0 | fingers  1.9 17.3 19.8 19.0 | thumb 21.2 | palm  2.7 | wrist  0.2  fingers seen 3  rod: seen  29, behind fingers  51, thumb  20, blocks   0, other   0
  walk still    hand z-: px  519.3 (32.6 x 34.0)  solid 0.648  holes  0.00 px  share back 37.7 | fingers  0.9  2.9  3.7 12.1 | thumb 28.8 | palm  5.7 | wrist  8.2  fingers seen 3  rod: seen  19, behind fingers   0, thumb  15, blocks  61, other   5
  pass frame 00 hand z+: px  860.2 (37.2 x 39.0)  solid 0.911  holes  0.00 px  share back 20.8 | fingers  2.0 14.8 16.1 15.3 | thumb 29.1 | palm  1.9 | wrist  0.0  fingers seen 3  rod: seen  28, behind fingers  42, thumb  19, blocks   1, other  11
  pass frame 00 hand z-: px 1242.5 (44.5 x 49.2)  solid 0.756  holes  0.00 px  share back 31.4 | fingers  0.9  4.5  5.7 13.9 | thumb 22.4 | palm  6.3 | wrist 14.9  fingers seen 3  rod: seen  21, behind fingers  17, thumb  17, blocks  45, other   0
  pass frame 06 hand z+: px  876.4 (41.0 x 41.4)  solid 0.846  holes  0.00 px  share back 20.9 | fingers  2.2 13.8 15.0 12.4 | thumb 35.0 | palm  0.7 | wrist  0.0  fingers seen 4  rod: seen  28, behind fingers  32, thumb  19, blocks   2, other  19
  pass frame 06 hand z-: px 1406.0 (46.2 x 52.4)  solid 0.802  holes  0.00 px  share back 29.3 | fingers  0.9  5.2  6.9 14.6 | thumb 20.8 | palm  6.4 | wrist 16.0  fingers seen 3  rod: seen  22, behind fingers  37, thumb  19, blocks  22, other   0
  pass frame 12 hand z+: px  785.2 (43.4 x 42.0)  solid 0.796  holes  0.00 px  share back 22.1 | fingers  2.6 13.5 13.7  8.0 | thumb 40.1 | palm  0.0 | wrist  0.0  fingers seen 4  rod: seen  29, behind fingers  24, thumb  19, blocks   0, other  28
  pass frame 12 hand z-: px 1487.2 (44.9 x 54.2)  solid 0.859  holes  0.00 px  share back 27.0 | fingers  0.8  6.7  8.7 15.3 | thumb 18.5 | palm  6.3 | wrist 16.7  fingers seen 3  rod: seen  23, behind fingers  51, thumb  19, blocks   7, other   0
  pass frame 17 hand z+: px  631.6 (41.5 x 40.5)  solid 0.719  holes  0.00 px  share back 22.4 | fingers  3.1 14.5 10.8  3.0 | thumb 46.1 | palm  0.0 | wrist  0.0  fingers seen 4  rod: seen  30, behind fingers  18, thumb  18, blocks   1, other  33
  pass frame 17 hand z-: px 1463.1 (41.6 x 54.8)  solid 0.912  holes  0.00 px  share back 25.2 | fingers  1.0  8.3 10.3 15.9 | thumb 16.1 | palm  6.1 | wrist 17.1  fingers seen 3  rod: seen  25, behind fingers  52, thumb  19, blocks   4, other  -0
  close still   hand z+: px 2654.5 (68.1 x 62.0)  solid 0.978  holes  0.00 px  share back  6.0 | fingers  1.0 17.5 24.1 25.2 | thumb 23.7 | palm  2.5 | wrist  0.0  fingers seen 3  rod: seen  22, behind fingers  48, thumb  14, blocks   2, other  15
  close still   hand z-: px 3330.4 (93.9 x 89.2)  solid 0.530  holes  0.00 px  share back 35.4 | fingers  0.0  0.1  1.0 21.0 | thumb  6.2 | palm 11.2 | wrist 25.2  fingers seen 1  rod: seen   6, behind fingers   0, thumb   2, blocks  28, other  64
  front still   hand z+: px 1362.0 (49.5 x 50.4)  solid 0.907  holes  0.00 px  share back 28.2 | fingers  2.1 11.9 12.0  9.2 | thumb 36.4 | palm  0.3 | wrist  0.0  fingers seen 4  rod: seen  31, behind fingers  25, thumb  20, blocks  11, other  13
  front still   hand z-: px 1970.9 (50.0 x 60.2)  solid 0.893  holes  0.00 px  share back 28.8 | fingers  1.3  8.7  9.9 13.4 | thumb 21.8 | palm  4.5 | wrist 11.6  fingers seen 3  rod: seen  25, behind fingers  53, thumb  21, blocks   1, other   0
== shape31/WH3b/king_left1.glb
  walk still    hand z+: px  390.2 (21.0 x 28.5)  solid 0.977  holes  0.00 px  share back 20.5 | fingers 14.6 19.2 18.2 12.1 | thumb 10.1 | palm  4.2 | wrist  1.0  fingers seen 4  rod: seen  21, behind fingers  66, thumb  13, blocks   1, other   0
  walk still    hand z-: px  346.1 (24.8 x 32.0)  solid 0.583  holes  0.00 px  share back 49.4 | fingers  2.7  2.2  2.0 12.5 | thumb 16.9 | palm  1.6 | wrist 12.6  fingers seen 4  rod: seen  17, behind fingers   2, thumb   7, blocks  68, other   6
  pass frame 00 hand z+: px  715.4 (34.1 x 35.8)  solid 0.901  holes  0.00 px  share back 31.2 | fingers 13.7 17.4 16.4  6.2 | thumb 13.9 | palm  1.3 | wrist  0.0  fingers seen 4  rod: seen  19, behind fingers  50, thumb  14, blocks   6, other  10
  pass frame 00 hand z-: px  910.5 (37.6 x 47.4)  solid 0.724  holes  0.00 px  share back 36.2 | fingers  3.8  6.0  6.6 13.4 | thumb 10.2 | palm  1.9 | wrist 22.0  fingers seen 4  rod: seen  18, behind fingers  41, thumb   5, blocks  37, other   0
  pass frame 06 hand z+: px  707.7 (36.4 x 35.1)  solid 0.865  holes  0.00 px  share back 33.6 | fingers 13.9 17.2 16.1  2.6 | thumb 16.0 | palm  0.7 | wrist  0.0  fingers seen 4  rod: seen  19, behind fingers  44, thumb  14, blocks   4, other  19
  pass frame 06 hand z-: px 1071.1 (39.5 x 51.1)  solid 0.788  holes  0.00 px  share back 32.4 | fingers  4.8  7.4  8.1 13.8 | thumb  8.2 | palm  2.0 | wrist 23.3  fingers seen 4  rod: seen  20, behind fingers  54, thumb   8, blocks  17, other   0
  pass frame 12 hand z+: px  636.0 (36.8 x 31.5)  solid 0.872  holes  0.00 px  share back 35.6 | fingers 14.2 16.9 14.3  0.0 | thumb 19.0 | palm  0.0 | wrist  0.0  fingers seen 3  rod: seen  19, behind fingers  35, thumb  12, blocks   5, other  28
  pass frame 12 hand z-: px 1180.6 (39.6 x 53.6)  solid 0.854  holes  0.00 px  share back 28.4 | fingers  5.8  8.9  9.4 13.9 | thumb  6.9 | palm  2.5 | wrist 24.2  fingers seen 4  rod: seen  22, behind fingers  57, thumb  12, blocks   9, other   0
  pass frame 17 hand z+: px  522.2 (34.9 x 28.5)  solid 0.886  holes  0.00 px  share back 37.5 | fingers 14.8 17.1  7.4  0.0 | thumb 23.2 | palm  0.0 | wrist  0.0  fingers seen 3  rod: seen  19, behind fingers  27, thumb  10, blocks  10, other  34
  pass frame 17 hand z-: px 1212.4 (40.1 x 54.2)  solid 0.881  holes  0.00 px  share back 24.7 | fingers  6.6 10.0 10.2 13.8 | thumb  6.7 | palm  2.9 | wrist 25.0  fingers seen 4  rod: seen  24, behind fingers  59, thumb  13, blocks   4, other  -0
  close still   hand z+: px 2435.3 (57.6 x 66.2)  solid 0.980  holes  0.00 px  share back 10.3 | fingers 16.2 24.6 25.0  8.5 | thumb 10.6 | palm  4.8 | wrist  0.0  fingers seen 4  rod: seen  18, behind fingers  56, thumb  11, blocks   1, other  14
  close still   hand z-: px 2160.5 (72.2 x 86.6)  solid 0.468  holes  0.00 px  share back 30.8 | fingers  0.3  0.7  0.6 22.6 | thumb  0.5 | palm  4.7 | wrist 39.9  fingers seen 1  rod: seen  10, behind fingers   0, thumb   0, blocks  25, other  64
  front still   hand z+: px 1127.9 (43.4 x 41.9)  solid 0.906  holes  0.00 px  share back 42.8 | fingers 11.4 12.8 11.4  2.1 | thumb 19.2 | palm  0.3 | wrist  0.0  fingers seen 4  rod: seen  18, behind fingers  33, thumb  13, blocks  22, other  14
  front still   hand z-: px 1578.4 (45.0 x 58.4)  solid 0.894  holes  0.02 px  share back 33.5 | fingers  7.6  9.8  9.4 12.0 | thumb  9.2 | palm  1.5 | wrist 17.0  fingers seen 4  rod: seen  20, behind fingers  62, thumb  12, blocks   6, other   0
== shape31/WH3d/king_left1.glb
  walk still    hand z+: px  393.5 (21.2 x 28.2)  solid 0.981  holes  0.00 px  share back 21.1 | fingers 15.2 18.5 16.6 10.7 | thumb  6.8 | palm 10.3 | wrist  0.9  fingers seen 4  rod: seen  26, behind fingers  66, thumb   5, blocks   2, other   0
  walk still    hand z-: px  357.0 (25.6 x 32.1)  solid 0.590  holes  0.00 px  share back 50.2 | fingers  2.8  2.5  2.0 12.2 | thumb 15.3 | palm  2.2 | wrist 12.8  fingers seen 4  rod: seen  17, behind fingers   0, thumb   9, blocks  69, other   6
  pass frame 00 hand z+: px  708.1 (33.8 x 36.1)  solid 0.902  holes  0.00 px  share back 33.5 | fingers 13.8 16.2 14.6  5.9 | thumb  9.9 | palm  6.0 | wrist  0.0  fingers seen 4  rod: seen  22, behind fingers  54, thumb   8, blocks   5, other  10
  pass frame 00 hand z-: px  889.7 (35.8 x 47.5)  solid 0.722  holes  0.00 px  share back 38.9 | fingers  3.0  5.1  5.3 13.5 | thumb  7.1 | palm  4.1 | wrist 23.0  fingers seen 4  rod: seen  20, behind fingers  32, thumb   2, blocks  46, other   0
  pass frame 06 hand z+: px  690.1 (35.2 x 36.2)  solid 0.859  holes  0.00 px  share back 37.3 | fingers 13.8 15.8 14.2  2.2 | thumb 11.9 | palm  4.7 | wrist  0.0  fingers seen 4  rod: seen  22, behind fingers  45, thumb   7, blocks   6, other  19
  pass frame 06 hand z-: px 1050.2 (37.1 x 51.1)  solid 0.788  holes  0.00 px  share back 34.7 | fingers  4.2  6.8  6.5 13.7 | thumb  5.1 | palm  4.8 | wrist 24.1  fingers seen 4  rod: seen  22, behind fingers  57, thumb   2, blocks  18, other   0
  pass frame 12 hand z+: px  605.6 (35.1 x 33.6)  solid 0.855  holes  0.00 px  share back 40.6 | fingers 13.7 15.6 13.4  0.0 | thumb 14.9 | palm  1.8 | wrist  0.0  fingers seen 3  rod: seen  22, behind fingers  34, thumb   6, blocks  10, other  28
  pass frame 12 hand z-: px 1161.2 (37.1 x 53.6)  solid 0.858  holes  0.00 px  share back 30.3 | fingers  5.6  8.3  7.8 13.8 | thumb  3.8 | palm  5.6 | wrist 24.9  fingers seen 4  rod: seen  25, behind fingers  60, thumb   5, blocks  10, other   0
  pass frame 17 hand z+: px  488.9 (32.6 x 28.1)  solid 0.905  holes  0.00 px  share back 43.3 | fingers 13.8 15.6  8.1  0.0 | thumb 19.1 | palm  0.1 | wrist  0.0  fingers seen 3  rod: seen  21, behind fingers  25, thumb   5, blocks  15, other  34
  pass frame 17 hand z-: px 1195.4 (38.1 x 54.1)  solid 0.890  holes  0.00 px  share back 26.3 | fingers  6.7  9.5  8.7 13.5 | thumb  3.6 | palm  6.4 | wrist 25.4  fingers seen 4  rod: seen  27, behind fingers  60, thumb   7, blocks   6, other   0
  close still   hand z+: px 2396.8 (58.4 x 64.1)  solid 0.983  holes  0.00 px  share back 11.0 | fingers 17.1 23.8 22.1  8.0 | thumb  4.5 | palm 13.6 | wrist  0.0  fingers seen 4  rod: seen  24, behind fingers  53, thumb   2, blocks   7, other  14
  close still   hand z-: px 2278.0 (75.4 x 86.4)  solid 0.481  holes  0.00 px  share back 30.8 | fingers  0.3  0.8  0.9 21.8 | thumb  0.4 | palm  6.3 | wrist 38.5  fingers seen 1  rod: seen  10, behind fingers   0, thumb   0, blocks  25, other  64
  front still   hand z+: px 1097.0 (41.2 x 42.4)  solid 0.916  holes  0.00 px  share back 46.9 | fingers 11.0 11.4  9.8  1.9 | thumb 16.5 | palm  2.6 | wrist  0.0  fingers seen 3  rod: seen  20, behind fingers  30, thumb   8, blocks  28, other  14
  front still   hand z-: px 1555.6 (42.4 x 58.5)  solid 0.897  holes  0.00 px  share back 35.7 | fingers  7.4  9.0  8.1 11.4 | thumb  6.5 | palm  4.4 | wrist 17.5  fingers seen 4  rod: seen  22, behind fingers  66, thumb   6, blocks   6, other   0
== shape31/WH3e/king_left1.glb
  walk still    hand z+: px  395.1 (21.2 x 28.2)  solid 0.981  holes  0.00 px  share back 21.1 | fingers 15.2 18.7 16.7 11.7 | thumb  6.7 | palm  9.0 | wrist  0.9  fingers seen 4  rod: seen  26, behind fingers  67, thumb   5, blocks   2, other   0
  walk still    hand z-: px  360.4 (25.6 x 32.1)  solid 0.592  holes  0.00 px  share back 49.7 | fingers  2.8  2.4  2.0 12.9 | thumb 15.1 | palm  2.4 | wrist 12.7  fingers seen 4  rod: seen  17, behind fingers   0, thumb   9, blocks  69, other   6
  pass frame 00 hand z+: px  709.8 (33.9 x 36.2)  solid 0.900  holes  0.00 px  share back 33.4 | fingers 13.9 16.3 14.8  6.4 | thumb  9.9 | palm  5.2 | wrist  0.0  fingers seen 4  rod: seen  22, behind fingers  54, thumb   8, blocks   5, other  10
  pass frame 00 hand z-: px  893.4 (35.8 x 47.5)  solid 0.725  holes  0.00 px  share back 38.8 | fingers  3.0  5.2  5.3 14.4 | thumb  7.1 | palm  3.6 | wrist 22.8  fingers seen 4  rod: seen  20, behind fingers  32, thumb   2, blocks  46, other   0
  pass frame 06 hand z+: px  692.0 (35.2 x 36.2)  solid 0.860  holes  0.00 px  share back 37.2 | fingers 13.8 15.9 14.3  2.5 | thumb 11.8 | palm  4.4 | wrist  0.0  fingers seen 4  rod: seen  22, behind fingers  45, thumb   7, blocks   6, other  19
  pass frame 06 hand z-: px 1053.2 (37.2 x 51.1)  solid 0.790  holes  0.00 px  share back 34.6 | fingers  4.2  6.8  6.5 14.6 | thumb  5.1 | palm  4.2 | wrist 23.9  fingers seen 4  rod: seen  22, behind fingers  57, thumb   2, blocks  18, other   0
  pass frame 12 hand z+: px  606.9 (35.1 x 33.8)  solid 0.853  holes  0.00 px  share back 40.5 | fingers 13.7 15.7 13.5  0.0 | thumb 14.9 | palm  1.8 | wrist  0.0  fingers seen 3  rod: seen  22, behind fingers  34, thumb   6, blocks  10, other  28
  pass frame 12 hand z-: px 1163.6 (37.1 x 53.6)  solid 0.858  holes  0.00 px  share back 30.2 | fingers  5.6  8.4  7.9 14.7 | thumb  3.8 | palm  4.8 | wrist 24.6  fingers seen 4  rod: seen  25, behind fingers  60, thumb   5, blocks  10, other   0
  pass frame 17 hand z+: px  489.6 (32.6 x 28.0)  solid 0.907  holes  0.00 px  share back 43.3 | fingers 13.8 15.7  8.1  0.0 | thumb 19.1 | palm  0.1 | wrist  0.0  fingers seen 3  rod: seen  21, behind fingers  25, thumb   5, blocks  15, other  34
  pass frame 17 hand z-: px 1196.9 (38.4 x 54.1)  solid 0.889  holes  0.00 px  share back 26.2 | fingers  6.7  9.6  8.8 14.4 | thumb  3.6 | palm  5.5 | wrist 25.2  fingers seen 4  rod: seen  27, behind fingers  60, thumb   7, blocks   6, other   0
  close still   hand z+: px 2404.5 (58.8 x 64.1)  solid 0.982  holes  0.00 px  share back 10.9 | fingers 17.2 24.1 22.3  8.8 | thumb  4.4 | palm 12.4 | wrist  0.0  fingers seen 4  rod: seen  24, behind fingers  53, thumb   2, blocks   7, other  14
  close still   hand z-: px 2287.3 (75.4 x 86.4)  solid 0.482  holes  0.00 px  share back 30.7 | fingers  0.3  0.8  1.0 23.4 | thumb  0.4 | palm  5.0 | wrist 38.3  fingers seen 1  rod: seen  10, behind fingers   0, thumb   0, blocks  25, other  64
  front still   hand z+: px 1098.2 (41.2 x 42.6)  solid 0.915  holes  0.00 px  share back 46.8 | fingers 11.0 11.4  9.9  2.0 | thumb 16.4 | palm  2.5 | wrist  0.0  fingers seen 4  rod: seen  20, behind fingers  31, thumb   8, blocks  28, other  14
  front still   hand z-: px 1560.3 (42.4 x 58.5)  solid 0.898  holes  0.00 px  share back 35.6 | fingers  7.4  9.1  8.1 12.0 | thumb  6.5 | palm  4.1 | wrist 17.1  fingers seen 4  rod: seen  22, behind fingers  66, thumb   6, blocks   6, other   0
```

## Grooves (MEASURED; `groove30.py`)

```
shape28/W/king_left1.glb
   z+ {"seen_cells": 41743, "disc_mm": 60.0, "share_over_1mm": 0.364, "share_over_3mm": 0.266, "depth_mm_median_of_grooved": 5.68, "q90": 10.05, "deepest": 148.9, "eye_distance_m": 5.44}
   z- {"seen_cells": 57268, "disc_mm": 60.0, "share_over_1mm": 0.236, "share_over_3mm": 0.144, "depth_mm_median_of_grooved": 3.92, "q90": 4.69, "deepest": 86.69, "eye_distance_m": 5.7}
shape31/WH/king_left1.glb
   z+ {"seen_cells": 41303, "disc_mm": 60.0, "share_over_1mm": 0.415, "share_over_3mm": 0.287, "depth_mm_median_of_grooved": 5.1, "q90": 10.98, "deepest": 110.04, "eye_distance_m": 5.44}
   z- {"seen_cells": 47879, "disc_mm": 60.0, "share_over_1mm": 0.285, "share_over_3mm": 0.195, "depth_mm_median_of_grooved": 5.33, "q90": 9.98, "deepest": 115.17, "eye_distance_m": 5.7}
shape31/WH3b/king_left1.glb
   z+ {"seen_cells": 39140, "disc_mm": 60.0, "share_over_1mm": 0.406, "share_over_3mm": 0.292, "depth_mm_median_of_grooved": 5.83, "q90": 11.79, "deepest": 138.33, "eye_distance_m": 5.44}
   z- {"seen_cells": 43719, "disc_mm": 60.0, "share_over_1mm": 0.277, "share_over_3mm": 0.19, "depth_mm_median_of_grooved": 5.18, "q90": 7.9, "deepest": 89.47, "eye_distance_m": 5.7}
shape31/WH3d/king_left1.glb
   z+ {"seen_cells": 38892, "disc_mm": 60.0, "share_over_1mm": 0.369, "share_over_3mm": 0.252, "depth_mm_median_of_grooved": 5.28, "q90": 11.32, "deepest": 138.11, "eye_distance_m": 5.44}
   z- {"seen_cells": 44467, "disc_mm": 60.0, "share_over_1mm": 0.267, "share_over_3mm": 0.179, "depth_mm_median_of_grooved": 4.87, "q90": 7.13, "deepest": 157.75, "eye_distance_m": 5.7}
shape31/WH3e/king_left1.glb
   z+ {"seen_cells": 38946, "disc_mm": 60.0, "share_over_1mm": 0.368, "share_over_3mm": 0.252, "depth_mm_median_of_grooved": 5.32, "q90": 11.28, "deepest": 138.53, "eye_distance_m": 5.44}
   z- {"seen_cells": 44701, "disc_mm": 60.0, "share_over_1mm": 0.266, "share_over_3mm": 0.177, "depth_mm_median_of_grooved": 4.82, "q90": 7.08, "deepest": 152.94, "eye_distance_m": 5.7}
```

## Render budget (each job counted before it was started)

```
06:55:26 views WHclay (walk,close,front) started: free 743 MB, peak allowed 19 MB, left at the worst 724 MB (reserve 600 MB)
06:59:47 views WHclay (walk,close,front) ended: free 720 MB
07:00:10 views WH2zmclay (walk,close,front) started: free 720 MB, peak allowed 19 MB, left at the worst 701 MB (reserve 600 MB)
07:04:29 views WH2zmclay (walk,close,front) ended: free 693 MB
07:04:50 pass WclayP started: free 693 MB, peak allowed 42 MB, left at the worst 651 MB (reserve 600 MB)
07:11:58 pass WclayP ended: free 657 MB
07:12:19 views WH3bclay (walk,close,front) started: free 657 MB, peak allowed 19 MB, left at the worst 638 MB (reserve 600 MB)
07:16:30 views WH3bclay (walk,close,front) ended: free 646 MB
07:16:52 pass WH3bclayP NOT STARTED: free 641 MB, peak 42 MB, reserve 600 MB
07:17:12 views WH3bM2 (walk,front) started: free 617 MB, peak allowed 11 MB, left at the worst 606 MB (reserve 600 MB)
07:19:50 views WH3bM2 (walk,front) ended: free 653 MB
07:20:11 pass WH3bclayP started: free 671 MB, peak allowed 42 MB, left at the worst 629 MB (reserve 600 MB)
07:27:28 pass WH3bclayP ended: free 651 MB
07:27:48 views WH3eclay (walk,close,front) started: free 647 MB, peak allowed 19 MB, left at the worst 628 MB (reserve 600 MB)
07:32:00 views WH3eclay (walk,close,front) ended: free 620 MB
07:32:20 pass WH3eclayP NOT STARTED: free 616 MB, peak 42 MB, reserve 600 MB
07:37:18 views WH3eM2 (walk,front) started: free 615 MB, peak allowed 11 MB, left at the worst 604 MB (reserve 600 MB)
07:39:55 views WH3eM2 (walk,front) ended: free 604 MB
```

## Room made on the disk (what was removed, each checked against its pushed blob first)

```
== 07:17:47 local second copies of round 30's pushed comparisons removed to make room for the passing view (each one's bytes checked against the blob on agent/king1-proofs-round30 first; stills, shapes, maps and takes untouched)
remote ref d3d5a2a6ec0f2ce10801b449d1249142259ef7d0
removed r30_close_clay_C_W_E4.png 1418921 bytes blob 9ed03443f3b88e3aeb4658a476d1b65da5c58688
removed r30_close_clay_C_W_E4_E5.png 2733054 bytes blob 6770ec620f5cd6532f08bd3b19e7cfac1249eae7
removed r30_close_gold_C_W_M205.png 1595187 bytes blob 50474a33810bc47e0622c673e077cf1e5c35d580
removed r30_close_gold_C_W_M_M2_E4_E4M2.png 3187268 bytes blob 29cdbdf985d9b7a2d3bee73df92fe0de75c1a6a9
removed r30_close_gold_W_M2_M2o240_E4_E4M2_E5M2.png 3181832 bytes blob 59726eb95c9802d72138c3aec169e350ce9995de
removed r30_close_gold_W_Msquare_Mspace.png 1588590 bytes blob 55251a64992a6bd5e45394e5fb56b9c8a243bc19
removed r30_front_clay_C_W_E4.png 1628615 bytes blob 21d5e6fd19ad6d41ec47b30fd14cbe4ec0d9b4da
removed r30_front_fist_cuts_TD_C_W_M2_E4_E4M2.png 422639 bytes blob 2b68fa27bdb2cae789619f110aa9a4690ab83f04
removed r30_front_fist_cuts_clay_TD_C_W_E4.png 272293 bytes blob 16f5368e07d4bc312f326fb4539ea5814ccb903b
removed r30_front_gold_TD_C_W_M2_E4_E4M2.png 4956003 bytes blob 59f17a9e38b9eb8b48fffa24a430472256a10a4b
removed r30_front_gold_W_Mfirst_M2.png 1710740 bytes blob 06807a1a2c87a072edef6c88803f3d7172c0ffed
removed r30_walk_clay_C_W_E4.png 1456363 bytes blob 834b9fc51d7f1674f9858daef923d25354bea4a8
removed r30_walk_clay_C_W_E4_E5.png 2833315 bytes blob 3b24760b86023f078b5b7b619c9c096252a3a2b4
removed r30_walk_cut_C_W_E4M2.mp4 4917250 bytes blob 1b86aff0fb4146148f91976a8a953ee201b59a13
removed r30_walk_gold_C_W_M205.png 1478262 bytes blob f5759eee3b3e1a56ea33f7646f126edc6e668016
removed r30_walk_gold_C_W_M_M2_E4_E4M2.png 2958056 bytes blob 6205b9481c235ca9effbc6d9a9fbb569c3e0bd38
removed r30_walk_gold_W_M2_M2o240_E4_E4M2_E5M2.png 2956948 bytes blob 4deb47e02da7ef03e065e9e29a16ec01d36c629b
removed r30_walk_gold_W_Msquare_Mspace.png 1476874 bytes blob 15b188eaf24beebb5f021ceef08feffc4828dd5a
removed r30_walk_gold_W_over_E4M2_frames_0_19.png 5599052 bytes blob 26c5acbb631a1f31e0f184210eff78f26304f382
== 07:20:48 local second copies of round 29's pushed comparisons removed (same check, against agent/king1-proofs-round29)
remote ref 9f27bce71efeaeaf43f3d7ba92713d4bb52fe246
KEPT r29_front_TD_W_WA.png (local 5ee42f593cade110bdb42154cc22c3a8dae3c7a6 remote )
removed r29_front_fists_W_B145_B175_B192.png 263809 bytes blob f0b5a8e0d51a1e98dc83833bd1e450a8501efaeb
removed r29_front_fists_W_WA_Bfirst.png 576796 bytes blob 907d5bc0399ecc3c2e52ad87f437084becfc83ef
removed r29_front_fists_W_WA_WB_AB.png 253157 bytes blob db9b07a6f9211b5d63d9618ffc6e26b4fbbc6ced
removed r29_gallery_eye_C_W_WA_Bfirst.png 520311 bytes blob 9d285ae1547a3a6906c17fed1c84e6482e6ef093
removed r29_gallery_eye_C_W_WA_WB.png 527362 bytes blob da11fe5f8f020845a93b4b3a292f4133f87f3bc2
removed r29_gallery_eye_C_W_WA_WB_AB.png 462364 bytes blob 6ac6dfcd9c6389f4b6ef938e3e3a41c8b4974761
removed r29_gallery_eye_W_B145_B175.png 500484 bytes blob 3f730256ad087e8f51eb79b2afb1c72cd715d284
removed r29_ref_fists_TD_W_WA_WB.png 351115 bytes blob 4765c9022efab793ccbce0624cca96ba3002cded
removed r29_ref_fists_TD_W_WA_WB_AB.png 375238 bytes blob 7efe068617729a9909c475f58e0df4a6870c5b4f
removed r29_walk_C_W_WA_WB.mp4 1918923 bytes blob 72296551836e16eb570be3909c08b09368da1e0d
removed r29_walk_frames_C_W_WA.png 1089933 bytes blob 02774abce9a2b11e2f792be287da6be13e6fd7da
removed r29_walk_frames_C_W_WA_WB.png 1454265 bytes blob bedf46cbfc8206c0cd27825e03bf1a19f7d3d598
removed r29_walker_eye_C_W_WA_WB_AB.png 161232 bytes blob 07dfadea2340afcbf14b09b50b33d5acf3c5ba0d
== my own working enlargements (_peek_*, never pushed, made again by prev31.py / cut31.py at will) removed: 61 files
== 07:33 round 31's own pushed comparisons: local second copies removed after each was checked against its pushed blob on agent/king1-proofs-round31 = 6e6aa0e0641fe29a087e5385a2da63fa07565732 (sha256 kept here for the details file)
removed r31_close_Wclay_WH3bclay.png 1363215 bytes blob 8c7d09cbe78fe09b5c088a553da4f36327aebddf sha256 ced470579952c6ab983d49f487db2f9584b431951283ad92606b2e778c77c13e
removed r31_close_Wclay_WHclay.png 1361198 bytes blob 145fb21ca1213a625130d01acf0235e5c4416368 sha256 32daa7b6a444c8c1d1b0405f42a2626a502b52cda8111fc1ac3f3acae4273830
removed r31_close_clay_W_WH3e.png 1364159 bytes blob 60c0091e7b3fd94aaad451be9ed9daa483a09e0b sha256 187671d0c86129aecb5706ce37cd2e5c9ef269641b688aba85d97a610cd6add5
removed r31_front_Wclay_WH3bclay.png 1584984 bytes blob 9686bce341beee20b9de3e491d42740031b26d99 sha256 e44c9fd304a4da71b672b3c4c1fa784059c544a857fd3ec162a11caa0ab71367
removed r31_front_Wclay_WHclay.png 1582930 bytes blob a886aa340c861a172851af0391ef57b76bd38c15 sha256 41e8d5e9518871af8d7e4278e9b4b207c342fae0b4328f5c7a7949dc0c1fc251
removed r31_front_clay_W_WH3e.png 1585459 bytes blob 7fb50e91ad24b2a7c5a6ba94ebffb16e0cbb4c4c sha256 4eb85ec0e77d3fa6f6e67c152c39fd9f0b4e460d5b9558247a9acb118bbc4491
removed r31_front_gold_WM2_WH3bM2.png 1671320 bytes blob c33af406c064743f7d2e656d71a4ef442a4c87bd sha256 98d6f7c9436bdce32f010fc00ffbdf463c861a58b84d6cd5405e95411362a85d
removed r31_pass06_clay_W_WH3b.png 1504148 bytes blob df2672669ded82240ba6e4a6b3c8bf949ecbe0ed sha256 c0673f2f481565093902b4b4fcd0cc8b0e7317c8ca8cf76f6649f89e6b36d4a6
removed r31_pass12_clay_W_WH3b.png 1469444 bytes blob 0d613e3e2cbe6617562caa16b123124bf306c7f5 sha256 75833e7ebbe2b51ef463013ba45c324509966dd4e68957c01bb6fe5b63516961
removed r31_pass17_clay_W_WH3b.png 1395242 bytes blob 51e3badeb3e89830397c28fa2787ada10775e6b6 sha256 2ee70ff5ee06b02411c6dc4406862271f787b15e1b8a4777592ead9897f6b706
removed r31_pass_clay_W_WH3b.mp4 5705161 bytes blob 11328ac707656728c53538ab13df9d6d54ad14db sha256 a4693dcea1bd8a4d3769e767a5942368687a2a051605e72c1f5a2d95437b7fa3
removed r31_walk_Wclay_WH3bclay.png 1416029 bytes blob 7976d91669d935093d255f5309ed0f687e68be33 sha256 c2f8c42bb47df859a9a069206a55ac23466927a78491d31c5643d3eb76a9d5bf
removed r31_walk_Wclay_WHclay.png 1415116 bytes blob 2316486c3145c8b0c5b79da7cb5ea8f248f9d8b3 sha256 b2538517b30b37574341a492ffef4d4fd1260cf06536d4f3fca2f7a3e609eaaf
removed r31_walk_clay_W_WH3e.png 1416761 bytes blob 49cd59a3de3a9980b4fa6906be5b2bd2ac71030e sha256 283908b8e5d0ded981c0406cab4fb2b847973d5dc8ef8c209fe007186d69475b
removed r31_walk_gold_WM2_WH3bM2.png 1440193 bytes blob dfdeec261ed2c6ef7a26521f0893a7c6c07b5c83 sha256 dd5b0e8db59f4ffe4866e39af60d4012364464e1dafaeb7b0a2d3a70e3c29486
== 3 working enlargements (_peek_*) removed
== 07:41 round 31's later pushed comparisons: local second copies removed after each was checked against its pushed blob on agent/king1-proofs-round31 = 9b4fbbab2542f07c2f233a0df5b867fa19b9a521
removed r31_front_TD_WM2_WH3eM2_gold.png 3244288 bytes blob 3bc8a84b86f3a87fdc9441e021c6ab7820c3e96a sha256 081942ecb11f9c2357e9a049ad304daec0239cc380c378ea1a8f141f0ee73618
removed r31_front_TD_W_WH3e_clay.png 3161285 bytes blob 686ebb167cd93890e7adf26f526b42fbb205bfb7 sha256 16939a8088d9a0f6a9652e148cb48d239c568a1c67ca46d3141662ea83f9e1e0
removed r31_front_gold_WM2_WH3eM2.png 1671820 bytes blob f55eff02ce1885ced802a0f5df3bcf6836aff541 sha256 c49e909993e501fd522c1661c8ee8ce3ba608327baaeeb95e781649268a2658a
removed r31_walk_gold_WM2_WH3eM2.png 1440930 bytes blob 186052106d6de366d8def5b94b36675fdfe6228b sha256 0ccce5638a274f6ac66d9d1e50a7999b6bd45e7c762f669d1f23153f6a0defdb
```

## Proof pictures and motion (branch `agent/king1-proofs-round31`, never merged; each line: path, sha256 as pushed, sha256 read back, bytes)

```
commit f08af492f704b39277901312d629e946a54df4e9 (remote f08af492f704b39277901312d629e946a54df4e9)
proofs/king1/round31/r31_walk_Wclay_WHclay.png b2538517b30b37574341a492ffef4d4fd1260cf06536d4f3fca2f7a3e609eaaf in place b2538517b30b37574341a492ffef4d4fd1260cf06536d4f3fca2f7a3e609eaaf 1415116 bytes
proofs/king1/round31/r31_close_Wclay_WHclay.png 32daa7b6a444c8c1d1b0405f42a2626a502b52cda8111fc1ac3f3acae4273830 in place 32daa7b6a444c8c1d1b0405f42a2626a502b52cda8111fc1ac3f3acae4273830 1361198 bytes
proofs/king1/round31/r31_front_Wclay_WHclay.png 41e8d5e9518871af8d7e4278e9b4b207c342fae0b4328f5c7a7949dc0c1fc251 in place 41e8d5e9518871af8d7e4278e9b4b207c342fae0b4328f5c7a7949dc0c1fc251 1582930 bytes
round ref agent/king1-proofs-round31 = f08af492f704b39277901312d629e946a54df4e9 at 07:03:35
commit 40ae2b94f11083ade5380da628715933804687f4 (remote 40ae2b94f11083ade5380da628715933804687f4)
proofs/king1/round31/r31_walk_Wclay_WH3bclay.png c2f8c42bb47df859a9a069206a55ac23466927a78491d31c5643d3eb76a9d5bf in place c2f8c42bb47df859a9a069206a55ac23466927a78491d31c5643d3eb76a9d5bf 1416029 bytes
proofs/king1/round31/r31_close_Wclay_WH3bclay.png ced470579952c6ab983d49f487db2f9584b431951283ad92606b2e778c77c13e in place ced470579952c6ab983d49f487db2f9584b431951283ad92606b2e778c77c13e 1363215 bytes
proofs/king1/round31/r31_front_Wclay_WH3bclay.png e44c9fd304a4da71b672b3c4c1fa784059c544a857fd3ec162a11caa0ab71367 in place e44c9fd304a4da71b672b3c4c1fa784059c544a857fd3ec162a11caa0ab71367 1584984 bytes
round ref agent/king1-proofs-round31 = 40ae2b94f11083ade5380da628715933804687f4 at 07:17:16
commit 9aa22948e5d418a76c70b4d9e0cb25dcc90a3bea (remote 9aa22948e5d418a76c70b4d9e0cb25dcc90a3bea)
proofs/king1/round31/r31_walk_gold_WM2_WH3bM2.png dd5b0e8db59f4ffe4866e39af60d4012364464e1dafaeb7b0a2d3a70e3c29486 in place dd5b0e8db59f4ffe4866e39af60d4012364464e1dafaeb7b0a2d3a70e3c29486 1440193 bytes
proofs/king1/round31/r31_front_gold_WM2_WH3bM2.png 98d6f7c9436bdce32f010fc00ffbdf463c861a58b84d6cd5405e95411362a85d in place 98d6f7c9436bdce32f010fc00ffbdf463c861a58b84d6cd5405e95411362a85d 1671320 bytes
round ref agent/king1-proofs-round31 = 9aa22948e5d418a76c70b4d9e0cb25dcc90a3bea at 07:21:59
commit afb23d586627746505c4df2c39b611b460cf9cee (remote afb23d586627746505c4df2c39b611b460cf9cee)
proofs/king1/round31/r31_pass_clay_W_WH3b.mp4 a4693dcea1bd8a4d3769e767a5942368687a2a051605e72c1f5a2d95437b7fa3 in place a4693dcea1bd8a4d3769e767a5942368687a2a051605e72c1f5a2d95437b7fa3 5705161 bytes
proofs/king1/round31/r31_pass06_clay_W_WH3b.png c0673f2f481565093902b4b4fcd0cc8b0e7317c8ca8cf76f6649f89e6b36d4a6 in place c0673f2f481565093902b4b4fcd0cc8b0e7317c8ca8cf76f6649f89e6b36d4a6 1504148 bytes
proofs/king1/round31/r31_pass12_clay_W_WH3b.png 75833e7ebbe2b51ef463013ba45c324509966dd4e68957c01bb6fe5b63516961 in place 75833e7ebbe2b51ef463013ba45c324509966dd4e68957c01bb6fe5b63516961 1469444 bytes
proofs/king1/round31/r31_pass17_clay_W_WH3b.png 2ee70ff5ee06b02411c6dc4406862271f787b15e1b8a4777592ead9897f6b706 in place 2ee70ff5ee06b02411c6dc4406862271f787b15e1b8a4777592ead9897f6b706 1395242 bytes
round ref agent/king1-proofs-round31 = afb23d586627746505c4df2c39b611b460cf9cee at 07:28:46
commit 6e6aa0e0641fe29a087e5385a2da63fa07565732 (remote 6e6aa0e0641fe29a087e5385a2da63fa07565732)
proofs/king1/round31/r31_walk_clay_W_WH3e.png 283908b8e5d0ded981c0406cab4fb2b847973d5dc8ef8c209fe007186d69475b in place 283908b8e5d0ded981c0406cab4fb2b847973d5dc8ef8c209fe007186d69475b 1416761 bytes
proofs/king1/round31/r31_close_clay_W_WH3e.png 187671d0c86129aecb5706ce37cd2e5c9ef269641b688aba85d97a610cd6add5 in place 187671d0c86129aecb5706ce37cd2e5c9ef269641b688aba85d97a610cd6add5 1364159 bytes
proofs/king1/round31/r31_front_clay_W_WH3e.png 4eb85ec0e77d3fa6f6e67c152c39fd9f0b4e460d5b9558247a9acb118bbc4491 in place 4eb85ec0e77d3fa6f6e67c152c39fd9f0b4e460d5b9558247a9acb118bbc4491 1585459 bytes
round ref agent/king1-proofs-round31 = 6e6aa0e0641fe29a087e5385a2da63fa07565732 at 07:33:02
commit 9b4fbbab2542f07c2f233a0df5b867fa19b9a521 (remote 9b4fbbab2542f07c2f233a0df5b867fa19b9a521)
proofs/king1/round31/r31_front_TD_W_WH3e_clay.png 16939a8088d9a0f6a9652e148cb48d239c568a1c67ca46d3141662ea83f9e1e0 in place 16939a8088d9a0f6a9652e148cb48d239c568a1c67ca46d3141662ea83f9e1e0 3161285 bytes
proofs/king1/round31/r31_front_TD_WM2_WH3eM2_gold.png 081942ecb11f9c2357e9a049ad304daec0239cc380c378ea1a8f141f0ee73618 in place 081942ecb11f9c2357e9a049ad304daec0239cc380c378ea1a8f141f0ee73618 3244288 bytes
proofs/king1/round31/r31_walk_gold_WM2_WH3eM2.png 0ccce5638a274f6ac66d9d1e50a7999b6bd45e7c762f669d1f23153f6a0defdb in place 0ccce5638a274f6ac66d9d1e50a7999b6bd45e7c762f669d1f23153f6a0defdb 1440930 bytes
proofs/king1/round31/r31_front_gold_WM2_WH3eM2.png c49e909993e501fd522c1661c8ee8ce3ba608327baaeeb95e781649268a2658a in place c49e909993e501fd522c1661c8ee8ce3ba608327baaeeb95e781649268a2658a 1671820 bytes
round ref agent/king1-proofs-round31 = 9b4fbbab2542f07c2f233a0df5b867fa19b9a521 at 07:40:17
```

## Stills drawn this round and the baselines they stand beside (local, `out/work/stills/`, not committed): sha256, bytes

```
ef37fc299ea9e495c94ffb3f60b1045e4ecf0864aafbd558ef679ec81733e552  4492569  k1_r31_WH2zmclay_close.png
9d2349cef0847f1c883543117eaa1f719db641205b2788e6a60839b25d187d17  5715512  k1_r31_WH2zmclay_front.png
31c27982bf3d911dcabfdbe6d4bfb8e6be1864260d021999cb3dad733c663a7e  1603743  k1_r31_WH2zmclay_walk.png
a8f4e41461bb7a045279c4010672c74cff271efa521547b1100aadc0c8026d01  6117413  k1_r31_WH3bM2_front.png
c28582746d8d3ccd0a3a75986cff439738bae04af12e48aeba797638f8f8f7fd  1629944  k1_r31_WH3bM2_walk.png
97625e857b631084716a2d8521b5255cd60ad4de51ae615de9f6431a1d2d56b7  4490440  k1_r31_WH3bclay_close.png
fb1938e8712a934affbddb8d5095616217966493017f4721b33e861631ed240a  5714589  k1_r31_WH3bclay_front.png
5d7dca08449ccd53dc610c4655511ac9c1c89b3a5a79a153e9005f9794192a2e  1603636  k1_r31_WH3bclay_walk.png
6a34618c72adfad0b11f3ab31c40072f173a22d4d930b779da55c8a21bf1b18c  6117015  k1_r31_WH3eM2_front.png
bcf7d846b7280038fada8e3411d9640891e61d607fa86752122ea2764fb5a773  1630075  k1_r31_WH3eM2_walk.png
8b63cac40cc595f18ae63f4a4722e7ce692423eb6ed489726d009f12e5d2c421  4491166  k1_r31_WH3eclay_close.png
5722e588aa3fbe6f3813e80c36feb2d8326826879fd3244773f6fc57d49132aa  5714184  k1_r31_WH3eclay_front.png
18ccc227df92b1572367232eda85a1cc5fed093b08eead440e656bf80816b507  1603689  k1_r31_WH3eclay_walk.png
6b1f49fbd3b152208061a4b34982f308b6d2a1e10d76e2a07c42c496a1406a79  4490744  k1_r31_WHclay_close.png
47d477719e1e12c1c33bbe62017c61a4fdedbaa16023fd77d33b4e58827abd9c  5715002  k1_r31_WHclay_front.png
b1f4357f53a34e8fd85f4915bd73d1ec55f1d9888d77da70a5bcdacc56205ef3  1603715  k1_r31_WHclay_walk.png
a4df7c624d605d64c84a1c57ad3d0fdc2fb607e0a9d0823d15c66f32660d7b45  1672701  k1_r31p_WH3bclayP_00.png
6b8ea3fa99442cdd737ca9cb357e1913f7f04e6e615c800eb145b6cd1b581c92  1669833  k1_r31p_WH3bclayP_01.png
f6d45a502153e49dd83a40c0d50cc48b0b6965ee068f8673e53ebb06cfef40ef  1677875  k1_r31p_WH3bclayP_02.png
814ff0b0bb42379f158104e52d4967d3713266fafbcbacf514ea97fb21713173  1680581  k1_r31p_WH3bclayP_03.png
925f120dc6e231b3dd3e9bdb4b511e28cad9b7b11da6b91fb70be871efa58055  1681364  k1_r31p_WH3bclayP_04.png
4231a9f269d63d7421f54b435667e8b959a139223d6962a0d8d2cf3b477e6231  1686214  k1_r31p_WH3bclayP_05.png
aa504b6ede0031caed5f96e2bb5cd419debd9aa6544d161f51a61353e44ca0d2  1682532  k1_r31p_WH3bclayP_06.png
39ae365e029f1d6c306167e9a7e09063fe38e0ea185bda6550709c8423ab30aa  1680101  k1_r31p_WH3bclayP_07.png
783d5be40a9404a8117109d2fc654306689cb6515c4a1b67350810159660ac45  1674382  k1_r31p_WH3bclayP_08.png
9d01f6c5706d7c66187734f2837c1ff214807b30703ab29d8e4ec8e73f9a09ad  1665293  k1_r31p_WH3bclayP_09.png
699c268ef28dc5d442698236304b98ffa13a7bf0914e4e525387091fe99245f6  1660340  k1_r31p_WH3bclayP_10.png
041009f148892a9fdc1b0319272f4747f2f7938f0df8f8860be89657aeea3a2e  1649956  k1_r31p_WH3bclayP_11.png
09f74ea4f6a511c8f19d4dcb103148fafc7071fed6f120ae01712039874f7f19  1642357  k1_r31p_WH3bclayP_12.png
c46be39aef8063512ba399a311f50283af91dce7d3384aaef81669ad44494439  1637297  k1_r31p_WH3bclayP_13.png
3fbaa2935cdcaedd0cd5ece7d719d1cc775e782e65ea9880f24312fe59801688  1620846  k1_r31p_WH3bclayP_14.png
b3303762c6ab5dd5d931487ea3ea2cc375fed2344ddf7986912af339cdb83ba2  1604627  k1_r31p_WH3bclayP_15.png
5c87f5cd813859d8e4faaf52bb53063473c8485be33ef3239d146c56a5bdb09c  1582770  k1_r31p_WH3bclayP_16.png
86bfc2cd46bec050916270e13933d4b1afdf5520eb447b43c17d456a38f14e44  1552456  k1_r31p_WH3bclayP_17.png
28df26d03bdf441ad4c8c7ed889eab8bfd2a1a0f19d03e158bcd948bb685cf2e  1672790  k1_r31p_WclayP_00.png
e5cd95e099f0ba72eda53a6e7c8d103625dce4c36ff96b26800e3242b8c3e80b  1669987  k1_r31p_WclayP_01.png
bc52dc07a7e8e6f79a5740889e415031cc994486061d5575289034f27ee97d7e  1677988  k1_r31p_WclayP_02.png
485194bb665c02d68e9ee7fcf07805007b801abb9ca24d254077f47fe0276502  1680741  k1_r31p_WclayP_03.png
6264dbf32a7f8068b0ab4190f814e53e61cef4bde78d1335fc7bfb2808d3cf5a  1681456  k1_r31p_WclayP_04.png
b5e64a58218719545fe6ba080f59a642098c8a7ad15a3390d7a0fc96c5649a8c  1686201  k1_r31p_WclayP_05.png
11425236ed2a417edbbc0b0372d74ed614a3acb97a2123d55d60b55e00b108f9  1682556  k1_r31p_WclayP_06.png
467cbbbbe0235027e79c947d56ae27c334d6f6a944eda8658de675941db4167e  1680176  k1_r31p_WclayP_07.png
32824dd7542c71ecebad8d7411accaa6029d8cd685fac688bd7a13dd52b8eee3  1674432  k1_r31p_WclayP_08.png
8e8943b25298b92a8da0b130a0ac492da2699db5dee2208597608089dbc1d6a6  1665241  k1_r31p_WclayP_09.png
b4389c5c037bea24f982f0981d3633db0c003cf67e430cede045685bf3340b9e  1660487  k1_r31p_WclayP_10.png
9d4022e8ce5791c8bf426e9fa3fedd5332d4fe7fdb75c2e5dcc94a8d3d1b042a  1650004  k1_r31p_WclayP_11.png
7df567571c22cf65e23fc751adb6b35cb3a429674df79f2f2cc1cafbb62c4cba  1642407  k1_r31p_WclayP_12.png
783ff196f24e894e43a015138ce4da642f0fa7ed1a9378ee4e59ce50b1a0566e  1637306  k1_r31p_WclayP_13.png
59f14e9a69e04bc8019230de6d51b4d5fe09606f993575f5711316f38df5d17b  1620855  k1_r31p_WclayP_14.png
92c0ce5d76bdb65cd313a8b35a0ff29fae380d258443fa8bf15fd8489eb884cb  1604675  k1_r31p_WclayP_15.png
3541dbaab7cd91418c1a7b7570962b3bbd7ed6df924abbf9f2c1adc0b3072c5b  1582735  k1_r31p_WclayP_16.png
322ed60def8de21ed17ffbe8b2ad7120e2cb3e607a6287c8393a2df3e138605d  1552476  k1_r31p_WclayP_17.png
6345547698712ed93e80567a90038aee11b6dff87d926b484856bba6e523bd84  1603842  k1_r30_Wclay_walk.png
6471d57bb8fc0dba3256201691bf2adac82ddf7d4e971c3e59131f06f8fd8c66  4489645  k1_r30_Wclay_close.png
874e0d555d5d182a6f3fed1c1a3394eed59df7b2a2fc6fd4198b49923df8ea14  5715842  k1_r30_Wclay_front.png
106f3140b79b6f987675a53501cb6c155a50aebbb128ce9ed3632945746973ff  1630266  k1_r30_WM2_walk.png
b1836e3a9ab342bffef362fa5904a7c1584dc89b5f59d4ca9cb5475398472b61  6118084  k1_r30_WM2_front.png
```

## References read, not touched: sha256

```
53c19947bab9c748e7256b33df21e7fcac06e8d8d3ed1342b4972a647ec24ca2  T-D.png
5c907eba7d0c23d9d2979b288846eebf551dc34a8332a8c7661dd5395cc8c96d  04-LOOK.md
```

## Committed logs (`reports/king1/round31-logs/`): sha256

```
28e42ec10821736587705f3a70d672f305f97dbef22ecfaf5ccfd625a2f2a71c  budget_r31.log
6afca15920e1243a4ecca69bb5e52c2fb987f00e3fcc89c302b4986e0ec13d00  details31.py
be4a0543ead42dc80d439e7263ac9ea3288dd498f7295aa44f067af92916e64d  gates_summary.log
1db4ad91f50916b64b17c6978b18c041157b0702000685b2c3e777f544a6edf2  groove31_WH3d.log
601241532f8a4b099ebdede292491fce5deed79d4fc3683984ea9373fd9a8781  groove31_WH3e.log
00fb37f88faef0a9bd3bb0bf96e707bfe4f47c6e77c986cf9cf6800795151a4c  groove31_W_WH_WH3b.log
5fc395e6527c47505adbe68353e8394160068ec36585bcd67df1f3715c117d9b  h3b.args
5b276948256f5455e56dd57bb4616d7dd16620ec7bd2dbac4225992459856d6e  h3d.args
94abe5ce23507c41d4d9820d3b0dca53b7bd762f170cd3f94052b0986621eb90  h3e.args
043368718055025191b8df3a3b010c4f538b7da40da3270f0475dd1b55c85435  hand_WH.json
bdbaf48db85cdaa78da73fcb32270f27fc9f365b305e0ba38fda2fc252e55824  hand_WH2.json
663661babe1394c86500ddbb054f588d6d20f32f75e3811a97725177dc0ac7db  hand_WH3.json
535af529690589f6753a22e26f9f00035683cc7f4805c3a402f2e7b915779786  hand_WH3b.json
d78d6c0f4bb47308ee790697f0c68d834c483a275f892e4a9584c0a38a29ba49  hand_WH3d.json
0708a07bce820dabc8707a8157a3582f069b1b3998fc3f02dab8fb2aaf1988ee  hand_WH3e.json
38fc350f329cc59642464ca58fccb95cd8234cd1e60d0bfc97a04d28c3cbccfd  handover31.py
c574b7c9bc5a7e3ac37378c6128739510e051e9b5087fd42dcf994a7a373475f  handover_WH3bM2.json
81369e96124fb0dbc154482d793d39f1c1a19aedffb33d51cb0896d07496b7ea  handover_WH3eM2.json
72f8e6dd46e3132d269991d602eb3a38513722daed4182693ed470f974a3ef4a  queue.txt
84789f980bbbe2b4934b8117c050580c059424e83ee40fabc2dc116e4e8ddc0a  room.log
48fb659fe1bb849dd273acb0a34e04e47e6e54c78f198308fd5b34b6cb98f585  sil31.py
df62abfb4cc16f79561d5cdff45b80b16e1c0b14dc5b27de4163db1c64ea9fe2  sil31_WH3d.log
5dfdb4b79ff984ee46c6125526ffad8cdd6d8b33e2f0a6c5cc759913c2869e89  sil31_WH3e.log
276c23d9aefaf3277a54222dba3e5632b343072f86124e14be75e9afcc44c8e8  sil31_W_WH3b.log
83cd604ef75bc4875cd495c72cf3def548b552093f8635fcef6c921bf7f4cc0e  takes31.md
```

## Gates

Run on the committed tree with the installed (untouched) king, after every render job had ended; `dist` re-built from that tree first.

```
tree b88b36ebda6c5c5f5ef4631d53b29ffda6f1c095 start 07:41:05
typecheck exit 0
dist-check exit 0
still-fresh exit 0
end 07:45:04
--- typecheck (tail)
> desert-tomb-expedition@0.0.0 typecheck
> tsc --noEmit

--- dist-check (tail)
  www.w3.org (1601; name; three and the headset SDK): the names of the XHTML, SVG and XLink namespaces given to createElementNS; a name, not a file
the build record that ships (build-record.json) names the machine that built it: no
shipped third-party notices (THIRD-PARTY-NOTICES.txt): present and valid (82039 bytes)
dist-check: PASS
--- still-fresh (tail)

stdout | tools/still-fresh.test.mjs > Engine.still() freshness across views (Task 80) > gallery.look after gallery.look.clay (and after other views) in one Engine matches a fresh Engine pixel for pixel
free disk: 0.6 GB; work.freeDiskGb asks 10 GB -- SHORT

 ✓ tools/still-fresh.test.mjs (1 test) 227440ms
   ✓ Engine.still() freshness across views (Task 80) > gallery.look after gallery.look.clay (and after other views) in one Engine matches a fresh Engine pixel for pixel  227438ms

 Test Files  1 passed (1)
      Tests  1 passed (1)
   Start at  14:41:15
   Duration  228.22s (transform 61ms, setup 0ms, collect 497ms, tests 227.44s, environment 0ms, prepare 81ms)

```

- `git status` after the last job: 0 changed files under `public`, `src`, `pipeline`.
- `__pycache__` under `pipeline`: 0.
- No file imports `bpy`: 0 under `pipeline/kings/king1`.

## `left_1` (unchanged this round)

exposure 0.94, contrast 1.75, roughnessFloor 0.32, mirrorFill 0.68, kneeStart 0.33, kneeCeiling 2.6, cavityFloor 0.6, grainRoughness 0.02, grainColour 0.02, paintContrast 0.
