# Order 274: hitch list, tip fad28aee, two walks + one walk with the local patch

Written 9:14 AM MT, Dec 29, 2026. Job 494xa, GPU and headset measurer. Measure only: nothing in the game was changed on any branch.

**This is a software headset session (Chromium with the iwer headset emulator, controllers walk script) on a cloud T4. It is not a physical Quest. Real Quest 3: UNKNOWN.** No paid sound call. Nothing published.

- Call: fc-01MB18JPQABQ09DSEW5HFPF9BG, sent 9:02:02 AM, ended 9:11:58 AM MT, limit 2,700 s. One call, one machine, three walks in a row. MEASURED.
- Machine: Tesla T4, driver 620.70.10; memory figure 352244232 kB; GPU id GPU-bd795a4f-15ab-b65c-07d6-127f1aa9a4c0, serial 1322322033968. MEASURED. The machine of MAIL 272 showed 352244284 kB; its GPU id was not recorded, so "a different machine" rests on the memory figure only. STATED.
- A1, A2: join/candidate-175-batch at fad28aee674556db68da58c3c1f95e8f8aea6c40 (still the newest commit at 9:01 AM), code hash 2784a4106a93.
- B: the same commit with the one-line local patch of the order (src/core/engine.ts, third argument of `new BlockoutScene(` from `this.mode === 'live'` to `false`), build exit 0, code hash 3729dbe4348c. The patch was never pushed; patch file sha256 81dc12354938176d.
- All figures below are MEASURED unless marked. Numbers of this call are not to be set against numbers of another call.

## Verdict

1. **The hand-off-only frame repeats, at a different place each time**: three in A1 (699, 641, 773 ms, all on the way out), two in A2 (773 Key Room, 636 Gallery). No link, no texture, no response and no GC in any of them.
2. **In every one of them the GPU reader stalls too.** The reader is nvidia-smi, a separate process outside the browser, one read every 253 ms. Across each of the five frames its reads stop for 771 to 1,019 ms, and the first read at the stall shows the GPU 0 % busy in three of the five and 16 MiB less GPU memory for one read in three of the five. These are the five largest reader gaps of the two walks; no other reader gap is over 467 ms. So the stall is of the graphics driver of the cloud machine as a whole, not of the page alone. What stalls it is UNKNOWN. Whether the reader itself is the trigger is UNKNOWN (it was running in every call so far).
3. **Patch B does not do what it was meant to.** Enter VR is allowed earlier (10.2 s), with fewer programs ready (101), and the first 22 s in the headset then hold 11 frames over 250 ms (up to 6,834 ms; 21.1 s in all). The page of B also fetches a third of the files (252 against 777) and ends with 237 textures against 584 and 182 programs against 394, so it is not the same dressed tomb. No still of B was taken. B is therefore no test of "everything prepared first".

## Table

| | A1 (fad28aee) | A2 (fad28aee) | B (fad28aee + local patch) |
|---|---|---|---|
| Enter VR allowed (s) | 24.2 | 22.9 | 10.2 |
| Programs linked before the session | 157 | 157 | 101 |
| Frames over 250 ms: count of presenting frames | 5 of 6,930 | 4 of 6,922 | 16 of 6,740 |
| Frames over 250 ms: seconds in all | 2.7 | 2.0 | 21.1 |
| Longest frame (ms) | 773 | 773 | 6,834 |
| Frames over 500 ms | 3 | 2 | 11 |
| ... of them hand-off only | 3 | 2 | 3 (616 Camp, 789 Tomb Front, 624 Pillars) |
| Steps | 25 of 25 | 25 of 25 | 25 of 25 |
| Set-backs | 0 | 0 | 0 |
| Page errors | 0 | 0 | 0 |
| Wall torches | 16 of 16 | 16 of 16 | 16 of 16 |
| Responses fetched by the page (count, MiB) | 777, 104.8 | 777, 104.8 | 252, 31.3 |
| Textures alive at the end / peak | 581 / 617 | 584 / 620 | 237 / 237 |
| Texture MiB at peak (probe ESTIMATE) | 578.1 | 578.1 | 391.9 |
| Programs alive at the end | 394 | 394 | 182 |

## Every frame over 500 ms, walks A1 and A2

"Hand-off only" = the frame's time is self time of the emulator's `onDeviceFrame`, with no GL call time booked, no link and no GC (STATED reading: the page waits on the GPU side at the start of the headset frame).

| Walk | ms | Place, step (session s) | Inside a hand-off | GL ms booked | Links in frame | Textures arriving (1 s before -> frame -> 1 s after) | Buffers (same) | Responses finishing within 1 s | Main thread in that frame | GPU reader gap across it |
|---|---|---|---|---|---|---|---|---|---|---|
| A1 | 699 | Gallery of Kings, escape_gallery_run (140.6) | yes, only | 0 | 0 | 608 -> 608 -> 608, 565.3 MiB flat | 1685 flat | 0 | one task 646 ms; self time onDeviceFrame 630.9 ms; GC 0; trace events: FireAnimationFrame, FunctionCall only; harness call in flight: sessionReport read | 861 ms, GPU 0 % busy at its start |
| A1 | 641 | Hall of Pillars, escape_pillars_run (151.0) | yes, only | 0 | 0 | 615 flat, 566.1 MiB flat | 1738 -> 1741 -> 1742 | 0 | one task 640 ms; onDeviceFrame 628.3 ms; GC 0; same two events; harness sessionStep in flight | 771 ms, 0 % busy, GPU memory reads 16 MiB lower for one read |
| A1 | 773 | Tomb Front, escape_tomb_front (160.6) | yes, only | 0 | 0 | 580 -> 580 -> 581 | 1752 flat | 0 | one task 773 ms; onDeviceFrame 765.3 ms; GC 0; same two events; harness sessionStep in flight | 1,019 ms, GPU memory 16 MiB lower for one read |
| A2 | 773 | Key Room, keyroom_unlocked (68.3) | yes, only | 0 | 0 | 562 -> 563 -> 563 (+1, +1.5 MiB, in the second before) | 925 -> 925 -> 1023 (after) | 0 | one task 772 ms; onDeviceFrame 766.1 ms; GC 0; same two events; harness sessionStep in flight | 914 ms |
| A2 | 636 | Gallery of Kings, gallery_approaching (83.5) | yes, only | 0 | 0 | 611 flat, 568.6 MiB flat | 1533 -> 1533 -> 1534 | 0 | one task 635 ms; onDeviceFrame 625.2 ms; GC 0; same two events; harness sessionStep in flight | 823 ms, 0 % busy, 16 MiB lower for one read |

- Two of the three in A1 and the Gallery one in A2 come straight after a frame of about 150 ms (149.8, 151.4, 153.4 ms).
- The JS heap grows 1.1 to 9.8 MB across the frame and no collection runs in it.
- The probe has no trace of the GPU process, so what the GPU side was doing is UNKNOWN.
- Code reading (iwer, `onDeviceFrame`), STATED: at the start of every headset frame the emulator reads three clear values back with `getParameter`, a call that waits until the GPU side has answered. A real headset browser has no such step. This is what Order 277 now tests.

Other frames over 250 ms: A1 262 pillars_mirrors_aligned (Hall of Pillars, session s 49.7; no link in the frame itself, 13 programs link in the 7 s around it in frames of 122 ms or less; reader gap 264 ms, so not a driver stall), 298 last tick (Camp). A2 303 bridge_lit (Blade Bridge, session s 53.8; onDeviceFrame 182.7 ms, reader gap 259 ms, so not a driver stall), 295 last tick. Burial lid open: largest frame 80 | 64 | 74 ms (A1 | A2 | B), none over 250.

## Every frame over 500 ms, walk B

| ms | Place, step (session s) | Hand-off only | Links in frame | Textures (1 s before -> frame) | Buffers (1 s before -> frame) | Main thread | GPU reader gap |
|---|---|---|---|---|---|---|---|
| 1,945 | Camp, camp_arrival (1.9) | no | 7 | 4 -> 103 | 0 -> 288 | GL call time 1,860.8 ms | 273 |
| 1,769 | Camp, camp_arrival (3.8) | no | 7 | 60 -> 104 | 48 -> 288 | GL call time 1,691.1 ms | 256 |
| 2,500 | Camp, camp_arrival (6.9) | no | 3 (hands, two cuffs) | 103 -> 126 | 288 -> 245 | GL call time 2,333.6 ms | 257 |
| 616 | Camp, camp_arrival (8.2) | yes | 0 | 115 -> 134 | 203 -> 249 | onDeviceFrame 606.9 ms | 868 |
| 1,412 | Camp, camp_arrival (9.7) | no | 2 | 128 -> 149 | 245 -> 223 | GL call time 1,186.1 ms, onDeviceFrame 203.4 ms | 868 (the same gap) |
| 6,834 | Camp, camp_arrival (16.6) | no | 19 | 139 -> 152 | 206 -> 223 | GL call time 6,755.4 ms | 273 |
| 1,790 | Camp, camp_arrival (19.3) | no | 9 | 151 -> 190 (+51 MiB) | 223 -> 268 | GL call time 1,614 ms | 253 |
| 641 | Camp, camp_arrival (20.1) | no | 7 | 176 -> 195 | 228 -> 300 | GL call time 608.6 ms | 260 |
| 670 | Camp, camp_arrival (21.9) | no | 4 | 195 -> 202 | 300 -> 393 | GL call time 630.9 ms | 253 |
| 789 | Tomb Front, front_canyon_entry (28.9) | yes | 0 | 206 flat | 427 flat | onDeviceFrame 777.1 ms | 1,011 |
| 624 | Hall of Pillars, pillars_entry (41.8) | yes | 0 (5 in the second before) | 208 -> 210 (+9.6 MiB) | 432 flat | onDeviceFrame 558.8 ms, applyRoomUnit 46.5 ms | 254 (no reader stall) |

Also over 250 ms in B: 275 and 254 camp_arrival, 252 camp_tools_taken, 441 pillars_entry (hand-off only, reader gap 253), 309 last tick. From session second 42.5 to the end of B there is no frame over 250 ms except the last tick.

## The GPU reader check on the earlier calls (same tool, each call on its own)

- Call of MAIL 272 (fc-01MB16X4MCMS6MPSSMVZNNZS1B): each hand-off-only frame has a reader gap across it: 752 burial_entry -> 892 ms; 913 gallery_scorpion_fight -> 641 + 403 ms; on 005d3e6c 786 burial_lid_open -> 965 ms, 656 Tomb Front -> 834 ms, 642 Camp -> 648 ms. MEASURED.
- Call of MAIL 270 (fc-01MB15SNF0422MPMR91YX8SZYB): no hand-off-only frame over 500 ms, and no reader gap over 314 ms in any of its three walks; its two long Pillars frames (506, 741 ms, links) have reader gaps of 260 and 254 ms. MEASURED.

## Raw tables (every presenting frame over 250 ms)


## walk A1, fad28aee: 5 frames over 250 ms of 6930 presenting frames

| # | session s | room | step (game tick) | frame ms | textures alive: 1 s before / frame before / this frame / 1 s after | texture MiB est.: 1 s before / at frame / 1 s after | shader programs alive: 1 s before -> 1 s after (linked within 1 s; in this frame) | responses finishing within 1 s (count, MiB, largest) | long task under the frame |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 49.7 | 4 Hall of Pillars | pillars_mirrors_aligned (5821) | 262 | 492 / 494 / 494 / 501 | 466.8 / 470 / 477.3 | 305 -> 310 (5; 0) | 0, 0.0 MiB | 261 ms, mostly emulator (emulator 253.2, GL 0.2, game code 7.4, GC 0) |
| 2 | 140.6 | 7 Gallery of Kings | escape_gallery_run (15491) | 699 | 608 / 608 / 608 / 608 | 565.3 / 565.3 / 565.3 | 393 -> 393 (0; 0) | 0, 0.0 MiB | 646 ms, mostly emulator (emulator 631.7, GL 0, game code 13.7, GC 0) |
| 3 | 151.0 | 4 Hall of Pillars | escape_pillars_run (16452) | 641 | 615 / 615 / 615 / 615 | 566.1 / 566.1 / 566.1 | 394 -> 394 (0; 0) | 0, 0.0 MiB | 640 ms, mostly emulator (emulator 628.7, GL 0.4, game code 10.6, GC 0) |
| 4 | 160.6 | 2 Tomb Front | escape_tomb_front (17800) | 773 | 580 / 580 / 580 / 581 | 568.3 / 568.3 / 544.7 | 394 -> 394 (0; 0) | 0, 0.0 MiB | 773 ms, mostly emulator (emulator 765.8, GL 0.5, game code 6.3, GC 0) |
| 5 | 162.8 | 1 Dig Camp | escape_canyon_mouth (17819) | 298 | 581 / 581 / 581 / 581 | 544.7 / 544.7 / 544.7 | 394 -> 394 (0; 0) | 0, 0.0 MiB | none recorded |

## walk A2, fad28aee: 4 frames over 250 ms of 6922 presenting frames

| # | session s | room | step (game tick) | frame ms | textures alive: 1 s before / frame before / this frame / 1 s after | texture MiB est.: 1 s before / at frame / 1 s after | shader programs alive: 1 s before -> 1 s after (linked within 1 s; in this frame) | responses finishing within 1 s (count, MiB, largest) | long task under the frame |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 53.8 | 5 Blade Bridge | bridge_lit (6371) | 303 | 518 / 539 / 541 / 547 | 480.2 / 500 / 501.7 | 321 -> 333 (12; 0) | 4, 0.2 MiB, maps/fallen_king_waist_break_albedo.png, maps/fallen_king_waist_break_normal.ktx2 | 302 ms, mostly emulator (emulator 187.2, GL 0.2, game code 109.2, GC 2.1) |
| 2 | 68.3 | 6 Key Room | keyroom_unlocked (7857) | 773 | 562 / 563 / 563 / 563 | 515.4 / 516.9 / 516.9 | 347 -> 347 (0; 0) | 0, 0.0 MiB | 772 ms, mostly emulator (emulator 766.1, GL 0, game code 5.8, GC 0) |
| 3 | 83.5 | 7 Gallery of Kings | gallery_approaching (9691) | 636 | 611 / 611 / 611 / 611 | 568.6 / 568.6 / 568.6 | 360 -> 360 (0; 0) | 0, 0.0 MiB | 635 ms, mostly emulator (emulator 626, GL 0.2, game code 8.4, GC 0) |
| 4 | 161.6 | 1 Dig Camp | escape_canyon_mouth (17787) | 295 | 583 / 584 / 584 / 584 | 568.3 / 544.7 / 544.7 | 394 -> 394 (0; 0) | 0, 0.0 MiB | none recorded |

## walk B, fad28aee + local patch (not pushed): 16 frames over 250 ms of 6740 presenting frames

| # | session s | room | step (game tick) | frame ms | textures alive: 1 s before / frame before / this frame / 1 s after | texture MiB est.: 1 s before / at frame / 1 s after | shader programs alive: 1 s before -> 1 s after (linked within 1 s; in this frame) | responses finishing within 1 s (count, MiB, largest) | long task under the frame |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 1.9 | 1 Dig Camp | camp_arrival (325) | 1945 | 4 / 60 / 103 / 103 | 44.8 / 54.8 / 56.6 | 31 -> 106 (13; 7: camp_sand_dunes_pbr / MeshStandardMaterial, camp_red_rock_cliffs_baked / MeshStandardMat, camp_metal_cans_baked / MeshStandardMaterial) | 21, 7.62 MiB, audio/pack_beds.mp3, audio/pack_creatures_escape.mp3 | 1942 ms, mostly GL call (emulator 9.3, GL 1867.2, game code 64.2, GC 0); top C.<computed> in  1860.8 ms |
| 2 | 3.8 | 1 Dig Camp | camp_arrival (325) | 1769 | 60 / 103 / 104 / 115 | 49.4 / 56.9 / 62.2 | 99 -> 116 (14; 7: camp_sand_dunes_pbr / MeshStandardMaterial, camp_red_rock_cliffs_baked / MeshStandardMat, camp_metal_cans_baked / MeshStandardMaterial) | 1, 2.08 MiB, audio/pack_beds.mp3 | 1729 ms, mostly GL call (emulator 12.1, GL 1694.1, game code 21.9, GC 0.6); top C.<computed> in  1691.1 ms |
| 3 | 4.2 | 1 Dig Camp | camp_arrival (325) | 275 | 103 / 107 / 114 / 115 | 56.6 / 62.2 / 62.2 | 106 -> 116 (7; 3: front_canyon_rock / MeshBasicMaterial, front_sand_drifts_lambert / MeshLambertMater, front_sand_drifts_lambert / MeshLambertMater) | 0, 0.0 MiB | 274 ms, mostly GL call (emulator 4.1, GL 249, game code 14.4, GC 5.3); top C.<computed> in  245.6 ms |
| 4 | 6.9 | 1 Dig Camp | camp_arrival (325) | 2500 | 103 / 115 / 126 / 133 | 56.6 / 67.5 / 70.4 | 106 -> 120 (8; 3: explorer_hands_mpfb_pbr / MeshPhysicalMateri, explorer_cuff_canvas_pbr / MeshPhysicalMater, explorer_cuff_leather_pbr / MeshStandardMate) | 0, 0.0 MiB | 2403 ms, mostly GL call (emulator 5, GL 2336.6, game code 59.1, GC 2); top C.<computed> in  2333.6 ms |
| 5 | 7.3 | 1 Dig Camp | camp_arrival (325) | 254 | 115 / 127 / 131 / 139 | 64 / 70.4 / 73 | 116 -> 121 (3; 1: mat_desert_horizon_baked / MeshStandardMater) | 3, 0.09 MiB, assets/ramp-CpVkFq3V.js, assets/wallTorchLoader-DFIWGtyW.js | 253 ms, mostly GL call (emulator 3, GL 237.3, game code 12.5, GC 0); top C.<computed> in  235.3 ms |
| 6 | 8.2 | 1 Dig Camp | camp_arrival (325) | 616 | 115 / 132 / 134 / 139 | 67.3 / 73 / 84.2 | 116 -> 121 (4; 0) | 3, 0.09 MiB, assets/ramp-CpVkFq3V.js, assets/wallTorchLoader-DFIWGtyW.js | 614 ms, mostly emulator (emulator 608.1, GL 0.1, game code 5.5, GC 0) |
| 7 | 9.7 | 1 Dig Camp | camp_arrival (325) | 1412 | 128 / 137 / 149 / 151 | 67.5 / 85.2 / 85.2 | 119 -> 123 (8; 2: hero_tool_disc_pbr / MeshStandardMaterial, hero_tool_prybar_pbr / MeshPhysicalMaterial) | 26, 1.49 MiB, ramp/ramp_wall_torch_normal.ktx2, ramp/ramp_wall_torch_albedo.ktx2 | 1409 ms, mostly GL call (emulator 204.4, GL 1189.1, game code 15.2, GC 0); top C.<computed> in  1186.1 ms |
| 8 | 16.6 | 1 Dig Camp | camp_arrival (325) | 6834 | 139 / 150 / 152 / 176 | 73 / 88.2 / 96.2 | 121 -> 143 (22; 19: front_sand_drifts_lambert / MeshLambertMater, camp_sand_dunes_pbr / MeshStandardMaterial, camp_red_rock_cliffs_baked / MeshStandardMat) | 62, 5.07 MiB, lightmaps/pack_1.ktx2, lightmaps/pack_0.ktx2 | 6825 ms, mostly GL call (emulator 7, GL 6771.4, game code 46.1, GC 0.2); top C.<computed> in  6755.4 ms |
| 9 | 19.3 | 1 Dig Camp | camp_arrival (325) | 1790 | 151 / 175 / 190 / 195 | 85.2 / 147.6 / 149.9 | 123 -> 159 (23; 9: front_tomb_facade_lambert / MeshLambertMater, ramp_floor / MeshStandardMaterial, ramp_wall / MeshStandardMaterial) | 39, 3.67 MiB, lightmaps/pack_1.ktx2, lightmaps/pack_0.ktx2 | 1787 ms, mostly GL call (emulator 5.2, GL 1619.7, game code 160.6, GC 1.1); top C.<computed> in  1614 ms |
| 10 | 20.1 | 1 Dig Camp | camp_arrival (325) | 641 | 176 / 191 / 195 / 198 | 122.3 / 149.9 / 150.5 | 143 -> 165 (18; 7: front_colossi_sandstone_pbr / MeshStandardMa, ramp_iron / MeshStandardMaterial, ramp_entrance_daylight_mat / ShaderMaterial) | 0, 0.0 MiB | 640 ms, mostly GL call (emulator 14, GL 612, game code 13.8, GC 0); top C.<computed> in  608.6 ms |
| 11 | 21.9 | 1 Dig Camp | camp_arrival (325) | 670 | 195 / 198 / 202 / 202 | 149.9 / 151.9 / 151.9 | 159 -> 169 (9; 4: ramp_wall_torch_iron_mat / MeshStandardMater, ramp_brazier_embers_mat / MeshStandardMateri, ramp_trap / MeshStandardMaterial) | 0, 0.0 MiB | 667 ms, mostly GL call (emulator 4.4, GL 633.7, game code 28.7, GC 0); top C.<computed> in  630.9 ms |
| 12 | 24.0 | 1 Dig Camp | camp_tools_taken (438) | 252 | 202 / 206 / 206 / 206 | 151.9 / 153.9 / 153.9 | 169 -> 169 (0; 0) | 0, 0.0 MiB | 251 ms, mostly emulator (emulator 246.4, GL 0.3, game code 4.1, GC 0) |
| 13 | 28.9 | 2 Tomb Front | front_canyon_entry (1817) | 789 | 206 / 206 / 206 / 206 | 153.9 / 153.9 / 153.9 | 169 -> 169 (0; 0) | 0, 0.0 MiB | 787 ms, mostly emulator (emulator 778.4, GL 0, game code 8.5, GC 0) |
| 14 | 41.8 | 4 Hall of Pillars | pillars_entry (3778) | 624 | 208 / 209 / 210 / 217 | 190 / 199.6 / 204.9 | 169 -> 177 (8; 0) | 0, 0.0 MiB | 623 ms, mostly emulator (emulator 559.2, GL 0, game code 63.6, GC 0) |
| 15 | 42.5 | 4 Hall of Pillars | pillars_entry (3778) | 441 | 209 / 214 / 214 / 217 | 190 / 199.6 / 204.9 | 174 -> 178 (4; 0) | 0, 0.0 MiB | 440 ms, mostly emulator (emulator 437.6, GL 0.4, game code 1.8, GC 0) |
| 16 | 147.9 | 1 Dig Camp | escape_canyon_mouth (18279) | 309 | 236 / 237 / 237 / 237 | 373.2 / 391.9 / 391.9 | 182 -> 182 (0; 0) | 0, 0.0 MiB | none recorded |
