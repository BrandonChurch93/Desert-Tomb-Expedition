# King 1, round 26: working notes (Mountain Time, Sunday December 6)

Brief received 12:01 AM; limit 2:01 AM. Rows stay `stand-in`. Each claim is marked MEASURED, STATED or UNKNOWN.

## 12:03 AM: merge, and the original drawn anew

- MEASURED: `origin/main` merged (no rebase), merge commit `3fb56ef3`; none of King 1's own files differ from before the merge. The glb is `314eb5e4…c30a` as round 25's C left it.
- MEASURED: main changed the gallery's shared architecture, so the "original" of this round is drawn anew after the merge on the fixed cameras (stills `k1_r26o_*`): the head still differs from round 25's in 11.0% of its pixels (mean 0.065 of 255, largest 53). Round 25's stills are kept and not mixed into this round's comparisons.
- Budget, STATED before starting: free 1,713 MB, reserve 1,500 MB, 40 MB allowed a still (round 25 measured at most about 25 MB a still, build included), four stills a session, left at the worst 1,553 MB.

## 12:07 AM: the selective satin candidate (finish only; the frozen C mesh is read, never written)

`pipeline/kings/king1/satin_king1.py` (no `bpy`): on the roughness sheet, ONE channel (G, roughness) is lifted on four soft-edged places of the head's own skin, by (0.45 less the face's own median 0.31) = 36 of 255 at the most, fading to nothing over 25 to 45 mm; the map's own wear and pits ride on top unchanged (the level is lifted, not held flat).

- MEASURED (`round26-logs/satin_S45_log.json`): 37,981 texels changed, all in channel G (R 0, B 0), largest change 36; texels changed on any other part of the statue 0 (crown leaves, crown band, collar, armour, robe and stripes are other pieces; every texel another triangle lies on is blocked); not-metal texels inside the places (painted inlays, eye paint) left alone: 121; albedo and normal sheets byte for byte the same; glb sha256 the same before and after.
- Roughness, median before to after: temples 0.30 to 0.43, nose bridge 0.37 to 0.49, lips 0.29 to 0.42, chin 0.29 to 0.43.
- `left_1` is not changed: exposure 0.94, contrast 1.75, roughnessFloor 0.32, mirrorFill 0.68, kneeStart 0.33, kneeCeiling 2.6, cavityFloor 0.6, grainRoughness 0.02, grainColour 0.02, paintContrast 0.
- Not installed yet: the candidate's sheet lies in `out/work/king1/satin26/S45/` until its stills are read.

## 12:12 AM: the hard line under the mouth (round 25's stills of mesh C, head camera; `round26-logs/mouthline26.py`)

- MEASURED: the line is the thin light rim just under the parting of the lips, at height -0.120 m (lighter below). It stands at the same height in clay (-0.1197) and in gold (-0.1206).
- MEASURED: strongest step per column, L* per pixel: clay 1.54, gold 8.84, face roughness 0.45: 6.57, 0.60: 4.82; the mean step across the row: gold +5.4, 0.45: +5.0, 0.60: +5.1 (roughness hardly moves it); normal relief off: 8.87 (no change).
- MEASURED on the mesh: at that height lie four edges across the lower lip's upper rim (height -0.119, 7 to 11 mm long, facing the camera) whose triangles meet at 46 to 47 degrees, and two more of 34.5 degrees beside them; the shading normal swings from 27 degrees downward (upper lip's underside, -0.112) to 36 degrees upward (-0.116) within 4 mm.
- STATED: so its place and its being a line are a SHAPE cause (the fold left by round 25's closed parting); the gold makes it 5.7 times harder than clay, and a duller finish takes off only part. A later geometry step (the rim's fold spread over more edges) is the remedy; it is kept apart from this round's finish and not made here.

## 12:17 AM: the original after the merge; fists in clay and gold

- MEASURED (hands camera, box laid by code on the skin's foremost points between the forearms): fists, clay edge 0.10 L* per pixel, no hard pixel, highlight ratio 1.23; gold edge 0.60, hard 0.68%, highlight ratio 3.29. The fists take no part in the candidate (it names the head only).
- Pictures: `proofs/king1/round26/k1_r26_original_head_head34_clay_gold.png`, `k1_r26_original_fists_clay_gold.png` (ref `agent/king1-proofs-round26`).
- STATED (own reading): in clay the forearms and fists stand in wide flat planes with straight breaks; gold lays the hammer relief over them. That is shape, for a later geometry round, not finish.

## 12:19 AM: the independent trial on the shared architecture as merged (`round26-logs/probe26.mjs`, `probe26.py`, `probe26.json`)

One separate run: the built page opened as every helper opens it (capture mode, scene blockout, film tier), with a listener on three.js's own `__THREE_DEVTOOLS__` event added before the page loads, so the page's own scene and renderer are read; no shared file written, no bake. The engine's OWN close view `gallery.king1.close` was drawn (16 samples, code `55835488e64d`) and kept as `k1_r26p_close.png`.

- MEASURED, active mesh: one object `bay1_king_left1` in the drawn scene, shown up to the root (under `gallery_bay_left_1_built` / `area_7_gallery`); 6 meshes, each with the file's own counts, positions byte for byte the glb on disk (`314eb5e4…c30a`, round 25's C), world matrix identity; no other mesh with finite bounds stands inside his volume (no stand-in block, no older mesh drawn with him). `userData.standin` is true on all six (the row stays `stand-in`).
- MEASURED, material: all six meshes, eyes and skin alike, carry ONE material, `bay1_king_left1_mat` (MeshStandardMaterial, colour ffffff, roughness 1, metalness 1, normal scale 0.595, envMapIntensity 1.45, an env map set, no light map); albedo sRGB 4096², normal and ORM linear 4096², ORM used as ao + roughness + metalness; each loaded sheet pixel for pixel the file on disk. `userData.kingTune` holds `left_1`'s values (exposure 0.94, contrast 1.75, finish roughnessFloor 0.32, mirrorFill 0.68, kneeStart 0.33, kneeCeiling 2.6, cavityFloor 0.6, grainRoughness 0.02, grainColour 0.02, paintContrast 0); the program key ends `…king_gold_v3_0.94_0.8_1.98_0.5_1.75_0.5_1_roughnessFloor_0.32_mirrorFill_0.68_kneeStart_0.33_kneeCeiling_2.6_cavityFloor_0.6_grainRoughness_0.02_grainColour_0.02_paintContrast_0_r8`; two programs of that material were compiled, each used once.
- MEASURED, eyes: the two eye balls are pieces of the gold part's mesh (182 points each) and draw with the same gold: at their texels albedo (183,154,82), normal flat (128,128,255), ORM (205, 88, 230) = roughness 0.35, metal 0.90; no iris or white is painted on them in the loaded sheet. The lid beside them: roughness 0.30, metal 0.90.
- MEASURED, skin as loaded: roughness cheek 0.29, between the brows 0.33, nose ridge 0.26, lower lip 0.20, chin 0.21, temple 0.31, neck 0.38; metal 0.90 (forehead point 0.76); the shader's floor (0.32) lifts whatever lies under it.
