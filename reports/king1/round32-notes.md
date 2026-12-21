# King 1, round 32: notes

Rows stay `stand-in`. Trials only: nothing installed, no global bake, no acceptance asked, no score. MEASURED = read by code from the mesh, the map, the scene or a still; STATED = my own reading of a picture or of a cause; UNKNOWN = not established. Clock times are Mountain Time, read from the machine.

## Names

- **C**: the installed king (round 25; `public/assets/gallery/bay1/king_left1.glb`, sha256 `314eb5e4…`), with the installed maps.
- **H3e**: round 31's trial hand shape (`out/work/king1/shape31/WH3e`, uninstalled), drawn in gold with round 30's trial fist charts (`shape31/WH3eM2`, maps `maps30/M2_205`: the fists' own four 256-texel squares, the forearm's gold at one occlusion level, 205). This is "untreated".
- **T1, Ta, Tb, Tc, Td**: this round's trial gap treatment at five settings, each a new occlusion channel for the same four squares and nothing else. **Tc** is the one drawn through every view (walk, front, the whole 18-frame take, gold and clay). **Td** is the gentler setting I would put forward after seeing Tc's failures; it has walk (gold, clay) and front stills, one frame at the passing position, and frames 06 to 17 of the take, not the whole take (section 5). None is installed or committed (the sheets lie under `out/work/king1/maps32/`).

## 1. Installed king against H3e at walking and passing size

MEASURED (outlines through the stills' own cameras, `round32-logs/sil31_C.log` and round 31's `sil31_WH3e.log`; pixels of a 1360 x 765 frame):

| view | hand | C seen area, box | H3e seen area, box |
|---|---|---|---|
| walk still | chest side | 701 px, 24.9 x 38.6 | 395 px, 21.2 x 28.2 |
| walk still | far side | 703 px, 33.0 x 43.0 | 360 px, 25.6 x 32.1 |
| pass frame 00 | chest side | 1397 px, 37.8 x 52.2 | 710 px, 33.9 x 36.2 |
| pass frame 00 | far side | 1631 px, 44.6 x 60.9 | 893 px, 35.8 x 47.5 |
| pass frame 17 | chest side | 1252 px, 45.0 x 52.9 | 490 px, 32.6 x 28.0 |
| pass frame 17 | far side | 2002 px, 45.5 x 68.2 | 1197 px, 38.4 x 54.1 |

- H3e's fists show about half the area of the installed ones (44 to 61 % less). Round 31 measured only the step from trial W to H (fist box not grown); the larger step is from the installed king to W, which I had not set beside it before.
- Thumb's share of the chest fist at the walk still: C 20.5 %, H3e 6.7 %. Fingers seen on the far fist: C 3, H3e 4.
- In gold (fist30 measures on the stills; `ridge` = spread of L* at finger width, `line` = how far those ridges run one way, 0 to 1):

| still | hand | C: L50, ridge, line | H3e untreated: L50, ridge, line |
|---|---|---|---|
| walk | chest | 49.1, 4.53, 0.043 | 65.5, 6.17, 0.166 |
| walk | far | 42.7, 6.36, 0.195 | 41.9, 7.06, 0.129 |
| pass frame 09 | chest | 54.5, 4.18, 0.168 | 68.7, 7.43, 0.536 |
| pass frame 09 | far | 57.5, 5.57, 0.165 | 60.3, 5.99, 0.196 |
| front | chest | 55.9, 4.54, 0.187 | 67.1, 8.61, 0.332 |
| front | far | 51.7, 5.19, 0.331 | 54.6, 5.45, 0.212 |

- H3e's chest fist is 11 to 16 L* lighter than the installed one in every view, and lighter than its own forearm at the front still (fist minus wrist L50: C -3.2, H3e +2.7).

STATED (enlarged 3 to 6 times for my own reading; the proofs are the whole native frames):
- The installed fists read as two large ribbed lumps: strong and present at walking size, but the ridges read as bands, not fingers.
- H3e's fists read smaller and slimmer; in the passing view the far hand's fingers close round the rod. Untreated they look pale and flat beside the forearm, and small against the wrist block.
- At the walk still's own size (fist 21 to 26 px wide) neither reads as a hand with fingers at a glance; what a walker gets there is mass and tone.

## 2. The treatment

What it is (MEASURED from the tool's own log, `round32-logs/fistgaps_*.json`): `pipeline/kings/king1/fistgaps_king1.py` (numpy and scipy only, no bpy, no ray bake). For every texel under a triangle of a fist's own eight pieces it takes the place and normal on H3e, looks for the nearest surface of another piece of the same hand, or of its rod, that stands above the texel's own surface, and lowers the occlusion channel there by how narrow that gap is. Colour, normal, roughness and metal, every texel outside the four squares, the glb, the loader, the finish (`left_1`) and the room are untouched. Why occlusion: the king's finish already reads that channel as "cavity" (colour falls toward `cavityFloor`, roughness rises), so the gap is told to the finish without changing the finish.

| | T1 | Ta | Tb | Tc | Td |
|---|---|---|---|---|---|
| lowest occlusion | 40 | 30 | 25 | 30 | 40 |
| gap fully dark under / open over | 2 / 14 mm | 2 / 18 mm | 2 / 22 mm | 2 / 18 mm | 2 / 14 mm |
| neighbour must stand over the surface by | 20 deg | 10 deg | 5 deg | 10 deg | 20 deg |
| seams between the hand's blocks count | yes | yes | yes | no | no |
| texels changed (of 53,093 under the fists) | 35,028 | 40,044 | 42,515 | 35,107 | 30,103 |
| occlusion of changed texels after (10/50/90 %) | 40/67/174 | | | 30/54/160 | 40/70/178 |
| texels changed outside the four squares | 0 | 0 | 0 | 0 | 0 |
| texels raised; other channels | 0; equal | 0; equal | 0; equal | 0; equal | 0; equal |

- Gaps found on H3e (Tc, both hands): 10 % under 1.8 mm, median 5.9 mm, 90 % under 14.8 mm; 14,964 and 15,218 texels have a gap in reach.
- A second run gives the same file (T1 and Ta checked by sha256).
- Foreseen by geometry and UV alone before any render (`round32-logs/seen32.py`): at the walk still Tc puts 75 of the chest fist's 395 seen pixels and 39 of the far fist's 360 in deep cavity; Td 48 and 21.

## 3. Treated against untreated (same shape, same cameras, same take)

MEASURED (`round32-logs/r32_diff_*.json`, `r32_fist_*.log`):

- Locality in the picture: between untreated and treated stills the forearm skin beside both wrists changed by 0.0 L* at the walk still (at most 0.13 at the front still); in the rest of the frame no pixel changed by more than 3 L* at the walk and front stills, and at most 2 pixels did in any measured pass frame. The render repeats itself, so the difference is the treatment alone.
- Tc, gold:

| view | hand | L10/L50/L90 untreated | treated | pixels over 8 L* darker | ridge | line |
|---|---|---|---|---|---|---|
| walk | chest | 49.2 / 65.5 / 75.4 | 28.9 / 58.8 / 74.4 | 37.9 % | 6.17 to 8.11 | 0.166 to 0.396 |
| walk | far | 30.0 / 41.9 / 58.5 | 22.6 / 34.6 / 54.9 | 28.0 % | 7.06 to 6.76 | 0.129 to 0.097 |
| pass 09 | chest | 52.8 / 68.7 / 77.1 | 40.4 / 61.3 / 75.9 | 27.9 % | 7.43 to 8.18 | 0.536 to 0.333 |
| pass 09 | far | 37.4 / 60.3 / 74.0 | 29.5 / 51.4 / 72.1 | 26.8 % | 5.99 to 6.98 | 0.196 to 0.121 |
| front | chest | 45.0 / 67.1 / 77.7 | 27.4 / 59.6 / 75.9 | 25.4 % | 8.61 to 8.77 | 0.332 to 0.396 |
| front | far | 31.9 / 54.6 / 72.6 | 16.7 / 45.2 / 70.9 | 24.9 % | 5.45 to 6.66 | 0.212 to 0.072 |

- Td, gold:

| view | hand | L10/L50/L90 untreated | treated | pixels over 8 L* darker | ridge | line |
|---|---|---|---|---|---|---|
| walk | chest | 49.2 / 65.5 / 75.4 | 34.6 / 61.8 / 74.9 | 24.8 % | 6.17 to 7.42 | 0.166 to 0.299 |
| walk | far | 30.0 / 41.9 / 58.5 | 26.2 / 36.6 / 56.7 | 20.8 % | 7.06 to 6.51 | 0.129 to 0.084 |
| one frame at pass 09's place | chest | 53.4 / 69.2 / 77.5 | 48.4 / 65.2 / 76.8 | 17.7 % | 7.38 to 7.58 | 0.534 to 0.379 |
| one frame at pass 09's place | far | 38.2 / 61.2 / 74.6 | 34.7 / 55.6 / 73.4 | 18.3 % | 5.95 to 6.29 | 0.197 to 0.149 |
| front | chest | 45.0 / 67.1 / 77.7 | 38.1 / 62.6 / 76.5 | 16.5 % | 8.61 to 8.43 | 0.332 to 0.395 |
| front | far | 31.9 / 54.6 / 72.6 | 26.1 / 49.2 / 71.3 | 16.6 % | 5.45 to 5.84 | 0.212 to 0.145 |

  The "one frame" rows are a single frame drawn from where pass frame 09 stands, at the engine's first tick, for the untreated sheet and for Td alike. It is not a frame of the take: against the take's frame 09 the untreated single frame differs (torch flicker; 4,773 of 1,040,400 pixels by more than 8 levels).
- Pixels under L* 25 on the far fist: walk untreated 3.2 %, Td 6.0 %, Tc 15.6 %; front 1.3 %, Td 8.4 %, Tc 16.0 %.
- The fist's tone against the forearm's (fist minus wrist L50, front still): installed -3.2, untreated +2.7, T1 -2.1, Td -1.8, Tc -5.2.
- Clay, walk still (pixels over 3 L* darker, and over 8): Tc chest fist 43.6 % (17.6 %), far 31.6 % (16.0 %); Td chest 31.7 % (6.9 %), far 24.4 % (4.4 %). Wrists 0.0; rest of frame 0 pixels over 3.
- Clay, the take with Tc (frames 00, 06, 09, 12, 17): chest fist 28.9 to 34.4 % of pixels over 3 L* darker, far 27.0 to 29.8 %; wrists 0.0; rest of frame 0 pixels over 3.

## 4. Failures, kept

- **Tb** (strongest): the far fist goes black at the walk still (pixels under L* 25 from 3.2 % to 24.8 %). MEASURED. Not taken further.
- **Ta**: darkens the seams between the hand's blocks as if they were finger gaps; far fist `line` 0.129 to 0.026 at the walk still. MEASURED. Replaced by Tc (0.097), the same without those seams.
- **T1**: the same fault at the gentler strength (far fist `line` 0.129 to 0.004 at the walk still). MEASURED. Replaced by Td.
- **Tc, far fist**: no gain. `line` falls in every view (walk 0.129 to 0.097, pass 0.196 to 0.121, front 0.212 to 0.072) and pixels under L* 25 rise (walk 3.2 to 15.6 %, front 1.3 to 16.0 %). The far fist already stands in shade; the lowered occlusion takes its gaps to black. MEASURED.
- **Tc at the front still's size**: the gaps read as drawn dark lines round the fingers, harder and darker than the soft brown creases between the fingers in `T-D`. STATED (enlarged twice; the half-size frames with `T-D` are in the proofs).
- **Td, far fist**: still no gain in `line` (walk 0.129 to 0.084, front 0.212 to 0.145), though it does not go black. MEASURED.
- **Both, chest fist in passing**: `ridge` rises but `line` falls (Tc 0.536 to 0.333 in the take; Td 0.534 to 0.379 in the single frame): the treatment darkens round each finger as well as between them, so the dark runs more than one way; the untreated fist's straight light-and-shade rows already scored high. MEASURED; the cause is STATED.
- **Td at the front still's size**: thinner, browner lines than Tc's and nearer `T-D`, but still lines laid on a pale flat fist, not `T-D`'s rounded fingers with their own highlights. STATED.
- **Size**: no treatment answers that H3e's fists are about half the installed ones in seen area. MEASURED above; whether that is too small is the reviewer's call.
- **Td's whole take was refused** by the queue's own check at 08:57:22 (640 MB free after the build, 44 counted, reserve 600). Not drawn. MEASURED.
- One pass took 43 MB against the 42 counted for it; the reserve was never entered.

## 5. Which one

STATED: of the five, **Td** is the one I would put forward: at walking size it tells nearly as much as Tc on the chest fist (`line` 0.299 against 0.396; untreated 0.166), it keeps more of the far fist out of the black (pixels under L* 25 at the walk still 6.0 % against 15.6 %), it brings the fist's tone to the forearm's without overshooting, and at the front still it is the closest to `T-D`. Tc has the fuller proof (the whole take, gold and clay); Td differs from it only in strength, by the same tool and rule.

Td in the take (MEASURED; `round32-logs/r32_diff_pass_Td_*.json`, `r32_fist_pass_Td.log`): its whole 18-frame pass was refused for room, so frames 06 to 17 of the same take were drawn instead (`walk32b.mjs`: the engine stepped through frames 00 to 05 undrawn, so ticks and cameras are the take's own). Outside the fists Td's frames equal the untreated take's: wrists 0.0, at most 1 pixel over 3 L* in frames 06, 09, 12 and 17.

- Frame 09: chest fist L50 68.7 to 64.1, ridge 7.43 to 7.66, `line` 0.536 to 0.382; far fist 60.3 to 54.6, 5.99 to 6.37, 0.196 to 0.150.
- Frame 17: chest `line` 0.543 to 0.414, far 0.250 to 0.165.
- Pixels over 8 L* darker across those four frames: chest 17.6 to 22.5 %, far 18.4 to 20.6 % (Tc 26.3 to 31.2 % and 26.0 to 28.6 %). Pixels under L* 25 on the far fist: at most 1.1 % (Tc 4.9 %).

STATED (enlarged three times, diagnosis only): in passing Td's gaps read as soft brown separations between fingers that close round the rod; Tc's read darker and harder.

UNKNOWN: whether any map-only line is enough for `T-D`'s hands at the front still's size; how it reads in motion in the live engine (fps not measured).

## 6. `left_1`

Unchanged: exposure 0.94, contrast 1.75, roughnessFloor 0.32, mirrorFill 0.68, kneeStart 0.33, kneeCeiling 2.6, cavityFloor 0.6, grainRoughness 0.02, grainColour 0.02, paintContrast 0.
