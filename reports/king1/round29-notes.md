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
