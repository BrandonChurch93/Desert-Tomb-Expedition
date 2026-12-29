# Order 305: baseline A (fb7a3ed1) against B (1f85c45f, Orders 300 and 302 merged), controllers and hands

Verdict: on the way in B is WORSE than A in the controllers pair by one frame (800.4 ms in the Hall of Pillars) and the SAME in the hands pair; on the escape B is the SAME as A in both pairs. Neither A nor B shows a frame over 1 s or the escape cluster.

Written 4:02 PM MT, Dec 29, 2026, job 494xa, by the GPU and headset measurer. Measure only: nothing in the game was changed.
This is a software headset session on a cloud GPU (T4), not a physical Quest. Real Quest 3: UNKNOWN.
Every figure is MEASURED unless it says STATED or UNKNOWN. One call per walk; no walk was rerun.

## What was run

- A = `fb7a3ed159a0553fc7004177803a4f604434c53a` (STATED by the Lead: the exact build on Play it). Build exit 0, code hash `d808f2815dcd`, 1,225 of 1,225 files identical to the build tree, page code `assets/index-C_9tM-hH.js`.
- B = `1f85c45f772bc807371c2a04585c5f41af5d273d`, named by the Joiner's mail of 3:37 PM MT (Order 302, `9a665fb6` is an ancestor). Build exit 0, code hash `79adcda1a644`, 1,225 of 1,225 files identical, page code `assets/index-Cj7pHshS.js`. Change over 6c7a265c: 7 files, 315 lines added, 24 removed (engine.ts, escape and gallery files, one test).
- Drive: the Order 296 walk (`make-places-296.mjs`, mode `main301`), with the stills taken by head turns only. Limit 900 s per call. Machine asked: T4.

| Walk | Call | Sent (MT) | Back (MT) | Host memory |
|---|---|---|---|---|
| A controllers | fc-01MB1ZZFQEMRC6PD3YGXHZ6W6M | 3:50:58 PM | 3:54:19 PM | 172 GB |
| B controllers | fc-01MB1ZB9M80HDCANPRS0RVSFHA | 3:39:56 PM | 3:43:26 PM | 352 GB |
| A hands only | fc-01MB2009EBZ0NPH50N2GGMQ0GN | 3:51:24 PM | 4:01:02 PM | 172 GB |
| B hands only | fc-01MB1ZC43PFZ5Z5A8FDTR8S0PX | 3:40:23 PM | 3:50:10 PM | 172 GB |

## Figures

| | A controllers | B controllers | A hands | B hands |
|---|---|---|---|---|
| Commit built | fb7a3ed1 | 1f85c45f | fb7a3ed1 | 1f85c45f |
| Places reached | 25 of 25 | 25 of 25 | 25 of 25 | 25 of 25 |
| Total seconds | 192.0 | 199.3 | 559.9 | 574.7 |
| Enter VR allowed after | 24.0 s | 23.7 s | 26.3 s | 23.5 s |
| Set-backs / page errors | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 |
| Frames in session | 7,341 | 7,377 | 21,414 | 21,899 |
| Median frame | 16.8 ms | 17.0 ms | 16.0 ms | 16.2 ms |
| 95th frame | 61.4 ms | 60.0 ms | 82.3 ms | 83.4 ms |
| Frames over 250 ms | 3 | 3 | 2 | 2 |
| Frames over 500 ms | 0 | 1 | 0 | 0 |
| Frames over 1 s | 0 | 0 | 0 | 0 |
| Worst frame | 336.2 ms, Dig Camp, escape (last frame of the session; 4.6 ms of it is page work) | 800.4 ms, Hall of Pillars, way in | 404.2 ms, Dig Camp, escape (last frame; 5.3 ms page work) | 387.7 ms, Dig Camp, escape (last frame; 6.1 ms page work) |
| Worst frame of page work | 260.7 ms, Tomb Front, way in | 800.4 ms, Hall of Pillars, way in | 255.7 ms, Dig Camp, way in | 257.1 ms, Dig Camp, way in |

### Frames over 250 ms per place (way in / escape)

| Place | A controllers | B controllers | A hands | B hands |
|---|---|---|---|---|
| Dig Camp | 0 / 1 | 0 / 1 | 1 / 1 | 1 / 1 |
| Tomb Front | 2 / 0 | 1 / 0 | 0 / 0 | 0 / 0 |
| Entry Ramp | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 |
| Hall of Pillars | 0 / 0 | 1 / 0 | 0 / 0 | 0 / 0 |
| Blade Bridge | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 |
| Key Room | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 |
| Gallery of Kings | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 |
| Burial Chamber | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 |

### Worst frame per place, ms (way in / escape)

| Place | A controllers | B controllers | A hands | B hands |
|---|---|---|---|---|
| Dig Camp | 171.6 / 336.2 | 179.0 / 312.4 | 255.7 / 404.2 | 257.1 / 387.7 |
| Tomb Front | 260.7 / 86.1 | 260.7 / 92.7 | 166.3 / 132.5 | 174.3 / 129.1 |
| Entry Ramp | 221.8 / 78.1 | 212.6 / 79.4 | 248.7 / 113.6 | 236.3 / 114.1 |
| Hall of Pillars | 245.8 / 79.3 | 800.4 / 74.7 | 204.9 / 115.1 | 132.0 / 113.1 |
| Blade Bridge | 165.8 / 161.7 | 140.3 / 163.1 | 79.5 / 169.4 | 71.7 / 168.6 |
| Key Room | 81.0 / 74.6 | 74.3 / 92.2 | 71.1 / 104.6 | 109.8 / 105.3 |
| Gallery of Kings | 168.6 / 99.4 | 228.3 / 92.2 | 181.6 / 129.6 | 195.3 / 185.7 |
| Burial Chamber | 128.4 / 24.0 | 152.7 / 45.4 | 128.1 / 112.9 | 199.0 / 100.2 |

The frames over 250 ms, one by one (page clock, length, page work, phase, place, game state):
- A controllers: 39.4 s 260.7 ms (259.8) way in Tomb Front front_canyon_entry; 41.6 s 258.3 ms (257.7) way in Tomb Front front_door_seal; 191.5 s 336.2 ms (4.6) escape Dig Camp escape_canyon_mouth.
- B controllers: 39.4 s 260.7 ms (259.9) way in Tomb Front front_canyon_entry; 76.7 s 800.4 ms (798.7) way in Hall of Pillars, after the sample pillars_mirrors_aligned at z -53.42 and before the Blade Bridge sample at z -54.87; 198.7 s 312.4 ms (7.3) escape Dig Camp escape_canyon_mouth.
- A hands: 42.0 s 255.7 ms (254.6) way in Dig Camp camp_arrival; 559.6 s 404.2 ms (5.3) escape Dig Camp escape_canyon_mouth.
- B hands: 38.8 s 257.1 ms (256.6) way in Dig Camp camp_arrival; 574.4 s 387.7 ms (6.1) escape Dig Camp escape_canyon_mouth.

## The Lead's questions

- A frame over 1 s on A: no, in neither walk. The escape cluster (Blade Bridge, Entry Ramp, Tomb Front) on A: no; the worst escape frames there are 161.7, 78.1 and 86.1 ms (controllers) and 169.4, 113.6 and 132.5 ms (hands). On B: no either (163.1, 79.4, 92.7 ms; 168.6, 114.1, 129.1 ms). The 1,839.9 ms frame and the cluster were seen only in the controllers walk on 6c7a265c (one call).
- On B, any king dark with its torches lit: no, seen by eye in both walks with 16 of 16 wall torches lit. Four of the five far-wall kings in view read gold; one reads duller, olive-gold with a dark headpiece, still lit; that is the same on 6c7a265c. Whether the olive is the meant design: UNKNOWN to me.
- Picture of B against the 6c7a265c stills: unchanged. Hall of Pillars stills 0.00 % mean pixel change (every view, both walks). The kings and wall part of the Gallery still: 0.52 % in both walks, mean light 61.0 -> 60.8 and 60.6 -> 60.5 of 255. The whole Gallery stills differ by 1.8 to 3.4 % because the dead scorpion lies a little differently in front and the flames move.
- Verdict, way in: controllers B worse than A by one frame, 800.4 ms in the Hall of Pillars just after the mirrors align; the counts over 250 ms are equal (2 and 2). Hands: the same (1 and 1, 255.7 and 257.1 ms).
- Verdict, escape: the same in both pairs (1 frame each, the last frame of the session at the Dig Camp, almost none of it page work).
- Machines: the median frame of A and B differs by 1.2 % in both pairs (16.8 and 17.0 ms; 16.0 and 16.2 ms), under the 10 % line, so no rerun was made. Host memory differs for the B controllers call (352 GB against 172 GB).

## Caution on the one Hall of Pillars frame

The long Hall of Pillars frame of the controllers walk comes and goes between calls. One call each cannot say that B causes it.

| Head | Call of | Worst Hall of Pillars frame, way in, controllers |
|---|---|---|
| 8e0b7a3f (Order 296) | 1:51 PM | 843.5 ms |
| fb7a3ed1 = A | 3:50 PM | 245.8 ms |
| 6c7a265c (Order 301) | 3:15 PM | 276.5 ms |
| 1f85c45f = B | 3:39 PM | 800.4 ms |

fb7a3ed1 differs from 8e0b7a3f only in `src/walk/press-words.ts` and its test, yet 8e0b7a3f showed the frame and fb7a3ed1 did not.

## Other

- Loads: A 797 files, 110,137,022 bytes (both walks); B 797 files, 110,138,804 bytes (both walks). Console: 0 errors, 2 warnings in every walk. Failed requests: UNKNOWN (the tool counts finished loads).
- Machine: Tesla T4, driver 620.70.10, 15,360 MiB, all four calls.
- Stills mailed, 2 in total, both of B controllers, both eyes, 1280x720: `305-B-1f85c45f-controllers-hall-of-pillars-oil-lit-both-eyes.png` (sha256 3d711fcc861d87ba...), `305-B-1f85c45f-controllers-gallery-kings-torches-lit-both-eyes.png` (sha256 42caaece544f1950...).
- Results on the measurer's sandbox (not pushed): `out/work/494xa/gpu/gpu-fx-<ctrl|hand>-296-main301-<canfb7|can1f8>.json`.
- Helper: `tools/measure-494xa/helpers-296/s305.py`.

No paid sound, nothing published, nothing pushed to main. No real Quest was used.
