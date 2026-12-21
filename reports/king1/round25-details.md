# King 1, round 25: details

Rows stay `stand-in`. Every number below is copied by code from the logs in `reports/king1/round25-logs/`. Words: MEASURED = read by code from the mesh, the scene or a still; STATED = my own reading of a picture; UNKNOWN = not measured.

## What the round asked, and what was done

- Two causes kept apart: the same cameras and the same gallery light, once in clay (plain grey maps, the shared default finish) and once in the existing `left_1` gold. Then two steps, logged apart so that a change of shading is not taken for a change of shape:
  - **B**, the one controlled local face-normal trial: the head's shading normals are summed over the triangles that ship (before: over the triangle list from before the face was shaped, with one forced normal along the lips' line). No point moves.
  - **C**, facial planes, on top of B: each lip stays full from its crest to the parting, with one shallow crease (2.2 mm deep, 4.5 mm reach); the cheek's swell is lower and wider (4 mm at 80 mm from the middle line, reach 60 mm; before 12 mm at 90 mm, reach 40 mm; within 12 mm of the middle line the old swell stands); the cheeks fall back sooner toward the sides (up to 15 mm, from 35 mm to 130 mm off the middle line, nothing over the eyes' height, dying out on the jaw's line).
- Not changed: `left_1`, the gold's maps' recipe, the neck, the costume, the crown, the hands and rods, the pose, the nose's middle line. Nothing was brightened or polished.
- After the 11:21 PM note: the mesh frozen at step C, and a **finish-only local trial** on the face (maps swapped for single stills, nothing installed), to tell which marks move with the finish and which remain in clay before any more points are moved. Its section is below.

## Commits and refs

Work branch `agent/king1-robe-crown` (my own; never merged into `main` by me):
- `616e16ea` merge of `origin/main` (first step; no rebase)
- `5deec747` shape script, first form of this round's steps
- `9e33d26c` trial B installed: the one controlled face-normal trial (head shading normals from the shipped triangles; no point moved)
- `482707b3` step C installed: facial planes (lips to a soft closed parting, cheek's turn into the jaw); the mesh the finish trial froze
- notes and reports: `1ab8b5c7`, `2a44dbf0`, `3516e24f`, `176fb961`, `1704bbc1`, `f889a9d3`, `08a47851`, and this file's own commit
Before state for every comparison: the installed files of `33c32fe9` (round 24), rendered after the merge.
The finish-only local trial installed nothing: no commit changes a map, the mesh or `left_1` for it.
Proof refs (pictures only, never merged): `agent/king1-proofs-round25`; earlier rounds' refs untouched (`agent/king1-proofs-round23` = `5a311a54`, `agent/king1-proofs-round24` = `51534774`).

## Cause 1 against cause 2: clay and gold in the same light (MEASURED)

Regions are boxes in the world (height; metres off the middle line), laid into each still through its own camera record. L* = lightness; spread = 95th less 5th percentile; edge = mean L* step per pixel; hard% = share of pixels over 6 L* per pixel; r = how far the gold's edges lie where the clay's lie.

```
A before (33c32fe9), the head straight ahead (2720x1530, 0.91 mm of the face per pixel)
  region         pixels | clay: L* spread edge hard% | gold: L* spread edge hard% | gold/clay edge | r
  forehead         8184 |  53.2  10.1  0.26  0.00 |  60.7  40.4  1.71  5.29 |  6.56 |  0.88
  eyes and brow   22748 |  52.3  16.7  0.69  0.49 |  52.7  58.1  3.35 14.47 |  4.84 |  0.68
  nose            10890 |  51.5  11.4  0.64  0.00 |  49.3  47.6  3.00 13.58 |  4.66 |  0.62
  mouth           10934 |  53.0  16.8  0.62  0.00 |  57.2  57.1  3.50 18.77 |  5.64 |  0.69
  cheek to jaw    32736 |  53.0  33.9  0.51  1.34 |  51.5  57.2  1.39  1.58 |  2.73 |  0.68
B face-normal trial (9e33d26c), the head straight ahead (2720x1530, 0.91 mm of the face per pixel)
  region         pixels | clay: L* spread edge hard% | gold: L* spread edge hard% | gold/clay edge | r
  forehead         8184 |  53.2  10.1  0.26  0.00 |  60.7  40.4  1.71  5.29 |  6.56 |  0.88
  eyes and brow   22748 |  52.3  16.7  0.69  0.49 |  52.7  58.1  3.35 14.47 |  4.84 |  0.68
  nose            10890 |  51.5  11.4  0.64  0.00 |  49.3  47.6  3.00 13.58 |  4.66 |  0.62
  mouth           10934 |  52.8  17.3  0.64  0.33 |  56.5  58.1  3.29 16.72 |  5.18 |  0.57
  cheek to jaw    32736 |  53.0  33.9  0.51  1.34 |  51.5  57.2  1.39  1.63 |  2.73 |  0.68
C facial planes (482707b3), the head straight ahead (2720x1530, 0.91 mm of the face per pixel)
  region         pixels | clay: L* spread edge hard% | gold: L* spread edge hard% | gold/clay edge | r
  forehead         8184 |  53.1   9.9  0.26  0.00 |  60.7  40.4  1.71  5.29 |  6.58 |  0.89
  eyes and brow   22748 |  52.4  16.7  0.69  0.49 |  52.8  57.9  3.33 14.44 |  4.87 |  0.68
  nose            10890 |  51.4  11.2  0.64  0.00 |  49.2  47.2  3.00 13.63 |  4.68 |  0.63
  mouth           10934 |  54.4  16.6  0.57  0.09 |  61.2  63.3  2.88 13.17 |  5.08 |  0.64
  cheek to jaw    32736 |  54.1  34.6  0.49  1.34 |  53.8  64.7  1.35  1.74 |  2.74 |  0.69

Round 24's own stills (33c32fe9, the light before this round's merge of main), the hands' view (fov 7): heights -0.80 to -0.64 m, within 0.16 m of the middle line (the crossed fists with the rods' handles between them)
  region         pixels | clay: L* spread edge hard% | gold: L* spread edge hard% | gold/clay edge | r
  fists          332928 |  60.4  12.7  0.12  0.08 |  48.1  50.4  0.59  0.86 |  4.92 |  0.74
box in the picture (rows, columns): (561, 969, 952, 1768)
```

Reading:
- Forehead and nose (MEASURED): soft in clay (no pixel over 6 L* per pixel in any of the three states) and hard in gold (5.3 and 13.6 percent); the gold's edges are 6.6 and 4.7 times clay's. Steps B and C did not change them: no point moved there. This is the finish's answer, not the sculpt's.
- Mouth (MEASURED): both causes. In clay the hard share was 0.00 before, 0.33 in B (one clean dark line in place of a row of teeth) and 0.09 in C; in gold 18.8, 16.7 and 13.2 percent, edge strength 3.50, 3.29 and 2.88. C's gold mouth is still 5.1 times clay's.
- Fists (MEASURED on round 24's stills, the light before this round's merge of main): clay edge 0.12 against gold 0.59, ratio 4.9: the same pattern as forehead and nose.
- Cheek to jaw: the least stamped region (ratio 2.7), and the one where clay itself has a long edge (the jaw's line).

## Upper lip: triangle orientation and face-normal continuity (MEASURED on the shipped mesh)

Own normal = from the triangle's winding. Shading normal = the normal stored at each corner. Seam = two points in one place whose shading normals differ by over 5 degrees. Regions are boxes by height and distance from the middle line (the script is `lipdiag25.py`, copied into the logs folder).

**Upper lip**

| | before (33c32fe9) | B (normals only) | C (planes) |
|---|---|---|---|
| triangles | 350 | 350 | 318 |
| facing backward (own normal x < 0) | 0 | 0 | 0 |
| wound against their shading normals | 0 | 0 | 0 |
| slivers under 0.01 mm2 | 6 | 6 | 0 |
| shading against own normal, median / p90 / max (deg) | 12.3 / 59.5 / 83.0 | 8.8 / 26.8 / 64.6 | 8.0 / 17.1 / 29.6 |
| own normals across shared edges, median / p90 / max (deg) | 7.4 / 31.8 / 81.8 | 7.4 / 31.8 / 81.8 | 6.3 / 21.8 / 39.4 |
| edges over 30 deg / over 60 deg | 52 / 6 | 52 / 6 | 9 / 0 |
| seam pairs over 5 deg (largest, deg) | 8 (169) | 9 (169) | 0 (0) |
| shading normal's turn along edges, median / p90 (deg per mm) | 2.04 / 8.56 | 1.75 / 7.76 | 1.81 / 5.16 |
| edge length, median (mm) | 6.4 | 6.4 | 6.19 |

**Lower lip**

| | before (33c32fe9) | B (normals only) | C (planes) |
|---|---|---|---|
| triangles | 122 | 122 | 100 |
| facing backward (own normal x < 0) | 0 | 0 | 0 |
| wound against their shading normals | 0 | 0 | 0 |
| slivers under 0.01 mm2 | 0 | 0 | 0 |
| shading against own normal, median / p90 / max (deg) | 7.2 / 23.6 / 39.0 | 7.2 / 23.6 / 39.0 | 6.2 / 16.8 / 31.9 |
| own normals across shared edges, median / p90 / max (deg) | 6.6 / 20.5 / 51.7 | 6.6 / 20.5 / 51.7 | 4.5 / 18.2 / 28.0 |
| edges over 30 deg / over 60 deg | 6 / 0 | 6 / 0 | 0 / 0 |
| seam pairs over 5 deg (largest, deg) | 0 (0) | 0 (0) | 0 (0) |
| shading normal's turn along edges, median / p90 (deg per mm) | 1.14 / 4.68 | 1.14 / 4.68 | 0.85 / 2.81 |
| edge length, median (mm) | 9.03 | 9.03 | 8.79 |

**Cheek to jaw**

| | before (33c32fe9) | B (normals only) | C (planes) |
|---|---|---|---|
| triangles | 277 | 277 | 275 |
| facing backward (own normal x < 0) | 2 | 2 | 2 |
| wound against their shading normals | 0 | 0 | 0 |
| slivers under 0.01 mm2 | 0 | 0 | 0 |
| shading against own normal, median / p90 / max (deg) | 5.5 / 11.6 / 98.4 | 5.5 / 11.6 / 86.8 | 4.7 / 11.6 / 87.1 |
| own normals across shared edges, median / p90 / max (deg) | 4.4 / 12.9 / 28.2 | 4.4 / 12.9 / 28.2 | 4.1 / 13.4 / 28.2 |
| edges over 30 deg / over 60 deg | 0 / 0 | 0 / 0 | 0 / 0 |
| seam pairs over 5 deg (largest, deg) | 0 (0) | 0 (0) | 0 (0) |
| shading normal's turn along edges, median / p90 (deg per mm) | 0.45 / 0.90 | 0.44 / 0.90 | 0.36 / 0.83 |
| edge length, median (mm) | 19.79 | 19.79 | 19.43 |

Middle line of the face: largest sideways part of a shading normal 0.1484 before, 0.1484 in B, 0.1484 in C (the two halves meet without a ridge).

Reading (MEASURED unless marked):
- The jagged split was not flipped triangles: in all three states no upper-lip triangle faces backward and none is wound against its shading normals.
- Before, the upper lip's shading normals stood up to 83 degrees off their own triangles (a tenth of the corners over 59 degrees), and 8 pairs of points in one place carried shading normals up to 169 degrees apart. Cause found in the script: the normals were summed over the triangle list from before the face was shaped (30,652 triangles then; 23,240 ship), and the points on the lips' line were given one forced normal. B mends the first and drops the second: a tenth over 27 degrees, 65 at the most; no point moves, so the own normals across edges are the same to the digit (31.8 at the 90th percentile, 81.8 at the most, 52 edges over 30 degrees). B is a change of shading only.
- C is a change of shape: own normals across shared edges fall to 21.8 at the 90th percentile and 39.4 at the most; edges over 30 degrees 52 to 9, over 60 degrees 6 to 0; the 6 slivers and the seam pairs are gone (the lips now meet in a shallow crease in place of a slot shut on a line).
- The triangle counts differ between the columns (350, 350, 318) because the region is a box by height and the lips' heights changed in C; the mesh's whole count is the same (58,096 in the first part as shipped).

## What moved (MEASURED, nearest point of the shape before, mm)

Before against B:
```
parts 6 6 points [46845, 2121, 3541, 248, 794, 158] [46845, 2121, 3541, 248, 794, 158]
middle line, nose (within 6 mm, height -0.09 to 0.03)      points     62  moved over 0.2 mm:     0  median 0.00  p99 0.00  max 0.00 mm
middle line, brow and forehead (0.03 to 0.14)              points     15  moved over 0.2 mm:     0  median 0.00  p99 0.00  max 0.00 mm
lips (within 45 mm, height -0.155 to -0.095)               points    639  moved over 0.2 mm:     0  median 0.00  p99 0.00  max 0.00 mm
cheeks and jaw (40 to 140 mm off the line, -0.21 to -0.03) points    667  moved over 0.2 mm:     0  median 0.00  p99 0.00  max 0.00 mm
eyes and brow (height 0.0 to 0.09, front)                  points   1400  moved over 0.2 mm:     0  median 0.00  p99 0.00  max 0.00 mm
neck (height -0.34 to -0.25)                               points    889  moved over 0.2 mm:     0  median 0.00  p99 0.00  max 0.00 mm
all below the neck (height under -0.34)                    points  22589  moved over 0.2 mm:     0  median 0.00  p99 0.00  max 0.00 mm
all of the first part                                      points  46845  moved over 0.2 mm:     0  median 0.00  p99 0.00  max 0.00 mm
part 1: points 2121, max 0.000 mm
part 2: points 3541, max 0.000 mm
part 3: points 248, max 0.000 mm
part 4: points 794, max 0.000 mm
part 5: points 158, max 0.000 mm
```
Before against C:
```
parts 6 6 points [46845, 2121, 3541, 248, 794, 158] [46845, 2121, 3541, 248, 794, 158]
middle line, nose (within 6 mm, height -0.09 to 0.03)      points     62  moved over 0.2 mm:     0  median 0.00  p99 0.00  max 0.00 mm
middle line, brow and forehead (0.03 to 0.14)              points     15  moved over 0.2 mm:     0  median 0.00  p99 0.00  max 0.00 mm
lips (within 45 mm, height -0.155 to -0.095)               points    639  moved over 0.2 mm:   606  median 1.89  p99 4.49  max 4.81 mm
cheeks and jaw (40 to 140 mm off the line, -0.21 to -0.03) points    667  moved over 0.2 mm:   653  median 3.03  p99 15.69  max 17.37 mm
eyes and brow (height 0.0 to 0.09, front)                  points   1383  moved over 0.2 mm:   383  median 0.08  p99 1.53  max 4.26 mm
neck (height -0.34 to -0.25)                               points    889  moved over 0.2 mm:     0  median 0.00  p99 0.04  max 0.04 mm
all below the neck (height under -0.34)                    points  22589  moved over 0.2 mm:     0  median 0.00  p99 0.00  max 0.01 mm
all of the first part                                      points  46845  moved over 0.2 mm:  2901  median 0.00  p99 3.40  max 17.37 mm
part 1: points 2121, max 0.000 mm
part 2: points 3541, max 0.008 mm
part 3: points 248, max 0.008 mm
part 4: points 794, max 0.008 mm
part 5: points 158, max 0.000 mm
```
```
width of the head and neck by height, from level cuts of the triangles (mm), and the frontmost point (m): before | C
-0.06   373.7 | 373.7   (+0.00 mm)   front -3.5417 | -3.5417
-0.08   362.5 | 362.5   (+0.00 mm)   front -3.5624 | -3.5624
-0.10   323.4 | 323.4   (+0.00 mm)   front -3.5548 | -3.5549
-0.12   299.1 | 299.1   (-0.00 mm)   front -3.5479 | -3.5448
-0.14   270.4 | 270.4   (-0.00 mm)   front -3.5530 | -3.5531
-0.16   254.2 | 254.2   (-0.00 mm)   front -3.5542 | -3.5543
-0.18   244.2 | 244.2   (-0.00 mm)   front -3.5545 | -3.5545
-0.20   244.5 | 244.5   (+0.00 mm)   front -3.5680 | -3.5680
-0.22   257.3 | 257.3   (+0.00 mm)   front -3.6311 | -3.6311
-0.24   281.7 | 281.7   (+0.00 mm)   front -3.6485 | -3.6485
-0.26   319.1 | 319.1   (-0.00 mm)   front -3.6591 | -3.6591
-0.28   689.0 | 689.0   (+0.00 mm)   front -3.5351 | -3.5351
-0.30   696.4 | 696.4   (+0.00 mm)   front -3.5252 | -3.5252
-0.32   683.1 | 683.1   (+0.00 mm)   front -3.5154 | -3.5154
```

## The cheek's turn (MEASURED sections of the smooth shape)

In plan (a level cut through the face), the skin's turn from straight ahead toward the side, every 10 mm from the middle line out to 150 mm; and one upright cut, by height. Full tables: `sec25_before.txt`, `sec25_C.txt` in the logs folder.
```
plan, height -0.06 (the nose's foot)
  at mm         0     10     20     30     40     50     60     70     80     90    100    110    120    130    140    150
  before turn deg     6.4   22.2   38.0   33.8   33.6   27.8    9.6    6.1   13.1   35.2   51.5   59.2   45.4   48.8   72.1   76.2
  C      turn deg     6.4   22.2   39.2   37.9   42.3   42.0   30.8   20.3   20.6   41.9   53.3   57.9   42.9   43.8   67.9   72.3
plan, height -0.10 (over the mouth)
  at mm         0     10     20     30     40     50     60     70     80     90    100    110    120    130    140    150
  before turn deg    -5.7    3.7   19.8   25.2   27.5   22.7    9.6    8.6   17.4   30.7   44.4   52.6   52.7   67.1   75.1   75.8
  C      turn deg    -5.6    5.2   23.3   30.0   32.8   32.6   24.5   22.5   29.8   39.2   48.1   52.8   48.2   60.9   72.5   74.5
plan, height -0.14 (under the mouth)
  at mm         0     10     20     30     40     50     60     70     80     90    100    110    120    130    140    150
  before turn deg     8.6   18.8   32.0   33.1   30.0   27.4   26.0   30.0   36.2   44.2   59.7   61.8   73.1   82.6    nan    nan
  C      turn deg     9.4   19.5   32.6   34.6   34.0   33.9   34.6   38.8   41.8   43.0   54.7   58.1   72.3   82.4    nan    nan
plan, height -0.17 (the chin)
  at mm         0     10     20     30     40     50     60     70     80     90    100    110    120    130    140    150
  before turn deg     8.6   20.0   31.1   41.3   44.4   37.9   32.2   38.8   54.8   71.6   78.4   81.5    nan    nan    nan    nan
  C      turn deg     8.7   20.4   32.0   43.2   47.2   41.2   34.3   38.6   53.3   70.8   78.2   81.5    nan    nan    nan    nan
upright cut 80 mm off the middle line
  at mm      -240   -230   -220   -210   -200   -190   -180   -170   -160   -150   -140   -130   -120   -110   -100    -90    -80    -70    -60
  before turn deg    23.9   21.3   19.7  -35.1  -60.6  -72.9  -72.3  -44.6  -31.6  -30.1  -22.8  -29.2  -25.0  -13.9  -13.0   86.9   -0.8  -87.0    2.8
  C      turn deg    24.0   21.4   19.7  -35.2  -60.4  -72.5  -71.4  -38.6  -21.6  -20.5  -16.5  -23.8  -20.3   -9.9   -7.0   86.8    2.8  -86.8    4.7
```
Reading (MEASURED): before, at the nose's foot and at the mouth's height the cheek lay nearly flat from 60 to 80 mm off the middle line (6 to 17 degrees) and then turned 12 degrees in each 10 mm: a plate with a rounded edge. In C the flat is 20 to 31 degrees at the nose's foot and 22 to 30 at the mouth's height, and the turn runs on more evenly to the side. By height the jaw's edge is not softer (see Open and UNKNOWN).

## The finish-only local trial (the 11:21 PM note; MEASURED unless marked)

Mesh frozen at 482707b3 (the installed step C), the head camera, the same lights, `left_1` unchanged. For each still the three installed maps were swapped for copies changed on the face only (a soft-edged region laid through the mesh's own UVs: under the chin to the top of the forehead, to 150 mm either side of the middle line, front of the head; paint texels left alone), the still was taken, and the files were put back. Nothing was installed. Script: `ftrial25.py`; numbers: `marks25.py`.

The face on the maps before the trial: 5682 triangles, 81571 texels of the 4096 sheet (66633 of them full metal). Roughness channel median 0.31, 5th to 95th percentile 0.22 to 0.50 (`left_1`'s floor is 0.32). Occlusion channel median 0.89, 5th percentile 0.58 (the shader's cavity term begins under 0.60, so it is near nothing on the face). Gold albedo luma 5th to 95th percentile 124 to 179 of 255 (the painted recess-brown). Normal map tilt median 1.6 degrees, 95th percentile 2.6.

```
between the brows (2640 pixels)
  state                              L* spread   edge  hard%   r clay   r gold  moved
  clay                             51.2   12.4   0.55   0.00     1.00                
  gold unchanged                   59.5   51.5   2.73   7.84     0.47                
  A all three off                  57.2   55.5   2.91   8.67     0.47     0.94  -0.08
  C cavity and recess-brown off    57.9   54.1   2.75   7.77     0.50     0.99  -0.01
  N normal relief off              58.9   51.5   2.73   7.80     0.48     0.96   0.00
  R roughness variation off        59.4   52.7   2.89   8.60     0.43     0.98  -0.07
  H45 roughness held at 0.45       59.1   39.4   1.69   0.38     0.64     0.83   0.48
  H roughness held at 0.60         53.9   24.4   0.97   0.00     0.70     0.51   0.81
  T default finish, whole statue   58.1   24.0   1.59   1.70     0.69     0.69   0.52
  K left_1 contrast 1 (for 1.75)   59.4   34.8   1.80   1.17     0.39     0.96   0.43
  M left_1 mirror fill 0.2 (for 0.68)   64.0   54.9   3.32  14.73     0.68     0.82  -0.27
along the nose (9834 pixels)
  state                              L* spread   edge  hard%   r clay   r gold  moved
  clay                             51.4   11.4   0.66   0.00     1.00                
  gold unchanged                   50.1   47.9   3.04  14.29     0.62                
  A all three off                  49.0   44.1   3.03  15.35     0.63     0.95   0.00
  C cavity and recess-brown off    49.5   42.9   2.98  14.00     0.63     0.98   0.03
  N normal relief off              49.6   48.2   3.01  14.15     0.63     0.98   0.01
  R roughness variation off        50.0   49.4   3.16  15.49     0.61     0.98  -0.05
  H45 roughness held at 0.45       51.1   40.5   2.10   3.35     0.69     0.89   0.39
  H roughness held at 0.60         48.9   27.6   1.27   0.17     0.60     0.59   0.74
  T default finish, whole statue   53.3   29.1   2.03   3.80     0.71     0.75   0.42
  K left_1 contrast 1 (for 1.75)   53.6   29.4   1.91   3.48     0.57     0.98   0.47
  M left_1 mirror fill 0.2 (for 0.68)   54.7   56.7   3.97  24.83     0.74     0.86  -0.39
under the mouth (6840 pixels)
  state                              L* spread   edge  hard%   r clay   r gold  moved
  clay                             56.7    7.6   0.27   0.00     1.00                
  gold unchanged                   70.9   40.4   1.88   2.60     0.51                
  A all three off                  71.0   43.2   1.80   2.44     0.63     0.89   0.05
  C cavity and recess-brown off    71.0   42.4   1.89   3.32     0.54     0.98  -0.01
  N normal relief off              70.9   41.1   1.78   1.96     0.60     0.89   0.06
  R roughness variation off        70.9   40.4   1.88   2.60     0.51     1.00   0.00
  H45 roughness held at 0.45       69.4   27.1   0.97   0.00     0.53     0.86   0.57
  H roughness held at 0.60         61.3   13.6   0.53   0.00     0.49     0.50   0.84
  T default finish, whole statue   64.0   16.6   0.82   0.00     0.56     0.76   0.66
  K left_1 contrast 1 (for 1.75)   66.9   31.5   1.36   0.23     0.49     0.94   0.32
  M left_1 mirror fill 0.2 (for 0.68)   77.7   36.4   1.75   3.01     0.56     0.89   0.08
forehead (8184 pixels)
  state                              L* spread   edge  hard%   r clay   r gold  moved
  clay                             53.1    9.9   0.26   0.00     1.00                
  gold unchanged                   60.7   40.4   1.71   5.29     0.89                
  A all three off                  57.8   44.1   1.66   4.74     0.92     0.94   0.03
  C cavity and recess-brown off    57.5   43.5   1.69   4.81     0.92     0.96   0.01
  N normal relief off              61.0   41.2   1.66   5.06     0.90     0.99   0.03
  R roughness variation off        60.6   40.5   1.72   5.29     0.88     1.00  -0.01
  H45 roughness held at 0.45       62.6   30.0   1.54   5.52     0.90     0.97   0.12
  H roughness held at 0.60         60.8   23.8   1.23   4.20     0.87     0.93   0.33
  T default finish, whole statue   59.5   16.4   0.74   1.72     0.91     0.95   0.67
  K left_1 contrast 1 (for 1.75)   59.4   25.6   1.09   2.25     0.86     0.99   0.43
  M left_1 mirror fill 0.2 (for 0.68)   69.1   37.0   1.71   5.57     0.93     0.97   0.00
lips (4896 pixels)
  state                              L* spread   edge  hard%   r clay   r gold  moved
  clay                             52.0   17.7   0.94   0.20     1.00                
  gold unchanged                   53.1   57.5   4.10  24.90     0.58                
  A all three off                  53.4   45.3   3.68  22.37     0.58     0.93   0.13
  C cavity and recess-brown off    53.5   45.3   3.69  22.26     0.56     0.94   0.13
  N normal relief off              53.0   57.7   4.08  25.25     0.59     0.99   0.01
  R roughness variation off        53.1   57.5   4.10  24.88     0.58     1.00   0.00
  H45 roughness held at 0.45       53.8   54.1   3.23  16.12     0.74     0.90   0.28
  H roughness held at 0.60         50.1   48.9   2.48   4.88     0.74     0.65   0.51
  T default finish, whole statue   54.1   36.0   2.67  12.07     0.78     0.83   0.45
  K left_1 contrast 1 (for 1.75)   55.3   36.2   2.63  10.36     0.54     0.99   0.47
  M left_1 mirror fill 0.2 (for 0.68)   57.4   66.9   4.91  30.21     0.73     0.91  -0.26
cheek to jaw (32736 pixels)
  state                              L* spread   edge  hard%   r clay   r gold  moved
  clay                             54.1   34.6   0.49   1.34     1.00                
  gold unchanged                   53.8   64.7   1.35   1.74     0.69                
  A all three off                  54.4   62.7   1.24   1.70     0.73     0.90   0.13
  C cavity and recess-brown off    54.4   62.0   1.33   1.86     0.69     0.96   0.02
  N normal relief off              53.8   65.3   1.27   1.69     0.73     0.93   0.09
  R roughness variation off        53.8   64.9   1.35   1.74     0.69     1.00   0.00
  H45 roughness held at 0.45       54.9   58.0   1.09   1.26     0.79     0.89   0.30
  H roughness held at 0.60         52.0   44.8   0.88   1.19     0.83     0.77   0.55
  T default finish, whole statue   53.1   44.0   0.82   1.13     0.91     0.83   0.62
  K left_1 contrast 1 (for 1.75)   55.4   54.2   1.00   1.32     0.90     0.92   0.41
  M left_1 mirror fill 0.2 (for 0.68)   55.7   66.9   1.36   1.53     0.51     0.85  -0.01
```

Reading (MEASURED unless marked), for the three marks named in the note: between the brows / along the nose / under the mouth.
- Which marks move with the finish: all three, and only with the roughness level. Held at 0.45 the face loses 0.48 / 0.39 / 0.57 of the gold's edge excess over clay; held at 0.60, 0.81 / 0.74 / 0.84. Hard edges (over 6 L* per pixel) go from 7.8 / 14.3 / 2.6 percent to 0.4 / 3.4 / 0.0 at 0.45 and 0.0 / 0.2 / 0.0 at 0.60.
- Which parts of the finish do not move them: the normal map's relief (0.00 / 0.01 / 0.06), the roughness map's variation (-0.07 / -0.05 / 0.00), the cavity term and the painted recess-brown (-0.01 / 0.03 / -0.01), and all three together (-0.08 / 0.00 / 0.05). With all three off the marks lie where they lay (edge maps r 0.94 / 0.95 / 0.89 against the unchanged gold). So the marks are not painted and not in the normal map.
- T, a diagnostic only (the whole statue under the shared default finish: contrast 1 for 1.75, mirror fill 0.2 for 0.68, knee ceiling 0.58 for 2.6, roughness floor 0.31 for 0.32): 0.52 / 0.42 / 0.66. `left_1`'s own values carry about half of the marks' strength.
- K and M, diagnostics only, `left_1` with one value changed on the whole statue: contrast 1 for 1.75 takes away 0.43 / 0.47 / 0.32; mirror fill 0.2 for 0.68 makes the marks stronger (-0.27 / -0.39 / 0.08; hard edges along the nose 14.3 to 24.8 percent). So within `left_1` it is the contrast that steepens the marks, and the mirror fill of 0.68 already softens them. The knee alone, and a mirror fill above 0.68, were not tried.
- Which marks remain in clay: faint ones in the same places. Clay's edge strength is 0.55 / 0.66 / 0.27 with no hard pixel in any of the three; the unchanged gold's is 2.73 / 3.04 / 1.88 (5.0, 4.6 and 7.0 times). At 0.60 what is left in gold (0.97 / 1.27 / 0.53) lies more where clay's lies (r with clay 0.70 / 0.60 / 0.49, against 0.47 / 0.62 / 0.51 unchanged).
- The lips: recess-brown off takes 0.13, roughness at 0.45 takes 0.28, at 0.60 takes 0.51; hard edges 24.9 percent to 16.1 and 4.9. The gold's finer teeth along the parting are mostly reflection, a little paint.
- The forehead moves least with roughness (0.12 at 0.45, 0.33 at 0.60) and most under the default finish (0.67): there the mark is `left_1`'s contrast on a broad highlight, not a small turn.
- Cause, as far as this shows: smooth gold (roughness 0.31 on the face) mirrors the gallery's lights, and `left_1`'s contrast steepens it; a turn of a few degrees that clay shades softly becomes a hard-edged highlight. The mesh under two of the marks does turn more sharply than the cheek or forehead, as a brow and a nose must (own normals across shared edges, 90th percentile: 31 degrees between the brows, 28 along the nose, 17 under the mouth, against 9 on the cheek and 20 on the forehead; table below), and its triangles are large (edges of 9 to 12 mm, 24 mm on the forehead). Whether a finer mesh there would also soften the gold's marks was not tried.
- STATED, from my own unmarked crops: at 0.45 the face reads as satin gold and still belongs to the body; at 0.60 it reads duller than the neck and crown, like brass. In both the trial's own border shows under the chin and at the temples, because only the face was changed: an installed form would have to carry the level over the neck and head or fade wider. Left after 0.60: small dark ticks at the mouth's corners and at one outer eye corner, and the lids' lines; those are shape or shading, not finish.
- The next decision this isolates: by this trial the three marks answer to the finish, and moving points is not what they ask for first. They call for a choice of roughness level on the face (by my maps, the gold's base colour untouched) and, apart from that, of `left_1`'s contrast (which is the statue's whole look, and which this round was told not to change globally). Nothing of either was installed; `left_1` is unchanged.

The shape under each mark, from the shipped mesh (`creases25.py`):
```
region             triangles | own normals across edges, deg: median p90 max | over 20 deg | shading turn, deg/mm: median p90 | edge mm median
between the brows         62 |   13.2   31.2   50.1 |   22 of    80 |  1.37  2.68 |  11.0
along the nose           400 |    6.5   27.7  117.7 |  107 of   535 |  1.23  4.12 |   9.1
under the mouth          150 |    3.8   16.6   76.2 |    9 of   194 |  0.57  1.73 |  11.6
forehead                  44 |    7.1   19.6   29.0 |    4 of    43 |  0.47  0.91 |  23.7
lips                     350 |    6.4   22.2   50.9 |   63 of   466 |  1.53  5.16 |   6.4
cheek to jaw             374 |    3.6    8.8   25.1 |    6 of   501 |  0.38  0.95 |  16.9
```

## Tried and not kept

- A fall under the jaw's line that begins 14 mm above the line (reach 55 mm, and again with the old reach of 30 mm): MEASURED it moved the neck by up to 3.7 mm (31 mm in the second form) and the shoulders under the collar by up to 13.8 mm, and the collar's parts by up to 1.2 mm. The round allows no change to the neck or costume, so it is off (`JAW25`, only with `K1_JAW25` set). Two more forms that let the cheeks' fall-back run on below the jaw's line moved the same points by the same amounts and were not kept either.
- Smaller steps on the cheek, in plan at height -0.10, the skin's turn at 60 and 70 mm off the middle line (9.6 and 8.6 degrees before), MEASURED: a 7 mm swell alone 12.3 and 11.0; with a fall-back of 8 mm 18.4 and 17.4; a 4 mm swell with 10 mm 20.7 and 19.1; a 4 mm swell with 15 mm 24.5 and 22.5, which stands.
- A cheek swell whose wider reach ran over the middle line moved the nose's line forward by 0.6 mm (and by 1.0 to 1.3 mm backward when cut off there). The old swell now stands within 12 mm of the middle line, and the nose's line does not move (0.00 mm).
- A longer fade of the fall-back above the jaw's line (90 mm and 120 mm in place of 45 mm): MEASURED the jaw's edge at 80 mm off the middle changed by 3 degrees only; not worth a second render.
- A full new mesh for the mouth was considered and not made: after the normals were mended the lips' own triangles carry the parting.
- A test of whether the gold's marks lie on the mesh's own triangle edges (`facets25.py`, the head's 5,012 front triangles laid into the still by code, nothing drawn): not telling. The triangles are so close in the picture that 93 to 100 percent of each mark's box lies within 2 pixels of an edge; only the forehead leaves room (65 percent of the area, 93 percent of the gold's hard pixels). No claim is built on it.
- Finish trial orders: normal relief alone and roughness variation alone were stopped once before their build to run the roughness level and the default finish first, and were run after; logged in `budget_r25y.log`.

## Render budget (each film still counted before it was started)

Rule used: free disk less 100 MB for each still must stay over a 1,500 MB reserve, or the session is not started; a watcher stops the job under 1,000 MB. One render job at a time.
```
22:41:47 clay started (head,head34,headside,front): free 2042 MB, peak allowed 100 MB x 4 stills, left at the worst 1642 MB (reserve 1500 MB)
22:48:53 clay ended: free 2031 MB
22:48:53 gold started (head,head34,headside,front): free 2031 MB, peak allowed 100 MB x 4 stills, left at the worst 1631 MB (reserve 1500 MB)
22:56:20 gold ended: free 1977 MB
22:57:54 clay started (head,head34,headside): free 1973 MB, peak allowed 100 MB x 3 stills, left at the worst 1673 MB (reserve 1500 MB)
23:04:36 clay ended: free 1942 MB
23:04:36 gold started (head,head34,headside): free 1942 MB, peak allowed 100 MB x 3 stills, left at the worst 1642 MB (reserve 1500 MB)
23:10:30 gold ended: free 1919 MB
23:12:06 clay started (head,head34,headside,front): free 1904 MB, peak allowed 100 MB x 4 stills, left at the worst 1504 MB (reserve 1500 MB)
23:19:25 clay ended: free 1882 MB
23:19:25 gold NOT STARTED: free 1882 MB, peak 100 MB x 4 stills, reserve 1500 MB
23:19:48 gold started (head,head34,front): free 1882 MB, peak allowed 100 MB x 3 stills, left at the worst 1582 MB (reserve 1500 MB)
23:24:25 gold ended: free 1859 MB
23:46:12 gold started (headside): free 1740 MB, peak allowed 100 MB x 1 stills, left at the worst 1640 MB (reserve 1500 MB)
23:49:53 gold ended: free 1735 MB
23:25:02 A started (head): free 1850 MB, peak allowed 100 MB x 1 still, left at the worst 1750 MB (reserve 1500 MB)
23:27:28 A ended: free 1825 MB
23:27:28 C started (head): free 1825 MB, peak allowed 100 MB x 1 still, left at the worst 1725 MB (reserve 1500 MB)
23:29:51 C ended: free 1811 MB
23:29:51 N started (head): free 1811 MB, peak allowed 100 MB x 1 still, left at the worst 1711 MB (reserve 1500 MB)
23:29:53 N stopped by me before its build (order changed: H and T first); my files put back, git status clean
23:29:57 H started (head): free 2191 MB, peak allowed 100 MB x 1 still, left at the worst 2091 MB (reserve 1500 MB)
23:32:42 H ended: free 1798 MB
23:32:42 T started (head): free 1798 MB, peak allowed 100 MB x 1 still, left at the worst 1698 MB (reserve 1500 MB)
23:34:59 T ended: free 1790 MB
23:34:59 N started (head): free 1790 MB, peak allowed 100 MB x 1 still, left at the worst 1690 MB (reserve 1500 MB)
23:37:15 N ended: free 1786 MB
23:37:15 R started (head): free 1786 MB, peak allowed 100 MB x 1 still, left at the worst 1686 MB (reserve 1500 MB)
23:39:38 R ended: free 1773 MB
23:39:42 H45 started (head,head34): free 1773 MB, peak allowed 100 MB x 2 stills, left at the worst 1573 MB (reserve 1500 MB)
23:43:12 H45 ended: free 1755 MB
23:43:42 H45 started (front): free 1754 MB, peak allowed 100 MB x 1 stills, left at the worst 1654 MB (reserve 1500 MB)
23:46:09 H45 ended: free 1740 MB
23:55:13 K started (head): free 1729 MB, peak allowed 100 MB x 1 stills, left at the worst 1629 MB (reserve 1500 MB)
23:57:30 K ended: free 1725 MB
23:57:30 M started (head): free 1725 MB, peak allowed 100 MB x 1 stills, left at the worst 1625 MB (reserve 1500 MB)
23:59:45 M ended: free 1721 MB
```
MEASURED: 33 film stills this round (2720x1530, 138 MB together), 56 MB of trial maps kept under `out/work/` (not in git), one render job at a time. The watchers' lowest reading of free disk in any session was 1,715 MB (the reserve is 1,500 MB; the self-stop at 1,000 MB was never reached). Once the guard refused a session: four gold stills of step C at once would have left 1,482 MB at the worst by the rule, 18 MB under the reserve; they were run as three and, later, one, each counted again. Nothing was removed to make room: no original, scene, earlier take or still.

## Proof pictures (native, unmarked; branch `agent/king1-proofs-round25`, pictures only, never merged)

Ref `agent/king1-proofs-round25` = `0c9759e858fbcbe307a6a20bd01a8b9e22b27cb1` (also the tip of `agent/king1-proofs`). Each line: path, bytes, sha256 read back from git at that commit, and what the four strips are (each 680 native columns of a 2720x1530 film still, full height, no scaling, no marks).

```
proofs/king1/round25/k1_r25_AB_head_clay_gold.png  1525103 bytes  680b6a4754e6c0b3479acdb7e4360cf20c63dd040e53e4b16cf3ecd87d5f60ad
proofs/king1/round25/k1_r25_AC_front_clay_gold.png  1864804 bytes  5a2705a5f9133471635d8263f2d775fe36ce04ef11a24fd5f9754ad757b20974
proofs/king1/round25/k1_r25_AC_head34_clay_gold.png  1981019 bytes  66ee6aa086db1c58e488509edc6f1c1273a88b272298a40f4117e0eada1db9cd
proofs/king1/round25/k1_r25_AC_head_clay_gold.png  1960135 bytes  1517899637c0a2b5884d41b232ea3a4370f0ea46efed166cbe74f74d946f60c7
proofs/king1/round25/k1_r25_AC_headside_clay_gold.png  1960149 bytes  a6d7dcf8c1f65ba466360ecd168c4ae915b207cfacb812766959bac9a31d9087
proofs/king1/round25/k1_r25_before_clay_head.png  3431827 bytes  c2cb13382decfe0ae255b6423fdd2abf4669ea7c361a901a044852340d7a5688
proofs/king1/round25/k1_r25_before_gold_head.png  4213747 bytes  31a0b8adc18b4dd926e3dcfcce83d7ba1abee55b2ba10e79cc8e480702242ebd
proofs/king1/round25/k1_r25_finish_front_clay_before_gold_H45.png  1828121 bytes  ae13595b7e73dea54ad2b4baaaaae979cc22a840f7ee8e9ae99b486c3fdd76ab
proofs/king1/round25/k1_r25_finish_head34_clay_before_gold_H45.png  1978913 bytes  ae794e0f74ab66fd3fd711438ac4886baca85775cb2281909b2a90074bb809f4
proofs/king1/round25/k1_r25_finish_head_clay_gold_A_H.png  1798084 bytes  a80ee7d97b1b278c694cc9aee9cdf2bc4510d8cdb48c8efe8150af4795e908cc
proofs/king1/round25/k1_r25_finish_head_gold_H45_H_T.png  2149107 bytes  f95016add41c1f29c116f58862a9f64339f261da61fc1f24fc3b3633ff4a8f8a
proofs/king1/round25/k1_r25_finish_head_gold_K_M_T.png  3237363 bytes  0d5f2c3fcf9f9f58eacdc712fed6ec465a6f7afe29b6e3dfa0e147c8070fc94e
```
- `k1_r25_before_clay_head.png`, `k1_r25_before_gold_head.png`: whole native stills, head, before (the files of 33c32fe9).
- `k1_r25_AB_head_clay_gold.png`: head; clay before, clay B, gold before, gold B.
- `k1_r25_AC_head_clay_gold.png`, `k1_r25_AC_head34_clay_gold.png`, `k1_r25_AC_headside_clay_gold.png`, `k1_r25_AC_front_clay_gold.png`: front of the head, three-quarter, profile, full bay; clay before, clay C, gold before, gold C.
- `k1_r25_finish_head_clay_gold_A_H.png`: head, mesh C; clay, gold unchanged, A (face normal relief, roughness variation, cavity and recess-brown off), H (face roughness held at 0.60).
- `k1_r25_finish_head_gold_H45_H_T.png`: head, mesh C; gold unchanged, face roughness held at 0.45, at 0.60, T (whole statue under the default finish; diagnostic).
- `k1_r25_finish_head_gold_K_M_T.png`: head, mesh C, diagnostics on the whole statue; gold unchanged, `left_1` with contrast 1, `left_1` with mirror fill 0.2, the default finish.
- `k1_r25_finish_head34_clay_before_gold_H45.png`, `k1_r25_finish_front_clay_before_gold_H45.png`: three-quarter and full bay; clay C, gold before, gold C unchanged, face roughness held at 0.45.
The trial pictures show states that are not installed. No picture carries a grid, cell, number, ruler or line.

## Gates

Run at f889a9d3 on the installed files (step C; the finish trial left nothing behind: `git status` clean before each), after the last local-trial still, nothing else running. The two `left_1` diagnostics (K, M) were rendered after the gates and put back; `git status` was clean after them, so the gated files are the files at the tip. Logs in `reports/king1/round25-logs/`.

| gate | result (MEASURED) | log |
|---|---|---|
| `npm run typecheck` | exit 0 | gate_r25_typecheck.log |
| `npm run dist-check` | "dist-check: PASS", exit 0 | gate_r25_distcheck.log |
| `npx vitest run tools/still-fresh.test.mjs`, alone, 11:50 PM | 1 passed, 207 s | gate_r25_stillfresh_alone.log |

- The whole test suite was not run this round (UNKNOWN for this round; in round 24 it failed in two places not mine to change, see `round24-details.md`).
- No file imports `bpy`; no `__pycache__`, `.blend` or intermediate is committed; `left_1` is the only thing of mine in `surface.ts` and it was not changed this round.

## `left_1` (unchanged this round)

exposure 0.94, contrast 1.75, roughnessFloor 0.32, mirrorFill 0.68, kneeStart 0.33, kneeCeiling 2.6, cavityFloor 0.6, grainRoughness 0.02, grainColour 0.02, paintContrast 0.

## Open and UNKNOWN

- Which part of the finish stamps the planes: answered for the face by the finish-only local trial above (roughness level; and, within `left_1`, the contrast; the knee alone and a mirror fill above 0.68 are UNKNOWN). Not tried: the fists (no finish trial there), and a level between 0.32 and 0.45.
- The trial changed the face only, and only for single stills. How a duller face reads in the film's moving camera and against the other kings is UNKNOWN; the full-bay still at 0.45 is one view.
- Whether the faint clay marks (edge 0.55 / 0.66 / 0.27, no hard pixel) would still read in gold after a finish choice is UNKNOWN until one is installed; at 0.60 the gold's edges there are 0.97 / 1.27 / 0.53.
- Whether a finer mesh between the brows and along the nose (triangle edges of 9 to 12 mm now) would soften the gold's marks without any finish change: UNKNOWN, not tried; the note asked for the finish to be told apart before points are moved.
- The jaw's edge by height (upright cut 80 mm off the middle line): the skin turns 50 degrees within 20 mm in C against 41 before. The cheeks now fall back sooner, but the under side of the jaw could not be moved without moving the neck, so the edge under the cheek is not softer, and by this number a little harder. MEASURED.
- The lips against T-D: the parting is closed and soft, but the upper lip reads thinner than T-D's and the corners run long. STATED, from smooth-grey looks of my own; not measured against the sheet this round.
- Fists: measured only on round 24's stills (the light before this round's merge of main); no fist picture was rendered this round and the hands were not touched.
