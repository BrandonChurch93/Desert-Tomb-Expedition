# Order 266 walk: frames over 250 ms on join/candidate-175-batch @ 005d3e6c242b (two walks) and on 4597b1e3bb73, all on ONE host

Written 7:52 AM MST Dec 29 by the GPU helper (job 494xa). Software headset session on a cloud T4 (headset emulator in a headless browser, 1280x720 window), CONTROLLERS walk, same script and settings as MAIL 265. No real headset, not a physical Quest; real Quest 3 UNKNOWN. All figures MEASURED by me unless marked.

One call (fc-01MB13N9QCM2F9ZF1KV8MMXE7S, exit 0 in all three runs, sent 7:36:04 AM, ended 7:50:13 AM, app stopped). Order of the runs in the call: 005d3e6c, 005d3e6c again, then 4597b1e3 once and third (STATED: an order effect cannot be ruled out).

THE HOST IS A DIFFERENT ONE from MAIL 265 (219 GB of memory here, 352 GB there) and it is slower: the same tree 4597b1e3 has a median frame of 18.9 ms and Enter VR at 28.9 s here, against 16.7 ms and 22.6 | 21.4 s in the call of MAIL 265. So read the tip only against the 4597b1e3 column of THIS call, never against the figures of MAIL 265.

005d3e6c242b10cdcebb62ef67db305878481744 was the newest commit of origin/join/candidate-175-batch when the call was sent (checked 7:35:29 AM). It is 4597b1e3 plus: Order 256 (Key Room exit slab stays shut until the trap is unlocked, de893d623), 45b3ec6e4 (Escape shaders behind the loading screen, for the frame after the scorpion), 3ba88ac1d (Burial Chamber custom shaders behind the loading screen, for the Key Room frames), be6085ace (Burial dais rim shaders behind the loading screen). 12 files differ. Which commit did what is STATED from the commit titles and the Lead's order; the walk measures the whole tip against 4597b1e3.

VERDICT: the tip passes both walks. The Hall of Pillars bowl + iron-holder frame is GONE. The Key Room frames are gone at the Key Room, but two frames of about the same size now sit at the Gallery way in. The frame after the scorpion is UNCHANGED. Enter VR comes about 7 s later.

| | walk 1, 005d3e6c | walk 2, 005d3e6c | same-host 4597b1e3 (third) |
|---|---|---|---|
| built code hash | 8c67bf81f52b | 8c67bf81f52b | 4affab8457df |
| steps passed | 25/25 | 25/25 | 25/25 |
| set-backs / page errors | 0 / 0 | 0 / 0 | 0 / 0 |
| torches lit | 16/16 | 16/16 | 16/16 |
| game ticks | 17,579 | 17,539 | 17,531 |
| Enter VR allowed at (s) | 35.7 | 36.2 | 28.9 |
| session started at (s) | 36.7 | 37.2 | 29.8 |
| in session (s) | 203.4 | 212.2 | 209.6 |
| programs linked before / after the session start | 192 / 262 | 192 / 263 | 151 / 273 |
| shader programs alive at entry / end | 191 / 453 | 191 / 454 | 150 / 423 |
| worst frame (ms) and where | 424, the last tick (escape_canyon_mouth, as the session ends); before that 400, Gallery at gallery_approaching, inside the software headset's frame hand-off | 446, the last tick; before that 386, Gallery at gallery_approaching, inside the hand-off | 721, Hall of Pillars at pillars_mirrors_aligned, bowl and iron holder linked in the frame, 635 ms in GL calls (630 ms in one) |
| median frame (ms) | 18.0 | 18.7 | 18.9 |
| frames over 100 / 250 / 1,000 ms | 187 / 10 / 0 of 7,228 | 236 / 13 / 0 of 7,260 | 213 / 14 / 0 of 7,275 |
| sum of the frames over 250 ms (ms) | 3,120 | 4,100 | 4,830 |
| texture peak (probe ESTIMATE) | 617 textures, 578.1 MiB | 620, 579.1 MiB | 620, 579.1 MiB |
| whole-GPU peak (nvidia-smi, MiB) | 956 | 1,098 | 1,102 |
| frames over 250 ms by place | Camp 2, Tomb Front 3, Hall of Pillars 1, Gallery way in 1, Gallery after the scorpion 1, Gallery escape start 1, last tick 1 | Camp 2, Tomb Front 4, Gallery way in 4, Gallery after the scorpion 1, Gallery escape start 1, last tick 1 | Camp 2, Tomb Front 3, Hall of Pillars 3, Key Room 2, Gallery after the scorpion 1, Gallery escape start 2, last tick 1 |

Largest frame at each place the Lead named (ms), 005d3e6c walk 1 | walk 2 | 4597b1e3:

| place (game step) | walk 1, 005d3e6c | walk 2, 005d3e6c | same-host 4597b1e3 |
|---|---|---|---|
| Hall of Pillars, mirrors aligned (pillars_mirrors_aligned) | 251, hand-off, no GL call, no bowl or holder link | 248, same | 721, GL 630, bowl and holder link in it; then 277 and 278 |
| Key Room entry (keyroom_entry) | 85 | 89 | 310, then 213 |
| Key Room trap active (keyroom_trap_active) | 114 | 90 | 367 |
| Gallery way in (gallery_entry) | 249 and 237 | 339 and 279 (the 279 has one GL call of 251 ms, explorer_cuff_leather_pbr linked in it) | 80 |
| Gallery way in (gallery_approaching) | 400 | 386 and 307 | 208 |
| after the scorpion is defeated (gallery_scorpion_defeated) | 370 | 363 | 362 |
| Burial entry (burial_entry) | 107 | 113 | 109 |
| Burial lit (burial_lit) | 164 | 165 | 162 |
| Burial unlocked / lid open | 88 / 97 | 114 / 112 | 100 / 92 |
| escape start in the Burial chamber (escape_burial_start / run) | 160 / 168 | 173 / 186 | 162 / 159 |
| escape start in the Gallery (escape_gallery_start) | 313 | 338 | 313 and 258 |

The three morning fixes, in same-call terms:

1. Hall of Pillars (the Lead's "Pillars boot-proxy be6085ac"): GONE. No bowl or holder program links in the session at mirrors aligned on the tip, and no GL call stands under the frame there. The two exact programs that used to link there (bowl fragment fpeum53, 89,774 chars; holder fragment fm71vw1, 89,450 chars) now link behind the loading screen in both walks (9 bowl and holder programs before the session, 6 on 4597b1e3). What is left at that step is one hand-off frame of 251 | 248 ms; 4597b1e3 has 721, 277 and 278 ms there.

2. After the scorpion is defeated (45b3ec6e): UNCHANGED. One frame in each run: 370 | 363 ms on the tip against 362 ms on 4597b1e3, all inside the hand-off, with no program linked in the frame. In all three runs the same 6 programs link within 1 s of it (burial_mummy_necklaces_pbr, burial_dried_flower_garlands_mat, burial_mask_mat, two MeshBasicMaterial, one ShaderMaterial). No burst in any run.

3. Burial pre-warm (3ba88ac1, written for the Key Room frames): the Key Room frames are GONE at the Key Room: entry 85 | 89 ms against 310 ms, trap active 114 | 90 ms against 367 ms. BUT the Gallery way in now has frames it does not have on 4597b1e3: gallery_entry 249 and 237 | 339 and 279 ms against 80 ms, and gallery_approaching 400 | 386 and 307 ms against 208 ms. On the tip the three explorer hand programs (explorer_cuff_canvas_pbr, explorer_cuff_leather_pbr, explorer_hands_mpfb_pbr) link at gallery_entry; on 4597b1e3 they link at keyroom_entry. STATED: by this measure part of the Key Room stall has MOVED to the Gallery way in (the Key Room exit slab of Order 256 now keeps the Gallery out of sight until the trap is unlocked), not vanished. The Burial hand-off itself is UNCHANGED and was already short: no frame over 250 ms in the Burial chamber in any run (largest 164 | 165 | 162 ms at burial_lit).

Cost of the pre-warming: Enter VR is allowed at 35.7 | 36.2 s on the tip against 28.9 s on 4597b1e3 on the same host, 6.8 | 7.3 s later, with 192 programs linked before the session against 151. 4597b1e3 ran third (an order effect is not ruled out), but the two tip walks agree within 0.5 s and the tip links 41 more programs before the session; STATED: the delay belongs to the tip.

Frames over 250 ms: 10 of 7,228 | 13 of 7,260 on the tip against 14 of 7,275 on 4597b1e3; 3.1 | 4.1 s against 4.8 s; none over 1,000 ms. Frames over 100 ms: 187 | 236 against 213 (no gain shown).

Other frames, in all three runs alike: Camp (253 to 427 ms; five of the six mostly game code while files arrive) and Tomb Front (255 to 306 ms, inside the hand-off) early in the session; escape start in the Gallery 313 | 338 | 313 ms.

Console: 2 warnings in each run (glGenerateMipmap once; "Can't change size while VR device is presenting" once at the end); 0 errors.

"Emulator" in the last column = time inside the software headset's frame hand-off (STATED reading: it waits there for GPU work such as texture uploads and shader builds). Session second = seconds since the session started. "last tick" = the frame at the last game tick, as the session ends.

## walk 1, 005d3e6c: 10 frames over 250 ms of 7228 presenting frames

| # | session s | room | step (game tick) | frame ms | textures alive: 1 s before / frame before / this frame / 1 s after | texture MiB est.: 1 s before / at frame / 1 s after | shader programs alive: 1 s before -> 1 s after (linked within 1 s; in this frame) | responses finishing within 1 s (count, MiB, largest) | long task under the frame |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 9.2 | 1 Dig Camp | camp_tools_taken (439) | 269 | 191 / 198 / 198 / 204 | 193.5 / 198.4 / 199.5 | 217 -> 224 (7; 0) | 54, 5.56 MiB, mechanisms/standing_brazier.glb, mechanisms/keyroom_gears.glb | 264 ms, mostly game code (emulator 14.9, GL 0, game code 241.1, GC 6.5); top ls in keyroom-DKcJBgJ1.js 75.5 ms |
| 2 | 17.3 | 1 Dig Camp | camp_torch_lit (1218) | 253 | 261 / 270 / 270 / 283 | 222.8 / 224.2 / 229.2 | 242 -> 249 (7; 0) | 0, 0.0 MiB | 252 ms, mostly emulator (emulator 244.8, GL 0, game code 7, GC 0) |
| 3 | 18.5 | 2 Tomb Front | front_canyon_entry (1809) | 306 | 270 / 283 / 283 / 300 | 224.2 / 229.2 / 238.9 | 244 -> 251 (7; 0) | 0, 0.0 MiB | 305 ms, mostly emulator (emulator 297.2, GL 0, game code 7.7, GC 0) |
| 4 | 21.1 | 2 Tomb Front | front_canyon_entry (1809) | 267 | 302 / 318 / 318 / 323 | 240.3 / 259.6 / 264.9 | 254 -> 261 (7; 0) | 0, 0.0 MiB | 262 ms, mostly emulator (emulator 254.6, GL 0.2, game code 6.8, GC 0) |
| 5 | 24.7 | 2 Tomb Front | front_door_open (2366) | 267 | 335 / 342 / 342 / 353 | 299 / 307.5 / 328.8 | 265 -> 275 (10; 0) | 0, 0.0 MiB | 266 ms, mostly emulator (emulator 253.9, GL 0.9, game code 10.9, GC 0) |
| 6 | 57.9 | 4 Hall of Pillars | pillars_mirrors_aligned (5817) | 251 | 474 / 491 / 491 / 493 | 446.5 / 469.7 / 470 | 334 -> 338 (4; 0) | 1, 0.07 MiB, chamber/burial_floor_rubble.glb | 250 ms, mostly emulator (emulator 236.2, GL 0.3, game code 12.6, GC 0) |
| 7 | 90.9 | 7 Gallery of Kings | gallery_approaching (8236) | 400 | 606 / 606 / 606 / 606 | 570.4 / 570.4 / 570.4 | 379 -> 381 (2; 0) | 0, 0.0 MiB | 352 ms, mostly emulator (emulator 336.2, GL 0.3, game code 15, GC 0) |
| 8 | 152.8 | 7 Gallery of Kings | gallery_scorpion_defeated (13451) | 370 | 606 / 607 / 607 / 610 | 570.4 / 572.4 / 573.1 | 429 -> 435 (6; 0) | 0, 0.0 MiB | 367 ms, mostly emulator (emulator 354.8, GL 0.2, game code 11.7, GC 0) |
| 9 | 167.2 | 7 Gallery of Kings | escape_gallery_start (14634) | 313 | 613 / 613 / 613 / 613 | 573.4 / 573.4 / 573.4 | 436 -> 438 (2; 0) | 0, 0.0 MiB | 240 ms, mostly emulator (emulator 218.6, GL 0.5, game code 20.2, GC 0) |
| 10 | 203.3 | 1 Dig Camp | escape_canyon_mouth (17579) | 424 | 581 / 581 / 581 / 581 | 544.7 / 544.7 / 544.7 | 453 -> 453 (0; 0) | 0, 0.0 MiB | none recorded |

## walk 2, 005d3e6c: 13 frames over 250 ms of 7260 presenting frames

| # | session s | room | step (game tick) | frame ms | textures alive: 1 s before / frame before / this frame / 1 s after | texture MiB est.: 1 s before / at frame / 1 s after | shader programs alive: 1 s before -> 1 s after (linked within 1 s; in this frame) | responses finishing within 1 s (count, MiB, largest) | long task under the frame |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 7.4 | 1 Dig Camp | camp_arrival (327) | 254 | 177 / 186 / 186 / 192 | 158.8 / 181.5 / 196.5 | 213 -> 218 (5; 1: pillars_far_door_slab_baked / MeshStandardMa) | 15, 1.61 MiB, bridge_keyroom/metal_albedo.ktx2, bridge_keyroom/metal_normal.ktx2 | 238 ms, mostly game code (emulator 2.2, GL 0, game code 228.7, GC 6); top Po in bridge-D8zgNSfJ.js 28 ms |
| 2 | 9.4 | 1 Dig Camp | camp_tools_taken (439) | 280 | 192 / 198 / 198 / 212 | 196.5 / 198.4 / 203.5 | 218 -> 227 (9; 0) | 54, 5.56 MiB, mechanisms/standing_brazier.glb, mechanisms/keyroom_gears.glb | 269 ms, mostly game code (emulator 17.4, GL 0, game code 236, GC 5.3); top ls in keyroom-DKcJBgJ1.js 60.1 ms |
| 3 | 18.5 | 2 Tomb Front | front_canyon_entry (1809) | 306 | 270 / 283 / 283 / 300 | 224.2 / 228.9 / 238.9 | 244 -> 251 (7; 0) | 0, 0.0 MiB | 305 ms, mostly emulator (emulator 295.3, GL 0.2, game code 9, GC 0) |
| 4 | 21.2 | 2 Tomb Front | front_canyon_entry (1809) | 274 | 302 / 318 / 318 / 323 | 240.3 / 259.4 / 264.9 | 254 -> 261 (7; 0) | 0, 0.0 MiB | 269 ms, mostly emulator (emulator 260.2, GL 0, game code 8.5, GC 0) |
| 5 | 24.8 | 2 Tomb Front | front_door_seal (1912) | 269 | 336 / 342 / 342 / 351 | 298.3 / 307.5 / 328.8 | 266 -> 274 (8; 0) | 0, 0.0 MiB | 268 ms, mostly emulator (emulator 248.8, GL 0.3, game code 18.7, GC 0) |
| 6 | 28.5 | 2 Tomb Front | front_door_open (2366) | 258 | 353 / 362 / 362 / 362 | 328.8 / 348.7 / 348.7 | 277 -> 279 (2; 0) | 8, 0.43 MiB, air/lit_air_mote_cards.glb, assets/scorpion-DNLAolu4.js | 257 ms, mostly emulator (emulator 244.3, GL 0.6, game code 11.6, GC 0) |
| 7 | 89.9 | 7 Gallery of Kings | gallery_entry (7969) | 279 | 606 / 609 / 609 / 609 | 571 / 571 / 571 | 376 -> 380 (4; 1: explorer_cuff_leather_pbr / MeshStandardMate) | 0, 0.0 MiB | 251 ms, mostly GL call (emulator 0, GL 250.9, game code 0, GC 0); top C.<computed> in  250.9 ms |
| 8 | 90.7 | 7 Gallery of Kings | gallery_entry (7969) | 339 | 609 / 609 / 609 / 609 | 571 / 571 / 571 | 378 -> 381 (3; 0) | 0, 0.0 MiB | 338 ms, mostly emulator (emulator 322.2, GL 0, game code 15.5, GC 0) |
| 9 | 92.1 | 7 Gallery of Kings | gallery_approaching (8236) | 307 | 609 / 609 / 609 / 609 | 571 / 571 / 571 | 380 -> 382 (2; 0) | 0, 0.0 MiB | 306 ms, mostly emulator (emulator 290.1, GL 0.5, game code 15, GC 0) |
| 10 | 107.5 | 7 Gallery of Kings | gallery_approaching (9579) | 386 | 609 / 609 / 609 / 609 | 571 / 571 / 571 | 406 -> 412 (6; 0) | 0, 0.0 MiB | 332 ms, mostly emulator (emulator 320.2, GL 0.2, game code 11.1, GC 0) |
| 11 | 157.4 | 7 Gallery of Kings | gallery_scorpion_defeated (13411) | 363 | 609 / 610 / 610 / 610 | 571 / 573.4 / 574.1 | 430 -> 433 (6; 0) | 0, 0.0 MiB | 361 ms, mostly emulator (emulator 348.3, GL 0.3, game code 11.8, GC 0) |
| 12 | 172.7 | 7 Gallery of Kings | escape_gallery_start (14594) | 338 | 616 / 616 / 616 / 616 | 574.4 / 574.4 / 574.4 | 437 -> 439 (2; 0) | 0, 0.0 MiB | 257 ms, mostly emulator (emulator 230.1, GL 0.3, game code 25.7, GC 0) |
| 13 | 212.1 | 1 Dig Camp | escape_canyon_mouth (17539) | 446 | 584 / 584 / 584 / 584 | 545.7 / 545.7 / 545.7 | 454 -> 454 (0; 0) | 0, 0.0 MiB | none recorded |

## same-host 4597b1e3 (ran third): 14 frames over 250 ms of 7275 presenting frames

| # | session s | room | step (game tick) | frame ms | textures alive: 1 s before / frame before / this frame / 1 s after | texture MiB est.: 1 s before / at frame / 1 s after | shader programs alive: 1 s before -> 1 s after (linked within 1 s; in this frame) | responses finishing within 1 s (count, MiB, largest) | long task under the frame |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 7.4 | 1 Dig Camp | camp_arrival (327) | 263 | 177 / 186 / 186 / 192 | 158.8 / 181.5 / 196.5 | 172 -> 178 (6; 1: pillars_far_door_slab_baked / MeshStandardMa) | 15, 1.61 MiB, bridge_keyroom/metal_albedo.ktx2, bridge_keyroom/metal_normal.ktx2 | 244 ms, mostly game code (emulator 2.6, GL 0, game code 234.2, GC 6.3); top Po in bridge-D8zgNSfJ.js 29 ms |
| 2 | 9.6 | 1 Dig Camp | camp_tools_taken (439) | 427 | 192 / 198 / 198 / 208 | 196.5 / 196.9 / 202.1 | 177 -> 186 (9; 0) | 54, 5.56 MiB, mechanisms/standing_brazier.glb, mechanisms/keyroom_gears.glb | 414 ms, mostly game code (emulator 156.7, GL 0, game code 239.4, GC 6.1); top ls in keyroom-DKcJBgJ1.js 81.5 ms |
| 3 | 18.7 | 2 Tomb Front | front_canyon_entry (1801) | 294 | 270 / 283 / 283 / 299 | 224.2 / 229.2 / 238.6 | 204 -> 211 (7; 0) | 0, 0.0 MiB | 293 ms, mostly emulator (emulator 284.6, GL 0.2, game code 7.1, GC 0) |
| 4 | 21.3 | 2 Tomb Front | front_canyon_entry (1801) | 267 | 302 / 318 / 318 / 323 | 240.3 / 254.7 / 264.9 | 214 -> 220 (6; 0) | 0, 0.0 MiB | 266 ms, mostly emulator (emulator 256.7, GL 0.6, game code 8.1, GC 0) |
| 5 | 24.9 | 2 Tomb Front | front_door_seal (1912) | 255 | 336 / 342 / 342 / 353 | 298.3 / 307.5 / 328.8 | 226 -> 235 (9; 0) | 0, 0.0 MiB | 254 ms, mostly emulator (emulator 243, GL 0.3, game code 10.4, GC 0) |
| 6 | 58.7 | 4 Hall of Pillars | pillars_mirrors_aligned (5817) | 721 | 481 / 494 / 511 / 531 | 451.8 / 482.9 / 516.8 | 295 -> 301 (6; 2: tomb_prop_offering_bowl_pbr / MeshStandardMa, hands_forged_iron_holder_glb / MeshStandardM) | 0, 0.0 MiB | 713 ms, mostly GL call (emulator 12.9, GL 634.7, game code 63.7, GC 0); top C.<computed> in  629.7 ms |
| 7 | 59.4 | 4 Hall of Pillars | pillars_mirrors_aligned (5817) | 277 | 494 / 522 / 524 / 543 | 470.9 / 516.8 / 520.6 | 297 -> 302 (4; 0) | 0, 0.0 MiB | 276 ms, mostly emulator (emulator 248.6, GL 1.3, game code 25.2, GC 0.8) |
| 8 | 60.7 | 4 Hall of Pillars | pillars_mirrors_aligned (5817) | 278 | 524 / 543 / 543 / 549 | 516.8 / 520.6 / 528.9 | 300 -> 305 (5; 0) | 0, 0.0 MiB | 278 ms, mostly emulator (emulator 262.1, GL 0.7, game code 13.7, GC 0) |
| 9 | 85.6 | 6 Key Room | keyroom_entry (7398) | 310 | 604 / 606 / 606 / 606 | 563.7 / 568.3 / 568.3 | 345 -> 348 (3; 0) | 0, 0.0 MiB | 266 ms, mostly emulator (emulator 251, GL 0.5, game code 14.3, GC 0) |
| 10 | 87.9 | 6 Key Room | keyroom_trap_active (7544) | 367 | 606 / 607 / 607 / 608 | 568.3 / 569.6 / 570.8 | 348 -> 348 (0; 0) | 0, 0.0 MiB | 322 ms, mostly emulator (emulator 301.6, GL 0.5, game code 19.4, GC 0) |
| 11 | 158.2 | 7 Gallery of Kings | gallery_scorpion_defeated (13403) | 362 | 609 / 610 / 610 / 613 | 572.4 / 573.4 / 574.1 | 399 -> 405 (6; 0) | 0, 0.0 MiB | 359 ms, mostly emulator (emulator 349.8, GL 0, game code 8.4, GC 0) |
| 12 | 171.6 | 7 Gallery of Kings | escape_gallery_start (14586) | 258 | 616 / 616 / 616 / 616 | 574.4 / 574.4 / 574.4 | 405 -> 407 (2; 0) | 0, 0.0 MiB | 256 ms, mostly emulator (emulator 232.9, GL 0, game code 22.8, GC 0) |
| 13 | 172.5 | 7 Gallery of Kings | escape_gallery_start (14586) | 313 | 616 / 616 / 616 / 616 | 574.4 / 574.4 / 574.4 | 406 -> 407 (2; 0) | 0, 0.0 MiB | 235 ms, mostly emulator (emulator 210.7, GL 1.1, game code 22.6, GC 0.2) |
| 14 | 209.5 | 1 Dig Camp | escape_canyon_mouth (17531) | 437 | 584 / 584 / 584 / 584 | 545.7 / 545.7 / 545.7 | 423 -> 423 (0; 0) | 0, 0.0 MiB | none recorded |
