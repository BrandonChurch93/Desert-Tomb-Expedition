# Order 257 re-walk: frames over 250 ms on join/candidate-175-batch @ c622e82ed332 (two walks) and on 62b37f82559a, all on ONE host

Written 6:13 AM MST Dec 29 by the GPU helper (job 494xa). Software headset session on a cloud T4 (headset emulator in a headless browser, 1280x720 window), controllers walk, same script and settings as MAIL 253 (walks 242, 245, Order 251, tip de58df6e). No real headset, not a physical Quest; real Quest 3 UNKNOWN. Every figure below is MEASURED in this one call (fc-01MB0Y41VSW7RXV2XKZ7D9BJDS, sent 5:59:16 AM, ended 6:11:27 AM, exit 0) unless marked STATED. Host: Tesla T4, 4 CPUs, 172 GB. No film job ran on any host while this call ran.

Order of the runs in the call: tip, tip again, then 62b37f82559a. The base ran once and third (STATED: an order effect cannot be ruled out; the base was the latest to allow Enter VR here, as in the 5:08 AM call).

c622e82ed332 = de58df6e65e2 + ea613f096 ("Order 254": scorpion point-blank strikes) + d7485cd61 ("Order 252 v2": clamp XR roomBatch=1 during door holds, cooldown 2/3, boot-proxy iron holder) + 972d1f003 ("Order 253": seal the four Hall of Pillars behind-trough end pockets). 9 files differ from de58df6e, 18 from 62b37f82.

NOT A FAIR PAIR WITH MAIL 253: this call ran slower than the 5:08 AM call. The same base tree with the same script took 188.5 s in session here against 170.0 s there, median frame 17.7 ms against 16.7 ms, and it has 13 frames over 250 ms here against 8 there. Compare only the three columns below with each other.

| | walk 1, c622e82e | walk 2, c622e82e | same-host base, 62b37f82 |
|---|---|---|---|
| built code hash | 2897d928e3d5 | 2897d928e3d5 | 4bbf2aa4851d |
| steps passed | 25/25 | 25/25 | 25/25 |
| set-backs / page errors | 0 / 0 | 0 / 0 | 0 / 0 |
| torches lit | 16/16 | 16/16 | 16/16 |
| game ticks | 17,507 | 17,643 | 17,603 |
| Enter VR allowed at (s) | 25.2 | 23.9 | 28.6 |
| session started at (s) | 26.0 | 24.6 | 29.3 |
| in session (s) | 190.0 | 188.1 | 188.5 |
| worst frame (ms) | 840 | 537 | 717 |
| median frame (ms) | 18.0 | 17.7 | 17.7 |
| frames over 100 / 250 / 1,000 ms | 148 / 9 / 0 of 7,111 | 155 / 9 / 0 of 7,165 | 145 / 13 / 0 of 7,197 |
| sum of the frames over 250 ms (ms) | 3,309 | 2,949 | 4,602 |
| texture peak (probe ESTIMATE) | 620 textures, 579.1 MiB | 620, 579.1 MiB | 616, 578.1 MiB |
| whole-GPU peak (nvidia-smi, MiB) | 1,089 | 954 | 1,038 |
| shader programs alive at entry / end | 138 / 414 | 138 / 414 | 160 / 443 |
| programs linked before / after the session start | 139 / 276 | 139 / 276 | 178 / 283 |
| frames over 250 ms by place | Tomb Front 1, Hall of Pillars 2, Key Room 2, Gallery way in 1, Gallery after the scorpion 1, Gallery escape start 1, last tick 1 | Camp 1, Tomb Front 2, Hall of Pillars 1, Key Room 2, Gallery after the scorpion 1, Gallery escape start 1, last tick 1 | Camp 1, Tomb Front 1, Hall of Pillars 1, Bridge 3, Key Room 2, Burial 2, escape Bridge 1, escape Pillars 1, last tick 1 |

Gone on the tip in BOTH walks (present on the base in this call): the three Bridge frames (262, 267, 261 ms; the last builds bridge_dust_mote in the frame), Burial unlocked (473 ms), Burial lid open (329 ms, burial_mummy_mat built in the frame), escape Bridge run (502 ms, front_canyon_rock and two front materials built in the frame), escape Pillars run (404 ms, mat_desert_horizon_baked built in the frame). Bridge, Burial and the whole escape run after its start have 0 frames over 250 ms on the tip.

Still there on the tip, in the same place as on the base in this call:
- Hall of Pillars, state pillars_mirrors_aligned: 840 | 537 ms on the tip, 717 ms on the base. All three are mostly one GL call (778 | 509 | 562 ms) with tomb_prop_offering_bowl_pbr and hands_forged_iron_holder_glb linked in the frame. This is the worst frame of each run. On the tip no program named for the iron holder is linked before the session starts; the first one links at session second 53.3 | 53.2, inside this frame (two more link at about 60 to 61 s outside any frame over 250 ms). Three offering-bowl programs link before the session and one more links at 52.8 | 53.0 s. Why the boot proxy of Order 252 v2 does not cover the program used here is UNKNOWN from this measure.
- Key Room entry (272 | 268 | 260 ms) and Key Room trap active (353 | 384 | 297 ms): mostly inside the software headset's frame hand-off; 3 programs (explorer cuffs and hands) link within 1 s of the entry frame, none around the trap frame.
- Tomb Front canyon entry (262 | 276 and 269 | 251 ms), mostly inside the hand-off, 7 to 9 programs linked within 1 s.

On the tip and not on the base:
- Gallery after the scorpion is beaten: 375 | 362 ms, mostly inside the hand-off, 6 programs linked within 1 s (burial necklaces, garlands, mask).
- Gallery, escape start: 286 | 259 ms, mostly inside the hand-off, 2 programs linked within 1 s (hero_tool_mask_neck_gorget, escape_desert_sand_flood).
- Gallery way in: 276 ms in walk 1 only (scorpion claw and leg chitin linked within 1 s); 0 in walk 2. The base has 0 frames over 250 ms in the Gallery.
- Hall of Pillars, a second frame 2 s after the worst one: 277 ms in walk 1 only (burial_gold, burial_granite, burial_sand_vent_trickle_built linked within 1 s).
- Camp, tools taken: 280 ms in walk 2 only (mostly game code, 54 responses finishing within 1 s). The base has one Camp frame too (260 ms, torch lit).

Net on this host: 9 | 9 frames over 250 ms against 13, and 3.3 | 2.9 s in such frames against 4.6 s. Frames over 100 ms: 148 | 155 against 145. None over 1,000 ms in any run. The worst frame is the same frame in the same place in all three runs (840 | 537 | 717 ms); the two tip walks differ from each other by 303 ms on it, so this call does not show the tip to be better or worse than the base on that frame.

Time to Enter VR: 25.2 | 23.9 s on the tip against 28.6 s on the base, but the base ran third, so the size of a boot-time gain is UNKNOWN from this call. The tip links 139 programs before the session start, the base 178.

Console: 2 warnings in each of the three runs (glGenerateMipmap "Texture format does not support mipmap generation" once; "Can't change size while VR device is presenting" once at the end); 0 errors. None of the "glGetProgramiv: Program object expected" warnings in any run of this call (the base had 60 of them in the 5:08 AM call).

"Emulator" in the last column = time inside the software headset's frame hand-off (STATED reading: it waits there for GPU work such as texture uploads and shader builds). Session second = seconds since the session started. "last tick" = the frame at the last game tick of the walk (listed as Dig Camp, escape_canyon_mouth).

## walk 1, c622e82e: 9 frames over 250 ms of 7111 presenting frames

| # | session s | room | step (game tick) | frame ms | textures alive: 1 s before / frame before / this frame / 1 s after | texture MiB est.: 1 s before / at frame / 1 s after | shader programs alive: 1 s before -> 1 s after (linked within 1 s; in this frame) | responses finishing within 1 s (count, MiB, largest) | long task under the frame |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 16.7 | 2 Tomb Front | front_canyon_entry (1821) | 262 | 270 / 283 / 283 / 300 | 224.2 / 229.2 / 239.9 | 192 -> 201 (9; 0) | 0, 0.0 MiB | 261 ms, mostly emulator (emulator 253, GL 0, game code 7.3, GC 0) |
| 2 | 53.6 | 4 Hall of Pillars | pillars_mirrors_aligned (5821) | 840 | 473 / 494 / 511 / 537 | 445.5 / 482.9 / 520.3 | 283 -> 289 (6; 2: tomb_prop_offering_bowl_pbr / MeshStandardMa, hands_forged_iron_holder_glb / MeshStandardM) | 0, 0.0 MiB | 839 ms, mostly GL call (emulator 9.2, GL 778, game code 49.4, GC 0.2); top C.<computed> in  774 ms |
| 3 | 55.5 | 4 Hall of Pillars | pillars_mirrors_aligned (5821) | 277 | 526 / 543 / 543 / 549 | 517.8 / 521.9 / 528.9 | 288 -> 293 (5; 0) | 0, 0.0 MiB | 276 ms, mostly emulator (emulator 257.1, GL 0.3, game code 17.2, GC 0) |
| 4 | 77.6 | 6 Key Room | keyroom_entry (7398) | 272 | 604 / 606 / 606 / 607 | 563.7 / 568.3 / 569.6 | 336 -> 339 (3; 0) | 0, 0.0 MiB | 241 ms, mostly emulator (emulator 226.8, GL 0.8, game code 12.8, GC 0) |
| 5 | 79.4 | 6 Key Room | keyroom_trap_active (7544) | 353 | 606 / 607 / 607 / 608 | 568.3 / 569.6 / 570.8 | 339 -> 339 (0; 0) | 0, 0.0 MiB | 315 ms, mostly emulator (emulator 291.3, GL 0.7, game code 22.2, GC 0) |
| 6 | 92.8 | 7 Gallery of Kings | gallery_approaching (8698) | 276 | 609 / 609 / 609 / 609 | 572.4 / 572.4 / 572.4 | 351 -> 353 (2; 0) | 0, 0.0 MiB | 275 ms, mostly emulator (emulator 255.2, GL 0.2, game code 16.3, GC 0) |
| 7 | 146.0 | 7 Gallery of Kings | gallery_scorpion_defeated (13379) | 375 | 609 / 610 / 610 / 613 | 572.4 / 573.4 / 574.1 | 390 -> 396 (6; 0) | 0, 0.0 MiB | 373 ms, mostly emulator (emulator 351.1, GL 0.1, game code 21, GC 0) |
| 8 | 158.3 | 7 Gallery of Kings | escape_gallery_start (14562) | 286 | 616 / 616 / 616 / 616 | 574.4 / 574.4 / 574.4 | 397 -> 399 (2; 0) | 0, 0.0 MiB | 225 ms, mostly emulator (emulator 202.8, GL 1.4, game code 19.7, GC 0) |
| 9 | 189.9 | 1 Dig Camp | escape_canyon_mouth (17507) | 367 | 583 / 584 / 584 / 584 | 569.3 / 545.7 / 545.7 | 414 -> 414 (0; 0) | 0, 0.0 MiB | none recorded |

## walk 2, c622e82e: 9 frames over 250 ms of 7165 presenting frames

| # | session s | room | step (game tick) | frame ms | textures alive: 1 s before / frame before / this frame / 1 s after | texture MiB est.: 1 s before / at frame / 1 s after | shader programs alive: 1 s before -> 1 s after (linked within 1 s; in this frame) | responses finishing within 1 s (count, MiB, largest) | long task under the frame |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 8.3 | 1 Dig Camp | camp_tools_taken (439) | 280 | 191 / 198 / 198 / 209 | 196.6 / 198.4 / 201.1 | 164 -> 174 (10; 0) | 54, 5.56 MiB, mechanisms/standing_brazier.glb, mechanisms/keyroom_gears.glb | 263 ms, mostly game code (emulator 19.6, GL 0.6, game code 233.1, GC 8.5); top ls in keyroom-DKcJBgJ1.js 62.9 ms |
| 2 | 16.9 | 2 Tomb Front | front_canyon_entry (1817) | 276 | 270 / 283 / 283 / 301 | 224.2 / 229.2 / 239.3 | 192 -> 201 (9; 0) | 0, 0.0 MiB | 275 ms, mostly emulator (emulator 268.5, GL 0, game code 6, GC 0) |
| 3 | 19.2 | 2 Tomb Front | front_canyon_entry (1817) | 269 | 302 / 318 / 318 / 323 | 241.7 / 254.7 / 264.9 | 202 -> 209 (7; 0) | 0, 0.0 MiB | 268 ms, mostly emulator (emulator 259.2, GL 0.5, game code 8.1, GC 0) |
| 4 | 53.5 | 4 Hall of Pillars | pillars_mirrors_aligned (5821) | 537 | 463 / 485 / 486 / 529 | 428.2 / 463.8 / 517.8 | 283 -> 288 (5; 2: tomb_prop_offering_bowl_pbr / MeshStandardMa, hands_forged_iron_holder_glb / MeshStandardM) | 8, 0.68 MiB, chamber/burial_chamber.glb, chamber/burial_side_sun_disks.glb | 536 ms, mostly GL call (emulator 7.4, GL 508.8, game code 19.3, GC 0); top C.<computed> in  507.2 ms |
| 5 | 78.2 | 6 Key Room | keyroom_entry (7398) | 268 | 604 / 606 / 606 / 607 | 563.7 / 568.3 / 569.6 | 336 -> 339 (3; 0) | 0, 0.0 MiB | 227 ms, mostly emulator (emulator 211.5, GL 0.3, game code 14.9, GC 0) |
| 6 | 80.0 | 6 Key Room | keyroom_trap_active (7544) | 384 | 606 / 607 / 607 / 607 | 568.3 / 569.6 / 569.6 | 339 -> 339 (0; 0) | 0, 0.0 MiB | 349 ms, mostly emulator (emulator 330.3, GL 0.4, game code 17.6, GC 0) |
| 7 | 143.4 | 7 Gallery of Kings | gallery_scorpion_defeated (13515) | 362 | 609 / 610 / 610 / 613 | 572.4 / 573.4 / 574.1 | 390 -> 396 (6; 0) | 0, 0.0 MiB | 361 ms, mostly emulator (emulator 349.9, GL 0, game code 10.4, GC 0) |
| 8 | 155.9 | 7 Gallery of Kings | escape_gallery_start (14698) | 259 | 616 / 616 / 616 / 616 | 574.4 / 574.4 / 574.4 | 397 -> 399 (2; 0) | 0, 0.0 MiB | 258 ms, mostly emulator (emulator 218.6, GL 0.8, game code 38.3, GC 0) |
| 9 | 188.0 | 1 Dig Camp | escape_canyon_mouth (17643) | 313 | 583 / 584 / 584 / 584 | 569.3 / 545.7 / 545.7 | 414 -> 414 (0; 0) | 0, 0.0 MiB | none recorded |

## same-host base, 62b37f82 (ran third): 13 frames over 250 ms of 7197 presenting frames

| # | session s | room | step (game tick) | frame ms | textures alive: 1 s before / frame before / this frame / 1 s after | texture MiB est.: 1 s before / at frame / 1 s after | shader programs alive: 1 s before -> 1 s after (linked within 1 s; in this frame) | responses finishing within 1 s (count, MiB, largest) | long task under the frame |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 16.2 | 1 Dig Camp | camp_torch_lit (1218) | 260 | 261 / 270 / 270 / 283 | 222.8 / 224.2 / 229.6 | 212 -> 219 (7; 0) | 0, 0.0 MiB | 259 ms, mostly emulator (emulator 249.7, GL 0, game code 8.8, GC 0) |
| 2 | 17.3 | 2 Tomb Front | front_canyon_entry (1801) | 251 | 270 / 283 / 283 / 300 | 224.2 / 229.6 / 238.9 | 214 -> 221 (7; 0) | 0, 0.0 MiB | 250 ms, mostly emulator (emulator 243, GL 0.4, game code 6.4, GC 0) |
| 3 | 54.2 | 4 Hall of Pillars | pillars_mirrors_aligned (5825) | 717 | 440 / 440 / 440 / 455 | 413.5 / 413.5 / 427.2 | 303 -> 306 (3; 2: tomb_prop_offering_bowl_pbr / MeshStandardMa, hands_forged_iron_holder_glb / MeshStandardM) | 125, 18.41 MiB, king6/king6_normal.ktx2, maps/king3_albedo.ktx2 | 615 ms, mostly GL call (emulator 2.8, GL 562.3, game code 46.6, GC 2.9); top C.<computed> in  559 ms |
| 4 | 57.5 | 5 Blade Bridge | pillars_mirrors_aligned (5925) | 262 | 485 / 521 / 522 / 525 | 454.8 / 516.7 / 517.4 | 307 -> 310 (3; 0) | 0, 0.0 MiB | 237 ms, mostly emulator (emulator 220.7, GL 0.2, game code 15.7, GC 0) |
| 5 | 59.2 | 5 Blade Bridge | bridge_lit (6372) | 267 | 523 / 525 / 525 / 531 | 517.1 / 517.4 / 523.7 | 309 -> 314 (5; 0) | 0, 0.0 MiB | 265 ms, mostly emulator (emulator 261.7, GL 0.2, game code 3, GC 0) |
| 6 | 61.8 | 5 Blade Bridge | bridge_lit (6372) | 261 | 534 / 540 / 541 / 545 | 524.1 / 525.3 / 527 | 315 -> 325 (10; 2: bridge_dust_mote / MeshBasicMaterial, bridge_dust_mote / MeshBasicMaterial) | 0, 0.0 MiB | 257 ms, mostly GL call (emulator 13.3, GL 235.1, game code 8.3, GC 0); top C.<computed> in  233.5 ms |
| 7 | 78.1 | 6 Key Room | keyroom_entry (7398) | 260 | 600 / 602 / 602 / 603 | 562.7 / 567.3 / 568.6 | 360 -> 363 (3; 0) | 0, 0.0 MiB | 228 ms, mostly emulator (emulator 214, GL 0, game code 13.7, GC 0) |
| 8 | 79.7 | 6 Key Room | keyroom_trap_active (7544) | 297 | 602 / 603 / 603 / 604 | 567.3 / 568.6 / 569.8 | 363 -> 363 (0; 0) | 0, 0.0 MiB | 295 ms, mostly emulator (emulator 274.5, GL 1.6, game code 18.7, GC 0) |
| 9 | 147.2 | 8 Burial Chamber | burial_unlocked (13847) | 473 | 610 / 615 / 615 / 615 | 574.9 / 576.3 / 576.3 | 417 -> 420 (3; 0) | 0, 0.0 MiB | 410 ms, mostly emulator (emulator 400.8, GL 0, game code 8.9, GC 0) |
| 10 | 149.5 | 8 Burial Chamber | burial_lid_open (14247) | 329 | 615 / 615 / 615 / 615 | 576.3 / 576.3 / 576.3 | 420 -> 421 (1; 1: burial_mummy_mat / MeshStandardMaterial) | 0, 0.0 MiB | 318 ms, mostly GL call (emulator 2.5, GL 301.2, game code 14.1, GC 0); top C.<computed> in  299.5 ms |
| 11 | 173.2 | 5 Blade Bridge | escape_bridge_span_run (15657) | 502 | 614 / 614 / 614 / 614 | 566.1 / 566.1 / 566.1 | 438 -> 442 (4; 4: front_canyon_rock / MeshBasicMaterial, front_sand_drifts_lambert / MeshLambertMater, front_tomb_facade_lambert / MeshLambertMater) | 0, 0.0 MiB | 501 ms, mostly GL call (emulator 4.7, GL 464.3, game code 31.5, GC 0); top C.<computed> in  461.3 ms |
| 12 | 177.4 | 4 Hall of Pillars | escape_pillars_run (16252) | 404 | 614 / 614 / 614 / 614 | 566.1 / 566.1 / 566.1 | 442 -> 443 (1; 1: mat_desert_horizon_baked / MeshStandardMater) | 0, 0.0 MiB | 403 ms, mostly GL call (emulator 2.2, GL 378.2, game code 21.8, GC 0); top C.<computed> in  375.4 ms |
| 13 | 188.4 | 1 Dig Camp | escape_canyon_mouth (17603) | 320 | 580 / 580 / 580 / 580 | 544.7 / 544.7 / 544.7 | 443 -> 443 (0; 0) | 0, 0.0 MiB | none recorded |
