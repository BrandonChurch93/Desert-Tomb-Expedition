# King 1, round 29: details

Rows stay `stand-in`. Trials only: nothing installed, no acceptance asked, no score. Words: MEASURED = read by code from the mesh, the maps, the scene or a still; STATED = my own reading of a picture or of a cause; UNKNOWN = not established.

## What the round asked, and what was done

| Asked | Done |
|---|---|
| Use W's shorter length as the trial baseline; a working direction, not an approval or an installation | Every trial of this round is built from W's glb (`795e0d41…`). Nothing under `public/assets` or `src` is changed by this round's commits. |
| Preserve C, S, U, W and the installed statue | Their glbs are bit-equal to the start (sha256 in the commit list); earlier stills, refs and branches kept. |
| (A) finger geometry only: separate thumb, knuckles and finger pads where they wrap the two rods; no equally spaced straight ridges; contact not broken | `fingers_king1.py`: only the eight finger pieces and two thumb pieces move. Unequal thickness and steps, a small fan, knuckle, crease and pad per finger, thumb tapered and bent. Every pair of pieces that touched still touches, rods included (MEASURED). How far it reads: below. |
| (B) fist surface only: match the gold response of the adjoining wrist under the same torch; no room-wide exposure or grade, no arm change | `fistgold_king1.py`: only the first UV set of the fists' own 6,376 points changes; maps, material, `left_1`, room, arms untouched. The level was chosen by drawn stills measured against the wrist. How far it matches: below. |
| Separate work branches or switchable variants | Switchable: W+A, W+B and A+B are three glbs built by two separate scripts from W; each replaces the installed glb and nothing else. |
| Compare untouched C, W, W+A, W+B and, only if justified, A+B at the same actual game-gallery eye | Gallery look camera of `world/layout.json` (the eye of rounds 27 and 28) for all; and one frame a state from the walker's own eye height (1.65 m). A+B drawn as stills only (no walk): see the reading. |
| A short matched moving-torch pass | `walk28.mjs`, the same 20 frames, path, lens and engine clock as round 28's C and W (carried torch with the walker, engine's flicker, identical ticks): W+A and W+B drawn by it. C and W are round 28's frames: this round's tree draws C equal to round 28's in the king's part (MEASURED). |
| No more upper-lip edits | None. |
| Only this first king; MPFB base, wrists, face, crown, silhouette elsewhere, rods, textures, rig, other kings, controls preserved | MEASURED by each script: every piece but the fists' own, all triangles, the maps and the second UV set are bit-equal; body skin 0 points changed. |
| Measured model and load costs; live fps UNKNOWN unless tested | Bytes, triangles, points, load and draw seconds below (heartbeat 1's triangle count corrected in the notes); live fps UNKNOWN (not tested). |
| Smallest non-bpy port; unmarked latest pictures on own branches; never merge the Blender branch or change main | Two numpy/scipy scripts, no `bpy`. Pictures on `agent/king1-proofs-round29`. Nothing merged into main; no other branch merged but main into mine. |
| No paid calls, no licence changes | None. |
| Initial honest visual as soon as possible | Heartbeat 1 with the first three pictures, the failed first try of B among them. |
| First-person motion and a reference/front detail before claiming a benefit | Both made (walk frames and silent mp4; T-D's fists beside each state's). No benefit is claimed. |
| Approved T-D, LOOK and 04-LOOK.md by SHA-256 | The three attached copies checked on arrival: equal to the brief's. |
| Heartbeat and push every 20 minutes; two render processes at most; disk and planned writes checked | Heartbeats mailed and pushed 04:26, 04:45, 04:56, 05:12; the first came 24 minutes after the brief, 4 over the 20 asked. Proof ref pushed eight times between 04:25 and 05:23. One render at a time; each job budgeted in `budget_r29.log`; 49 working copies of pictures already in the pushed proof tip were removed to keep the reserve (logged). |
| Staged list and sizes before every commit; fetch and merge before push; no rebase or force; co-author once | `gitpush29.sh` (`round29-logs/r29_staged.log`). |

## Commits, refs and exact files

- Work branch `agent/king1-round29` (never merged into main), made from round 28's branch `agent/king1-round28` at `e5ba5777`, which stays where it was (remote `e5ba5777`). Round 29's commits, oldest first:
  - `75004220` Merge remote-tracking branch 'origin/main' into agent/king1-round29 (round 29, first step)
  - `84856754` King 1 round 29: heartbeat 1, trial A (fingers) and first trial B
  - `4a61fcc6` King 1 round 29: heartbeat 2, trial B second version and its three probes
  - `0c48585a` King 1 round 29: heartbeat 3, W+B at the gallery camera, walker's-eye frames
  - `be1ac244` King 1 round 29: heartbeat 4, W+B in the walk, A+B at the gallery camera, speckle probe
  - `07816461` Merge remote-tracking branch 'origin/main' into agent/king1-round29
  - `14760655` King 1 round 29: last stills measured, costs, gates on the merged tree
- Main merged first, by merge (no rebase): `75004220` (main `5a5d81f4`). Main then moved to `c9dd9c93` while renders ran; that merge was held until the last render had ended, so every state was drawn by one tree, and made before the gates. Only `main` is fetched (a fetch of every branch does not fit this disk).
- Proof branch `agent/king1-proofs`; this round's own ref `agent/king1-proofs-round29` = `9f27bce71efeaeaf43f3d7ba92713d4bb52fe246`. Earlier rounds' refs untouched: round 28 `57da49c9`, round 27 `36769c5f`.
- Installed king (untouched, C): glb sha256 `314eb5e40f0553b2bed1f6b814ea43939e1e4934d8ab089eba4ceec15cc3c30a`; maps orm `4751237252aafaba9ddf6cbd71cf55e43bd0834e909d3b2596666d14c1d1025f`.
- Files under `public/assets` and `src` changed by this round's own commits (first parent, merges of main aside): 0.
- Kept as they were: S `46469161a4cee7c5fb5ea3e9104f171910cdb082eb943eca30a371675b2f60a3`, U `5c556f43e7b93f55bc9215b83b765ac3c6dbdf63c18913e37c505852ede269c4`, W (this round's baseline) `795e0d41c198c542c3efcfb402b8b1f7ec7c16b4ee4ead5e340f1cb9a54e1387`.
- W+A (fingers only, not installed): `pipeline/kings/king1/fingers_king1.py` (blob `edf4940c766e`) on W writes glb sha256 `c35a0ebe0647e0fa5f334a8a0ddc5e2f1caa2c9b13619763dcd9bea005e7a28a`, 2808916 bytes. At strength 1.6: `67e9d2e6618c9599eb057b9bb75b91971d3e62a2d24d7ac0a0e5aeb9d78f5eba`.
- W+B (fist surface only, not installed): `pipeline/kings/king1/fistgold_king1.py` (blob `a50d77059760`) on W with open faces at 175 writes glb sha256 `4d1a5c92f7aa720f71011269c71bd23b4dc9db427a8607b300e5450ee0510b06`, 2808916 bytes. At 145: `b82f293f4cba4cd523cbccce52227753b855ff30fd442c8bb11512f887a7e2a7`; at 192: `0fadbb5a96ef845b1796cd862ee16ddbc5a788b816a5a82821d30dbd82a72523`. Withdrawn first try: `bb7f0c97ad0fcfd29b2c3ccb540aa4f9cc517958f796a5073552170f1766e13c`.
- A+B (the second script on W+A's glb, 175): glb sha256 `78395d08c26ea05c2c46d9d7f631818a18a11b51a0e64c2704e39ea5b49f8ce2`, 2808916 bytes.
- To make any of them again: `python3 pipeline/kings/king1/fists_king1.py <installed glb> W.glb 0.66`, then `fingers_king1.py W.glb WA.glb` and/or `fistgold_king1.py <W.glb or WA.glb> out.glb 175`. Each is a switch: the installed glb is replaced by the trial glb, nothing else changes.

# King 1, round 29: working notes (trial only, nothing installed)

Brief saved word for word at `out/work/king1/brief-king1-29-round29.md` (git-ignored). Attached T-D, LOOK and 04-LOOK.md checked on arrival: all three SHA-256 equal the brief's.
Baseline W = `fists_king1.py <C> <out> 0.66`, sha256 795e0d41c198c542c3efcfb402b8b1f7ec7c16b4ee4ead5e340f1cb9a54e1387. C, S, U, W and the installed statue are kept as they are.

## Controls
C drawn again by this round's tree (`k1_r29_C_look`) against round 28's C: the king's part of the frame (x < 520) equal pixel for pixel; 43 pixels elsewhere differ by more than 1 level (flame). So round 28's C and W stills and walks stand as this round's controls.

## What the fists are (MEASURED on W)
Each fist: four finger pieces of 504 points, a thumb of 392, three blocks of 260. All eight are unwrapped into one patch of about 57 x 57 texels of the 4096 maps: occlusion a flat 205, roughness about 100, normal map nearly flat. Their second UV set (the room's baked light) is one patch of about 11 x 17 texels of the 1024 sheets.
The arm's skin beside it: occlusion 75 to 90 (a baked occlusion: the arms lie against the chest), 220 at its open end; roughness 80 to 90.
The finish (`surface.ts`) reads the occlusion channel as cavity: 153 and over is high ground; below it the gold darkens toward cavityFloor and roughens.

## A: fingers only (`pipeline/kings/king1/fingers_king1.py`, log `round29-logs/WA_king_left1.fingers.json`)
Only the eight finger pieces and two thumb pieces move (4,816 points; at most 36.7 mm, mean about 9 mm). Contact is counted before and after for every pair of pieces and for the rod's own surface (radius 8.9 mm): 30 of 30 pairs kept on the +z hand, 31 of 31 on the other.
Settings at strength 1.0, index to little finger: thickness 1.00, 1.07, 0.96, 0.78; fan 3, 1, -1, -4 degrees; outer end 5 mm back, 3 forward, 0, 13 back; a knuckle of 8 mm, a crease of 4 mm and a pad of 5 mm at a place of its own on each finger; the side toward the viewer 12 % thinner; the part within 12 to 40 mm of the rod's line keeps its place. Thumb: taper 0.24, knuckle 7 mm, two joints, bent 8 degrees down across the fingers.
MEASURED on the +z hand: finger thickness 57.9, 58.8, 58.3, 55.9 mm before; 54.9, 60.5, 54.9, 45.5 after. Steps between fingers 43.9, 44.4, 44.7 mm before; 46.2, 45.4, 38.0 after. Length along the rod 0.2532 to 0.2427 m (+z), 0.2407 to 0.2388 m (-z).
A at strength 1.6 was also built (`shape29/WA16/`, contacts 30 of 30 and 31 of 31) for one front still, to see whether a stronger A reads where 1.0 reads small.

## B: fist surface only (`pipeline/kings/king1/fistgold_king1.py`)
First try (kept as `round29-logs/fistgold_first_try.py`, log `WB1_first_try_king_left1.gold.json`): the fist laid on a square of the forearm with the wrist's own median values. Drawn (stills named `k1_r29_WB_*`): fists L* 11.7 and 22.2 at the gallery camera against the wrist's 59.6. Withdrawn.
Second: the arm's gold values with an occlusion that follows the fist's own creases; the level on open faces is a number on the command line, chosen by drawn front stills.

## Disk
Reserve this round 900 MB (round 28: 1,050). Planned writes about 140 MB. Budget lines: `round29-logs/budget_r29.log`.

## How the gold reads on fist and wrist (MEASURED, `round29-logs/fistdist29.py`, both hands pooled, hidden masks from the model's own triangles)
Front still, W: fist L* at the 10th, 50th, 90th hundredth 37.1, 52.5, 65.7 (span 28.6), hue 67.2, chroma 44.2; wrist 26.3, 57.0, 80.1 (span 53.9), hue 70.6, chroma 43.0.
Gallery camera, W: fist 35.8, 49.5, 62.8 (span 27.0); wrist 14.1, 60.7, 78.4 (span 64.3).
So the means are close; what differs is the span: the wrist has gleam and shade, the fist has neither. The target for B is the span and the hue, not the mean.
Why (MEASURED in the maps and in `surface.ts`): the fist's roughness is 109 of 255 against the arm's 70 to 90 (the finish's floor is 0.32, so the arm sits on the floor and gleams, the fist is duller); its occlusion is flat (no shade in creases); its baked light (second UV set, not changed) is about 1.5 times the wrist's and patchy.

## B, second version: three levels drawn as front stills (MEASURED, `fistdist29.py`, both hands pooled)
| state | fist L* 10th | 50th | 90th | span | hue | chroma | wrist L* 10th, 50th, 90th, hue |
|---|---|---|---|---|---|---|---|
| W | 37.1 | 52.5 | 65.7 | 28.6 | 67.2 | 44.2 | 26.3, 57.0, 80.1, 70.6 |
| B, open faces 145 | 35.4 | 49.6 | 67.0 | 31.7 | 66.1 | 44.6 | the same |
| B, open faces 175 | 39.9 | 57.3 | 72.8 | 32.9 | 69.8 | 44.9 | the same |
| B, open faces 192 | 42.3 | 60.9 | 75.9 | 33.6 | 71.6 | 44.8 | the same |

Chosen for W+B: 175 (middle and hue nearest the wrist's). It does not reach the wrist's range from shade to gleam. STATED: 145 reads deeper and nearer the arm's darker parts; 175 and 192 read paler.
Weakness (MEASURED in the map): the run the fist is laid on is the arm's column x 203, rows 3677 to 3805 of the 4096 map. Its occlusion is about 84 to 91 for most of its length and rises to 192 only over its last few texels, at the edge of the arm's chart, where metal falls from 230 to 194 and the colour is lighter (202, 170, 91 against 176, 146, 78). So open faces read from a few edge texels. The map holds no area of gold with a graded occlusion: 64 x 64 windows of gold exist only near occlusion 90 (body skin) and near 220 to 238 (open gold). A clean version needs the fists' own unwrap and maps, which is a texture change and was not done.
Why the first try came out dark (STATED, from the above): with the wrist's own map values the fist differs from the wrist only by the light it gets; the wrist is bright by the torches' direct light, and the fists, tucked between arms, discs and each other, get little of it.

## Disk
At 04:38 free space had fallen to 954 MB against writes still to come of about 150 MB. 49 working copies under `out/work/king1/pic27`, `pic26`, `proof25`, `proof24`, `pic28` were removed, each only after its same bytes (same git object) were found in the tree of the proof branch's tip and that tip was read back from the remote (`round29-logs/rmcopies29.sh`, list in `r29_removed_copies.log`). No original, scene, still or unpushed file was removed. Free after: 1,074 MB.

## Eye height
The gallery look camera of `world/layout.json` stands at y -2.014, 1.486 m over the gallery floor (-3.5). `config/showcase.json` `walk.eyeHeightM` is 1.65 (y -1.85). The gallery stills and the walk use the look camera's height, as round 28's did; `eye29.mjs` adds one frame a state from 1.65 m at the look camera's standing place, looking at the king's chest.

## W+B (175) at the gallery camera, and the walker's-eye frames (04:55)

- MEASURED, gallery look camera (`fistdist29.py`, both hands pooled, L* at the 10th, 50th, 90th hundredth, span, hue): wrist 14.1, 60.7, 78.4, span 64.3, hue 71.2. Fist W 35.8, 49.5, 62.8, span 27.0, hue 66.1. Fist W+B 37.2, 53.9, 69.9, span 32.7, hue 68.5. Per hand, mean L* of fist minus wrist (`fistlum29.py`): W −8.5 and −8.5; W+B −3.1 and −4.1. The wrist's own pixels are the same in both stills.
- STATED: at the gallery camera W+B's fists sit nearer the arms' gold than W's, but they still read smoother than the arms: the arms carry a fine speckle from their own place in the maps, the fists do not, and B as written cannot give it to them.
- W+B gallery still: draw 175.7 s, load 5.08 s (W 177.3 and 6.92; W+A 174.0 and 5.14). One still each, so the load figures are single readings, not a comparison.
- Walker's eye (1.65 m; `eye29.mjs`, one 1360×765 frame a state, camera [0, −1.85, −71.277] looking at [−3.55, −1.0, −75.4]): MEASURED, C, W and W+A differ from one another only inside x 656..723, y 319..367 (about 1,100 pixels over 12 levels). Fist L* 10th, 50th, 90th: C 35.0, 47.2, 58.4; W 34.8, 45.8, 57.5; W+A 32.7, 45.0, 57.8; wrist 16.4, 62.0, 81.0. STATED: from the walker's own height and that spot the fists are about 45 pixels wide; A does not read there.
- A correction to my own tool: `fistlum29.py` first took the eye frame's aim from the gallery camera's, so its masks fell on the wall (hue −25); set to the frame's own aim before any eye number was reported.

## Can B give the fists the arm's speckle without a texture change? (04:58, MEASURED by `b3probe.py`, no render)

- Grain = spread of the map's own fine detail (value minus its blur at 3 texels). The wrist's skin within 0.25 m: albedo grain 7.1 and 8.4, normal grain 5.7 and 5.2, at occlusion 65 to 92 (10th to 90th hundredth; one hand to 156). The fist's present patch (57 × 57 texels, occlusion a flat 205): albedo grain 5.4 and 4.6, normal grain 3.9 and 3.4.
- Squares of the arm's own part of the map wide enough to lay a fist on (32 to 64 texels) with open occlusion: all at 233 to 238, albedo grain 1.2 to 1.6, normal grain 2.3 to 2.5, albedo lighter (183–194, 154–163, 82–87 against the wrist's 172, 140, 74), roughness 69 to 79. They are smoother than the fist's present patch.
- So within the present maps the speckle and the open occlusion do not meet: where the arm's gold has its speckle it has the dark occlusion that drew the fists far too dark in the first try; where it has open occlusion it has no speckle. A third version of B was therefore not built. The fists' own unwrap or maps would be needed (a texture change; not made, outside this brief).

## W+B in the walk, A+B at the gallery camera, stray pixels (05:12)

- MEASURED, the 20 walk frames (`walkfist29.log`; fistdist29's masks, both hands pooled, means over the frames; masks are W's, so C's longer fists are measured through W's outline): fist L* 10th, 50th, 90th: C 35.4, 47.3, 58.6; W 34.9, 45.9, 57.6; W+A 33.1, 44.8, 57.8; W+B 40.3, 53.4, 66.4. Wrist 16.6, 61.9, 79.1 in all four. Fist median minus wrist median: C −14.6, W −16.0, W+A −17.1, W+B −8.5 (W+B frame by frame −9.4 to −7.1). Hue: wrist 71.1; fist W 64.3, W+B 67.8.
- MEASURED: W and W+B differ in the walk only inside x 653..728, y 322..368; over-12-level pixels mean 836 a frame (0.080%), largest difference 71 levels. Seconds a frame: W 30.24, W+A 30.71, W+B 31.04 (my own measuring scripts ran beside W+B's walk, so its figure is an upper reading).
- MEASURED, walker's-eye frame: fist W 34.8, 45.8, 57.5; W+B 40.2, 53.1, 66.5; wrist 16.4, 62.0, 81.0.
- A+B at the gallery camera, MEASURED: fist 29.8, 51.6, 68.6, span 38.8, hue 67.4 (W+B 37.2, 53.9, 69.9, span 32.7; W 35.8, 49.5, 62.8, span 27.0; wrist 14.1, 60.7, 78.4, span 64.3). Draw 179.5 s, load 5.57 s. STATED: at the gallery camera A+B shows the darkest lines between the fingers of the four states; whether that reads as fingers or as harsher ridges is for the lead's eye.
- Stray pixels, MEASURED: W+B's gallery still differs from W's outside the fists in 14 single pixels by more than 4 levels (3 by more than 12, largest 21), at columns 620, 888, 1829 and 2098 to 2100, rows 768 to 843 (the torches' flames). W+A's still has none, the first try's one. Cause UNKNOWN: B changes only the fists' first UV set; a flame's pixel has no path to it that I know.

## Last stills, costs, and a correction (05:20)

- B at 145, gallery camera, MEASURED: fist 33.1, 47.0, 63.6, span 30.5, hue 65.1 (W 35.8, 49.5, 62.8, hue 66.1; W+B at 175: 37.2, 53.9, 69.9, hue 68.5; wrist 14.1, 60.7, 78.4, hue 71.2). STATED: 145 draws darker lines between the fingers and a deeper gold, but its middle lightness lies further from the wrist's than W's own.
- A+B front, MEASURED: fist 36.8, 56.2, 71.8, span 35.0, hue 69.0 (wrist 26.3, 57.1, 80.1, span 53.9, hue 70.6). Draw 67.5 s. Walker's-eye frame: 36.0, 50.7, 65.6.
- Model cost, MEASURED from each glb (`cost29.log`): every state is 2,808,916 bytes (the installed C 2,808,912), 66,456 triangles and 42,923 points in six primitives of one mesh, no image inside the file; the maps are the installed three, untouched. Correction: heartbeat 1 gave "58,096 triangles"; that is the gold-skin primitive alone (36,061 points). The whole file's counts are the ones here, equal in every state.
- Load and draw, MEASURED, film-tier harness, one reading each: gallery still draw 178.0 (C), 177.3 (W), 174.0 (W+A), 175.7 (W+B), 179.5 (A+B) seconds; load 6.27, 6.92, 5.14, 5.08, 5.57 seconds. Walk, seconds a frame over 20 frames: 30.55 (C), 30.24 (W), 30.71 (W+A), 31.04 (W+B, with my measuring beside it). The spread between states is within what one state shows from frame to frame (29.3 to 35.9). Live fps UNKNOWN: no frame was timed in a live player.

## State against state: stills and the 20 walk frames, seconds a frame, load and draw seconds (MEASURED; `wan29.py`)

```
== W against W+A, W+B (WB2), A+B (WAB) ==
{"A": "k1_r28_W_look", "B": "k1_r29_WA_look", "size": [2720, 1530], "over4": 4324, "over12": 2995, "max": 203, "box_over12": [217, 454, 428, 557], "share_over12_pct": 0.072}
{"A": "k1_r28_W_front", "B": "k1_r29_WA_front", "size": [2720, 1530], "over4": 6635, "over12": 4631, "max": 168, "box_over12": [1265, 575, 1461, 676], "share_over12_pct": 0.111}
{"A": "k1_r29e_W", "B": "k1_r29e_WA", "size": [1360, 765], "over4": 510, "over12": 332, "max": 166, "box_over12": [659, 330, 723, 361], "share_over12_pct": 0.032}
walk W vs WA, 20 frames: over4 mean 518 max 677; over12 mean 346 max 446 (share of frame mean 0.033%); largest 175; box of all over12: x 653..728, y 322..364
{"A": "k1_r28_W_look", "B": "k1_r29_WB2_look", "size": [2720, 1530], "over4": 8265, "over12": 6914, "max": 92, "box_over12": [217, 454, 2100, 801], "share_over12_pct": 0.166}
{"A": "k1_r29e_W", "B": "k1_r29e_WB2", "size": [1360, 765], "over4": 997, "over12": 805, "max": 62, "box_over12": [659, 330, 723, 366], "share_over12_pct": 0.077}
walk W vs WB2, 20 frames: over4 mean 1040 max 1385; over12 mean 836 max 1122 (share of frame mean 0.080%); largest 71; box of all over12: x 653..728, y 322..368
{"A": "k1_r28_W_look", "B": "k1_r29_WAB_look", "size": [2720, 1530], "over4": 8304, "over12": 6960, "max": 212, "box_over12": [217, 454, 2100, 801], "share_over12_pct": 0.167}
{"A": "k1_r28_W_front", "B": "k1_r29_WAB_front", "size": [2720, 1530], "over4": 12883, "over12": 10713, "max": 168, "box_over12": [1265, 575, 1461, 695], "share_over12_pct": 0.257}
{"A": "k1_r29e_W", "B": "k1_r29e_WAB", "size": [1360, 765], "over4": 1011, "over12": 790, "max": 166, "box_over12": [659, 330, 723, 366], "share_over12_pct": 0.076}
walk W: 20 frames, seconds a frame mean 30.24, least 29.3, most 32.9
  W look: {'codeHash': 'fbff34ff379e2e025d08bc67ccb4edc068b482248c40ae35a3e0dab8b33ce868', 'samples': 16, 'drawSeconds': 177.28, 'loadSeconds': 6.92}
  W front: {'samples': 16, 'codeHash': 'fbff34ff379e2e025d08bc67ccb4edc068b482248c40ae35a3e0dab8b33ce868', 'drawSeconds': 67.32005638498231}
walk WA: 20 frames, seconds a frame mean 30.71, least 29.6, most 32.8
  WA look: {'codeHash': 'c27731fd606e8ab28e535bc1a097114b2e82d058edfcf0e08330da13683ce067', 'samples': 16, 'drawSeconds': 174.01, 'loadSeconds': 5.14}
  WA front: {'samples': 16, 'codeHash': 'c27731fd606e8ab28e535bc1a097114b2e82d058edfcf0e08330da13683ce067', 'drawSeconds': 75.60448147999705}
walk WB2: 20 frames, seconds a frame mean 31.04, least 29.8, most 35.9
  WB2 look: {'codeHash': 'cb075ac03851a6b0af139c14c6a98ea2f47d576f4576ddcf793898a43eadfbee', 'samples': 16, 'drawSeconds': 175.71, 'loadSeconds': 5.08}
  WAB look: {'codeHash': 'c4b8290a3c6ba6ab450450c76724fe7669d5e6012892856cbcd25b4864976af6', 'samples': 16, 'drawSeconds': 179.52, 'loadSeconds': 5.57}
  WAB front: {'samples': 16, 'codeHash': 'c4b8290a3c6ba6ab450450c76724fe7669d5e6012892856cbcd25b4864976af6', 'drawSeconds': 67.49846640101168}

== C against W (round 28's controls; eye frame this round's) ==
{"A": "k1_r28_C_look", "B": "k1_r28_W_look", "size": [2720, 1530], "over4": 12007, "over12": 9278, "max": 211, "box_over12": [212, 422, 2100, 801], "share_over12_pct": 0.223}
{"A": "k1_r28_C_front", "B": "k1_r28_W_front", "size": [2720, 1530], "over4": 20678, "over12": 16296, "max": 197, "box_over12": [1252, 543, 1474, 700], "share_over12_pct": 0.392}
{"A": "k1_r29e_C", "B": "k1_r29e_W", "size": [1360, 765], "over4": 1414, "over12": 1109, "max": 185, "box_over12": [656, 319, 723, 367], "share_over12_pct": 0.107}
walk C vs W, 20 frames: over4 mean 1465 max 1960; over12 mean 1119 max 1448 (share of frame mean 0.108%); largest 188; box of all over12: x 649..830, y 309..451
walk C: 20 frames, seconds a frame mean 30.55, least 29.4, most 33.1
  C look: {'codeHash': '968ad17fdd0698ba3492cd053ba754d96649f96f250f3c5417b34bc6c2749a51', 'samples': 16, 'drawSeconds': 177.98, 'loadSeconds': 6.27}
  C front: {'samples': 16, 'codeHash': '968ad17fdd0698ba3492cd053ba754d96649f96f250f3c5417b34bc6c2749a51', 'drawSeconds': 71.5830631799763}
walk W: 20 frames, seconds a frame mean 30.24, least 29.3, most 32.9
  W look: {'codeHash': 'fbff34ff379e2e025d08bc67ccb4edc068b482248c40ae35a3e0dab8b33ce868', 'samples': 16, 'drawSeconds': 177.28, 'loadSeconds': 6.92}
  W front: {'samples': 16, 'codeHash': 'fbff34ff379e2e025d08bc67ccb4edc068b482248c40ae35a3e0dab8b33ce868', 'drawSeconds': 67.32005638498231}
```

## The fists against the adjoining wrists in every still (MEASURED; `fistdist29.py`, `fistlum29.py`; CIE L* at the 10th, 50th, 90th hundredth, hue, chroma)

```
== gallery look camera ==
k1_r28_C_look.png
   fist  {"px": 7049, "L10": 34.0, "L50": 49.8, "L90": 63.1, "span": 29.0, "chroma": 42.5, "hue": 66.1, "over85_pct": 0.0, "under30_pct": 5.6, "grain": 4.34}
   wrist {"px": 6014, "L10": 14.3, "L50": 60.7, "L90": 78.4, "span": 64.1, "chroma": 39.1, "hue": 71.2, "over85_pct": 4.5, "under30_pct": 24.2, "grain": 2.87}
k1_r28_W_look.png
   fist  {"px": 7049, "L10": 35.8, "L50": 49.5, "L90": 62.8, "span": 27.0, "chroma": 43.1, "hue": 66.1, "over85_pct": 0.0, "under30_pct": 2.3, "grain": 5.03}
   wrist {"px": 6014, "L10": 14.1, "L50": 60.7, "L90": 78.4, "span": 64.3, "chroma": 39.1, "hue": 71.2, "over85_pct": 4.5, "under30_pct": 24.5, "grain": 2.86}
k1_r29_WA_look.png
   fist  {"px": 7049, "L10": 32.8, "L50": 47.8, "L90": 63.0, "span": 30.2, "chroma": 41.4, "hue": 65.5, "over85_pct": 0.0, "under30_pct": 7.3, "grain": 5.77}
   wrist {"px": 6014, "L10": 14.1, "L50": 60.7, "L90": 78.4, "span": 64.3, "chroma": 39.1, "hue": 71.2, "over85_pct": 4.5, "under30_pct": 24.5, "grain": 2.86}
k1_r29_WB2_look.png
   fist  {"px": 7049, "L10": 37.2, "L50": 53.9, "L90": 69.9, "span": 32.7, "chroma": 44.0, "hue": 68.5, "over85_pct": 0.8, "under30_pct": 4.1, "grain": 6.3}
   wrist {"px": 6014, "L10": 14.1, "L50": 60.7, "L90": 78.4, "span": 64.3, "chroma": 39.1, "hue": 71.2, "over85_pct": 4.5, "under30_pct": 24.5, "grain": 2.89}
k1_r29_Bt145_look.png
   fist  {"px": 7049, "L10": 33.1, "L50": 47.0, "L90": 63.6, "span": 30.5, "chroma": 43.3, "hue": 65.1, "over85_pct": 0.3, "under30_pct": 6.7, "grain": 5.66}
   wrist {"px": 6014, "L10": 14.1, "L50": 60.7, "L90": 78.4, "span": 64.3, "chroma": 39.1, "hue": 71.2, "over85_pct": 4.5, "under30_pct": 24.5, "grain": 2.84}
k1_r29_WAB_look.png
   fist  {"px": 7049, "L10": 29.8, "L50": 51.6, "L90": 68.6, "span": 38.8, "chroma": 42.1, "hue": 67.4, "over85_pct": 0.8, "under30_pct": 10.1, "grain": 6.7}
   wrist {"px": 6014, "L10": 14.1, "L50": 60.7, "L90": 78.4, "span": 64.3, "chroma": 39.1, "hue": 71.2, "over85_pct": 4.5, "under30_pct": 24.5, "grain": 2.88}
k1_r29_WB_look.png
   fist  {"px": 7049, "L10": 6.2, "L50": 12.1, "L90": 29.0, "span": 22.8, "chroma": 22.9, "hue": 51.8, "over85_pct": 0.0, "under30_pct": 90.9, "grain": 3.44}
   wrist {"px": 6014, "L10": 14.1, "L50": 60.7, "L90": 78.4, "span": 64.3, "chroma": 39.1, "hue": 71.2, "over85_pct": 4.5, "under30_pct": 24.5, "grain": 2.76}

== front camera ==
k1_r28_W_front.png
   fist  {"px": 12510, "L10": 37.1, "L50": 52.5, "L90": 65.7, "span": 28.6, "chroma": 44.2, "hue": 67.2, "over85_pct": 0.1, "under30_pct": 1.1, "grain": 4.12}
   wrist {"px": 13862, "L10": 26.3, "L50": 57.0, "L90": 80.1, "span": 53.9, "chroma": 43.0, "hue": 70.6, "over85_pct": 5.3, "under30_pct": 12.9, "grain": 2.66}
k1_r29_WA_front.png
   fist  {"px": 12510, "L10": 35.9, "L50": 52.4, "L90": 65.2, "span": 29.3, "chroma": 43.8, "hue": 66.9, "over85_pct": 0.1, "under30_pct": 3.0, "grain": 4.23}
   wrist {"px": 13862, "L10": 26.3, "L50": 57.0, "L90": 80.1, "span": 53.9, "chroma": 43.0, "hue": 70.6, "over85_pct": 5.3, "under30_pct": 12.9, "grain": 2.65}
k1_r29_Bt145_front.png
   fist  {"px": 12510, "L10": 35.4, "L50": 49.6, "L90": 67.0, "span": 31.7, "chroma": 44.6, "hue": 66.1, "over85_pct": 0.3, "under30_pct": 4.5, "grain": 4.77}
   wrist {"px": 13862, "L10": 26.3, "L50": 57.0, "L90": 80.1, "span": 53.9, "chroma": 43.0, "hue": 70.6, "over85_pct": 5.3, "under30_pct": 12.9, "grain": 2.66}
k1_r29_Bt175_front.png
   fist  {"px": 12510, "L10": 39.9, "L50": 57.3, "L90": 72.8, "span": 32.9, "chroma": 44.9, "hue": 69.8, "over85_pct": 0.7, "under30_pct": 2.0, "grain": 5.06}
   wrist {"px": 13862, "L10": 26.3, "L50": 57.1, "L90": 80.1, "span": 53.9, "chroma": 43.0, "hue": 70.6, "over85_pct": 5.3, "under30_pct": 12.9, "grain": 2.66}
k1_r29_Bt192_front.png
   fist  {"px": 12510, "L10": 42.3, "L50": 60.9, "L90": 75.9, "span": 33.6, "chroma": 44.8, "hue": 71.6, "over85_pct": 1.0, "under30_pct": 1.4, "grain": 5.08}
   wrist {"px": 13862, "L10": 26.3, "L50": 57.1, "L90": 80.1, "span": 53.9, "chroma": 43.0, "hue": 70.6, "over85_pct": 5.3, "under30_pct": 12.9, "grain": 2.66}
k1_r29_WA16_front.png
   fist  {"px": 12510, "L10": 35.5, "L50": 52.3, "L90": 65.7, "span": 30.2, "chroma": 43.7, "hue": 66.9, "over85_pct": 0.1, "under30_pct": 3.8, "grain": 4.28}
   wrist {"px": 13862, "L10": 26.3, "L50": 57.0, "L90": 80.1, "span": 53.9, "chroma": 43.0, "hue": 70.6, "over85_pct": 5.3, "under30_pct": 12.9, "grain": 2.65}
k1_r29_WAB_front.png
   fist  {"px": 12510, "L10": 36.8, "L50": 56.2, "L90": 71.8, "span": 35.0, "chroma": 44.5, "hue": 69.0, "over85_pct": 0.5, "under30_pct": 4.4, "grain": 5.11}
   wrist {"px": 13862, "L10": 26.3, "L50": 57.1, "L90": 80.1, "span": 53.9, "chroma": 43.0, "hue": 70.6, "over85_pct": 5.3, "under30_pct": 12.9, "grain": 2.66}
k1_r29_WB_front.png
   fist  {"px": 12510, "L10": 8.5, "L50": 14.4, "L90": 33.3, "span": 24.9, "chroma": 26.1, "hue": 52.8, "over85_pct": 0.0, "under30_pct": 86.5, "grain": 3.93}
   wrist {"px": 13862, "L10": 26.3, "L50": 57.0, "L90": 80.1, "span": 53.9, "chroma": 43.0, "hue": 70.6, "over85_pct": 5.3, "under30_pct": 12.9, "grain": 2.71}

== walker's eye (1.65 m), one frame a state ==
k1_r29e_C.png
   fist  {"px": 762, "L10": 35.0, "L50": 47.2, "L90": 58.4, "span": 23.4, "chroma": 43.3, "hue": 64.6, "over85_pct": 0.0, "under30_pct": 3.5, "grain": 5.96}
   wrist {"px": 579, "L10": 16.4, "L50": 62.0, "L90": 81.0, "span": 64.6, "chroma": 39.9, "hue": 71.2, "over85_pct": 5.7, "under30_pct": 23.7, "grain": 5.35}
k1_r29e_W.png
   fist  {"px": 762, "L10": 34.8, "L50": 45.8, "L90": 57.5, "span": 22.7, "chroma": 43.3, "hue": 64.2, "over85_pct": 0.0, "under30_pct": 0.8, "grain": 6.56}
   wrist {"px": 579, "L10": 16.4, "L50": 62.0, "L90": 81.0, "span": 64.6, "chroma": 39.9, "hue": 71.2, "over85_pct": 5.7, "under30_pct": 23.7, "grain": 5.35}
k1_r29e_WA.png
   fist  {"px": 762, "L10": 32.7, "L50": 45.0, "L90": 57.8, "span": 25.2, "chroma": 42.3, "hue": 63.4, "over85_pct": 0.0, "under30_pct": 4.9, "grain": 6.82}
   wrist {"px": 579, "L10": 16.4, "L50": 62.0, "L90": 81.0, "span": 64.6, "chroma": 39.9, "hue": 71.2, "over85_pct": 5.7, "under30_pct": 23.7, "grain": 5.35}
k1_r29e_WAB.png
   fist  {"px": 762, "L10": 36.0, "L50": 50.7, "L90": 65.6, "span": 29.6, "chroma": 44.3, "hue": 66.4, "over85_pct": 0.0, "under30_pct": 4.9, "grain": 7.92}
   wrist {"px": 579, "L10": 16.4, "L50": 62.0, "L90": 81.0, "span": 64.6, "chroma": 39.9, "hue": 71.2, "over85_pct": 5.7, "under30_pct": 23.7, "grain": 5.35}
k1_r29e_WB2.png
   fist  {"px": 762, "L10": 40.2, "L50": 53.1, "L90": 66.5, "span": 26.3, "chroma": 45.5, "hue": 67.7, "over85_pct": 0.0, "under30_pct": 1.0, "grain": 8.13}
   wrist {"px": 579, "L10": 16.4, "L50": 62.0, "L90": 81.0, "span": 64.6, "chroma": 39.9, "hue": 71.2, "over85_pct": 5.7, "under30_pct": 23.7, "grain": 5.35}

== walk frames 0, 6, 12, 19: per hand, fist against wrist (fistlum29.py) ==
k1_r28w_W_00.png {"fist_z+": {"px": 280, "rgb": [147.8, 88.9, 39.2], "L": 44.51}, "wrist_z+": {"px": 27, "rgb": [135.7, 75.8, 27.3], "L": 39.16}, "fist_z-": {"px": 272, "rgb": [147.9, 92.8, 41.7], "L": 45.84}, "wrist_z-": {"px": 391, "rgb": [164.7, 119.7, 65.7], "L": 60.67}, "fist_minus_wrist_L_z-": -14.83}
k1_r29w_WA_00.png {"fist_z+": {"px": 280, "rgb": [146.5, 88.0, 38.9], "L": 44.2}, "wrist_z+": {"px": 27, "rgb": [135.7, 75.8, 27.3], "L": 39.16}, "fist_z-": {"px": 272, "rgb": [142.8, 89.0, 40.0], "L": 44.96}, "wrist_z-": {"px": 391, "rgb": [164.7, 119.7, 65.7], "L": 60.67}, "fist_minus_wrist_L_z-": -15.71}
k1_r29w_WB2_00.png {"fist_z+": {"px": 280, "rgb": [170.7, 111.4, 52.0], "L": 53.44}, "wrist_z+": {"px": 27, "rgb": [135.7, 75.8, 27.3], "L": 39.16}, "fist_z-": {"px": 272, "rgb": [164.3, 108.3, 50.4], "L": 52.09}, "wrist_z-": {"px": 391, "rgb": [164.7, 119.7, 65.7], "L": 60.67}, "fist_minus_wrist_L_z-": -8.58}
k1_r28w_W_06.png {"fist_z+": {"px": 332, "rgb": [151.1, 91.5, 40.5], "L": 45.56}, "wrist_z+": {"px": 36, "rgb": [157.4, 92.6, 34.2], "L": 46.25}, "fist_z-": {"px": 350, "rgb": [151.9, 96.3, 43.7], "L": 47.3}, "wrist_z-": {"px": 497, "rgb": [168.5, 122.7, 67.1], "L": 61.23}, "fist_minus_wrist_L_z+": -0.69, "fist_minus_wrist_L_z-": -13.93}
k1_r29w_WA_06.png {"fist_z+": {"px": 332, "rgb": [149.4, 90.2, 40.1], "L": 45.12}, "wrist_z+": {"px": 36, "rgb": [157.4, 92.6, 34.2], "L": 46.25}, "fist_z-": {"px": 350, "rgb": [143.6, 90.9, 42.0], "L": 46.03}, "wrist_z-": {"px": 497, "rgb": [168.5, 122.7, 67.1], "L": 61.23}, "fist_minus_wrist_L_z+": -1.13, "fist_minus_wrist_L_z-": -15.2}
k1_r29w_WB2_06.png {"fist_z+": {"px": 332, "rgb": [173.8, 114.3, 53.6], "L": 54.51}, "wrist_z+": {"px": 36, "rgb": [157.4, 92.6, 34.2], "L": 46.25}, "fist_z-": {"px": 350, "rgb": [167.5, 111.4, 52.2], "L": 53.26}, "wrist_z-": {"px": 497, "rgb": [168.5, 122.7, 67.1], "L": 61.23}, "fist_minus_wrist_L_z+": 8.26, "fist_minus_wrist_L_z-": -7.97}
k1_r28w_W_12.png {"fist_z+": {"px": 411, "rgb": [154.3, 94.0, 41.8], "L": 46.61}, "wrist_z+": {"px": 40, "rgb": [190.6, 125.1, 49.3], "L": 58.29}, "fist_z-": {"px": 448, "rgb": [157.5, 101.4, 46.6], "L": 49.37}, "wrist_z-": {"px": 646, "rgb": [169.4, 122.8, 66.4], "L": 60.95}, "fist_minus_wrist_L_z+": -11.68, "fist_minus_wrist_L_z-": -11.58}
k1_r29w_WA_12.png {"fist_z+": {"px": 411, "rgb": [152.1, 92.5, 41.2], "L": 46.06}, "wrist_z+": {"px": 40, "rgb": [190.6, 125.1, 49.3], "L": 58.29}, "fist_z-": {"px": 448, "rgb": [151.1, 97.9, 48.4], "L": 48.41}, "wrist_z-": {"px": 646, "rgb": [169.4, 122.8, 66.4], "L": 60.95}, "fist_minus_wrist_L_z+": -12.23, "fist_minus_wrist_L_z-": -12.54}
k1_r29w_WB2_12.png {"fist_z+": {"px": 411, "rgb": [175.6, 115.8, 54.5], "L": 55.18}, "wrist_z+": {"px": 40, "rgb": [190.6, 125.1, 49.3], "L": 58.29}, "fist_z-": {"px": 448, "rgb": [172.5, 116.2, 55.2], "L": 55.13}, "wrist_z-": {"px": 646, "rgb": [169.4, 122.8, 66.4], "L": 60.95}, "fist_minus_wrist_L_z+": -3.11, "fist_minus_wrist_L_z-": -5.82}
k1_r28w_W_19.png {"fist_z+": {"px": 521, "rgb": [158.3, 97.1, 43.3], "L": 47.76}, "wrist_z+": {"px": 65, "rgb": [217.0, 161.1, 70.3], "L": 70.13}, "fist_z-": {"px": 591, "rgb": [163.4, 106.8, 49.7], "L": 51.49}, "wrist_z-": {"px": 863, "rgb": [171.8, 123.6, 65.7], "L": 60.54}, "fist_minus_wrist_L_z+": -22.37, "fist_minus_wrist_L_z-": -9.05}
k1_r29w_WA_19.png {"fist_z+": {"px": 521, "rgb": [155.1, 94.9, 42.5], "L": 47.16}, "wrist_z+": {"px": 65, "rgb": [217.0, 161.1, 70.3], "L": 70.13}, "fist_z-": {"px": 591, "rgb": [155.8, 102.0, 49.4], "L": 50.29}, "wrist_z-": {"px": 863, "rgb": [171.8, 123.6, 65.7], "L": 60.54}, "fist_minus_wrist_L_z+": -22.97, "fist_minus_wrist_L_z-": -10.25}
k1_r29w_WB2_19.png {"fist_z+": {"px": 521, "rgb": [178.0, 117.9, 55.5], "L": 55.99}, "wrist_z+": {"px": 65, "rgb": [217.0, 161.1, 70.3], "L": 70.13}, "fist_z-": {"px": 591, "rgb": [177.5, 121.0, 58.1], "L": 56.93}, "wrist_z-": {"px": 863, "rgb": [171.8, 123.6, 65.7], "L": 60.54}, "fist_minus_wrist_L_z+": -14.14, "fist_minus_wrist_L_z-": -3.61}
```

## Model costs (MEASURED from each glb)

```
C (installed)    2808912 bytes   66456 triangles   42923 points   1 meshes  0 images in file  sha256 314eb5e40f0553b2bed1f6b814ea43939e1e4934d8ab089eba4ceec15cc3c30a
W                2808916 bytes   66456 triangles   42923 points   1 meshes  0 images in file  sha256 795e0d41c198c542c3efcfb402b8b1f7ec7c16b4ee4ead5e340f1cb9a54e1387
W+A              2808916 bytes   66456 triangles   42923 points   1 meshes  0 images in file  sha256 c35a0ebe0647e0fa5f334a8a0ddc5e2f1caa2c9b13619763dcd9bea005e7a28a
W+B (175)        2808916 bytes   66456 triangles   42923 points   1 meshes  0 images in file  sha256 4d1a5c92f7aa720f71011269c71bd23b4dc9db427a8607b300e5450ee0510b06
A+B              2808916 bytes   66456 triangles   42923 points   1 meshes  0 images in file  sha256 78395d08c26ea05c2c46d9d7f631818a18a11b51a0e64c2704e39ea5b49f8ce2
B at 145         2808916 bytes   66456 triangles   42923 points   1 meshes  0 images in file  sha256 b82f293f4cba4cd523cbccce52227753b855ff30fd442c8bb11512f887a7e2a7
B at 192         2808916 bytes   66456 triangles   42923 points   1 meshes  0 images in file  sha256 0fadbb5a96ef845b1796cd862ee16ddbc5a788b816a5a82821d30dbd82a72523
A at 1.6         2808916 bytes   66456 triangles   42923 points   1 meshes  0 images in file  sha256 67e9d2e6618c9599eb057b9bb75b91971d3e62a2d24d7ac0a0e5aeb9d78f5eba
```

## Render budget (each job counted before it was started)

```
04:09:10 round 29: free 1048 MB at the start; planned writes: three trial states x (gallery still 6 MB, whole-figure still 6 MB, 20 walk frames 22 MB) = about 100 MB, proof pictures in git about 40 MB; reserve for this round 900 MB (round 28's 1,050 cannot be kept with these writes; the watcher stops a job under 800)
04:09:30 look WB started: free 1048 MB, peak allowed 15 MB, left at the worst 1033 MB (reserve 900 MB)
04:12:38 look WB ended: free 1043 MB
04:12:38 still WB (front) started: free 1043 MB, peak allowed 30 MB, left at the worst 1013 MB (reserve 900 MB)
04:14:45 still WB (front) ended: free 1034 MB
04:14:45 walk WB started: free 1034 MB, peak allowed 45 MB, left at the worst 989 MB (reserve 900 MB)
04:19:32 walk WB ended: free 1022 MB
04:19:32 walk WB stopped by me after 7 frames: the first B (the wrist's own map values on the fist) drew the fists far darker than the wrist in both stills; its walk is not worth the render time
04:19:52 look WA started: free 1022 MB, peak allowed 15 MB, left at the worst 1007 MB (reserve 900 MB)
04:22:55 look WA ended: free 1016 MB
04:22:55 still WA (front) started: free 1016 MB, peak allowed 30 MB, left at the worst 986 MB (reserve 900 MB)
04:25:08 still WA (front) ended: free 1002 MB
04:25:08 walk WA started: free 1002 MB, peak allowed 45 MB, left at the worst 957 MB (reserve 900 MB)
04:30:46 queued WA16 (fingers at strength 1.6, front still only: is a stronger A readable where 1.0 reads small); planned writes this round so far about 60 MB of stills
04:36:19 walk WA ended: free 957 MB
04:36:42 still Bt175 (front) started: free 956 MB, peak allowed 30 MB, left at the worst 926 MB (reserve 900 MB)
04:38:15 working copies removed: 49 (kept, not in the pushed tip: 0); free 954 -> 1074 MB
04:38:49 still Bt175 (front) ended: free 1074 MB
04:39:11 still Bt145 (front) started: free 1073 MB, peak allowed 30 MB, left at the worst 1043 MB (reserve 900 MB)
04:41:20 still Bt145 (front) ended: free 1067 MB
04:41:41 still Bt192 (front) started: free 1067 MB, peak allowed 30 MB, left at the worst 1037 MB (reserve 900 MB)
04:43:02 second queue (r29chain2.sh) waits for the first to end; adds the job eye: one frame 1360x765 from the walker's eye height 1.65 m (about 1.7 MB a state). Planned writes still to come about 150 MB; free now 1065 MB
04:43:47 still Bt192 (front) ended: free 1062 MB
04:44:07 still WA16 (front) started: free 1061 MB, peak allowed 30 MB, left at the worst 1031 MB (reserve 900 MB)
04:44:25 chosen for W+B by the three front probes: open faces at 175 (fist against wrist: median L* 57.3 against 57.1, hue 69.8 against 70.6); its front still is the probe's own (same glb). Queued: WB look, walk, eye (about 40 MB); WAB look, front, eye (about 14 MB)
04:44:36 the W+B state is drawn under the name WB2 (stills k1_r29_WB2_*, k1_r29w_WB2_*): the names k1_r29_WB_* are the withdrawn first try's and are kept
04:46:12 still WA16 (front) ended: free 1048 MB
04:46:36 eye C started: free 1047 MB, peak allowed 5 MB, left at the worst 1042 MB (reserve 900 MB)
04:46:45 queued Bt145 look (the deeper level of B at the gallery camera, beside 175; about 6 MB)
04:48:05 eye C ended: free 1046 MB
04:48:25 eye W started: free 1045 MB, peak allowed 5 MB, left at the worst 1040 MB (reserve 900 MB)
04:49:53 eye W ended: free 1044 MB
04:50:13 eye WA started: free 1044 MB, peak allowed 5 MB, left at the worst 1039 MB (reserve 900 MB)
04:51:41 eye WA ended: free 1042 MB
04:52:00 look WB2 started: free 1042 MB, peak allowed 15 MB, left at the worst 1027 MB (reserve 900 MB)
04:55:04 look WB2 ended: free 1036 MB
04:55:04 walk WB2 started: free 1036 MB, peak allowed 45 MB, left at the worst 991 MB (reserve 900 MB)
05:06:22 walk WB2 ended: free 1002 MB
05:06:22 eye WB2 started: free 1002 MB, peak allowed 5 MB, left at the worst 997 MB (reserve 900 MB)
05:07:56 eye WB2 ended: free 994 MB
05:08:19 look WAB started: free 994 MB, peak allowed 15 MB, left at the worst 979 MB (reserve 900 MB)
05:11:28 look WAB ended: free 989 MB
05:11:28 still WAB (front) started: free 989 MB, peak allowed 30 MB, left at the worst 959 MB (reserve 900 MB)
05:13:33 still WAB (front) ended: free 981 MB
05:13:33 eye WAB started: free 981 MB, peak allowed 5 MB, left at the worst 976 MB (reserve 900 MB)
05:15:00 eye WAB ended: free 978 MB
05:15:21 look Bt145 started: free 978 MB, peak allowed 15 MB, left at the worst 963 MB (reserve 900 MB)
05:18:28 look Bt145 ended: free 973 MB
```

## Proof pictures and motion (branch `agent/king1-proofs-round29`, never merged)

Commit `9f27bce71efeaeaf43f3d7ba92713d4bb52fe246`. Each file's sha256 is read back from git (`git cat-file`):

| File under `proofs/king1/round29/` | sha256 | bytes |
|---|---|---|
| `r29_front_fists_W_B145_B175_B192.png` | `53a1a40d1a7f283cdac6534603e60daa095d4fd853f1e64ff01a8d7a4d50e3a8` | 263809 |
| `r29_front_fists_W_WA_Bfirst.png` | `96b4deee5cf4009b47c65dd858ef91c43fd2506f7dc9f520be77751a0857403b` | 576796 |
| `r29_front_fists_W_WA_WB_AB.png` | `8e728fcf8ae6a9d9c4c076e8340ca80d1342fdabf849c8ab1a5bd86030844cdc` | 253157 |
| `r29_gallery_eye_C_W_WA_Bfirst.png` | `d85e470dac27d44357d78b3e5da26b865c9a0faf9f1767161fe3c76ad9d29e6f` | 520311 |
| `r29_gallery_eye_C_W_WA_WB.png` | `c131dbac24bc5a7031150bf14488eafbb8e59dd82245f97aa6970f7f3ab1b346` | 527362 |
| `r29_gallery_eye_C_W_WA_WB_AB.png` | `8a4da36c4927abebb7901d381f042f486a8fd1024b0515a6256aa35e32aa8fcd` | 462364 |
| `r29_gallery_eye_W_B145_B175.png` | `d03068849dd28cfe0a8dc15e22a3a8a2d1c884cb7a1577438f27313dc9bdf58f` | 500484 |
| `r29_ref_fists_TD_W_WA_WB.png` | `4cb5200e69a83e5b5389024f13a96897d6d55f3853108ad0929ec28fe46713f5` | 351115 |
| `r29_ref_fists_TD_W_WA_WB_AB.png` | `de2c2675083f25866806050c918b144a109fbeb1d7177317d099e9cbcdddf1e7` | 375238 |
| `r29_walk_C_W_WA_WB.mp4` | `845741b745e4792985d2c1a740f4aa909700bcf17e2dba6034d6e9fa6409ea21` | 1918923 |
| `r29_walk_frames_C_W_WA.png` | `af4892b46d5bbc51eae4e14298b45b6e9d654dca78664459910291ec595bc625` | 1089933 |
| `r29_walk_frames_C_W_WA_WB.png` | `e04324376c8464246db69f4f7c0de48db4e5d147231437eaf5540241ef253b5d` | 1454265 |
| `r29_walker_eye_C_W_WA_WB_AB.png` | `3c40ba4b0ce363e77605c1888948a0f693bb3dce2fa4bbf6f40168082508c35a` | 161232 |

C = the installed king; W = C with the fists shorter along their rods (round 28's trial, this round's baseline); WA = W with trial A (fingers); WB = W with trial B (fist surface, open faces at 175); AB = both (A+B's glb); B145, B175, B192 = trial B with open faces at 145, 175 (= WB), 192; TD = the approved T-D's own pixels; walker_eye = one frame from the walker's eye height (1.65 m), the others named gallery_eye are the gallery look camera; Bfirst = the withdrawn first try of B. Original finish, maps and room in all. Strips are native cuts side by side in the order of the file's name, no marks. Motion is silent.

## Gates

Run on the committed tree with the installed (untouched) king, after every render job had ended; `dist` re-built from that tree first.

```
tree 078164610fc0ccda92f1234ec2c3c3b6808ad917 start 05:19:36
typecheck exit 0
dist-check exit 0
still-fresh exit 0
end 05:23:17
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
free disk: 0.9 GB; work.freeDiskGb asks 10 GB -- SHORT

 ✓ tools/still-fresh.test.mjs (1 test) 209505ms
   ✓ Engine.still() freshness across views (Task 80) > gallery.look after gallery.look.clay (and after other views) in one Engine matches a fresh Engine pixel for pixel  209503ms

 Test Files  1 passed (1)
      Tests  1 passed (1)
   Start at  12:19:47
   Duration  210.33s (transform 111ms, setup 0ms, collect 540ms, tests 209.50s, environment 0ms, prepare 82ms)

```

- `git status` after the last job: 0 changed files under `public`, `src`, `pipeline`.
- `__pycache__` under `pipeline`: 0.
- No file imports `bpy`: 0 under `pipeline/kings/king1`.

## `left_1` (unchanged this round)

exposure 0.94, contrast 1.75, roughnessFloor 0.32, mirrorFill 0.68, kneeStart 0.33, kneeCeiling 2.6, cavityFloor 0.6, grainRoughness 0.02, grainColour 0.02, paintContrast 0.

## Open and UNKNOWN

- No benefit is claimed for A or for B. Both are trials for the lead's eye; neither is installed.
- A, STATED: close (front detail) the fingers and thumbs differ from one another and the equal steps are gone by measure, but the hand seen from its back still reads as a row of ridges, at strength 1.0 and at 1.6. The mesh has few rows across each finger; a knuckle line and a pad are small moves on it. In the 20 walk frames and from the walker's own height A does not read (the fists are about 45 pixels wide there).
- A, UNKNOWN: whether a re-cut hand (more rows of mesh, fingers modelled one by one around each rod) would read at the gallery camera; this trial only moves the present points.
- B, MEASURED: at 175 the fists' middle lightness and hue come near the wrists' (numbers above), their range does not (span about 33 against 54 to 64). STATED: they still read smoother than the arms.
- B's weakness, MEASURED: the open-face values lie on a few texels at a chart's edge of the arm, where the metal value falls from 230 to 194 and the albedo is lighter; so part of the lift is a paler, less metallic gold, not only less occlusion. Within the present maps the arm's speckle and an open occlusion do not meet (`b3probe.py`), so no version of B that keeps the textures can give the fists the arm's speckle. The fists' own unwrap or maps would be needed: a texture change, outside this brief, not made.
- B, UNKNOWN: how the chart-edge texels behave at other distances and mip levels than the ones drawn (gallery camera, front, the 20 walk frames, the walker's-eye frame).
- STATED: why the first try of B (the wrist's own median values) drew the fists far too dark: the wrists are bright by the torch's direct gleam, the fists are lit mostly by the room's baked light, which occlusion cuts. The normals were checked and are sound (MEASURED); the cause itself was not isolated by a test.
- STATED: T-D's fists are one form with the arm; ours are separate pieces set on the wrist. Neither trial changes that.
- A+B, STATED: at the gallery camera and in front it shows the darkest lines between the fingers of the four states; whether that reads as fingers or as harsher ridges is for the lead's eye. Beside T-D's fists (the reference detail) none of the four comes near: T-D's fingers curl round the rod and the hand is one form with the arm.
- Stray pixels, cause UNKNOWN: W+B's gallery still differs from W's in 14 single pixels outside the fists by more than 4 levels (largest 21), at the torches' flames; W+A's has none. B changes only the fists' first UV set.
- Correction: heartbeat 1's "58,096 triangles" is the gold-skin primitive alone; the whole file has 66,456 triangles and 42,923 points, equal in every state.
- W+B's seconds a frame in the walk (31.04) were read while my own measuring scripts ran beside it; an upper reading.
- In the walk and eye measures the masks are W's outline for every state, so C's longer fists are read through W's outline.
- A+B was drawn as stills only (gallery camera, front, walker's eye). A walk for A+B was judged not justified: A does not read in the walk, so A+B's walk would repeat W+B's.
- C and W in the comparisons are round 28's stills and walk frames. This round's tree was checked to draw C equal to round 28's in the king's part (MEASURED, notes); they were not all drawn again.
- UNKNOWN: the frame rate on a player's machine. The counts that set the cost are equal in every state (same triangles, points, maps, one material); no frame was timed in a live player. Load and draw seconds are single readings of the film-tier harness, not a live game.
- NOT done this round: the upper lip (by the brief), the forearms' depth before the chest, the flat shoulder, the face's height against the sheet. S and U are kept as they were and were not drawn again.
- The freshness test has failed once under load in an earlier round by one pixel (cause UNKNOWN); it is run here only after every render has ended.
- Disk: about 0.97 GB free through the round against the 10 GB the project's own check asks (it prints SHORT in the gate log); each job was budgeted against a 900 MB reserve and none was refused.
- The gates ran on tree `07816461` (main `c9dd9c93` merged). The commits after it add files under `reports/king1/` only.
