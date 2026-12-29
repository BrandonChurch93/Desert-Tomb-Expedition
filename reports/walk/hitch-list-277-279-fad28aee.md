# Orders 277 and 279: is the long hand-off frame the emulator, the GPU reader, the cloud machine or the build?

Written 9:30 AM MT, Dec 29, 2026. Job 494xa, GPU and headset measurer. Measure only: nothing in the game was changed; the changes are in the measuring tools.

**Software headset session (Chromium with the iwer headset emulator, controllers walk script) on a cloud T4. Not a physical Quest. Real Quest 3: UNKNOWN.** No paid sound call. Nothing published. All figures MEASURED unless marked. Tip in every walk: join/candidate-175-batch at fad28aee674556db68da58c3c1f95e8f8aea6c40, code hash 2784a4106a93.

| Call | Sent to ended (MT) | Machine (GPU id; memory figure kB) | Walks |
|---|---|---|---|
| Order 277: fc-01MB19EHC65A4S9FVN4WW6ZX1C | 9:17:14 to 9:24:09 AM | GPU-c894c993-da71-8a04-4ef4-c1e69c2b2145; 352244268 | walk 1: probe changes (a)+(b), emulator frame clear on. Walk 2: the same, frame clear off (read back at the end: frameClearEnabled false). GPU reader on in both. |
| Order 279: fc-01MB19X2Z9HM0TFCXPXTQR9T1H | 9:25:10 to 9:28:53 AM | GPU-0e00fe9e-dd7e-8a7c-a5ef-b35fee9a3ce6; 352244256 | one walk as A1, frame clear on, GPU reader (nvidia-smi) OFF for the whole walk. Probe keeps (a)+(b). |

Each call is its own machine; numbers of one call are not to be set against another.

## Answers

1. **Does the long hand-off frame name getParameter? YES.** 277 walk 1: the 797 ms frame (Gallery of Kings, gallery_scorpion_defeated) is one `getParameter(0xc22 COLOR_CLEAR_VALUE)` call of 783.3 ms; top function C.getParameter 785.1 ms. 279: the 814 ms frame (Blade Bridge, bridge_crossing) is one such call of 768.9 ms.
2. **With the emulator's frame clear off, does it vanish, shrink or move? It does not vanish: the page stops waiting, but the frame still does not come.** 277 walk 2 has no getParameter call over 20 ms (24 calls in the whole walk), and still one frame of 640 ms (Burial Chamber, escape_burial_start): the main thread is idle for 610 ms of it, the callback takes 28 ms, and the GPU reader stops for 640 ms across it. So the read-back is where the page feels the stall, not what makes it.
3. **Is the GPU reader the trigger? NO.** With the reader off (279) the frame is there all the same: 814 ms.
4. **Walk 2 draws correctly.** The Burial Chamber still of walk 2 (frame clear off) shows the same room as walk 1: starred ceiling, sun discs, lid, flames; no black and no smeared frame (attached: burial-277-walk2-clear-off.png, with burial-277-walk1-clear-on.png beside it). 25 of 25 steps, torches 16 of 16.
5. **Where do the long frames belong?** To the cloud machine and measuring kit, as far as these measurements can tell, not to an event in the build: the frame comes at a different place in every walk, on four machines (calls of MAILS 272, 274, 277, 279) while a fifth machine (MAIL 270) showed none in three walks of the same code line, on the old tip 005d3e6c as well, with no link, texture, file, collection or game code in it; a process outside the browser stalls at the same instant; and it stays when the page no longer waits and when the reader is off. What inside the cloud GPU side stalls is UNKNOWN, so it is not proven that the build's load plays no part. Real Quest 3: UNKNOWN.

## Table

| | 277 walk 1 (clear on) | 277 walk 2 (clear off) | 279 (reader off, clear on) |
|---|---|---|---|
| Enter VR allowed (s) | 25.1 | 25.5 | 24.2 |
| Frames over 500 ms | 1: 797 Gallery of Kings, gallery_scorpion_defeated (session s 129.1) | 1: 640 Burial Chamber, escape_burial_start (115.7) | 1: 814 Blade Bridge, bridge_crossing (68.6) |
| Frames over 250 ms: count | 4 of 7,107 | 4 of 6,568 | 7 of 7,067 |
| Frames over 250 ms: seconds | 1.6 | 1.5 | 2.5 |
| Longest frame (ms) | 797 | 640 | 814 |
| Frames over 100 ms | 134 | 83 | 128 |
| Time in the headset session (s) | 176.0 | 142.0 | 173.1 |
| getParameter calls, ms in all, longest | 21,339; 53,707; 783.3 | 24; 35; 17.7 | 21,225; 52,088; 768.9 |
| getParameter calls over 20 ms, by pname | 342: 0xc22 320 (20.4 s), 0xb73 21 (2.0 s), 0xb91 1 (0.2 s) | 0 | 362: 0xc22 345 (20.3 s), 0xb73 10 (1.2 s), 0xb91 7 (0.9 s) |
| Emulator time (onDeviceFrame) on a long frame | yes, the same time as before: the timing wrapper now books it under C.getParameter, which onDeviceFrame calls | no: main thread idle | yes, the same: booked under C.getParameter, called from onDeviceFrame |
| Steps, set-backs, page errors, torches | 25 of 25, 0, 0, 16 of 16 | 25 of 25, 0, 0, 16 of 16 | 25 of 25, 0, 0, 16 of 16 |

pname: 0xc22 COLOR_CLEAR_VALUE, 0xb73 DEPTH_CLEAR_VALUE, 0xb91 STENCIL_CLEAR_VALUE. It is nearly always the first of the three reads that waits.

## Frames over a quarter second: place, length, top function, getParameter inside

277 walk 1 (clear on):

| ms | Place, step (session s) | Top function | getParameter call inside | GPU reader gap |
|---|---|---|---|---|
| 251 | Dig Camp, camp_torch_lit (16.3) | C.getParameter 244.4 ms | 0xc22 238.9 ms | 259 |
| 257 | Gallery of Kings, gallery_scorpion_defeated (124.1) | C.getParameter 247.9 ms | 0xc22 245.6 ms | 306 |
| 797 | Gallery of Kings, gallery_scorpion_defeated (129.1) | C.getParameter 785.1 ms | 0xc22 783.3 ms | 910 |
| 322 | Dig Camp, escape_canyon_mouth, last tick (175.8) | no long task | none over 20 ms | 255 |

277 walk 2 (clear off):

| ms | Place, step (session s) | Top function | getParameter call inside | GPU reader gap |
|---|---|---|---|---|
| 252 | Hall of Pillars, pillars_lit (31.7) | no long task; callback 11.4 ms | none | 480 |
| 262 | Burial Chamber, burial_unlocked (110.9) | no long task; callback 7.6 ms | none | 528 |
| 640 | Burial Chamber, escape_burial_start (115.7) | (idle) 610.3 ms; callback 28 ms | none | 640 |
| 303 | Dig Camp, escape_canyon_mouth, last tick (141.9) | no long task | none | 272 |

279 (reader off, clear on):

| ms | Place, step (session s) | Top function | getParameter call inside |
|---|---|---|---|
| 272 | Dig Camp, camp_arrival (1.8) | C.getParameter 229 ms | 0xc22 228.3 ms |
| 258 | Dig Camp, camp_torch_lit (15.6) | C.getParameter 248.2 ms | 0xc22 243 ms |
| 256 | Tomb Front, front_canyon_entry (17.9) | C.getParameter 249.4 ms | 0xc22 242.3 ms |
| 269 | Blade Bridge, bridge_lit (60.3) | C.getParameter 242.5 ms | 0xc22 229.3 ms |
| 349 | Blade Bridge, bridge_extended (63.5) | C.getParameter 335.8 ms | 0xc22 335.5 ms (1 program links in the frame) |
| 814 | Blade Bridge, bridge_crossing (68.6) | C.getParameter 770.5 ms | 0xc22 768.9 ms |
| 299 | Dig Camp, escape_canyon_mouth, last tick (173.0) | no long task | none |

## What this says about earlier mails

- The frames booked as "emulator, hand-off only" in MAILS 266 to 274 are the page waiting in the emulator's read-back for the GPU side. STATED reading, now MEASURED for the calls above.
- The read-back costs the page 52 to 54 s of waiting per walk on this kit. With it off the same walk spends 34 s less in the headset session and has 83 frames over 100 ms against 134 (one call, one machine). A real headset browser has no such read-back; what a Quest 3 shows instead is UNKNOWN.
- Frames over 250 ms that carry a link or game code (the Hall of Pillars mirrors frame before Order 271, the Burial lid-open frame) were not of this kind and are not touched by this finding.

## Tool changes (measuring tools only, on agent/gpu-headset-measure-494xa)

- probe.mjs: (a) the top sampled function is kept for emulator long tasks too; (b) getParameter is timed on the WebGL context prototypes, every call over 20 ms kept as [page ms, pname, ms].
- hitch_table_242.py: the top function is printed for emulator long tasks too.
- job_run.py: DTE_THEN_NO_FRAME_CLEAR=1 (frame clear off for the second walk only), DTE_THEN_PICS=1 (the second walk's stills come back); the machine line with the GPU id is put on the volume at once.
- over500.py: frames over a limit with the main-thread detail, the getParameter calls and the GPU reader gaps.

## Raw tables (every presenting frame over 250 ms)


## 277 walk 1, fad28aee, emulator frame clear on: 4 frames over 250 ms of 7107 presenting frames

| # | session s | room | step (game tick) | frame ms | textures alive: 1 s before / frame before / this frame / 1 s after | texture MiB est.: 1 s before / at frame / 1 s after | shader programs alive: 1 s before -> 1 s after (linked within 1 s; in this frame) | responses finishing within 1 s (count, MiB, largest) | long task under the frame |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 16.3 | 1 Dig Camp | camp_torch_lit (1212) | 251 | 270 / 283 / 283 / 301 | 224.2 / 229.2 / 240.3 | 210 -> 219 (9; 0) | 0, 0.0 MiB | 250 ms, mostly GL call (emulator 0, GL 244.8, game code 4.9, GC 0); top C.getParameter in  244.4 ms |
| 2 | 124.1 | 7 Gallery of Kings | gallery_scorpion_defeated (12526) | 257 | 615 / 615 / 615 / 615 | 572 / 572 / 572 | 388 -> 390 (2; 0) | 0, 0.0 MiB | 256 ms, mostly GL call (emulator 0.2, GL 247.9, game code 7.7, GC 0); top C.getParameter in  247.9 ms |
| 3 | 129.1 | 7 Gallery of Kings | gallery_scorpion_defeated (13036) | 797 | 615 / 615 / 615 / 615 | 572 / 572 / 572 | 392 -> 392 (0; 0) | 0, 0.0 MiB | 796 ms, mostly GL call (emulator 0, GL 785.8, game code 10, GC 0); top C.getParameter in  785.1 ms |
| 4 | 175.8 | 1 Dig Camp | escape_canyon_mouth (17627) | 322 | 587 / 588 / 588 / 588 | 569.4 / 545.8 / 545.8 | 396 -> 396 (0; 0) | 0, 0.0 MiB | none recorded |

## 277 walk 2, fad28aee, emulator frame clear off: 4 frames over 250 ms of 6568 presenting frames

| # | session s | room | step (game tick) | frame ms | textures alive: 1 s before / frame before / this frame / 1 s after | texture MiB est.: 1 s before / at frame / 1 s after | shader programs alive: 1 s before -> 1 s after (linked within 1 s; in this frame) | responses finishing within 1 s (count, MiB, largest) | long task under the frame |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 31.7 | 4 Hall of Pillars | pillars_lit (5181) | 252 | 417 / 420 / 420 / 420 | 399.2 / 402.8 / 402.8 | 268 -> 273 (5; 0) | 0, 0.0 MiB | none recorded |
| 2 | 110.9 | 8 Burial Chamber | burial_unlocked (14247) | 262 | 614 / 614 / 614 / 616 | 576.3 / 576.3 / 576.7 | 393 -> 393 (0; 0) | 0, 0.0 MiB | none recorded |
| 3 | 115.7 | 8 Burial Chamber | escape_burial_start (14742) | 640 | 617 / 612 / 613 / 613 | 578.1 / 573.4 / 573.4 | 393 -> 393 (0; 0) | 0, 0.0 MiB | none recorded |
| 4 | 141.9 | 1 Dig Camp | escape_canyon_mouth (18003) | 303 | 580 / 581 / 581 / 581 | 568.3 / 544.7 / 544.7 | 394 -> 394 (0; 0) | 0, 0.0 MiB | none recorded |

## 279 walk, fad28aee, GPU reader off: 7 frames over 250 ms of 7067 presenting frames

| # | session s | room | step (game tick) | frame ms | textures alive: 1 s before / frame before / this frame / 1 s after | texture MiB est.: 1 s before / at frame / 1 s after | shader programs alive: 1 s before -> 1 s after (linked within 1 s; in this frame) | responses finishing within 1 s (count, MiB, largest) | long task under the frame |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 1.8 | 1 Dig Camp | camp_arrival (327) | 272 | 130 / 137 / 139 / 146 | 96.6 / 109.6 / 144.2 | 158 -> 164 (6; 0) | 0, 0.0 MiB | 271 ms, mostly GL call (emulator 1, GL 229, game code 38.1, GC 1.4); top C.getParameter in  229 ms |
| 2 | 15.6 | 1 Dig Camp | camp_torch_lit (1214) | 258 | 270 / 283 / 283 / 301 | 224.2 / 229.2 / 238.9 | 210 -> 220 (10; 0) | 0, 0.0 MiB | 257 ms, mostly GL call (emulator 0.1, GL 248.2, game code 8.2, GC 0); top C.getParameter in  248.2 ms |
| 3 | 17.9 | 2 Tomb Front | front_canyon_entry (1821) | 256 | 301 / 318 / 318 / 323 | 238.9 / 259.6 / 264.9 | 220 -> 227 (7; 0) | 0, 0.0 MiB | 256 ms, mostly GL call (emulator 0.4, GL 249.7, game code 5.2, GC 0); top C.getParameter in  249.4 ms |
| 4 | 60.3 | 5 Blade Bridge | bridge_lit (6372) | 269 | 542 / 547 / 547 / 547 | 502.4 / 502.6 / 502.6 | 329 -> 338 (9; 0) | 0, 0.0 MiB | 268 ms, mostly GL call (emulator 0.7, GL 242.5, game code 23.3, GC 1.1); top C.getParameter in  242.5 ms |
| 5 | 63.5 | 5 Blade Bridge | bridge_extended (6818) | 349 | 557 / 558 / 558 / 558 | 509.1 / 510.5 / 510.5 | 344 -> 349 (5; 1: MeshLambertMaterial) | 0, 0.0 MiB | 342 ms, mostly GL call (emulator 0.4, GL 335.8, game code 5.7, GC 0); top C.getParameter in  335.8 ms |
| 6 | 68.6 | 5 Blade Bridge | bridge_crossing (7209) | 814 | 559 / 559 / 559 / 559 | 511.9 / 511.9 / 511.9 | 349 -> 349 (0; 0) | 0, 0.0 MiB | 780 ms, mostly GL call (emulator 0.2, GL 770.7, game code 8.5, GC 0); top C.getParameter in  770.7 ms |
| 7 | 173.0 | 1 Dig Camp | escape_canyon_mouth (17699) | 299 | 584 / 585 / 585 / 585 | 569.4 / 545.8 / 545.8 | 396 -> 396 (0; 0) | 0, 0.0 MiB | none recorded |
