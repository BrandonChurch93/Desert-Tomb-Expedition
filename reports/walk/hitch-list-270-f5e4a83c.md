# Order 270 walk: frames over 250 ms on join/candidate-175-batch @ f5e4a83c1380 (two walks) and on 005d3e6c242b, all on ONE host

Written 8:25 AM MST Dec 29 by the GPU helper (job 494xa). Software headset session on a cloud T4 (headset emulator in a headless browser, 1280x720 window), CONTROLLERS walk, same script and settings as MAIL 266. No real headset, not a physical Quest; real Quest 3 UNKNOWN. All figures MEASURED by me unless marked.

One call (fc-01MB15SNF0422MPMR91YX8SZYB, exit 0 in all three runs, host 352 GB, sent 8:13:24 AM, ended 8:24:02 AM, app stopped). Order of the runs in the call: f5e4a83c, f5e4a83c again, then 005d3e6c once and third (STATED: an order effect cannot be ruled out). This host is a quicker one than the host of MAIL 266 (median frame 16.9 ms for 005d3e6c here, 18.0 | 18.7 ms there), so read the tip only against the 005d3e6c column of THIS call.

f5e4a83c138095d68a7093fe46d0e24cfcc26c11 was the newest commit of origin/join/candidate-175-batch when the call was sent (checked 8:12:48 AM). It is 005d3e6c plus 8e6d53190 ("Order 268: fix gallery_entry/scorpion_defeated stalls and trim Enter VR boot programs"); 6 files differ (src/core/engine.ts, src/scene/roomWarmup.ts and its test, src/world/burial/index.ts, src/world/gallery/lighting.ts and a new test).

VERDICT: the tip passes both walks. Enter VR is 5 s earlier, and the frames after the scorpion and at the Gallery way in are GONE. But the Hall of Pillars bowl + iron-holder frame is BACK, and there is one NEW frame in the Burial chamber when the lid opens. Both come from programs that the tip no longer builds behind the loading screen.

| | walk 1, f5e4a83c | walk 2, f5e4a83c | same-host 005d3e6c (third) |
|---|---|---|---|
| built code hash | d681271c4df7 | d681271c4df7 | 8c67bf81f52b |
| steps passed | 25/25 | 25/25 | 25/25 |
| set-backs / page errors | 0 / 0 | 0 / 0 | 0 / 0 |
| torches lit | 16/16 | 16/16 | 16/16 |
| game ticks | 17,859 | 17,771 | 17,755 |
| Enter VR allowed at (s) | 23.0 | 23.0 | 28.0 |
| session started at (s) | 23.6 | 23.6 | 28.7 |
| in session (s) | 163.6 | 164.7 | 172.2 |
| programs linked before / after the session start | 153 / 241 | 153 / 243 | 192 / 263 |
| shader programs alive at entry / end | 152 / 393 | 152 / 395 | 191 / 454 |
| worst frame (ms) and where | 506, Hall of Pillars at pillars_mirrors_aligned, bowl and iron holder linked in the frame, 480 ms in GL calls (477 in one) | 741, same place, bowl, iron holder and hero_tool_mask_neck_gorget linked in the frame, 680 ms in GL calls (678 in one) | 307, Gallery at gallery_scorpion_defeated, inside the software headset's frame hand-off |
| median frame (ms) | 16.7 | 16.7 | 16.9 |
| frames over 100 / 250 / 1,000 ms | 126 / 4 / 0 of 6,959 | 123 / 5 / 0 of 7,019 | 125 / 5 / 0 of 7,031 |
| sum of the frames over 250 ms (ms) | 1,370 | 1,855 | 1,376 |
| texture peak (probe ESTIMATE) | 617 textures, 578.1 MiB | 621, 579.2 MiB | 620, 579.1 MiB |
| whole-GPU peak (nvidia-smi, MiB) | 957 | 956 | 1,039 |
| frames over 250 ms by place | Hall of Pillars 1, Bridge 1, Burial 1, last tick 1 | Camp 1, Hall of Pillars 2, Burial 1, last tick 1 | Hall of Pillars entry 1, Gallery way in 2, Gallery after the scorpion 1, last tick 1 |

Largest frame at each named place (ms), f5e4a83c walk 1 | walk 2 | 005d3e6c:

| place (game step) | walk 1, f5e4a83c | walk 2, f5e4a83c | same-host 005d3e6c |
|---|---|---|---|
| Hall of Pillars, mirrors aligned (pillars_mirrors_aligned) | 506, GL 480, bowl and holder link in it | 741, GL 680, bowl and holder link in it; then 268 (hand-off) | 230, no bowl or holder link in a long frame |
| Key Room entry (keyroom_entry) | 50 | 56 | 50 |
| Key Room trap active (keyroom_trap_active) | 58 | 79 | 72 |
| Gallery way in (gallery_entry) | 49 | 56 | 256, then 224 |
| Gallery way in (gallery_approaching) | 126 | 165 | 254 |
| after the scorpion is defeated (gallery_scorpion_defeated) | 163 | 173 | 307 |
| Burial entry (burial_entry) | 70 | 65 | 63 |
| Burial lit (burial_lit) | 123 | 124 | 122 |
| Burial unlocked (burial_unlocked) | 64 | 79 | 79 |
| Burial lid open (burial_lid_open) | 302, GL 285, burial_mummy_mat linked in it | 287, GL 268, burial_mummy_mat linked in it | 73 |
| escape start in the Burial chamber (escape_burial_start / run) | 110 / 80 | 113 / 82 | 109 / 117 |
| escape start in the Gallery (escape_gallery_start) | 103 | 85 | 212 |

What the tip changes, in same-call terms:

1. Enter VR: 23.0 | 23.0 s against 28.0 s, 5.0 s EARLIER. The tip links 153 programs before the session starts, 005d3e6c 192. 005d3e6c ran third (an order effect is not ruled out), but the two tip walks agree to 0.1 s.

2. After the scorpion is defeated: GONE. Largest frame 163 | 173 ms on the tip against 307 ms on 005d3e6c; no frame over 250 ms at that step on the tip.

3. Gallery way in: GONE. gallery_entry 49 | 56 ms against 256 and 224 ms; gallery_approaching 126 | 165 ms against 254 ms. On 005d3e6c the three explorer hand programs (explorer_cuff_canvas_pbr, explorer_cuff_leather_pbr, explorer_hands_mpfb_pbr) link in the session at gallery_entry; on the tip they do not link in the session at all.

4. Key Room entry and trap: no long frame on either tree in this call (50 | 56 | 50 and 58 | 79 | 72 ms).

5. Hall of Pillars, mirrors aligned: BACK. 506 | 741 ms on the tip against 230 ms on 005d3e6c. The frame holds the same two links as on 4597b1e3 and before: bowl (vertex v3b28t3, fragment fpeum53, 89,774 chars) and iron holder (v1g62rpg, fm71vw1, 89,450 chars), 480 | 680 ms in GL calls. On 005d3e6c both link behind the loading screen; on the tip neither does.

6. Burial, lid open: NEW. 302 | 287 ms on the tip against 73 ms on 005d3e6c, 285 | 268 ms in GL calls, with one program linked in the frame: burial_mummy_mat (vertex v213mrc, fragment f46kbd5, 95,787 chars). On 005d3e6c that exact program links behind the loading screen; on the tip it does not. The rest of the Burial hand-off is unchanged (entry 70 | 65 | 63, lit 123 | 124 | 122 ms).

7. Which programs the tip dropped from the loading screen: 39 program texts link before the session on 005d3e6c and not on the tip; none the other way. By material name: burial_bronze 3, burial_gold 3, burial_granite 3, burial_star 3, burial_stone 3, burial_trim 3, burial_mummy_mat 1, escape_desert_sand_cone 3, escape_fallen_statue_shards 3, escape_foreground_flagstones 3, escape_king_hollow_interior 2, escape_mouth_rock 3, escape_s13a_rock 3, tomb_prop_canopic_jar_pbr 1, tomb_prop_offering_bowl_pbr 1 (fpeum53), hands_forged_iron_holder_glb 1 (fm71vw1). Of those 39, 8 link later in the session on the tip, in both walks: 3 inside a long frame (bowl and holder at Pillars, burial_mummy_mat at the lid) and 5 in frames of at most 27 | 47 ms. The other 31 never link in either tip walk. STATED: by this measure the trim costs nothing for 36 of the 39 programs, and putting back those 3 texts is what the two frames need.

8. Frames over 250 ms: 4 of 6,959 | 5 of 7,019 on the tip against 5 of 7,031 on 005d3e6c; 1.4 | 1.9 s against 1.4 s; none over 1,000 ms. Frames over 100 ms: 126 | 123 against 125.

Other frames: Bridge at bridge_lit 266 ms (tip walk 1) and Camp at camp_torch_lit 266 ms (tip walk 2), both inside the hand-off; Hall of Pillars entry 266 ms on 005d3e6c (hand-off).

Console: 2 warnings in each run (glGenerateMipmap once; "Can't change size while VR device is presenting" once at the end); 0 errors.

"Emulator" in the last column = time inside the software headset's frame hand-off (STATED reading: it waits there for GPU work such as texture uploads and shader builds). Session second = seconds since the session started. "last tick" = the frame at the last game tick, as the session ends.

## walk 1, f5e4a83c: 4 frames over 250 ms of 6959 presenting frames

| # | session s | room | step (game tick) | frame ms | textures alive: 1 s before / frame before / this frame / 1 s after | texture MiB est.: 1 s before / at frame / 1 s after | shader programs alive: 1 s before -> 1 s after (linked within 1 s; in this frame) | responses finishing within 1 s (count, MiB, largest) | long task under the frame |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 47.3 | 4 Hall of Pillars | pillars_mirrors_aligned (5817) | 506 | 442 / 474 / 475 / 491 | 413.8 / 450.8 / 464.2 | 295 -> 299 (4; 2: tomb_prop_offering_bowl_pbr / MeshStandardMa, hands_forged_iron_holder_glb / MeshStandardM) | 40, 3.58 MiB, mask/mask.glb, chamber/burial_gold_normal.ktx2 | 505 ms, mostly GL call (emulator 8.7, GL 480.2, game code 16, GC 0); top C.<computed> in  477 ms |
| 2 | 56.9 | 5 Blade Bridge | bridge_lit (6372) | 266 | 538 / 543 / 544 / 546 | 501.2 / 503.2 / 503.3 | 324 -> 336 (12; 0) | 0, 0.0 MiB | 265 ms, mostly emulator (emulator 238.8, GL 0, game code 25.6, GC 0) |
| 3 | 128.0 | 8 Burial Chamber | burial_lid_open (14503) | 302 | 614 / 614 / 616 / 616 | 576.3 / 576.7 / 576.7 | 391 -> 392 (1; 1: burial_mummy_mat / MeshStandardMaterial) | 0, 0.0 MiB | 301 ms, mostly GL call (emulator 5.1, GL 284.6, game code 11.2, GC 0); top C.<computed> in  282.4 ms |
| 4 | 163.5 | 1 Dig Camp | escape_canyon_mouth (17859) | 296 | 580 / 581 / 581 / 581 | 568.3 / 544.7 / 544.7 | 393 -> 393 (0; 0) | 0, 0.0 MiB | none recorded |

## walk 2, f5e4a83c: 5 frames over 250 ms of 7019 presenting frames

| # | session s | room | step (game tick) | frame ms | textures alive: 1 s before / frame before / this frame / 1 s after | texture MiB est.: 1 s before / at frame / 1 s after | shader programs alive: 1 s before -> 1 s after (linked within 1 s; in this frame) | responses finishing within 1 s (count, MiB, largest) | long task under the frame |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 15.2 | 1 Dig Camp | camp_torch_lit (1214) | 266 | 270 / 283 / 283 / 299 | 224.2 / 229.2 / 237.9 | 206 -> 213 (7; 0) | 0, 0.0 MiB | 262 ms, mostly emulator (emulator 253.4, GL 0, game code 8, GC 0) |
| 2 | 50.2 | 4 Hall of Pillars | pillars_mirrors_aligned (5825) | 741 | 482 / 495 / 495 / 497 | 456 / 466.6 / 471.1 | 297 -> 304 (7; 3: hero_tool_mask_neck_gorget / MeshStandardMat, tomb_prop_offering_bowl_pbr / MeshStandardMa, hands_forged_iron_holder_glb / MeshStandardM) | 0, 0.0 MiB | 735 ms, mostly GL call (emulator 39.5, GL 679.6, game code 15.9, GC 0); top C.<computed> in  677.8 ms |
| 3 | 51.2 | 4 Hall of Pillars | pillars_mirrors_aligned (5825) | 268 | 495 / 497 / 497 / 503 | 466.6 / 471.1 / 477.5 | 300 -> 307 (5; 0) | 0, 0.0 MiB | 268 ms, mostly emulator (emulator 257.6, GL 0.4, game code 8.1, GC 1.5) |
| 4 | 132.3 | 8 Burial Chamber | burial_lid_open (14415) | 287 | 618 / 618 / 620 / 620 | 577.5 / 577.8 / 577.8 | 393 -> 394 (1; 1: burial_mummy_mat / MeshStandardMaterial) | 0, 0.0 MiB | 286 ms, mostly GL call (emulator 2.6, GL 267.9, game code 15.2, GC 0.1); top C.<computed> in  266.2 ms |
| 5 | 164.6 | 1 Dig Camp | escape_canyon_mouth (17771) | 293 | 584 / 585 / 585 / 585 | 569.4 / 545.8 / 545.8 | 395 -> 395 (0; 0) | 0, 0.0 MiB | none recorded |

## same-host 005d3e6c (ran third): 5 frames over 250 ms of 7031 presenting frames

| # | session s | room | step (game tick) | frame ms | textures alive: 1 s before / frame before / this frame / 1 s after | texture MiB est.: 1 s before / at frame / 1 s after | shader programs alive: 1 s before -> 1 s after (linked within 1 s; in this frame) | responses finishing within 1 s (count, MiB, largest) | long task under the frame |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 33.9 | 4 Hall of Pillars | pillars_entry (3786) | 266 | 421 / 421 / 422 / 422 | 391.6 / 392.8 / 392.8 | 301 -> 306 (5; 0) | 0, 0.0 MiB | 265 ms, mostly emulator (emulator 197.7, GL 0, game code 67.1, GC 0) |
| 2 | 76.3 | 7 Gallery of Kings | gallery_entry (7969) | 256 | 601 / 609 / 609 / 609 | 546.2 / 571 / 571 | 376 -> 381 (5; 0) | 0, 0.0 MiB | 251 ms, mostly emulator (emulator 240.8, GL 0, game code 9.7, GC 0) |
| 3 | 77.9 | 7 Gallery of Kings | gallery_approaching (8236) | 254 | 609 / 609 / 609 / 609 | 571 / 571 / 571 | 379 -> 382 (3; 0) | 0, 0.0 MiB | 253 ms, mostly emulator (emulator 242.1, GL 0.1, game code 10.6, GC 0) |
| 4 | 131.1 | 7 Gallery of Kings | gallery_scorpion_defeated (13627) | 307 | 609 / 610 / 610 / 613 | 571 / 573.4 / 574.1 | 430 -> 436 (6; 0) | 0, 0.0 MiB | 306 ms, mostly emulator (emulator 297.7, GL 0, game code 7.8, GC 0) |
| 5 | 172.1 | 1 Dig Camp | escape_canyon_mouth (17755) | 293 | 583 / 584 / 584 / 584 | 569.3 / 545.7 / 545.7 | 454 -> 454 (0; 0) | 0, 0.0 MiB | none recorded |
