# King 1, round 27 — notes (trial only; nothing installed, no acceptance asked)

All times Mountain Time, Sunday December 6. Brief received 12:54 AM, limit 2:54 AM.

## What is being tried
A separate shape trial of the lower lip's roll and the lip-to-chin groove on the built MPFB-based glb (`pipeline/kings/king1/lipchin_king1.py <glb in> <glb out>`), written under `out/work/king1/shape27/` (ignored by git). The installed glb, the gold, the lights and `left_1` stay as round 26 left them.

States compared: **C** untouched (installed), **S** shape alone, **SS** shape + the local satin 0.45 sheet (made by `satin_king1.py` on the trial glb).

## Where the stripe comes from (MEASURED on the installed mesh, middle line)
Rows of the mesh under the parting (height y, front x, shading normal's pitch): -0.1150 parting; -0.1155 +55.1 deg; -0.1191 +33.9; -0.1238 -17.6; -0.1327 -29.2; -0.1442 -14.4 (groove); -0.1552 +5.5 (chin).
Between the rows at -0.1191 and -0.1238 the normal turns 51.5 deg in 4.7 mm (11.0 deg per mm); the next steps turn 1 to 4 deg per mm. The two folds there are 45 and 39 deg (largest edge 47.3 deg). The light rim measured in round 26 (height -0.1188 clay, -0.1206 gold) lies on this turn: the lower lip's top rim, not the groove above the chin.

## The trial (MEASURED by the script; logs `round27-logs/shape_S.json`, earlier fields `shape_S0_first_field.json`, `shape_S1_second_field.json`)
Three fields were built; only the third (S) is compared. All are kept (`out/work/king1/shape27/S0`, `S1`, `S`; stills `k1_r27_S0_*`, `k1_r27_S1_*`).
- **S0** (full strength within 14 mm of the middle line, none beyond 36 mm): stopped after two stills. MEASURED on round 26's gallery still: the gallery camera's brightest stripe under the mouth lies 30 mm off the middle line on the near side (height -0.124 to -0.139), where S0 had 0.18 of its strength.
- **S1** (full within 30 mm, none beyond 41 mm): stopped after two stills. MEASURED at the head camera: a thin black line along the parting (lowest L* 10.7 where the untouched has 33.5). Cause MEASURED: the two lips' edges lie on one line but share no points; the script had found the line from 3 points only and moved the lower lip's contact row 0.7 mm down, so the closed parting opened. S0 had the same fault, weaker.
- **S** (as S1 in width; the parting line read from the upper lip's lower edge, 19 points; the lower lip's contact row within 0.9 mm under it held; the field designed anew with that row fixed): the nearest moved point lies 1.35 mm under the parting.

S, against the installed mesh:
- 66 places (141 points of 14,279 in the skin) moved; largest move 1.85 mm, mean 0.83 mm.
- Largest fold under the parting 47.3 -> 29.8 deg; edges over 40 deg 4 -> 0, over 30 deg 6 -> 0, over 20 deg 23 -> 13.
- By distance off the middle line (largest fold; steepest turn of the shading normal along an edge, deg per mm): 0-8 mm 46.3 -> 29.8, 10.8 -> 6.1; 8-16 mm 47.3 -> 27.4, 5.1 -> 3.7; 16-24 mm 34.5 -> 19.7, 5.8 -> 2.8; 24-32 mm 23.3 -> 14.2, 6.0 -> 3.2; 32-40 mm 26.1 -> 18.3, 7.1 -> 6.5; 40-48 mm 17.5 -> 16.3, 4.1 -> 3.8.
- Middle line (height, shading normal's pitch) after: -0.1155 +46.5 (held); -0.1193 +27.6; -0.1245 -4.8; -0.1330 -25.1; -0.1445 -19.9; -0.1551 +3.7. Steepest turn 6.1 deg per mm (was 11.0). The lip's front stands 0.9 mm further back (x -3.5452, was -3.5443) and 0.7 mm lower; below its crest the lip is up to 1.8 mm fuller.
- The parting line, the upper lip, the lower lip's contact row, the chin's point and the mouth's inner pocket did not move.
- Other five pieces (eyes, crown and the rest) equal array for array; triangles 58,096 and both UV sets equal; the file's JSON equal but for bounds. 191 shading normals re-made (the method reproduces the stored ones to 0.05 deg before the move); tangents squared to them.
- Outline by code (`sil27.py`, every triangle of both files laid through each camera at twice the still's size): gallery camera 0 pixels differ of 1,078,995; head 0; three-quarter 0; profile 145 (the lip's own profile, columns 1507-1518, rows 1049-1096 of the still).
- Trial glb S sha256 `46469161a4cee7c5fb5ea3e9104f171910cdb082eb943eca30a371675b2f60a3`. Satin 0.45 sheet made on S: orm sha256 `d023f24f7ec72a74cfd14ac4b06af9cc21d989ddf57f867a27b72441e4095865`.

## What the head camera shows (MEASURED, middle column, straight ahead, L*)
Gold, untouched: a dark band over the upper lip (L* 18-30), a light rim on the upper lip's lower edge (73.8 at height -0.111), the dark parting (28), then a step up onto the lower lip's crest (38.8 -> 73.8 in 4 rows of 0.9 mm). Clay at the same rows: 54, 41, 55.
S0 (first field): that step runs 40.2 -> 78.0 over 6 rows and the light band on the lip is about 7 mm tall (was 4.5): wider and softer, not gone.
S (third field), middle column: the parting's dark stays as it was (lowest L* per column along the parting 25-39 where the untouched has 23-35: no black line); the step onto the lip runs 39.5 -> 77.6 over 6 rows (was 38.8 -> 73.8 over 4) and the lip's light band is about 8 mm tall (was 4.5). 25 mm off the middle line: 44 -> 76 over 10 rows (was 38 -> 73 over 6).
The mouth's place (the changed skin laid through the camera; step = L* per pixel, 99th percentile; hard = share of pixels over 6 L* per pixel):
- head camera: clay 2.5; gold untouched 15.0, hard 12.5%; S 11.8, 11.7%; round 26's satin alone 13.7, 7.7%. Brightest point's L* unchanged (94.3).
- three-quarter camera: clay 2.7; gold untouched 12.2, hard 11.7%; S 10.0, 10.2%.
STATED from the stills: the lip's upper rim is rounder and its light broader; the hard step is less, not gone; two small dark pits under the lip, 31 mm either side of the middle line, are in the untouched too.
The rim ABOVE the parting (the upper lip's lower edge) is outside this round's brief and is not touched.

## What is left at the mouth after S (MEASURED; outside this round's brief, not touched)
- The upper lip's lower rim, ABOVE the parting (`round27-logs/upper27.py`, installed mesh, middle line; height, shading normal's pitch): -0.1047 +36.2; -0.1094 +8.4; -0.1127 -28.2: a turn of 36.6 degrees in 3.4 mm (10.9 degrees per mm), as steep as the lower lip's rim was before the trial (11.0) and steeper than anything left under the parting in S (6.1).
- At the head camera that rim is the light line at height -0.111 (L* 73.8 over a parting of 28); at the gallery camera, in clay and in gold, it is the light line over the dark parting in all states. CORRECTION to heartbeat 3 (which said this rim is "now the stronger line" at the gallery camera): MEASURED by `prof27.py` (below) the lower lip's light is still the brightest thing at the mouth; the upper rim is the thinner line, the lower light is now a band.
- Clay at the fixed cameras: this round's clay stills (C and S alike) are the grey maps with `left_1`'s own tune; rounds 25 and 26 used the shared default tune, so round 26's clay stills are not compared with this round's. C's clay was rendered anew at all three fixed cameras for that reason. The gallery camera's clay is the engine's own view (`gallery.look.clay`) in both rounds.

## C against S against SS, all four cameras (MEASURED; whole table `round27-logs/meas27.log`)
The mouth's place (the changed skin laid through each camera). step = L* per pixel between neighbours, 99th percentile; hard = share of pixels over 6 L* per pixel; bright = 99th percentile of L*.
| Camera | | C | S (shape) | SS (shape + satin 0.45) | round 26's satin alone |
|---|---|---|---|---|---|
| Gallery (3.4 mm a pixel) | gold step | 23.0 | 17.4 | 15.7 | 21.0 |
| | gold hard | 42.9% | 42.1% | 30.3% | 33.5% |
| | gold bright | 87.6 | 84.1 | 79.8 | 82.3 |
| | clay step | 8.5 | 5.2 | (as S) | (as C) |
| Head (0.9 mm) | gold step | 15.0 | 11.8 | 11.6 | 13.7 |
| | gold hard | 12.5% | 11.7% | 7.0% | 7.7% |
| | gold bright | 93.4 | 93.6 | 88.4 | 88.4 |
| | the line under the mouth, strongest step | 9.4 | 7.5 | 6.8 | 8.5 |
| | clay step | 1.15 | 0.78 | | |
| Three-quarter (0.9 mm) | gold step | 12.2 | 10.0 | 9.1 | |
| | gold hard | 11.7% | 10.2% | 5.5% | |
| | clay step | 1.32 | 0.90 | | |
| Profile (1.0 mm) | gold step | 9.9 | 8.9 | 8.6 | |
| | gold hard | 6.9% | 3.3% | 3.1% | |
| | clay step | 6.1 | 5.8 | | |
- C's head still of this round equals round 26's pixel for pixel (largest difference 0, same pixel sha256), so round 26's stills of C stand for C at the head, three-quarter and gallery cameras.
- Outside the mouth's place, C to S: gallery camera, gold 7 pixels of 4.16 million over 12 levels, clay none over 4; head camera clay none over 4. The satin (SS) changes the face beyond the mouth, as in round 26 (gallery camera, S to SS: 1,740 pixels over 12 levels, all within columns 219 to 322, rows 247 to 378: the face).
- Clay at the head and three-quarter cameras is pale this round (see the note on clay above).

## The gallery camera's own reading down the mouth (MEASURED; `round27-logs/prof27.py`, `prof27.txt`)
L* under the skin's own points on a strip 26 to 34 mm off the middle line on the near side (where the gallery camera's stripe lies), by height; gold C, S, SS; clay C, S:
```
height band (m)             C       S      SS   Cclay   Sclay
-0.098 to -0.102       28.5    28.5    29.0    39.9    39.9
-0.102 to -0.106       54.8    54.8    49.2    27.5    27.5
-0.106 to -0.110       60.0    60.0    54.1    20.6    20.6
-0.110 to -0.114       36.7    38.6    39.7    43.3    37.4
-0.114 to -0.118       53.1    45.1    43.3    31.0    30.6
-0.118 to -0.122       71.3    58.5    56.0    26.4    28.9
-0.122 to -0.126       87.8    76.7    72.9    23.5    26.2
-0.126 to -0.130          -       -       -       -       -
-0.130 to -0.134       84.1    85.3    80.3    24.9    24.9
-0.134 to -0.138          -       -       -       -       -
-0.138 to -0.142       75.6    82.5    74.3    26.7    25.3
-0.142 to -0.146          -       -       -       -       -
-0.146 to -0.150       54.1    58.1    60.5    28.0    28.0
(the parting lies at about -0.112 on this strip; rows over it are the upper lip, rows under it the lower lip, then the groove near -0.144)
```
- Over the parting (the upper lip's lower rim, -0.102 to -0.110): 55 to 60 in C and in S (untouched), 49 to 54 with the satin.
- Under the parting, C: 36.7 at the parting to 87.8 within 12 mm: the stripe. S: 38.6 to 76.7 at 12 mm and 85.3 at 20 mm: the same light, begun more slowly and standing lower on the lip. SS: 39.7 to 72.9 at 12 mm and 80.3 at 20 mm.
- So shape alone does not take the light off the lower lip (its brightest falls from 87.8 to 85.3); it turns a stripe hard under the parting into a broader band on the lip's front. With the satin 0.45 the band is 80.3.
- STATED: a full lower lip in polished gold under a torch carries a highlight on its front in T-D too; what the trial changes is how suddenly it begins.

## Clay as rounds 25 and 26 made it (grey maps and the shared default tune), C beside S (MEASURED; `round27-logs/mouthline27_clayd.txt`)
- C is round 26's own clay still (`k1_r26o_clay_head`, `k1_r26o_clay_head34`); S is rendered this round the same way (`k1_r27_Sd_clay_*`; the tune line is changed for the build only and put back by `git checkout`).
- Mouth's place, strongest step (L* per pixel, 99th percentile): head 2.52 to 1.94; three-quarter 2.70 to 1.93. No pixel over 6 in either.
- The line under the mouth at the head camera: strongest step 1.70 to 1.19; width at half strength 4.5 to 5.4 mm.
- STATED from an enlargement: the fold under the parting is still there in S and is softer; mouth, corners and chin read the same.

## The moving torch pass, C, S and SS (logs `round27-logs/torch27.log`, `torchcol27.txt`)
- What it is: `torch27.mjs`, 17 frames of 1360 x 765 a state (C, S, SS). The camera goes 4 m down the hall's middle line past King 1 (x 0, eye height -2.014, z -73.4 to -77.4, 0.25 m a frame), looking at the mouth ([-3.55, -0.12, -75.4]) with a narrow lens (7 degrees); the carried torch goes with it, placed as the engine places it (`computeStandInTorchPosition`). The flame's flicker is held still (no tick is stepped), so only the torch's movement moves the light.
- MEASURED, the highlight's place on the changed skin (middle of the brightest 2%): it glides about 30 mm along the lip as the torch passes, a steady 2 mm a frame. Largest frame-to-frame move: C 2.8 mm, S 2.2 mm, SS 2.3 mm (median 2.0, 1.9, 1.9). No jump in any of the three.
- MEASURED, strongest steps on the changed skin (L* per pixel, 99th percentile), mean and worst of 17 frames: C 10.1 and 11.2; S 7.9 and 8.7; SS 6.8 and 7.5. Share of pixels over 6 L* per pixel, mean and worst: C 5.7% and 7.3%; S 3.1% and 5.3%; SS 1.8% and 3.0%.
- MEASURED, brightness (99th percentile): C and S sit at the tone curve's top, 90.9 L*, in every frame (S 90.6 in three), so brightness itself cannot show a jump there; SS reads 89.4 to 90.3, largest frame-to-frame change 0.3.
- MEASURED, down the picture's middle column, frame 8 (torch level with the king), every row (0.73 mm a row; `torchcol27.py`): the upper lip's rim above the parting reads 84.6, 84.6, 84.3 (C, S, SS); the parting 34.3, 32.5, 32.5; under it the light is back at 72 L* in 8 rows (about 6 mm) in C, 16 rows (about 12 mm) in S, 15 rows in SS. The largest row-to-row step of the column (20.5, 22.0, 22.6) is the edge between the upper lip's rim and the parting, not under the mouth.
- STATED: seen from below by torch, the thin bright line at the mouth is the upper lip's lower rim. This round was not asked to touch it and did not; it is the same in all three. Under the parting, S turns C's quick return to light into a slow one, and SS a little further.
- STATED: two small dark marks under the ends of the lower lip show in C and in S in these frames and do not show in SS. Cause UNKNOWN (not measured).
- Picture: `proofs/king1/round27/r27_torch_C_S_SS.png` (rows C, S, SS; frames 0, 3, 6, 8, 10, 13; each cell the native middle of its frame; no marks). The earlier `r27_torch_C_S.png` is kept.
- Heartbeat 5 gave the middle column as 83, 38 and 35, about 4 mm and about 10 mm, read from every second row; the numbers above are every row.

## Is the fold intentional? (the cause is MEASURED in my own script; the reading is STATED)
- MEASURED in `pipeline/kings/king1/shape_king1.py`, `LIPS25` (round 25, written for "a softer, closed parting" after a jagged split): each lip is held full from its crest to the parting (the lower lip keeps 63% of its height there) and the two meet in one shallow crease 2.2 mm deep with a reach of 4.5 mm each side. Before it the lips stood as two ridges with a slot 10 to 12 mm deep.
- So the lip's fullness at the parting is intended (mine, round 25). The hard rim is not: the whole roll from the lip's front into the crease was given 4.5 mm, which this mesh carries on one row of triangles (51.5 degrees in 4.7 mm; folds of 45 and 39 degrees). No brief asked for a sharp rim there and none of the approved keys shows one. STATED: T-D's lower lip is full with a soft roll and a soft shade under it.
- The groove between lip and chin (`DIP20`, round 20: eased and filled) is not the cause: it turns under 2 degrees per mm.

## Does the trial lose character? (MEASURED, then STATED)
- MEASURED: the mouth's width, corners, parting line, the upper lip and its bow, the chin's point, the jaw, the eyes, the crown, the fists and every other piece are point for point the installed mesh. The outline is equal pixel for pixel at the gallery, front and three-quarter cameras; in profile the lip's own outline moves by 36 pixels of the still (the lip's front 0.9 mm back and 0.7 mm lower; under its crest up to 1.8 mm fuller).
- STATED: the lower lip reads a little rounder and softer at its top, as a lip rather than a cut edge; the mouth keeps its set and its width. What it gives up is a crisp light line that made the mouth read from far off; whether that line is wanted is the lead's to say. No score and no acceptance is asked.

## Disk
Free 1,650 MB at the start (after `git prune-packed`). Twenty film stills at 15 MB a still (round 26 measured 11 to 15) do not fit over round 26's 1,500 MB reserve, so this round's reserve is 1,300 MB (watcher stop at 1,000 MB). Log: `round27-logs/budget_r27.log`.
