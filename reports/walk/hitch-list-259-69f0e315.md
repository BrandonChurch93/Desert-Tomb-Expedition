# Order 259 re-walk: frames over 250 ms on 69f0e315da47 (two walks) and on c622e82ed332, all on ONE host

Written 6:35 AM MST Dec 29 by the GPU helper (job 494xa). Software headset session on a cloud T4 (headset emulator in a headless browser, 1280x720 window), CONTROLLERS walk (not hands-only), same script and settings as Order 257. No real headset, not a physical Quest; real Quest 3 UNKNOWN. Every figure below is MEASURED in this one call (fc-01MB0ZE2J92ZRGK7Y1PMJHGPHC, sent 6:22:13 AM, ended 6:34:28 AM, exit 0) unless marked STATED. Host: Tesla T4, 4 CPUs, 352 GB. This is NOT the host of the Order 257 call (172 GB) and not the host of the Order 260 call: compare only the three columns below with each other.

Order of the runs in the call: 69f0e315, 69f0e315 again, then c622e82e once and third (STATED: an order effect cannot be ruled out).

69f0e315da47 = c622e82ed332 + e4616a6dc ("Order 258": receiveShadow=true on the escape hero boot proxies, exact boot proxies for escape_desert_sand_flood and escape_sand_curtain). 3 files differ (src/scene/roomWarmup.ts and its test, src/world/escape/materials.ts). It is no longer the branch tip: origin/join/candidate-175-batch moved to ce4da32e8a8b at about 6:20 AM (Order 260 walks that one).

| | walk 1, 69f0e315 | walk 2, 69f0e315 | same-host c622e82e (third) |
|---|---|---|---|
| built code hash | 2814710a0f3f | 2814710a0f3f | 2897d928e3d5 |
| steps passed | 25/25 | 25/25 | 25/25 |
| set-backs / page errors | 0 / 0 | 0 / 0 | 0 / 0 |
| torches lit | 16/16 | 16/16 | 16/16 |
| game ticks | 17,571 | 17,483 | 17,467 |
| Enter VR allowed at (s) | 24.0 | 24.0 | 22.4 |
| session started at (s) | 24.7 | 24.7 | 23.1 |
| in session (s) | 194.9 | 195.0 | 199.2 |
| worst frame (ms) and where | 585, Hall of Pillars at pillars_lit, bowl and iron holder linked in the frame, 507 ms in one GL call | 806, Gallery way in, inside the software headset's frame hand-off (792 ms), no GL call | 799, Bridge extended, inside the hand-off (785 ms), no GL call |
| median frame (ms) | 18.7 | 18.8 | 19.0 |
| frames over 100 / 250 / 1,000 ms | 148 / 10 / 0 of 7,231 | 145 / 11 / 0 of 7,211 | 152 / 12 / 0 of 7,211 |
| sum of the frames over 250 ms (ms) | 3,324 | 4,465 | 5,095 |
| texture peak (probe ESTIMATE) | 621 textures, 579.2 MiB | 621, 579.2 MiB | 624, 579.2 MiB |
| whole-GPU peak (nvidia-smi, MiB) | 1,040 | 942 | 1,086 |
| shader programs alive at entry / end | 147 / 420 | 147 / 420 | 138 / 414 |
| programs linked before / after the session start | 148 / 273 | 148 / 273 | 139 / 276 |
| frames over 250 ms by place | Camp 1, Hall of Pillars 2, Key Room 1, Gallery after the scorpion 1, Burial lid open 1, Gallery escape start 3, last tick 1 | Hall of Pillars 3, Key Room 1, Gallery way in 2, Gallery after the scorpion 3, Gallery escape start 1, last tick 1 | Camp 3, Hall of Pillars 1, Bridge 2, Key Room 2, Gallery way in 2, Gallery after the scorpion 1, last tick 1 |

The frames the Lead asked about, in same-call terms:

- Hall of Pillars bowl and iron-holder frame: NOT moved and NOT gone. In this call it falls at state pillars_lit (tick 5182), about 50.5 to 51.0 s into the session, in all three runs: 585 | 564 ms on 69f0e315 against 598 ms on c622e82e, one GL call of 507 | 511 | 501 ms, with tomb_prop_offering_bowl_pbr and hands_forged_iron_holder_glb linked in the frame and about 125 responses (18.4 to 18.8 MiB, king textures) finishing within 1 s. Same size on both trees. (In this call the state name is pillars_lit, not pillars_mirrors_aligned; a second frame at pillars_mirrors_aligned, 253 | 301 ms, is on 69f0e315 only and is inside the hand-off with 5 programs linked within 1 s.)
- gallery_scorpion_defeated: NOT moved and NOT gone. 350 ms (1 frame) | 261, 771, 332 ms (3 frames) on 69f0e315 against 323 ms (1 frame) on c622e82e. All are inside the hand-off; 6 programs link within 1 s of the 350, 332 and 323 ms frames, none around the 771 and 261 ms frames.
- escape_gallery_start: 260, 440, 277 ms (3 frames) | 274 ms (1 frame) on 69f0e315; none over 250 ms on c622e82e in this call. All inside the hand-off, 2 programs linked within 1 s. So this call shows no gain there from Order 258.
- Burial lid open: 305 ms on 69f0e315 walk 1 only (inside the hand-off, no program linked).
- Bridge: no frame over 250 ms on 69f0e315; 328 and 799 ms on c622e82e (both inside the hand-off, no program linked, no response finishing).

Long hand-off frames with nothing recorded under them: walk 2 has 806 ms (Gallery way in, 3 programs linked within 1 s) and 771 ms (after the scorpion, none linked); c622e82e has 799 ms (Bridge extended), 657 ms (Gallery way in) and 642 ms (Camp arrival, 5 linked); walk 1 has none over 440 ms of this kind. They fall in a different place in each run, with almost no game code, GL or GC time in them. STATED: this measure does not tie them to either tree; with one walk of c622e82e and two of 69f0e315 that differ this much from each other (10 against 11 frames, 3.3 against 4.5 s, worst 585 against 806 ms), this call does not show 69f0e315 to be better or worse than c622e82e on long frames.

What does differ by tree: 69f0e315 links 148 programs before the session starts against 139 (9 more at boot), and 273 against 276 after it. Time to Enter VR: 24.0 | 24.0 s against 22.4 s; c622e82e ran third, so the size of that difference is UNKNOWN from this call.

Console: 2 warnings in each run (glGenerateMipmap once; "Can't change size while VR device is presenting" once at the end); 0 errors.

"Emulator" in the last column = time inside the software headset's frame hand-off (STATED reading: it waits there for GPU work such as texture uploads and shader builds). Session second = seconds since the session started. "last tick" = the frame at the last game tick of the walk (listed as Dig Camp, escape_canyon_mouth).

## walk 1, 69f0e315: 10 frames over 250 ms of 7231 presenting frames

| # | session s | room | step (game tick) | frame ms | textures alive: 1 s before / frame before / this frame / 1 s after | texture MiB est.: 1 s before / at frame / 1 s after | shader programs alive: 1 s before -> 1 s after (linked within 1 s; in this frame) | responses finishing within 1 s (count, MiB, largest) | long task under the frame |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 17.0 | 1 Dig Camp | camp_torch_lit (1214) | 267 | 270 / 283 / 283 / 301 | 224.2 / 228.6 / 240.3 | 201 -> 210 (9; 0) | 0, 0.0 MiB | 260 ms, mostly emulator (emulator 253.6, GL 0, game code 6.2, GC 0) |
| 2 | 50.6 | 4 Hall of Pillars | pillars_lit (5182) | 585 | 443 / 443 / 443 / 462 | 414.6 / 414.6 / 430.6 | 292 -> 294 (2; 2: tomb_prop_offering_bowl_pbr / MeshStandardMa, hands_forged_iron_holder_glb / MeshStandardM) | 125, 18.39 MiB, king6/king6_normal.ktx2, maps/king3_albedo.ktx2 | 560 ms, mostly GL call (emulator 17.7, GL 506.6, game code 33.3, GC 1.7); top C.<computed> in  503 ms |
| 3 | 55.7 | 4 Hall of Pillars | pillars_mirrors_aligned (5825) | 253 | 497 / 497 / 514 / 546 | 471.1 / 471.7 / 525.6 | 298 -> 303 (5; 0) | 0, 0.0 MiB | 251 ms, mostly emulator (emulator 229.6, GL 0.1, game code 20.6, GC 0) |
| 4 | 82.0 | 6 Key Room | keyroom_trap_active (7544) | 278 | 607 / 608 / 608 / 608 | 568.4 / 569.7 / 569.7 | 344 -> 345 (1; 0) | 0, 0.0 MiB | 277 ms, mostly emulator (emulator 263.4, GL 0.4, game code 13, GC 0) |
| 5 | 147.4 | 7 Gallery of Kings | gallery_scorpion_defeated (13443) | 350 | 610 / 611 / 611 / 614 | 572.5 / 573.5 / 574.2 | 396 -> 402 (6; 0) | 0, 0.0 MiB | 348 ms, mostly emulator (emulator 327.5, GL 0.3, game code 19.8, GC 0) |
| 6 | 154.4 | 8 Burial Chamber | burial_lid_open (14215) | 305 | 620 / 620 / 620 / 621 | 577.6 / 577.6 / 579.2 | 402 -> 402 (0; 0) | 0, 0.0 MiB | 304 ms, mostly emulator (emulator 294.8, GL 0.2, game code 8.7, GC 0) |
| 7 | 159.1 | 7 Gallery of Kings | escape_gallery_start (14626) | 260 | 617 / 617 / 617 / 617 | 574.6 / 574.6 / 574.6 | 402 -> 404 (2; 0) | 0, 0.0 MiB | 259 ms, mostly emulator (emulator 235.8, GL 0.6, game code 22.3, GC 0) |
| 8 | 159.5 | 7 Gallery of Kings | escape_gallery_start (14626) | 440 | 617 / 617 / 617 / 617 | 574.6 / 574.6 / 574.6 | 402 -> 404 (2; 0) | 0, 0.0 MiB | 439 ms, mostly emulator (emulator 412.3, GL 1.6, game code 24.8, GC 0) |
| 9 | 160.3 | 7 Gallery of Kings | escape_gallery_start (14626) | 277 | 617 / 617 / 617 / 617 | 574.6 / 574.6 / 574.6 | 403 -> 404 (2; 0) | 0, 0.0 MiB | 223 ms, mostly emulator (emulator 201, GL 0.5, game code 21.3, GC 0) |
| 10 | 194.8 | 1 Dig Camp | escape_canyon_mouth (17571) | 309 | 584 / 585 / 585 / 585 | 569.4 / 545.8 / 545.8 | 420 -> 420 (0; 0) | 0, 0.0 MiB | none recorded |

## walk 2, 69f0e315: 11 frames over 250 ms of 7211 presenting frames

| # | session s | room | step (game tick) | frame ms | textures alive: 1 s before / frame before / this frame / 1 s after | texture MiB est.: 1 s before / at frame / 1 s after | shader programs alive: 1 s before -> 1 s after (linked within 1 s; in this frame) | responses finishing within 1 s (count, MiB, largest) | long task under the frame |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 44.6 | 4 Hall of Pillars | pillars_lit (5182) | 255 | 441 / 442 / 442 / 442 | 412.6 / 414.1 / 414.1 | 282 -> 287 (5; 0) | 0, 0.0 MiB | 255 ms, mostly emulator (emulator 245.8, GL 0.5, game code 8.1, GC 0) |
| 2 | 50.5 | 4 Hall of Pillars | pillars_lit (5182) | 564 | 443 / 443 / 443 / 462 | 414.6 / 414.6 / 432.3 | 292 -> 294 (2; 2: tomb_prop_offering_bowl_pbr / MeshStandardMa, hands_forged_iron_holder_glb / MeshStandardM) | 128, 18.79 MiB, king6/king6_normal.ktx2, maps/king3_albedo.ktx2 | 537 ms, mostly GL call (emulator 2.2, GL 510.7, game code 23.7, GC 0); top C.<computed> in  508.9 ms |
| 3 | 54.6 | 4 Hall of Pillars | pillars_mirrors_aligned (5825) | 301 | 495 / 497 / 514 / 545 | 470.3 / 471.7 / 520.8 | 297 -> 302 (5; 0) | 0, 0.0 MiB | 299 ms, mostly emulator (emulator 281.5, GL 0.6, game code 16.6, GC 0) |
| 4 | 78.7 | 6 Key Room | keyroom_entry (7398) | 311 | 605 / 607 / 607 / 607 | 563.8 / 568.4 / 568.4 | 341 -> 345 (3; 0) | 0, 0.0 MiB | 303 ms, mostly emulator (emulator 282.4, GL 1, game code 19.4, GC 0) |
| 5 | 96.4 | 7 Gallery of Kings | gallery_approaching (9014) | 806 | 610 / 610 / 610 / 610 | 572.5 / 572.5 / 572.5 | 361 -> 364 (3; 0) | 0, 0.0 MiB | 805 ms, mostly emulator (emulator 791.7, GL 0, game code 13.2, GC 0) |
| 6 | 110.2 | 7 Gallery of Kings | gallery_approaching (10282) | 285 | 610 / 610 / 610 / 610 | 572.5 / 572.5 / 572.5 | 385 -> 385 (0; 0) | 0, 0.0 MiB | 285 ms, mostly emulator (emulator 274.1, GL 0.2, game code 10.1, GC 0) |
| 7 | 134.4 | 7 Gallery of Kings | gallery_scorpion_defeated (12212) | 261 | 610 / 610 / 610 / 610 | 572.5 / 572.5 / 572.5 | 396 -> 396 (0; 0) | 0, 0.0 MiB | 260 ms, mostly emulator (emulator 248.1, GL 0, game code 11.8, GC 0) |
| 8 | 146.1 | 7 Gallery of Kings | gallery_scorpion_defeated (13355) | 771 | 610 / 610 / 610 / 610 | 572.5 / 572.5 / 572.5 | 396 -> 396 (0; 0) | 0, 0.0 MiB | 771 ms, mostly emulator (emulator 749.1, GL 0.5, game code 20.6, GC 0) |
| 9 | 149.5 | 7 Gallery of Kings | gallery_scorpion_defeated (13355) | 332 | 610 / 611 / 611 / 614 | 572.5 / 573.5 / 574.2 | 396 -> 402 (6; 0) | 0, 0.0 MiB | 330 ms, mostly emulator (emulator 312.7, GL 0.2, game code 16.9, GC 0) |
| 10 | 162.0 | 7 Gallery of Kings | escape_gallery_start (14538) | 274 | 617 / 617 / 617 / 617 | 574.6 / 574.6 / 574.6 | 403 -> 405 (2; 0) | 0, 0.0 MiB | 219 ms, mostly emulator (emulator 195.4, GL 0.2, game code 23.2, GC 0) |
| 11 | 194.9 | 1 Dig Camp | escape_canyon_mouth (17483) | 304 | 584 / 585 / 585 / 585 | 569.4 / 545.8 / 545.8 | 420 -> 420 (0; 0) | 0, 0.0 MiB | none recorded |

## same-host c622e82e (ran third): 12 frames over 250 ms of 7211 presenting frames

| # | session s | room | step (game tick) | frame ms | textures alive: 1 s before / frame before / this frame / 1 s after | texture MiB est.: 1 s before / at frame / 1 s after | shader programs alive: 1 s before -> 1 s after (linked within 1 s; in this frame) | responses finishing within 1 s (count, MiB, largest) | long task under the frame |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 7.1 | 1 Dig Camp | camp_arrival (327) | 642 | 180 / 186 / 186 / 193 | 157.8 / 181.5 / 196.6 | 161 -> 166 (5; 0) | 15, 1.61 MiB, bridge_keyroom/metal_albedo.ktx2, bridge_keyroom/metal_normal.ktx2 | 637 ms, mostly emulator (emulator 618.8, GL 0.4, game code 15.8, GC 1.3) |
| 2 | 8.2 | 1 Dig Camp | camp_arrival (327) | 285 | 186 / 192 / 194 / 200 | 181.5 / 196.7 / 198.8 | 163 -> 170 (7; 0) | 5, 1.14 MiB, bridge_keyroom/metal_albedo.ktx2, bridge_keyroom/metal_normal.ktx2 | 284 ms, mostly emulator (emulator 264.8, GL 0.1, game code 17.9, GC 0.7) |
| 3 | 17.2 | 1 Dig Camp | camp_torch_lit (1214) | 256 | 270 / 283 / 283 / 301 | 224.2 / 229.2 / 238.9 | 192 -> 201 (9; 0) | 0, 0.0 MiB | 254 ms, mostly emulator (emulator 247.1, GL 0.5, game code 5.8, GC 0) |
| 4 | 51.0 | 4 Hall of Pillars | pillars_lit (5182) | 598 | 443 / 443 / 443 / 464 | 414.6 / 414.6 / 430.6 | 283 -> 285 (2; 2: tomb_prop_offering_bowl_pbr / MeshStandardMa, hands_forged_iron_holder_glb / MeshStandardM) | 126, 18.64 MiB, king6/king6_normal.ktx2, maps/king3_albedo.ktx2 | 528 ms, mostly GL call (emulator 2.5, GL 500.7, game code 24.2, GC 0); top C.<computed> in  498.7 ms |
| 5 | 65.1 | 5 Blade Bridge | bridge_near_ledge (5953) | 328 | 595 / 595 / 595 / 595 | 554 / 554 / 554 | 314 -> 322 (8; 0) | 0, 0.0 MiB | 327 ms, mostly emulator (emulator 307.2, GL 0, game code 18.2, GC 0) |
| 6 | 70.7 | 5 Blade Bridge | bridge_extended (6818) | 799 | 606 / 606 / 606 / 606 | 562 / 562 / 562 | 333 -> 333 (0; 0) | 0, 0.0 MiB | 792 ms, mostly emulator (emulator 785, GL 0, game code 6.4, GC 0) |
| 7 | 83.1 | 6 Key Room | keyroom_entry (7398) | 274 | 608 / 610 / 610 / 610 | 563.8 / 568.4 / 568.4 | 336 -> 339 (3; 0) | 0, 0.0 MiB | 273 ms, mostly emulator (emulator 250.3, GL 0.2, game code 22.3, GC 0) |
| 8 | 84.8 | 6 Key Room | keyroom_trap_active (7544) | 302 | 610 / 611 / 611 / 611 | 568.4 / 569.7 / 569.7 | 338 -> 339 (0; 0) | 0, 0.0 MiB | 271 ms, mostly emulator (emulator 254.3, GL 0.7, game code 15.6, GC 0) |
| 9 | 115.6 | 7 Gallery of Kings | gallery_approaching (10558) | 328 | 613 / 613 / 613 / 613 | 572.5 / 572.5 / 572.5 | 379 -> 379 (0; 0) | 0, 0.0 MiB | 319 ms, mostly emulator (emulator 307.9, GL 0, game code 11, GC 0) |
| 10 | 121.0 | 7 Gallery of Kings | gallery_approaching (11185) | 657 | 613 / 613 / 613 / 613 | 572.5 / 572.5 / 572.5 | 385 -> 385 (0; 0) | 0, 0.0 MiB | 655 ms, mostly emulator (emulator 633, GL 0.5, game code 20.6, GC 0) |
| 11 | 153.0 | 7 Gallery of Kings | gallery_scorpion_defeated (13339) | 323 | 613 / 614 / 614 / 617 | 572.5 / 573.5 / 574.2 | 390 -> 396 (6; 0) | 0, 0.0 MiB | 321 ms, mostly emulator (emulator 310.1, GL 0.1, game code 10.5, GC 0) |
| 12 | 199.1 | 1 Dig Camp | escape_canyon_mouth (17467) | 304 | 587 / 588 / 588 / 588 | 569.4 / 545.8 / 545.8 | 414 -> 414 (0; 0) | 0, 0.0 MiB | none recorded |
