# King 1, round 32: details

Rows stay `stand-in`. Trials only: nothing installed, no acceptance asked, no score. Words: MEASURED = read by code from the mesh, the scene or a still; STATED = my own reading of a picture or of a cause; UNKNOWN = not established.

## What the round asked, and what was done

| Asked (round 32 brief, 7:49 AM MT) | Done | Where |
|---|---|---|
| Compare the installed round-25 king with proposed WH3e at actual walking and passing scale | Walk stills (1360x765) and the passing take (18 frames, 1360x765) drawn for both, gold; walk in clay for both; outlines measured through the same cameras | `k1_r32_walk_gold_C_H3e_H3eTc.png`, `k1_r32_walk_clay_C_H3e_H3eTc.png`, `k1_r32_pass_gold_C_H3e_H3eTc.mp4` (no clay pass of the installed king was drawn); `round32-logs/sil31_C.log` |
| Fit a single localized finger-gap material treatment to the new finger layout | Tool `pipeline/kings/king1/fistgaps_king1.py`: gaps found on H3e's own finger pieces, told to the occlusion channel inside the fists' four map squares only; settings T1, Ta, Tb tried, then Tc (Ta without block seams) drawn through every view, then the gentler Td (T1 without block seams), which is the one I put forward | notes below; `round32-logs/fistgaps_*.json` |
| Keep cameras, face, rods, forearms, pose, lighting and gold response fixed | Shape is H3e as left by round 31; cameras are the stills' own; `left_1`, loader, shader, room untouched; wrists and the rest of each frame measured unchanged between untreated and treated | `round32-logs/r32_diff_*.json` |
| Show untreated and treated gold and clay while walking at native size, and a passing view of the same take (H3e itself, not H3b) | Walk stills: untreated and treated (Tc and Td), gold and clay. Passing take, 18 frames: H3e clay, H3e gold untreated, Tc gold, Tc clay. Td: one frame at the passing position and frames 06 to 17 of the take in gold; its whole take was refused for room | proofs list below |
| Preserve and report any failure | Tb (far fist goes black), Ta and T1 (block seams), Tc's own failures (far fist; drawn-line look at the front still's size), Td's (far fist; still lines, not T-D's rounded fingers) and the refused take kept and named | notes below |
| Do not install on main or make a new global bake | Nothing installed; no bake; five texels-only trial sheets under `out/work/king1/maps32/` (not committed) | `git status` in the gates section |
| Reserve binding; count bytes before a large write; only verifiably reproducible unused scratch makes room | Reserve 600 MB kept by the queue for every job; the tool reads the free bytes before it writes; removed: the npm download cache (re-fetch checked), local copies of pushed proof composites (each read back equal from the pushed commit first) and my own diagnosis enlargements (remade by `crop32.py` from stills that are kept) | budget and room logs below |
| Use T-D, LOOK and 04-LOOK | Read; T-D stands beside the front stills | `k1_r32_front_half_C_H3e_H3eTc_TD.png` |
| Small set of native unmarked stills and an uncut silent motion proof, failures too, checksums from originals | Whole frames side by side, nothing drawn on them; walk composites at native size (cells equal the stills pixel for pixel), front composites at half size (said in each name); films are whole frames at native size, silent, one take played once | proofs list and the stills' sha256 below |
| No new clone; existing machine and branch | Same checkout; branch `agent/king1-round32` cut from round 31's tip | commits list below |
| Push work and newest looks every 20 minutes; at most two render processes | Pushes at 08:01, 08:10, 08:19, 08:28, 08:41, 08:44, 08:48, 08:53, 08:56 and after; one render process at a time | commits list below |

## Commits, refs and exact files

Work branch `agent/king1-round32` (never merged into main by me), commits of this round up to the one before the final's:
- 3e4ffff8c4611710feb0d572597f360cbecc20d1 King 1 round 32: notes with Td (the gentler setting) and its frames of the take, clay pass measures, logs and working scripts
- a3fc99e32a4154b6b67d7f3bb4a714f1ba1e2b8f King 1 round 32, heartbeat 3: Tc's passing and front measures (failures kept), notes so far, logs
- d368604a6cd9faabeb2ebe2e527108d4138475e3 King 1 round 32: heartbeat 2, tool option block_seams (Tc), logs
- 05c0f42d94016976776e380db86ba4c70973d0d3 King 1 round 32: heartbeat 1, tool tidy (same output), logs
- dab9ff8f50bad5bd2ec362838360d561e1073350 King 1 round 32: trial T tool (finger gaps of trial H told to the occlusion channel in the fists' own map squares) and first logs

Proof ref `agent/king1-proofs-round32` = 0b2d877c312a78c69911697e0bc4cae92482f438 (earlier commits of the ref are kept under it; never merged).

Earlier refs, unmoved (read from the remote now):
- agent/king1-round31 = 374a403dea3fc8939643de3f0d4dbeb923bb2d9d
- agent/king1-proofs-round31 = 9b4fbbab2542f07c2f233a0df5b867fa19b9a521
- agent/king1-round30 = 55d8637b1fbb188821db494dd1a49dccfe8fde1e
- agent/king1-proofs-round30 = d3d5a2a6ec0f2ce10801b449d1249142259ef7d0
- agent/king1-round29 = c3db2ca94c52fd28d8c232efdb799c52fa83b2ff
- agent/king1-proofs-round29 = 9f27bce71efeaeaf43f3d7ba92713d4bb52fe246
- agent/king1-round28 = e5ba5777725dc5445cdeea793d7f740cd88d337d
- agent/king1-proofs-round28 = 57da49c9a81de93836b2725bed10479a2e54c2ce

main as merged: f83ab78e88798d1fe2c2da91823df4094b1f1d82 (fetched alone at 09:08:37; it is an ancestor of the work branch: yes)

The gates ran on tree a3fc99e32a4154b6b67d7f3bb4a714f1ba1e2b8f; the commits after it change only files under `reports/king1/`: 0 other files changed.

The commit that carries the notes, this file and the final report is named in the final report's last line.

## Notes as written through the round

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

## States and trial sheets (local, not installed, not committed): sha256, bytes

```
314eb5e40f0553b2bed1f6b814ea43939e1e4934d8ab089eba4ceec15cc3c30a  2808912  C, the installed king (round 25)
7d6eef934dd48d3f506b66798e283b41b1fc26e2da9faadc1c1defe1ac1371b1  2808916  H3e, plain (masks, clay)
45168bb8e760689f53d44bf051cd78129bb12aeb6d0692f987c10a0724ff4c6e  2982796  H3e on the fist charts (gold)
3265cd67e005bebc0bcdcfe2bd45cbe4f30222e52fc96d914663e55b2cc05a3e  3408355  untreated occlusion sheet (maps30/M2_205)
3985389519acc6600292efb8dbe2aaddf5b4cf0ee3650bfbc040ee3d91b554fc  3435699  T1 occlusion sheet
9b53fabdcef136727adf5bf9685d3dc64d6edd97b29407783ea5d248b90666c3  3436245  Ta occlusion sheet
a9fc8a10d9b099ca6438da12f1f4cd5717228b9680366ab81725b43daf9e8922  3435185  Tb occlusion sheet
8889e33346c97c9438a3d70bf82828393028d36fc0afbb7334a8ca12222753c9  3433714  Tc occlusion sheet
585862990a9d74b359c832f9999a553714a62329801b2896452718038b5eba9e  3432466  Td occlusion sheet
61017b00717ccb4547f10333978a62c9de5f4c703dee61f87876173c6375e0d8  121378  Tc clay sheet
```

## Fist measures on the stills (MEASURED; `fist30.py` through each still's own camera)

```
== front still (2720x1530): installed (masks shape27/C)
k1_r32_C_front.png
   fist             {"px": 18720, "L10": 37.1, "L50": 53.4, "L90": 66.5, "span": 29.5, "chroma": 44.3, "hue": 67.6, "gleam_pct": 0.1, "clipped_pct": 0.0, "grain": 3.35}
   wrist            {"px": 14900, "L10": 24.6, "L50": 56.6, "L90": 78.9, "span": 54.3, "chroma": 42.7, "hue": 70.2, "gleam_pct": 4.9, "clipped_pct": 0.0, "grain": 2.77}
   fist z+          {"px": 8104, "L10": 43.6, "L50": 55.9, "L90": 66.3, "span": 22.7, "chroma": 46.7, "hue": 67.9, "gleam_pct": 0.0, "clipped_pct": 0.0, "grain": 3.42, "ridge": 4.54, "line": 0.187, "finger_px": 22.5}
   wrist z+         {"px": 317, "L10": 71.4, "L50": 82.4, "L90": 87.4, "span": 16.0, "chroma": 37.6, "hue": 88.8, "gleam_pct": 22.1, "clipped_pct": 0.0, "grain": 2.93}
   fist z-          {"px": 10616, "L10": 35.2, "L50": 51.7, "L90": 66.8, "span": 31.6, "chroma": 42.5, "hue": 67.4, "gleam_pct": 0.2, "clipped_pct": 0.0, "grain": 3.3, "ridge": 5.19, "line": 0.331, "finger_px": 25.8}
   wrist z-         {"px": 14583, "L10": 24.4, "L50": 56.1, "L90": 77.6, "span": 53.3, "chroma": 42.8, "hue": 69.8, "gleam_pct": 4.5, "clipped_pct": 0.0, "grain": 2.76}
   fist minus wrist {"L50": -3.2, "span": -24.8, "chroma": 1.6, "hue": -2.6, "gleam_pct": -4.8, "grain": 0.58}
== front still: trial H3e untreated, Tc (masks shape31/WH3e)
k1_r31_WH3eM2_front.png
   fist             {"px": 9876, "L10": 36.3, "L50": 59.9, "L90": 75.9, "span": 39.6, "chroma": 44.3, "hue": 70.4, "gleam_pct": 0.4, "clipped_pct": 0.0, "grain": 4.58}
   wrist            {"px": 14577, "L10": 26.4, "L50": 57.2, "L90": 79.5, "span": 53.2, "chroma": 43.4, "hue": 70.4, "gleam_pct": 5.1, "clipped_pct": 0.0, "grain": 2.71}
   fist z+          {"px": 4101, "L10": 45.0, "L50": 67.1, "L90": 77.7, "span": 32.7, "chroma": 45.9, "hue": 72.7, "gleam_pct": 0.8, "clipped_pct": 0.0, "grain": 4.28, "ridge": 8.61, "line": 0.332, "finger_px": 16.0}
   wrist z+         {"px": 447, "L10": 69.3, "L50": 80.7, "L90": 86.6, "span": 17.3, "chroma": 38.5, "hue": 87.9, "gleam_pct": 17.7, "clipped_pct": 0.0, "grain": 2.87}
   fist z-          {"px": 5775, "L10": 31.9, "L50": 54.6, "L90": 72.6, "span": 40.7, "chroma": 43.2, "hue": 68.6, "gleam_pct": 0.2, "clipped_pct": 0.0, "grain": 4.79, "ridge": 5.45, "line": 0.212, "finger_px": 19.0}
   wrist z-         {"px": 14130, "L10": 25.9, "L50": 56.5, "L90": 77.9, "span": 52.0, "chroma": 43.5, "hue": 69.9, "gleam_pct": 4.7, "clipped_pct": 0.0, "grain": 2.7}
   fist minus wrist {"L50": 2.7, "span": -13.6, "chroma": 0.9, "hue": 0.0, "gleam_pct": -4.7, "grain": 1.87}
k1_r32_TcF_front.png
   fist             {"px": 9876, "L10": 21.0, "L50": 52.0, "L90": 74.3, "span": 53.2, "chroma": 41.4, "hue": 67.3, "gleam_pct": 0.3, "clipped_pct": 0.0, "grain": 8.58}
   wrist            {"px": 14577, "L10": 26.4, "L50": 57.2, "L90": 79.5, "span": 53.2, "chroma": 43.4, "hue": 70.4, "gleam_pct": 5.1, "clipped_pct": 0.0, "grain": 2.7}
   fist z+          {"px": 4101, "L10": 27.4, "L50": 59.6, "L90": 75.9, "span": 48.5, "chroma": 44.0, "hue": 69.1, "gleam_pct": 0.5, "clipped_pct": 0.0, "grain": 9.04, "ridge": 8.77, "line": 0.396, "finger_px": 16.0}
   wrist z+         {"px": 447, "L10": 69.3, "L50": 80.7, "L90": 86.6, "span": 17.3, "chroma": 38.5, "hue": 87.9, "gleam_pct": 17.7, "clipped_pct": 0.0, "grain": 2.87}
   fist z-          {"px": 5775, "L10": 16.7, "L50": 45.2, "L90": 70.9, "span": 54.2, "chroma": 39.5, "hue": 65.9, "gleam_pct": 0.2, "clipped_pct": 0.0, "grain": 8.24, "ridge": 6.66, "line": 0.072, "finger_px": 19.0}
   wrist z-         {"px": 14130, "L10": 25.9, "L50": 56.5, "L90": 77.9, "span": 52.0, "chroma": 43.5, "hue": 69.9, "gleam_pct": 4.7, "clipped_pct": 0.0, "grain": 2.69}
   fist minus wrist {"L50": -5.2, "span": 0.0, "chroma": -2.0, "hue": -3.1, "gleam_pct": -4.8, "grain": 5.88}
== front still: trial H3e, gentlest strength T1 (masks shape31/WH3e)
k1_r32_T1F_front.png
   fist             {"px": 9876, "L10": 28.2, "L50": 55.1, "L90": 74.8, "span": 46.6, "chroma": 42.9, "hue": 68.4, "gleam_pct": 0.3, "clipped_pct": 0.0, "grain": 7.88}
   wrist            {"px": 14577, "L10": 26.4, "L50": 57.2, "L90": 79.5, "span": 53.2, "chroma": 43.4, "hue": 70.4, "gleam_pct": 5.1, "clipped_pct": 0.0, "grain": 2.7}
   fist z+          {"px": 4101, "L10": 38.2, "L50": 62.7, "L90": 76.6, "span": 38.4, "chroma": 45.2, "hue": 70.5, "gleam_pct": 0.5, "clipped_pct": 0.0, "grain": 8.23, "ridge": 8.4, "line": 0.396, "finger_px": 16.0}
   wrist z+         {"px": 447, "L10": 69.3, "L50": 80.7, "L90": 86.6, "span": 17.3, "chroma": 38.5, "hue": 87.9, "gleam_pct": 17.7, "clipped_pct": 0.0, "grain": 2.87}
   fist z-          {"px": 5775, "L10": 25.6, "L50": 48.6, "L90": 71.3, "span": 45.6, "chroma": 41.3, "hue": 66.7, "gleam_pct": 0.2, "clipped_pct": 0.0, "grain": 7.61, "ridge": 5.96, "line": 0.224, "finger_px": 19.0}
   wrist z-         {"px": 14130, "L10": 25.9, "L50": 56.5, "L90": 77.9, "span": 52.0, "chroma": 43.5, "hue": 69.9, "gleam_pct": 4.7, "clipped_pct": 0.0, "grain": 2.69}
   fist minus wrist {"L50": -2.1, "span": -6.6, "chroma": -0.5, "hue": -2.0, "gleam_pct": -4.8, "grain": 5.18}
== front still, trial H3e with Td (k1_r32_Td_front; masks from shape31/WH3e)
k1_r32_Td_front
   fist             {"px": 9876, "L10": 28.4, "L50": 55.4, "L90": 74.8, "span": 46.4, "chroma": 43.0, "hue": 68.4, "gleam_pct": 0.3, "clipped_pct": 0.0, "grain": 7.79}
   wrist            {"px": 14577, "L10": 26.4, "L50": 57.2, "L90": 79.5, "span": 53.2, "chroma": 43.4, "hue": 70.4, "gleam_pct": 5.1, "clipped_pct": 0.0, "grain": 2.7}
   fist z+          {"px": 4101, "L10": 38.1, "L50": 62.6, "L90": 76.5, "span": 38.5, "chroma": 45.2, "hue": 70.5, "gleam_pct": 0.5, "clipped_pct": 0.0, "grain": 8.24, "ridge": 8.43, "line": 0.395, "finger_px": 16.0}
   wrist z+         {"px": 447, "L10": 69.3, "L50": 80.7, "L90": 86.6, "span": 17.3, "chroma": 38.5, "hue": 87.9, "gleam_pct": 17.7, "clipped_pct": 0.0, "grain": 2.87}
   fist z-          {"px": 5775, "L10": 26.1, "L50": 49.2, "L90": 71.3, "span": 45.2, "chroma": 41.4, "hue": 66.8, "gleam_pct": 0.2, "clipped_pct": 0.0, "grain": 7.45, "ridge": 5.84, "line": 0.145, "finger_px": 19.0}
   wrist z-         {"px": 14130, "L10": 25.9, "L50": 56.5, "L90": 77.9, "span": 52.0, "chroma": 43.5, "hue": 69.9, "gleam_pct": 4.7, "clipped_pct": 0.0, "grain": 2.69}
   fist minus wrist {"L50": -1.8, "span": -6.8, "chroma": -0.4, "hue": -2.0, "gleam_pct": -4.8, "grain": 5.09}
== pass frames 09 and 17 of the take, trial H3e treated (k1_r32p_TdP; masks from shape31/WH3e)
k1_r32p_TdP_09
   fist             {"px": 1474, "L10": 35.8, "L50": 59.2, "L90": 74.6, "span": 38.8, "chroma": 45.7, "hue": 69.6, "gleam_pct": 0.1, "clipped_pct": 0.0, "grain": 8.39}
   wrist            {"px": 2577, "L10": 30.0, "L50": 58.1, "L90": 81.6, "span": 51.6, "chroma": 44.4, "hue": 71.2, "gleam_pct": 7.3, "clipped_pct": 0.0, "grain": 3.14}
   fist z+          {"px": 542, "L10": 46.9, "L50": 64.1, "L90": 76.4, "span": 29.5, "chroma": 47.2, "hue": 71.7, "gleam_pct": 0.2, "clipped_pct": 0.0, "grain": 8.82, "ridge": 7.66, "line": 0.382, "finger_px": 5.8}
   wrist z+         {"px": 47, "L10": 45.4, "L50": 53.9, "L90": 59.2, "span": 13.8, "chroma": 45.0, "hue": 71.1, "gleam_pct": 0.0, "clipped_pct": 0.0, "grain": 3.0}
   fist z-          {"px": 932, "L10": 33.6, "L50": 54.6, "L90": 72.7, "span": 39.1, "chroma": 44.9, "hue": 68.4, "gleam_pct": 0.0, "clipped_pct": 0.0, "grain": 8.09, "ridge": 6.37, "line": 0.15, "finger_px": 7.6}
   wrist z-         {"px": 2530, "L10": 29.7, "L50": 58.5, "L90": 81.7, "span": 52.0, "chroma": 44.4, "hue": 71.2, "gleam_pct": 7.5, "clipped_pct": 0.0, "grain": 3.14}
   fist minus wrist {"L50": 1.1, "span": -12.8, "chroma": 1.3, "hue": -1.6, "gleam_pct": -7.2, "grain": 5.25}
k1_r32p_TdP_17
   fist             {"px": 1399, "L10": 37.1, "L50": 60.9, "L90": 74.7, "span": 37.7, "chroma": 45.9, "hue": 70.1, "gleam_pct": 0.0, "clipped_pct": 0.0, "grain": 8.86}
   wrist            {"px": 2986, "L10": 31.6, "L50": 57.5, "L90": 83.7, "span": 52.1, "chroma": 44.8, "hue": 70.8, "gleam_pct": 8.5, "clipped_pct": 0.0, "grain": 3.04}
   fist z+          {"px": 391, "L10": 51.0, "L50": 66.7, "L90": 76.5, "span": 25.5, "chroma": 47.7, "hue": 72.4, "gleam_pct": 0.0, "clipped_pct": 0.0, "grain": 8.36, "ridge": 6.21, "line": 0.414, "finger_px": 4.9}
   wrist z+         null
   fist z-          {"px": 1008, "L10": 34.6, "L50": 57.9, "L90": 73.6, "span": 39.0, "chroma": 45.3, "hue": 69.1, "gleam_pct": 0.0, "clipped_pct": 0.0, "grain": 9.01, "ridge": 6.12, "line": 0.165, "finger_px": 7.9}
   wrist z-         {"px": 2978, "L10": 31.5, "L50": 57.5, "L90": 83.8, "span": 52.3, "chroma": 44.8, "hue": 70.8, "gleam_pct": 8.6, "clipped_pct": 0.0, "grain": 3.04}
   fist minus wrist {"L50": 3.4, "span": -14.4, "chroma": 1.1, "hue": -0.7, "gleam_pct": -8.5, "grain": 5.82}
== pass frames 00, 09, 17, trial H3e treated (k1_r32p_TcclayP; masks from shape31/WH3e)
k1_r32p_TcclayP_00
   fist             {"px": 1324, "L10": 69.0, "L50": 77.4, "L90": 82.1, "span": 13.1, "chroma": 23.1, "hue": 66.4, "gleam_pct": 0.0, "clipped_pct": 0.0, "grain": 3.48}
   wrist            {"px": 1805, "L10": 73.9, "L50": 77.5, "L90": 78.2, "span": 4.4, "chroma": 21.0, "hue": 64.7, "gleam_pct": 0.0, "clipped_pct": 0.0, "grain": 1.09}
   fist z+          {"px": 598, "L10": 68.8, "L50": 77.8, "L90": 82.5, "span": 13.7, "chroma": 24.2, "hue": 67.4, "gleam_pct": 0.0, "clipped_pct": 0.0, "grain": 3.89, "ridge": 2.29, "line": 0.432, "finger_px": 6.1}
   wrist z+         {"px": 77, "L10": 78.8, "L50": 78.8, "L90": 79.1, "span": 0.3, "chroma": 21.5, "hue": 69.7, "gleam_pct": 0.0, "clipped_pct": 0.0, "grain": 0.26}
   fist z-          {"px": 726, "L10": 69.3, "L50": 76.8, "L90": 82.1, "span": 12.7, "chroma": 22.2, "hue": 65.5, "gleam_pct": 0.0, "clipped_pct": 0.0, "grain": 3.11, "ridge": 2.09, "line": 0.232, "finger_px": 6.7}
   wrist z-         {"px": 1728, "L10": 73.8, "L50": 77.5, "L90": 78.2, "span": 4.4, "chroma": 21.0, "hue": 64.4, "gleam_pct": 0.0, "clipped_pct": 0.0, "grain": 1.11}
   fist minus wrist {"L50": -0.1, "span": 8.7, "chroma": 2.1, "hue": 1.7, "gleam_pct": 0.0, "grain": 2.39}
k1_r32p_TcclayP_09
   fist             {"px": 1474, "L10": 68.9, "L50": 77.9, "L90": 82.5, "span": 13.6, "chroma": 22.6, "hue": 66.1, "gleam_pct": 0.0, "clipped_pct": 0.0, "grain": 3.64}
   wrist            {"px": 2577, "L10": 73.3, "L50": 77.9, "L90": 78.9, "span": 5.6, "chroma": 21.1, "hue": 65.0, "gleam_pct": 0.0, "clipped_pct": 0.0, "grain": 0.71}
   fist z+          {"px": 542, "L10": 69.1, "L50": 78.1, "L90": 83.2, "span": 14.1, "chroma": 23.8, "hue": 67.1, "gleam_pct": 0.0, "clipped_pct": 0.0, "grain": 3.88, "ridge": 2.4, "line": 0.395, "finger_px": 5.8}
   wrist z+         {"px": 47, "L10": 78.1, "L50": 78.1, "L90": 78.3, "span": 0.3, "chroma": 21.0, "hue": 68.3, "gleam_pct": 0.0, "clipped_pct": 0.0, "grain": 0.16}
   fist z-          {"px": 932, "L10": 68.7, "L50": 77.8, "L90": 82.4, "span": 13.7, "chroma": 22.0, "hue": 65.5, "gleam_pct": 0.0, "clipped_pct": 0.0, "grain": 3.49, "ridge": 2.05, "line": 0.213, "finger_px": 7.6}
   wrist z-         {"px": 2530, "L10": 73.3, "L50": 77.9, "L90": 78.9, "span": 5.6, "chroma": 21.1, "hue": 64.9, "gleam_pct": 0.0, "clipped_pct": 0.0, "grain": 0.72}
   fist minus wrist {"L50": 0.0, "span": 8.0, "chroma": 1.5, "hue": 1.1, "gleam_pct": 0.0, "grain": 2.93}
k1_r32p_TcclayP_17
   fist             {"px": 1399, "L10": 69.2, "L50": 78.5, "L90": 83.1, "span": 13.9, "chroma": 22.5, "hue": 66.5, "gleam_pct": 0.6, "clipped_pct": 0.0, "grain": 3.75}
   wrist            {"px": 2986, "L10": 73.4, "L50": 78.5, "L90": 79.6, "span": 6.2, "chroma": 21.4, "hue": 65.9, "gleam_pct": 0.0, "clipped_pct": 0.0, "grain": 0.61}
   fist z+          {"px": 391, "L10": 69.2, "L50": 78.4, "L90": 84.1, "span": 14.9, "chroma": 23.7, "hue": 67.4, "gleam_pct": 0.0, "clipped_pct": 0.0, "grain": 3.97, "ridge": 2.54, "line": 0.382, "finger_px": 4.9}
   wrist z+         null
   fist z-          {"px": 1008, "L10": 69.3, "L50": 78.6, "L90": 82.7, "span": 13.4, "chroma": 22.0, "hue": 66.1, "gleam_pct": 0.9, "clipped_pct": 0.0, "grain": 3.67, "ridge": 1.85, "line": 0.218, "finger_px": 7.9}
   wrist z-         {"px": 2978, "L10": 73.3, "L50": 78.5, "L90": 79.6, "span": 6.2, "chroma": 21.4, "hue": 65.9, "gleam_pct": 0.0, "clipped_pct": 0.0, "grain": 0.61}
   fist minus wrist {"L50": 0.0, "span": 7.7, "chroma": 1.1, "hue": 0.6, "gleam_pct": 0.6, "grain": 3.14}
== pass frames 00, 09, 17, trial H3e treated (k1_r32p_TcP; masks from shape31/WH3e)
k1_r32p_TcP_00
   fist             {"px": 1324, "L10": 31.4, "L50": 54.8, "L90": 74.6, "span": 43.2, "chroma": 45.0, "hue": 68.1, "gleam_pct": 0.2, "clipped_pct": 0.0, "grain": 10.47}
   wrist            {"px": 1805, "L10": 27.3, "L50": 62.6, "L90": 73.1, "span": 45.9, "chroma": 44.2, "hue": 70.7, "gleam_pct": 0.7, "clipped_pct": 0.0, "grain": 3.03}
   fist z+          {"px": 598, "L10": 37.3, "L50": 60.9, "L90": 76.0, "span": 38.7, "chroma": 46.6, "hue": 69.9, "gleam_pct": 0.2, "clipped_pct": 0.0, "grain": 12.06, "ridge": 8.7, "line": 0.31, "finger_px": 6.1}
   wrist z+         {"px": 77, "L10": 51.4, "L50": 55.8, "L90": 60.1, "span": 8.8, "chroma": 49.1, "hue": 70.1, "gleam_pct": 0.0, "clipped_pct": 0.0, "grain": 1.99}
   fist z-          {"px": 726, "L10": 29.7, "L50": 47.2, "L90": 71.1, "span": 41.4, "chroma": 43.6, "hue": 66.5, "gleam_pct": 0.3, "clipped_pct": 0.0, "grain": 8.94, "ridge": 7.19, "line": 0.196, "finger_px": 6.7}
   wrist z-         {"px": 1728, "L10": 27.0, "L50": 63.7, "L90": 73.2, "span": 46.3, "chroma": 44.0, "hue": 70.8, "gleam_pct": 0.7, "clipped_pct": 0.0, "grain": 3.06}
   fist minus wrist {"L50": -7.8, "span": -2.7, "chroma": 0.8, "hue": -2.6, "gleam_pct": -0.5, "grain": 7.44}
k1_r32p_TcP_09
   fist             {"px": 1474, "L10": 31.5, "L50": 56.4, "L90": 74.2, "span": 42.7, "chroma": 44.9, "hue": 68.4, "gleam_pct": 0.1, "clipped_pct": 0.0, "grain": 10.31}
   wrist            {"px": 2577, "L10": 30.0, "L50": 58.1, "L90": 81.6, "span": 51.6, "chroma": 44.4, "hue": 71.2, "gleam_pct": 7.3, "clipped_pct": 0.0, "grain": 3.13}
   fist z+          {"px": 542, "L10": 40.4, "L50": 61.3, "L90": 75.9, "span": 35.5, "chroma": 46.8, "hue": 70.3, "gleam_pct": 0.2, "clipped_pct": 0.0, "grain": 10.93, "ridge": 8.18, "line": 0.333, "finger_px": 5.8}
   wrist z+         {"px": 47, "L10": 45.4, "L50": 53.9, "L90": 59.2, "span": 13.8, "chroma": 45.0, "hue": 71.1, "gleam_pct": 0.0, "clipped_pct": 0.0, "grain": 3.0}
   fist z-          {"px": 932, "L10": 29.5, "L50": 51.4, "L90": 72.1, "span": 42.5, "chroma": 43.8, "hue": 67.2, "gleam_pct": 0.0, "clipped_pct": 0.0, "grain": 9.9, "ridge": 6.98, "line": 0.121, "finger_px": 7.6}
   wrist z-         {"px": 2530, "L10": 29.7, "L50": 58.5, "L90": 81.7, "span": 52.0, "chroma": 44.4, "hue": 71.2, "gleam_pct": 7.5, "clipped_pct": 0.0, "grain": 3.14}
   fist minus wrist {"L50": -1.7, "span": -8.9, "chroma": 0.5, "hue": -2.8, "gleam_pct": -7.2, "grain": 7.18}
k1_r32p_TcP_17
   fist             {"px": 1399, "L10": 31.5, "L50": 57.6, "L90": 74.1, "span": 42.6, "chroma": 45.2, "hue": 68.7, "gleam_pct": 0.0, "clipped_pct": 0.0, "grain": 10.68}
   wrist            {"px": 2986, "L10": 31.6, "L50": 57.5, "L90": 83.7, "span": 52.1, "chroma": 44.8, "hue": 70.8, "gleam_pct": 8.5, "clipped_pct": 0.0, "grain": 3.04}
   fist z+          {"px": 391, "L10": 43.5, "L50": 64.5, "L90": 76.2, "span": 32.7, "chroma": 47.3, "hue": 70.9, "gleam_pct": 0.0, "clipped_pct": 0.0, "grain": 10.64, "ridge": 7.02, "line": 0.35, "finger_px": 4.9}
   wrist z+         null
   fist z-          {"px": 1008, "L10": 30.1, "L50": 54.4, "L90": 73.0, "span": 42.9, "chroma": 44.3, "hue": 67.8, "gleam_pct": 0.0, "clipped_pct": 0.0, "grain": 10.66, "ridge": 6.65, "line": 0.114, "finger_px": 7.9}
   wrist z-         {"px": 2978, "L10": 31.5, "L50": 57.5, "L90": 83.8, "span": 52.3, "chroma": 44.8, "hue": 70.8, "gleam_pct": 8.6, "clipped_pct": 0.0, "grain": 3.04}
   fist minus wrist {"L50": 0.1, "span": -9.5, "chroma": 0.4, "hue": -2.1, "gleam_pct": -8.5, "grain": 7.64}
== pass frames 00, 09, 17, installed king, gold (masks from shape27/C)
k1_r32p_CP_00
   fist             {"px": 2646, "L10": 39.3, "L50": 55.0, "L90": 66.3, "span": 27.0, "chroma": 46.1, "hue": 67.9, "gleam_pct": 0.2, "clipped_pct": 0.0, "grain": 5.43}
   wrist            {"px": 1869, "L10": 27.7, "L50": 62.4, "L90": 73.1, "span": 45.3, "chroma": 44.1, "hue": 70.8, "gleam_pct": 0.6, "clipped_pct": 0.0, "grain": 3.02}
   fist z+          {"px": 1235, "L10": 45.5, "L50": 54.6, "L90": 65.7, "span": 20.2, "chroma": 47.7, "hue": 67.4, "gleam_pct": 0.0, "clipped_pct": 0.0, "grain": 5.15, "ridge": 4.31, "line": 0.058, "finger_px": 8.8}
   wrist z+         {"px": 77, "L10": 51.4, "L50": 55.8, "L90": 60.1, "span": 8.8, "chroma": 49.1, "hue": 70.1, "gleam_pct": 0.0, "clipped_pct": 0.0, "grain": 2.02}
   fist z-          {"px": 1411, "L10": 37.4, "L50": 55.3, "L90": 67.1, "span": 29.7, "chroma": 44.6, "hue": 68.4, "gleam_pct": 0.3, "clipped_pct": 0.0, "grain": 5.65, "ridge": 5.0, "line": 0.394, "finger_px": 9.4}
   wrist z-         {"px": 1792, "L10": 27.2, "L50": 63.3, "L90": 73.1, "span": 45.9, "chroma": 43.8, "hue": 70.9, "gleam_pct": 0.7, "clipped_pct": 0.0, "grain": 3.04}
   fist minus wrist {"L50": -7.4, "span": -18.3, "chroma": 2.0, "hue": -2.9, "gleam_pct": -0.4, "grain": 2.41}
k1_r32p_CP_09
   fist             {"px": 2971, "L10": 40.4, "L50": 56.1, "L90": 68.4, "span": 28.0, "chroma": 46.2, "hue": 68.7, "gleam_pct": 0.8, "clipped_pct": 0.0, "grain": 5.35}
   wrist            {"px": 2621, "L10": 30.1, "L50": 58.6, "L90": 81.4, "span": 51.2, "chroma": 44.2, "hue": 71.3, "gleam_pct": 7.2, "clipped_pct": 0.0, "grain": 3.14}
   fist z+          {"px": 1253, "L10": 46.1, "L50": 54.5, "L90": 65.1, "span": 19.0, "chroma": 47.8, "hue": 67.3, "gleam_pct": 0.0, "clipped_pct": 0.0, "grain": 4.6, "ridge": 4.18, "line": 0.168, "finger_px": 8.8}
   wrist z+         {"px": 36, "L10": 49.7, "L50": 55.1, "L90": 60.1, "span": 10.4, "chroma": 45.6, "hue": 72.2, "gleam_pct": 0.0, "clipped_pct": 0.0, "grain": 3.01}
   fist z-          {"px": 1718, "L10": 38.5, "L50": 57.5, "L90": 70.8, "span": 32.3, "chroma": 45.0, "hue": 69.8, "gleam_pct": 1.4, "clipped_pct": 0.0, "grain": 5.83, "ridge": 5.57, "line": 0.165, "finger_px": 10.4}
   wrist z-         {"px": 2585, "L10": 30.0, "L50": 58.9, "L90": 81.5, "span": 51.5, "chroma": 44.2, "hue": 71.3, "gleam_pct": 7.3, "clipped_pct": 0.0, "grain": 3.14}
   fist minus wrist {"L50": -2.5, "span": -23.2, "chroma": 2.0, "hue": -2.6, "gleam_pct": -6.4, "grain": 2.21}
k1_r32p_CP_17
   fist             {"px": 2848, "L10": 42.0, "L50": 57.9, "L90": 69.0, "span": 27.0, "chroma": 46.3, "hue": 69.3, "gleam_pct": 0.1, "clipped_pct": 0.0, "grain": 5.21}
   wrist            {"px": 3132, "L10": 31.1, "L50": 57.7, "L90": 82.9, "span": 51.9, "chroma": 44.6, "hue": 70.7, "gleam_pct": 8.1, "clipped_pct": 0.0, "grain": 3.39}
   fist z+          {"px": 1053, "L10": 47.5, "L50": 55.5, "L90": 65.9, "span": 18.4, "chroma": 48.0, "hue": 67.8, "gleam_pct": 0.0, "clipped_pct": 0.0, "grain": 4.67, "ridge": 4.05, "line": 0.246, "finger_px": 8.1}
   wrist z+         null
   fist z-          {"px": 1795, "L10": 40.0, "L50": 59.2, "L90": 70.8, "span": 30.8, "chroma": 45.4, "hue": 70.3, "gleam_pct": 0.2, "clipped_pct": 0.0, "grain": 5.5, "ridge": 4.64, "line": 0.054, "finger_px": 10.6}
   wrist z-         {"px": 3130, "L10": 31.1, "L50": 57.8, "L90": 83.0, "span": 51.9, "chroma": 44.6, "hue": 70.7, "gleam_pct": 8.1, "clipped_pct": 0.0, "grain": 3.39}
   fist minus wrist {"L50": 0.2, "span": -24.9, "chroma": 1.7, "hue": -1.4, "gleam_pct": -8.0, "grain": 1.82}
== pass frames 00, 09, 17, trial H3e, gold untreated (masks from shape31/WH3e)
k1_r32p_WH3eM2P_00
   fist             {"px": 1324, "L10": 39.6, "L50": 62.9, "L90": 76.2, "span": 36.5, "chroma": 46.1, "hue": 71.6, "gleam_pct": 0.2, "clipped_pct": 0.0, "grain": 6.51}
   wrist            {"px": 1805, "L10": 27.3, "L50": 62.6, "L90": 73.1, "span": 45.9, "chroma": 44.2, "hue": 70.7, "gleam_pct": 0.7, "clipped_pct": 0.0, "grain": 3.04}
   fist z+          {"px": 598, "L10": 50.4, "L50": 67.8, "L90": 77.4, "span": 27.1, "chroma": 47.3, "hue": 74.0, "gleam_pct": 0.2, "clipped_pct": 0.0, "grain": 7.0, "ridge": 7.73, "line": 0.521, "finger_px": 6.1}
   wrist z+         {"px": 77, "L10": 51.4, "L50": 55.8, "L90": 60.1, "span": 8.8, "chroma": 49.1, "hue": 70.1, "gleam_pct": 0.0, "clipped_pct": 0.0, "grain": 1.99}
   fist z-          {"px": 726, "L10": 35.2, "L50": 56.9, "L90": 73.3, "span": 38.1, "chroma": 45.1, "hue": 69.6, "gleam_pct": 0.3, "clipped_pct": 0.0, "grain": 6.07, "ridge": 6.33, "line": 0.314, "finger_px": 6.7}
   wrist z-         {"px": 1728, "L10": 27.0, "L50": 63.7, "L90": 73.2, "span": 46.3, "chroma": 44.0, "hue": 70.8, "gleam_pct": 0.7, "clipped_pct": 0.0, "grain": 3.06}
   fist minus wrist {"L50": 0.3, "span": -9.4, "chroma": 1.9, "hue": 0.9, "gleam_pct": -0.5, "grain": 3.47}
k1_r32p_WH3eM2P_09
   fist             {"px": 1474, "L10": 40.9, "L50": 63.7, "L90": 75.8, "span": 34.9, "chroma": 46.0, "hue": 71.9, "gleam_pct": 0.1, "clipped_pct": 0.0, "grain": 6.21}
   wrist            {"px": 2577, "L10": 30.0, "L50": 58.1, "L90": 81.6, "span": 51.6, "chroma": 44.4, "hue": 71.2, "gleam_pct": 7.3, "clipped_pct": 0.0, "grain": 3.14}
   fist z+          {"px": 542, "L10": 52.8, "L50": 68.7, "L90": 77.1, "span": 24.3, "chroma": 47.1, "hue": 74.1, "gleam_pct": 0.2, "clipped_pct": 0.0, "grain": 5.84, "ridge": 7.43, "line": 0.536, "finger_px": 5.8}
   wrist z+         {"px": 47, "L10": 45.4, "L50": 53.9, "L90": 59.2, "span": 13.8, "chroma": 45.0, "hue": 71.1, "gleam_pct": 0.0, "clipped_pct": 0.0, "grain": 3.0}
   fist z-          {"px": 932, "L10": 37.4, "L50": 60.3, "L90": 74.0, "span": 36.6, "chroma": 45.4, "hue": 70.6, "gleam_pct": 0.0, "clipped_pct": 0.0, "grain": 6.37, "ridge": 5.99, "line": 0.196, "finger_px": 7.6}
   wrist z-         {"px": 2530, "L10": 29.7, "L50": 58.5, "L90": 81.7, "span": 52.0, "chroma": 44.4, "hue": 71.2, "gleam_pct": 7.5, "clipped_pct": 0.0, "grain": 3.14}
   fist minus wrist {"L50": 5.6, "span": -16.7, "chroma": 1.6, "hue": 0.7, "gleam_pct": -7.2, "grain": 3.07}
k1_r32p_WH3eM2P_17
   fist             {"px": 1399, "L10": 43.3, "L50": 65.4, "L90": 76.3, "span": 33.0, "chroma": 46.1, "hue": 72.5, "gleam_pct": 0.0, "clipped_pct": 0.0, "grain": 6.78}
   wrist            {"px": 2986, "L10": 31.6, "L50": 57.5, "L90": 83.7, "span": 52.1, "chroma": 44.8, "hue": 70.8, "gleam_pct": 8.5, "clipped_pct": 0.0, "grain": 3.05}
   fist z+          {"px": 391, "L10": 56.0, "L50": 70.6, "L90": 77.4, "span": 21.4, "chroma": 47.2, "hue": 75.1, "gleam_pct": 0.0, "clipped_pct": 0.0, "grain": 5.45, "ridge": 6.19, "line": 0.543, "finger_px": 4.9}
   wrist z+         null
   fist z-          {"px": 1008, "L10": 40.4, "L50": 62.6, "L90": 74.8, "span": 34.4, "chroma": 45.7, "hue": 71.5, "gleam_pct": 0.0, "clipped_pct": 0.0, "grain": 7.16, "ridge": 5.88, "line": 0.25, "finger_px": 7.9}
   wrist z-         {"px": 2978, "L10": 31.5, "L50": 57.5, "L90": 83.8, "span": 52.3, "chroma": 44.8, "hue": 70.8, "gleam_pct": 8.6, "clipped_pct": 0.0, "grain": 3.05}
   fist minus wrist {"L50": 7.9, "span": -19.1, "chroma": 1.3, "hue": 1.7, "gleam_pct": -8.5, "grain": 3.73}
== ONE frame from where pass frame 09 stands (not a frame of the take; engine tick 120): trial H3e untreated (k1_r32q_U9_00) and Td (k1_r32q_Tdq_00); masks from shape31/WH3e
k1_r32q_U9_00
   fist             {"px": 1474, "L10": 41.8, "L50": 64.6, "L90": 76.5, "span": 34.6, "chroma": 46.3, "hue": 72.3, "gleam_pct": 0.1, "clipped_pct": 0.0, "grain": 6.17}
   wrist            {"px": 2577, "L10": 31.5, "L50": 59.1, "L90": 83.0, "span": 51.5, "chroma": 44.8, "hue": 71.6, "gleam_pct": 8.3, "clipped_pct": 0.0, "grain": 3.07}
   fist z+          {"px": 542, "L10": 53.4, "L50": 69.2, "L90": 77.5, "span": 24.0, "chroma": 47.2, "hue": 74.5, "gleam_pct": 0.4, "clipped_pct": 0.0, "grain": 5.74, "ridge": 7.38, "line": 0.534, "finger_px": 5.8}
   wrist z+         {"px": 47, "L10": 46.8, "L50": 55.1, "L90": 60.3, "span": 13.5, "chroma": 45.7, "hue": 71.4, "gleam_pct": 0.0, "clipped_pct": 0.0, "grain": 3.0}
   fist z-          {"px": 932, "L10": 38.2, "L50": 61.2, "L90": 74.6, "span": 36.4, "chroma": 45.7, "hue": 71.0, "gleam_pct": 0.0, "clipped_pct": 0.0, "grain": 6.36, "ridge": 5.95, "line": 0.197, "finger_px": 7.6}
   wrist z-         {"px": 2530, "L10": 31.2, "L50": 59.4, "L90": 83.3, "span": 52.1, "chroma": 44.8, "hue": 71.6, "gleam_pct": 8.5, "clipped_pct": 0.0, "grain": 3.07}
   fist minus wrist {"L50": 5.5, "span": -16.9, "chroma": 1.5, "hue": 0.7, "gleam_pct": -8.2, "grain": 3.1}
k1_r32q_Tdq_00
   fist             {"px": 1474, "L10": 37.1, "L50": 60.1, "L90": 75.3, "span": 38.2, "chroma": 46.1, "hue": 70.0, "gleam_pct": 0.1, "clipped_pct": 0.0, "grain": 8.23}
   wrist            {"px": 2577, "L10": 31.5, "L50": 59.1, "L90": 83.0, "span": 51.5, "chroma": 44.8, "hue": 71.6, "gleam_pct": 8.3, "clipped_pct": 0.0, "grain": 3.07}
   fist z+          {"px": 542, "L10": 48.4, "L50": 65.2, "L90": 76.8, "span": 28.4, "chroma": 47.5, "hue": 72.1, "gleam_pct": 0.4, "clipped_pct": 0.0, "grain": 8.59, "ridge": 7.58, "line": 0.379, "finger_px": 5.8}
   wrist z+         {"px": 47, "L10": 46.8, "L50": 55.1, "L90": 60.3, "span": 13.5, "chroma": 45.7, "hue": 71.4, "gleam_pct": 0.0, "clipped_pct": 0.0, "grain": 3.0}
   fist z-          {"px": 932, "L10": 34.7, "L50": 55.6, "L90": 73.4, "span": 38.7, "chroma": 45.4, "hue": 68.8, "gleam_pct": 0.0, "clipped_pct": 0.0, "grain": 7.97, "ridge": 6.29, "line": 0.149, "finger_px": 7.6}
   wrist z-         {"px": 2530, "L10": 31.2, "L50": 59.4, "L90": 83.3, "span": 52.1, "chroma": 44.8, "hue": 71.6, "gleam_pct": 8.5, "clipped_pct": 0.0, "grain": 3.07}
   fist minus wrist {"L50": 1.0, "span": -13.3, "chroma": 1.3, "hue": -1.6, "gleam_pct": -8.2, "grain": 5.16}
== walk still, installed king (masks from shape27/C)
k1_r32_C_walk.png
   fist             {"px": 1157, "L10": 34.4, "L50": 47.1, "L90": 59.4, "span": 24.9, "chroma": 43.4, "hue": 64.7, "gleam_pct": 0.0, "clipped_pct": 0.0, "grain": 6.03}
   wrist            {"px": 589, "L10": 16.5, "L50": 62.5, "L90": 80.8, "span": 64.3, "chroma": 39.9, "hue": 71.3, "gleam_pct": 5.6, "clipped_pct": 0.0, "grain": 5.38}
   fist z+          {"px": 601, "L10": 40.4, "L50": 49.1, "L90": 60.7, "span": 20.3, "chroma": 45.5, "hue": 65.0, "gleam_pct": 0.0, "clipped_pct": 0.0, "grain": 5.9, "ridge": 4.53, "line": 0.043, "finger_px": 6.1}
   wrist z+         {"px": 32, "L10": 43.1, "L50": 50.1, "L90": 56.5, "span": 13.4, "chroma": 50.6, "hue": 64.7, "gleam_pct": 0.0, "clipped_pct": 0.0, "grain": 1.31}
   fist z-          {"px": 556, "L10": 31.8, "L50": 42.7, "L90": 56.8, "span": 25.0, "chroma": 41.3, "hue": 64.3, "gleam_pct": 0.0, "clipped_pct": 0.0, "grain": 6.16, "ridge": 6.36, "line": 0.195, "finger_px": 5.9}
   wrist z-         {"px": 557, "L10": 16.0, "L50": 64.3, "L90": 81.5, "span": 65.5, "chroma": 39.3, "hue": 71.8, "gleam_pct": 5.9, "clipped_pct": 0.0, "grain": 5.53}
   fist minus wrist {"L50": -15.4, "span": -39.4, "chroma": 3.5, "hue": -6.6, "gleam_pct": -5.6, "grain": 0.65}
k1_r30_Cclay_walk.png
   fist             {"px": 1157, "L10": 70.8, "L50": 75.6, "L90": 80.2, "span": 9.4, "chroma": 20.6, "hue": 62.1, "gleam_pct": 0.0, "clipped_pct": 0.0, "grain": 4.39}
   wrist            {"px": 589, "L10": 71.3, "L50": 74.1, "L90": 76.6, "span": 5.3, "chroma": 20.1, "hue": 59.8, "gleam_pct": 0.0, "clipped_pct": 0.0, "grain": 3.03}
   fist z+          {"px": 601, "L10": 73.0, "L50": 76.3, "L90": 81.6, "span": 8.6, "chroma": 20.7, "hue": 62.8, "gleam_pct": 0.0, "clipped_pct": 0.0, "grain": 2.42, "ridge": 2.01, "line": 0.5, "finger_px": 6.1}
   wrist z+         {"px": 32, "L10": 75.1, "L50": 75.3, "L90": 75.7, "span": 0.6, "chroma": 20.5, "hue": 64.2, "gleam_pct": 0.0, "clipped_pct": 0.0, "grain": 0.21}
   fist z-          {"px": 556, "L10": 69.6, "L50": 74.1, "L90": 78.8, "span": 9.2, "chroma": 20.4, "hue": 61.2, "gleam_pct": 0.0, "clipped_pct": 0.0, "grain": 5.56, "ridge": 7.98, "line": 0.227, "finger_px": 5.9}
   wrist z-         {"px": 557, "L10": 71.1, "L50": 74.1, "L90": 76.7, "span": 5.6, "chroma": 20.1, "hue": 59.6, "gleam_pct": 0.0, "clipped_pct": 0.0, "grain": 3.11}
   fist minus wrist {"L50": 1.5, "span": 4.1, "chroma": 0.5, "hue": 2.3, "gleam_pct": 0.0, "grain": 1.36}
== walk still, trial H3e (masks from shape31/WH3e): clay, gold untreated, T1, Ta, Tb, Tc
k1_r31_WH3eclay_walk.png
   fist             {"px": 569, "L10": 70.9, "L50": 76.6, "L90": 81.0, "span": 10.1, "chroma": 20.4, "hue": 62.6, "gleam_pct": 0.0, "clipped_pct": 0.0, "grain": 4.76}
   wrist            {"px": 579, "L10": 71.3, "L50": 74.1, "L90": 76.5, "span": 5.2, "chroma": 20.2, "hue": 59.9, "gleam_pct": 0.0, "clipped_pct": 0.0, "grain": 2.92}
   fist z+          {"px": 319, "L10": 74.1, "L50": 77.5, "L90": 82.3, "span": 8.1, "chroma": 20.4, "hue": 63.9, "gleam_pct": 0.0, "clipped_pct": 0.0, "grain": 2.43, "ridge": 1.67, "line": 0.437, "finger_px": 4.5}
   wrist z+         {"px": 32, "L10": 75.1, "L50": 75.3, "L90": 75.7, "span": 0.6, "chroma": 20.5, "hue": 64.2, "gleam_pct": 0.0, "clipped_pct": 0.0, "grain": 0.2}
   fist z-          {"px": 250, "L10": 69.5, "L50": 73.4, "L90": 79.1, "span": 9.6, "chroma": 20.4, "hue": 61.0, "gleam_pct": 0.0, "clipped_pct": 0.0, "grain": 6.16, "ridge": 8.01, "line": 0.474, "finger_px": 4.0}
   wrist z-         {"px": 547, "L10": 71.1, "L50": 74.1, "L90": 76.6, "span": 5.5, "chroma": 20.2, "hue": 59.6, "gleam_pct": 0.0, "clipped_pct": 0.0, "grain": 3.0}
   fist minus wrist {"L50": 2.5, "span": 4.9, "chroma": 0.2, "hue": 2.7, "gleam_pct": 0.0, "grain": 1.84}
k1_r31_WH3eM2_walk.png
   fist             {"px": 569, "L10": 33.3, "L50": 57.0, "L90": 73.3, "span": 40.0, "chroma": 44.7, "hue": 69.5, "gleam_pct": 0.0, "clipped_pct": 0.0, "grain": 7.78}
   wrist            {"px": 579, "L10": 16.4, "L50": 62.0, "L90": 81.0, "span": 64.6, "chroma": 39.9, "hue": 71.2, "gleam_pct": 5.7, "clipped_pct": 0.0, "grain": 5.35}
   fist z+          {"px": 319, "L10": 49.2, "L50": 65.5, "L90": 75.4, "span": 26.2, "chroma": 47.4, "hue": 73.2, "gleam_pct": 0.0, "clipped_pct": 0.0, "grain": 8.69, "ridge": 6.17, "line": 0.166, "finger_px": 4.5}
   wrist z+         {"px": 32, "L10": 43.1, "L50": 50.1, "L90": 56.5, "span": 13.4, "chroma": 50.6, "hue": 64.7, "gleam_pct": 0.0, "clipped_pct": 0.0, "grain": 1.24}
   fist z-          {"px": 250, "L10": 30.0, "L50": 41.9, "L90": 58.5, "span": 28.5, "chroma": 41.4, "hue": 64.0, "gleam_pct": 0.0, "clipped_pct": 0.0, "grain": 6.38, "ridge": 7.06, "line": 0.129, "finger_px": 4.0}
   wrist z-         {"px": 547, "L10": 15.9, "L50": 63.8, "L90": 81.5, "span": 65.6, "chroma": 39.3, "hue": 71.7, "gleam_pct": 6.0, "clipped_pct": 0.0, "grain": 5.5}
   fist minus wrist {"L50": -5.0, "span": -24.6, "chroma": 4.8, "hue": -1.7, "gleam_pct": -5.7, "grain": 2.43}
k1_r32_T1_walk.png
   fist             {"px": 569, "L10": 28.3, "L50": 50.7, "L90": 72.1, "span": 43.8, "chroma": 43.4, "hue": 67.3, "gleam_pct": 0.0, "clipped_pct": 0.0, "grain": 10.77}
   wrist            {"px": 579, "L10": 16.4, "L50": 62.0, "L90": 81.0, "span": 64.6, "chroma": 39.9, "hue": 71.2, "gleam_pct": 5.7, "clipped_pct": 0.0, "grain": 5.35}
   fist z+          {"px": 319, "L10": 34.5, "L50": 61.8, "L90": 74.9, "span": 40.4, "chroma": 46.4, "hue": 70.9, "gleam_pct": 0.0, "clipped_pct": 0.0, "grain": 12.79, "ridge": 7.4, "line": 0.307, "finger_px": 4.5}
   wrist z+         {"px": 32, "L10": 43.1, "L50": 50.1, "L90": 56.5, "span": 13.4, "chroma": 50.6, "hue": 64.7, "gleam_pct": 0.0, "clipped_pct": 0.0, "grain": 1.24}
   fist z-          {"px": 250, "L10": 26.0, "L50": 36.2, "L90": 54.0, "span": 27.9, "chroma": 39.7, "hue": 62.1, "gleam_pct": 0.0, "clipped_pct": 0.0, "grain": 7.32, "ridge": 6.73, "line": 0.004, "finger_px": 4.0}
   wrist z-         {"px": 547, "L10": 15.9, "L50": 63.8, "L90": 81.5, "span": 65.6, "chroma": 39.3, "hue": 71.7, "gleam_pct": 6.0, "clipped_pct": 0.0, "grain": 5.5}
   fist minus wrist {"L50": -11.3, "span": -20.8, "chroma": 3.5, "hue": -3.9, "gleam_pct": -5.7, "grain": 5.42}
k1_r32_Ta_walk.png
   fist             {"px": 569, "L10": 23.7, "L50": 47.2, "L90": 71.1, "span": 47.4, "chroma": 42.1, "hue": 66.5, "gleam_pct": 0.0, "clipped_pct": 0.0, "grain": 12.67}
   wrist            {"px": 579, "L10": 16.4, "L50": 62.0, "L90": 81.0, "span": 64.6, "chroma": 39.9, "hue": 71.2, "gleam_pct": 5.7, "clipped_pct": 0.0, "grain": 5.35}
   fist z+          {"px": 319, "L10": 28.9, "L50": 58.7, "L90": 74.7, "span": 45.8, "chroma": 45.3, "hue": 69.8, "gleam_pct": 0.0, "clipped_pct": 0.0, "grain": 14.93, "ridge": 8.07, "line": 0.395, "finger_px": 4.5}
   wrist z+         {"px": 32, "L10": 43.1, "L50": 50.1, "L90": 56.5, "span": 13.4, "chroma": 50.6, "hue": 64.7, "gleam_pct": 0.0, "clipped_pct": 0.0, "grain": 1.24}
   fist z-          {"px": 250, "L10": 21.9, "L50": 34.2, "L90": 53.9, "span": 31.9, "chroma": 38.1, "hue": 61.5, "gleam_pct": 0.0, "clipped_pct": 0.0, "grain": 8.88, "ridge": 7.34, "line": 0.026, "finger_px": 4.0}
   wrist z-         {"px": 547, "L10": 15.9, "L50": 63.8, "L90": 81.5, "span": 65.6, "chroma": 39.3, "hue": 71.7, "gleam_pct": 6.0, "clipped_pct": 0.0, "grain": 5.5}
   fist minus wrist {"L50": -14.8, "span": -17.2, "chroma": 2.2, "hue": -4.7, "gleam_pct": -5.7, "grain": 7.32}
k1_r32_Tb_walk.png
   fist             {"px": 569, "L10": 19.2, "L50": 44.7, "L90": 70.6, "span": 51.4, "chroma": 40.9, "hue": 65.8, "gleam_pct": 0.0, "clipped_pct": 0.0, "grain": 13.93}
   wrist            {"px": 579, "L10": 16.4, "L50": 62.0, "L90": 81.0, "span": 64.6, "chroma": 39.9, "hue": 71.2, "gleam_pct": 5.7, "clipped_pct": 0.0, "grain": 5.35}
   fist z+          {"px": 319, "L10": 24.9, "L50": 56.4, "L90": 73.9, "span": 49.0, "chroma": 44.2, "hue": 68.9, "gleam_pct": 0.0, "clipped_pct": 0.0, "grain": 16.35, "ridge": 8.63, "line": 0.46, "finger_px": 4.5}
   wrist z+         {"px": 32, "L10": 43.1, "L50": 50.1, "L90": 56.5, "span": 13.4, "chroma": 50.6, "hue": 64.7, "gleam_pct": 0.0, "clipped_pct": 0.0, "grain": 1.24}
   fist z-          {"px": 250, "L10": 16.9, "L50": 33.5, "L90": 53.9, "span": 37.0, "chroma": 36.7, "hue": 61.0, "gleam_pct": 0.0, "clipped_pct": 0.0, "grain": 9.9, "ridge": 7.94, "line": 0.035, "finger_px": 4.0}
   wrist z-         {"px": 547, "L10": 15.9, "L50": 63.8, "L90": 81.5, "span": 65.6, "chroma": 39.3, "hue": 71.7, "gleam_pct": 6.0, "clipped_pct": 0.0, "grain": 5.5}
   fist minus wrist {"L50": -17.3, "span": -13.2, "chroma": 1.0, "hue": -5.4, "gleam_pct": -5.7, "grain": 8.58}
k1_r32_Tc_walk.png
   fist             {"px": 569, "L10": 23.9, "L50": 47.7, "L90": 71.0, "span": 47.1, "chroma": 42.3, "hue": 66.6, "gleam_pct": 0.0, "clipped_pct": 0.0, "grain": 12.59}
   wrist            {"px": 579, "L10": 16.4, "L50": 62.0, "L90": 81.0, "span": 64.6, "chroma": 39.9, "hue": 71.2, "gleam_pct": 5.7, "clipped_pct": 0.0, "grain": 5.35}
   fist z+          {"px": 319, "L10": 28.9, "L50": 58.8, "L90": 74.4, "span": 45.5, "chroma": 45.3, "hue": 69.7, "gleam_pct": 0.0, "clipped_pct": 0.0, "grain": 14.91, "ridge": 8.11, "line": 0.396, "finger_px": 4.5}
   wrist z+         {"px": 32, "L10": 43.1, "L50": 50.1, "L90": 56.5, "span": 13.4, "chroma": 50.6, "hue": 64.7, "gleam_pct": 0.0, "clipped_pct": 0.0, "grain": 1.24}
   fist z-          {"px": 250, "L10": 22.6, "L50": 34.6, "L90": 54.9, "span": 32.3, "chroma": 38.5, "hue": 61.8, "gleam_pct": 0.0, "clipped_pct": 0.0, "grain": 8.66, "ridge": 6.76, "line": 0.097, "finger_px": 4.0}
   wrist z-         {"px": 547, "L10": 15.9, "L50": 63.8, "L90": 81.5, "span": 65.6, "chroma": 39.3, "hue": 71.7, "gleam_pct": 6.0, "clipped_pct": 0.0, "grain": 5.5}
   fist minus wrist {"L50": -14.3, "span": -17.5, "chroma": 2.4, "hue": -4.6, "gleam_pct": -5.7, "grain": 7.24}
== walk still, trial H3e with Td (k1_r32_Td_walk; masks from shape31/WH3e)
k1_r32_Td_walk
   fist             {"px": 569, "L10": 29.1, "L50": 51.1, "L90": 72.0, "span": 42.8, "chroma": 43.5, "hue": 67.5, "gleam_pct": 0.0, "clipped_pct": 0.0, "grain": 10.73}
   wrist            {"px": 579, "L10": 16.4, "L50": 62.0, "L90": 81.0, "span": 64.6, "chroma": 39.9, "hue": 71.2, "gleam_pct": 5.7, "clipped_pct": 0.0, "grain": 5.35}
   fist z+          {"px": 319, "L10": 34.6, "L50": 61.8, "L90": 74.9, "span": 40.3, "chroma": 46.4, "hue": 70.9, "gleam_pct": 0.0, "clipped_pct": 0.0, "grain": 12.76, "ridge": 7.42, "line": 0.299, "finger_px": 4.5}
   wrist z+         {"px": 32, "L10": 43.1, "L50": 50.1, "L90": 56.5, "span": 13.4, "chroma": 50.6, "hue": 64.7, "gleam_pct": 0.0, "clipped_pct": 0.0, "grain": 1.24}
   fist z-          {"px": 250, "L10": 26.2, "L50": 36.6, "L90": 56.7, "span": 30.6, "chroma": 39.8, "hue": 62.5, "gleam_pct": 0.0, "clipped_pct": 0.0, "grain": 7.27, "ridge": 6.51, "line": 0.084, "finger_px": 4.0}
   wrist z-         {"px": 547, "L10": 15.9, "L50": 63.8, "L90": 81.5, "span": 65.6, "chroma": 39.3, "hue": 71.7, "gleam_pct": 6.0, "clipped_pct": 0.0, "grain": 5.5}
   fist minus wrist {"L50": -10.9, "span": -21.8, "chroma": 3.6, "hue": -3.7, "gleam_pct": -5.7, "grain": 5.38}
```

## Outlines of the installed king through the stills' cameras (MEASURED; H3e's are in round 31's `sil31_WH3e.log`)

```
== shape27/C/king_left1.glb
  walk still    hand z+: px  701.4 (24.9 x 38.6)  solid 0.972  holes  0.00 px  share back 18.7 | fingers  2.2 17.1 19.1 19.2 | thumb 20.5 | palm  3.2 | wrist  0.1  fingers seen 4  rod: seen  23, behind fingers  57, thumb  20, blocks   0, other   0
  walk still    hand z-: px  703.3 (33.0 x 43.0)  solid 0.689  holes  0.00 px  share back 40.0 | fingers  1.1  3.7  4.2  9.8 | thumb 29.4 | palm  4.0 | wrist  7.7  fingers seen 3  rod: seen  16, behind fingers   0, thumb  17, blocks  63, other   4
  pass frame 00 hand z+: px 1397.0 (37.8 x 52.2)  solid 0.954  holes  0.00 px  share back 23.8 | fingers  1.9 14.4 15.4 15.8 | thumb 26.4 | palm  2.3 | wrist  0.0  fingers seen 3  rod: seen  22, behind fingers  49, thumb  20, blocks   2, other   7
  pass frame 00 hand z-: px 1630.8 (44.6 x 60.9)  solid 0.800  holes  0.00 px  share back 32.1 | fingers  1.1  5.6  6.7 12.5 | thumb 24.3 | palm  5.0 | wrist 12.7  fingers seen 3  rod: seen  18, behind fingers  20, thumb  17, blocks  44, other   0
  pass frame 06 hand z+: px 1459.2 (42.0 x 54.2)  solid 0.913  holes  0.00 px  share back 25.2 | fingers  2.0 13.4 14.3 13.7 | thumb 30.1 | palm  1.4 | wrist  0.0  fingers seen 4  rod: seen  22, behind fingers  37, thumb  20, blocks   8, other  14
  pass frame 06 hand z-: px 1854.7 (46.6 x 64.6)  solid 0.849  holes  0.05 px  share back 29.7 | fingers  1.1  6.7  8.2 13.4 | thumb 21.9 | palm  5.1 | wrist 13.8  fingers seen 3  rod: seen  19, behind fingers  42, thumb  19, blocks  20, other   0
  pass frame 12 hand z+: px 1406.5 (44.8 x 54.2)  solid 0.874  holes  0.00 px  share back 27.1 | fingers  2.2 12.2 13.1 10.9 | thumb 34.3 | palm  0.2 | wrist  0.0  fingers seen 4  rod: seen  23, behind fingers  30, thumb  20, blocks   7, other  20
  pass frame 12 hand z-: px 1984.0 (45.8 x 67.2)  solid 0.908  holes  0.00 px  share back 27.3 | fingers  1.1  8.4 10.0 14.5 | thumb 18.6 | palm  5.2 | wrist 14.8  fingers seen 3  rod: seen  20, behind fingers  55, thumb  20, blocks   5, other   0
  pass frame 17 hand z+: px 1252.1 (45.0 x 52.9)  solid 0.847  holes  0.00 px  share back 28.5 | fingers  2.4 11.9 12.5  7.0 | thumb 37.8 | palm  0.0 | wrist  0.0  fingers seen 4  rod: seen  23, behind fingers  24, thumb  20, blocks   9, other  24
  pass frame 17 hand z-: px 2002.2 (45.5 x 68.2)  solid 0.946  holes  0.00 px  share back 25.0 | fingers  1.5  9.9 11.5 15.3 | thumb 16.4 | palm  5.0 | wrist 15.5  fingers seen 3  rod: seen  21, behind fingers  55, thumb  20, blocks   4, other  -0
  close still   hand z+: px 4628.8 (74.1 x 93.0)  solid 0.977  holes  0.00 px  share back 10.3 | fingers  1.4 17.0 22.2 25.0 | thumb 20.3 | palm  3.8 | wrist  0.0  fingers seen 3  rod: seen  19, behind fingers  52, thumb  14, blocks   3, other  10
  close still   hand z-: px 3752.5 (99.1 x 98.2)  solid 0.535  holes  0.00 px  share back 35.9 | fingers  0.0  0.3  1.1 17.9 | thumb 11.7 | palm  9.5 | wrist 23.6  fingers seen 1  rod: seen   0, behind fingers   0, thumb   0, blocks  34, other  66
  front still   hand z+: px 2137.5 (51.6 x 65.1)  solid 0.921  holes  0.00 px  share back 30.4 | fingers  2.0 11.8 11.8 10.7 | thumb 32.6 | palm  0.6 | wrist  0.0  fingers seen 3  rod: seen  23, behind fingers  28, thumb  21, blocks  18, other   9
  front still   hand z-: px 2782.0 (51.5 x 79.0)  solid 0.927  holes  0.00 px  share back 29.2 | fingers  1.5  9.8 10.6 13.0 | thumb 22.0 | palm  3.6 | wrist 10.2  fingers seen 3  rod: seen  20, behind fingers  57, thumb  21, blocks   2, other   0
```

## Render budget (each job counted before it was started)

```
07:52:52 views C (walk,front) started: free 875 MB, peak allowed 11 MB, left at the worst 864 MB (reserve 600 MB)
07:55:27 views C (walk,front) ended: free 868 MB
07:55:47 pass CP started: free 868 MB, peak allowed 42 MB, left at the worst 826 MB (reserve 600 MB)
08:03:12 pass CP ended: free 825 MB
08:03:34 views T1 (walk) started: free 822 MB, peak allowed 3 MB, left at the worst 819 MB (reserve 600 MB)
08:05:04 views T1 (walk) ended: free 820 MB
08:05:26 views Ta (walk) started: free 820 MB, peak allowed 3 MB, left at the worst 817 MB (reserve 600 MB)
08:06:54 views Ta (walk) ended: free 818 MB
08:07:16 views Tb (walk) started: free 818 MB, peak allowed 3 MB, left at the worst 815 MB (reserve 600 MB)
08:08:44 views Tb (walk) ended: free 817 MB
08:09:05 pass WH3eclayP started: free 837 MB, peak allowed 42 MB, left at the worst 795 MB (reserve 600 MB)
08:16:20 pass WH3eclayP ended: free 802 MB
08:16:41 views Tc (walk) started: free 781 MB, peak allowed 3 MB, left at the worst 778 MB (reserve 600 MB)
08:18:10 views Tc (walk) ended: free 780 MB
08:18:31 pass WH3eM2P started: free 779 MB, peak allowed 42 MB, left at the worst 737 MB (reserve 600 MB)
08:25:49 pass WH3eM2P ended: free 739 MB
08:26:12 views Tcclay (walk) started: free 755 MB, peak allowed 3 MB, left at the worst 752 MB (reserve 600 MB)
08:27:42 views Tcclay (walk) ended: free 754 MB
08:28:04 views TcF (front) started: free 732 MB, peak allowed 8 MB, left at the worst 724 MB (reserve 600 MB)
08:30:12 views TcF (front) ended: free 722 MB
08:30:35 pass TcP started: free 721 MB, peak allowed 42 MB, left at the worst 679 MB (reserve 600 MB)
08:37:44 pass TcP ended: free 685 MB
08:38:06 views T1F (front) started: free 685 MB, peak allowed 8 MB, left at the worst 677 MB (reserve 600 MB)
08:40:15 views T1F (front) ended: free 674 MB
08:40:39 pass TcclayP started: free 694 MB, peak allowed 42 MB, left at the worst 652 MB (reserve 600 MB)
08:47:53 pass TcclayP ended: free 651 MB
08:48:21 views Td (walk,front) started: free 629 MB, peak allowed 11 MB, left at the worst 618 MB (reserve 600 MB)
08:51:00 views Td (walk,front) ended: free 619 MB
08:51:23 one pass frame U9 started: free 619 MB, peak allowed 4 MB, left at the worst 615 MB (reserve 600 MB)
08:52:43 one pass frame U9 ended: free 618 MB
08:53:04 one pass frame Tdq started: free 612 MB, peak allowed 4 MB, left at the worst 608 MB (reserve 600 MB)
08:54:22 one pass frame Tdq ended: free 633 MB
08:54:44 views Tdclay (walk) started: free 651 MB, peak allowed 3 MB, left at the worst 648 MB (reserve 600 MB)
08:56:13 views Tdclay (walk) ended: free 650 MB
08:57:22 pass TdP NOT STARTED: free 640 MB, peak 44 MB, reserve 600 MB
08:58:52 pass frames 06 to 17 of the take TdP started: free 640 MB, peak allowed 34 MB, left at the worst 606 MB (reserve 600 MB)
09:03:48 pass frames 06 to 17 of the take TdP ended: free 620 MB
```

## Room made on the disk (what was removed and how it was checked to be re-fetchable)

```
== 07:52:03 round 32 room. Free before: 588 MB (reserve 600; the brief's three attachments, 13.4 MB, arrived on this disk).
npm's download cache /home/user/.npm/_cacache: 294,571,219 bytes, 741 index entries, every one with an integrity hash (718 of registry.npmjs.org, 576 of them package tarballs; 23 advisory look-ups); list of keys, hashes and sizes kept in out/work/king1/r32_npm_cache_keys.txt (146,100 bytes).
Unused: no npm or node process running; newest file in it written 2026-12-05 14:50 UTC; node_modules is installed and nothing here runs npm install. Reproducible, checked on a sample: 5 tarballs (every 140th of the list) fetched again from the registry, sha512 equal to the recorded integrity in all 5.
Removed: /home/user/.npm/_cacache only (_npx, _logs, _prebuilds left).
Free after: 875 MB at 07:52:04
07:59:01 queue: three tuning walk views (T1, Ta, Tb) put before the two untreated passes not yet begun (file replaced whole, by mv)
08:11:24 queue: one more tuning walk view (Tc: Ta without the seams between blocks) put before the untreated gold pass, which had not begun
08:19:25 queue: the four jobs after the untreated gold pass (none begun) changed from Ta to Tc: Tc keeps more of the far fist's line measure (0.097 against 0.026; untreated 0.129) and fewer pixels under L* 25 (15.6 against 17.6 %), the chest fist the same
08:31:29 queue: the gentlest strength's front still (T1F) put before the treated clay pass, which had not begun: at the front still's size Tc's gaps read as drawn dark lines (my reading), so the gentlest is drawn there too for comparison
08:48:55 second queue (r32b.sh, begun only after the first had ended at 08:47:53): Td (T1's strength with Tc's rule for block seams; made by the same tool, block_seams=0, orm sha256 585862990a9d74b359c832f9999a553714a62329801b2896452718038b5eba9e) walk and front; then single frames from where pass frame 09 stands (4 MB each counted), untreated, Td, Tc: cheap in-engine comparisons, not frames of a take
08:52:00 second queue: Tc's single frame taken off (its frame 09 of the take stands for it if the untreated single frame equals the take's frame 09), Td's clay walk still put in its place; neither had begun
08:53:17 room: local copies of proof composites already pushed (derived from the stills by comp30.py / film32.sh, never originals) removed from out/work/king1/pic32/ only after each one's sha256 was read back equal from the pushed commit 57d0467e763e9044016d641165a569662d662631 (remote ref read at the same moment); the stills they were made from are kept:
  removed k1_r32_front_half_C_H3e_H3eTc_TD.png 4841207 bytes sha256 ba7a2b1b86d12d61af5e464fa6a10f2c8056da7fb3b0d07180ba84f25c10850c (equal in the pushed commit)
  removed k1_r32_front_half_H3e_T1_Td_Tc.png 1726792 bytes sha256 c22faf566312bfd8fb5079ca2a93db71fa3803bc1db55861c51601f2b765a59a (equal in the pushed commit)
  removed k1_r32_pass_clay_H3e_H3eTc.mp4 2380666 bytes sha256 82a1038bfc4f80c7199010a74746ae65cfa4203c0ced6584279f6024ff7b357f (equal in the pushed commit)
  removed k1_r32_pass_gold_C_H3e.mp4 2519998 bytes sha256 6eacc7d6fbdd2a2c42c1aaecb01dc0937d6585849d7b000d624e58c7770e263a (equal in the pushed commit)
  removed k1_r32_pass_gold_C_H3e_H3eTc.mp4 3771373 bytes sha256 e7cf2022f06eea4f06ba9a4bc0187fd849ab7bc30897a70036f056940af27724 (equal in the pushed commit)
  removed k1_r32_walk_clay_C_H3e_H3eTc.png 1460717 bytes sha256 609d62f68af085add30fb25daeea90e04bb0ee1cfc560caa39ba05dba1205fb8 (equal in the pushed commit)
  removed k1_r32_walk_gold_C_H3e_H3eTa.png 1475552 bytes sha256 53b15f35569b2c0fbdd09f0ab3d39fb3b620f12e04e62ce8cdab4fd5fda63a89 (equal in the pushed commit)
  removed k1_r32_walk_gold_C_H3e_H3eTc.png 1475267 bytes sha256 995e1a1f8dbc1fcbcfa148a6c7ede53a5e3dfc166a033faf4fb17d3b8dac2390 (equal in the pushed commit)
  removed k1_r32_walk_gold_H3e_Td_Tc.png 1471193 bytes sha256 9b75e16e0b752e596faafe26f391e15aacba60722f01d2d63b2f86f0ed27d901 (equal in the pushed commit)
  removed k1_r32_walk_gold_tuning_H3e_T1_Ta_Tb_Tc.png 2935373 bytes sha256 c44e8d03ecde39050313f7d31f1326f5016fdea56d8e5683f92e88218a4fdbc3 (equal in the pushed commit)
  free after: 633 MB
08:56:53 room: two more pushed composites removed after read-back from 10563dba6beb8d6b63a28834ae173a52c0b2bce2, and my own enlargements for diagnosis (pic32/_diag_*.png, _td_*, _look_small.jpg: made by crop32.py from stills that are kept, never sent, never proof):
  removed k1_r32_passpos_gold_one_frame_H3e_Td.png 1552521 bytes sha256 6b6fcd5e1bc19234d95d5abae8438d0030e610a57b3d91c13b70a96ab994f7ce (equal in the pushed commit)
  removed k1_r32_walk_clay_H3e_Td_Tc.png 1450927 bytes sha256 5e485549769773c2899d7da16fc672b5bc46a597dd173b730458cf67187548c8 (equal in the pushed commit)
  diagnosis enlargements: 26 files, 12101664 bytes removed
  free after: 651 MB
08:57:00 third queue (r32b.sh again, after the second had ended; its queue kept as r32_queue_b1.txt): Td's own 18-frame gold pass, the same take as the others. Bytes counted first: one pass has cost 43 MB (counted 42); 44 MB now counted against 651 MB free, leaving 607 at the worst, reserve 600. If the queue's own check refuses it, it is not drawn
08:58:31 Td's 18-frame pass REFUSED by the queue's own check at 08:57:22 (free 640 MB after the build, 44 counted, reserve 600): not drawn. Instead frames 06 to 17 of the same take (walk32b.mjs: frames 00 to 05 stepped by the engine but not drawn, so ticks and cameras are the take's own): 12 frames of about 1.73 MB = 21 MB plus the 12 MB a pass has cost beyond its frames = 33; 34 MB counted against 640 free, 606 at the worst. Whether the frames are the take's own is checked afterwards by the rest of each frame against the untreated take's frame
09:04:43 room: local copy of the pushed film k1_r32_pass_gold_frames06to17_H3e_Td_Tc.mp4 removed after read-back equal (d4076555f350a54e5cf3f981eef7970e92e4cb2219c922f00239f8dc255c1a50) from 0b2d877c312a78c69911697e0bc4cae92482f438; free 618 MB
```

## Proof pictures and motion (branch `agent/king1-proofs-round32`, never merged; each line: path, sha256 as pushed, sha256 read back, bytes)

```
commit e17518c4755c3cc661326b098d0de161aaf4ded9 (remote e17518c4755c3cc661326b098d0de161aaf4ded9)
proofs/king1/round32/k1_r32_walk_gold_C_H3e_H3eTa.png 53b15f35569b2c0fbdd09f0ab3d39fb3b620f12e04e62ce8cdab4fd5fda63a89 in place 53b15f35569b2c0fbdd09f0ab3d39fb3b620f12e04e62ce8cdab4fd5fda63a89 1475552 bytes
round ref agent/king1-proofs-round32 = e17518c4755c3cc661326b098d0de161aaf4ded9 at 08:09:26
commit 2bba6bd4c580962e100b31259e0364b4fd089b50 (remote 2bba6bd4c580962e100b31259e0364b4fd089b50)
proofs/king1/round32/k1_r32_walk_gold_C_H3e_H3eTc.png 995e1a1f8dbc1fcbcfa148a6c7ede53a5e3dfc166a033faf4fb17d3b8dac2390 in place 995e1a1f8dbc1fcbcfa148a6c7ede53a5e3dfc166a033faf4fb17d3b8dac2390 1475267 bytes
proofs/king1/round32/k1_r32_walk_gold_tuning_H3e_T1_Ta_Tb_Tc.png c44e8d03ecde39050313f7d31f1326f5016fdea56d8e5683f92e88218a4fdbc3 in place c44e8d03ecde39050313f7d31f1326f5016fdea56d8e5683f92e88218a4fdbc3 2935373 bytes
round ref agent/king1-proofs-round32 = 2bba6bd4c580962e100b31259e0364b4fd089b50 at 08:19:44
commit 3c3f165c072fa475b26a9f4a8a5eac8d5e209732 (remote 3c3f165c072fa475b26a9f4a8a5eac8d5e209732)
proofs/king1/round32/k1_r32_walk_clay_C_H3e_H3eTc.png 609d62f68af085add30fb25daeea90e04bb0ee1cfc560caa39ba05dba1205fb8 in place 609d62f68af085add30fb25daeea90e04bb0ee1cfc560caa39ba05dba1205fb8 1460717 bytes
proofs/king1/round32/k1_r32_pass_gold_C_H3e.mp4 6eacc7d6fbdd2a2c42c1aaecb01dc0937d6585849d7b000d624e58c7770e263a in place 6eacc7d6fbdd2a2c42c1aaecb01dc0937d6585849d7b000d624e58c7770e263a 2519998 bytes
round ref agent/king1-proofs-round32 = 3c3f165c072fa475b26a9f4a8a5eac8d5e209732 at 08:28:11
commit 03a78b1ebc4d40e47aa7e6a96e4c5b95868024f1 (remote 03a78b1ebc4d40e47aa7e6a96e4c5b95868024f1)
proofs/king1/round32/k1_r32_pass_gold_C_H3e_H3eTc.mp4 e7cf2022f06eea4f06ba9a4bc0187fd849ab7bc30897a70036f056940af27724 in place e7cf2022f06eea4f06ba9a4bc0187fd849ab7bc30897a70036f056940af27724 3771373 bytes
proofs/king1/round32/k1_r32_front_half_C_H3e_H3eTc_TD.png ba7a2b1b86d12d61af5e464fa6a10f2c8056da7fb3b0d07180ba84f25c10850c in place ba7a2b1b86d12d61af5e464fa6a10f2c8056da7fb3b0d07180ba84f25c10850c 4841207 bytes
round ref agent/king1-proofs-round32 = 03a78b1ebc4d40e47aa7e6a96e4c5b95868024f1 at 08:41:17
commit de7a4e21296859ebb769caec3d240415c71336c3 (remote de7a4e21296859ebb769caec3d240415c71336c3)
proofs/king1/round32/k1_r32_pass_clay_H3e_H3eTc.mp4 82a1038bfc4f80c7199010a74746ae65cfa4203c0ced6584279f6024ff7b357f in place 82a1038bfc4f80c7199010a74746ae65cfa4203c0ced6584279f6024ff7b357f 2380666 bytes
round ref agent/king1-proofs-round32 = de7a4e21296859ebb769caec3d240415c71336c3 at 08:48:42
commit 57d0467e763e9044016d641165a569662d662631 (remote 57d0467e763e9044016d641165a569662d662631)
proofs/king1/round32/k1_r32_walk_gold_H3e_Td_Tc.png 9b75e16e0b752e596faafe26f391e15aacba60722f01d2d63b2f86f0ed27d901 in place 9b75e16e0b752e596faafe26f391e15aacba60722f01d2d63b2f86f0ed27d901 1471193 bytes
proofs/king1/round32/k1_r32_front_half_H3e_T1_Td_Tc.png c22faf566312bfd8fb5079ca2a93db71fa3803bc1db55861c51601f2b765a59a in place c22faf566312bfd8fb5079ca2a93db71fa3803bc1db55861c51601f2b765a59a 1726792 bytes
round ref agent/king1-proofs-round32 = 57d0467e763e9044016d641165a569662d662631 at 08:53:06
commit 10563dba6beb8d6b63a28834ae173a52c0b2bce2 (remote 10563dba6beb8d6b63a28834ae173a52c0b2bce2)
proofs/king1/round32/k1_r32_walk_clay_H3e_Td_Tc.png 5e485549769773c2899d7da16fc672b5bc46a597dd173b730458cf67187548c8 in place 5e485549769773c2899d7da16fc672b5bc46a597dd173b730458cf67187548c8 1450927 bytes
proofs/king1/round32/k1_r32_passpos_gold_one_frame_H3e_Td.png 6b6fcd5e1bc19234d95d5abae8438d0030e610a57b3d91c13b70a96ab994f7ce in place 6b6fcd5e1bc19234d95d5abae8438d0030e610a57b3d91c13b70a96ab994f7ce 1552521 bytes
round ref agent/king1-proofs-round32 = 10563dba6beb8d6b63a28834ae173a52c0b2bce2 at 08:56:52
commit 0b2d877c312a78c69911697e0bc4cae92482f438 (remote 0b2d877c312a78c69911697e0bc4cae92482f438)
proofs/king1/round32/k1_r32_pass_gold_frames06to17_H3e_Td_Tc.mp4 d4076555f350a54e5cf3f981eef7970e92e4cb2219c922f00239f8dc255c1a50 in place d4076555f350a54e5cf3f981eef7970e92e4cb2219c922f00239f8dc255c1a50 2610427 bytes
round ref agent/king1-proofs-round32 = 0b2d877c312a78c69911697e0bc4cae92482f438 at 09:04:42
```

## Composites checked against the stills (MEASURED)

```
Pushed native composites read back from proof commit 0b2d877c312a78c69911697e0bc4cae92482f438 and compared with the stills by code:
k1_r32_walk_gold_C_H3e_H3eTc.png (4104, 765): cells against the stills ['k1_r32_C_walk', 'k1_r31_WH3eM2_walk', 'k1_r32_Tc_walk'] -> equal pixel for pixel
k1_r32_walk_gold_C_H3e_H3eTa.png (4104, 765): cells against the stills ['k1_r32_C_walk', 'k1_r31_WH3eM2_walk', 'k1_r32_Ta_walk'] -> equal pixel for pixel
k1_r32_walk_gold_H3e_Td_Tc.png (4104, 765): cells against the stills ['k1_r31_WH3eM2_walk', 'k1_r32_Td_walk', 'k1_r32_Tc_walk'] -> equal pixel for pixel
k1_r32_walk_clay_C_H3e_H3eTc.png (4104, 765): cells against the stills ['k1_r30_Cclay_walk', 'k1_r31_WH3eclay_walk', 'k1_r32_Tcclay_walk'] -> equal pixel for pixel
k1_r32_walk_clay_H3e_Td_Tc.png (4104, 765): cells against the stills ['k1_r31_WH3eclay_walk', 'k1_r32_Tdclay_walk', 'k1_r32_Tcclay_walk'] -> equal pixel for pixel
k1_r32_passpos_gold_one_frame_H3e_Td.png (2732, 765): cells against the stills ['k1_r32q_U9_00', 'k1_r32q_Tdq_00'] -> equal pixel for pixel
```

## Stills drawn this round and the baselines they stand beside (local, `out/work/stills/`, not committed): sha256, bytes

```
0b437dcd90a5fb636c9d1f09489a7cc5472fa8923024844932bf3fe9d2cfdee7  6108590  k1_r32_C_front.png
78c99b1c0a649c355e984144f303902ebe539795e0ab99e8faa1ea6458a646b9  1629857  k1_r32_C_walk.png
8a36a7149979f734823bc779f0514e9d980e63ab0c09c7f422986fa22816657b  6120337  k1_r32_T1F_front.png
ff97c8f31d80ae372a13023d857788c21501b3a67dbbbe8da3128b23730fe197  1630153  k1_r32_T1_walk.png
be92e0feceacd02e84631bca47d7ac3edc0b72a3b233d2f1c64fbada15a3da7e  1630226  k1_r32_Ta_walk.png
3829f294894cd89b5839f72e1c74d99f7bb6e4a0e6dad78bb7b887d0e847ea69  1630258  k1_r32_Tb_walk.png
c2a2051a199fb97471b3ef7c35c47a1b9897c8b1d8a38279e7ecc104a229ef1b  6120771  k1_r32_TcF_front.png
23d5bd8238e60b96f3c04d2692fbf5e935fc5ccf13ce144f10a49479c99d137b  1630255  k1_r32_Tc_walk.png
59dcd0908eb4ef4db33d48fed245ad6ac6379334c342782615a990ca0bd5642d  1603974  k1_r32_Tcclay_walk.png
809d01da73cc098888455fd87334fe0d08b4924d89f2a76bebc1aa6e793f5e06  6120158  k1_r32_Td_front.png
58a8d1ad836dbcd0a9765e3587c5d3337ddf70af6eebc1a9248365b751a4a186  1630176  k1_r32_Td_walk.png
97300719a1dd84000b83dbca272e045cc0062613c1720e5e3241f4f9733a995b  1603854  k1_r32_Tdclay_walk.png
e4cf1f65763839785f56546256c6e5900878224d712480a2fdabc1d6ed61e8fc  1734789  k1_r32p_CP_00.png
19638019dd303d12a6e78b9a85149bbabf855b67b207a02903690a779d74063d  1733317  k1_r32p_CP_01.png
ef7b8a335d76355be001a903a166c019809598a0add5184aa1676ac6dd5e4d89  1743455  k1_r32p_CP_02.png
dd28f28558f368f0e859400cb524aafff59109fabc3777bd77c408b4a0e38d57  1748061  k1_r32p_CP_03.png
41b8b7c392ca4a9e2081708266d49cab007ec8306bdc1d6654c5c30374b1cb15  1749981  k1_r32p_CP_04.png
6af6b7d9e4e2b2a7f6f0a9f2aac38c4740d5acf28cac0b78ef002a589f799967  1756668  k1_r32p_CP_05.png
b9eb0e53b02ba410874f5a34005a92413ba561bc71aea0d73e32ca4aafc3cb44  1753550  k1_r32p_CP_06.png
f18698a6bf2e8ec47f891522a2c4fe7752fa3301cba72f3bb179b4a93ba6cb90  1752481  k1_r32p_CP_07.png
91d400e9e745879551afdf4d2e4ef0a88f1486ed6d4de009bdb87ff112cba578  1748077  k1_r32p_CP_08.png
c450d2391b6a454bae63b482ffb2b6ba232d8ef5f0d6be361c06c3ece39deb31  1739114  k1_r32p_CP_09.png
4ef089a7649dfb3c0ed37db1bbd94320273a589850c1c3147e88289704d0d9a7  1735152  k1_r32p_CP_10.png
20fecd8fac236591793c72fd1e6f4ec370791cbbbefc61c1dd93ff885f16601e  1724409  k1_r32p_CP_11.png
1156eef44d6815316ced9cc4e7328b969b095c16cd8379900da22fb7750528d5  1716685  k1_r32p_CP_12.png
fc0817ae16c8931e1bde9d9ca2762c122d6014d8978cd2f6397a7a523fa6f812  1712986  k1_r32p_CP_13.png
769d701ff379c9a7e7d7ca51a910d05591ad45e94406080aada9c611036848cb  1696118  k1_r32p_CP_14.png
4f911e7ff3073f2f1b086d83d239024afadeb4612f0d34383a83ca5dc04924a6  1681051  k1_r32p_CP_15.png
18e004acc89a8586667817531a136c8e2252a72b3d32b283e03ded626f3c6634  1659468  k1_r32p_CP_16.png
c73530ff6bc63855f4563b1bf6bea89cae9817ee8917a06fbdd9bfaff9c00210  1628952  k1_r32p_CP_17.png
c6eaabc9daa9578bf9fdd7b9118a43259ae357249d325419dbe20b1c9f2cc7ad  1736474  k1_r32p_TcP_00.png
20f38076b765d9000b0e705c2fbe055d8223255a478a41f40f5f75a39b09a9ea  1735002  k1_r32p_TcP_01.png
0323118d9b2433c82b9bf5c511a338f95fb24c5fbb7c6c993f416533cfa5fb5c  1745289  k1_r32p_TcP_02.png
777be72ba41f3a920df11d3cc99241d35e74d54567f8f1810b4ef300dd0eec97  1749908  k1_r32p_TcP_03.png
0db3eeb0e218a36d362b24f5a15257c5204f3b0a87e4cab2d293dfa2694a23cb  1751901  k1_r32p_TcP_04.png
792d98865fb6efa7754d59b458a27e10dc9717ae4ebbf82022c011a78be5ac8f  1758555  k1_r32p_TcP_05.png
f923430ca274c0ff555b2de4158c868a97341c19f9d7584d0f91589368f05832  1755531  k1_r32p_TcP_06.png
22b42af635cbb69b5b98433f8aec1e9dd47207effd3fc83af6c157bf2b2ef1ab  1754466  k1_r32p_TcP_07.png
5ea9a31d2c771a146cf2ecedfa8de5776f686b06d84b9502025c8e18a85ff7ea  1749944  k1_r32p_TcP_08.png
d5b94bb2efc792d7c50785e7ed52ef37ec3b5513ee15b296b44ca5400932401b  1741130  k1_r32p_TcP_09.png
abcb2e7cd0106ded374b21267996766a65607ff281701556a6e7ef9d0cf816ce  1737023  k1_r32p_TcP_10.png
f12334d0501059115a2e4f764e6320ef8e9d27ec469384981ec4351ed76c52a9  1726401  k1_r32p_TcP_11.png
225dde202f841e946053213ac13efc1898793eb2e53c974519245d6ef892900f  1718606  k1_r32p_TcP_12.png
e3fd234060d415c0d9b2e524b98cc79ce4628301bd5badb8c51616a8769836bd  1714957  k1_r32p_TcP_13.png
333e37ddd4e42b4ce2429784588c06f18a6e9b7f7ffcc32fb263249d1572ddba  1698068  k1_r32p_TcP_14.png
3b5dfbd4662e32a510cc1beb4532fd59f52ead1250e3fae57446abae26cda6e6  1682911  k1_r32p_TcP_15.png
fe6228f365bd060984536484154e9d3fb5f58de83d5905dc4b40c4792d763361  1661370  k1_r32p_TcP_16.png
3b2267188321fb6e9f5e31ccdd00ebfc2505edafe865465175b21328f1db8f64  1630926  k1_r32p_TcP_17.png
fa4a141b129cc264cda62e825abecdc5bfe9240b847a19cf01fdbe04db61ac2f  1673312  k1_r32p_TcclayP_00.png
83fc184549f28a311d048e8764e27292319639e6f9bee251bb3bf1bbc5b31e24  1670424  k1_r32p_TcclayP_01.png
8758847b2e6607099bb81caecc221518eff46e48ec87b10a27590e513b88684b  1678477  k1_r32p_TcclayP_02.png
cac01f7c3536f2655cee80cc295c4cce2cdf51455c29127edc496b3a04cd3838  1681214  k1_r32p_TcclayP_03.png
e07c49869a550d685f25a2c17b1fc7fc30ba6162f2c0dd734c8e1b6cf7692fb3  1682041  k1_r32p_TcclayP_04.png
ce4575542296cc4e1184a613ab3630ba645fa796b3f8b869565726e33d84d327  1686898  k1_r32p_TcclayP_05.png
74edbdb7a4fbd31d62998869b6a421b6fb1d7573f10b889565568ecd99aecbc7  1683256  k1_r32p_TcclayP_06.png
e2335390fdae29da1c3a906338d3927c5f2a43b280e470db43b3e814436f2408  1680812  k1_r32p_TcclayP_07.png
b1d8dc1c2f5fb186bcbccdf100020a0bb35ca1b067d27a4376b7852130ced365  1675077  k1_r32p_TcclayP_08.png
5cb30cc0082aef7b4affb29a5b8422e1b90108f817552d1ba323873fd0223a01  1666001  k1_r32p_TcclayP_09.png
821fae48c64c1fa43003ac795e04d89138f4efedeb838cca5f99a8dbb32ec9d4  1661050  k1_r32p_TcclayP_10.png
a5a83eae58ea95e5cabf87c97b36cdb7a26224a9b0a8e5e793d0b6e098cc962e  1650618  k1_r32p_TcclayP_11.png
1986cd6ddcec3e7ec3ae0a014a315eca401c44c27dc1f660f0f5b48df9359d7e  1643080  k1_r32p_TcclayP_12.png
65abafd08deb316d4cf65516a0707b0fea861ab9945af8069ea6abdfa904cad6  1637953  k1_r32p_TcclayP_13.png
f564f6809f3acd8a92df88454e541eb6d64c25160251087472e45a85130954a9  1621582  k1_r32p_TcclayP_14.png
74be69eb22b8cdb4c1b1e17e5d6f3156ab4960aab29945cb54cfcba409a0c378  1605247  k1_r32p_TcclayP_15.png
25142ec7b7223ea16b793e61441171a1f132bbb042e71f164e2eadfb07d98152  1583410  k1_r32p_TcclayP_16.png
8a849ce26099f105ed7917cb9d3fe6b3853f997e43083849feaa425d6e053b58  1553083  k1_r32p_TcclayP_17.png
62ce7a9970772c60f0d73a2c21e5130e7e08eb38e375b0fc32176b7737467d5d  1755300  k1_r32p_TdP_06.png
3ff79d65036847bd96dcb655f258cc28033beca5659e9d2593eccf8da3452ee4  1754241  k1_r32p_TdP_07.png
dafc3de99eab237c535d3b2b28fabb299449262b060132e1df9c533584112834  1749760  k1_r32p_TdP_08.png
72704cd4ec97d8f65f95add743c5d5a969ed2dab5ca12b0afec959ea84b5a9c0  1740901  k1_r32p_TdP_09.png
4dd423ee70b985d32bc1fca960320315e646e62c3cbeff0719d51f104422b755  1736860  k1_r32p_TdP_10.png
69c876f97ea7843898d8f8c5ce14a74075fcebe42bcd6b104b1e9f5d6cc2229d  1726208  k1_r32p_TdP_11.png
d114fdc3ebdc477a9c11bd34bd12a9fc4078caba59fb762bae1268f896c92f87  1718444  k1_r32p_TdP_12.png
0c0e7c01ae1b997a1105e80d171dde763a7c18890fae91275e1ca69d6c005b5b  1714751  k1_r32p_TdP_13.png
039bd3bc448c444f6bc260b949dad7095ac2d91925d62f6d884dba083cdcd616  1697858  k1_r32p_TdP_14.png
8955ca37c095d022a6b3b7b04219cd73a8217d2d87929b5954a76d5dcffa4e74  1682726  k1_r32p_TdP_15.png
995279f1c3167ce9b17750bf6d475e45c75a6cb8ed84d359a66f29a2c6fb1b5a  1661180  k1_r32p_TdP_16.png
2676cb6a3a23dd83fc6ded2f0d908012fd66d1bd5729dce656cc13f58c93671f  1630701  k1_r32p_TdP_17.png
20026c3307e8cf726e9196ced39e548f1644915f6c0cdfab2c04f098006b1540  1735933  k1_r32p_WH3eM2P_00.png
5d1b1dac99c05870c3628525d764b5b67cbc1280871de50806080920b0471349  1734466  k1_r32p_WH3eM2P_01.png
e3bba486a0c80f14d5409313653701e83d6990bf51a48de1c6dc8515361f46a9  1744709  k1_r32p_WH3eM2P_02.png
66bf82fef19a4da71d387fc52e24a8957ea5f4a54830b5dcc43ae53f60066ee8  1749300  k1_r32p_WH3eM2P_03.png
059ecd9f24c033977c62b287a70ab85c09157aeabeb1c6ac80d0e78160140556  1751292  k1_r32p_WH3eM2P_04.png
0c33413b971376936633f8f9564022b0aad3b25af9c6a2edada76ceaa5be6c4a  1757921  k1_r32p_WH3eM2P_05.png
65f0a7f88581ba2c8be97a520fea6515d91d45249f30dd62eb60e214e39dc879  1754890  k1_r32p_WH3eM2P_06.png
91865ce53d44ebcb5d2e019358b7a75e6122dfd19dcb7d9ad0012964a4de4cbe  1753850  k1_r32p_WH3eM2P_07.png
735e91239b422704174a917ba822e3ac54aae19c30ad2902df65d50cf3425923  1749325  k1_r32p_WH3eM2P_08.png
252e33bcabb1302b25d6d9a81c5efdb2b51ef112a42214be72024ef1a8edc613  1740495  k1_r32p_WH3eM2P_09.png
c3a073cd66c7c203eb47cac6ad0929841dc6a4193d625847f386fed421b08eb3  1736487  k1_r32p_WH3eM2P_10.png
0b7b9a82bf60c9fb46e285986b936c914fb364cdfacac2cd97c2b34e5780b165  1725867  k1_r32p_WH3eM2P_11.png
92eb1bfd41171715b2a42c7dd4f2d5fff4bf7e8ed27fdd379245af7646928931  1718035  k1_r32p_WH3eM2P_12.png
7f2fcf8b8629c44725d77abf765bdd74197d10039cd64bb725ecb379aeee7510  1714394  k1_r32p_WH3eM2P_13.png
34114846f44064af3953df3033e7809654fd4d7bc1d6836bec5f6acf65853a8c  1697506  k1_r32p_WH3eM2P_14.png
feb7b6634d555126015deddaf994de6997f253928162cb494dac5cd1f72360c7  1682409  k1_r32p_WH3eM2P_15.png
0f53e233cc3598ef85902fafa6710b0f26122768004b608966a022ef03580472  1660794  k1_r32p_WH3eM2P_16.png
a98afc25d8c0234a3e77d2f847d342666b86166c8a380fe781155934d2321f80  1630324  k1_r32p_WH3eM2P_17.png
ae01f2be99416e3d35eb599d6dd94a2f6157511c7813145b1c9e4088f218a851  1672628  k1_r32p_WH3eclayP_00.png
98a2b3d27853c2aa3c836d0f332102e975161f909f8e279591e3002bb8fe0c17  1669734  k1_r32p_WH3eclayP_01.png
5d4f9a1076aa52ca000e1c4c582716ff796aeaa159665bc7023d65a1a5dcc646  1677689  k1_r32p_WH3eclayP_02.png
5bc9fa6a7964726337f3e8a6a711411b8a49d31b4b302fd2bbccb80c1dfbcf22  1680456  k1_r32p_WH3eclayP_03.png
05087d7b11d4b38067a1e6274ed11aa7b04e9edfc9d45bc700b8ed6b063e8833  1681266  k1_r32p_WH3eclayP_04.png
ac5274b7bac4b8c9cba6cd26a33e0423ee205b767b420c6380858406493fc870  1686112  k1_r32p_WH3eclayP_05.png
f83b04250290f84ee9ee753979494950d31c777c94c6da889c6915c79516fca8  1682452  k1_r32p_WH3eclayP_06.png
ee80cb426fc684a7f9e397bee46fa8864579afd3a99d7ba44a817eea3d9ff6cb  1679964  k1_r32p_WH3eclayP_07.png
fc6e311a9edfbfff05c403f0b0d8642e8ef03af188d10f13737d1faf834e9413  1674256  k1_r32p_WH3eclayP_08.png
2af8b26b501305cf84307ea4190f4af90e84ff602a7e75dc0cd4d55d5e4212d9  1665086  k1_r32p_WH3eclayP_09.png
d25fc40d22207b3365f771f4d37c617a8a70bc014e22b9d5cfb12986e0e93c52  1660217  k1_r32p_WH3eclayP_10.png
4457e2b3bdfea4e1921a7ce1ca9729955ec4412818173584ac249033837231c7  1649870  k1_r32p_WH3eclayP_11.png
f54becff72859c447c98b4ca93063978e476abbbff964a67c3de37ae39ff1302  1642259  k1_r32p_WH3eclayP_12.png
c51a9b80b57fc5ff9d074e40d1772205ec6a12a69767a397efb32ad4fcb6810f  1637216  k1_r32p_WH3eclayP_13.png
012ce5e62cc09cdd0e1363a36b6989a69b8ccdec3a8dfd828eed937f72c05d65  1620764  k1_r32p_WH3eclayP_14.png
e8451b31e12fde628f49c62917b43188f0653389d798ff12b0b30cb3f2148c0c  1604498  k1_r32p_WH3eclayP_15.png
cd0f7d3c2b58b726ef17c2baf12ed2ab724697f8f91743dc9b19cee7765f6202  1582688  k1_r32p_WH3eclayP_16.png
281153c0cb38f09f053d18263ff93d7bfcad8cc3e1baac144ee3718a81f8f690  1552366  k1_r32p_WH3eclayP_17.png
e8e506f9da1e505d3b59cde6c63e386f16f57d14dd19c045959f0955f9512c78  1746093  k1_r32q_Tdq_00.png
286ae0b29f818c32c95e0210e6e0c0d4716af1e9934b6e77156c7c21d4b7aaa5  1745703  k1_r32q_U9_00.png
66071882ba257bdc3ed9f084ee3e911b8cd3dd1ecb36d9e49998ec289efc3235  1603873  k1_r30_Cclay_walk.png
18ccc227df92b1572367232eda85a1cc5fed093b08eead440e656bf80816b507  1603689  k1_r31_WH3eclay_walk.png
bcf7d846b7280038fada8e3411d9640891e61d607fa86752122ea2764fb5a773  1630075  k1_r31_WH3eM2_walk.png
6a34618c72adfad0b11f3ab31c40072f173a22d4d930b779da55c8a21bf1b18c  6117015  k1_r31_WH3eM2_front.png
```

## References read, not touched: sha256

```
53c19947bab9c748e7256b33df21e7fcac06e8d8d3ed1342b4972a647ec24ca2  T-D.png
fc67a056c39a2b079e0b70def544ccb4212da34ea86d6f2ef0b789e2b23b3c65  LOOK.png
5c907eba7d0c23d9d2979b288846eebf551dc34a8332a8c7661dd5395cc8c96d  04-LOOK.md
```

## Committed logs (`reports/king1/round32-logs/`): sha256

```
ec0eb0bcd1972fe91e28054b0449793d621b308d10c39cfd5d2d10a991229145  budget_r32.log
c069eba6d28d069fc4437fb570ceb754b5b75ff8494124c3e00f95184663a49e  clay32.py
bcd517961941ce927b4e59951ab8a4c386f80b13ea447d5d71948674df5850d3  clay_T1.json
13e3ab8fe1a96d05423c72572af9bdc3803688313e8e15d40abd8840368267cd  clay_Ta.json
d243d10776a4da3893ef952856700fc68a4059b6409c67ab20503a49eeb48e58  clay_Tb.json
eb92a2aa2f7d5caf5e02d1e581162cfa0395e47c1141dbb236ae7de55c9ac20b  clay_Tc.json
2acf20c1f3b963223020220cb027e46b57e1fdd5b27d45eb901275efba85a02a  clay_Td.json
b5750393f9d3a9616874d188ba4d67a91b25e3710ef7e7409454356eafc2a105  commits32.sh
d9eeb56e7756c1537fbefe07c95583af65a3cac94edc6acace2fcc1c86446263  comp30.py
cd3d307873e10ba155d30fc9df73b094aa663a7928b02337b47272f07f112ef4  crop32.py
6b798378cba8c1295701656e557573e2acbaff25afc2e9149805c8330e84a0c0  details32.py
54083403b9d15f5c4ae3f93f14fea950e4cf15624cb472bd764236e6476402ca  diff32.py
a062d060de2150cd2e41b4c7bd8092192b4a8f0ecb4fbb86ac9d0cd57f28c324  diff32cam.py
4af4e2c182564890f3c4d76457821e4081a383530e899a3a3667a00bbbd37924  film32.sh
03d880cb4bb2c987e54592e8182257795434aebd0ae111805e0ed5d593769bb0  film32b.sh
0f367179a8cbb9aa70163aeb69dba36f548529b519a486b360d54a631f64fd99  fist30.py
d97149a67a2139fc26431d52cab3597c2554367a5f8c6a53e3fa93adabd15155  fistgaps_T1.json
9fb1a23b3d1fd7606d1154a641fe41bfcda68bd065e0d9c3cd509c088e275c13  fistgaps_Ta.json
0dcce1041142ee946ae3b8515e379763533a6b2ec9d8fa62be6a3569e95cccda  fistgaps_Tb.json
7d4a906f3448aeae34cbf41b249192d8a08429ff0e04ef1aa0cd99be360c4d6f  fistgaps_Tc.json
69cf8b5d303e6310a239b8f3244763a62da569aff0184f831e6c85b6d1410bf9  fistgaps_Td.json
ce3b45c6c236bb61e3182e772239f347983367faadc6e5aba45bbfae9eb68fb8  passdiff32.sh
3054a918dd79a63d1068a930ce9b9ea5b8494a9853a0ac151b51c7b398e81749  passdiff32b.sh
61ad0527b365f94d90cb43514011648c153e36c6aee8dd2beb3a7a1994865432  queue.txt
c001f698d04cc3328da1ed9208d430a9940cbec24e2cd760a4e2ee94ff072699  r32_cells.log
a2c33e664108f26f6f93185bc99e8a093c014ba989cc769c2b6e961168440a4d  r32_diff_front_T1.json
786e261ce41cade201eed6c1fa939de6d13507be4c71a49156fa128a17a76733  r32_diff_front_Tc.json
fde07c5d796bf250e9989948036cb553eaf8a31305dd4df954230291cb9e3bdc  r32_diff_front_Td.json
05f07f632ce9d2931657cf32c331f46688a097afb6b6edfc4e008bb0de80b692  r32_diff_pass_Td_06.json
b30fd4d7aa0e94f958d0f71310f8593e33d7bab24ee21d9c909a2855941a7e29  r32_diff_pass_Td_09.json
9ca71e07884fbdac28cd9c7654cd80d489e6bd792b4515b7f4c039c5967602a5  r32_diff_pass_Td_12.json
6044428824fc403c57205551c2602f6214907d485c3a3a3d5360fcb21200f3c6  r32_diff_pass_Td_17.json
d61fe79ab08089c77cc8207e2b3159a06b83323a1045942781de8d6b01a6fb15  r32_diff_pass_clay_00.json
b9db9a1aa68d26f1bd4f3d4b85f6e36ef7b7de3bfaf47ef30048a0c7fb1a9d9f  r32_diff_pass_clay_06.json
bccddce9d15354784f5a521be4e2d75b18406438b4e291d845da93cce64bae9d  r32_diff_pass_clay_09.json
1bbbe9c5dd16eef2c09855d01803f5d9ba1aad8de957f3be137b8b7e20545d8e  r32_diff_pass_clay_12.json
fdf282a4b18b1c367dd7b54c36ef4889197bfd4cea43ef65627aba3b7ca33f46  r32_diff_pass_clay_17.json
c19449a5e2c17c2098b41fa3feab3da81c40d1c4bfef58c0ee4161f86d45a708  r32_diff_pass_gold_00.json
74be41442ae567d9c2dfc1db8bf43446c158528302225095d1f65993fbc6b7c8  r32_diff_pass_gold_06.json
c19d04c5195f40344c9966616d04f2bde905a0cb71369cc1f0e33affc7371646  r32_diff_pass_gold_09.json
e46f2e2a2b793b951da96f3a505fce10b008ad05553385edca93ea495c6212f2  r32_diff_pass_gold_12.json
ef32df495cb17f921e8c2b476acf6d7e9ff17ee72de9b0028981c9c959cd0e2c  r32_diff_pass_gold_17.json
be1e92f25a8907c3083a17dbe0a1c1e791604c3ab3f70d87d93f0409eb2c1a84  r32_diff_passone_Td.json
e1263fca1a752e241f20c333c8dafb34b888371e02524b1a8dccf51f956c4214  r32_diff_walk_T1.json
3e652166c67fd247cb864357bae0bf3b86ee62ef77f5a25fcea3f3f52ef2422f  r32_diff_walk_Ta.json
a42ff8fe0dd17bb5ad17b6e085ecf8480811a2fc58d16c03ae26dcfac60ef533  r32_diff_walk_Tb.json
6d4face338b962c8e03cce4c06c762180de2c4011fdb0601569c8cf5bc4b9b2b  r32_diff_walk_Tc.json
8904a3750a57f20cc5c0016e93d7dde20c3a5fa060dade32c9911cd624f8cc7f  r32_diff_walk_Tcclay.json
df971ce2688b7b2b4e2b3642de8b450f2aa8777c30090da845ddf58d79a14345  r32_diff_walk_Td.json
ba669a29a0bed3a842cc09e7d602a1e36e8ca73f780f14b904427b10008732a7  r32_diff_walk_Tdclay.json
23f72433b67b0f07859bdf105693d7abb213be6ca1d5efa54052281bae3ad5d0  r32_fist_front.log
11abfb08a31360effd7538a10c2ab5653e20eb5f0c7911fccd680a406358df86  r32_fist_pass_Td.log
117c0aebbd881d4881423920482c2e341f76aa298ade345eb49028e61ba5f29c  r32_fist_pass_clay.log
4ddc0060d2386acd98c9594dd76ad92add40b1ab5e31586246bf6a4c22bf2508  r32_fist_pass_gold.log
f6d4ac33533661ae2dc893ca98b7809ba8437d8d3a102fd45bc5e1a93e559216  r32_fist_pass_untreated.log
8313223152e947704cf24ee23674a35ebaa03a090d12ea24ba391b9ae48daa78  r32_fist_passone.log
47f2a9c2e85e7c3e09416fd545cd59cd9398b23b16c7a4c9946c9b15f4aad96f  r32_fist_walk.log
5a65762be410cb3345ab51784f54b7d2d625b508f666a7941f2a1eb2ba8e8b1a  r32_queue_b.txt
8de1c7f8778ff77aa41d8266cb9f2edf10ff894db635875070ee7b8a086af112  r32_queue_b1.txt
4b5614f45fbea091502fa6394825bb8a287345e5ba34930d3fff8e191b119e33  r32_staged.log
c40af6b2686afa20e7f1a2db3260918d9154a895220285ca40fad874608b68df  r32b.sh
f87747d449695e68c3e86a3f849fbf1b95f17591e1dbef87fbb3e1923e47285a  r32chain.sh
3dfc7a5a186fbd47cffca4ba959ccff305907a268bb11f7ffb562fa7f9798cc5  room.log
f2eef87f449cde00fc8a674171e5e3c1a2b4393e13cffe0e8931432ccd794b6f  seen32.py
bab4835a72a7543a2ff58948c41133938acc7ec3decf1482db0c659f963ab6ea  seen_T1.json
5b2e8f1e8b7987dbf57ee46cb9845530f60179c69f7f6d122986c3765f469de1  seen_Ta.json
941742a8984d9090ca76093c40c4ef96d0e4b6d028e7bf76c081b050d98d685e  seen_Tb.json
cddf56e0c41f3cf1c9a50d3aa23da78f9f5a96eee4a4b8122b0d3145c7565d16  seen_Tc.json
46079ae480ca6d0541b5676e129e4bc6caebd4289e641131516e6c0d9327d7d2  seen_Td.json
189d9aac239e50ee2ab0f4b0e425596db4eb0f9ed83cd354b828d29debc19aff  sil31_C.log
2878ee38c38c27d1ad26d241798100d04182d533e06190dc6d453cc506d41a64  tool_T1.log
fb97929e3bced0343c3a34604d37b79e93567ee7a38b3f0f8090c002f26695dc  tool_Ta.log
1ac713cc777fdf972c13d821f2f270c85631ba5931763f77caa43f7b06d76589  tool_Tb.log
edd5aa047000828cbb2da04e3ef6a6a17e836a77671f689441cb40d07489cb3d  tool_Tc.log
88c059a8203bc50c77f211e06bb8adf2c6165a0fe37487d066fa58b1c3668446  tool_Td.log
38ec3c3131fe0f2da3f36295666f2b6b132872a5de9d76bf780a36ec9a012d2c  walk32.mjs
d82979230e151b9f0f88cde4709233be43ef9a8d3cdd475746c7c2c52cabb458  walk32b.mjs
```

## Gates

Run on the committed tree with the installed (untouched) king, after every render job had ended; `dist` re-built from that tree first.

```
tree a3fc99e32a4154b6b67d7f3bb4a714f1ba1e2b8f start 09:04:04
typecheck exit 0
dist-check exit 0
still-fresh exit 0
end 09:08:15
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
free disk: 0.6 GB; work.freeDiskGb asks 10 GB -- SHORT

 ✓ tools/still-fresh.test.mjs (1 test) 238970ms
   ✓ Engine.still() freshness across views (Task 80) > gallery.look after gallery.look.clay (and after other views) in one Engine matches a fresh Engine pixel for pixel  238968ms

 Test Files  1 passed (1)
      Tests  1 passed (1)
   Start at  16:04:15
   Duration  239.79s (transform 63ms, setup 0ms, collect 464ms, tests 238.97s, environment 0ms, prepare 70ms)

```

- `git status` after the last job: 0 changed files under `public`, `src`, `pipeline`.
- `__pycache__` under `pipeline`: 0.
- No file imports `bpy`: 0 under `pipeline/kings/king1`.

## `left_1` (unchanged this round)

exposure 0.94, contrast 1.75, roughnessFloor 0.32, mirrorFill 0.68, kneeStart 0.33, kneeCeiling 2.6, cavityFloor 0.6, grainRoughness 0.02, grainColour 0.02, paintContrast 0.
