# Order 261: hands-only walk against controllers walk on join/candidate-175-batch @ ce4da32e8a8b, both on ONE host

Written 6:51 AM MST Dec 29 by the GPU helper (job 494xa). Software headset session on a cloud T4 (headset emulator in a headless browser, 1280x720 window). No real headset, not a physical Quest; real Quest 3 UNKNOWN. All figures MEASURED unless marked.

One call (fc-01MB10A8DYK1NHB6PJA5R22N99, exit 0, host 352 GB, ended 6:49:54 AM, app stopped). Same driver for both walks (tools/emulator-full-playthrough-494tc-touch-walltorches.generated.mjs): first with the argument "hand" (tracked hands, arm-swing walking, touch), then with "controller". Same build (code hash f9a070bc3175), same hitch logging in both (frame times, long tasks, link and texture probes). Order in the call: hands first, controllers second (STATED: an order effect cannot be ruled out; one walk of each, so run-to-run spread is not shown by this call).

The hands-only walk takes about three times as long on the wall clock (474.7 s in session against 161.5 s) and so has about three times as many frames. Counts of long frames are therefore given beside the frame totals; compare the two columns with that in mind.

| | hands-only walk | controllers walk |
|---|---|---|
| steps passed | 25/25 | 25/25 |
| set-backs / page errors | 0 / 0 | 0 / 0 |
| torches lit | 16/16 (by touch) | 16/16 |
| game ticks | 20,147 | 17,755 |
| Enter VR allowed at (s) | 21.2 | 21.6 |
| session started at (s) | 21.7 | 22.1 |
| in session (s) | 474.7 | 161.5 |
| worst frame (ms) and where | 842, Hall of Pillars at pillars_lit, inside the software headset's frame hand-off (832 ms), no program linked, no file arriving | 785, Gallery at gallery_approaching, inside the hand-off (774 ms), 3 programs linked within 1 s |
| median frame (ms) | 16.4 | 16.7 |
| frames over 100 / 250 / 1,000 ms | 147 / 9 / 0 of 19,501 | 134 / 8 / 0 of 6,924 |
| sum of the frames over 250 ms (ms) | 4,316 | 3,320 |
| texture peak (probe ESTIMATE) | 628 textures, 593.3 MiB | 620, 578.1 MiB |
| whole-GPU peak (nvidia-smi, MiB) | 1,326 | 1,184 |
| shader programs alive at entry / end | 147 / 403 | 147 / 418 |
| programs linked before / after the session start | 148 / 256 | 148 / 271 |
| frames over 250 ms by place | Camp 1, Tomb Front 1, Hall of Pillars 2, Gallery after the scorpion 1, Burial 2, Gallery escape start 1, last tick 1 | Hall of Pillars 1, Bridge 1, Key Room 1, Gallery way in 2, Gallery after the scorpion 2, last tick 1 |

What differs between the two ways of playing, in same-call terms:

1. The bowl + iron-holder link frame is in a DIFFERENT PLACE. Hands-only: 506 ms at Tomb Front, front_door_open (tick 2865), 456 ms in one GL call, with tomb_prop_offering_bowl_pbr and hands_forged_iron_holder_glb linked in the frame and mask/mask.glb among 80 files arriving within 1 s. Controllers: 650 ms at Hall of Pillars, pillars_mirrors_aligned (tick 5809), 569 ms in one GL call, same two programs, 125 files arriving within 1 s. The hands-only walk has NO frame over 250 ms at pillars_mirrors_aligned. STATED reading: the frame follows the arrival of those files on the wall clock, not a game step; the hands walk is slower, so the files land two rooms earlier.

2. gallery_scorpion_defeated: hands-only one frame, 255 ms; controllers two frames, 259 and 306 ms. All inside the hand-off. No burst in either.

3. Burial: hands-only has two frames over 250 ms (325 ms at burial_unlocked, 695 ms at burial_lid_open), both inside the hand-off with no program linked and no file arriving; controllers has none there.

4. escape_gallery_start: hands-only 811 ms (inside the hand-off, no program linked); controllers none.

5. Hall of Pillars at pillars_lit: hands-only 258 and 842 ms, both inside the hand-off, no program linked; controllers none there.

6. Controllers only: Bridge crossing 380 ms, Key Room trap active 285 ms, Gallery way in 785 and 366 ms (all inside the hand-off).

STATED: the long hand-off frames with nothing linked or loaded under them (hands 842, 695, 811; controllers 785) fell in different places in the runs of Orders 259, 260 and 261 that had one (Gallery way in, Bridge extended and Gallery escape run before; Pillars lit, Burial lid, escape start and Gallery way in here), so by this measure they are not tied to a way of playing. One walk of each cannot show that hands-only play is better or worse than controllers.

Console: 2 warnings in each walk (glGenerateMipmap once; "Can't change size while VR device is presenting" once at the end); 0 errors.

"Emulator" in the last column = time inside the software headset's frame hand-off (STATED reading: it waits there for GPU work such as texture uploads and shader builds). Session second = seconds since the session started. "last tick" = the frame at the last game tick, as the session ends.

## hands-only walk, ce4da32e (ran first): 9 frames over 250 ms of 19501 presenting frames

| # | session s | room | step (game tick) | frame ms | textures alive: 1 s before / frame before / this frame / 1 s after | texture MiB est.: 1 s before / at frame / 1 s after | shader programs alive: 1 s before -> 1 s after (linked within 1 s; in this frame) | responses finishing within 1 s (count, MiB, largest) | long task under the frame |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 21.3 | 1 Dig Camp | camp_torch_lit (1585) | 287 | 353 / 353 / 353 / 362 | 331.4 / 331.4 / 351.5 | 232 -> 236 (4; 0) | 2, 0.14 MiB, assets/scorpion-DNLAolu4.js, assets/gallery-B5wyuEqn.js | 286 ms, mostly emulator (emulator 280.9, GL 0, game code 5, GC 0) |
| 2 | 44.9 | 2 Tomb Front | front_door_open (2865) | 506 | 435 / 435 / 435 / 469 | 402 / 402 / 440 | 289 -> 291 (2; 2: tomb_prop_offering_bowl_pbr / MeshStandardMa, hands_forged_iron_holder_glb / MeshStandardM) | 80, 7.48 MiB, mask/mask.glb, mask/mask.glb | 482 ms, mostly GL call (emulator 2.3, GL 455.8, game code 23.8, GC 0); top C.<computed> in  453.9 ms |
| 3 | 92.5 | 4 Hall of Pillars | pillars_lit (5916) | 258 | 568 / 568 / 568 / 568 | 537.7 / 537.7 / 537.7 | 337 -> 337 (0; 0) | 0, 0.0 MiB | 257 ms, mostly emulator (emulator 251.6, GL 0, game code 5.1, GC 0) |
| 4 | 97.8 | 4 Hall of Pillars | pillars_lit (5916) | 842 | 568 / 568 / 568 / 568 | 537.7 / 537.7 / 537.7 | 337 -> 337 (0; 0) | 0, 0.0 MiB | 841 ms, mostly emulator (emulator 832, GL 0, game code 7.9, GC 0) |
| 5 | 331.7 | 7 Gallery of Kings | gallery_scorpion_defeated (15522) | 255 | 615 / 618 / 618 / 618 | 575.9 / 581.9 / 581.9 | 396 -> 399 (3; 0) | 0, 0.0 MiB | 237 ms, mostly emulator (emulator 227.2, GL 0, game code 9.4, GC 0) |
| 6 | 345.9 | 8 Burial Chamber | burial_unlocked (15964) | 325 | 623 / 623 / 623 / 627 | 591.5 / 591.5 / 591.8 | 402 -> 402 (0; 0) | 0, 0.0 MiB | 324 ms, mostly emulator (emulator 317.3, GL 0, game code 6.5, GC 0) |
| 7 | 350.3 | 8 Burial Chamber | burial_lid_open (16381) | 695 | 627 / 628 / 628 / 628 | 593.3 / 593.3 / 593.3 | 402 -> 402 (0; 0) | 0, 0.0 MiB | 693 ms, mostly emulator (emulator 687.9, GL 0, game code 5, GC 0) |
| 8 | 361.7 | 7 Gallery of Kings | escape_gallery_start (16914) | 811 | 624 / 624 / 624 / 624 | 588.7 / 588.7 / 587.3 | 402 -> 402 (0; 0) | 0, 0.0 MiB | 798 ms, mostly emulator (emulator 780.6, GL 0.9, game code 16.3, GC 0) |
| 9 | 474.7 | 1 Dig Camp | escape_canyon_mouth (20147) | 337 | 591 / 592 / 592 / 592 | 583.5 / 559.9 / 559.9 | 403 -> 403 (0; 0) | 0, 0.0 MiB | none recorded |

## controllers walk, ce4da32e (ran second, same host): 8 frames over 250 ms of 6924 presenting frames

| # | session s | room | step (game tick) | frame ms | textures alive: 1 s before / frame before / this frame / 1 s after | texture MiB est.: 1 s before / at frame / 1 s after | shader programs alive: 1 s before -> 1 s after (linked within 1 s; in this frame) | responses finishing within 1 s (count, MiB, largest) | long task under the frame |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 44.7 | 4 Hall of Pillars | pillars_mirrors_aligned (5809) | 650 | 440 / 440 / 441 / 457 | 413.5 / 413.5 / 421.2 | 290 -> 295 (5; 2: tomb_prop_offering_bowl_pbr / MeshStandardMa, hands_forged_iron_holder_glb / MeshStandardM) | 125, 18.39 MiB, king6/king6_normal.ktx2, maps/king3_albedo.ktx2 | 595 ms, mostly GL call (emulator 1.9, GL 569.3, game code 23.2, GC 0); top C.<computed> in  566.6 ms |
| 2 | 63.2 | 5 Blade Bridge | bridge_crossing (7209) | 380 | 603 / 603 / 603 / 604 | 560.8 / 560.8 / 562.7 | 337 -> 338 (1; 0) | 0, 0.0 MiB | 379 ms, mostly emulator (emulator 365.9, GL 0.2, game code 12.6, GC 0) |
| 3 | 67.3 | 6 Key Room | keyroom_trap_active (7544) | 285 | 606 / 607 / 607 / 608 | 566.2 / 568.6 / 569.8 | 342 -> 343 (1; 0) | 0, 0.0 MiB | 284 ms, mostly emulator (emulator 273.6, GL 1, game code 9.2, GC 0) |
| 4 | 74.3 | 7 Gallery of Kings | gallery_approaching (8236) | 785 | 609 / 609 / 609 / 609 | 571.4 / 571.4 / 571.4 | 345 -> 348 (3; 0) | 0, 0.0 MiB | 784 ms, mostly emulator (emulator 773.5, GL 0, game code 10.2, GC 0) |
| 5 | 84.8 | 7 Gallery of Kings | gallery_approaching (9360) | 366 | 609 / 609 / 609 / 609 | 571.4 / 571.4 / 571.4 | 367 -> 374 (7; 0) | 0, 0.0 MiB | 331 ms, mostly emulator (emulator 324.8, GL 0, game code 5.2, GC 0) |
| 6 | 117.1 | 7 Gallery of Kings | gallery_scorpion_defeated (13068) | 259 | 609 / 609 / 609 / 609 | 571.4 / 571.4 / 571.4 | 394 -> 394 (0; 0) | 0, 0.0 MiB | 258 ms, mostly emulator (emulator 251.7, GL 0.3, game code 5.7, GC 0) |
| 7 | 123.7 | 7 Gallery of Kings | gallery_scorpion_defeated (13627) | 306 | 609 / 610 / 610 / 613 | 571.4 / 572.4 / 573.1 | 394 -> 400 (6; 0) | 0, 0.0 MiB | 304 ms, mostly emulator (emulator 296.5, GL 0, game code 7.1, GC 0) |
| 8 | 161.4 | 1 Dig Camp | escape_canyon_mouth (17755) | 289 | 583 / 584 / 584 / 584 | 568.3 / 544.7 / 544.7 | 418 -> 418 (0; 0) | 0, 0.0 MiB | none recorded |
