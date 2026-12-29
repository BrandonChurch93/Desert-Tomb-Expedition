# Order 251: frames over 250 ms on join/candidate-175-batch @ 62b37f82559a (two walks) and on c2ae447c9143, all on ONE host

Written 4:41 AM MST Dec 29 by the GPU helper (job 494xa). Software headset session on a cloud T4 (headset emulator in a headless browser, 1280x720 window), controllers walk, same script and settings as walks 242 and 245. No real headset, not a physical Quest; real Quest 3 UNKNOWN. Every figure below is MEASURED in this one call (fc-01MB0S1279XJKVG16383EHZZQF) unless marked STATED. Host: Tesla T4, 4 CPUs, 352 GB RAM.

Order of the runs in the call: tip, tip again, then c2ae447c9143 (the tip of Order 245). The base ran once and third (STATED: an order effect cannot be ruled out; its figures agree with Order 245's two walks of the same tip, 21 | 22 frames over 250 ms).

62b37f82559a = c2ae447c9143 + Bridge's Order 250 fix (8d1006bf) + Orders 232, 244, 246, 247, 248.

| | walk 1, 62b37f82 | walk 2, 62b37f82 | same-host base, c2ae447c |
|---|---|---|---|
| built code hash | 4bbf2aa4851d | 4bbf2aa4851d | 52e7b71d4346 |
| steps passed | 25/25 | 25/25 | 25/25 |
| set-backs / page errors | 0 / 0 | 0 / 0 | 0 / 0 |
| torches lit | 16/16 | 16/16 | 16/16 |
| Enter VR allowed at (s) | 24.0 | 23.7 | 18.2 |
| in session (s) | 167.0 | 162.7 | 168.4 |
| worst frame (ms) | 801 | 709 | 814 |
| median frame (ms) | 16.7 | 16.7 | 16.7 |
| frames over 100 / 250 / 1,000 ms | 137 / 15 / 0 of 6,968 | 140 / 8 / 0 of 6,842 | 134 / 24 / 0 of 6,852 |
| sum of the frames over 250 ms (ms) | 6,607 | 3,223 | 10,965 |
| texture peak (probe ESTIMATE) | 616 textures, 578.1 MiB | 620, 579.1 MiB | 639, 911.7 MiB |
| whole-GPU peak (nvidia-smi, MiB) | 958 | 1,038 | 1,814 |
| shader programs alive at entry / end | 160 / 443 | 160 / 444 | 114 / 390 |
| programs linked before / after the session start | 178 / 283 | 178 / 284 | 115 / 276 |
| frames over 250 ms by place | Camp 1, Tomb Front 1, Pillars 4, Bridge 4, Burial 2, escape Bridge 1, escape Pillars 1, last tick 1 | Bridge 1, Gallery 2, Burial 2, escape Bridge 1, escape Pillars 1, last tick 1 | Tomb Front 3, Key Room 1, Gallery 14, Burial 2, escape Bridge 1, escape Pillars 1, escape Ramp 1, last tick 1 |

Texture peak, what fell (probe ESTIMATE at the WebGL calls): uncompressed sRGB (SRGB8_ALPHA8) textures 174 / 152.7 MiB on 62b37f82 against 187 / 467.6 MiB on c2ae447c; RGBA16F 22 / 53.7 MiB against 26 / 71.7 MiB; compressed sets equal (224 textures, 204.1 MiB). None of the 16 largest textures at the peak is a 584-high strip any more (c2ae447c: 14 of them, 3,757 to 5,358 wide).

Left on the tip in BOTH walks (same four every run, also on the base): Burial unlocked (necklaces, garlands, mask materials), Burial lid open (burial_mummy_mat built in the frame), escape Bridge run (front_canyon_rock, front_sand_drifts_lambert, front_tomb_facade_lambert and one more built in the frame), escape Pillars run (mat_desert_horizon_baked built in the frame). The offering bowl and torch holder shaders (tomb_prop_offering_bowl_pbr, hands_forged_iron_holder_glb) are still built at first draw in one frame of 541 to 555 ms (Pillars or Blade Bridge on the tip, Key Room on the base).

Console: walk 2 only, 36 warnings "GL_INVALID_VALUE: glGetProgramiv: Program object expected" at 19.6 s after the page was made (before the session); not seen in walk 1 or on the base. The glGenerateMipmap warning is still there once per run on all three; "Can't change size while VR device is presenting" once at the end; 0 errors.

"Emulator" in the last column = time inside the software headset's frame hand-off (STATED reading: it waits there for GPU work such as texture uploads and shader builds). Session second = seconds since the session started.
## run 1: 15 frames over 250 ms of 6968 presenting frames

| # | session s | room | step (game tick) | frame ms | textures alive: 1 s before / frame before / this frame / 1 s after | texture MiB est.: 1 s before / at frame / 1 s after | shader programs alive: 1 s before -> 1 s after (linked within 1 s; in this frame) | responses finishing within 1 s (count, MiB, largest) | long task under the frame |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 3.9 | 1 Dig Camp | camp_arrival (327) | 801 | 142 / 148 / 148 / 166 | 121.6 / 146.9 / 155.3 | 166 -> 176 (10; 0) | 0, 0.0 MiB | 796 ms, mostly emulator (emulator 791.7, GL 0.2, game code 3.6, GC 0) |
| 2 | 16.2 | 2 Tomb Front | front_canyon_entry (1813) | 266 | 270 / 283 / 283 / 301 | 224.2 / 229.6 / 240.3 | 214 -> 223 (9; 0) | 0, 0.0 MiB | 266 ms, mostly emulator (emulator 259.6, GL 0, game code 5.9, GC 0) |
| 3 | 38.9 | 4 Hall of Pillars | pillars_lit (5181) | 429 | 428 / 430 / 430 / 430 | 404.2 / 405 / 405 | 288 -> 288 (0; 0) | 0, 0.0 MiB | 423 ms, mostly emulator (emulator 417, GL 0, game code 5.9, GC 0) |
| 4 | 44.0 | 4 Hall of Pillars | pillars_lit (5181) | 688 | 438 / 438 / 438 / 438 | 407.3 / 407.3 / 407.3 | 292 -> 297 (5; 0) | 0, 0.0 MiB | 682 ms, mostly emulator (emulator 677, GL 0, game code 4.9, GC 0) |
| 5 | 48.8 | 4 Hall of Pillars | pillars_mirrors_aligned (5817) | 262 | 439 / 440 / 440 / 440 | 413 / 413.5 / 413.5 | 301 -> 303 (2; 0) | 55, 10.53 MiB, maps/king3_albedo.ktx2, king8/king8_albedo.ktx2 | 257 ms, mostly emulator (emulator 249.5, GL 0, game code 7.3, GC 0) |
| 6 | 50.4 | 4 Hall of Pillars | pillars_mirrors_aligned (5817) | 555 | 440 / 440 / 440 / 466 | 413.5 / 413.5 / 432.1 | 303 -> 307 (4; 2: tomb_prop_offering_bowl_pbr / MeshStandardMa, hands_forged_iron_holder_glb / MeshStandardM) | 125, 18.41 MiB, king6/king6_normal.ktx2, maps/king3_albedo.ktx2 | 489 ms, mostly GL call (emulator 2.2, GL 461.7, game code 24.7, GC 0); top C.<computed> in  458.7 ms |
| 7 | 53.7 | 5 Blade Bridge | bridge_lit (6372) | 641 | 484 / 492 / 492 / 494 | 465.1 / 470.1 / 471 | 307 -> 311 (4; 0) | 0, 0.0 MiB | 636 ms, mostly emulator (emulator 630.3, GL 0, game code 5.3, GC 0) |
| 8 | 58.7 | 5 Blade Bridge | bridge_extended (6818) | 319 | 511 / 514 / 514 / 524 | 479.7 / 480.6 / 482 | 323 -> 331 (8; 0) | 39, 5.62 MiB, escape/doorway_masonry.glb, maps/sand_mounds_normal.ktx2 | 313 ms, mostly emulator (emulator 307.3, GL 0, game code 5.5, GC 0) |
| 9 | 62.5 | 5 Blade Bridge | bridge_extended (6818) | 320 | 544 / 544 / 561 / 580 | 503 / 504.7 / 552.9 | 336 -> 347 (11; 0) | 0, 0.0 MiB | 319 ms, mostly emulator (emulator 292.2, GL 0.1, game code 26.5, GC 0) |
| 10 | 64.2 | 5 Blade Bridge | bridge_crossing (7209) | 632 | 562 / 580 / 580 / 598 | 532 / 552.9 / 562.1 | 341 -> 352 (11; 0) | 0, 0.0 MiB | 626 ms, mostly emulator (emulator 613.6, GL 0, game code 12.2, GC 0) |
| 11 | 131.8 | 8 Burial Chamber | burial_unlocked (14079) | 365 | 610 / 615 / 615 / 615 | 574.9 / 576.3 / 576.3 | 417 -> 420 (3; 0) | 0, 0.0 MiB | 364 ms, mostly emulator (emulator 356.3, GL 0.3, game code 7.2, GC 0) |
| 12 | 133.8 | 8 Burial Chamber | burial_lid_open (14479) | 291 | 615 / 615 / 615 / 615 | 576.3 / 576.3 / 576.3 | 420 -> 421 (1; 1: burial_mummy_mat / MeshStandardMaterial) | 0, 0.0 MiB | 283 ms, mostly GL call (emulator 6.1, GL 264.1, game code 12.4, GC 0); top C.<computed> in  263.6 ms |
| 13 | 153.6 | 5 Blade Bridge | escape_bridge_span_run (15889) | 415 | 614 / 614 / 614 / 614 | 566.1 / 566.1 / 566.1 | 438 -> 442 (4; 4: front_canyon_rock / MeshBasicMaterial, front_sand_drifts_lambert / MeshLambertMater, front_tomb_facade_lambert / MeshLambertMater) | 0, 0.0 MiB | 414 ms, mostly GL call (emulator 5.8, GL 388.6, game code 18.7, GC 0.2); top C.<computed> in  386.1 ms |
| 14 | 157.4 | 4 Hall of Pillars | escape_pillars_run (16468) | 335 | 614 / 614 / 614 / 614 | 566.1 / 566.1 / 566.1 | 442 -> 443 (1; 1: mat_desert_horizon_baked / MeshStandardMater) | 0, 0.0 MiB | 334 ms, mostly GL call (emulator 6.7, GL 314.7, game code 11.7, GC 0); top C.<computed> in  313.4 ms |
| 15 | 166.9 | 1 Dig Camp | escape_canyon_mouth (17835) | 288 | 579 / 580 / 580 / 580 | 568.3 / 544.7 / 544.7 | 443 -> 443 (0; 0) | 0, 0.0 MiB | none recorded |

## run 2: 8 frames over 250 ms of 6842 presenting frames

| # | session s | room | step (game tick) | frame ms | textures alive: 1 s before / frame before / this frame / 1 s after | texture MiB est.: 1 s before / at frame / 1 s after | shader programs alive: 1 s before -> 1 s after (linked within 1 s; in this frame) | responses finishing within 1 s (count, MiB, largest) | long task under the frame |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 55.0 | 5 Blade Bridge | bridge_extended (6818) | 541 | 508 / 516 / 533 / 547 | 475 / 489.5 / 527.7 | 317 -> 326 (9; 3: tomb_prop_offering_bowl_pbr / MeshStandardMa, hands_forged_iron_holder_glb / MeshStandardM, burial_stone / MeshStandardMaterial) | 0, 0.0 MiB | 540 ms, mostly GL call (emulator 11.5, GL 491.3, game code 34.2, GC 2.2); top C.<computed> in  487.4 ms |
| 2 | 89.1 | 7 Gallery of Kings | gallery_approaching (10184) | 255 | 609 / 609 / 609 / 609 | 572.4 / 572.4 / 572.4 | 404 -> 404 (0; 0) | 0, 0.0 MiB | 254 ms, mostly emulator (emulator 244.6, GL 0, game code 9.2, GC 0) |
| 3 | 94.7 | 7 Gallery of Kings | gallery_approaching (10936) | 709 | 609 / 609 / 609 / 609 | 572.4 / 572.4 / 572.4 | 404 -> 404 (0; 0) | 0, 0.0 MiB | 702 ms, mostly emulator (emulator 693.1, GL 0, game code 8.5, GC 0) |
| 4 | 127.7 | 8 Burial Chamber | burial_unlocked (14007) | 339 | 614 / 619 / 619 / 619 | 575.9 / 577.3 / 577.3 | 418 -> 421 (3; 0) | 0, 0.0 MiB | 338 ms, mostly emulator (emulator 330.3, GL 0, game code 7.6, GC 0) |
| 5 | 129.8 | 8 Burial Chamber | burial_lid_open (14407) | 296 | 619 / 619 / 619 / 619 | 577.3 / 577.3 / 577.3 | 421 -> 422 (1; 1: burial_mummy_mat / MeshStandardMaterial) | 0, 0.0 MiB | 296 ms, mostly GL call (emulator 3.7, GL 277.9, game code 14.1, GC 0); top C.<computed> in  277.2 ms |
| 6 | 149.4 | 5 Blade Bridge | escape_bridge_span_run (15817) | 426 | 616 / 616 / 616 / 616 | 568.1 / 568.1 / 568.1 | 439 -> 443 (4; 4: front_canyon_rock / MeshBasicMaterial, front_sand_drifts_lambert / MeshLambertMater, front_tomb_facade_lambert / MeshLambertMater) | 0, 0.0 MiB | 418 ms, mostly GL call (emulator 1.8, GL 396.4, game code 18.9, GC 0); top C.<computed> in  394.2 ms |
| 7 | 153.1 | 4 Hall of Pillars | escape_pillars_run (16416) | 356 | 616 / 616 / 616 / 616 | 568.1 / 568.1 / 568.1 | 443 -> 444 (1; 1: mat_desert_horizon_baked / MeshStandardMater) | 0, 0.0 MiB | 355 ms, mostly GL call (emulator 2, GL 338.3, game code 14.3, GC 0); top C.<computed> in  337.5 ms |
| 8 | 162.7 | 1 Dig Camp | escape_canyon_mouth (17763) | 300 | 581 / 582 / 582 / 582 | 568.6 / 545 / 545 | 444 -> 444 (0; 0) | 0, 0.0 MiB | none recorded |

## same-host base c2ae447c9143 (third run): 24 frames over 250 ms of 6852 presenting frames

| # | session s | room | step (game tick) | frame ms | textures alive: 1 s before / frame before / this frame / 1 s after | texture MiB est.: 1 s before / at frame / 1 s after | shader programs alive: 1 s before -> 1 s after (linked within 1 s; in this frame) | responses finishing within 1 s (count, MiB, largest) | long task under the frame |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 12.5 | 2 Tomb Front | front_canyon_entry (1809) | 690 | 212 / 220 / 220 / 227 | 402 / 403.7 / 405.6 | 150 -> 155 (5; 0) | 0, 0.0 MiB | 674 ms, mostly emulator (emulator 669.1, GL 0.2, game code 4.3, GC 0) |
| 2 | 13.6 | 2 Tomb Front | front_canyon_entry (1809) | 264 | 220 / 227 / 227 / 233 | 403.7 / 405.6 / 413.6 | 153 -> 158 (5; 0) | 42, 1.02 MiB, keyroom/iron_hardware.glb, keyroom/pedestal.glb | 263 ms, mostly emulator (emulator 257.4, GL 0, game code 5.4, GC 0) |
| 3 | 20.4 | 2 Tomb Front | front_door_open (2362) | 251 | 278 / 284 / 284 / 302 | 424.3 / 428.9 / 438.2 | 169 -> 175 (6; 0) | 0, 0.0 MiB | 250 ms, mostly emulator (emulator 239.4, GL 0, game code 10.1, GC 0) |
| 4 | 66.7 | 6 Key Room | keyroom_unlocked (8180) | 599 | 447 / 462 / 463 / 505 | 704.9 / 720.4 / 771.1 | 258 -> 265 (7; 2: tomb_prop_offering_bowl_pbr / MeshStandardMa, hands_forged_iron_holder_glb / MeshStandardM) | 122, 17.6 MiB, king6/king6_normal.ktx2, maps/king3_albedo.ktx2 | 585 ms, mostly GL call (emulator 3.1, GL 480.6, game code 97.1, GC 4.1); top C.<computed> in  478.5 ms |
| 5 | 68.8 | 7 Gallery of Kings | gallery_entry (8275) | 427 | 475 / 542 / 542 / 547 | 733.4 / 822 / 824.8 | 262 -> 272 (9; 0) | 8, 0.68 MiB, chamber/burial_chamber.glb, chamber/burial_side_sun_disks.glb | 396 ms, mostly emulator (emulator 388.2, GL 0, game code 7.7, GC 0) |
| 6 | 69.7 | 7 Gallery of Kings | gallery_entry (8275) | 503 | 534 / 544 / 545 / 551 | 797 / 824.8 / 826.5 | 269 -> 276 (7; 0) | 0, 0.0 MiB | 502 ms, mostly emulator (emulator 491.9, GL 0, game code 10, GC 0) |
| 7 | 70.4 | 7 Gallery of Kings | gallery_approaching (8543) | 312 | 544 / 549 / 549 / 551 | 824.1 / 824.8 / 826.5 | 272 -> 281 (9; 0) | 0, 0.0 MiB | 311 ms, mostly emulator (emulator 301.7, GL 0, game code 8.9, GC 0) |
| 8 | 71.0 | 7 Gallery of Kings | gallery_approaching (8543) | 258 | 544 / 551 / 551 / 551 | 824.8 / 826.5 / 826.5 | 272 -> 282 (10; 0) | 0, 0.0 MiB | 257 ms, mostly emulator (emulator 246.2, GL 0.4, game code 9.9, GC 0) |
| 9 | 73.0 | 7 Gallery of Kings | gallery_approaching (8543) | 361 | 551 / 557 / 557 / 560 | 826.5 / 832.8 / 833.2 | 281 -> 292 (12; 0) | 0, 0.0 MiB | 360 ms, mostly emulator (emulator 352.4, GL 0, game code 7.4, GC 0) |
| 10 | 74.0 | 7 Gallery of Kings | gallery_approaching (8543) | 383 | 556 / 560 / 560 / 565 | 832.8 / 833.2 / 833.5 | 286 -> 301 (15; 0) | 0, 0.0 MiB | 381 ms, mostly emulator (emulator 374.9, GL 0, game code 5.8, GC 0) |
| 11 | 75.1 | 7 Gallery of Kings | gallery_approaching (8853) | 272 | 560 / 564 / 565 / 565 | 833.2 / 833.5 / 833.5 | 292 -> 308 (16; 0) | 0, 0.0 MiB | 266 ms, mostly emulator (emulator 260.5, GL 0, game code 5, GC 0) |
| 12 | 75.7 | 7 Gallery of Kings | gallery_approaching (8853) | 366 | 562 / 565 / 565 / 565 | 833.4 / 833.5 / 833.5 | 299 -> 309 (10; 1: arch_floor_mat / MeshStandardMaterial) | 0, 0.0 MiB | 365 ms, mostly emulator (emulator 354.3, GL 1.3, game code 9.2, GC 0) |
| 13 | 76.6 | 7 Gallery of Kings | gallery_approaching (8853) | 623 | 565 / 565 / 565 / 565 | 833.5 / 833.5 / 833.5 | 301 -> 315 (14; 1: burial_stone / MeshStandardMaterial) | 0, 0.0 MiB | 622 ms, mostly emulator (emulator 614, GL 0.4, game code 6.2, GC 1) |
| 14 | 81.7 | 7 Gallery of Kings | gallery_approaching (9137) | 804 | 590 / 596 / 603 / 605 | 855.4 / 858.4 / 859.1 | 325 -> 347 (25; 2: escape_hero_sand_mounds_pbr / MeshStandardMa, escape_hero_sand_mounds_pbr / MeshStandardMa) | 4, 0.2 MiB, maps/fallen_king_waist_break_albedo.png, maps/fallen_king_waist_break_normal.ktx2 | 802 ms, mostly GL call (emulator 121.9, GL 400.8, game code 279, GC 0); top C.<computed> in  399.1 ms |
| 15 | 82.3 | 7 Gallery of Kings | gallery_approaching (9137) | 570 | 596 / 603 / 605 / 607 | 856.9 / 858.8 / 860.1 | 335 -> 357 (22; 2: escape_hero_falling_blocks_pbr / MeshStandar, escape_hero_falling_blocks_pbr / MeshStandar) | 0, 0.0 MiB | 569 ms, mostly GL call (emulator 91.7, GL 317.9, game code 154, GC 4.1); top C.<computed> in  314.8 ms |
| 16 | 82.8 | 7 Gallery of Kings | gallery_approaching (9137) | 509 | 599 / 605 / 605 / 614 | 857.7 / 859.1 / 862.6 | 341 -> 364 (21; 4: escape_debris_spark / MeshBasicMaterial, escape_debris_spark / MeshBasicMaterial, escape_hero_toppling_column_pbr / MeshStanda) | 0, 0.0 MiB | 508 ms, mostly GL call (emulator 11.3, GL 339.4, game code 155.6, GC 0); top C.<computed> in  335.5 ms |
| 17 | 111.1 | 7 Gallery of Kings | gallery_scorpion_defeated (11814) | 814 | 626 / 626 / 626 / 626 | 869.4 / 869.4 / 869.4 | 378 -> 378 (0; 0) | 0, 0.0 MiB | 813 ms, mostly emulator (emulator 806, GL 0, game code 6.4, GC 0) |
| 18 | 120.7 | 7 Gallery of Kings | gallery_scorpion_defeated (13079) | 631 | 628 / 628 / 628 / 628 | 875.4 / 875.4 / 875.4 | 378 -> 378 (0; 0) | 0, 0.0 MiB | 629 ms, mostly emulator (emulator 619.2, GL 0.7, game code 8.9, GC 0) |
| 19 | 132.8 | 8 Burial Chamber | burial_unlocked (13954) | 332 | 633 / 638 / 638 / 638 | 896.4 / 904.4 / 904.4 | 381 -> 384 (3; 0) | 0, 0.0 MiB | 331 ms, mostly emulator (emulator 323.3, GL 0.4, game code 7, GC 0) |
| 20 | 134.9 | 8 Burial Chamber | burial_lid_open (14354) | 295 | 638 / 638 / 638 / 638 | 904.4 / 904.4 / 904.4 | 384 -> 385 (1; 1: burial_mummy_mat / MeshStandardMaterial) | 0, 0.0 MiB | 294 ms, mostly GL call (emulator 6.1, GL 275.5, game code 12.2, GC 0); top C.<computed> in  275.1 ms |
| 21 | 153.9 | 5 Blade Bridge | escape_bridge_span_run (15764) | 415 | 626 / 626 / 626 / 626 | 905.7 / 905.7 / 905.7 | 385 -> 389 (4; 4: front_canyon_rock / MeshBasicMaterial, front_sand_drifts_lambert / MeshLambertMater, front_tomb_facade_lambert / MeshLambertMater) | 0, 0.0 MiB | 414 ms, mostly GL call (emulator 5.3, GL 391.6, game code 17, GC 0); top C.<computed> in  389.1 ms |
| 22 | 157.7 | 4 Hall of Pillars | escape_pillars_run (16343) | 342 | 626 / 626 / 626 / 626 | 905.7 / 905.7 / 905.7 | 389 -> 390 (1; 1: mat_desert_horizon_baked / MeshStandardMater) | 0, 0.0 MiB | 341 ms, mostly GL call (emulator 1.9, GL 326.1, game code 12.8, GC 0); top C.<computed> in  324.2 ms |
| 23 | 160.6 | 3 Entry Ramp | escape_ramp_start (16667) | 647 | 626 / 626 / 626 / 626 | 905.7 / 905.7 / 905.7 | 390 -> 390 (0; 0) | 0, 0.0 MiB | 637 ms, mostly emulator (emulator 625.6, GL 0, game code 9.8, GC 0) |
| 24 | 168.4 | 1 Dig Camp | escape_canyon_mouth (17710) | 298 | 591 / 592 / 592 / 592 | 897.5 / 890.5 / 890.5 | 390 -> 390 (0; 0) | 0, 0.0 MiB | none recorded |
