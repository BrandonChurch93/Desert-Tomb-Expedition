# Tip re-walk: frames over 250 ms on join/candidate-175-batch @ de58df6e65e2 (two walks) and on 62b37f82559a, all on ONE host

Written 5:21 AM MST Dec 29 by the GPU helper (job 494xa). Software headset session on a cloud T4 (headset emulator in a headless browser, 1280x720 window), controllers walk, same script and settings as walks 242, 245 and Order 251. No real headset, not a physical Quest; real Quest 3 UNKNOWN. Every figure below is MEASURED in this one call (fc-01MB0V7A1JN5K6GYJ7AGRSSZC1) unless marked STATED. Host: Tesla T4, 4 CPUs, 172 GB (the Order 251 call ran on a 352 GB host, so figures of that call are not a fair pair with these).

Asked by Bridge (4:53 AM, after its fix 40c86b16) and run under the Lead's standing word; it had no order number from the Lead when this was written.

Order of the runs in the call: tip, tip again, then 62b37f82559a (the tip of Order 251). The base ran once and third (STATED: an order effect cannot be ruled out; the time to Enter VR rose with each run of this call).

de58df6e65e2 = 62b37f82559a + Bridge's 40c86b16 ("Order 251": async XR offscreen prelink, burial linen-weave boot proxy, sarcophagus) + 7ae9b976b ("Order 252": keep boot warmup proxies alive, pace XR compile and gallery faces) + fb668117f ("Order 255": stuck-player doorway rescue, hide the escape canyon torch holder prompt). 8 files differ from 62b37f82 up to Order 252, 11 in all with Order 255.

| | walk 1, de58df6e | walk 2, de58df6e | same-host base, 62b37f82 |
|---|---|---|---|
| built code hash | 3d64ba0f47c5 | 3d64ba0f47c5 | 4bbf2aa4851d |
| steps passed | 25/25 | 25/25 | 25/25 |
| set-backs / page errors | 0 / 0 | 0 / 0 | 0 / 0 |
| torches lit | 16/16 | 16/16 | 16/16 |
| game ticks | 17,952 | 17,904 | 17,771 |
| Enter VR allowed at (s) | 22.2 | 24.1 | 26.4 |
| session started at (s) | 22.9 | 24.8 | 27.1 |
| in session (s) | 172.6 | 168.7 | 170.0 |
| worst frame (ms) | 625 | 644 | 682 |
| median frame (ms) | 16.7 | 16.6 | 16.7 |
| frames over 100 / 250 / 1,000 ms | 144 / 13 / 0 of 7,062 | 135 / 12 / 0 of 7,059 | 134 / 8 / 0 of 7,025 |
| sum of the frames over 250 ms (ms) | 4,286 | 4,396 | 3,046 |
| texture peak (probe ESTIMATE) | 637 textures, 586.3 MiB | 631, 585.0 MiB | 622, 578.7 MiB |
| whole-GPU peak (nvidia-smi, MiB) | 955 | 1,037 | 1,042 |
| shader programs alive at entry / end | 138 / 418 | 138 / 419 | 160 / 443 |
| programs linked before / after the session start | 139 / 280 | 139 / 281 | 178 / 283 |
| frames over 250 ms by place | Tomb Front 1, Key Room 1, Gallery way in 9, Gallery after the scorpion 1, last tick 1 | Camp 1, Tomb Front 1, Key Room 1, Gallery way in 7, Gallery after the scorpion 1, last tick 1 | Tomb Front 1, Bridge 1, Key Room 1, Burial 2, escape Bridge 1, escape Pillars 1, last tick 1 |

Gone on the tip in BOTH walks (present on the base in this call): Burial unlocked (353 ms), Burial lid open (303 ms, burial_mummy_mat built in the frame), escape Bridge run (440 ms), escape Pillars run (383 ms). Burial and the whole escape run have 0 frames over 250 ms on the tip.

New or moved on the tip in BOTH walks:
- Key Room, right after the unlock: 625 | 644 ms, mostly GL call, with tomb_prop_offering_bowl_pbr and hands_forged_iron_holder_glb built in the frame. The base builds the same two programs in its 682 ms frame at Bridge extended. So that frame moved from the Bridge to the Key Room unlock; it did not go away.
- Gallery way in: 9 | 7 frames of 256 to 463 ms within about 10 s. 4 of them in each walk are mostly GL call with escape materials built in the frame (escape_desert_sand_flood, escape_hero_sand_mounds_pbr, escape_hero_falling_blocks_pbr, escape_sand_curtain, MeshLambertMaterial, ShaderMaterial); the others are about 260 ms each (one 377 ms), mostly inside the software headset's frame hand-off, with 5 to 11 programs linked within 1 s around each. The base has 0 frames over 250 ms in the Gallery.
- Gallery after the scorpion is beaten: 317 | 324 ms, mostly inside the hand-off, 6 programs linked within 1 s. Not on the base.
- Camp, torch lit: 338 ms in walk 2 only (mostly game code).

Net on this host: 13 | 12 frames over 250 ms against 8, and 4.3 | 4.4 s in such frames against 3.0 s. The worst frame is 625 | 644 ms against 682 ms. Frames over 100 ms: 144 | 135 against 134.

Time to Enter VR: 22.2 | 24.1 s on the tip against 26.4 s on the base, but the base ran third and each run of this call was later than the one before, so the size of a boot-time gain is UNKNOWN from this call. The tip links 139 programs before the session start, the base 178.

Console: the base has 60 warnings "GL_INVALID_VALUE: glGetProgramiv: Program object expected" at 22 s after the page was made (before the session); neither tip walk has any. The glGenerateMipmap warning is there once per run on all three; "Can't change size while VR device is presenting" once at the end on all three; 0 errors.

"Emulator" in the last column = time inside the software headset's frame hand-off (STATED reading: it waits there for GPU work such as texture uploads and shader builds). Session second = seconds since the session started. "last tick" = the frame at the last game tick of the walk (listed as Dig Camp, escape_canyon_mouth).

## walk 1, de58df6e: 13 frames over 250 ms of 7062 presenting frames

| # | session s | room | step (game tick) | frame ms | textures alive: 1 s before / frame before / this frame / 1 s after | texture MiB est.: 1 s before / at frame / 1 s after | shader programs alive: 1 s before -> 1 s after (linked within 1 s; in this frame) | responses finishing within 1 s (count, MiB, largest) | long task under the frame |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 20.9 | 2 Tomb Front | front_door_open (2374) | 258 | 275 / 285 / 285 / 302 | 225.7 / 231 / 240.3 | 193 -> 199 (6; 0) | 0, 0.0 MiB | 257 ms, mostly emulator (emulator 247.7, GL 0, game code 9.1, GC 0) |
| 2 | 68.7 | 6 Key Room | keyroom_unlocked (8202) | 625 | 455 / 457 / 458 / 483 | 413.7 / 415.4 / 439.1 | 284 -> 289 (5; 2: tomb_prop_offering_bowl_pbr / MeshStandardMa, hands_forged_iron_holder_glb / MeshStandardM) | 120, 17.25 MiB, king6/king6_normal.ktx2, maps/king3_albedo.ktx2 | 613 ms, mostly GL call (emulator 2.5, GL 496.8, game code 108.2, GC 4.3); top C.<computed> in  493.7 ms |
| 3 | 73.8 | 7 Gallery of Kings | gallery_approaching (8577) | 263 | 555 / 562 / 562 / 566 | 536.4 / 536.8 / 538.9 | 295 -> 302 (8; 0) | 0, 0.0 MiB | 263 ms, mostly emulator (emulator 251.4, GL 0.7, game code 9.5, GC 0) |
| 4 | 74.7 | 7 Gallery of Kings | gallery_approaching (8577) | 259 | 562 / 565 / 566 / 568 | 536.8 / 538.9 / 544.8 | 299 -> 304 (5; 0) | 0, 0.0 MiB | 259 ms, mostly emulator (emulator 248.6, GL 0, game code 9.6, GC 0) |
| 5 | 75.8 | 7 Gallery of Kings | gallery_approaching (8577) | 270 | 566 / 568 / 568 / 576 | 538.9 / 544.8 / 545.4 | 302 -> 310 (8; 0) | 0, 0.0 MiB | 269 ms, mostly emulator (emulator 260, GL 0, game code 7.5, GC 0) |
| 6 | 77.9 | 7 Gallery of Kings | gallery_approaching (9031) | 256 | 576 / 576 / 576 / 579 | 545.4 / 545.4 / 546.3 | 310 -> 319 (9; 0) | 0, 0.0 MiB | 256 ms, mostly emulator (emulator 248.4, GL 0, game code 7.3, GC 0) |
| 7 | 78.4 | 7 Gallery of Kings | gallery_approaching (9031) | 258 | 576 / 576 / 576 / 579 | 545.4 / 545.4 / 547.7 | 311 -> 321 (10; 1: corridors_portals_minor / MeshStandardMateri) | 1, 0.08 MiB, assets/escape-B1DJSKnE.js | 257 ms, mostly emulator (emulator 250.6, GL 1.5, game code 4.5, GC 0) |
| 8 | 81.7 | 7 Gallery of Kings | gallery_approaching (9031) | 280 | 601 / 605 / 605 / 608 | 564.4 / 568.8 / 569.3 | 322 -> 336 (14; 2: MeshLambertMaterial, MeshLambertMaterial) | 4, 0.2 MiB, maps/fallen_king_waist_break_albedo.png, maps/fallen_king_waist_break_normal.ktx2 | 279 ms, mostly GL call (emulator 14.8, GL 236.3, game code 27.2, GC 0); top C.<computed> in  234.8 ms |
| 9 | 82.5 | 7 Gallery of Kings | gallery_approaching (9031) | 425 | 602 / 605 / 608 / 612 | 568.8 / 569.3 / 570 | 323 -> 340 (15; 2: escape_desert_sand_flood / MeshStandardMater, escape_desert_sand_flood / MeshStandardMater) | 0, 0.0 MiB | 424 ms, mostly GL call (emulator 5, GL 280.1, game code 134.9, GC 2.2); top C.<computed> in  278 ms |
| 10 | 83.1 | 7 Gallery of Kings | gallery_approaching (9315) | 383 | 605 / 608 / 612 / 612 | 568.8 / 570 / 570 | 331 -> 344 (12; 2: escape_hero_sand_mounds_pbr / MeshStandardMa, ShaderMaterial) | 0, 0.0 MiB | 382 ms, mostly GL call (emulator 19.6, GL 327.3, game code 33.4, GC 0); top C.<computed> in  326.1 ms |
| 11 | 83.8 | 7 Gallery of Kings | gallery_approaching (9315) | 361 | 605 / 612 / 612 / 612 | 569.3 / 570 / 571.3 | 334 -> 348 (14; 2: escape_hero_falling_blocks_pbr / MeshStandar, ShaderMaterial) | 0, 0.0 MiB | 325 ms, mostly GL call (emulator 2.8, GL 300.6, game code 20.7, GC 0); top C.<computed> in  298.6 ms |
| 12 | 132.6 | 7 Gallery of Kings | gallery_scorpion_defeated (13824) | 317 | 626 / 627 / 627 / 630 | 579.6 / 580.6 / 581.3 | 400 -> 406 (6; 0) | 0, 0.0 MiB | 315 ms, mostly emulator (emulator 307.1, GL 0, game code 7.6, GC 0) |
| 13 | 172.6 | 1 Dig Camp | escape_canyon_mouth (17952) | 330 | 594 / 595 / 595 / 595 | 573.2 / 549.6 / 549.6 | 418 -> 418 (0; 0) | 0, 0.0 MiB | none recorded |

## walk 2, de58df6e: 12 frames over 250 ms of 7059 presenting frames

| # | session s | room | step (game tick) | frame ms | textures alive: 1 s before / frame before / this frame / 1 s after | texture MiB est.: 1 s before / at frame / 1 s after | shader programs alive: 1 s before -> 1 s after (linked within 1 s; in this frame) | responses finishing within 1 s (count, MiB, largest) | long task under the frame |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 9.1 | 1 Dig Camp | camp_torch_lit (1214) | 338 | 191 / 197 / 197 / 210 | 195.3 / 198.5 / 201.5 | 163 -> 170 (7; 0) | 54, 5.56 MiB, mechanisms/standing_brazier.glb, mechanisms/keyroom_gears.glb | 326 ms, mostly game code (emulator 129.6, GL 0, game code 184.1, GC 3.4); top ls in keyroom-DKcJBgJ1.js 59.1 ms |
| 2 | 19.0 | 2 Tomb Front | front_door_open (2354) | 267 | 275 / 285 / 285 / 302 | 226.4 / 231 / 240.3 | 193 -> 199 (6; 0) | 0, 0.0 MiB | 266 ms, mostly emulator (emulator 256.1, GL 0, game code 9.4, GC 0) |
| 3 | 67.2 | 6 Key Room | keyroom_unlocked (8242) | 644 | 452 / 454 / 456 / 483 | 413.7 / 416.7 / 439.1 | 284 -> 289 (5; 2: tomb_prop_offering_bowl_pbr / MeshStandardMa, hands_forged_iron_holder_glb / MeshStandardM) | 120, 17.25 MiB, king6/king6_normal.ktx2, maps/king3_albedo.ktx2 | 619 ms, mostly GL call (emulator 2.9, GL 507.7, game code 102.8, GC 5.5); top C.<computed> in  504.5 ms |
| 4 | 72.7 | 7 Gallery of Kings | gallery_approaching (8601) | 265 | 551 / 559 / 559 / 563 | 536.1 / 538.1 / 538.9 | 295 -> 303 (8; 0) | 0, 0.0 MiB | 264 ms, mostly emulator (emulator 253.7, GL 0.6, game code 9.6, GC 0) |
| 5 | 74.9 | 7 Gallery of Kings | gallery_approaching (8601) | 377 | 563 / 567 / 568 / 573 | 538.9 / 545.2 / 545.4 | 302 -> 310 (8; 0) | 0, 0.0 MiB | 376 ms, mostly emulator (emulator 366.2, GL 0, game code 9.7, GC 0) |
| 6 | 78.1 | 7 Gallery of Kings | gallery_approaching (8975) | 264 | 573 / 576 / 576 / 579 | 545.4 / 546.3 / 549 | 312 -> 322 (11; 0) | 39, 5.54 MiB, escape/doorway_masonry.glb, maps/sand_mounds_normal.ktx2 | 263 ms, mostly emulator (emulator 255.6, GL 0, game code 7.2, GC 0) |
| 7 | 81.3 | 7 Gallery of Kings | gallery_approaching (8975) | 379 | 598 / 603 / 603 / 606 | 564 / 568.8 / 569.3 | 323 -> 337 (14; 2: MeshLambertMaterial, MeshLambertMaterial) | 4, 0.2 MiB, maps/fallen_king_waist_break_albedo.png, maps/fallen_king_waist_break_normal.ktx2 | 343 ms, mostly GL call (emulator 2.1, GL 311.8, game code 26.5, GC 0); top C.<computed> in  310.7 ms |
| 8 | 82.1 | 7 Gallery of Kings | gallery_approaching (8975) | 463 | 603 / 603 / 606 / 607 | 568.8 / 569.3 / 570.3 | 328 -> 342 (14; 2: escape_desert_sand_flood / MeshStandardMater, escape_desert_sand_flood / MeshStandardMater) | 0, 0.0 MiB | 421 ms, mostly GL call (emulator 7.1, GL 276.1, game code 137.5, GC 0); top C.<computed> in  274.7 ms |
| 9 | 82.8 | 7 Gallery of Kings | gallery_approaching (9259) | 372 | 603 / 606 / 607 / 608 | 568.8 / 570.3 / 570.3 | 333 -> 346 (13; 5: escape_sand_curtain / MeshLambertMaterial, escape_sand_curtain / MeshLambertMaterial, escape_sand_curtain / MeshLambertMaterial) | 0, 0.0 MiB | 370 ms, mostly GL call (emulator 11.3, GL 326, game code 31.3, GC 0); top C.<computed> in  324.3 ms |
| 10 | 83.6 | 7 Gallery of Kings | gallery_approaching (9259) | 381 | 606 / 607 / 608 / 610 | 569.3 / 570.3 / 571.3 | 337 -> 352 (15; 2: escape_hero_falling_blocks_pbr / MeshStandar, ShaderMaterial) | 0, 0.0 MiB | 342 ms, mostly GL call (emulator 2.5, GL 312.9, game code 26.2, GC 0); top C.<computed> in  312 ms |
| 11 | 129.7 | 7 Gallery of Kings | gallery_scorpion_defeated (13776) | 324 | 620 / 621 / 621 / 624 | 578.2 / 579.3 / 580 | 401 -> 407 (6; 0) | 0, 0.0 MiB | 322 ms, mostly emulator (emulator 312.7, GL 0, game code 8.8, GC 0) |
| 12 | 168.7 | 1 Dig Camp | escape_canyon_mouth (17904) | 321 | 590 / 591 / 591 / 591 | 573.6 / 549.9 / 549.9 | 419 -> 419 (0; 0) | 0, 0.0 MiB | none recorded |

## same-host base 62b37f82: 8 frames over 250 ms of 7025 presenting frames

| # | session s | room | step (game tick) | frame ms | textures alive: 1 s before / frame before / this frame / 1 s after | texture MiB est.: 1 s before / at frame / 1 s after | shader programs alive: 1 s before -> 1 s after (linked within 1 s; in this frame) | responses finishing within 1 s (count, MiB, largest) | long task under the frame |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 18.5 | 2 Tomb Front | front_door_seal (1912) | 268 | 302 / 318 / 320 / 325 | 240.3 / 260.1 / 279 | 224 -> 231 (7; 0) | 0, 0.0 MiB | 258 ms, mostly emulator (emulator 249.8, GL 0, game code 8, GC 0) |
| 2 | 59.5 | 5 Blade Bridge | bridge_extended (6818) | 682 | 519 / 522 / 539 / 556 | 481.2 / 495.5 / 532.1 | 324 -> 331 (7; 2: tomb_prop_offering_bowl_pbr / MeshStandardMa, hands_forged_iron_holder_glb / MeshStandardM) | 39, 5.62 MiB, escape/doorway_masonry.glb, maps/sand_mounds_normal.ktx2 | 680 ms, mostly GL call (emulator 6.7, GL 635.2, game code 37.1, GC 0.2); top C.<computed> in  633.4 ms |
| 3 | 71.5 | 6 Key Room | keyroom_trap_active (7544) | 295 | 608 / 609 / 609 / 610 | 566.8 / 569.3 / 570.4 | 364 -> 364 (0; 0) | 0, 0.0 MiB | 263 ms, mostly emulator (emulator 250.1, GL 0, game code 12.7, GC 0) |
| 4 | 133.0 | 8 Burial Chamber | burial_unlocked (14015) | 353 | 616 / 621 / 621 / 621 | 575.6 / 576.9 / 576.9 | 418 -> 421 (3; 0) | 0, 0.0 MiB | 300 ms, mostly emulator (emulator 294.4, GL 0, game code 5.1, GC 0) |
| 5 | 135.0 | 8 Burial Chamber | burial_lid_open (14415) | 303 | 621 / 621 / 621 / 621 | 576.9 / 576.9 / 576.9 | 421 -> 422 (1; 1: burial_mummy_mat / MeshStandardMaterial) | 0, 0.0 MiB | 302 ms, mostly GL call (emulator 6.1, GL 284.7, game code 11, GC 0); top C.<computed> in  282.7 ms |
| 6 | 155.8 | 5 Blade Bridge | escape_bridge_span_run (15825) | 440 | 618 / 618 / 618 / 618 | 567.7 / 567.7 / 567.7 | 438 -> 442 (4; 4: front_canyon_rock / MeshBasicMaterial, front_sand_drifts_lambert / MeshLambertMater, front_tomb_facade_lambert / MeshLambertMater) | 0, 0.0 MiB | 439 ms, mostly GL call (emulator 7, GL 412.6, game code 18.5, GC 0.6); top C.<computed> in  410.6 ms |
| 7 | 159.7 | 4 Hall of Pillars | escape_pillars_run (16404) | 383 | 618 / 618 / 618 / 618 | 567.7 / 567.7 / 567.7 | 442 -> 443 (1; 1: mat_desert_horizon_baked / MeshStandardMater) | 0, 0.0 MiB | 381 ms, mostly GL call (emulator 25.3, GL 340.7, game code 14.6, GC 0); top C.<computed> in  339.4 ms |
| 8 | 170.0 | 1 Dig Camp | escape_canyon_mouth (17771) | 324 | 583 / 584 / 584 / 584 | 568.3 / 544.7 / 544.7 | 443 -> 443 (0; 0) | 0, 0.0 MiB | none recorded |
