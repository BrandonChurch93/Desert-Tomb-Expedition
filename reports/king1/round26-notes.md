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

## 12:24 AM: the candidate (peak 0.45) against the original, same mesh, cameras, lights and `left_1`

MEASURED (`round26-logs/marks26_head.txt`, `metal26_front.txt`, `metal26_head.txt`, `intact26.txt`):
- Head camera, edge (mean L* step per pixel) clay / original gold / candidate, and the share of the gold's excess over clay taken off: between the brows 0.56 / 2.74 / 1.59 (0.53); along the nose 0.66 / 3.06 / 2.36 (0.29); under the mouth 0.27 / 1.88 / 1.25 (0.39); lips 0.95 / 4.13 / 3.75 (0.12); temples 0.30 / 1.52 / 1.18 (0.28); chin 0.35 / 2.06 / 1.60 (0.27). Not lifted: forehead 0.03, cheek to jaw 0.02.
- Gallery camera (2.56 mm per pixel), highlight ratio (99th over 50th percentile of linear light): face clay 1.45, original 3.43, candidate 3.14 (keeps 0.85 of the gold's excess over clay); chroma 31.2 / 44.9 / 45.3. Nose bridge alone 3.43 to 2.24 (keeps 0.43). Cheeks, neck and chest, fists and forearms: pixel-equal to the original. Untouched body gold for scale: fists and forearms 3.74, neck and chest 4.66.
- Outside the head (crown from the band foot up, armour, stripes, hands, hall): the candidate still differs from the original on 127 of 4,130,100 pixels at the gallery camera and 30 of 3,855,000 at the head camera, each by one level, none by more than two. On the sheet: 37,981 texels changed, roughness channel only, none on another part, 121 painted (non-metal) texels inside the regions left as they were.
- The line under the mouth: strongest step per column clay 1.70, original 9.41, candidate 8.49 L* per pixel; height the same within 1 mm.

STATED (own crops, native strips side by side, unmarked): between the brows, the nose ridge, the chin and the temples lose their hard glints with no border to the untouched gold; cheeks and forehead keep their shine, so the face still reads as the same gold as the body at the head, three-quarter and gallery cameras. The lip rim line, the nose tip and the eye-corner ticks stay.

## 12:29 AM: a stronger comparison (peak 0.52), the same three cameras

Made by the same script with peak 0.52 (sheet sha256 d3f57df7c41b7b1780a12c492ad818b4ba28c9a25340f907049e9380ff569454; 38,405 texels). Comparison only; not a second candidate.

MEASURED (`marks26_head.txt`, `metal26_front.txt`, `mouthline26_head.txt`, `intact26.txt`), original / 0.45 / 0.52:
- Head camera, share of the gold's edge excess over clay taken off: between the brows 0.53 / 0.69; along the nose 0.29 / 0.44; under the mouth 0.39 / 0.60; lips 0.12 / 0.25; temples 0.28 / 0.42; chin 0.27 / 0.44.
- Gallery camera, highlight ratio: face 3.43 / 3.14 / 3.08; nose bridge 3.43 / 2.24 / 1.90 (clay 1.33); chin 2.19 / 2.01 / 1.84 (clay 1.27); temples 2.45 / 2.24 / 2.14; lips 3.15 / 2.90 / 2.70. Chroma of the face 44.9 / 45.3 / 45.6.
- The line under the mouth: strongest step 9.41 / 8.49 / 7.23 L* per pixel (clay 1.70); hard columns 71.3% / 68.0% / 63.9%.
- Outside the head the 0.52 stills differ from the original on 273 (gallery) and 47 (head camera) pixels, each by one level.

STATED (own crops, three states side by side): at 0.52 the nose bridge and the chin begin to read as a paler, flatter patch beside the shiny cheeks, and at the three-quarter camera the temple shows as a dull upright band next to the eye. At 0.45 the same places are softer but still carry highlights. 0.45 is the most I would offer; 0.52 is past it.

## 12:31 AM: T-D's face by the same numbers (`td_finish26.py`, `td_finish26.txt`)

T-D's first figure against my gallery-camera stills scaled to T-D's 3.15 mm to the pixel. MEASURED:
- Highlight ratio of the face: T-D 4.32; mine original 3.47, candidate 3.15, 0.52 comparison 3.09, clay 1.45. Nose bridge: T-D 3.34; mine 3.66 / 2.26 / 1.92. Chin: T-D 4.26; mine 2.21 / 2.00 / 1.84.
- Edge of the whole face: T-D 4.89; mine original 5.02, candidate 4.56. Chroma: T-D 40.1; mine 44.8 / 45.3.

STATED: T-D's face is a brushed, fine-grained gold with broad, soft-edged highlights on round shapes; it has no thin glint lines. `kit/04-LOOK.md` asks for gold that is "hammered and polished ... with hard bright highlights" and never "brown, dull or crinkled like foil". Read together: T-D's face holds more highlight than mine, not less. The candidate takes the thin glints off the brow, nose ridge and chin, and it also takes the face a little further from T-D's highlight (3.47 to 3.15). What T-D has and mine lacks is round shape under the highlight, which is a geometry matter.

UNKNOWN: T-D stands in its own light (a warm key from its left) with its head turned a little, and its boxes are laid by proportion, so these numbers compare the kind of finish, not a target to hit.

## 12:33 AM: what I did with the candidate, and the later geometry work kept apart

- The candidate is NOT installed. The installed maps on `agent/king1-robe-crown` are the originals (roughness sheet sha256 47512372...025f). Reason: the look decision is the lead's and Brandon's, and the T-D reading above argues for holding it as an offer.
- The candidate sheet is git-addressable: `agent/king1-proofs-round26`, `proofs/king1/round26/candidate_peak045/king_left1_orm.png` (sha256 3194db8346900212e1f693d1448d9d2f6c2325ab4bf5b263f5220760100854b4). It is also remade byte for byte by `python3 pipeline/kings/king1/satin_king1.py public/assets/gallery/bay1/king_left1.glb <installed maps> <out> 0.45` (MEASURED: a second run gave the same sha256).
- To install it: copy that sheet over `public/assets/gallery/bay1/maps/king_left1_orm.png`, run `python3 pipeline/kings/sync_manifests.py`, commit those two files. To undo: revert that one commit.
- Later geometry work, none of it done this round (proposals only, each its own commit, each to be shown in clay first):
  1. The lip rim under the parting: spread the 46 to 47 degree fold at height -0.119 over more edges, so the gold has no single mirror line there.
  2. The nose tip and the nostril wings: hard marks stay there under the candidate (STATED from the stills; their shape was not measured this round, UNKNOWN).
  3. The cheek's plane edge that shows at the three-quarter camera (STATED from the stills).
  4. The forearms and fists: wide flat planes in clay (MEASURED edge 0.10) that the gold turns into banded reflections (0.60).
  5. The jaw-to-neck line (STATED from the stills).

## 12:35 AM: gates

`npm run typecheck` exit 0; `npm run dist-check` exit 0 (PASS). `npx vitest run tools/still-fresh.test.mjs`: failed at 12:30 AM beside my own measure jobs ("expected 1 to be +0", line 42, one pixel); failed again at 12:33 AM with nothing of mine running (the same line, one pixel); held at 12:35 AM with nothing of mine running (1 passed, 207 s). The machine's load average was near 2.5 of 4 cores throughout. My commits since the merge change no file the engine loads. UNKNOWN whether the load or the merged code causes it; round 24 measured the same one-pixel failure beside a busy machine.

## 12:41 AM: the engine's own gallery camera (`gallery.look`, the look-sample camera of `world/layout.json`), by the shared still tool

Three film stills by `tools/still.mjs`: the engine's clay view (`gallery.look.clay`), the original, and the candidate's maps swapped in (my files put back by `git checkout`). King 1 stands at the picture's left, seen from below at a three-quarter angle, 3.4 mm to the pixel. Regions are his own triangles laid into the picture through the camera by code (`round26-logs/look26.py`, `look26.txt`).

MEASURED, clay / original / candidate:
- Face: edge 1.52 / 4.54 / 4.21 L* per pixel (the candidate keeps 0.89 of the gold's edge over clay's); hard pixels 4.7% / 24.8% / 21.3%; light spread (95th less 5th percentile of L*) 22.2 / 59.6 / 56.0; highlight ratio 3.71 / 4.17 / 3.94; chroma 0.0 / 45.1 / 45.8.
- Neck and chest, fists and forearms: the candidate is equal to the original in every number.
- Candidate against original: 7,198 of the head's 18,025 pixels differ (largest 53 levels, mean 3.3). Outside the head 416 of 4,143,575 pixels differ, 25 of them by more than 2 levels (largest 21), all in thin upright strips far from King 1 (rows 701 to 894; columns 614 to 621, 888 to 890, 1829, 2098 to 2103).
- In this camera's torch light the clay's own highlight ratio is high (face 3.71, fists 6.93), so that ratio does not tell metal from clay here; edge and light spread do.

STATED (own crops, three states side by side): the candidate's face reads as gold metal at this camera, with the cheek's bright highlight held; against the original the change is slight. UNKNOWN: what the 25 far pixels are. They lie where the wall torches stand in the picture (STATED), and the two stills come from two builds; this may be the same small unsteadiness the freshness check trips on.
