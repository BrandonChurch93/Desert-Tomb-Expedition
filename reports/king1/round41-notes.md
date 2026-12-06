# King 1, round 41: notes

Mountain Time, Sunday 6 December 2026. Brief 13:32; checkpoint 1 mailed 13:46 (commit 46b5fbfd). Nothing drawn, captured, baked, installed or changed: reading and arithmetic only. Rows stay `stand-in`.

`left_1` unchanged: exposure 0.94, contrast 1.75, roughnessFloor 0.32, mirrorFill 0.68, kneeStart 0.33, kneeCeiling 2.6, cavityFloor 0.6, grainRoughness 0.02, grainColour 0.02, paintContrast 0.

## The question

When King 1's matching baked sheets are not there (the loader's one-sheet path), can the live light each wall sconce already throws light his two fists, fire by fire?

## What was read (all MEASURED by code)

- The fists: the two hand lists of round 37 (`reports/king1/round37-hands/hands_king_left1.json`), 2,906 points (far hand, 0.1686 m2, centre -3.456, -0.742, -75.471) and 2,921 points (near hand, 0.1771 m2, centre -3.508, -0.747, -75.308), on main's installed model (sha256 cf3fb0c0…effd, 2,264,724 bytes). Positions, normals and both UV sets from the model; albedo and ORM maps sampled at each point's own UV. Fist skin: metalness map mean 0.84 and 0.82, roughness after the king's floor 0.42 and 0.44.
- The lamps: `world/layout.json`, gallery fires left 2, left 3, left 4, right 2, right 3 (x -3.4 or 3.4, y -1.0, z -77.35, -80.85, -84.35). The live light of left 2 stands 0.5 m toward the aisle and 0.35 m nearer the entrance, decay 2.1 (`torches.ts`, `polish.ts`); the others at the lamp, decay 1.65; all reach 14.5 m, strength 3.2, colour 0xff8c34 (`config/look.json`).
- Occluders for the rays: all 45,608 triangles of the king himself (six primitives), the layout's pillars (cylinders) and the other kings' layout boxes. The pillars and boxes are coarse stand-ins for the built meshes.
- The cameras held in code: `gallery.look`, `gallery.test`, `gallery.king1.close` (`src/core/engine.ts`). Each sees 23 to 26% of each fist's skin.
- The king's light law (`lighting.ts`, `kings/surface.ts`): a fixed sconce's live light keeps its specular only, times 0.14 under the room capture, or times a mix of 1.2 and 0.14 by metalness under the king's own capture (0.39 to 0.42 on the fists); its diffuse is removed; no sconce light casts a shadow (no `castShadow` on them). Baked firelight feeds the diffuse, 68% of the mirror term (`mirrorFill`), and under the room capture also the weight of the room mirror (light over light plus 0.1).
- The fallback (`bay1/loader.ts`, `setLitTorches`): with one sheet, the baked light answers torch 0 (left 2) only. That one sheet is the same file as the set's left 2 sheet (`fires_left2_king1.png`, range 8.6818).

## Each fire lit alone (table: `round41-fists/table41.txt`, full: `round41-fists/fists41_main.json`)

Linear light before the king's own curve, mean over the fist skin a camera sees, range over the three cameras.

| fire | hand | faces lamp | clear line | live glint, room capture | live glint, own capture | matching sheet: fill + diffuse | fallback baked |
|---|---|---|---|---|---|---|---|
| left 2 | far | 48% | 23.5% | 0.0011 to 0.0023 | 0.0029 to 0.0062 | 0.019 to 0.029 | same sheet |
| left 2 | near | 51% | 2.8% | 0.0085 to 0.022 | 0.023 to 0.062 | 0.0045 to 0.0060 | same sheet |
| left 3 | far | 47% | 21% | 0.0005 to 0.0009 | 0.0014 to 0.0025 | 0.0025 to 0.0035 | 0 |
| left 3 | near | 52% | 1.6% | 0.0024 to 0.0055 | 0.0073 to 0.015 | 0.0007 | 0 |
| left 4 | far | 47% | 16.5% | 0.0002 to 0.0004 | 0.0006 to 0.0010 | 0.00016 to 0.00022 | 0 |
| left 4 | near | 52% | 0.9% | 0.0008 to 0.0020 | 0.0025 to 0.0055 | 0.00004 | 0 |
| right 2 | far | 49% | 24% | 0.0005 to 0.0019 | 0.0014 to 0.0053 | 0.011 | 0 |
| right 2 | near | 50% | 21% | 0.00014 to 0.00025 | 0.0004 to 0.0007 | 0.010 to 0.011 | 0 |
| right 3 | far | 53% | 26% | 0.0001 to 0.0004 | 0.0003 to 0.0011 | 0.0018 | 0 |
| right 3 | near | 47% | 16% | 0.0001 to 0.0006 | 0.0003 to 0.0017 | 0.0016 to 0.0017 | 0 |

Read fire by fire, on the fallback:

- Left 2 alone: the fallback's sheet is the set's own, so nothing is lost. The far hand takes most from the bake (single points to 0.86); the near hand, 94.5% of whose facing skin is cut off from the lamp by his own body, takes more from the live glint than from the bake on 32 to 40% of its seen skin.
- Left 3 alone: no baked light. Far hand: glints at 0.2 to 0.4 of what the matching sheet gives. Near hand: glints 3.5 to 8 times the matching sheet, but on skin whose line to the lamp is cut (96% by his own body; with a true shadow the mean would be 0.00002 or less).
- Left 4 alone: no baked light; the matching sheet itself gives next to nothing (0.0002 and less). Near hand glints again fall where the line is cut.
- Right 2 alone: the largest loss. The matching sheet gives 0.011 on both fists and a room-mirror weight of 0.20 to 0.26; the fallback gives zero of both; the glints are 6 to 21 times under the sheet on the far hand and 43 to 76 times under on the near.
- Right 3 alone: no baked light; glints 4 to 18 times under the sheet on the far hand, 3 to 14 on the near.

How wide the glints are: for the four fires the fallback does not answer, 0 to 9% of the seen fist skin stands above 0.01 under the room capture, 0.2 to 17% under the king's own capture. The largest single points: 0.005 to 0.23 (room), 0.013 to 0.62 (own).

Light through the body: 23 to 31% of the far hand's skin and 29 to 51% of the near hand's is lit by a live light whose line is cut (the lights cast no shadow).

The diffuse the shader removes, if it were let through (not tried, and it would be an added fill): unshadowed live irradiance on the near hand would be roughly 7 times the baked from left 2, 13 times from left 3 and more than 70 times from left 4 (red channel against the baked light's luma times the gain). It would light the hand his own body hides.

After the king's own curve, each term alone (the curve acts on the sum, so these are floors): every live term of the four unanswered fires is 0.0019 or less (room) and 0.011 or less (own capture) in the mean.

## What the evidence establishes

1. MEASURED: on the fallback, four of the five fires give King 1's fists no baked light at all, and under the room capture no room mirror either (its weight is the baked light's).
2. MEASURED: what is left from those fires is the live specular glint: narrow (under a tenth of the seen skin above 0.01 under the room capture), small in the mean (0.0055 or less), and unshadowed.
3. MEASURED: where the matching sheets would light the fists (right 2 above all, then left 3 on the far hand, right 3), the live glint is several times to tens of times under them. Where the live glint is larger than the sheets (near hand from left 3 and left 4), it falls on skin the lamp cannot see. (Left 4 on the far hand is also larger than its sheet; both are next to nothing.)
4. So, by geometry and the code's own law, the existing live per-sconce light does not stand in for the missing sheets: wrong in amount on the right-hand fires and wrong in place on the near hand.

## What it cannot establish (a later camera check must decide)

- Under the king's own capture (film tier, within 14 m) the mirror's weight is 1 whatever the sheets, and the capture holds each lit fire as a bright point. That is 32% of the mirror term on the fists, and the one way a lit fire could still show on them on the fallback. Its brightness needs a capture; no arithmetic here gives it.
- Whether the glints read as gold catching the torch (`kit/04-LOOK.md`) or as stray sparks on unlit fists, and whether the near hand's glints from left 3 and left 4 read as false.
- The brightness in the picture after scene exposure, tone mapping and grade, with flicker.
- Not modelled: the normal map's tilt (vertex normals used), three's multi-scatter term and its table (an analytic fit), the walker's carried torch (it lights in full and is not a sconce), the built architecture's real meshes.

## Trial

None made. STATED reasons: any trial would raise or reshape a live term (a setting change or an added fill, both ruled out); the live lights carry no shadow, so more of them puts more light through his body; and the one open quantity (the mirror) can only be judged by a capture, which this round rules out.

## The branch's own tree

The fists sampled are those of main's installed model. My branch's tree holds an older model (sha256 314eb5e4…); it was not sampled: the round 37 lists do not fit it (162 and 196 of their points carry over by exact UV). UNKNOWN for that model.

## Failures and slips, kept

- First run stopped at once: the layout's area ids are strings (`'7'`), the script asked for a number. Fixed.
- The single-process ray pass was too slow and was stopped after about three minutes; rewritten to run four at a time (about two and a half minutes). The second full run reproduces every figure of the first.
- Checkpoint 1 said "left 4 under 0.0002"; the largest mean is 0.00022. It said "times 0.14" only; under the king's own capture the scale is 0.39 to 0.42 on the fists. It listed "the branch candidate's fists" as next; that model is the older one named above and stays unsampled.
- Main moved to fd68798f during the round (`kit/CLOCK.json`, `kit/PROGRESS.md`, `out/status/status.txt` only); merged, nothing of this work touched.
