# King 1, round 36: the two original hands and their light in the installed source model (notes, clock read 12:55 MT)

Read-only and by code. Nothing rendered, baked, installed, drawn on or changed; no production asset, sheet, row or source file touched. Marks: MEASURED (read by my code this round), STATED (read from a file I did not run), UNKNOWN.

## What was read

- The model: Git blob 9acc3a6a23abad469be03cc9f9b29e53fd22a702, which is `public/assets/gallery/bay1/king_left1.glb` on `origin/main` (0830d194), 2,264,724 bytes, read out of git into memory-backed scratch. Not the 2,808,912-byte model of my work branch.
- The sheets: the five `fires_*_king1.png` and `sheets.json` of `origin/main`, one sheet per torch of bay 1 within 10 m: left_2, left_3, left_4, right_2, right_3. Decoded texel by texel (rgb x alpha^4 x range), linear luminance, no filter.
- Correction to round 35, for the record: what round 35 called "installed" was my work branch's model (2,808,912 bytes), not main's. This blob is the file round 35 called "the base". Round 35's source figures were read at vertices with my pipeline's stored normals; the figures below are read at texel centres with the model's own normals and replace them.

## 1. Can the hands be identified in the model? (`fist36a.py`, `fist36c.py`)

- MEASURED: the file has one node and one mesh, both named `king_left1`, six primitives with no names, no materials, no extras. Nothing in it names a hand or a fist.
- MEASURED: both hands lie in primitive 0 (28,577 vertices, 37,248 triangles), inside its largest connected piece (20,813 vertices: the body's skin). They are not pieces of their own. Both UVs split primitive 0 into the same 1,326 small islands; none is "a hand".
- So the hands are identified by a rule of mine, not by the model: the skin within 0.255 m of each grip, measured along the skin (`shape_king1.py`, `HAND_CUT` + 0.03), kept in `geom.npz` as second-UV coordinates. MEASURED: every one of those coordinates equals a vertex of primitive 0 exactly (distance 0.0): 2,906 vertices (far hand, toward torch left_2) and 2,921 (near hand); 3,069 and 3,064 triangles wholly inside; no vertex claimed by both; the two sets come within 4 mm of each other (the hands touch).
- MEASURED support from the model itself: each set is a ball of skin (vertices 7.5 cm, median, and at most 14 cm from its middle), and a vertex of one of primitive 0's two thin 56-vertex pieces (the handles, whose other ends reach the two 288-vertex disc pieces) lies 8 to 9 cm from each set's middle.
- Where it is not reliable: the wrist edge. No primitive, piece, or island boundary marks it; the edge cuts through 8 (far) and 9 (near) islands and leaves 66 and 67 rim triangles out. Where the hand ends is my convention.

## 2. Do the sheets lie on this model's second UV? (`fist36b.py`)

- STATED: `sheets.json` names this model; the bake script (028cdc88) bakes the DIFFUSE pass, direct and indirect, 64 samples, denoised, with a 12-texel margin.
- MEASURED, no bake needed: 379,827 texels hold light in some sheet; every one lies within 13 texels of a texel covered by a triangle of this model's second UV. 62,976 texels have their centre in a triangle; only 297 in more than one. 20,290 of the model's 45,608 triangles hold no texel centre.
- MEASURED: on the far hand each sheet's light follows the side of its torch. Rank correlation of light with the plain facing term: left sheets against left torches 0.29 to 0.31, against right torches -0.09 to 0.07; right sheets against right torches 0.32 to 0.39, against left torches -0.06 to 0.12. Which of the three left torches a left sheet belongs to cannot be told this way (they lie the same way from the hand); the amounts fall with distance as they should (0.337, 0.038, 0.0025 at 1.98, 5.46, 8.96 m).
- On the near hand the left sheets follow no left torch (0.06 to 0.13): it holds almost no left light to follow.

## 3. The hands' texels and the light they hold (`fist36b.py`, `r36_fist.json`)

- MEASURED: 770 texels have their centre in the far hand, 775 in the near hand. No texel of either is shared with another surface; one near texel lies in two of its own triangles. So 770 and 774 texels correspond one to one with a point of the hand.
- MEASURED limit: only 705 of the far hand's 3,069 triangles (near 690 of 3,064) hold a texel centre; they are 42% (43%) of the hand's surface. The other triangles are smaller than a texel. Their middles fall on a texel of the same hand (1,394 far, 1,346 near), on the margin (966, 1,022) or on another surface (4, 6).
- Light held by the one-to-one texels, mean per sheet (share of texels holding none):

| sheet | far hand | near hand |
|---|---|---|
| left_2 | 0.3372 (29%) | 0.0212 (61%) |
| left_3 | 0.0378 (28%) | 0.0023 (65%) |
| left_4 | 0.0025 (31%) | 0.0001 (72%) |
| right_2 | 0.0187 (28%) | 0.0143 (52%) |
| right_3 | 0.0039 (26%) | 0.0021 (56%) |
| five summed | 0.4001 (24%) | 0.0401 (52%) |

- Far hand, left_2, by the model's own normals: facing up (253 texels) 0.166; facing the torch (244) 0.793; facing away (164) 0.031. Five summed: 0.206, 0.908, 0.043.
- Near hand, five summed: up 0.049, toward left_2 0.063, away 0.010.
- Texels holding none in any sheet: 93% (far) and 92% (near) are shut in by the model's own surface within 10 cm along the normal; of the texels holding light, 46% and 41%. Texels open to 10 cm: 0.633 (far, 3.6% holding none) and 0.081 (near, 12%).
- How much the choice of sample moves it: read at the vertices instead (as round 35 did), the far hand gives 0.334 with 44% holding none; the near 0.030 with 68%.

## 4. Where the correspondence is reliable, and where UNKNOWN

Reliable (MEASURED):
- which vertices and triangles of the installed model are my two hand sets;
- that the installed sheets lie on this model's second UV, and that left and right sheets follow their sides on the far hand;
- for 770 and 774 texels, which point of which hand each belongs to, and the value each of the five sheets holds there.

A convention, not in the model: that these sets are "the fists" (the wrist edge).

UNKNOWN without a bake, so I stopped:
- the light of the 57% of each hand's surface whose triangles hold no texel centre (the sheet has no sample of their own);
- whether a texel holding none is true shadow (most are shut in) or was never written;
- how far the bake's denoiser and margin mixed neighbouring islands at this size (the hands' islands are a few texels wide);
- which left torch a left sheet belongs to, beyond its file name and its amount;
- direct light apart from bounce.

## Not done

No render, bake, sheet, install, clone, cleanup or score; gates not run (only `reports/king1/` changed). `left_1` unchanged: exposure 0.94, contrast 1.75, roughnessFloor 0.32, mirrorFill 0.68, kneeStart 0.33, kneeCeiling 2.6, cavityFloor 0.6, grainRoughness 0.02, grainColour 0.02, paintContrast 0.
