# King 1, round 31: notes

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
