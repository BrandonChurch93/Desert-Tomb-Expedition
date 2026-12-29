# Order 260 re-walk: frames over 250 ms on join/candidate-175-batch @ ce4da32e8a8b (two walks) and on 69f0e315da47, all on ONE host

Written 6:45 AM MST Dec 29 by the GPU helper (job 494xa). Software headset session on a cloud T4 (headset emulator in a headless browser, 1280x720 window), CONTROLLERS walk (not hands-only), same script and settings as Orders 257 and 259. No real headset, not a physical Quest; real Quest 3 UNKNOWN. Every figure below is MEASURED in this one call (fc-01MB103J0HTG4H9FQB76BT664P, sent 6:33:57 AM, ended 6:44:36 AM, exit 0) unless marked STATED. Host: Tesla T4, 4 CPUs, 352 GB; its own host, not shared with the Order 259 call or the Order 261 call. Compare only the three columns below with each other; never with the figures of another call.

Order of the runs in the call: ce4da32e, ce4da32e again, then 69f0e315 once and third (STATED: an order effect cannot be ruled out).

ce4da32e8a8b = 69f0e315da47 + 54cbef01b ("Order 258 v2": Burial sarcophagus interior XR warm-up cooldown raised from 6 to 15 frames). 1 file differs (src/world/burial/index.ts, one line).

| | walk 1, ce4da32e | walk 2, ce4da32e | same-host 69f0e315 (third) |
|---|---|---|---|
| built code hash | f9a070bc3175 | f9a070bc3175 | 2814710a0f3f |
| steps passed | 25/25 | 25/25 | 25/25 |
| set-backs / page errors | 0 / 0 | 0 / 0 | 0 / 0 |
| torches lit | 16/16 | 16/16 | 16/16 |
| game ticks | 17,731 | 17,715 | 17,739 |
| Enter VR allowed at (s) | 22.0 | 22.3 | 23.6 |
| session started at (s) | 22.6 | 22.8 | 24.2 |
| in session (s) | 170.9 | 165.1 | 167.1 |
| worst frame (ms) and where | 779, Hall of Pillars at pillars_mirrors_aligned, bowl and iron holder linked in the frame, 710 ms in one GL call | 496, same place and same two programs, 465 ms in one GL call | 865, Gallery at escape_gallery_run, inside the software headset's frame hand-off (798 ms), no GL call |
| median frame (ms) | 16.8 | 16.7 | 16.8 |
| frames over 100 / 250 / 1,000 ms | 134 / 6 / 0 of 7,062 | 133 / 5 / 0 of 6,977 | 133 / 8 / 0 of 6,966 |
| sum of the frames over 250 ms (ms) | 2,166 | 1,675 | 3,138 |
| texture peak (probe ESTIMATE) | 621 textures, 579.2 MiB | 617, 578.1 MiB | 617, 578.1 MiB |
| whole-GPU peak (nvidia-smi, MiB) | 1,057 | 978 | 1,040 |
| shader programs alive at entry / end | 147 / 420 | 147 / 418 | 147 / 419 |
| programs linked before / after the session start | 148 / 273 | 148 / 271 | 148 / 272 |
| frames over 250 ms by place | Hall of Pillars 1, Key Room 2, Gallery after the scorpion 1, Gallery escape start 1, last tick 1 | Hall of Pillars 1, Bridge 1, Key Room 1, Gallery after the scorpion 1, last tick 1 | Tomb Front 1, Hall of Pillars 3, Key Room 1, Gallery after the scorpion 1, Gallery escape run 1, last tick 1 |

The five things the Lead asked to be called out, in same-call terms:

(a) Hall of Pillars, pillars_mirrors_aligned, bowl and iron-holder frame: NOT moved and NOT gone. 779 | 496 ms on ce4da32e against 605 ms on 69f0e315, all three mostly one GL call (710 | 465 | 537 ms) with tomb_prop_offering_bowl_pbr and hands_forged_iron_holder_glb linked in the frame, at session second 50.3 | 46.9 | 47.0. The two ce4da32e walks differ by 283 ms on it and 69f0e315 lies between them, so no difference between the trees is shown. 69f0e315 has two more frames right after it (276 and 283 ms, inside the hand-off, 5 to 6 programs linked within 1 s); ce4da32e has none there in walk 1 and one 258 ms frame 4 s later (just onto the Bridge) in walk 2.

(b) gallery_scorpion_defeated: NOT moved and NOT gone, same size. One frame in each run: 303 | 320 ms on ce4da32e against 310 ms on 69f0e315, all inside the hand-off with 6 programs linked within 1 s. This call shows no change there from Order 258 v2. No run of this call has a burst of several frames there.

(c) escape_gallery_start: 258 ms (1 frame, inside the hand-off, 3 programs linked within 1 s) in ce4da32e walk 1; no frame over 250 ms there in ce4da32e walk 2 or on 69f0e315. 69f0e315 has one 865 ms frame later, at escape_gallery_run (inside the hand-off, 2 programs linked within 1 s, almost no game code, GL or GC time); ce4da32e has none there in either walk.

(d) Enter VR allowed: 22.0 | 22.3 s on ce4da32e against 23.6 s on 69f0e315; 69f0e315 ran third, so the size of that difference is UNKNOWN from this call. Both trees link 148 programs before the session starts.

(e) Frames over 100 / 250 / 1,000 ms: 134 / 6 / 0 | 133 / 5 / 0 on ce4da32e against 133 / 8 / 0 on 69f0e315. Time in frames over 250 ms: 2.2 | 1.7 s against 3.1 s. None over 1,000 ms in any run. STATED: ce4da32e has fewer frames over 250 ms and less time in them in both walks, but 0.8 s of the 69f0e315 total is the single 865 ms hand-off frame, and the change between the trees is one cooldown number in the Burial chamber; this call does not show that number to be the cause.

Other frames: Key Room entry (255 | none | 252 ms) and Key Room trap active (270 | 297 | none), inside the hand-off; Tomb Front canyon entry 251 ms on 69f0e315 only; no frame over 250 ms in the Burial chamber or on the escape run after the Gallery in any run; on the Bridge only the 258 ms frame of walk 2 named under (a).

Console: 2 warnings in each run (glGenerateMipmap once; "Can't change size while VR device is presenting" once at the end); 0 errors.

"Emulator" in the last column = time inside the software headset's frame hand-off (STATED reading: it waits there for GPU work such as texture uploads and shader builds). Session second = seconds since the session started. "last tick" = the frame at the last game tick of the walk (listed as Dig Camp, escape_canyon_mouth).

## walk 1, ce4da32e: 6 frames over 250 ms of 7062 presenting frames

| # | session s | room | step (game tick) | frame ms | textures alive: 1 s before / frame before / this frame / 1 s after | texture MiB est.: 1 s before / at frame / 1 s after | shader programs alive: 1 s before -> 1 s after (linked within 1 s; in this frame) | responses finishing within 1 s (count, MiB, largest) | long task under the frame |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 50.3 | 4 Hall of Pillars | pillars_mirrors_aligned (5821) | 779 | 488 / 495 / 512 / 535 | 464 / 483 / 518.9 | 293 -> 299 (6; 2: tomb_prop_offering_bowl_pbr / MeshStandardMa, hands_forged_iron_holder_glb / MeshStandardM) | 0, 0.0 MiB | 777 ms, mostly GL call (emulator 15.5, GL 714.4, game code 43.6, GC 3.2); top C.<computed> in  710.1 ms |
| 2 | 72.3 | 6 Key Room | keyroom_entry (7398) | 255 | 605 / 607 / 607 / 608 | 563.8 / 567.3 / 569.7 | 341 -> 345 (4; 0) | 0, 0.0 MiB | 224 ms, mostly emulator (emulator 211.7, GL 0.5, game code 10.3, GC 0) |
| 3 | 73.9 | 6 Key Room | keyroom_trap_active (7544) | 270 | 607 / 608 / 608 / 609 | 567.3 / 569.7 / 570.9 | 344 -> 345 (1; 0) | 0, 0.0 MiB | 270 ms, mostly emulator (emulator 256, GL 0.3, game code 12.9, GC 0) |
| 4 | 131.3 | 7 Gallery of Kings | gallery_scorpion_defeated (13603) | 303 | 610 / 611 / 611 / 614 | 572.5 / 573.5 / 574.2 | 396 -> 402 (6; 0) | 0, 0.0 MiB | 301 ms, mostly emulator (emulator 292.3, GL 0, game code 8.5, GC 0) |
| 5 | 142.4 | 7 Gallery of Kings | escape_gallery_start (14786) | 258 | 617 / 617 / 617 / 617 | 574.6 / 574.6 / 574.6 | 402 -> 405 (3; 0) | 0, 0.0 MiB | 207 ms, mostly emulator (emulator 189.6, GL 0, game code 17.3, GC 0) |
| 6 | 170.8 | 1 Dig Camp | escape_canyon_mouth (17731) | 302 | 584 / 585 / 585 / 585 | 569.4 / 545.8 / 545.8 | 420 -> 420 (0; 0) | 0, 0.0 MiB | none recorded |

## walk 2, ce4da32e: 5 frames over 250 ms of 6977 presenting frames

| # | session s | room | step (game tick) | frame ms | textures alive: 1 s before / frame before / this frame / 1 s after | texture MiB est.: 1 s before / at frame / 1 s after | shader programs alive: 1 s before -> 1 s after (linked within 1 s; in this frame) | responses finishing within 1 s (count, MiB, largest) | long task under the frame |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 46.9 | 4 Hall of Pillars | pillars_mirrors_aligned (5817) | 496 | 441 / 465 / 469 / 513 | 413.8 / 442.2 / 496.4 | 290 -> 296 (6; 2: tomb_prop_offering_bowl_pbr / MeshStandardMa, hands_forged_iron_holder_glb / MeshStandardM) | 41, 3.73 MiB, mask/mask.glb, chamber/burial_gold_normal.ktx2 | 490 ms, mostly GL call (emulator 3, GL 466.7, game code 19.7, GC 0); top C.<computed> in  464.9 ms |
| 2 | 51.3 | 5 Blade Bridge | pillars_mirrors_aligned (5913) | 258 | 541 / 548 / 548 / 556 | 521.3 / 523.6 / 529.5 | 300 -> 307 (7; 0) | 0, 0.0 MiB | 257 ms, mostly emulator (emulator 242.8, GL 0, game code 14, GC 0) |
| 3 | 69.6 | 6 Key Room | keyroom_trap_active (7544) | 297 | 603 / 604 / 604 / 605 | 566.2 / 568.6 / 569.8 | 342 -> 343 (1; 0) | 0, 0.0 MiB | 268 ms, mostly emulator (emulator 258, GL 0.1, game code 9.6, GC 0) |
| 4 | 126.0 | 7 Gallery of Kings | gallery_scorpion_defeated (13587) | 320 | 606 / 607 / 607 / 610 | 571.4 / 572.4 / 573.1 | 394 -> 400 (6; 0) | 0, 0.0 MiB | 318 ms, mostly emulator (emulator 302.4, GL 0, game code 15.3, GC 0) |
| 5 | 165.1 | 1 Dig Camp | escape_canyon_mouth (17715) | 304 | 580 / 581 / 581 / 581 | 568.3 / 544.7 / 544.7 | 418 -> 418 (0; 0) | 0, 0.0 MiB | none recorded |

## same-host 69f0e315 (ran third): 8 frames over 250 ms of 6966 presenting frames

| # | session s | room | step (game tick) | frame ms | textures alive: 1 s before / frame before / this frame / 1 s after | texture MiB est.: 1 s before / at frame / 1 s after | shader programs alive: 1 s before -> 1 s after (linked within 1 s; in this frame) | responses finishing within 1 s (count, MiB, largest) | long task under the frame |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 14.9 | 2 Tomb Front | front_canyon_entry (1817) | 251 | 270 / 283 / 283 / 302 | 224.2 / 229.2 / 241.7 | 201 -> 211 (10; 0) | 0, 0.0 MiB | 250 ms, mostly emulator (emulator 244.4, GL 0, game code 5.5, GC 0) |
| 2 | 47.0 | 4 Hall of Pillars | pillars_mirrors_aligned (5813) | 605 | 455 / 482 / 503 / 526 | 421.5 / 475.1 / 516.4 | 291 -> 297 (6; 2: tomb_prop_offering_bowl_pbr / MeshStandardMa, hands_forged_iron_holder_glb / MeshStandardM) | 26, 1.75 MiB, chamber/burial_gold_normal.ktx2, chamber/burial_chamber.glb | 604 ms, mostly GL call (emulator 9.3, GL 540.5, game code 53.2, GC 0); top C.<computed> in  537.1 ms |
| 3 | 47.3 | 4 Hall of Pillars | pillars_mirrors_aligned (5813) | 276 | 473 / 483 / 504 / 532 | 443.2 / 494.6 / 519 | 291 -> 297 (6; 0) | 0, 0.0 MiB | 275 ms, mostly emulator (emulator 258.4, GL 0.5, game code 15.3, GC 0) |
| 4 | 49.0 | 4 Hall of Pillars | pillars_mirrors_aligned (5813) | 283 | 522 / 540 / 540 / 546 | 514.4 / 520.6 / 527.9 | 296 -> 301 (5; 0) | 0, 0.0 MiB | 277 ms, mostly emulator (emulator 263.4, GL 0.3, game code 13.1, GC 0) |
| 5 | 68.9 | 6 Key Room | keyroom_entry (7398) | 252 | 601 / 603 / 603 / 604 | 562.7 / 566.2 / 568.6 | 340 -> 344 (4; 0) | 0, 0.0 MiB | 222 ms, mostly emulator (emulator 209.9, GL 0.8, game code 11.2, GC 0) |
| 6 | 125.7 | 7 Gallery of Kings | gallery_scorpion_defeated (13611) | 310 | 606 / 607 / 607 / 610 | 571.4 / 572.4 / 573.1 | 395 -> 401 (6; 0) | 0, 0.0 MiB | 309 ms, mostly emulator (emulator 302.5, GL 0.1, game code 6.1, GC 0) |
| 7 | 143.4 | 7 Gallery of Kings | escape_gallery_run (15411) | 865 | 608 / 608 / 608 / 608 | 565.3 / 565.3 / 565.3 | 412 -> 414 (2; 0) | 0, 0.0 MiB | 813 ms, mostly emulator (emulator 797.5, GL 0.4, game code 14.9, GC 0) |
| 8 | 167.0 | 1 Dig Camp | escape_canyon_mouth (17739) | 296 | 580 / 581 / 581 / 581 | 568.3 / 544.7 / 544.7 | 419 -> 419 (0; 0) | 0, 0.0 MiB | none recorded |
