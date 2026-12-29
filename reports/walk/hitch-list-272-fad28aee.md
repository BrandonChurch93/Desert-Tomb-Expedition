# Order 272 walk: join/candidate-175-batch @ fad28aee6745 (two walks) and 005d3e6c242b, all on ONE host

Written 8:45 AM MST Dec 29 by the GPU helper (job 494xa). Software headset session on a cloud T4 (headset emulator in a headless browser, 1280x720 window), CONTROLLERS walk, same script and settings as MAIL 266 and MAIL 270. No real headset, not a physical Quest; real Quest 3 UNKNOWN. All figures MEASURED by me unless marked. No paid sound call.

One call (fc-01MB16X4MCMS6MPSSMVZNNZS1B, exit 0 in all three runs, host 352 GB, sent 8:32:47 AM, ended 8:43:42 AM, app stopped). Order of the runs in the call: fad28aee, fad28aee again, then 005d3e6c once and third (STATED: an order effect cannot be ruled out). Read the tip only against the 005d3e6c column of THIS call, not against the figures of MAIL 270.

fad28aee674556db68da58c3c1f95e8f8aea6c40 was the newest commit of origin/join/candidate-175-batch when the call was sent (checked 8:32 AM). It is f5e4a83c plus 89aa0c251 ("Order 271: restore linear-fog boot pass for Burial dais rim and mummy proxies"); one file differs from f5e4a83c (src/core/engine.ts).

VERDICT: the tip passes both walks, and both frames reported in MAIL 270 are GONE: no long frame at the Hall of Pillars mirrors and none at the Burial lid. The bowl (fpeum53), the iron holder (fm71vw1) and burial_mummy_mat (f46kbd5) link behind the loading screen again in both walks. Enter VR stays 3 to 5 s earlier than on 005d3e6c. One thing to know: each of the three runs of this call has one frame of 750 to 910 ms that sits wholly inside the software headset's frame hand-off, with no GL call time and no program link in it, at a different place each time. Its cause is UNKNOWN.

In the line order of Order 272, fad28aee walk 1 | walk 2 | same-host 005d3e6c (third):

| | walk 1, fad28aee | walk 2, fad28aee | same-host 005d3e6c (third) |
|---|---|---|---|
| Hall of Pillars, mirrors aligned, largest frame (ms) | 228, no bowl or holder link | 239, no bowl or holder link | 210, no bowl or holder link |
| Burial lid open, largest frame (ms) | 65 | 81 | 786, inside the hand-off, GL 0, no link (see finding 7) |
| Enter VR allowed at (s) | 24.8 | 22.7 | 27.6 |
| programs linked before / after the session start | 157 / 239 | 157 / 238 | 192 / 263 |
| Gallery way in, gallery_entry (ms) | 63 | 77 | 242 |
| Gallery way in, gallery_approaching (ms) | 150 | 157 | 320 |
| after the scorpion is defeated (ms) | 263, inside the hand-off, no link | 195 | 310 |
| frames over 100 / 250 / 1,000 ms | 125 / 3 / 0 of 7,038 | 123 / 2 / 0 of 6,991 | 148 / 9 / 0 of 7,058 |
| sum of the frames over 250 ms (ms) | 1,312 | 1,216 | 3,934 |
| frames over 250 ms by place | Gallery after the scorpion 1 (263), Burial entry 1 (752), last tick 1 (297) | Gallery scorpion fight 1 (913), last tick 1 (303) | Camp 2 (642, 409), Tomb Front 2 (255, 656), Gallery way in 1 (320), after the scorpion 1 (310), Burial lid open 1 (786), escape Gallery start 1 (254), last tick 1 (304) |
| worst frame (ms) and where | 752, Burial at burial_entry, inside the hand-off, GL 0, no link | 913, Gallery at gallery_scorpion_fight, inside the hand-off, GL 0, no link | 786, Burial at burial_lid_open, inside the hand-off, GL 0, no link |
| Blade Bridge hand-off, largest frame (ms) | 227 (bridge_lit); none over 250 | 236 (bridge_lit); none over 250 | 194 (bridge_lit); none over 250 |
| last tick (ms) | 297 | 303 | 304 |
| steps passed | 25/25 | 25/25 | 25/25 |
| set-backs / page errors | 0 / 0 | 0 / 0 | 0 / 0 |
| torches lit | 16/16 | 16/16 | 16/16 |
| game ticks | 17,627 | 17,739 | 17,771 |
| session started at (s) | 25.5 | 23.3 | 28.3 |
| in session (s) | 172.5 | 166.6 | 176.1 |
| shader programs alive at entry / end | 156 / 395 | 156 / 394 | 191 / 454 |
| median frame (ms) | 16.8 | 16.8 | 16.9 |
| texture peak (probe ESTIMATE) | 617 textures, 578.1 MiB | 617, 578.1 MiB | 621, 579.2 MiB |
| whole-GPU peak (nvidia-smi, MiB) | 932 | 1,030 | 974 |
| built code hash | 2784a4106a93 | 2784a4106a93 | 8c67bf81f52b |

Largest frame at each named place (ms):

| place (game step) | walk 1, fad28aee | walk 2, fad28aee | same-host 005d3e6c |
|---|---|---|---|
| Hall of Pillars, mirrors aligned (pillars_mirrors_aligned) | 228 | 239 | 210 |
| Blade Bridge lit (bridge_lit) | 227 | 236 | 194 |
| Key Room entry (keyroom_entry) | 61 | 77 | 51 |
| Key Room trap active (keyroom_trap_active) | 87 | 66 | 70 |
| Gallery way in (gallery_entry) | 63 | 77 | 242 |
| Gallery way in (gallery_approaching) | 150 | 157 | 320 |
| scorpion fight (gallery_scorpion_fight) | 165 | 913, then 235 | 140 |
| after the scorpion is defeated (gallery_scorpion_defeated) | 263, then 159 | 195 | 310 |
| Burial entry (burial_entry) | 752, then 81 | 62 | 69 |
| Burial lit (burial_lit) | 138 | 123 | 125 |
| Burial unlocked (burial_unlocked) | 76 | 64 | 89 |
| Burial lid open (burial_lid_open) | 65 | 81 | 786, then 134 |
| escape start in the Burial chamber (escape_burial_start / run) | 107 / 100 | 110 / 87 | 108 / 127 |
| escape start in the Gallery (escape_gallery_start) | 82 | 100 | 254 |

Findings, in same-call terms:

1. Hall of Pillars, mirrors aligned: GONE. 228 | 239 ms on the tip, 210 ms on 005d3e6c; no frame over 250 ms there in any run. The bowl (vertex v3b28t3, fragment fpeum53) and the iron holder (v1g62rpg, fm71vw1) link before the session starts in both tip walks, as on 005d3e6c. Neither links in the session.

2. Burial lid open: GONE on the tip. 65 | 81 ms. burial_mummy_mat (v213mrc, f46kbd5) links before the session starts in both tip walks and not in the session. The 786 ms in the 005d3e6c column is NOT the frame of MAIL 270: it has no GL call time and no program link (finding 7).

3. Enter VR: 24.8 | 22.7 s on the tip against 27.6 s on 005d3e6c, 2.8 | 4.9 s EARLIER. The tip links 157 programs before the session starts (a count, not a timing: 153 on f5e4a83c in MAIL 270, so the fix adds 4 programs), 005d3e6c 192. The two tip walks differ by 2.1 s here; in MAIL 270 they agreed to 0.1 s.

4. Gallery way in: still GONE. gallery_entry 63 | 77 ms against 242 ms; gallery_approaching 150 | 157 ms against 320 ms. The three explorer hand programs link in the session at gallery_entry on 005d3e6c and do not link in the session on the tip.

5. After the scorpion is defeated: 263 | 195 ms on the tip against 310 ms on 005d3e6c. Walk 1 is 13 ms over the 250 ms line, inside the hand-off, with no program linked in the frame or within 1 s of it. STATED: smaller than on 005d3e6c in both walks, but not under 250 ms every time.

6. Frames over 250 ms: 3 of 7,038 | 2 of 6,991 on the tip against 9 of 7,058 on 005d3e6c; 1.3 | 1.2 s against 3.9 s; none over 1,000 ms. Frames over 100 ms: 125 | 123 against 148.

7. One long hand-off frame in every run, at a different place: 752 ms at burial_entry (tip walk 1), 913 ms at gallery_scorpion_fight (tip walk 2), 786 ms at burial_lid_open (005d3e6c), and on 005d3e6c also 642 ms at Camp and 656 ms at Tomb Front in the first 20 s. Each is wholly inside the software headset's frame hand-off (741 | 904 | 778 ms of it), with 0 ms in GL calls, no program link in the frame and no garbage collection. The tip walk 1 frame has one texture of about 4 MiB (probe ESTIMATE) arriving; the tip walk 2 frame has none. None of them repeats at the same place in the other runs. STATED for context only: the call of MAIL 270, on another host, had no hand-off frame over 310 ms on either tree. Cause UNKNOWN. STATED: because the place moves from run to run and 005d3e6c shows the same thing, I do not read it as an effect of the Order 271 change; a noisier host is one possible reading, and a rerun on another host would test it.

8. Blade Bridge hand-off: no frame over 250 ms in any run (largest 227 | 236 | 194 ms at bridge_lit).

9. Last tick: 297 | 303 | 304 ms, the frame at the last game tick as the session ends; over 250 ms in all three runs.

10. What the tip still leaves out of the loading screen against 005d3e6c: 35 program texts (39 in MAIL 270; bowl, holder, mummy and tomb_prop_canopic_jar_pbr are back). By material name: burial_bronze 3, burial_gold 3, burial_granite 3, burial_star 3, burial_stone 3, burial_trim 3, escape_desert_sand_cone 3, escape_fallen_statue_shards 3, escape_foreground_flagstones 3, escape_king_hollow_interior 2, escape_mouth_rock 3, escape_s13a_rock 3. Five of them link later in the session in both tip walks (burial_gold, burial_granite, burial_stone, burial_trim, burial_bronze), in frames of at most 26 | 45 ms; the other 30 never link in either tip walk.

Console: 2 warnings in each run (glGenerateMipmap once; "Can't change size while VR device is presenting" once at the end); 0 errors.

"Emulator" in the last column = time inside the software headset's frame hand-off (STATED reading: it waits there for GPU work such as texture uploads and shader builds). Session second = seconds since the session started. "last tick" = the frame at the last game tick, as the session ends.

## walk 1, fad28aee: 3 frames over 250 ms of 7038 presenting frames

| # | session s | room | step (game tick) | frame ms | textures alive: 1 s before / frame before / this frame / 1 s after | texture MiB est.: 1 s before / at frame / 1 s after | shader programs alive: 1 s before -> 1 s after (linked within 1 s; in this frame) | responses finishing within 1 s (count, MiB, largest) | long task under the frame |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 127.3 | 7 Gallery of Kings | gallery_scorpion_defeated (13499) | 263 | 608 / 608 / 608 / 608 | 568.6 / 568.6 / 568.6 | 391 -> 391 (0; 0) | 0, 0.0 MiB | 262 ms, mostly emulator (emulator 244.9, GL 0.3, game code 16.7, GC 0) |
| 2 | 132.3 | 8 Burial Chamber | burial_entry (13515) | 752 | 608 / 609 / 609 / 612 | 568.6 / 572.6 / 573.2 | 391 -> 394 (3; 0) | 0, 0.0 MiB | 751 ms, mostly emulator (emulator 740.9, GL 0, game code 9.9, GC 0) |
| 3 | 172.4 | 1 Dig Camp | escape_canyon_mouth (17627) | 297 | 580 / 581 / 581 / 581 | 568.3 / 544.7 / 544.7 | 395 -> 395 (0; 0) | 0, 0.0 MiB | none recorded |

## walk 2, fad28aee: 2 frames over 250 ms of 6991 presenting frames

| # | session s | room | step (game tick) | frame ms | textures alive: 1 s before / frame before / this frame / 1 s after | texture MiB est.: 1 s before / at frame / 1 s after | shader programs alive: 1 s before -> 1 s after (linked within 1 s; in this frame) | responses finishing within 1 s (count, MiB, largest) | long task under the frame |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 106.9 | 7 Gallery of Kings | gallery_scorpion_fight (11513) | 913 | 608 / 608 / 608 / 608 | 568.6 / 568.6 / 568.6 | 373 -> 377 (4; 0) | 0, 0.0 MiB | 911 ms, mostly emulator (emulator 904.3, GL 0, game code 6.3, GC 0) |
| 2 | 166.5 | 1 Dig Camp | escape_canyon_mouth (17739) | 303 | 580 / 581 / 581 / 581 | 568.3 / 544.7 / 544.7 | 394 -> 394 (0; 0) | 0, 0.0 MiB | none recorded |

## same-host 005d3e6c (ran third): 9 frames over 250 ms of 7058 presenting frames

| # | session s | room | step (game tick) | frame ms | textures alive: 1 s before / frame before / this frame / 1 s after | texture MiB est.: 1 s before / at frame / 1 s after | shader programs alive: 1 s before -> 1 s after (linked within 1 s; in this frame) | responses finishing within 1 s (count, MiB, largest) | long task under the frame |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 9.5 | 1 Dig Camp | camp_torch_lit (1214) | 642 | 198 / 208 / 209 / 221 | 198.4 / 202.1 / 205.8 | 220 -> 229 (8; 1: pillars_far_door_surround_mat / MeshStandard) | 4, 0.12 MiB, keyroom/exit_slab_normal.webp, keyroom/exit_slab_albedo.webp | 641 ms, mostly emulator (emulator 634.2, GL 0, game code 6.5, GC 0) |
| 2 | 15.5 | 1 Dig Camp | camp_torch_lit (1214) | 409 | 259 / 270 / 270 / 283 | 222.3 / 224.2 / 229.2 | 241 -> 249 (8; 0) | 0, 0.0 MiB | 404 ms, mostly emulator (emulator 398.6, GL 0, game code 5.2, GC 0) |
| 3 | 16.5 | 2 Tomb Front | front_canyon_entry (1805) | 255 | 270 / 283 / 283 / 301 | 224.2 / 229.2 / 240.3 | 244 -> 253 (9; 0) | 0, 0.0 MiB | 254 ms, mostly emulator (emulator 244.8, GL 0, game code 8.7, GC 0) |
| 4 | 19.4 | 2 Tomb Front | front_canyon_entry (1805) | 656 | 302 / 318 / 318 / 323 | 240.3 / 254.7 / 278.3 | 254 -> 260 (6; 0) | 0, 0.0 MiB | 654 ms, mostly emulator (emulator 635.6, GL 0.2, game code 15.9, GC 0) |
| 5 | 79.3 | 7 Gallery of Kings | gallery_approaching (8236) | 320 | 610 / 610 / 610 / 610 | 569.6 / 569.6 / 569.6 | 379 -> 381 (2; 0) | 0, 0.0 MiB | 319 ms, mostly emulator (emulator 305.8, GL 0, game code 13, GC 0) |
| 6 | 132.4 | 7 Gallery of Kings | gallery_scorpion_defeated (13643) | 310 | 610 / 611 / 611 / 614 | 569.6 / 573.5 / 574.2 | 430 -> 436 (6; 0) | 0, 0.0 MiB | 308 ms, mostly emulator (emulator 300.4, GL 0.3, game code 6.9, GC 0) |
| 7 | 138.9 | 8 Burial Chamber | burial_lid_open (14415) | 786 | 616 / 620 / 620 / 620 | 577.3 / 577.6 / 577.6 | 436 -> 436 (0; 0) | 0, 0.0 MiB | 786 ms, mostly emulator (emulator 777.9, GL 0, game code 7.8, GC 0) |
| 8 | 145.0 | 7 Gallery of Kings | escape_gallery_start (14826) | 254 | 617 / 617 / 617 / 617 | 574.6 / 574.6 / 574.6 | 437 -> 439 (2; 0) | 0, 0.0 MiB | 203 ms, mostly emulator (emulator 185.8, GL 0.5, game code 16.5, GC 0) |
| 9 | 176.0 | 1 Dig Camp | escape_canyon_mouth (17771) | 304 | 584 / 585 / 585 / 585 | 545.8 / 545.8 / 545.8 | 454 -> 454 (0; 0) | 0, 0.0 MiB | none recorded |
