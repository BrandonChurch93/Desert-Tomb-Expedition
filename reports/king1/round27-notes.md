# King 1, round 27 — notes (trial only; nothing installed, no acceptance asked)

All times Mountain Time, Sunday December 6. Brief received 12:54 AM, limit 2:54 AM.

## What is being tried
A separate shape trial of the lower lip's roll and the lip-to-chin groove on the built MPFB-based glb (`pipeline/kings/king1/lipchin_king1.py <glb in> <glb out>`), written under `out/work/king1/shape27/` (ignored by git). The installed glb, the gold, the lights and `left_1` stay as round 26 left them.

States compared: **C** untouched (installed), **S** shape alone, **SS** shape + the local satin 0.45 sheet (made by `satin_king1.py` on the trial glb).

## Where the stripe comes from (MEASURED on the installed mesh, middle line)
Rows of the mesh under the parting (height y, front x, shading normal's pitch): -0.1150 parting; -0.1155 +55.1 deg; -0.1191 +33.9; -0.1238 -17.6; -0.1327 -29.2; -0.1442 -14.4 (groove); -0.1552 +5.5 (chin).
Between the rows at -0.1191 and -0.1238 the normal turns 51.5 deg in 4.7 mm (11.0 deg per mm); the next steps turn 1 to 4 deg per mm. The two folds there are 45 and 39 deg (largest edge 47.3 deg). The light rim measured in round 26 (height -0.1188 clay, -0.1206 gold) lies on this turn: the lower lip's top rim, not the groove above the chin.

## The trial (MEASURED by the script; logs `round27-logs/shape_S.json`, first field `shape_S0_first_field.json`)
Two fields were built. The first (S0) had full strength within 14 mm of the middle line and none beyond 36 mm. MEASURED on round 26's gallery still: the gallery camera's brightest stripe under the mouth lies 30 mm off the middle line on the near side (height -0.124 to -0.139), where S0 had 0.18 of its strength. So S0 was stopped after two stills (kept as `k1_r27_S0_head`, `k1_r27_S0_head34`) and the field widened: **S = full strength within 30 mm, none beyond 41 mm** (the mouth's corners lie at 43 mm).

S, against the installed mesh:
- 75 places (152 points of 14,279 in the skin) moved; largest move 1.62 mm, mean 0.76 mm.
- Largest fold under the parting 47.3 -> 28.8 deg; edges over 40 deg 4 -> 0, over 30 deg 6 -> 0, over 20 deg 23 -> 11.
- By distance off the middle line (largest fold; steepest turn of the shading normal along an edge, deg per mm): 0-8 mm 46.3 -> 28.8, 10.8 -> 6.5; 8-16 mm 47.3 -> 26.7, 5.1 -> 3.8; 16-24 mm 34.5 -> 18.7, 5.8 -> 3.2; 24-32 mm 23.3 -> 13.5, 6.0 -> 4.6; 32-40 mm 26.1 -> 19.7, 7.1 -> 6.0; 40-48 mm 17.5 -> 16.5, 4.1 -> 3.8.
- Middle line after: -0.1163 +46.5; -0.1196 +24.5; -0.1244 -6.9; -0.1330 -25.7; -0.1444 -19.4; -0.1551 +4.1. The lip's front stands 0.9 mm further back (x -3.5452, was -3.5443); below its crest the lip is up to 1.6 mm fuller.
- The parting's own points did not move; the upper lip, chin point and the mouth's inner pocket did not move.
- Other five pieces (eyes, crown and the rest) equal array for array; triangles 58,096 and both UV sets equal; the file's JSON equal but for bounds. 190 shading normals re-made (the method reproduces the stored ones to 0.05 deg before the move); tangents squared to them.
- Trial glb S sha256 `2f8d56f29c54f3c0d50548de269fdb253f5302f326681d360898f569f74a6fb8` (S0: `270e2952cff94f102170163a97962938f17e1b297f3be51118e47fd2e43a540a`). Satin 0.45 sheet made on S: orm sha256 `a4db8c222918c997aa6635ec0ee60065660b117b8a889bfa4d8ee890754d453e`.

## What the head camera shows (MEASURED, middle column, straight ahead, L*)
Gold, untouched: a dark band over the upper lip (L* 18-30), a light rim on the upper lip's lower edge (73.8 at height -0.111), the dark parting (28), then a step up onto the lower lip's crest (38.8 -> 73.8 in 4 rows of 0.9 mm). Clay at the same rows: 54, 41, 55.
S0: that step runs 40.2 -> 78.0 over 6 rows and the light band on the lip is about 7 mm tall (was 4.5): wider and softer, not gone.
The rim ABOVE the parting (the upper lip's lower edge) is outside this round's brief and is not touched.

## Disk
Free 1,650 MB at the start (after `git prune-packed`). Twenty film stills at 15 MB a still (round 26 measured 11 to 15) do not fit over round 26's 1,500 MB reserve, so this round's reserve is 1,300 MB (watcher stop at 1,000 MB). Log: `round27-logs/budget_r27.log`.
