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
