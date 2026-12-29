# Order 265 re-walk: frames over 250 ms on join/candidate-175-batch @ 4597b1e3bb73 (two walks) and on ce4da32e8a8b, all on ONE host

Written 7:05 AM MST Dec 29 by the GPU helper (job 494xa). Software headset session on a cloud T4 (headset emulator in a headless browser, 1280x720 window), CONTROLLERS walk, same script and settings as Orders 257, 259 and 260. No real headset, not a physical Quest; real Quest 3 UNKNOWN. All figures MEASURED unless marked.

One call (fc-01MB117EXM0ZEAHDH7WFXA2ZBC, exit 0, host 352 GB, sent 6:53:33 AM, ended 7:04:05 AM, app stopped). Order of the runs in the call: 4597b1e3, 4597b1e3 again, then ce4da32e once and third (STATED: an order effect cannot be ruled out).

4597b1e3bb73 = ce4da32e8a8b + f42c1f985 ("Order 259": pre-compile CubeUV envMap variants of the offering bowl and the iron holder behind the loading screen). 2 files differ (src/scene/roomWarmup.ts, src/scene/roomWarmup.test.ts). The tip of join/candidate-175-batch had already moved on to 3336cd078 (adds Order 256, Key Room exit slab) when this call was sent; this call walks 4597b1e3 as the order names it.

VERDICT: the Hall of Pillars frame is NOT gone on 4597b1e3. Both walks still have it at pillars_mirrors_aligned, with the bowl and the iron holder still linked inside it.

| | walk 1, 4597b1e3 | walk 2, 4597b1e3 | same-host ce4da32e (third) |
|---|---|---|---|
| built code hash | 4affab8457df | 4affab8457df | f9a070bc3175 |
| steps passed | 25/25 | 25/25 | 25/25 |
| set-backs / page errors | 0 / 0 | 0 / 0 | 0 / 0 |
| torches lit | 16/16 | 16/16 | 16/16 |
| game ticks | 17,755 | 17,819 | 17,787 |
| Enter VR allowed at (s) | 22.6 | 21.4 | 22.9 |
| session started at (s) | 23.2 | 21.9 | 23.4 |
| in session (s) | 166.3 | 162.1 | 167.2 |
| worst frame (ms) and where | 747, Hall of Pillars at pillars_mirrors_aligned, bowl and iron holder linked in the frame, 694 ms in GL calls (691 ms in one) | 492, same place and same two programs, 461 ms in GL calls (458 ms in one) | 794, Gallery at gallery_scorpion_defeated, inside the software headset's frame hand-off (779 ms), no GL call |
| median frame (ms) | 16.7 | 16.7 | 16.7 |
| frames over 100 / 250 / 1,000 ms | 132 / 5 / 0 of 6,997 | 130 / 4 / 0 of 6,958 | 146 / 11 / 0 of 6,927 |
| sum of the frames over 250 ms (ms) | 1,895 | 1,365 | 5,900 |
| texture peak (probe ESTIMATE) | 620 textures, 579.1 MiB | 617, 578.1 MiB | 617, 578.1 MiB |
| whole-GPU peak (nvidia-smi, MiB) | 1,088 | 1,065 | 1,147 |
| shader programs alive at entry / end | 150 / 423 | 150 / 421 | 147 / 418 |
| programs linked before / after the session start | 151 / 273 | 151 / 271 | 148 / 271 |
| frames over 250 ms by place | Hall of Pillars 2, Key Room 1, Gallery after the scorpion 1, last tick 1 | Hall of Pillars 1, Key Room 1, Gallery after the scorpion 1, last tick 1 | Camp 2, Tomb Front 2, Entry Ramp 1, Hall of Pillars 1, Key Room 1, Gallery after the scorpion 3, last tick 1 |

The five things the Lead asked for, in same-call terms:

(a) Hall of Pillars, pillars_mirrors_aligned: 747 | 492 ms on 4597b1e3 against 594 ms on ce4da32e. Time in GL calls 694 | 461 | 567 ms, nearly all of it in one call (691 | 458 | 564 ms). tomb_prop_offering_bowl_pbr and hands_forged_iron_holder_glb both STILL link inside that frame in all three runs. NOT gone, NOT moved, no tree difference shown. Walk 1 of 4597b1e3 has a second frame there 1.7 s later (277 ms, inside the hand-off).

(b) Frames over 100 / 250 / 1,000 ms: 132 / 5 / 0 | 130 / 4 / 0 on 4597b1e3 against 146 / 11 / 0 on ce4da32e. Time in frames over 250 ms: 1.9 | 1.4 s against 5.9 s. None over 1,000 ms in any run. STATED: the extra long frames of the ce4da32e run (Camp 652 and 312, Tomb Front 257 and 790, Entry Ramp 658, Gallery after the scorpion 786, 794 and 490) are all inside the hand-off, in places the change does not touch, and ce4da32e itself had only 6 | 5 such frames and 2.2 | 1.7 s in its own two walks of Order 260 (another call, so not a fair pair). I do not credit the lower counts to the change.

(c) Worst frame: 747 ms Hall of Pillars (the bowl and holder frame) | 492 ms Hall of Pillars (same) | 794 ms Gallery at gallery_scorpion_defeated (hand-off, no GL call).

(d) Enter VR allowed: 22.6 | 21.4 s on 4597b1e3 against 22.9 s on ce4da32e (which ran third: size of the difference UNKNOWN). 4597b1e3 links 151 programs before the session starts, ce4da32e 148.

(e) Steps 25/25, set-backs 0, page errors 0, torches 16/16 in all three runs.

Why the change did not remove the frame, as far as the probe shows (MEASURED from the probe's list of linked programs; each program is listed with a hash and the length of its vertex and fragment text):

1. The two programs that link in the Pillars frame have the SAME text hashes on both trees: bowl vertex v3b28t3 (19,647 chars) + fragment fpeum53 (89,774 chars); holder vertex v1g62rpg (19,600) + fragment fm71vw1 (89,450). Both have 14 point lights.

2. The 3 programs that 4597b1e3 adds behind the loading screen are bowl programs with USE_ENVMAP, ENVMAP_TYPE_CUBE_UV, ENVMAP_MODE_REFLECTION, ENVMAP_BLENDING_NONE and CUBEUV_MAX_MIP 8.0: fragments fx6vf3t (88,744 chars), f11p7nak (88,728) and f7vk0kx (85,040), vertex v1v5hdrk (19,649) or v1mkngdy (19,633). None of them has the hash that links at Pillars.

3. The bowl program that links at Pillars has NO USE_ENVMAP define. Its set of defines (61) is the same as that of the first bowl program built behind the loading screen (vertex v7b1zu3, 19,599 chars; fragment f13isrym, 88,520 chars), but its text is longer: vertex +48 chars, fragment +1,254 chars. STATED: the difference is in the body of the shader text and not in the env-map defines; the probe keeps hashes and lengths, not the text, so what the extra text is stays UNKNOWN from this run.

4. No program under the iron holder's name links before the session starts, on either tree (0 in all three runs).

5. Bowl programs behind the loading screen: 6 on 4597b1e3 (3 without and 3 with the env-map defines), 3 on ce4da32e.

6. In all three runs the long frame holds exactly those two links (bowl fpeum53, holder fm71vw1). The other bowl and holder programs that link near it in the session (holder f10s90zf 84,833 chars and f13b2r8u 85,762; bowl f638gql 86,086) fall in frames of 18 to 139 ms. So the cost sits in the two long-text programs.

7. In the hands-only walk of Order 261 (ce4da32e, another call) the same two hashes linked at Tomb Front, front_door_open, so by this measure the link is not tied to the Pillars step itself (STATED reading: it follows the arrival of files on the wall clock).

Other frames: Key Room trap active 276 | 294 | 266 ms and Gallery after the scorpion 304 | 287 ms on 4597b1e3, all inside the hand-off; no frame over 250 ms in the Burial chamber or on the escape before the last tick in any run. gallery_scorpion_defeated on ce4da32e in this call: three frames (786, 794, 490 ms), which its two walks of Order 260 did not have (one frame each, 303 | 320 ms).

Console: 2 warnings in each run (glGenerateMipmap once; "Can't change size while VR device is presenting" once at the end); 0 errors.

"Emulator" in the last column = time inside the software headset's frame hand-off (STATED reading: it waits there for GPU work such as texture uploads and shader builds). Session second = seconds since the session started. "last tick" = the frame at the last game tick, as the session ends.

## walk 1, 4597b1e3: 5 frames over 250 ms of 6997 presenting frames

| # | session s | room | step (game tick) | frame ms | textures alive: 1 s before / frame before / this frame / 1 s after | texture MiB est.: 1 s before / at frame / 1 s after | shader programs alive: 1 s before -> 1 s after (linked within 1 s; in this frame) | responses finishing within 1 s (count, MiB, largest) | long task under the frame |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 48.2 | 4 Hall of Pillars | pillars_mirrors_aligned (5825) | 747 | 472 / 494 / 511 / 540 | 437.5 / 482.9 / 521.9 | 295 -> 301 (6; 2: tomb_prop_offering_bowl_pbr / MeshStandardMa, hands_forged_iron_holder_glb / MeshStandardM) | 1, 0.07 MiB, chamber/burial_floor_rubble.glb | 746 ms, mostly GL call (emulator 6.6, GL 694.2, game code 44.6, GC 0.1); top C.<computed> in  690.6 ms |
| 2 | 49.9 | 4 Hall of Pillars | pillars_mirrors_aligned (5825) | 277 | 525 / 543 / 543 / 549 | 514.4 / 521.9 / 528.9 | 300 -> 305 (5; 0) | 0, 0.0 MiB | 254 ms, mostly emulator (emulator 225.6, GL 0.3, game code 11.5, GC 16.3) |
| 3 | 71.6 | 6 Key Room | keyroom_trap_active (7544) | 276 | 606 / 607 / 607 / 608 | 568.3 / 569.6 / 570.8 | 347 -> 348 (1; 0) | 0, 0.0 MiB | 247 ms, mostly emulator (emulator 236.8, GL 0.1, game code 9.4, GC 0.4) |
| 4 | 127.8 | 7 Gallery of Kings | gallery_scorpion_defeated (13627) | 304 | 609 / 610 / 610 / 613 | 572.4 / 573.4 / 574.1 | 399 -> 405 (6; 0) | 0, 0.0 MiB | 303 ms, mostly emulator (emulator 295, GL 0.2, game code 7.4, GC 0) |
| 5 | 166.2 | 1 Dig Camp | escape_canyon_mouth (17755) | 291 | 583 / 584 / 584 / 584 | 569.3 / 545.7 / 545.7 | 423 -> 423 (0; 0) | 0, 0.0 MiB | none recorded |

## walk 2, 4597b1e3: 4 frames over 250 ms of 6958 presenting frames

| # | session s | room | step (game tick) | frame ms | textures alive: 1 s before / frame before / this frame / 1 s after | texture MiB est.: 1 s before / at frame / 1 s after | shader programs alive: 1 s before -> 1 s after (linked within 1 s; in this frame) | responses finishing within 1 s (count, MiB, largest) | long task under the frame |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 47.0 | 4 Hall of Pillars | pillars_mirrors_aligned (5825) | 492 | 445 / 476 / 477 / 526 | 413.8 / 448.2 / 517.8 | 293 -> 297 (4; 2: tomb_prop_offering_bowl_pbr / MeshStandardMa, hands_forged_iron_holder_glb / MeshStandardM) | 40, 3.58 MiB, mask/mask.glb, chamber/burial_gold_normal.ktx2 | 486 ms, mostly GL call (emulator 9.3, GL 460.7, game code 15.8, GC 0); top C.<computed> in  457.9 ms |
| 2 | 69.1 | 6 Key Room | keyroom_trap_active (7544) | 294 | 603 / 604 / 604 / 605 | 566.2 / 568.6 / 569.8 | 345 -> 346 (1; 0) | 0, 0.0 MiB | 266 ms, mostly emulator (emulator 253.6, GL 0.3, game code 11.8, GC 0) |
| 3 | 123.7 | 7 Gallery of Kings | gallery_scorpion_defeated (13691) | 287 | 606 / 607 / 607 / 610 | 571.4 / 572.4 / 573.1 | 397 -> 403 (6; 0) | 0, 0.0 MiB | 286 ms, mostly emulator (emulator 278.9, GL 0, game code 6.7, GC 0) |
| 4 | 162.0 | 1 Dig Camp | escape_canyon_mouth (17819) | 291 | 580 / 581 / 581 / 581 | 568.3 / 544.7 / 544.7 | 421 -> 421 (0; 0) | 0, 0.0 MiB | none recorded |

## same-host ce4da32e (ran third): 11 frames over 250 ms of 6927 presenting frames

| # | session s | room | step (game tick) | frame ms | textures alive: 1 s before / frame before / this frame / 1 s after | texture MiB est.: 1 s before / at frame / 1 s after | shader programs alive: 1 s before -> 1 s after (linked within 1 s; in this frame) | responses finishing within 1 s (count, MiB, largest) | long task under the frame |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 8.8 | 1 Dig Camp | camp_torch_lit (1218) | 652 | 199 / 201 / 203 / 216 | 198.7 / 200.1 / 204.5 | 176 -> 184 (8; 0) | 54, 5.56 MiB, mechanisms/standing_brazier.glb, mechanisms/keyroom_gears.glb | 642 ms, mostly emulator (emulator 632.3, GL 0, game code 9.3, GC 0) |
| 2 | 13.7 | 1 Dig Camp | camp_torch_lit (1218) | 312 | 239 / 256 / 256 / 267 | 218.7 / 221.1 / 223.2 | 192 -> 200 (8; 0) | 42, 1.02 MiB, keyroom/iron_hardware.glb, keyroom/pedestal.glb | 311 ms, mostly emulator (emulator 305.8, GL 0, game code 5.1, GC 0) |
| 3 | 16.2 | 2 Tomb Front | front_canyon_entry (1817) | 257 | 270 / 283 / 283 / 302 | 224.2 / 229.2 / 241.7 | 201 -> 211 (10; 0) | 0, 0.0 MiB | 256 ms, mostly emulator (emulator 248.7, GL 0, game code 6.8, GC 0) |
| 4 | 18.5 | 2 Tomb Front | front_canyon_entry (1817) | 790 | 287 / 304 / 306 / 318 | 235.9 / 250 / 256 | 207 -> 214 (7; 0) | 0, 0.0 MiB | 783 ms, mostly emulator (emulator 777.1, GL 0, game code 5.5, GC 0) |
| 5 | 28.1 | 3 Entry Ramp | ramp_top (2678) | 658 | 363 / 381 / 383 / 407 | 350 / 362.5 / 380 | 236 -> 240 (4; 0) | 91, 17.54 MiB, maps/sand_normal.ktx2, lightmaps/pack_1.webp | 639 ms, mostly emulator (emulator 628.7, GL 0, game code 10.1, GC 0) |
| 6 | 50.1 | 4 Hall of Pillars | pillars_mirrors_aligned (5817) | 594 | 440 / 450 / 452 / 476 | 413.5 / 425.2 / 448.2 | 290 -> 296 (6; 2: tomb_prop_offering_bowl_pbr / MeshStandardMa, hands_forged_iron_holder_glb / MeshStandardM) | 133, 19.07 MiB, king6/king6_normal.ktx2, maps/king3_albedo.ktx2 | 590 ms, mostly GL call (emulator 4.8, GL 567.1, game code 17.4, GC 0); top C.<computed> in  564.2 ms |
| 7 | 71.5 | 6 Key Room | keyroom_trap_active (7544) | 266 | 603 / 604 / 604 / 605 | 566.2 / 568.6 / 569.8 | 342 -> 343 (1; 0) | 0, 0.0 MiB | 265 ms, mostly emulator (emulator 250.4, GL 0, game code 14.4, GC 0) |
| 8 | 118.0 | 7 Gallery of Kings | gallery_scorpion_defeated (12866) | 786 | 606 / 606 / 606 / 606 | 571.4 / 571.4 / 571.4 | 394 -> 394 (0; 0) | 0, 0.0 MiB | 785 ms, mostly emulator (emulator 775.4, GL 0, game code 9.4, GC 0) |
| 9 | 127.6 | 7 Gallery of Kings | gallery_scorpion_defeated (13659) | 794 | 606 / 606 / 606 / 607 | 571.4 / 571.4 / 572.4 | 394 -> 397 (3; 0) | 0, 0.0 MiB | 793 ms, mostly emulator (emulator 779, GL 0.6, game code 12.8, GC 0) |
| 10 | 129.0 | 7 Gallery of Kings | gallery_scorpion_defeated (13659) | 490 | 606 / 607 / 607 / 610 | 571.4 / 572.4 / 573.1 | 394 -> 400 (6; 0) | 0, 0.0 MiB | 442 ms, mostly emulator (emulator 433.3, GL 0.4, game code 7.8, GC 0) |
| 11 | 167.2 | 1 Dig Camp | escape_canyon_mouth (17787) | 302 | 580 / 581 / 581 / 581 | 568.3 / 544.7 / 544.7 | 418 -> 418 (0; 0) | 0, 0.0 MiB | none recorded |
