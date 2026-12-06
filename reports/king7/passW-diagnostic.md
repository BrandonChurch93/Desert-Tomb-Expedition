# King 7, pass W: the jagged inner eyelid of clay take V21, located by face index (diagnostic only)

State: **in work**; rows stay `stand-in`. No sculpt was made, no clay picture, no render, no bake, no finish, no film. Nothing was
changed or deleted. Written 22:36 MST, Dec 5 2026.

## What was read (MEASURED)

- The shaped meshes that the clay step saved in pass U and pass V, read with numpy only:
  `out/work/king7_J/U18_verts.npz` sha256 `5656f6fb29a78375e1c671af49735a22092c2a0e3109d32f81149f37ef10246c`,
  `out/work/king7_J/V21_verts.npz` sha256 `39ea5120bb48498db308377f79870872224221b10d73597d1db7ce7699f14148`
  (106 541 vertices and 210 264 triangles each; the same vertex numbers in both; the triangle lists differ).
- The U18 starting scene `out/work/king7_U/king7_U18.blend` (sha256 `ad2d1c2e…ab1a1f`, 6 467 752 B, unchanged), opened twice
  through the gate by one read-only Blender job each (22:33:08, 3 s, and 22:33:36, 1 s; nothing saved, no picture; the first run
  stopped on an error of my script after its first lines, the second ran through). The gate read 420 MiB free, 20 above its floor.
- Tools (pushed with this report, `rule16/passW/`): `eyelidW.py`, `eyelid_facesW.py`, `eyelid_rimW.py`, `eyelid_islandsW.py`,
  `scene_piecesW.py`; their full outputs: `xeyelid_U18*.txt`, `xeyelid_V21*.txt`, `xscene_pieces_U18.txt`.

## How a face is named

"tri" is the row in the triangle list `f` of the take's `_verts.npz` (Blender's loop triangles of the shaped mesh as `clay.py`
saved them); "verts" are its three vertex numbers in the shaped mesh. The polygon number in a Blender scene is UNKNOWN: V21's
shaped scene no longer exists, and the U18 starting scene has other numbers (22 883 vertices; the figure is subdivided when it is
shaped). Vertex numbers below 22 883 are the same vertices in both (the small pieces below carry the same first numbers in the
scene and in the shaped mesh), so a face can be found again by its vertex triple after the same shaping.

## The measure

The eye is sampled every 0.175 mm with parallel rays as three clay cameras see it: front (view G), three-quarter (view q, 45
degrees, from the minus y side) and profile (view p, from the minus y side). Every face of the head at that height can hide
another. At each sample above the eye's middle height (0.8755 H) the front-most face is kept. A sample is "back-showing" when that
face shows its back to the viewer. Thirds are thirds of the eye's breadth from the nose outward. 1 thousandth of H is 3.5 mm.
"minus y eye" is the eye on the side the hall's look view stands on (the near eye in views q and p).

## Result 1: the eye is three unjoined pieces with open rims (MEASURED)

| piece at each eye | in the U18 scene | in the shaped mesh | open rim | size |
|---|---|---|---|---|
| skin (head and trunk) | 8 686 vertices, numbers 31 to 9550 | 26 587 vertices | closed loop of 49 edges round each eye opening | whole head |
| small piece A, almond-sized | 638 vertices, numbers 9552 to 10667 (plus y), 10672 to 11789 (minus y); polygons 1 174 | 697 vertices, 1 292 triangles | closed loop of 100 edges | 87 mm broad, 41 mm tall, 39 mm deep |
| small piece B, ball-sized | 213 vertices, numbers 1092 to 4370 (plus y), 5852 to 9078 (minus y); polygons 364 | 267 / 266 vertices, 472 / 470 triangles | closed loop of 60 edges | 77 mm broad, 57 mm tall, 58 mm deep |

All three lie in material slot 0 (`king7_gold`); the scene has no vertex groups and no modifiers, so the pieces carry no names.
The figure is 118 connected pieces in all. No edge near the eyes belongs to more than two faces.
STATED (from the build script's own comments, `build_king7.py` lines 923 to 928 and 1069 to 1073): the eyes are "lidded balls set
in the openings", "one carved almond set into the socket", and "faces of the eyes that are never seen" are taken out after
shaping. That is where the open rims come from. Which of A and B the script calls ball and which almond: read from the sizes
only, not from a name.

V21's shaping moved the three rims toward one depth: the rims lay 15.2 to 35.3 thousandths of H behind the nose tip in U18 and
lie 21.0 to 31.3 in V21; rim vertices moved up to 35.7 mm (median 8.8 mm on A, 16.1 on B, 12.9 on the skin).

## Result 2: where the back-showing faces are (MEASURED)

Back-showing area above the eye's middle height, mm² (samples x 0.0306 mm²):

| view, eye | third | U18 | V21 | V21: the faces (tri) | piece | first face turned to the viewer behind them |
|---|---|---|---|---|---|---|
| front, plus y | inner | 0 | 0.4 | 1135 | B | 0.6 mm |
| front, plus y | middle | 0 | 0.8 | 1078, 22628 | B | 0.0 mm |
| front, plus y | outer | 0.3 | 0.2 | 32440, 32344, 32408 | A | 1.3 mm |
| front, minus y | inner | 0 | 0.5 | 27671 | B | 0.6 mm |
| front, minus y | middle | 0 | 4.5 | 27614, 6040, 6045, 27587, 27583, 6009, 6013, 6059 | B | 0.1 mm |
| front, minus y | outer | 0.2 | 0.2 | 11952, 11920, 33530, 33562 | A | 1.1 mm |
| three-quarter, minus y | **inner** | 0 | **27.4** | 27667, 6093, 27671, 27669, 6095, 6097, 27685, 6107, 6073, 27681, 27647 | B | 2.3 mm (largest 3.9) |
| three-quarter, minus y | middle | 0 | 4.5 | 27653, 27614, 6040, 6045, 27587, 27663, 27583, 6079, 6009, 6013 | B | 0.2 mm |
| three-quarter, minus y | outer | 10.4 | 1.6 | 33237, 33271, 11632, 33272, 11920, 11952, 33562, 11888 | A | 1.9 mm |
| three-quarter, plus y | middle | 0 | 0.6 | 1078, 22628 | B | 0.0 mm |
| three-quarter, plus y | outer | 0 | 2.0 | 10728, 32280, 10696, 10760, 32248, 32312, 32216, 10664, 10632, 32344, 32184 | A | none behind them in the sampled window |
| profile, minus y | **inner** | 0 | **24.8** | 5911, 5925, 27505, 5944, 27492, 5906, 6036, 27611, 27497, 27522, 5916, 27510, 5930, 26602, 27534 | B (26602: skin) | 9.1 mm (largest 115: nothing close behind) |
| profile, minus y | middle | 0 | 1.3 | 27569, 27557, 5939, 5981, 6013, 27537, 5956, 6009, 27518, 27533, 27587 | B | 0.9 mm |
| profile, minus y | outer | 14.7 | 3.3 | 33237, 33271, 11632, 33272, 11791, 11952, 33433, 11920, 33562, 11888, 27508, 33305, 33306, 33401, 33465 | A (27508: B) | 2.8 mm (largest 246) |

Every face with its three vertex numbers, place, area, how far V21 moved it and what it was in U18: `rule16/passW/xeyelid_V21_faces.txt`
(U18's: `xeyelid_U18_faces.txt`).

- Of V21's 103 namings of a back-showing face (a face named in two views counts twice), 61 lie in piece B (2 109 of 2 358
  samples, 89 %), 40 in piece A (239 samples), 2 in the skin (10 samples).
- The largest patch is at the **inner third of the minus y eye**: 27.4 mm² in the three-quarter view and 24.8 mm² in profile, on
  11 and 15 faces. The 11 are all of piece B, vertex numbers 6070 to 6102 and 8894 to 9077; every one showed its back to that
  view in U18 as well, where none was the front-most face; V21 moved their vertices 13.9 to 22.4 mm. Of the 15, 14 are of piece
  B (vertex numbers 5886 to 6048) and one is skin (tri 26602).
- In the front view the same piece shows along the upper lid's middle third (4.5 mm² on the minus y eye, 0.8 mm² on the plus y
  eye: the two eyes are not alike), lying 0.0 to 0.2 mm in front of the first face turned to the viewer.
- Profile, plus y eye (the far eye, nearly all hidden): 2 samples on one skin face (tri 677).
- U18 had its own back-showing patch, at the **outer** third of the minus y eye in three-quarter (10.4 mm²) and profile
  (14.7 mm²), on faces of piece A (tri 206098, 11696, 206102, 201875, …). V21 made that one smaller (1.6 and 3.3 mm²).
- The step from lid to eye plane in the front view (V21): its height runs 0.8760 to 0.8838 H across the inner third (27 mm of
  rise over 29 mm of breadth, roughness 3.0 mm against 0.2 mm in the middle third), with one tooth of 3.5 to 3.7 mm on one face
  of piece B at each eye (tri 22526 plus y, 27492 minus y; vertices moved 17 to 25 mm). U18 has no such step to measure (its
  largest depth step is 0.1 to 0.3 thousandths of H), so the two takes cannot be compared on this line.

## What follows from the numbers (my reading, not a measure)

- The ragged edge is not in the skin's lid. It is the rim and the far wall of the separate ball-sized piece B, which V21 pressed
  forward (among V21's eye lines `K7_V_EYE_BAG=1` is the one that brings every eye vertex lying deep behind the front-most surface
  up to 0.0003 H behind it; which line moved which face was not separated).
  Faces that look away from the viewer now lie a fraction of a millimetre behind the lids, and they show wherever the three
  unjoined rims (49, 60 and 100 edges, which share no vertex) do not cover one another.
- Deforming the lids further cannot close that: the three rims have different edge counts and will not meet by a smooth move.
- What the measure cannot show: how any of this reads in gold; whether the dark spot seen in U18's profile picture is the outer
  patch measured here (the numbers say U18's patch is at the outer third; the picture reading in pass V said "dark ragged spot
  in profile", place not measured then); which side is the king's left.

## Proposals for after V21's gold proof (nothing done)

1. Leave the faces of piece B that look away from the front out of the pressing (or take them out with the "never seen" faces),
   by the vertex numbers above; shape and lids unchanged. One clay take, compared with V21 by the same measure.
2. Or join the three rims into one surface before shaping (a build change, larger).
3. Keep `eyelidW.py` as a gate for any later eye take: back-showing area per third in three views, against V21's table.
