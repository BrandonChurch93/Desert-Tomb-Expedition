# King 1, round 27: details

Rows stay `stand-in`. Trial only: nothing installed, no acceptance asked, no score. Words: MEASURED = read by code from the mesh, the maps, the scene or a still; STATED = my own reading of a picture or of a cause; UNKNOWN = not established.

## What the round asked, and what was done

| Asked | Done | Where |
|---|---|---|
| R26 original gold and lighting fixed | MEASURED: `left_1`, the shared gold, the lens, the scene's exposure and the installed maps are untouched; C is the installed king | `left_1` below; state sha files `round27-logs/r27_state_*.sha` |
| Shape just the lower lip-chin transition on a separate trial of the existing MPFB base | `pipeline/kings/king1/lipchin_king1.py` reads the installed glb and writes a separate glb; nothing under `public/assets` is changed in any commit | Notes: the trial |
| Preserve likeness, gallery silhouette, eyes, tooling, crossed fists, one material | MEASURED: other five pieces equal array for array; triangles, both UV sets, materials equal; outline equal pixel for pixel at the gallery, front and three-quarter cameras | Notes: the trial; `sil27.json` |
| Compare untouched C, shape alone, then shape with local satin 0.45, in clay and gold, front, three-quarter, profile and gallery cameras | C, S, SS in gold at all four cameras; C and S in clay at all four (the satin changes only the gold's maps, which clay does not use); clay also as rounds 25 and 26 made it, at the front and three-quarter cameras | Proof pictures; `meas27.log` |
| Show the real scale and the full reference separately | The gallery camera's whole frames as rendered (C, S, SS), each its own file; T-D whole, its own file | Proof pictures |
| Short moving torch pass, check for a jumping highlight | `torch27.mjs`: the camera, and the carried torch with it, go 4 m down the hall's middle line past King 1 in 17 frames, looking at the mouth; C, S and SS; no jump MEASURED in any | Torch pass |
| Keep previous takes | S0, S1 (glb, logs, stills) and every earlier round's files are kept; nothing removed | Notes |
| Explain if the fold is intentional or if the trial loses character | Notes: two sections | Notes |
| No scoring, no acceptance, no install | None asked, none done | |
| Push work and unmarked newest looks every 20 minutes | Heartbeats 1:11, 1:26, 1:43, 1:54, 2:07, then the final; proofs pushed to `agent/king1-proofs-round27` in 7 commits through the round | Commits |

## Commits, refs and exact files

- Work branch `agent/king1-robe-crown` (never merged into main). Round 27's commits, oldest first:
  - `ebd512e2` Merge remote-tracking branch 'origin/main' into agent/king1-robe-crown (round 27, first step)
  - `376d6e93` King 1 round 27: lower lip-to-chin shape trial script (separate glb, not installed), notes, heartbeat 1
  - `c1f23715` King 1 round 27: heartbeat 1 text shortened to the word limit
  - `0d5bf8c0` King 1 round 27: shape trial script, third field (parting held); notes, logs, heartbeat 2
  - `b3889e8b` King 1 round 27: notes (what is left at the mouth, fold's cause, character), logs, heartbeat 3
  - `e3cae7e1` King 1 round 27: C, S, SS at four cameras measured; gallery profile; correction to heartbeat 3; heartbeat 4
  - `f71e3fc5` King 1 round 27: heartbeat 4, the clock's own time
  - `b5b60161` King 1 round 27: torch pass of C and S measured; heartbeat 5
- Main merged first, by merge (no rebase): `ebd512e2`.
- Proof branch `agent/king1-proofs`; this round's own ref `agent/king1-proofs-round27` = `36769c5f0cb49ce3edc4dc6b716b7ad2faf48d31`. Earlier rounds' refs untouched: round 26 `5670b6cb`, round 25 `0c9759e8`, round 24 `51534774`, round 23 `5a311a54`.
- Installed king (untouched, C): glb sha256 `314eb5e40f0553b2bed1f6b814ea43939e1e4934d8ab089eba4ceec15cc3c30a`; maps orm `4751237252aafaba9ddf6cbd71cf55e43bd0834e909d3b2596666d14c1d1025f`, albedo `a0848a6836a1c4ff84784f1c5fb3f13f0a0fb9dcae6a0581a80ab87488647685`, normal `f115a538230f7cadf7147ea3f7c95ee53fd5c937c23858f7eec80fcc9b29e8dc`.
- Files under `public/assets` and `src` changed by this round's commits: 0.
- Trial S (not installed): `pipeline/kings/king1/lipchin_king1.py` (blob `f3ea8c1b93c7`) from the installed glb writes glb sha256 `46469161a4cee7c5fb5ea3e9104f171910cdb082eb943eca30a371675b2f60a3`, re-made bit for bit (`round27-logs/remake27.txt`).
- Trial SS (not installed): that glb with the orm sheet sha256 `d023f24f7ec72a74cfd14ac4b06af9cc21d989ddf57f867a27b72441e4095865`, made by `pipeline/kings/king1/satin_king1.py` at peak 0.45 on the trial glb; albedo and normal are the installed.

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

## Every number of the comparison (MEASURED; `meas27.sh`)

Columns: pixels of the mouth's place (the changed skin laid through each camera); mm a pixel; L* median, 99th percentile, largest; step = L* per pixel between neighbours (99th percentile, largest); hard_pct = share of pixels over 6 L* per pixel; hot_y, hot_z = the brightest 2% of the place, their middle in the world (height; metres off the middle line, + toward the gallery camera); the diff lines count pixels changed by over 4 and over 12 levels inside and outside the place.

```
view head
state          pixels  mm_per_px      L_med      L_p99      L_max   step_p99   step_max   hard_pct step_p99_p      hot_y      hot_z hot_y_spre
Cclay            2728        0.9       66.2       69.0       69.1       1.15       1.62        0.0       1.28    -0.1303     0.0251        5.7
Sclay            2713        0.9       66.2       69.0       69.4       0.78       0.98        0.0       0.87     -0.132      0.026        3.6
C                2728        0.9       63.2       93.4       94.3      14.98      25.16      12.48      16.65    -0.1339     0.0259        6.5
S                2713        0.9       65.1       93.6       94.3      11.83      26.22      11.73      13.15    -0.1389     0.0269        5.8
SS               2713        0.9       66.2       88.4       89.4      11.56      25.71       7.01      12.85    -0.1294     0.0208        6.1
C_this_build       2728        0.9       63.2       93.4       94.3      14.98      25.16      12.48      16.65    -0.1339     0.0259        6.5
{"view": "head", "A": "k1_r26o_head", "B": "k1_r27_S_head", "place_pixels": 4270, "inside_over4": 3053, "inside_over12": 1922, "inside_max": 129, "outside_over4": 606, "outside_over12": 226, "outside_max": 58, "outside_pixels": 4157330, "outside_over12_box": [1308, 1067, 1405, 1106]}
{"view": "head", "A": "k1_r26o_head", "B": "k1_r27_SS_head", "place_pixels": 4270, "inside_over4": 3511, "inside_over12": 2178, "inside_max": 123, "outside_over4": 37816, "outside_over12": 14003, "outside_max": 79, "outside_pixels": 4157330, "outside_over12_box": [1207, 798, 1507, 1208]}
{"view": "head", "A": "k1_r27_C_clay_head", "B": "k1_r27_S_clay_head", "place_pixels": 4270, "inside_over4": 98, "inside_over12": 0, "inside_max": 8, "outside_over4": 0, "outside_over12": 0, "outside_max": 3, "outside_pixels": 4157330, "outside_over12_box": null}
view head34
state          pixels  mm_per_px      L_med      L_p99      L_max   step_p99   step_max   hard_pct step_p99_p      hot_y      hot_z hot_y_spre
Cclay            2133       0.91       66.6       68.4       68.6       1.32       1.62        0.0       1.46    -0.1226     0.0239        8.2
Sclay            2129       0.91       66.6       68.6       68.6        0.9       1.07        0.0       0.99    -0.1254     0.0247        1.0
C                2133       0.91       62.6       89.8       90.3      12.16      19.18      11.73      13.39    -0.1388     0.0279        5.5
S                2129       0.91       63.7       90.3       90.6      10.04      15.19      10.18      11.06    -0.1428     0.0281        6.4
SS               2129       0.91       65.0       84.5       86.3       9.08      18.56       5.45       10.0     -0.127     0.0202        9.7
{"view": "head34", "A": "k1_r26o_head34", "B": "k1_r27_S_head34", "place_pixels": 3525, "inside_over4": 1961, "inside_over12": 1021, "inside_max": 81, "outside_over4": 264, "outside_over12": 121, "outside_max": 42, "outside_pixels": 4158075, "outside_over12_box": [1495, 1063, 1506, 1090]}
{"view": "head34", "A": "k1_r26o_head34", "B": "k1_r27_SS_head34", "place_pixels": 3525, "inside_over4": 2807, "inside_over12": 1726, "inside_max": 74, "outside_over4": 39106, "outside_over12": 19442, "outside_max": 68, "outside_pixels": 4158075, "outside_over12_box": [1291, 795, 1617, 1195]}
{"view": "head34", "A": "k1_r27_C_clay_head34", "B": "k1_r27_S_clay_head34", "place_pixels": 3525, "inside_over4": 99, "inside_over12": 0, "inside_max": 8, "outside_over4": 0, "outside_over12": 0, "outside_max": 3, "outside_pixels": 4158075, "outside_over12_box": null}
view headside
state          pixels  mm_per_px      L_med      L_p99      L_max   step_p99   step_max   hard_pct step_p99_p      hot_y      hot_z hot_y_spre
Cclay             769       0.96       74.5       79.0       79.3       6.09       7.38        1.1       6.37    -0.1342     0.0088        1.6
Sclay             767       0.96       74.3       78.7       79.2        5.8       8.12       0.94       6.07    -0.1356     0.0111        1.4
C                 769       0.96       62.4       83.6       85.0       9.88       15.2       6.91      10.33    -0.1336     0.0089        1.7
S                 767       0.96       61.4       82.1       84.1        8.9      14.65       3.28       9.31    -0.1356     0.0099        1.5
SS                767       0.96       60.4       81.0       82.0       8.58      14.77       3.12       8.97     -0.135     0.0088        1.5
{"view": "headside", "A": "k1_r27_C_headside", "B": "k1_r27_S_headside", "place_pixels": 1841, "inside_over4": 798, "inside_over12": 333, "inside_max": 90, "outside_over4": 68, "outside_over12": 6, "outside_max": 18, "outside_pixels": 4159759, "outside_over12_box": [1485, 1050, 1488, 1051]}
{"view": "headside", "A": "k1_r27_C_headside", "B": "k1_r27_SS_headside", "place_pixels": 1841, "inside_over4": 992, "inside_over12": 371, "inside_max": 84, "outside_over4": 28744, "outside_over12": 15335, "outside_max": 54, "outside_pixels": 4159759, "outside_over12_box": [1276, 794, 1526, 1170]}
{"view": "headside", "A": "k1_r27_C_clay_headside", "B": "k1_r27_S_clay_headside", "place_pixels": 1841, "inside_over4": 434, "inside_over12": 78, "inside_max": 87, "outside_over4": 6, "outside_over12": 0, "outside_max": 7, "outside_pixels": 4159759, "outside_over12_box": null}
{"view": "head", "A": "k1_r26o_head", "B": "k1_r27_C_head", "place_pixels": 4304, "inside_over4": 0, "inside_over12": 0, "inside_max": 0, "outside_over4": 0, "outside_over12": 0, "outside_max": 0, "outside_pixels": 4157296, "outside_over12_box": null}
view look
state          pixels  mm_per_px      L_med      L_p99      L_max   step_p99   step_max   hard_pct step_p99_p      hot_y      hot_z hot_y_spre
Cclay             182       3.37       24.9       33.7       36.6       8.54       8.66       6.04       2.53    -0.1167     0.0272        1.5
Sclay             178       3.37       24.9       33.3       33.6       5.17       5.53        0.0       1.54    -0.1184     0.0178        1.1
C                 182       3.37       56.4       87.6       87.8      22.99      26.05      42.86       6.82    -0.1264     0.0289        1.4
S                 178       3.37       57.1       84.1       85.3       17.4      19.79      42.13       5.17    -0.1313     0.0287        1.8
SS                178       3.37       56.7       79.8       80.7      15.67      19.68      30.34       4.66    -0.1309     0.0282        1.4
C_satin26         182       3.37       56.2       82.3       82.9       21.0      23.58      33.52       6.23    -0.1268     0.0288        1.4
{"view": "look", "A": "k1_r26g_original_look", "B": "k1_r27_S_look", "place_pixels": 648, "inside_over4": 212, "inside_over12": 118, "inside_max": 62, "outside_over4": 25, "outside_over12": 7, "outside_max": 21, "outside_pixels": 4160952, "outside_over12_box": [286, 338, 2100, 801]}
{"view": "look", "A": "k1_r26g_original_look", "B": "k1_r27_SS_look", "place_pixels": 648, "inside_over4": 365, "inside_over12": 190, "inside_max": 65, "outside_over4": 3881, "outside_over12": 1746, "outside_max": 53, "outside_pixels": 4160952, "outside_over12_box": [219, 247, 2100, 801]}
{"view": "look", "A": "k1_r26g_original_look_clay", "B": "k1_r27_S_look_clay", "place_pixels": 648, "inside_over4": 67, "inside_over12": 3, "inside_max": 16, "outside_over4": 0, "outside_over12": 0, "outside_max": 1, "outside_pixels": 4160952, "outside_over12_box": null}
--- round 26's measure of the line under the mouth (head camera: strongest up-down step per column in the box under the parting)
view head: box rows 1072..1182 cols 1299..1421, 0.90 mm to the pixel
state                    height  spread    peak     p90   width   hard%   sign L above L below
Cclay                   -0.1179    2.03    0.75    1.26    4.50     0.0   0.89    65.3    66.0
Sclay                   -0.2069    2.39    0.53    0.62    8.99     0.0   1.00    63.2    67.3
C                       -0.1206    2.42    9.41   15.76    2.70    71.3   0.82    46.7    70.2
S                       -0.1215    2.80    7.49   12.38    3.60    67.2   0.80    48.4    73.9
SS                      -0.1206    2.50    6.78   12.31    3.60    58.2   0.84    53.2    71.1
C_satin26               -0.1197    2.30    8.49   15.49    2.70    68.0   0.83    51.0    71.3
  (height: of the line, metres; spread: how far the columns disagree on its height, mm; peak: mean over columns of the strongest step, L* per pixel; width: mm at half strength; sign: share of columns lighter below)
up-down step profile by height, r against Cclay: Sclay 0.96 C 0.53 S 0.42 SS 0.58 C_satin26 0.65
middle strip (20 mm either side), per 4 mm of height: front x; shading normal pitch (deg up from level); flat triangle pitch; mirror direction from this camera (deg up from level)
  y -0.104  x -3.5529  shading  +31.8  flat  +32.9  mirror  +60.6  (12 triangles)
```

## The moving torch pass (MEASURED; `torch27.mjs`, `lip27.py torch`)

- What it is: `torch27.mjs`, 17 frames of 1360 x 765 a state (C, S, SS). The camera goes 4 m down the hall's middle line past King 1 (x 0, eye height -2.014, z -73.4 to -77.4, 0.25 m a frame), looking at the mouth ([-3.55, -0.12, -75.4]) with a narrow lens (7 degrees); the carried torch goes with it, placed as the engine places it (`computeStandInTorchPosition`). The flame's flicker is held still (no tick is stepped), so only the torch's movement moves the light.
- MEASURED, the highlight's place on the changed skin (middle of the brightest 2%): it glides about 30 mm along the lip as the torch passes, a steady 2 mm a frame. Largest frame-to-frame move: C 2.8 mm, S 2.2 mm, SS 2.3 mm (median 2.0, 1.9, 1.9). No jump in any of the three.
- MEASURED, strongest steps on the changed skin (L* per pixel, 99th percentile), mean and worst of 17 frames: C 10.1 and 11.2; S 7.9 and 8.7; SS 6.8 and 7.5. Share of pixels over 6 L* per pixel, mean and worst: C 5.7% and 7.3%; S 3.1% and 5.3%; SS 1.8% and 3.0%.
- MEASURED, brightness (99th percentile): C and S sit at the tone curve's top, 90.9 L*, in every frame (S 90.6 in three), so brightness itself cannot show a jump there; SS reads 89.4 to 90.3, largest frame-to-frame change 0.3.
- MEASURED, down the picture's middle column, frame 8 (torch level with the king), every row (0.73 mm a row; `torchcol27.py`): the upper lip's rim above the parting reads 84.6, 84.6, 84.3 (C, S, SS); the parting 34.3, 32.5, 32.5; under it the light is back at 72 L* in 8 rows (about 6 mm) in C, 16 rows (about 12 mm) in S, 15 rows in SS. The largest row-to-row step of the column (20.5, 22.0, 22.6) is the edge between the upper lip's rim and the parting, not under the mouth.
- STATED: seen from below by torch, the thin bright line at the mouth is the upper lip's lower rim. This round was not asked to touch it and did not; it is the same in all three. Under the parting, S turns C's quick return to light into a slow one, and SS a little further.
- STATED: two small dark marks under the ends of the lower lip show in C and in S in these frames and do not show in SS. Cause UNKNOWN (not measured).
- Picture: `proofs/king1/round27/r27_torch_C_S_SS.png` (rows C, S, SS; frames 0, 3, 6, 8, 10, 13; each cell the native middle of its frame; no marks). The earlier `r27_torch_C_S.png` is kept.

```
torch pass C
frame     cam z     pixels  mm_per_px      L_med      L_p99      L_max   step_p99   step_max   hard_pct step_p99_p      hot_y      hot_z hot_y_spre
0       -73.400       3840       0.72       61.2       90.9       90.9      10.26      17.64       7.09      14.29    -0.1316     0.0162        2.4
1       -73.650       4116        0.7       61.9       90.9       90.9      10.17      16.34       6.52       14.5    -0.1329     0.0145        2.4
2       -73.900       4377       0.69       62.2       90.9       90.9       9.91      15.93       6.02      14.43    -0.1337     0.0127        2.3
3       -74.150       4650       0.67       62.5       90.9       90.9       9.67      15.83       5.89      14.36    -0.1337     0.0107        2.3
4       -74.400       4871       0.66       62.6       90.9       90.9       9.42      16.39       5.39      14.21    -0.1332     0.0087        2.7
5       -74.650       5070       0.65       62.6       90.9       90.9       9.46      16.32       5.15      14.46    -0.1333     0.0068        2.8
6       -74.900       5216       0.65       62.6       90.9       90.9        9.4      18.71       5.09       14.5    -0.1329     0.0049        2.8
7       -75.150       5309       0.64       62.2       90.9       90.9       9.76      19.95       4.93      15.14    -0.1324     0.0032        2.8
8       -75.400       5342       0.64       61.6       90.9       90.9       9.84      21.09        4.7      15.29    -0.1324     0.0012        2.7
9       -75.650       5306       0.64       61.3       90.9       90.9      10.04      22.04        4.6      15.58    -0.1322     -0.001        2.5
10      -75.900       5212       0.65       61.0       90.9       90.9      10.03      22.84        4.7      15.48    -0.1324    -0.0025        2.6
11      -76.150       5069       0.65       60.0       90.9       90.9      10.03      22.73       5.09      15.33    -0.1331    -0.0044        2.8
12      -76.400       4872       0.66       59.2       90.9       90.9      10.41      21.85       5.17      15.71    -0.1332    -0.0062        2.8
13      -76.650       4651       0.67       58.3       90.9       90.9      11.16      21.09       5.84      16.57     -0.133    -0.0083        3.0
14      -76.900       4379       0.69       57.6       90.9       90.9      10.86      21.03       6.38      15.82    -0.1339    -0.0109        2.8
15      -77.150       4118        0.7       56.8       90.9       90.9      10.78      21.16       6.65      15.37    -0.1331    -0.0119        2.3
16      -77.400       3842       0.72       55.8       90.9       90.9      10.77      21.28       7.28       15.0    -0.1324    -0.0137        2.2
  summary {"frames": 17, "hot_jump_mm_max": 2.8, "hot_jump_mm_median": 2.0, "hot_jump_at_frame": 14, "L_p99_frame_to_frame_max": 0.0, "L_p99_range": [90.9, 90.9], "L_max_range": [90.9, 90.9], "step_p99_max": 11.16, "step_p99_mean": 10.12, "hard_pct_max": 7.28, "hard_pct_mean": 5.68}
torch pass S
frame     cam z     pixels  mm_per_px      L_med      L_p99      L_max   step_p99   step_max   hard_pct step_p99_p      hot_y      hot_z hot_y_spre
0       -73.400       3765       0.72       60.7       90.6       90.9       8.57       19.5       5.26      11.93    -0.1358     0.0166        1.8
1       -73.650       4032        0.7       61.0       90.9       90.9       8.22      18.12       4.24      11.72    -0.1361     0.0149        1.8
2       -73.900       4307       0.69       61.4       90.9       90.9       8.23       16.6       3.61      11.99    -0.1362     0.0128        1.8
3       -74.150       4570       0.67       61.9       90.9       90.9        8.0      16.11       3.09      11.87    -0.1365     0.0109        2.1
4       -74.400       4784       0.66       62.0       90.9       90.9       8.06      16.68        2.9      12.16    -0.1367      0.009        2.3
5       -74.650       4972       0.65       61.5       90.9       90.9       7.81      16.44       2.75      11.93    -0.1366      0.007        2.3
6       -74.900       5109       0.65       60.8       90.9       90.9       7.69      17.92       2.44      11.87    -0.1362     0.0053        2.4
7       -75.150       5209       0.64       59.8       90.9       90.9       7.53      17.69       2.19      11.69    -0.1357     0.0035        2.6
8       -75.400       5223       0.64       59.1       90.6       90.9       7.64      18.74       2.06      11.88    -0.1352     0.0014        2.4
9       -75.650       5211       0.64       59.1       90.6       90.9       7.53      19.09       1.96      11.69     -0.135    -0.0008        2.6
10      -75.900       5107       0.65       59.2       90.9       90.9       7.75      19.43       2.05      11.95    -0.1352    -0.0028        2.6
11      -76.150       4973       0.65       58.7       90.9       90.9       7.54      17.83       2.17      11.53    -0.1361    -0.0047        2.5
12      -76.400       4786       0.66       58.1       90.9       90.9        7.5      18.37       2.66      11.31    -0.1363    -0.0064        2.3
13      -76.650       4569       0.67       57.4       90.9       90.9       7.94      18.13       3.25      11.79    -0.1365    -0.0081        2.2
14      -76.900       4309       0.69       57.0       90.9       90.9        8.0      15.25       3.68      11.65    -0.1366    -0.0103        1.9
15      -77.150       4032        0.7       55.9       90.9       90.9        8.2      16.58       4.02      11.69    -0.1367    -0.0121        2.1
16      -77.400       3763       0.72       55.1       90.9       90.9        8.7      17.54       4.78      12.11    -0.1366     -0.014        2.1
  summary {"frames": 17, "hot_jump_mm_max": 2.2, "hot_jump_mm_median": 1.9, "hot_jump_at_frame": 9, "L_p99_frame_to_frame_max": 0.3, "L_p99_range": [90.6, 90.9], "L_max_range": [90.9, 90.9], "step_p99_max": 8.7, "step_p99_mean": 7.94, "hard_pct_max": 5.26, "hard_pct_mean": 3.12}
torch pass SS
frame     cam z     pixels  mm_per_px      L_med      L_p99      L_max   step_p99   step_max   hard_pct step_p99_p      hot_y      hot_z hot_y_spre
0       -73.400       3765       0.72       62.6       89.4       90.0       7.54      16.24       3.03       10.5    -0.1353     0.0164        1.8
1       -73.650       4032        0.7       63.2       89.7       90.5       6.86      15.22        2.4       9.78    -0.1358     0.0147        1.8
2       -73.900       4307       0.69       63.3       89.9       90.5       6.91      14.46       1.77      10.06     -0.136     0.0128        1.8
3       -74.150       4570       0.67       63.2       90.0       90.5       6.86      15.23       1.92      10.19    -0.1362     0.0109        2.1
4       -74.400       4784       0.66       63.1       90.0       90.6       6.68      15.78       1.72      10.08    -0.1363      0.009        2.2
5       -74.650       4972       0.65       63.0       90.3       90.6       6.67       15.7       1.59      10.19    -0.1362      0.007        2.3
6       -74.900       5109       0.65       62.7       90.3       90.9       6.54      16.99       1.52      10.09    -0.1357     0.0052        2.5
7       -75.150       5209       0.64       62.5       90.3       90.9       6.64      16.63       1.43       10.3    -0.1353     0.0034        2.5
8       -75.400       5223       0.64       62.3       90.0       90.9       6.67      17.23       1.43      10.36     -0.135     0.0014        2.3
9       -75.650       5211       0.64       62.3       90.3       90.9       6.61      17.43       1.49      10.26    -0.1346    -0.0008        2.3
10      -75.900       5107       0.65       62.0       90.3       90.9       6.64      18.02       1.48      10.24    -0.1349    -0.0027        2.4
11      -76.150       4973       0.65       61.5       90.3       90.9       6.51      16.76       1.44       9.95    -0.1357    -0.0045        2.5
12      -76.400       4786       0.66       61.1       90.3       90.9       6.66      17.42       1.43      10.05    -0.1358    -0.0062        2.4
13      -76.650       4569       0.67       60.6       90.1       90.6       6.82      17.31       1.66      10.13    -0.1361     -0.008        2.1
14      -76.900       4309       0.69       60.1       90.0       90.6       6.77      15.09       1.79       9.87     -0.136    -0.0103        1.9
15      -77.150       4032        0.7       59.4       90.0       90.6       6.92      16.13       1.92       9.87    -0.1361    -0.0121        1.9
16      -77.400       3763       0.72       58.6       89.7       90.6       7.22      17.07        2.0      10.05    -0.1358    -0.0138        2.0
  summary {"frames": 17, "hot_jump_mm_max": 2.3, "hot_jump_mm_median": 1.9, "hot_jump_at_frame": 14, "L_p99_frame_to_frame_max": 0.3, "L_p99_range": [89.4, 90.3], "L_max_range": [90.0, 90.9], "step_p99_max": 7.54, "step_p99_mean": 6.8, "hard_pct_max": 3.03, "hard_pct_mean": 1.77}
```

## Render budget (each still counted before it was started)

```
00:56:23 git prune-packed (451 loose objects that are also in packs; nothing unreachable removed): free 1549 MB -> 1650 MB
01:04:01 S started: free 1633 MB, peak allowed 15 MB x 8 stills, left at the worst 1513 MB (reserve 1300 MB)
01:09:16 S (first field, 14-36 mm wide) stopped by me after 2 stills (head, head34): the gallery camera's stripe lies 30 mm off the middle line where that field had 0.18 of its strength; free 1623 MB
01:09:53 S started: free 1611 MB, peak allowed 15 MB x 8 stills, left at the worst 1491 MB (reserve 1300 MB)
01:13:57 S (second field, called S1 from here) stopped by me: at the head camera a thin black line showed along the parting (MEASURED: lowest L* 10.7 where the untouched has 33.5): the lower lip's contact row had been moved 0.7 mm down, the parting line was found from 3 points only. Stills kept as k1_r27_S1_*. free 1596 MB
01:15:00 S started: free 1584 MB, peak allowed 15 MB x 8 stills, left at the worst 1464 MB (reserve 1300 MB)
01:28:51 note: the clay stills of this round use the grey maps with left_1's own tune (rounds 25 and 26 used the shared default tune for clay), so C's clay is rendered anew at head and three-quarter too (2 more stills at 15 MB) and round 26's clay stills are not compared with this round's
01:31:33 S ended: free 1541 MB
01:31:33 C started: free 1541 MB, peak allowed 15 MB x 8 stills, left at the worst 1421 MB (reserve 1300 MB)
01:31:37 hand-over: r27chain.sh stopped after S; r27chain2.sh goes on (C: profile + head check; SS)
01:31:37 C started: free 1912 MB, peak allowed 15 MB x 5 stills, left at the worst 1837 MB (reserve 1300 MB)
01:40:48 r27torch.sh (still waiting, nothing rendered) replaced by r27seq.sh: torch C, torch S, S in clay as rounds 25/26 made it (head, three-quarter), torch SS
01:42:27 C ended: free 1510 MB
01:42:27 SS started: free 1510 MB, peak allowed 15 MB x 4 stills, left at the worst 1450 MB (reserve 1300 MB)
01:51:28 SS ended: free 1471 MB
01:51:32 torch C started: free 1471 MB, peak allowed 30 MB, left at the worst 1441 MB (reserve 1300 MB)
01:52:44 proof push: free 1462 MB; new git objects about 32 MB (4 triptychs 7 MB, clay profile 2 MB, three whole gallery frames 16 MB, trial glb and satin sheet 6 MB; T-D is already in the repo); left at the worst with the running torch state 1400 MB (reserve 1300 MB)
01:59:07 torch C ended: free 1419 MB
01:59:07 torch S started: free 1419 MB, peak allowed 30 MB, left at the worst 1389 MB (reserve 1300 MB)
02:06:33 torch S ended: free 1400 MB
02:06:33 S clay, default tune, head and three-quarter started: free 1400 MB, peak allowed 30 MB, left at the worst 1370 MB (reserve 1300 MB)
02:10:01 S clay (default tune) ended: free 1394 MB
02:10:01 torch SS started: free 1394 MB, peak allowed 30 MB, left at the worst 1364 MB (reserve 1300 MB)
02:17:36 torch SS ended: free 1362 MB
```

## Proof pictures (branch `agent/king1-proofs-round27`, never merged)

Commit `36769c5f0cb49ce3edc4dc6b716b7ad2faf48d31`. Each file's sha256 is read back from git (`git cat-file`):

| File under `proofs/king1/round27/` | sha256 | bytes |
|---|---|---|
| `T-D_reference_full.png` | `53c19947bab9c748e7256b33df21e7fcac06e8d8d3ed1342b4972a647ec24ca2` | 6188676 |
| `r27_gallery_clay_C_S.png` | `0557086135b34f6819e522065fc520cafb4a08c1c2121e06d3e8ef99756ce1f1` | 426115 |
| `r27_gallery_full_C.png` | `552863d289561864f07e4ab94a1fb5e68763682e086602d0189d5cd19064b355` | 5403301 |
| `r27_gallery_full_S.png` | `1c208a428d793bf07c8e4491028ba3563b560085ee9dfdbf53b0a6b67de6764c` | 5403301 |
| `r27_gallery_full_SS.png` | `abdc44460b1ca0cef5becc2efa81f65171f5bb9f966bec7da734bc86b3148439` | 5402766 |
| `r27_gallery_gold_C_S.png` | `5d8a94761cd5160d1b55aa7aef2139d2293870225df12898c1c9c21761e69af5` | 2413644 |
| `r27_gallery_gold_C_S_SS.png` | `c966882c98a97dc0b42eed0ea6447e7e10b97a2f12d10359fd39c091371d188d` | 1797227 |
| `r27_head_clay_C_S.png` | `08e8688ed0c5034a4b6904a697b6a1533a34cbb6eab98af5521debb8df513ebd` | 1366468 |
| `r27_head_clay_default_tune_C_S.png` | `e53f04b7d842130ac17ab6ed482e140b4cbcbab01e7173c13b1867820200ef1a` | 1411948 |
| `r27_head_first_field_C_S0.png` | `c6c83ee452bd7f6c2a13e5289315eef04abbe74cfe302900e870732352cd1b7a` | 2011279 |
| `r27_head_gold_C_S.png` | `13ee7865374ef48a4fe8425b010ea699a67fab9a3740ac4268f4c8c3a00fb545` | 2012341 |
| `r27_head_gold_C_S_SS.png` | `8d2ad3d2aa9cb9c26ca8379903da7e9a67d2200bcc8d4df628c981a5754b0f71` | 1557542 |
| `r27_profile_clay_C_S.png` | `0620f059dbade3be2b171239f4a9e991f55aee426e049ba075c5816e31391a60` | 1832216 |
| `r27_profile_gold_C_S.png` | `26e5e606a945b4a37401d35298f30c884543d2101753f5de3acb10cf77973fbc` | 2215097 |
| `r27_profile_gold_C_S_SS.png` | `145698a17b5f1af5fddd93ba0bc6598c04b14cfdc42eba217e219fe373022754` | 1708106 |
| `r27_threequarter_clay_C_S.png` | `3a5fa3bf02d3fd3767faff54ff6bcfce7d69a8c05e32defa5875a398de2910c7` | 1430412 |
| `r27_threequarter_clay_default_tune_C_S.png` | `4915a99ae86fb68087f4675628ed7455e7d516f78a0342dd29b62edee7a805ca` | 1468889 |
| `r27_threequarter_gold_C_S.png` | `a3ffdf718e4223010a3697eb25fa1d3c0e7f86a752d1cef291db2987ca4a286b` | 2013682 |
| `r27_threequarter_gold_C_S_SS.png` | `58228c7d2029c6f51bd59dd1fb9514c4495933ffb6bc0108c354e055c18a45d2` | 1555960 |
| `r27_torch_C_S.png` | `763fd1092266863c2658e916087278e3fdc77b74eb51e86a5dc1f755a470aaaa` | 4204815 |
| `r27_torch_C_S_SS.png` | `9914e3f79bf51b65af902e68620cd5b348d3679b3ea68a0e30e9d7785225e64f` | 3910734 |
| `trial_shape_S/king_left1.glb` | `46469161a4cee7c5fb5ea3e9104f171910cdb082eb943eca30a371675b2f60a3` | 2808912 |
| `trial_shape_S/king_left1.shape.json` | `aa3a9d11e45b7ba25a911e8dd4fbf15ed41cd5922b63ef9dacf17de0a9980081` | 5190 |
| `trial_shape_S_satin045/king_left1_orm.png` | `d023f24f7ec72a74cfd14ac4b06af9cc21d989ddf57f867a27b72441e4095865` | 3081513 |
| `trial_shape_S_satin045/satin_log.json` | `014d5a49146a4395481c0ae048ea702fbf21887128fe0bd732d10b3cebfd458b` | 1929 |

C = untouched (installed); S = shape trial; SS = shape trial with the local satin 0.45; S0 = the first, narrower field (kept). Strips are native crops side by side in that order, no scaling, no marks. `r27_gallery_full_*` are the gallery camera's whole frames as rendered (the real scale). `T-D_reference_full.png` is `references/approved/Desert Tomb Expedition - DS K1 - 2720x1530.png`, unchanged.

## Gates

Run on the committed tree with the installed (untouched) king, after every render job had ended; `dist` re-built from that tree first.

```
tree b5b60161944dca78120e09972e175ea9d7b1f2e1 start 02:18:09
typecheck exit 0
dist-check exit 0
still-fresh exit 0
end 02:21:52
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
free disk: 1.3 GB; work.freeDiskGb asks 10 GB -- SHORT

 ✓ tools/still-fresh.test.mjs (1 test) 207449ms
   ✓ Engine.still() freshness across views (Task 80) > gallery.look after gallery.look.clay (and after other views) in one Engine matches a fresh Engine pixel for pixel  207444ms

 Test Files  1 passed (1)
      Tests  1 passed (1)
   Start at  09:18:23
   Duration  208.32s (transform 80ms, setup 0ms, collect 567ms, tests 207.45s, environment 0ms, prepare 77ms)

```

- An earlier typecheck this round (1:42 AM, while a render ran): typecheck exit 0 at 01:42:24, tree b3889e8b (run while a still rendered; no TS file changed this round) 
- `git status` after the last job: 0 changed files under `public`, `src`, `pipeline`.
- `__pycache__` under `pipeline`: 0.
- No file imports `bpy`: 0 under `pipeline/kings/king1`.

## `left_1` (unchanged this round)

exposure 0.94, contrast 1.75, roughnessFloor 0.32, mirrorFill 0.68, kneeStart 0.33, kneeCeiling 2.6, cavityFloor 0.6, grainRoughness 0.02, grainColour 0.02, paintContrast 0.

## Open and UNKNOWN

- UNKNOWN: whether the lead reads the remaining light on the lower lip as the stripe or as the lip's own highlight. MEASURED: in clay at the gallery camera the line under the parting falls from 8.5 to 5.2 L* per pixel and no pixel stays over 6; in gold the step falls from 23.0 to 17.4 and the lip still carries a highlight, broader and dimmer.
- UNKNOWN: how the mouth reads once the upper lip's lower rim (above the parting, outside this brief, 10.9 degrees per mm) is eased the same way. Not tried.
- UNKNOWN: the look under the film's own flicker; the torch pass holds the flame's flicker still (no tick is stepped) and moves the torch only.
- UNKNOWN: the cause of the freshness test's one-pixel difference under load (as round 26).
- Not done, by the brief: no score, no acceptance, no install. The trial glb and the satin sheet lie under `out/work/king1/shape27/` (git ignores it); their sha256 are in this file; both are re-made exactly by the two scripts from the installed files.

- UNKNOWN: why two small dark marks under the ends of the lower lip (in C since before this round, and in S) do not show in SS in the torch frames. Not measured.
- STATED, with its numbers MEASURED: by torch from below the thin bright line at the mouth is the upper lip's lower rim (84.6 L* in C and S, 84.3 in SS), not the place this round shaped. Whether that rim is the stripe the lead saw at the gallery camera is UNKNOWN to me; at the gallery camera itself the brightest band is on the lower lip (87.8 in C against 60.0 on the upper rim).
