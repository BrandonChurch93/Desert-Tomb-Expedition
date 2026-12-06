# King 1, round 25: notes (each heartbeat as mailed)

## Heartbeat 1

King 1, round 25, heartbeat 1 (10:55 PM Mountain Time). Rows stay stand-in. Merged main first (616e16ea).

MEASURED, by code on the shipped mesh (33c32fe9), no picture read:
- Upper lip, 350 triangles: 0 face backward, 0 wound against their shading normals. The split is not flipped triangles.
- Its shading normals stand up to 83 degrees off their own triangles (a tenth over 59). Cause: normals were summed over the triangle list from before the face was shaped (30,652 triangles; 23,240 ship), and the parting's points carried one fixed normal.
- Shape too: each lip fell to nothing at the parting, a slot 10 to 12 mm deep within 4 mm of the line.

Two steps, kept apart (shape_king1.py, pushed, not yet installed):
- B, the one controlled face-normal trial: head normals from the triangles that ship; no point moves. Upper lip, shading against own: 83 to 65 at most, a tenth over 27. In smooth grey the parting draws as one even line. STATED.
- C, planes: lips full to the parting, one crease 2.2 mm deep; cheek swell and jaw fall spread. Upper lip edges over 30 degrees: 52 to 13; over 60: 6 to 0.

Proof (before, after the merge, clay and left_1 gold, same camera and light): agent/king1-proofs-round25 = c3e500e1, proofs/king1/round25/k1_r25_before_clay_head.png (sha256 c2cb1338…5688) and k1_r25_before_gold_head.png (31a0b8ad…2ebd).

Next: B stills, then C, each budgeted.

Untouched: neck, costume, nose profile, hands, left_1 (exposure 0.94, contrast 1.75, rest as before).

## Heartbeat 2

King 1, round 25, heartbeat 2 (11:12 PM Mountain Time). Rows stay stand-in.

Two causes, same camera and gallery light, before (33c32fe9). MEASURED, regions set by code:
- Share of pixels with a hard edge (over 6 L* per pixel), clay against left_1 gold: forehead 0.00 against 5.3 percent; nose 0.00 against 13.6; mouth 0.00 against 18.8. Edge strength in gold: 6.6, 4.7 and 5.6 times clay's.
- So forehead and nose are soft in clay and stamped only in gold: the finish, not the sculpt. The mouth is both.

Trial B, the one controlled face-normal trial (9e33d26c): MEASURED 0 points moved, all six parts. STATED from the strips: in clay the row of teeth under the parting is gone; in gold finer teeth remain, cause: the recess darkening is painted per point on 6 to 9 mm lip triangles. Forehead and nose numbers unchanged to the digit.

Step C, facial planes, installed (482707b3), rendering now. MEASURED: upper lip edges over 30 degrees 52 to 9, over 60 degrees 6 to 0; slivers 6 to 0. Cheek's turn 60 to 70 mm off the middle line: 9 to 23 degrees. Nose's middle line moved 0.00 mm, neck 0.04, below it 0.01. A higher jaw fall was dropped: it moved neck and shoulders.

Proof: agent/king1-proofs-round25 = 009c14a0, proofs/king1/round25/k1_r25_AB_head_clay_gold.png (four native strips, unmarked; sha256 680b6a47…60ad).

left_1 unchanged: exposure 0.94, contrast 1.75, roughnessFloor 0.32, mirrorFill 0.68, kneeStart 0.33, kneeCeiling 2.6, cavityFloor 0.6, grains 0.02, paintContrast 0.

## Heartbeat 3, 11:25 PM Mountain Time, round 25 (your 11:21 PM note saved, read)

Rows stay `stand-in`.

Step C (482707b3) in the same cameras and light, MEASURED on the head view, before against C:
- Forehead and nose: clay and gold numbers the same as before (gold hard edges 5.3 and 13.6 percent, clay 0.00).
- Mouth: clay hard edges 0.00 to 0.09 percent; gold 18.8 to 13.2 percent, edge strength 3.50 to 2.88. Still 5.1 times clay's.
- STATED from my own crops: clay's parting is now one soft closed crease; gold keeps marks under the mouth.

Your note is the running step now. Mesh frozen at 482707b3, same camera, lights and `left_1`; on the face only, one part of the finish held off per still: normal relief, roughness variation, cavity and recess-brown, then all three. Rendering now (head view, four stills). MEASURED on the maps already: the face's normal relief tilts 1.6 degrees at the median, its occlusion barely enters the shader's cavity range (0.004 at the 5th percentile), the recess-brown spans luma 124 to 179 of 255.

Budget: my guard refused four gold stills at once (18 MB under the 1,500 MB reserve); three ran, profile gold not yet.

Proof: agent/king1-proofs-round25 = d9e1ac92, proofs/king1/round25/k1_r25_AC_{head,head34,front}_clay_gold.png (native, unmarked: clay before, clay C, gold before, gold C).

`left_1` unchanged: exposure 0.94, contrast 1.75, roughnessFloor 0.32, mirrorFill 0.68, kneeStart 0.33, kneeCeiling 2.6, cavityFloor 0.6, grains 0.02, paintContrast 0.

## Heartbeat 4, 11:35 PM Mountain Time, round 25: the finish-only local trial

Rows stay `stand-in`. Mesh frozen at 482707b3, head camera, same lights; only the face's maps changed per still, nothing installed.

MEASURED, share of the gold's edge excess over clay that each trial takes away (between the brows / along the nose / under the mouth):
- A, normal relief, roughness variation, cavity and recess-brown all off: -0.08 / 0.00 / 0.05. The marks stay in place (r 0.94, 0.95, 0.89 with unchanged gold).
- H, the face's roughness level held at 0.60 (its own median is 0.31): 0.81 / 0.74 / 0.84. Hard edges 7.8, 14.3, 2.6 percent fall to 0.0, 0.2, 0.0.
- T, diagnostic only, whole statue under the shared default finish in place of `left_1`: 0.52 / 0.42 / 0.66.

Reading: the three marks are not painted and not in the normal map. They are smooth gold's mirror answer to gentle turns that clay shows faintly (clay hard edges 0.00); they move with roughness level and with `left_1`'s own values (contrast, mirror fill, knee; not separated). STATED from my own crops: at 0.60 the face reads soft but duller than the body.

Running next: normal relief alone, roughness variation alone, then 0.45.

Proof: agent/king1-proofs-round25 = 5bea0521, proofs/king1/round25/k1_r25_finish_head_clay_gold_A_H.png (native, unmarked: clay, gold unchanged, A, H).

`left_1` unchanged: exposure 0.94, contrast 1.75, roughnessFloor 0.32, mirrorFill 0.68, kneeStart 0.33, kneeCeiling 2.6, cavityFloor 0.6, grains 0.02, paintContrast 0.

## Heartbeat 5, 11:44 PM Mountain Time, round 25: finish-only local trial, the parts told apart

Rows stay `stand-in`. Mesh 482707b3, same camera and lights, nothing installed. MEASURED: share of the gold's edge excess over clay taken away (between the brows / along the nose / under the mouth):
- Normal relief off: 0.00 / 0.01 / 0.06.
- Roughness variation off: -0.07 / -0.05 / 0.00.
- Cavity and recess-brown off: -0.01 / 0.03 / -0.01.
- Roughness level held at 0.45: 0.48 / 0.39 / 0.57. At 0.60: 0.81 / 0.74 / 0.84.

Which remain in clay: faint ones in the same places, clay edge 0.55 / 0.66 / 0.27, no hard pixel; unchanged gold 2.73 / 3.04 / 1.88.

Reading: these three marks do not call for moved points. They move with roughness level only (and about half with `left_1`'s contrast, mirror fill and knee together). STATED from my own crops: 0.45 reads satin and still of the body; 0.60 reads like brass; the trial's border shows under the chin and at the temples. Left at 0.60: dark ticks at the mouth's corners and one eye corner, which are shape or shading.

Proof: agent/king1-proofs-round25 = 21ceb010, proofs/king1/round25/k1_r25_finish_head_gold_H45_H_T.png and k1_r25_finish_head34_clay_before_gold_H45.png (native, unmarked).

Running: full bay at 0.45, the profile in unchanged gold, then details.

`left_1` unchanged: exposure 0.94, contrast 1.75, roughnessFloor 0.32, mirrorFill 0.68, kneeStart 0.33, kneeCeiling 2.6, cavityFloor 0.6, grains 0.02, paintContrast 0.
