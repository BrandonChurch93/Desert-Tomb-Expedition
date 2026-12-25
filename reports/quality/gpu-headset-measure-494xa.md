# GPU and headset measurements, job 494xa

Written 5:14 PM MST, Thursday, December 24, 2026, by the GPU and headset measurer (`/root/gpu_headset_measurer`) for the lead (`/root`). Measure only: nothing in the game was changed.

## Read this first

- Every headset figure here comes from a SOFTWARE HEADSET SESSION (the iwer package 2.9.2 emulating a Quest 3, both eyes) in a desktop Chrome. It is NOT a physical Quest.
- Hardware drawing here means a Tesla T4 in a cloud machine. A T4 is not the chip of a Quest 3. Every figure for a real Quest 3 stays UNKNOWN.
- Labels: MEASURED = I ran it and read the number. STATED = someone else's figure, or my reading or estimate. UNKNOWN = not known.
- Unless a line says otherwise, every figure in this file is MEASURED by me.
- Nothing ran on Brandon's own computers. Everything ran on my own cloud machine or on the cloud GPU. Nothing was published; no public link exists.

## What ran, and where

| Thing | Value | Label |
|---|---|---|
| GPU client on my machine | 1.7.0 (the guide needs 1.7.0) | MEASURED |
| Cloud GPU machine type | T4 (Tesla T4, 15,360 MiB, driver 620.70.10), 4 cores | MEASURED |
| Browser | Google Chrome for Testing 159.0.8154.6 | MEASURED |
| Hardware renderer string | `ANGLE (NVIDIA Corporation, Tesla T4/PCIe/SSE2, OpenGL ES 3.2)` | MEASURED |
| Software renderer string | `ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)` | MEASURED |
| Measured commit (the 121st merge) | `95371ab5564098b7a8e602aaff377fbfc6963ba8`, page code `index-DgZPtPdS.js` | MEASURED |
| Build | `npm install`, `npm run build`; `dist/` holds 1,002 files, 366 MB | MEASURED |
| three.js / iwer | 0.185.0 / 2.9.2 | MEASURED |
| Page address in every run | `?mode=live&tier=rough` | MEASURED |
| Picture size | 320x180 unless a row says 3360x1760 | MEASURED |
| Link | not throttled unless a row gives a speed; throttled runs add 20 ms delay | MEASURED |

What was sent to the GPU: 259 jobs came back with a result (245 with hardware drawing on a T4, 14 with drawing forced to software on the same machine type). Together they ran 65,755 s on the T4 with hardware drawing (longest single job 867 s) and 26,363 s with software drawing (longest 9,491 s). Every job had a time limit set before it started: 1,500 to 3,600 s for a run with hardware drawing (12,000 s for the one walk of job 494zs; 1,800 s for proofs and short tests), 7,000 to 14,000 s for a software-drawing run. Each new kind of job had a short proof run first (about 35 to 60 s). Six early whole-walk jobs failed in under 2 s (tool files, key pictures or the build record were missing in the job image) and were resent; they produced no figures.

No job was still running when this was written. The longest job of all was tracked hands on software drawing with no wall torch: 9,491 s (limit 14,000 s, sent 3:11 PM MST, back 5:49 PM MST).

## How it was measured

- The walk is driven by the repository's own drive `tools/emulator-full-playthrough-494tc.mjs` (controllers or tracked hands) and by my `tools/measure-494xa/desktop-full-walk.mjs` (desktop keys, whole play). The Treasury has its own walk, `tools/measure-494xa/walk-1to5-treasury.mjs`.
- A probe in the page (`tools/measure-494xa/probe.mjs`) records every frame: the gap to the frame before, the script time, the area and game state, and in later runs the program-link calls, the time inside shader build calls and the number of wall torches lit.
- Each frame-time cell reads: median / 95th percentile / worst, in ms, then in brackets the count of frames longer than one second.
- "Standing out" means a frame over 1 s that is at least 3 times the median of the 40 frames around it. On a T4 every frame over 1 s stands out. On software drawing most frames are slow, so only the standing-out ones are freezes.
- LIMIT OF THE DRIVE, found at 3:40 PM MST: the repository's 494tc drive lights NO wall torch in the Gallery of Kings. On the T4 the long Gallery frames only appear when the wall torches are lit. So there are two sets of rows: "no wall torch lit" (the drive as it is) and "16 wall torches lit" (the same drive with a torch pass added by `tools/measure-494xa/make-torch-drive.mjs`; desktop keys: `DTE_GALLERY_TORCHES=1`).

## Row 1. Frame times per area

All on the 121st merge `95371ab5`, link not throttled, hardware drawing on the T4 (`ANGLE (NVIDIA Corporation, Tesla T4/PCIe/SSE2, OpenGL ES 3.2)`), 3 runs per play mode unless the heading says otherwise. MEASURED.

**T4, controllers, no wall torch lit, 320x180, 121st**

| Area | run 1 | run 2 | run 3 |
|---|---|---|---|
| Dig Camp | 17.0 / 78.2 / 3,328 (1) | 17.2 / 92.5 / 4,075 (1) | 16.9 / 64.7 / 3,360 (1) |
| Tomb Front | 16.8 / 66.5 / 2,140 (1) | 16.7 / 79.8 / 2,671 (1) | 16.9 / 73.7 / 2,216 (1) |
| Entry Ramp | 16.8 / 74.6 / 6,736 (1) | 16.5 / 69.6 / 8,191 (1) | 16.8 / 67.8 / 6,700 (1) |
| Hall of Pillars | 16.8 / 60.3 / 5,251 (3) | 16.7 / 69.1 / 6,465 (3) | 16.9 / 51.1 / 5,238 (3) |
| Blade Bridge | 16.8 / 41.6 / 5,158 (4) | 16.8 / 55.3 / 6,254 (4) | 16.9 / 53.8 / 5,389 (4) |
| Key Room | 16.8 / 44.1 / 98 (0) | 16.8 / 54.6 / 137 (0) | 16.8 / 42.5 / 104 (0) |
| Gallery of Kings | 16.8 / 258.7 / 543 (0) | 16.5 / 298.6 / 653 (0) | 16.9 / 271.2 / 585 (0) |
| Burial Chamber | 16.9 / 268.0 / 702 (0) | 16.6 / 349.1 / 769 (0) | 16.9 / 290.2 / 690 (0) |
| Escape run, whole | 16.8 / 51.4 / 15,565 (5) | 17.2 / 69.4 / 18,725 (6) | 16.8 / 52.3 / 16,320 (5) |
| Gallery, first entry: frames over 1 s / longest frame | 0 / 543 ms | 0 / 653 ms | 0 / 585 ms |
| Gallery, return: frames over 1 s / longest frame | 0 / 614 ms | 0 / 738 ms | 0 / 74 ms |
| Frames over 1 s, whole run (1 to 3 s + over 3 s) | 15 (7 + 8) | 16 (8 + 8) | 15 (7 + 8) |
| Of those, standing out 3x from the 40 frames around (1 to 3 s + over 3 s) | 15 (7 + 8) | 16 (8 + 8) | 15 (7 + 8) |
| Standing out in the Gallery: entry / return (longest) | 0 / 0 (0 ms) | 0 / 0 (0 ms) | 0 / 0 (0 ms) |
| Mask pickup | accepted at first press, 0 s; mesh drawn 0 ms after | accepted at first press, 0 s; mesh drawn 0 ms after | accepted at first press, 0 s; mesh drawn 0 ms after |
| Run: finished / wall time | yes / 205.4 s | yes / 244.7 s | yes / 208.5 s |

**T4, tracked hands, no wall torch lit, 320x180, 121st**

| Area | run 1 | run 2 | run 3 |
|---|---|---|---|
| Dig Camp | 17.2 / 82.4 / 3,252 (3) | 16.9 / 70.9 / 3,937 (2) | 16.8 / 78.9 / 4,416 (2) |
| Tomb Front | 17.1 / 71.4 / 3,198 (1) | 16.9 / 47.7 / 3,728 (1) | 16.9 / 64.5 / 4,182 (1) |
| Entry Ramp | 17.5 / 44.1 / 131 (0) | 15.8 / 41.0 / 429 (0) | 14.0 / 40.4 / 490 (0) |
| Hall of Pillars | 16.9 / 47.9 / 4,332 (3) | 16.7 / 45.8 / 4,862 (3) | 16.3 / 48.6 / 5,650 (3) |
| Blade Bridge | 17.1 / 50.8 / 4,889 (4) | 17.0 / 49.1 / 5,452 (4) | 17.0 / 58.9 / 6,197 (4) |
| Key Room | 16.6 / 50.3 / 129 (0) | 16.3 / 50.3 / 125 (0) | 16.1 / 61.1 / 152 (0) |
| Gallery of Kings | 16.0 / 97.0 / 638 (0) | 14.9 / 88.2 / 728 (0) | 15.4 / 103.1 / 726 (0) |
| Burial Chamber | 16.0 / 54.2 / 497 (0) | 15.2 / 57.7 / 350 (0) | 16.0 / 70.6 / 532 (0) |
| Escape run, whole | 16.3 / 62.7 / 14,587 (5) | 17.2 / 68.1 / 16,512 (5) | 16.9 / 81.8 / 18,201 (5) |
| Gallery, first entry: frames over 1 s / longest frame | 0 / 638 ms | 0 / 728 ms | 0 / 726 ms |
| Gallery, return: frames over 1 s / longest frame | 0 / 566 ms | 0 / 637 ms | 0 / 682 ms |
| Frames over 1 s, whole run (1 to 3 s + over 3 s) | 16 (8 + 8) | 15 (6 + 9) | 15 (6 + 9) |
| Of those, standing out 3x from the 40 frames around (1 to 3 s + over 3 s) | 16 (8 + 8) | 15 (6 + 9) | 15 (6 + 9) |
| Standing out in the Gallery: entry / return (longest) | 0 / 0 (0 ms) | 0 / 0 (0 ms) | 0 / 0 (0 ms) |
| Mask pickup | accepted at first press, 0 s; mesh drawn 0 ms after | accepted at first press, 0 s; mesh drawn 0 ms after | accepted at first press, 0 s; mesh drawn 0 ms after |
| Run: finished / wall time | yes / 441.3 s | yes / 442.5 s | yes / 480.9 s |

**T4, desktop keys, no wall torch lit, 320x180, 121st**

| Area | run 1 | run 2 | run 3 |
|---|---|---|---|
| Dig Camp | 16.7 / 91.2 / 3,948 (4) | 16.6 / 92.4 / 3,877 (4) | 16.6 / 115.9 / 4,790 (4) |
| Tomb Front | 16.8 / 53.6 / 2,598 (1) | 16.8 / 50.9 / 2,562 (1) | 16.5 / 57.7 / 3,216 (2) |
| Entry Ramp | 16.8 / 24.2 / 145 (0) | 16.9 / 23.3 / 158 (0) | 16.5 / 17.5 / 73 (0) |
| Hall of Pillars | 16.8 / 30.8 / 5,729 (3) | 16.7 / 32.7 / 5,612 (3) | 16.5 / 24.4 / 7,156 (3) |
| Blade Bridge | 16.8 / 20.4 / 3,612 (1) | 16.8 / 25.1 / 3,662 (1) | 16.5 / 17.6 / 4,341 (1) |
| Key Room | 16.8 / 23.4 / 121 (0) | 16.8 / 23.7 / 162 (0) | 16.5 / 17.6 / 88 (0) |
| Gallery of Kings | 16.8 / 33.2 / 350 (0) | 16.8 / 24.4 / 368 (0) | 16.5 / 17.6 / 408 (0) |
| Burial Chamber | 16.8 / 45.8 / 215 (0) | 16.7 / 24.0 / 361 (0) | 16.5 / 17.7 / 358 (0) |
| Escape run, whole | 16.8 / 34.4 / 17,091 (5) | 16.8 / 24.1 / 16,847 (4) | 16.5 / 17.7 / 20,950 (5) |
| Gallery, first entry: frames over 1 s / longest frame | 0 / 350 ms | 0 / 368 ms | 0 / 408 ms |
| Gallery, return: frames over 1 s / longest frame | 0 / 66 ms | 0 / 56 ms | 0 / 46 ms |
| Frames over 1 s, whole run (1 to 3 s + over 3 s) | 14 (8 + 6) | 13 (7 + 6) | 15 (8 + 7) |
| Of those, standing out 3x from the 40 frames around (1 to 3 s + over 3 s) | 14 (8 + 6) | 13 (7 + 6) | 15 (8 + 7) |
| Standing out in the Gallery: entry / return (longest) | 0 / 0 (0 ms) | 0 / 0 (0 ms) | 0 / 0 (0 ms) |
| Mask pickup | accepted at first press, 0 s; mesh flag not readable | accepted at first press, 0 s; mesh flag not readable | accepted at first press, 0 s; mesh flag not readable |
| Run: finished / wall time | yes / 284.7 s | yes / 283.8 s | yes / 302.5 s |

**T4, controllers, 16 wall torches lit, 320x180, 121st (BEFORE)**

| Area | run 1 | run 2 | run 3 |
|---|---|---|---|
| Dig Camp | 17.4 / 92.4 / 4,044 (1) | 17.3 / 75.1 / 3,148 (1) | 16.9 / 70.2 / 3,381 (1) |
| Tomb Front | 20.7 / 93.7 / 2,629 (1) | 17.1 / 75.7 / 1,990 (1) | 16.8 / 66.7 / 2,201 (1) |
| Entry Ramp | 16.6 / 72.2 / 8,292 (1) | 17.0 / 64.3 / 6,375 (1) | 16.9 / 64.2 / 6,834 (1) |
| Hall of Pillars | 17.2 / 74.7 / 6,599 (4) | 17.0 / 53.1 / 4,976 (3) | 16.9 / 55.1 / 5,374 (3) |
| Blade Bridge | 17.3 / 54.4 / 6,582 (4) | 17.1 / 43.5 / 4,744 (4) | 16.9 / 47.6 / 5,351 (4) |
| Key Room | 17.2 / 65.7 / 114 (0) | 16.9 / 41.6 / 142 (0) | 16.8 / 41.6 / 102 (0) |
| Gallery of Kings | 17.0 / 74.8 / 38,739 (2) | 17.0 / 57.2 / 27,508 (2) | 16.8 / 55.4 / 29,724 (2) |
| Burial Chamber | 16.4 / 78.2 / 545 (0) | 16.8 / 59.4 / 402 (0) | 16.8 / 61.3 / 347 (0) |
| Escape run, whole | 17.9 / 88.0 / 18,972 (7) | 17.1 / 64.2 / 14,567 (6) | 16.8 / 65.4 / 15,532 (6) |
| Gallery, first entry: frames over 1 s / longest frame | 2 / 38,739 ms | 2 / 27,508 ms | 2 / 29,724 ms |
| Gallery, return: frames over 1 s / longest frame | 0 / 739 ms | 0 / 578 ms | 0 / 618 ms |
| Frames over 1 s, whole run (1 to 3 s + over 3 s) | 20 (10 + 10) | 18 (8 + 10) | 18 (8 + 10) |
| Of those, standing out 3x from the 40 frames around (1 to 3 s + over 3 s) | 20 (10 + 10) | 18 (8 + 10) | 18 (8 + 10) |
| Standing out in the Gallery: entry / return (longest) | 2 / 0 (38,739 ms) | 2 / 0 (27,508 ms) | 2 / 0 (29,724 ms) |
| Mask pickup | accepted at first press, 0 s; mesh drawn 0 ms after | accepted at first press, 0 s; mesh drawn 0 ms after | accepted at first press, 0 s; mesh drawn 0 ms after |
| Run: finished / wall time | yes / 352.4 s | yes / 284.1 s | yes / 279.3 s |

**T4, tracked hands and desktop keys, 16 wall torches lit, 320x180, 121st (BEFORE)**

| Area | run 1 | run 2 | run 3 |
|---|---|---|---|
| Dig Camp | 17.0 / 78.6 / 4,589 (2) | 16.7 / 93.0 / 4,155 (4) | 16.6 / 110.9 / 4,978 (4) |
| Tomb Front | 17.1 / 66.8 / 4,321 (1) | 16.8 / 54.5 / 2,723 (1) | 16.6 / 65.6 / 3,406 (2) |
| Entry Ramp | 13.7 / 37.5 / 502 (0) | 16.9 / 19.1 / 107 (0) | 16.5 / 17.7 / 73 (0) |
| Hall of Pillars | 16.4 / 49.8 / 5,845 (3) | 16.8 / 32.0 / 6,003 (3) | 16.5 / 23.7 / 7,498 (3) |
| Blade Bridge | 16.6 / 57.8 / 6,440 (4) | 16.9 / 21.1 / 3,720 (1) | 16.5 / 19.9 / 4,589 (1) |
| Key Room | 16.3 / 62.1 / 150 (0) | 16.8 / 19.4 / 111 (0) | 16.5 / 17.8 / 76 (0) |
| Gallery of Kings | 15.1 / 83.1 / 38,289 (2) | 16.8 / 17.6 / 20,395 (4) | 16.5 / 18.4 / 29,941 (3) |
| Burial Chamber | 16.0 / 86.9 / 604 (0) | 16.9 / 17.3 / 313 (0) | 16.5 / 24.1 / 384 (0) |
| Escape run, whole | 16.7 / 103.3 / 18,510 (6) | 16.8 / 17.7 / 18,406 (5) | 16.6 / 18.6 / 22,684 (5) |
| Gallery, first entry: frames over 1 s / longest frame | 2 / 38,289 ms | 4 / 20,395 ms | 3 / 29,941 ms |
| Gallery, return: frames over 1 s / longest frame | 0 / 726 ms | 0 / 148 ms | 0 / 177 ms |
| Frames over 1 s, whole run (1 to 3 s + over 3 s) | 18 (7 + 11) | 18 (8 + 10) | 18 (8 + 10) |
| Of those, standing out 3x from the 40 frames around (1 to 3 s + over 3 s) | 18 (7 + 11) | 18 (8 + 10) | 18 (8 + 10) |
| Standing out in the Gallery: entry / return (longest) | 2 / 0 (38,289 ms) | 4 / 0 (20,395 ms) | 3 / 0 (29,941 ms) |
| Mask pickup | accepted at first press, 0 s; mesh drawn 0 ms after | accepted at first press, 0 s; mesh flag not readable | accepted at first press, 0 s; mesh flag not readable |
| Run: finished / wall time | yes / 700.4 s | yes / 381.9 s | yes / 415.9 s |

At 3360x1760 (one paced run, one unpaced), on a slow link, and on the Treasury walk. MEASURED. In the slow-link tables the runs are, in order, the speeds named in the heading. A throttled run that reads "not reached" stopped because the drive's own waiting time for a step ran out while the area's files were still coming down the link (controllers 5 Mbit/s: stopped at the Tomb Front door seal after 163 s; controllers 2 Mbit/s: the page did not finish loading inside the drive's 30 s; desktop keys 2 and 1 Mbit/s: stopped in the Hall of Pillars step). That is a limit of the drives, not a measured fault of the game.

**T4, slow link (20 ms delay), controllers 10 / 5 / 2 Mbit/s, no wall torch lit, 320x180, 121st**

| Area | run 1 | run 2 | run 3 |
|---|---|---|---|
| Dig Camp | 16.7 / 34.1 / 3,995 (1) | 16.7 / 50.1 / 3,395 (1) | not reached |
| Tomb Front | 18.8 / 64.0 / 2,608 (1) | 16.7 / 45.1 / 3,613 (1) | not reached |
| Entry Ramp | 16.7 / 84.0 / 299 (0) | not reached | not reached |
| Hall of Pillars | 16.7 / 63.6 / 7,210 (3) | not reached | not reached |
| Blade Bridge | 16.9 / 71.5 / 6,848 (4) | not reached | not reached |
| Key Room | 17.1 / 56.3 / 130 (0) | not reached | not reached |
| Gallery of Kings | 16.6 / 317.7 / 622 (0) | not reached | not reached |
| Burial Chamber | 16.6 / 327.5 / 759 (0) | not reached | not reached |
| Escape run, whole | 16.8 / 68.4 / 18,406 (5) | not reached | not reached |
| Gallery, first entry: frames over 1 s / longest frame | 0 / 622 ms | not reached | not reached |
| Gallery, return: frames over 1 s / longest frame | 0 / 749 ms | not reached | not reached |
| Frames over 1 s, whole run (1 to 3 s + over 3 s) | 14 (7 + 7) | 2 (0 + 2) | 0 (0 + 0) |
| Of those, standing out 3x from the 40 frames around (1 to 3 s + over 3 s) | 14 (7 + 7) | 2 (0 + 2) | 0 (0 + 0) |
| Standing out in the Gallery: entry / return (longest) | 0 / 0 (0 ms) | 0 / 0 (0 ms) | 0 / 0 (0 ms) |
| Mask pickup | accepted at first press, 0 s; mesh drawn 0 ms after | not reached | not reached |
| Run: finished / wall time | yes / 237.6 s | no / 165.2 s | no / 32.2 s |

**T4, slow link (20 ms delay), tracked hands 10 Mbit/s; desktop keys 5 / 2 / 1 Mbit/s, no wall torch lit, 320x180, 121st**

| Area | run 1 | run 2 | run 3 | run 4 |
|---|---|---|---|---|
| Dig Camp | 16.9 / 59.7 / 4,085 (1) | 16.6 / 19.6 / 2,019 (3) | 16.9 / 17.3 / 1,881 (2) | 16.6 / 19.8 / 2,204 (3) |
| Tomb Front | 17.0 / 76.6 / 4,318 (2) | 16.6 / 28.3 / 1,150 (1) | 16.9 / 17.6 / 5,535 (2) | not reached |
| Entry Ramp | 16.0 / 54.2 / 577 (0) | 16.6 / 27.9 / 455 (0) | not reached | not reached |
| Hall of Pillars | 17.3 / 57.7 / 6,020 (3) | 16.6 / 46.8 / 6,113 (3) | not reached | not reached |
| Blade Bridge | 21.2 / 65.7 / 6,812 (4) | 16.6 / 23.7 / 239 (0) | not reached | not reached |
| Key Room | 18.4 / 67.2 / 145 (0) | 16.6 / 65.1 / 2,485 (1) | not reached | not reached |
| Gallery of Kings | 18.8 / 114.5 / 881 (0) | 16.8 / 31.1 / 342 (0) | not reached | not reached |
| Burial Chamber | 16.7 / 78.4 / 548 (0) | 16.7 / 32.8 / 384 (0) | not reached | not reached |
| Escape run, whole | 22.1 / 89.4 / 20,212 (6) | 16.8 / 27.7 / 22,964 (5) | not reached | not reached |
| Gallery, first entry: frames over 1 s / longest frame | 0 / 881 ms | 0 / 342 ms | not reached | not reached |
| Gallery, return: frames over 1 s / longest frame | 0 / 779 ms | 0 / 74 ms | not reached | not reached |
| Frames over 1 s, whole run (1 to 3 s + over 3 s) | 16 (7 + 9) | 13 (9 + 4) | 4 (3 + 1) | 3 (3 + 0) |
| Of those, standing out 3x from the 40 frames around (1 to 3 s + over 3 s) | 16 (7 + 9) | 13 (9 + 4) | 4 (3 + 1) | 3 (3 + 0) |
| Standing out in the Gallery: entry / return (longest) | 0 / 0 (0 ms) | 0 / 0 (0 ms) | 0 / 0 (0 ms) | 0 / 0 (0 ms) |
| Mask pickup | accepted at first press, 0 s; mesh drawn 0 ms after | accepted at first press, 0 s; mesh flag not readable | not reached | not reached |
| Run: finished / wall time | yes / 572.0 s | yes / 297.9 s | no / 261.7 s | no / 471.5 s |

**T4, controllers, 3360x1760 (paced, then unpaced), no wall torch lit, 121st**

| Area | run 1 | run 2 |
|---|---|---|
| Dig Camp | 20.9 / 85.4 / 3,212 (1) | 27.3 / 104.5 / 3,240 (1) |
| Tomb Front | 21.6 / 86.6 / 6,863 (2) | 21.2 / 78.1 / 7,206 (2) |
| Entry Ramp | 18.9 / 62.6 / 168 (0) | 19.0 / 57.3 / 147 (0) |
| Hall of Pillars | 22.1 / 65.9 / 5,093 (3) | 19.5 / 50.0 / 4,996 (3) |
| Blade Bridge | 20.6 / 51.1 / 4,970 (4) | 18.6 / 43.9 / 4,657 (4) |
| Key Room | 17.9 / 50.3 / 112 (0) | 18.0 / 46.0 / 109 (0) |
| Gallery of Kings | 22.2 / 234.5 / 511 (0) | 20.2 / 226.1 / 492 (0) |
| Burial Chamber | 23.3 / 269.0 / 762 (0) | 21.8 / 263.9 / 663 (0) |
| Escape run, whole | 22.5 / 61.2 / 15,021 (5) | 22.1 / 57.9 / 14,937 (5) |
| Gallery, first entry: frames over 1 s / longest frame | 0 / 511 ms | 0 / 492 ms |
| Gallery, return: frames over 1 s / longest frame | 0 / 609 ms | 0 / 575 ms |
| Frames over 1 s, whole run (1 to 3 s + over 3 s) | 15 (7 + 8) | 15 (7 + 8) |
| Of those, standing out 3x from the 40 frames around (1 to 3 s + over 3 s) | 15 (7 + 8) | 15 (7 + 8) |
| Standing out in the Gallery: entry / return (longest) | 0 / 0 (0 ms) | 0 / 0 (0 ms) |
| Mask pickup | accepted at first press, 0 s; mesh drawn 0 ms after | accepted at first press, 0 s; mesh drawn 0 ms after |
| Run: finished / wall time | yes / 245.4 s | yes / 240.3 s |

**T4, Treasury walk (areas 1 to 5 with the Treasury): controllers, tracked hands, desktop keys, 320x180, 121st**

| Area | run 1 | run 2 | run 3 |
|---|---|---|---|
| Dig Camp | 17.0 / 87.2 / 3,953 (1) | 16.9 / 71.8 / 4,367 (2) | 16.7 / 88.6 / 4,136 (4) |
| Tomb Front | 16.7 / 82.8 / 1,505 (2) | 17.0 / 57.5 / 2,660 (2) | 16.7 / 49.0 / 3,029 (1) |
| Entry Ramp | 16.5 / 70.1 / 8,038 (1) | 17.0 / 65.1 / 469 (0) | 16.7 / 18.4 / 87 (0) |
| Hall of Pillars | 16.7 / 66.0 / 8,890 (3) | 16.8 / 31.9 / 8,466 (3) | 16.7 / 19.8 / 5,915 (3) |
| Treasury | 16.6 / 66.1 / 989 (0) | 16.8 / 20.9 / 831 (0) | 16.8 / 18.2 / 6,325 (2) |
| Blade Bridge | 16.2 / 871.1 / 2,618 (1) | 16.8 / 2134.2 / 5,306 (5) | 16.8 / 65.9 / 3,700 (1) |
| Escape run, whole | not reached | not reached | not reached |
| Gallery, first entry: frames over 1 s / longest frame | not reached | not reached | not reached |
| Gallery, return: frames over 1 s / longest frame | not reached | not reached | not reached |
| Frames over 1 s, whole run (1 to 3 s + over 3 s) | 8 (4 + 4) | 12 (6 + 6) | 11 (6 + 5) |
| Of those, standing out 3x from the 40 frames around (1 to 3 s + over 3 s) | 8 (4 + 4) | 12 (6 + 6) | 11 (6 + 5) |
| Standing out in the Gallery: entry / return (longest) | 0 / 0 (0 ms) | 0 / 0 (0 ms) | 0 / 0 (0 ms) |
| Mask pickup | not reached | not reached | not reached |
| Run: finished / wall time | yes / 118.9 s | yes / 166.4 s | yes / 160.9 s |

Software drawing (`ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)`), the like-for-like baseline. MEASURED.

**SOFTWARE drawing, controllers, 320x180, 121st: run 1 cloud CPU, no wall torch; run 2 cloud CPU, 16 torches; run 3 own machine, 16 torches; run 4 own machine, no wall torch**

| Area | run 1 | run 2 | run 3 | run 4 |
|---|---|---|---|---|
| Dig Camp | 300.2 / 477.0 / 2,346 (5) | 304.7 / 456.4 / 2,983 (5) | 330.9 / 531.5 / 1,887 (4) | 329.8 / 526.2 / 1,849 (5) |
| Tomb Front | 345.9 / 705.0 / 4,021 (6) | 362.7 / 712.3 / 4,893 (8) | 400.8 / 847.7 / 4,072 (14) | 402.0 / 748.9 / 4,092 (6) |
| Entry Ramp | 562.6 / 645.4 / 957 (0) | 560.5 / 702.6 / 1,128 (1) | 567.2 / 716.0 / 1,308 (3) | 570.5 / 722.8 / 1,288 (2) |
| Hall of Pillars | 300.6 / 1515.9 / 11,586 (129) | 301.6 / 1495.8 / 10,994 (135) | 411.9 / 1422.1 / 7,399 (131) | 404.1 / 1482.4 / 7,302 (133) |
| Blade Bridge | 158.4 / 1352.5 / 5,300 (340) | 177.2 / 1294.0 / 5,097 (340) | 251.3 / 1403.0 / 4,614 (337) | 265.9 / 1437.4 / 4,822 (338) |
| Key Room | 148.4 / 1068.6 / 1,446 (38) | 145.6 / 1030.0 / 1,426 (39) | 201.1 / 1163.8 / 1,721 (48) | 198.2 / 1193.5 / 1,637 (52) |
| Gallery of Kings | 453.6 / 870.9 / 1,104 (3) | 264.1 / 866.1 / 20,658 (88) | 378.9 / 967.6 / 13,358 (101) | 573.0 / 989.3 / 1,181 (22) |
| Burial Chamber | 277.4 / 523.4 / 1,403 (3) | 308.5 / 569.2 / 1,612 (3) | 287.8 / 490.0 / 1,087 (2) | 383.8 / 555.2 / 1,318 (2) |
| Escape run, whole | 600.7 / 1459.8 / 9,860 (280) | 546.5 / 2261.5 / 13,246 (324) | 646.2 / 1738.3 / 7,178 (366) | 641.1 / 1573.9 / 7,122 (320) |
| Gallery, first entry: frames over 1 s / longest frame | 3 / 1,104 ms | 88 / 20,658 ms | 101 / 13,358 ms | 22 / 1,181 ms |
| Gallery, return: frames over 1 s / longest frame | 242 / 5,613 ms | 267 / 13,246 ms | 304 / 7,178 ms | 262 / 4,564 ms |
| Frames over 1 s, whole run (1 to 3 s + over 3 s) | 804 (788 + 16) | 943 (914 + 29) | 1006 (991 + 15) | 881 (868 + 13) |
| Of those, standing out 3x from the 40 frames around (1 to 3 s + over 3 s) | 35 (22 + 13) | 45 (26 + 19) | 32 (21 + 11) | 25 (17 + 8) |
| Standing out in the Gallery: entry / return (longest) | 0 / 1 (5,613 ms) | 6 / 2 (20,658 ms) | 6 / 1 (13,358 ms) | 0 / 0 (0 ms) |
| Mask pickup | accepted at first press, 0 s; mesh drawn 0 ms after | accepted at first press, 0 s; mesh drawn 0 ms after | accepted at first press, 0 s; mesh drawn 0 ms after | accepted at first press, 0 s; mesh drawn 0 ms after |
| Run: finished / wall time | yes / 2858.4 s | yes / 3600.1 s | yes / 3880 s | yes / 3100.7 s |

**SOFTWARE drawing, tracked hands on a cloud CPU, 320x180, 121st, no wall torch: 1 run**

| Area | run 1 |
|---|---|
| Dig Camp | 284.5 / 530.6 / 4,498 (9) |
| Tomb Front | 363.3 / 725.8 / 4,333 (5) |
| Entry Ramp | 659.6 / 899.0 / 1,392 (49) |
| Hall of Pillars | 442.1 / 1488.5 / 12,569 (546) |
| Blade Bridge | 1137.0 / 1318.3 / 5,140 (1165) |
| Key Room | 129.4 / 1029.1 / 1,441 (116) |
| Gallery of Kings | 474.2 / 873.3 / 1,670 (8) |
| Burial Chamber | 173.6 / 298.7 / 1,626 (2) |
| Escape run, whole | 502.6 / 1336.6 / 10,973 (832) |
| Gallery, first entry: frames over 1 s / longest frame | 8 / 1,670 ms |
| Gallery, return: frames over 1 s / longest frame | 711 / 3,059 ms |
| Frames over 1 s, whole run (1 to 3 s + over 3 s) | 2732 (2714 + 18) |
| Of those, standing out 3x from the 40 frames around (1 to 3 s + over 3 s) | 35 (20 + 15) |
| Standing out in the Gallery: entry / return (longest) | 0 / 0 (0 ms) |
| Mask pickup | accepted at first press, 0 s; mesh drawn 0 ms after |
| Run: finished / wall time | yes / 9491.2 s |

**SOFTWARE drawing, desktop keys on a cloud CPU, 320x180, 121st: run 1 whole play, no wall torch; run 2 the same again; run 3 whole play, 16 torches**

| Area | run 1 | run 2 | run 3 |
|---|---|---|---|
| Dig Camp | 16.6 / 367.6 / 3,316 (8) | 16.2 / 363.0 / 2,936 (6) | 18.2 / 451.7 / 3,438 (6) |
| Tomb Front | 15.7 / 187.9 / 2,163 (3) | 15.8 / 182.8 / 1,888 (2) | 16.1 / 242.2 / 2,117 (4) |
| Entry Ramp | 14.4 / 77.7 / 468 (0) | 14.7 / 65.2 / 428 (0) | 15.4 / 126.4 / 616 (0) |
| Hall of Pillars | 15.0 / 220.2 / 3,237 (7) | 15.0 / 229.0 / 2,979 (8) | 15.1 / 300.6 / 3,192 (7) |
| Blade Bridge | 14.8 / 123.2 / 1,725 (3) | 15.1 / 124.9 / 1,621 (2) | 15.1 / 199.9 / 2,170 (4) |
| Key Room | 15.8 / 117.8 / 475 (0) | 16.1 / 121.8 / 669 (0) | 14.9 / 199.3 / 819 (0) |
| Gallery of Kings | 14.7 / 130.7 / 13,310 (4) | 14.3 / 122.5 / 467 (0) | 14.6 / 269.4 / 9,924 (6) |
| Burial Chamber | 14.6 / 64.2 / 532 (0) | 15.6 / 77.6 / 885 (0) | 15.4 / 118.0 / 916 (0) |
| Escape run, whole | 15.8 / 174.0 / 11,784 (13) | 14.9 / 157.9 / 11,283 (10) | 15.5 / 274.2 / 12,148 (10) |
| Gallery, first entry: frames over 1 s / longest frame | 4 / 13,310 ms | 0 / 467 ms | 6 / 9,924 ms |
| Gallery, return: frames over 1 s / longest frame | 0 / 683 ms | 1 / 1,117 ms | 0 / 738 ms |
| Frames over 1 s, whole run (1 to 3 s + over 3 s) | 38 (28 + 10) | 28 (24 + 4) | 37 (25 + 12) |
| Of those, standing out 3x from the 40 frames around (1 to 3 s + over 3 s) | 38 (28 + 10) | 28 (24 + 4) | 37 (25 + 12) |
| Standing out in the Gallery: entry / return (longest) | 4 / 0 (13,310 ms) | 0 / 1 (1,117 ms) | 6 / 0 (9,924 ms) |
| Mask pickup | accepted at first press, 0 s; mesh flag not readable | accepted at first press, 0 s; mesh flag not readable | accepted at first press, 0 s; mesh flag not readable |
| Run: finished / wall time | yes / 468.2 s | yes / 398.6 s | yes / 626.0 s |

**SOFTWARE drawing, Treasury walk on a cloud CPU, 320x180, 121st: run 1 controllers, run 2 tracked hands, run 3 desktop keys**

| Area | run 1 | run 2 | run 3 |
|---|---|---|---|
| Dig Camp | 400.9 / 528.3 / 4,239 (7) | 354.9 / 472.4 / 3,498 (7) | 16.6 / 400.2 / 3,082 (7) |
| Tomb Front | 503.0 / 804.2 / 4,503 (8) | 384.4 / 676.6 / 4,787 (7) | 16.0 / 198.1 / 1,956 (2) |
| Entry Ramp | 705.2 / 827.9 / 1,491 (1) | 593.1 / 673.8 / 1,442 (3) | 15.3 / 69.9 / 403 (0) |
| Hall of Pillars | 450.4 / 1760.0 / 14,296 (112) | 431.4 / 1377.6 / 11,582 (322) | 14.7 / 147.2 / 3,003 (7) |
| Treasury | 253.9 / 609.6 / 1,848 (1) | 169.5 / 497.5 / 1,456 (1) | 15.5 / 73.7 / 4,572 (4) |
| Blade Bridge | 1640.9 / 5030.6 / 6,427 (32) | 653.3 / 3604.7 / 5,132 (39) | 21.3 / 1499.7 / 1,676 (4) |
| Escape run, whole | not reached | not reached | not reached |
| Gallery, first entry: frames over 1 s / longest frame | not reached | not reached | not reached |
| Gallery, return: frames over 1 s / longest frame | not reached | not reached | not reached |
| Frames over 1 s, whole run (1 to 3 s + over 3 s) | 161 (141 + 20) | 379 (366 + 13) | 24 (21 + 3) |
| Of those, standing out 3x from the 40 frames around (1 to 3 s + over 3 s) | 23 (11 + 12) | 23 (13 + 10) | 24 (21 + 3) |
| Standing out in the Gallery: entry / return (longest) | 0 / 0 (0 ms) | 0 / 0 (0 ms) | 0 / 0 (0 ms) |
| Mask pickup | not reached | not reached | not reached |
| Run: finished / wall time | yes / 1841.2 s | yes / 3644.8 s | yes / 208.4 s |

Notes on row 1:

- The Treasury is not on the 494tc drive; its figures come from the Treasury walk (areas 1 to 5 with the Treasury), 1 run per play mode on the T4 and 1 per play mode on software drawing.
- Desktop keys: the mask's mesh flag is not readable by the probe on a desktop page (the mesh is placed only during the draw), so "mesh flag not readable" is a limit of the probe. STATED from reading the code.
- Fetched over a 5 Mbit/s link: desktop keys, whole play, 89.8 MB in 786 files (1 run); controllers, 63.9 MB in 777 files up to the stop of that run at 165 s (1 run). MEASURED.
- Software drawing, desktop keys, no wall torch, on a cloud CPU: the first run (468.2 s) has 4 frames of 11.7 to 13.3 s in the Gallery during the scorpion fight; the repeat (398.6 s, limit 3,000 s) has none there (0 torches lit, 8 links in the Gallery on the way in, longest frame 467 ms; 1 frame of 1.1 s on the return). The T4 shows none either (3 runs, and a fourth with the cause probe: 0 torches lit, 18 links in the Gallery, longest frame 461 ms, 290.7 s, limit 1,800 s). The probe of the first software run did not yet record the torch count or the link calls, so the cause of its 4 frames is UNKNOWN; it was not seen again in 1 repeat. In that run the fight took 17 loops of my drive against 7 in the repeat, and the 4 frames stand at one spot about 12 s apart, so my drive or the machine may be behind them rather than the game (STATED, a guess). A software run with the cause probe stopped at the far door of the Hall of Pillars after 235 s (the drive left one mirror unaligned on the slow frames; a stop of the drive, not a measured fault of the game).

## Row 2. Gallery freezes (frames longer than one second)

The software record to compare against (STATED by the lead and Gallery Hall): 45 over one second, longest 16.6 s, on entry; 18 on the return, longest 13.9 s; taken with the harness `tools/measure-gallery-freezes-494wh.mjs`, desktop keys, software drawing.

With my own drives on the 121st, T4, 320x180. MEASURED.

| Play mode | Wall torches | Runs | First entry: frames over 1 s / longest | Return: frames over 1 s / longest |
|---|---|---|---|---|
| Controllers | none lit | 3 | 0 / 543 to 653 ms | 0 / 74 to 738 ms |
| Tracked hands | none lit | 3 | 0 / 638 to 728 ms | 0 / 566 to 682 ms |
| Desktop keys | none lit | 3 | 0 / 350 to 408 ms | 0 / 46 to 66 ms |
| Controllers | 16 lit | 3 | 2 / 38.7 s, 27.5 s, 29.7 s | 0 / 578 to 739 ms |
| Tracked hands | 16 lit | 1 | 2 / 38.3 s | 0 / 726 ms |
| Desktop keys | 16 lit | 2 | 4 / 20.4 s and 3 / 29.9 s | 0 / 148 to 177 ms |

With the 494wh harness itself, like for like (job 4 of Orders No. 2). The harness file is byte for byte the one at `agent/measure-494wh @ b8b23a1`; it is not mine and is not pushed with this report. Desktop keys, cold from Dig Camp, 320x180, 1 run per cell. MEASURED.

| Build | Drawing | 7 legs: frames over 1 s / longest gap | return leg | while lighting | cold walk before the Gallery | program links, whole run | wall time |
|---|---|---|---|---|---|---|---|
| 121st 95371ab5 | T4 | 23 / 36,530 ms | 10 / 44,643 ms | 0 / 472 ms | 6 / 9,006 ms | 1,625 | 867.1 s |
| 9d62580 | T4 | 0 / 54 ms | 0 / 58 ms | 0 / 360 ms | 5 / 6,795 ms | 547 | 287.6 s |
| 21cecb69 | T4 | 0 / 84 ms | 0 / 45 ms | 0 / 415 ms | 6 / 8,009 ms | 547 | 305.3 s |
| 121st 95371ab5 | software, cloud CPU | 54 / 25,271 ms | 18 / 24,249 ms | 0 / 987 ms | 25 / 4,468 ms | 1,578 | 1500.4 s |
| 9d62580 | software, cloud CPU | 0 / 344 ms | 2 / 1,271 ms | 0 / 674 ms | 15 / 3,734 ms | 534 | 498.3 s |
| 21cecb69 | software, cloud CPU | 0 / 327 ms | 1 / 1,285 ms | 0 / 678 ms | 14 / 3,440 ms | 534 | 483.5 s |

- On the T4 the 121st still freezes with the harness: 23 frames over 1 s on the 7 legs (longest 36.5 s) and 10 on the return leg (longest 44.6 s). So a fast GPU does not remove the Gallery freezes; they are shader builds, done on the CPU side.
- On both candidates that hold the light count the Gallery freezes are gone on the T4 (0 and 0) and nearly gone on software drawing (0 on the 7 legs; 1 to 2 on the return leg, 1.3 s).
- Gallery Hall's own figures with the same harness on the 121st, software drawing (STATED by Gallery Hall): 7 legs 45, longest 14,562 ms; return leg 21, longest 14,168 ms.

## Row 3. First-sight freezes, and where every frame over one second falls

The software record to compare against (STATED by the lead): 11 freezes of one to three seconds.

On the T4, 121st, no wall torch lit: 15 to 16 frames over 1 s per play with controllers (7 to 8 of them between 1 and 3 s), 15 to 16 with tracked hands (6 to 8 between 1 and 3 s), 13 to 15 with desktop keys (7 to 8 between 1 and 3 s). 3 runs each. MEASURED. They fall at the same places in every run, when a new section is prepared. The tables give the length of each such frame in seconds; runs are separated by a semicolon.

Controllers, T4, 320x180, 3 runs per column (the last three columns are the candidates of job 6, all with 16 wall torches lit). MEASURED.

| Place | 121st, no wall torch | 121st, 16 torches (BEFORE) | 9d62580 | 21cecb69 | ce1211c9 |
|---|---|---|---|---|---|
| Dig Camp | 3.3 ; 4.1 ; 3.4 | 4.0 ; 3.1 ; 3.4 | 3.2 ; 3.4 ; 4.0 + 1.0 | 3.2 ; 3.3 ; 3.3 | 3.3 ; 4.0 ; 4.1 |
| Tomb Front | 2.1 ; 2.7 ; 2.2 | 2.6 ; 2.0 ; 2.2 | 2.1 ; 2.3 ; 2.9 | 2.0 ; 2.1 ; 2.1 | 2.2 ; 2.4 ; 2.7 |
| Entry Ramp | 6.7 ; 8.2 ; 6.7 | 8.3 ; 6.4 ; 6.8 | 6.3 ; 7.0 ; 8.9 | 6.5 ; 6.5 ; 6.6 | 6.7 ; 7.9 ; 8.3 |
| Hall of Pillars | 5.3 + 1.5 + 2.3 ; 6.5 + 1.7 + 2.8 ; 5.2 + 1.4 + 2.2 | 6.6 + 1.8 + 2.7 + 1.1 ; 5.0 + 1.4 + 2.2 ; 5.4 + 1.5 + 2.2 | 5.1 + 1.4 + 2.1 ; 5.3 + 1.5 + 2.4 ; 7.4 + 1.9 + 2.5 | 5.2 + 1.4 + 2.1 ; 5.4 + 1.5 + 2.2 ; 5.4 + 1.5 + 2.3 | 5.3 + 1.4 + 2.3 ; 6.0 + 1.6 + 2.6 ; 6.6 + 1.9 + 2.6 |
| Blade Bridge | 5.2 + 1.1 + 2.7 + 3.4 ; 6.3 + 1.3 + 2.7 + 4.0 ; 5.4 + 1.2 + 2.3 + 3.4 | 6.6 + 1.4 + 2.8 + 4.1 ; 4.7 + 1.4 + 2.3 + 3.5 ; 5.4 + 1.3 + 2.3 + 3.4 | 5.1 + 1.3 + 2.2 + 3.2 ; 4.8 + 1.1 + 2.3 + 3.2 ; 6.2 + 1.3 + 2.6 + 3.9 | 4.7 + 1.1 + 2.1 + 3.1 ; 5.4 + 1.3 + 2.4 + 3.4 ; 5.7 + 1.4 + 2.4 + 3.5 | 5.0 + 1.1 + 2.3 + 3.3 ; 5.9 + 1.3 + 3.0 + 3.8 ; 6.4 + 1.4 + 2.8 + 4.1 |
| Gallery of Kings | none ; none ; none | 2.9 + 38.7 ; 2.2 + 27.5 ; 2.3 + 29.7 | 2.2 ; 2.4 ; 2.7 | 2.2 ; 2.3 ; 2.7 | 2.3 + 30.5 ; 2.6 + 39.2 ; 2.9 + 38.1 |
| Run out, Burial Chamber, the mask-lift frame | 15.6 ; 18.7 ; 16.3 | 19.0 ; 14.6 ; 15.5 | none ; none ; none | none ; none ; none | 15.7 ; 18.7 ; 19.6 |
| Run out, Burial Chamber | none ; none ; none | 10.6 ; 8.0 ; 8.4 | none ; none ; none | none ; none ; none | 8.5 ; 10.5 ; 10.7 |
| Run out, Key Room | 1.1 ; 1.3 ; 1.1 | 1.3 ; 1.0 ; 1.1 | 1.1 ; 1.1 ; 1.3 | 1.0 ; 1.1 ; 1.1 | 1.1 ; 1.3 ; 1.4 |
| Run out, Blade Bridge | none ; 1.0 ; none | 1.0 ; none ; none | none ; none ; none | none ; none ; none | none ; 1.0 ; 1.0 |
| Run out, Hall of Pillars | 1.9 ; 2.2 ; 1.9 | 2.2 ; 1.8 ; 1.9 | 1.8 ; 1.8 ; 2.2 | 1.7 ; 1.9 ; 2.0 | 1.9 ; 2.3 ; 2.2 |
| Run out, Tomb Front | 6.5 + 5.2 ; 7.9 + 6.4 ; 6.8 + 5.3 | 8.4 + 6.6 ; 6.2 + 4.9 ; 6.5 + 5.2 | 6.3 + 5.1 ; 6.3 + 4.9 ; 7.8 + 6.2 | 6.0 + 4.7 ; 6.7 + 5.2 ; 6.7 + 5.3 | none ; none ; none |
| Frames over 1 s, whole play | 15 ; 16 ; 15 | 20 ; 18 ; 18 | 15 ; 15 ; 16 | 15 ; 15 ; 15 | 16 ; 17 ; 17 |

Tracked hands, T4, 320x180 (3 runs in the first column, 1 run in each other). MEASURED.

| Place | 121st hands, no torch | 121st hands, 16 torches | 9d62580 hands | 21cecb69 hands | ce1211c9 hands |
|---|---|---|---|---|---|
| Dig Camp | 3.3 + 2.2 + 2.4 ; 3.4 + 3.9 ; 4.0 + 4.4 | 4.0 + 4.6 | 3.3 + 4.2 | 3.1 + 3.9 | 3.3 + 4.0 |
| Tomb Front | 3.2 ; 3.7 ; 4.2 | 4.3 | 3.4 | 3.3 | 3.3 |
| Hall of Pillars | 4.3 + 1.9 + 2.0 ; 4.9 + 2.2 + 2.2 ; 5.6 + 2.5 + 2.4 | 5.8 + 2.6 + 2.6 | 4.5 + 2.1 + 2.0 | 4.3 + 2.0 + 2.0 | 4.5 + 1.9 + 2.0 |
| Blade Bridge | 4.9 + 1.1 + 2.2 + 3.2 ; 5.5 + 1.2 + 2.4 + 3.5 ; 6.2 + 1.3 + 2.6 + 3.9 | 6.4 + 1.4 + 2.8 + 4.2 | 4.9 + 1.1 + 2.3 + 3.4 | 5.0 + 1.1 + 2.2 + 3.2 | 5.0 + 1.2 + 2.4 + 3.4 |
| Gallery of Kings | none ; none ; none | 2.9 + 38.3 | 2.3 | 2.2 | 2.3 + 1.8 + 28.9 |
| Run out, Burial Chamber, the mask-lift frame | 14.6 ; 16.5 ; 18.2 | 18.5 | none | none | 15.4 |
| Run out, Burial Chamber | none ; none ; none | 10.0 | none | none | 8.7 |
| Run out, Key Room | 1.1 ; 1.1 ; 1.2 | 1.2 | 1.1 | 1.0 | 1.2 |
| Run out, Hall of Pillars | 1.8 ; 2.0 ; 2.1 | 2.3 | 1.9 | 1.8 | 1.8 |
| Run out, Tomb Front | 6.1 + 4.9 ; 6.9 + 5.6 ; 7.8 + 6.2 | 8.1 + 6.5 | 6.9 + 5.5 | 6.0 + 4.8 | none |
| Frames over 1 s, whole play | 16 ; 15 ; 15 | 18 | 15 | 15 | 17 |

Desktop keys, T4, 320x180 (3 runs in the first column, 2 in the second, 1 in each other). On a desktop page the mask-lift frame is counted under "Run out, Burial Chamber". MEASURED.

| Place | 121st desktop, no torch | 121st desktop, 16 torches | 9d62580 desktop | 21cecb69 desktop | ce1211c9 desktop |
|---|---|---|---|---|---|
| Dig Camp | 1.7 + 2.1 + 1.3 + 3.9 ; 1.7 + 2.2 + 1.3 + 3.9 ; 1.9 + 2.3 + 1.6 + 4.8 | 1.7 + 2.0 + 1.4 + 4.2 ; 2.1 + 2.5 + 1.6 + 5.0 | 1.7 + 2.1 + 2.1 + 1.1 + 4.1 | 1.6 + 2.1 + 1.4 + 4.1 | 2.0 + 2.4 + 1.7 + 4.9 |
| Tomb Front | 2.6 ; 2.6 ; 3.2 + 1.1 | 2.7 ; 3.4 + 1.1 | 2.7 | 2.7 | 3.2 + 1.1 |
| Hall of Pillars | 5.7 + 1.1 + 1.6 ; 5.6 + 1.3 + 1.5 ; 7.2 + 1.7 + 1.9 | 6.0 + 1.5 + 1.7 ; 7.5 + 1.8 + 2.1 | 6.1 + 1.5 + 1.7 | 5.9 + 1.4 + 1.6 | 7.3 |
| Blade Bridge | 3.6 ; 3.7 ; 4.3 | 3.7 ; 4.6 | 3.7 | 3.6 | 4.3 |
| Gallery of Kings | none ; none ; none | 20.4 + 8.2 + 16.0 + 7.5 ; 29.9 + 10.3 + 23.7 | none | none | 32.2 + 18.9 + 23.9 + 6.7 |
| Run out, Burial Chamber | 17.1 ; 16.8 ; 21.0 | 18.4 ; 22.7 | none | none | 13.9 |
| Run out, Key Room | 1.1 ; none ; 1.2 | 1.1 ; 1.3 | 1.0 | 1.0 | 1.3 |
| Run out, Hall of Pillars | 1.9 ; 1.8 ; 2.1 | 1.9 ; 2.3 | 1.8 | 1.8 | 2.2 |
| Run out, Tomb Front | 7.2 + 5.8 ; 7.1 + 5.7 ; 8.8 + 7.4 | 7.5 + 6.2 ; 9.6 + 8.0 | 7.5 + 6.2 | 7.6 + 6.2 | none |
| Frames over 1 s, whole play | 14 ; 13 ; 15 | 18 ; 18 | 14 | 13 | 15 |

Software drawing, 121st, controllers, 320x180, 1 run each. MEASURED. Frames over 1 s that stand out: cloud CPU, no wall torch 35 (22 of 1 to 3 s, 13 over 3 s); cloud CPU, 16 torches 45 (26 + 19); own machine, 16 torches 32 (21 + 11); own machine, no wall torch 25 (17 + 8). In the Gallery on first entry with 16 torches: 6 standing out on each machine, longest 20.7 s (cloud CPU) and 13.4 s (own machine).

Software drawing, 121st, tracked hands, 320x180, cloud CPU, no wall torch, 1 run of 9,491 s. MEASURED. 2,732 frames over 1 s, of which 35 stand out (20 of 1 to 3 s, 15 over 3 s): the same count as controllers on the same machine type (35). None stands out in the Gallery, on first entry or on the return (first entry: 8 frames over 1 s, longest 1.7 s, against a median of 474 ms there). The longest: 12.6 s in the Hall of Pillars on the way in, 9.8 s and 11.0 s in the Burial Chamber right after the mask lift, 5.9 s in the Burial Chamber on the run out, 4.1 to 5.1 s on the Blade Bridge, 3.3 and 3.9 s at Tomb Front on the run out. Tracked hands are slower than controllers in a steady frame on software drawing (Blade Bridge median 1,137 ms against 158 ms), which is why the run is 3.3 times as long.

## Row 4. Fresh-page mask-lift wait

In a whole walk (cache off, fresh page at Dig Camp), 121st, T4: the mask pickup was accepted at the first press with a wait of 0 s in every finished run, in all three play modes, and with controllers and tracked hands the mask's mesh was drawn in the same frame (0 ms after). This held on a 10 Mbit/s link (controllers and tracked hands, 1 run each) and on a 5 Mbit/s link (desktop keys, 1 run). MEASURED. For information: Dig Camp's cold real walk agrees (wait 0 s, 0 blank frames; STATED by the lead). On software drawing it is the same in every finished whole walk: accepted at the first press, wait 0 s (controllers 4 runs, tracked hands 1 run, desktop keys 3 runs). MEASURED.

On a fresh page seeded at the sarcophagus with the mask lifted at once (job 3 of Orders No. 2; `tools/measure-494xa/seeded-mask-lift.mjs`), cache off, T4, 320x180, 1 run per row. The wait is from the first press, which the game answers with "lift_mask_waiting", to the press it accepts. MEASURED.

| Commit | Play mode | Link | Wait | Sections still pending at the first press |
|---|---|---|---|---|
| 121st `95371ab5` | Controllers | not throttled | 14.0 s | ramp_corridors, pillars_treasury |
| 121st `95371ab5` | Tracked hands | not throttled | 15.4 s | ramp_corridors, pillars_treasury |
| 121st `95371ab5` | Controllers | 10 Mbit/s | 33.4 s | ramp_corridors, pillars_treasury, escape |
| 121st `95371ab5` | Controllers | 5 Mbit/s | 59.4 s | ramp_corridors, pillars_treasury, escape |
| 121st `95371ab5` | Controllers | 2 Mbit/s | 91.8 s | ramp_corridors, pillars_treasury, escape |
| live-only candidate `21cecb69` | Controllers | not throttled | 14.8 s | ramp_corridors, pillars_treasury |

In every seeded run the mask's mesh showed in the same frame as the accepted press. The wait on a seeded page is the time the sections behind the walker need to arrive and be prepared; a player who walks in from Dig Camp has them already, which is why the whole walk reads 0 s.

## Job 1 and job 6. BEFORE and AFTER on the candidates

BEFORE is the 121st `95371ab5` with 16 wall torches lit. All on the T4, 320x180, link not throttled. MEASURED. The tables under Row 3 give every frame in every play mode; this is the summary, and its ranges are over the 3 controller runs of each build.

| Commit | What it is | Page code | Runs | Gallery, first entry | Mask-lift frame | Burial Chamber on the run out | Tomb Front on the run out (the canyon mouth) | Frames over 1 s, whole play (controllers) |
|---|---|---|---|---|---|---|---|---|
| `95371ab5` | the 121st, BEFORE | `index-DgZPtPdS.js` | 3 controllers, 1 hands, 2 desktop | 2.2 to 2.9 s and 27.5 to 38.7 s | 14.6 to 19.0 s | 8.0 to 10.6 s | 6.2 to 8.4 s and 4.9 to 6.6 s | 18 to 20 |
| `9d6258047885e00c5d5ea6bb215d39cc0ecc6ba2` | Gallery Hall's proof, light count held | `index-BuIpsdN0.js` | 3 controllers, 1 hands, 1 desktop | 2.2 to 2.7 s only | gone | gone | 6.3 to 7.8 s and 4.9 to 6.2 s, unchanged | 15 to 16 |
| `21cecb6983b203755ba16bb74065f6dd90036a84` | Gallery Hall's live-only cap | `index-fwdvQT-p.js` | 3 controllers, 1 hands, 1 desktop | 2.2 to 2.7 s only | gone | gone | 6.0 to 6.7 s and 4.7 to 5.3 s, unchanged | 15 |
| `ce1211c9985edc49e3d4c43aaa7c195514c37a30` | Escape's 494xg | `index-D9TM5TQO.js` | 3 controllers, 1 hands, 1 desktop | 2.3 to 2.9 s and 30.5 to 39.2 s, unchanged | 15.7 to 19.6 s, unchanged | 8.5 to 10.7 s, unchanged | gone | 16 to 17 |

Answers to the lead's questions on `9d62580`:

- The 38.7 s Gallery frame goes. The 2.2 to 2.9 s Gallery frame stays (it is on the approach, at one torch lit).
- The 10.6 s Burial Chamber frame on the run out goes.
- The mask-lift frame goes (14.6 to 19.0 s before, no frame over 1 s after).
- Hall of Pillars, Blade Bridge and the canyon-mouth frames do not change.
- Tracked hands and desktop keys show the same change (1 run each).
- The live-only candidate `21cecb69` reads the same as `9d62580` in all three play modes and with the harness.
- Escape's `ce1211c9` removes the two Tomb Front frames on the run out in 5 of 5 runs (3 controllers, 1 tracked hands, 1 desktop keys). With controllers and tracked hands nothing else changes. In its one desktop run the Hall of Pillars shows 1 frame over 1 s on the way in instead of 3 (83 links there against 91 to 95 on the other two candidates); 1 run, not explained.
- The two kinds of candidate remove different frames; neither removes the other's.
- The 123rd merge was not mailed to me; it is NOT MEASURED.

## Job 2. The cause table for each frame over one second

One cause run per build (`DTE_CAUSE=1`): the probe counts GPU objects at the WebGL calls, reads the scene's mesh count once a second and takes a browser trace for garbage collection and script compile. "a>b" is before>after the frame. T4, 320x180, 16 wall torches lit. MEASURED. Rows before the Tomb Front include page-load frames before the headset session starts.

The 121st `95371ab5`, controllers, 1 run (299.4 s):

| # | Where | Game state | Frame | Links | In shader build calls | Programs | Textures | Buffers | Vertex arrays | Draw calls (before > frame > after) | Triangles (before > frame > after) | Scene meshes | GC | Script compile | Torches lit | Scorpion |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Dig Camp | camp_arrival | 1,742 ms | 24 | 0 ms | 0>24 | 4>4 | 0>0 | 0>0 | 0>0>17 | 0>0>810 | ?>34 | 23 ms | 61 ms | 0 | asleep |
| 2 | Dig Camp | camp_arrival | 2,171 ms | 12 | 1,901 ms | 52>64 | 14>81 | 15>117 | 10>33 | 0>41>0 | 0>69,678>0 | 34>34 | 0 ms | 2 ms | 0 | asleep |
| 3 | Dig Camp | camp_arrival | 3,258 ms | 25 | 3,072 ms | 64>89 | 81>97 | 117>172 | 33>71 | 0>76>76 | 0>230,314>230,314 | 34>56 | 0 ms | 7 ms | 0 | asleep |
| 4 | Tomb Front | front_door_seal | 1,985 ms | 26 | 1,905 ms | 208>234 | 338>341 | 408>674 | 132>204 | 140>298>298 | 314,390>554,538>554,538 | 151>151 | 2 ms | 0 ms | 0 | asleep |
| 5 | Tomb Front | front_door_open | 6,800 ms | 64 | 6,639 ms | 255>319 | 347>347 | 674>674 | 204>321 | 296>296>296 | 553,930>553,930>553,930 | 151>151 | 4 ms | 0 ms | 0 | asleep |
| 6 | Hall of Pillars | pillars_entry | 4,836 ms | 18 | 4,773 ms | 363>381 | 419>419 | 679>679 | 324>357 | 92>84>84 | 249,574>229,268>229,268 | 152>152 | 2 ms | 0 ms | 0 | asleep |
| 7 | Hall of Pillars | pillars_lit | 1,356 ms | 5 | 1,325 ms | 384>389 | 420>420 | 689>689 | 361>366 | 78>92>94 | 203,336>226,844>227,612 | 152>151 | 0 ms | 0 ms | 0 | asleep |
| 8 | Hall of Pillars | pillars_lit | 2,083 ms | 15 | 2,043 ms | 392>407 | 424>424 | 689>689 | 366>419 | 84>212>212 | 200,460>405,008>405,008 | 151>152 | 0 ms | 0 ms | 0 | asleep |
| 9 | Blade Bridge | pillars_mirrors_aligned | 5,001 ms | 24 | 4,926 ms | 450>474 | 564>566 | 1,412>1,416 | 558>598 | 428>476>477 | 746,292>895,319>905,781 | 178>179 | 0 ms | 0 ms | 0 | asleep |
| 10 | Blade Bridge | pillars_mirrors_aligned | 1,110 ms | 8 | 1,065 ms | 478>486 | 566>566 | 1,416>1,416 | 607>622 | 473>493>530 | 893,107>926,574>959,934 | 179>179 | 0 ms | 0 ms | 0 | asleep |
| 11 | Blade Bridge | pillars_mirrors_aligned | 2,166 ms | 9 | 2,114 ms | 486>495 | 566>566 | 1,416>1,416 | 622>648 | 493>530>451 | 926,574>959,934>746,548 | 179>179 | 0 ms | 0 ms | 0 | asleep |
| 12 | Blade Bridge | pillars_mirrors_aligned | 3,147 ms | 12 | 3,088 ms | 495>507 | 566>568 | 1,416>1,449 | 648>679 | 530>451>426 | 959,934>746,548>741,526 | 179>179 | 2 ms | 0 ms | 0 | asleep |
| 13 | Gallery | gallery_approaching | 2,156 ms | 11 | 2,106 ms | 513>524 | 574>574 | 1,458>1,470 | 690>735 | 108>195>192 | 351,080>501,247>511,839 | 179>178 | 3 ms | 0 ms | 1 | asleep |
| 14 | Gallery | gallery_scorpion_fight | 27,081 ms | 85 | 26,875 ms | 535>620 | 579>579 | 1,534>1,544 | 843>1,043 | 130>584>584 | 482,980>847,564>847,564 | 178>178 | 12 ms | 0 ms | 12 | awake |
| 15 | escape, Burial Chamber (mask lift) | escape_burial_start | 14,726 ms | 68 | 14,568 ms | 719>787 | 597>598 | 1,643>1,653 | 1,195>1,358 | 90>506>506 | 233,956>862,194>862,194 | 178>178 | 7 ms | 0 ms | 16 | dead |
| 16 | escape, Burial Chamber | escape_burial_run | 7,999 ms | 52 | 7,873 ms | 787>839 | 598>599 | 1,653>1,657 | 1,366>1,474 | 464>708>708 | 753,762>1,037,994>1,037,994 | 178>178 | 4 ms | 0 ms | 16 | dead |
| 17 | escape, Key Room | escape_keyroom_start | 1,075 ms | 7 | 328 ms | 844>851 | 592>599 | 1,665>1,712 | 1,509>1,520 | 318>308>308 | 506,664>476,078>476,078 | 179>179 | 11 ms | 10 ms | 16 | dead |
| 18 | escape, Hall of Pillars | escape_pillars_run | 1,790 ms | 8 | 1,740 ms | 867>875 | 599>599 | 1,718>1,719 | 1,541>1,563 | 186>228>220 | 422,356>501,846>500,566 | 178>178 | 0 ms | 0 ms | 16 | dead |
| 19 | escape, Tomb Front | escape_tomb_front | 6,025 ms | 27 | 5,942 ms | 875>902 | 599>599 | 1,719>1,725 | 1,563>1,611 | 112>116>116 | 295,322>309,606>309,606 | 178>178 | 2 ms | 0 ms | 16 | dead |
| 20 | escape, Tomb Front | escape_tomb_front | 4,757 ms | 17 | 4,706 ms | 902>919 | 564>564 | 1,725>1,725 | 1,611>1,644 | 82>82>82 | 239,700>239,700>239,700 | 178>178 | 0 ms | 0 ms | 16 | dead |

The 121st `95371ab5`, desktop keys, 1 run (386.3 s):

| # | Where | Game state | Frame | Links | In shader build calls | Programs | Textures | Buffers | Vertex arrays | Draw calls (before > frame > after) | Triangles (before > frame > after) | Scene meshes | GC | Script compile | Torches lit | Scorpion |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Dig Camp | camp_arrival | 1,525 ms | 12 | 553 ms | 24>35 | 4>14 | 0>15 | 0>10 | 0>17>0 | 0>810>0 | ?>21 | 0 ms | 14 ms | 0 | asleep |
| 2 | Dig Camp | camp_arrival | 2,050 ms | 12 | 1,752 ms | 52>64 | 14>81 | 15>117 | 10>33 | 0>41>0 | 0>69,678>0 | 34>57 | 0 ms | 1 ms | 0 | asleep |
| 3 | Dig Camp | camp_arrival | 1,384 ms | 3 | 1,285 ms | 89>92 | 129>138 | 251>273 | 65>68 | 0>32>32 | 0>81,811>81,811 | 57>89 | 0 ms | 2 ms | 0 | asleep |
| 4 | Dig Camp | camp_torch_lit | 4,108 ms | 37 | 4,017 ms | 199>236 | 338>338 | 748>748 | 241>294 | 88>83>0 | 186,665>183,340>0 | 151>151 | 2 ms | 0 ms | 0 | asleep |
| 5 | Tomb Front | front_door_open | 2,679 ms | 21 | 2,620 ms | 362>383 | 541>541 | 1,311>1,341 | 482>528 | 82>135>135 | 180,000>259,801>259,801 | 179>179 | 1 ms | 0 ms | 0 | asleep |
| 6 | Hall of Pillars | pillars_entry | 5,779 ms | 20 | 5,713 ms | 389>409 | 543>543 | 1,353>1,353 | 553>597 | 90>85>0 | 177,684>167,503>0 | 179>179 | 0 ms | 0 ms | 0 | asleep |
| 7 | Hall of Pillars | pillars_entry | 1,399 ms | 5 | 1,379 ms | 409>414 | 543>543 | 1,353>1,353 | 597>602 | 85>63>63 | 167,503>119,973>119,973 | 179>179 | 0 ms | 0 ms | 0 | asleep |
| 8 | Hall of Pillars | pillars_lit | 1,584 ms | 11 | 1,558 ms | 416>427 | 547>547 | 1,371>1,371 | 609>635 | 0>108>104 | 0>192,319>192,255 | 179>179 | 0 ms | 0 ms | 0 | asleep |
| 9 | Blade Bridge | pillars_mirrors_aligned | 3,639 ms | 13 | 3,590 ms | 491>504 | 563>566 | 1,496>1,529 | 770>801 | 0>241>0 | 0>389,456>0 | 179>179 | 1 ms | 0 ms | 0 | asleep |
| 10 | Gallery | gallery_scorpion_defeated | 22,164 ms | 45 | 22,029 ms | 525>570 | 578>578 | 1,630>1,630 | 911>980 | 0>160>0 | 0>490,615>0 | 178>178 | 4 ms | 0 ms | 12 | dead |
| 11 | Gallery | gallery_scorpion_defeated | 7,843 ms | 23 | 7,765 ms | 570>593 | 578>578 | 1,630>1,630 | 980>1,020 | 157>84>0 | 490,435>385,810>0 | 178>178 | 3 ms | 0 ms | 12 | dead |
| 12 | Gallery | gallery_scorpion_defeated | 17,395 ms | 35 | 17,289 ms | 594>629 | 578>578 | 1,630>1,630 | 1,032>1,088 | 0>133>0 | 0>550,999>0 | 178>178 | 3 ms | 0 ms | 12 | dead |
| 13 | Gallery | gallery_scorpion_defeated | 7,230 ms | 23 | 7,156 ms | 629>652 | 578>578 | 1,630>1,630 | 1,088>1,128 | 0>83>0 | 0>391,118>0 | 178>178 | 2 ms | 0 ms | 12 | dead |
| 14 | escape, Burial Chamber | escape_burial_start | 17,001 ms | 68 | 16,806 ms | 659>727 | 595>596 | 1,671>1,686 | 1,139>1,280 | 0>377>376 | 0>634,766>634,046 | 179>178 | 10 ms | 0 ms | 14 | dead |
| 15 | escape, Key Room | escape_keyroom_start | 1,085 ms | 9 | 323 ms | 735>744 | 589>596 | 1,694>1,741 | 1,310>1,325 | 151>161>160 | 249,058>258,192>258,168 | 178>179 | 8 ms | 12 ms | 14 | dead |
| 16 | escape, Hall of Pillars | escape_pillars_run | 1,819 ms | 8 | 1,792 ms | 759>767 | 596>596 | 1,747>1,748 | 1,343>1,365 | 0>122>122 | 0>275,300>275,300 | 178>178 | 0 ms | 0 ms | 14 | dead |
| 17 | escape, Tomb Front | escape_tomb_front | 7,439 ms | 29 | 7,346 ms | 767>796 | 596>596 | 1,748>1,754 | 1,365>1,414 | 64>66>66 | 169,274>176,416>176,416 | 178>178 | 2 ms | 0 ms | 14 | dead |
| 18 | escape, Tomb Front | escape_tomb_front | 6,159 ms | 19 | 6,101 ms | 796>815 | 561>561 | 1,754>1,754 | 1,414>1,442 | 41>41>41 | 136,665>136,665>136,665 | 178>178 | 1 ms | 0 ms | 14 | dead |

`9d62580`, controllers, 1 run (230.0 s):

| # | Where | Game state | Frame | Links | In shader build calls | Programs | Textures | Buffers | Vertex arrays | Draw calls (before > frame > after) | Triangles (before > frame > after) | Scene meshes | GC | Script compile | Torches lit | Scorpion |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Dig Camp | camp_arrival | 1,715 ms | 24 | 0 ms | 0>24 | 4>4 | 0>0 | 0>0 | 0>0>17 | 0>0>810 | ?>22 | 18 ms | 62 ms | 0 | asleep |
| 2 | Dig Camp | camp_arrival | 2,057 ms | 12 | 1,771 ms | 52>64 | 14>81 | 15>117 | 10>33 | 0>41>0 | 0>69,678>0 | 34>34 | 0 ms | 1 ms | 0 | asleep |
| 3 | Dig Camp | camp_arrival | 3,314 ms | 25 | 3,149 ms | 64>89 | 81>97 | 117>172 | 33>71 | 0>76>76 | 0>230,314>230,314 | 34>56 | 0 ms | 8 ms | 0 | asleep |
| 4 | Tomb Front | front_door_seal | 2,222 ms | 26 | 2,115 ms | 184>210 | 294>297 | 408>595 | 132>180 | 140>236>236 | 314,390>468,364>468,364 | 151>151 | 1 ms | 0 ms | 0 | asleep |
| 5 | Entry Ramp | ramp_top | 6,713 ms | 57 | 6,583 ms | 250>307 | 348>348 | 674>674 | 204>313 | 276>276>276 | 491,222>491,222>491,222 | 152>152 | 4 ms | 0 ms | 0 | asleep |
| 6 | Hall of Pillars | pillars_entry | 5,216 ms | 17 | 5,157 ms | 335>352 | 378>378 | 679>679 | 316>349 | 92>84>84 | 249,574>229,268>229,268 | 152>152 | 0 ms | 0 ms | 0 | asleep |
| 7 | Hall of Pillars | pillars_lit | 1,439 ms | 5 | 1,418 ms | 353>358 | 379>379 | 689>689 | 353>358 | 78>92>92 | 203,336>226,844>226,844 | 152>151 | 0 ms | 0 ms | 0 | asleep |
| 8 | Hall of Pillars | pillars_lit | 2,197 ms | 15 | 2,155 ms | 363>378 | 382>382 | 689>689 | 358>411 | 84>212>212 | 200,460>405,008>405,008 | 151>151 | 1 ms | 0 ms | 0 | asleep |
| 9 | Blade Bridge | pillars_mirrors_aligned | 5,158 ms | 26 | 5,066 ms | 414>440 | 521>526 | 1,286>1,290 | 515>557 | 380>428>429 | 698,560>847,587>858,049 | 172>173 | 0 ms | 0 ms | 0 | asleep |
| 10 | Blade Bridge | pillars_mirrors_aligned | 1,258 ms | 8 | 1,220 ms | 445>453 | 526>526 | 1,290>1,290 | 566>581 | 425>445>482 | 845,375>878,842>912,202 | 173>173 | 0 ms | 0 ms | 0 | asleep |
| 11 | Blade Bridge | pillars_mirrors_aligned | 2,335 ms | 9 | 2,288 ms | 453>462 | 526>526 | 1,290>1,290 | 581>607 | 445>482>403 | 878,842>912,202>698,816 | 173>173 | 0 ms | 0 ms | 0 | asleep |
| 12 | Blade Bridge | pillars_mirrors_aligned | 3,384 ms | 12 | 3,332 ms | 462>474 | 526>528 | 1,290>1,323 | 607>638 | 482>403>378 | 912,202>698,816>693,794 | 173>179 | 2 ms | 0 ms | 0 | asleep |
| 13 | Gallery | gallery_approaching | 2,322 ms | 11 | 2,278 ms | 503>514 | 574>574 | 1,458>1,470 | 682>727 | 108>195>192 | 351,080>501,247>511,839 | 179>178 | 0 ms | 0 ms | 1 | asleep |
| 14 | escape, Key Room | escape_keyroom_start | 1,103 ms | 7 | 335 ms | 626>633 | 592>599 | 1,665>1,712 | 1,030>1,041 | 318>308>308 | 506,664>476,078>476,078 | 178>178 | 9 ms | 11 ms | 16 | dead |
| 15 | escape, Hall of Pillars | escape_pillars_run | 1,861 ms | 8 | 1,830 ms | 644>652 | 599>599 | 1,718>1,719 | 1,057>1,079 | 186>228>220 | 422,356>501,846>500,566 | 178>178 | 0 ms | 0 ms | 16 | dead |
| 16 | escape, Tomb Front | escape_tomb_front | 6,997 ms | 27 | 6,915 ms | 652>679 | 599>599 | 1,719>1,725 | 1,079>1,127 | 112>116>116 | 295,322>309,606>309,606 | 178>178 | 0 ms | 0 ms | 16 | dead |
| 17 | escape, Tomb Front | escape_tomb_front | 5,133 ms | 17 | 5,072 ms | 679>696 | 564>564 | 1,725>1,725 | 1,127>1,160 | 82>82>82 | 239,700>239,700>239,700 | 178>178 | 2 ms | 0 ms | 16 | dead |

Live-only candidate `21cecb69`, controllers, 1 run (234.2 s):

| # | Where | Game state | Frame | Links | In shader build calls | Programs | Textures | Buffers | Vertex arrays | Draw calls (before > frame > after) | Triangles (before > frame > after) | Scene meshes | GC | Script compile | Torches lit | Scorpion |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Dig Camp | camp_arrival | 2,119 ms | 12 | 703 ms | 24>35 | 4>14 | 0>15 | 0>10 | 0>17>0 | 0>810>0 | 22>21 | 0 ms | 19 ms | 0 | asleep |
| 2 | Dig Camp | camp_arrival | 2,002 ms | 12 | 1,708 ms | 52>64 | 14>81 | 15>117 | 10>33 | 0>41>0 | 0>69,678>0 | 34>56 | 0 ms | 1 ms | 0 | asleep |
| 3 | Dig Camp | camp_arrival | 3,318 ms | 25 | 3,163 ms | 64>89 | 81>97 | 117>172 | 33>71 | 0>76>76 | 0>230,314>230,314 | 34>57 | 0 ms | 7 ms | 0 | asleep |
| 4 | Tomb Front | front_door_seal | 2,080 ms | 26 | 2,006 ms | 180>206 | 294>297 | 408>595 | 132>180 | 140>236>236 | 314,390>468,364>468,364 | 151>151 | 1 ms | 0 ms | 0 | asleep |
| 5 | Entry Ramp | ramp_past_trap | 6,611 ms | 55 | 6,488 ms | 250>305 | 351>351 | 679>679 | 205>313 | 270>270>270 | 469,922>469,922>469,922 | 152>151 | 4 ms | 0 ms | 0 | asleep |
| 6 | Hall of Pillars | pillars_entry | 5,379 ms | 17 | 5,321 ms | 332>349 | 361>361 | 679>679 | 315>348 | 92>84>84 | 249,574>229,268>229,268 | 152>151 | 0 ms | 0 ms | 0 | asleep |
| 7 | Hall of Pillars | pillars_lit | 1,533 ms | 5 | 1,499 ms | 349>354 | 362>362 | 689>689 | 352>357 | 78>92>92 | 203,336>226,844>226,844 | 152>151 | 0 ms | 0 ms | 0 | asleep |
| 8 | Hall of Pillars | pillars_lit | 2,288 ms | 15 | 2,246 ms | 360>375 | 379>379 | 689>689 | 357>410 | 84>212>212 | 200,460>405,008>405,008 | 151>152 | 1 ms | 0 ms | 0 | asleep |
| 9 | Blade Bridge | pillars_mirrors_aligned | 5,721 ms | 26 | 5,646 ms | 402>428 | 492>494 | 1,286>1,290 | 514>556 | 380>428>429 | 698,560>847,587>858,049 | 172>173 | 2 ms | 0 ms | 0 | asleep |
| 10 | Blade Bridge | pillars_mirrors_aligned | 1,392 ms | 8 | 1,341 ms | 433>441 | 497>497 | 1,290>1,290 | 565>580 | 425>445>482 | 845,375>878,842>912,202 | 173>173 | 0 ms | 0 ms | 0 | asleep |
| 11 | Blade Bridge | pillars_mirrors_aligned | 2,404 ms | 9 | 2,352 ms | 441>450 | 497>498 | 1,290>1,290 | 580>606 | 445>482>403 | 878,842>912,202>698,816 | 173>173 | 3 ms | 0 ms | 0 | asleep |
| 12 | Blade Bridge | pillars_mirrors_aligned | 3,507 ms | 12 | 3,445 ms | 450>462 | 498>500 | 1,290>1,323 | 606>637 | 482>403>378 | 912,202>698,816>693,794 | 173>173 | 2 ms | 0 ms | 0 | asleep |
| 13 | Gallery | gallery_approaching | 2,658 ms | 11 | 2,596 ms | 501>512 | 574>574 | 1,458>1,470 | 681>726 | 108>195>192 | 351,080>501,247>511,839 | 179>178 | 0 ms | 0 ms | 1 | asleep |
| 14 | escape, Key Room | escape_keyroom_start | 1,103 ms | 7 | 332 ms | 624>631 | 592>599 | 1,665>1,712 | 1,029>1,040 | 318>308>308 | 506,664>476,078>476,078 | 178>178 | 10 ms | 11 ms | 16 | dead |
| 15 | escape, Hall of Pillars | escape_pillars_run | 2,000 ms | 8 | 1,959 ms | 642>650 | 599>599 | 1,718>1,719 | 1,056>1,078 | 186>228>220 | 422,356>501,846>500,566 | 178>178 | 2 ms | 0 ms | 16 | dead |
| 16 | escape, Tomb Front | escape_tomb_front | 6,659 ms | 27 | 6,575 ms | 650>677 | 599>599 | 1,719>1,725 | 1,078>1,126 | 112>116>116 | 295,322>309,606>309,606 | 178>178 | 6 ms | 0 ms | 16 | dead |
| 17 | escape, Tomb Front | escape_tomb_front | 5,319 ms | 17 | 5,256 ms | 677>694 | 564>564 | 1,725>1,725 | 1,126>1,159 | 82>82>82 | 239,700>239,700>239,700 | 178>178 | 2 ms | 0 ms | 16 | dead |

Escape's `ce1211c9`, controllers, 1 run (350.2 s):

| # | Where | Game state | Frame | Links | In shader build calls | Programs | Textures | Buffers | Vertex arrays | Draw calls (before > frame > after) | Triangles (before > frame > after) | Scene meshes | GC | Script compile | Torches lit | Scorpion |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Dig Camp | camp_arrival | 2,114 ms | 12 | 710 ms | 24>35 | 4>14 | 0>15 | 0>10 | 0>17>0 | 0>810>0 | 22>34 | 0 ms | 20 ms | 0 | asleep |
| 2 | Dig Camp | camp_arrival | 2,501 ms | 12 | 2,105 ms | 52>64 | 14>81 | 15>117 | 10>33 | 0>41>0 | 0>69,678>0 | 34>34 | 4 ms | 2 ms | 0 | asleep |
| 3 | Dig Camp | camp_arrival | 4,149 ms | 25 | 3,931 ms | 64>89 | 81>97 | 117>172 | 33>71 | 0>76>76 | 0>230,314>230,314 | 34>56 | 0 ms | 10 ms | 0 | asleep |
| 4 | Tomb Front | front_door_seal | 2,733 ms | 26 | 2,494 ms | 193>219 | 300>303 | 408>674 | 132>204 | 140>298>298 | 314,390>554,538>554,538 | 151>151 | 2 ms | 0 ms | 0 | asleep |
| 5 | Entry Ramp | ramp_top | 8,270 ms | 57 | 8,099 ms | 256>313 | 348>348 | 674>674 | 204>314 | 282>280>280 | 498,466>496,978>496,978 | 152>152 | 5 ms | 0 ms | 0 | asleep |
| 6 | Hall of Pillars | pillars_entry | 6,635 ms | 17 | 6,565 ms | 344>361 | 381>381 | 679>679 | 317>350 | 92>84>84 | 249,574>229,268>229,268 | 152>151 | 0 ms | 0 ms | 0 | asleep |
| 7 | Hall of Pillars | pillars_lit | 1,854 ms | 5 | 1,691 ms | 362>367 | 382>382 | 689>689 | 354>359 | 78>92>92 | 203,336>226,844>226,844 | 152>151 | 0 ms | 0 ms | 0 | asleep |
| 8 | Hall of Pillars | pillars_lit | 2,626 ms | 15 | 2,572 ms | 380>395 | 420>420 | 689>689 | 359>412 | 84>212>212 | 200,460>405,008>405,008 | 151>151 | 0 ms | 0 ms | 0 | asleep |
| 9 | Blade Bridge | pillars_mirrors_aligned | 6,355 ms | 24 | 6,224 ms | 443>467 | 551>553 | 1,412>1,416 | 551>591 | 428>476>477 | 746,292>895,319>905,781 | 178>179 | 2 ms | 0 ms | 0 | asleep |
| 10 | Blade Bridge | pillars_mirrors_aligned | 1,413 ms | 8 | 1,366 ms | 471>479 | 555>555 | 1,416>1,416 | 600>615 | 473>493>530 | 893,107>926,574>959,934 | 179>179 | 0 ms | 0 ms | 0 | asleep |
| 11 | Blade Bridge | pillars_mirrors_aligned | 2,810 ms | 9 | 2,731 ms | 479>488 | 555>556 | 1,416>1,416 | 615>641 | 493>530>451 | 926,574>959,934>746,548 | 179>179 | 5 ms | 0 ms | 0 | asleep |
| 12 | Blade Bridge | pillars_mirrors_aligned | 4,058 ms | 12 | 3,986 ms | 488>500 | 556>558 | 1,416>1,449 | 641>672 | 530>451>426 | 959,934>746,548>741,526 | 179>179 | 3 ms | 0 ms | 0 | asleep |
| 13 | Gallery | gallery_approaching | 2,895 ms | 11 | 2,828 ms | 506>517 | 574>574 | 1,458>1,470 | 683>728 | 108>195>192 | 351,080>501,247>511,839 | 179>178 | 4 ms | 0 ms | 1 | asleep |
| 14 | Gallery | gallery_scorpion_fight | 38,056 ms | 85 | 37,784 ms | 528>613 | 579>579 | 1,534>1,544 | 836>1,036 | 130>584>584 | 482,980>847,564>847,564 | 178>178 | 19 ms | 0 ms | 12 | awake |
| 15 | escape, Burial Chamber (mask lift) | escape_burial_start | 19,606 ms | 68 | 19,357 ms | 712>780 | 597>598 | 1,643>1,653 | 1,188>1,351 | 90>506>506 | 233,956>862,194>862,194 | 178>178 | 20 ms | 0 ms | 16 | dead |
| 16 | escape, Burial Chamber | escape_burial_run | 10,687 ms | 52 | 10,511 ms | 780>832 | 598>599 | 1,653>1,657 | 1,359>1,467 | 464>708>708 | 753,762>1,037,994>1,037,994 | 178>178 | 9 ms | 0 ms | 16 | dead |
| 17 | escape, Key Room | escape_keyroom_start | 1,402 ms | 7 | 439 ms | 837>844 | 592>599 | 1,665>1,712 | 1,502>1,513 | 318>308>308 | 506,664>476,078>476,078 | 179>179 | 14 ms | 17 ms | 16 | dead |
| 18 | escape, Blade Bridge | escape_bridge_span_run | 1,012 ms | 8 | 926 ms | 849>857 | 599>599 | 1,712>1,712 | 1,518>1,527 | 214>280>276 | 362,862>542,724>539,788 | 178>178 | 0 ms | 1 ms | 16 | dead |
| 19 | escape, Hall of Pillars | escape_pillars_run | 2,231 ms | 8 | 2,183 ms | 857>865 | 599>599 | 1,718>1,719 | 1,530>1,552 | 186>228>220 | 422,356>501,846>500,566 | 178>178 | 0 ms | 0 ms | 16 | dead |

What the tables say:

- Every frame over one second is a shader-build frame. The time inside the shader build calls is 84 % or more of the frame in every row but two kinds, and 99 % in the long Gallery and mask-lift frames. The two kinds are the first page-load frame (0 to 36 %) and the Key Room frame on the run out (30 to 31 %, about 0.33 s of 1.1 s; that frame also adds 7 textures and 47 buffers).
- Garbage collection is 0 to 23 ms and script compile 0 to 62 ms in every such frame. Neither is a cause.
- In the long Gallery, mask-lift and Burial frames of the 121st the textures rise by 0 to 1, the buffers by 4 to 10 and the scene meshes not at all. Programs do rise: 85 links in the long Gallery frame, 68 in the mask-lift frame, 52 in the Burial frame.
- The long Gallery frame falls when the torch count reaches 12 (controllers); on the desktop walk it is split into four frames at 12 torches.
- Programs built in a whole play (cause runs, controllers, 1 each): 919 on the 121st, 696 on `9d62580`, 694 on the live-only candidate, 865 on `ce1211c9`.

## What each long frame builds, and whether it is ever drawn with

The probe reads, at each program-link call, the material name three.js writes at the head of the shader text, then counts every draw call made with that program by the framebuffer it goes to (0 = the page's canvas = the headset's picture). T4, controllers, 320x180, 16 wall torches lit; names: 2 runs per build; use: 1 run per build (121st 285.1 s, live-only candidate 281.8 s). MEASURED unless marked.

| Programs built in a whole play | 121st `95371ab5` | Live-only candidate `21cecb69` |
|---|---|---|
| Built | 913 | 703 |
| Later drawn to the picture | 593 | 394 |
| Later drawn only off-screen | 110 | 111 |
| Drawn once, in the second they were built, never again | 87 | 79 |
| Never drawn with | 123 | 119 |

- The long Gallery frame of the 121st (29.3 s in this run, 85 programs): 84 of the 85 were later drawn to the picture (pillars 16, bridge 12, ramp 11 to 12, arch 10, keyroom 8 and others). It is the tomb behind the walker rebuilt at once when the torch count passes a light step. The cap removes the frame because the rebuild is no longer asked for.
- The mask-lift frame of the 121st (15.3 s, 68 links: burial 18, arch 10, escape 10, scorpion 6 and others) and the Burial frame on the run out (8.5 s, 52 links: ramp 15, pillars 12, bridge 11, keyroom 8) are gone on the candidate (2 links and 1 link there).
- The short stalls in the Gallery on the way in are a different thing and are in every build: on the live-only candidate 40 frames of 0.25 s or more, 18.1 s together, 54 links; on the 121st 30 frames, 12.5 s, 44 links. They build one program a frame, about every 0.3 s, during and after the scorpion fight, for materials of OTHER rooms (escape_hero, burial, keyroom, bridge, pillars and hall, ramp), and only programs that are never drawn to the picture afterwards.
- Of the 114 programs built in the Gallery on the way in on the candidate: 60 were drawn only in the frame they were built, into one off-screen framebuffer; 38 later, but only off-screen; 6 never; 10 to the picture.
- Each of them differs from the last program of the same material in one switch: tone mapping is off. In the whole play 112 programs were built that way and 1 of them reached the picture (121st: 114 and 2).
- STATED, my reading of the code and not a measurement: three.js 0.185 puts tone mapping into a program only when it draws to the screen or to the headset's target (`WebGLPrograms.js` line 182); the engine's warm-up draws into its own 4x4 off-screen target (`getWarmupTarget`, `src/scene/roomWarmup.ts` line 143). So a material warmed there gets a program the picture cannot use. Which queue entry asks for those rooms while the walker is in the Gallery I did not trace.
- Whether removing those builds brings a build back somewhere else is NOT MEASURED.

## Job 5. The split of a steady frame at 3360x1760, unpaced

121st `95371ab5`, controllers, 16 wall torches lit, T4, 3360x1760, unpaced, 2 runs (237.5 s and 279.3 s). A steady frame is one under 250 ms in which no shader is built. GPU time is the browser's timer query summed over the frame; the busy share is the GPU's own figure read four times a second. MEASURED.

| Area | Script median ms (run 1 / run 2) | GPU time by timer query, median ms (run 1 / run 2) | Mean frame gap ms (run 1 / run 2) | GPU busy share of the time (run 1 / run 2) | Draw calls, median | Triangles, median |
|---|---|---|---|---|---|---|
| Walk in, Dig Camp | 3.6 / 4.1 | 2.4 / 2.9 | 7.5 / 7.9 | 41 / 51 % | 90 | 276,798 |
| Walk in, Tomb Front | 3.7 / 4.2 | 1.8 / 2.1 | 7.4 / 5.9 | 45 / 71 % | 144 | 316,166 |
| Walk in, Entry Ramp | 4.4 / 4.7 | 3.7 / 5.0 | 12.6 / 12.8 | 42 / 51 % | 160 | 304,562 |
| Walk in, Hall of Pillars | 4.9 / 5.6 | 8.3 / 10.2 | 12.2 / 12.5 | 67 / 77 % | 130 | 294,192 |
| Walk in, Blade Bridge | 4.2 / 5.0 | 7.3 / 9.3 | 10.8 / 12.8 | 77 / 86 % | 126 | 249,916 |
| Walk in, Key Room | 3.7 / 5.0 | 3.2 / 3.9 | 10.0 / 14.8 | 56 / 48 % | 88 | 182,660 |
| Walk in, Gallery of Kings | 7.0 / 8.6 | 7.2 / 8.8 | 14.5 / 17.4 | 68 / 66 % | 176 | 504,090 |
| Walk in, Burial Chamber | 5.2 / 6.3 | 8.2 / 10.8 | 12.7 / 16.3 | 65 / 70 % | 104 | 258,944 |
| Run out, Burial Chamber | 14.2 / 15.8 | 11.9 / 13.8 | 23.9 / 27.0 | 85 / 74 % (3 and 4 reads only) | 484 | 814,854 |
| Run out, Gallery of Kings | 14.3 / 16.9 | 12.2 / 14.3 | 23.1 / 26.9 | 65 / 57 % | 558-562 | 904,796 |
| Run out, Key Room | 10.4 / 13.3 | 8.0 / 11.4 | 17.1 / 23.8 | 49 / 39 % (3 and 4 reads) | 304 | 472,378 |
| Run out, Blade Bridge | 9.1 / 11.0 | 8.3 / 10.6 | 16.5 / 20.3 | 47 / 53 % | 232 | 387,050 |
| Run out, Hall of Pillars | 9.8 / 11.1 | 8.7 / 11.6 | 14.5 / 16.7 | 77 / 67 % | 214 | 451,092 |
| Run out, Entry Ramp | 7.9 / 10.0 | 6.2 / 7.7 | 11.7 / 13.8 | 62 / 73 % | 182 | 425,024 |
| Run out, Tomb Front | 5.3 / 6.6 | 2.4 / 2.4 | 10.1 / 12.4 | 64 / 51 % | 88 | 256,976 |
| Run out, Dig Camp | 3.0 / 4.0 | 3.0 / 3.4 | 13.9 / 19.8 | 1-2 reads, too few | 90 | 260,496 |

- These runs have the emulator's own per-frame clear switched off (its documented switch `frameClearEnabled`, set by my launcher; the game is untouched). With the clear on, the emulator reads three clear values back from the GPU before each frame and so waits for the frame before: at one standing view in the Burial Chamber the frame gap was 23.4 ms with the clear on and 1.5 ms with it off. A real Quest browser has no such read (STATED: it is emulator code, iwer `XRSession.js` lines 184 to 186). My first split table (mail 26) had the clear on and is replaced by this one.
- The run out at night costs about twice the walk in, on both sides: Gallery script 7.0 to 8.6 ms in and 14.3 to 16.9 ms out; GPU 7.2 to 8.8 ms in and 12.2 to 14.3 ms out; draw calls 176 in and 558 to 562 out; triangles 504,090 in and 904,796 out.
- Script time does not depend on the picture size: at 320x180 (1 run) the Gallery reads 6.6 ms in and 12.8 ms out. GPU time does: the GPU is busy 13 to 26 % of the time on the walk in at 320x180 against 41 to 86 % at 3360x1760.
- With every drawing call timed (1 run; only the shares count): the time inside the browser's drawing calls is 2.4 ms a frame in the Gallery on the way in (2,926 calls a frame) and 5.7 ms on the run out (7,046 calls a frame).
- The Treasury is not on this drive and has no split row.
- These script times are for a desktop-class cloud core. A Quest 3's core is slower (STATED); I have no factor and give none.

## Orders No. 3, job 1. The trial merge of `ce1211c9` + `21cecb69` on the 121st

A merge of the two candidate commits on the 121st `95371ab5`, made on my machine only (no conflict; they touch different files), on no branch and never pushed; page code `index-6z4GeQ5q.js`. T4, renderer "ANGLE (NVIDIA Corporation, Tesla T4/PCIe/SSE2, OpenGL ES 3.2)", 320x180, link not throttled, the wall-torch drive with all 16 torches lit in every run. A seeded proof run first (32.8 s; seeded mask wait 12.4 s, 1 run), then 5 runs, limit 2,400 s each. Cells: median / 95th percentile / worst frame in ms (frames over 1 s). MEASURED.

**TRIAL MERGE ce1211c9 + 21cecb69 on the 121st (local, never pushed), T4, 320x180, 16 wall torches: run 1 and 2 controllers, run 3 controllers with the cause probe, run 4 tracked hands, run 5 desktop keys**

| Area | run 1 | run 2 | run 3 | run 4 | run 5 |
|---|---|---|---|---|---|
| Dig Camp | 18.2 / 94.3 / 4,102 (1) | 20.7 / 101.2 / 3,521 (1) | 21.0 / 93.9 / 3,390 (1) | 17.0 / 73.7 / 4,536 (2) | 16.8 / 85.7 / 4,058 (4) |
| Tomb Front | 17.2 / 81.0 / 2,650 (1) | 18.2 / 89.9 / 7,030 (2) | 17.2 / 67.8 / 6,858 (2) | 17.1 / 74.7 / 4,115 (1) | 16.8 / 38.6 / 2,646 (1) |
| Entry Ramp | 17.7 / 79.5 / 8,581 (1) | 17.0 / 65.9 / 158 (0) | 17.1 / 59.5 / 125 (0) | 14.5 / 34.8 / 473 (0) | 16.8 / 17.2 / 83 (0) |
| Hall of Pillars | 18.0 / 87.9 / 6,802 (3) | 17.5 / 72.5 / 5,099 (3) | 18.0 / 63.5 / 5,051 (3) | 16.0 / 45.6 / 5,259 (3) | 16.8 / 22.0 / 5,741 (3) |
| Blade Bridge | 19.0 / 57.5 / 6,806 (4) | 20.1 / 56.9 / 4,941 (4) | 17.2 / 46.7 / 4,842 (4) | 16.4 / 53.8 / 5,747 (4) | 16.8 / 17.3 / 3,607 (1) |
| Key Room | 17.4 / 59.0 / 126 (0) | 20.0 / 58.2 / 234 (0) | 16.9 / 50.1 / 136 (0) | 15.7 / 58.5 / 166 (0) | 16.8 / 17.5 / 84 (0) |
| Gallery of Kings | 17.2 / 75.6 / 2,864 (1) | 19.8 / 70.5 / 2,449 (1) | 17.1 / 57.9 / 2,316 (1) | 14.8 / 79.3 / 2,556 (1) | 16.8 / 17.7 / 363 (0) |
| Burial Chamber | 16.4 / 79.3 / 434 (0) | 17.2 / 78.5 / 683 (0) | 16.9 / 67.1 / 427 (0) | 16.0 / 84.8 / 473 (0) | 16.8 / 17.4 / 305 (0) |
| Escape run, whole | 20.7 / 90.3 / 2,299 (3) | 24.1 / 72.9 / 2,048 (2) | 19.8 / 66.3 / 1,842 (2) | 17.4 / 100.0 / 2,161 (2) | 16.8 / 17.4 / 1,793 (2) |
| Gallery, first entry: frames over 1 s / longest frame | 1 / 2,864 ms | 1 / 2,449 ms | 1 / 2,316 ms | 1 / 2,556 ms | 0 / 363 ms |
| Gallery, return: frames over 1 s / longest frame | 0 / 158 ms | 0 / 126 ms | 0 / 99 ms | 0 / 139 ms | 0 / 97 ms |
| Frames over 1 s, whole run (1 to 3 s + over 3 s) | 14 (9 + 5) | 13 (8 + 5) | 13 (8 + 5) | 13 (7 + 6) | 11 (8 + 3) |
| Of those, standing out 3x from the 40 frames around (1 to 3 s + over 3 s) | 14 (9 + 5) | 13 (8 + 5) | 13 (8 + 5) | 13 (7 + 6) | 11 (8 + 3) |
| Standing out in the Gallery: entry / return (longest) | 1 / 0 (2,864 ms) | 1 / 0 (2,449 ms) | 1 / 0 (2,316 ms) | 1 / 0 (2,556 ms) | 0 / 0 (0 ms) |
| Mask pickup | accepted at first press, 0 s; mesh drawn 0 ms after | accepted at first press, 0 s; mesh drawn 0 ms after | accepted at first press, 0 s; mesh drawn 0 ms after | accepted at first press, 0 s; mesh drawn 0 ms after | accepted at first press, 0 s; mesh flag not readable |
| Run: finished / wall time | yes / 276.9 s | yes / 268.5 s | yes / 246.0 s | yes / 594.6 s | yes / 300.9 s |

Where every frame over 1 s falls, seconds, runs separated by a semicolon:

| Place | 121st BEFORE (3 runs) | trial merge (3 runs) |
|---|---|---|
| Dig Camp | 4.0 ; 3.1 ; 3.4 | 4.1 ; 3.5 ; 3.4 |
| Tomb Front | 2.6 ; 2.0 ; 2.2 | 2.7 ; 2.3 + 7.0 ; 2.2 + 6.9 |
| Entry Ramp | 8.3 ; 6.4 ; 6.8 | 8.6 ; none ; none |
| Hall of Pillars | 6.6 + 1.8 + 2.7 + 1.1 ; 5.0 + 1.4 + 2.2 ; 5.4 + 1.5 + 2.2 | 6.8 + 1.8 + 2.8 ; 5.1 + 1.6 + 2.2 ; 5.1 + 1.5 + 2.2 |
| Blade Bridge | 6.6 + 1.4 + 2.8 + 4.1 ; 4.7 + 1.4 + 2.3 + 3.5 ; 5.4 + 1.3 + 2.3 + 3.4 | 6.8 + 1.4 + 2.9 + 4.3 ; 4.9 + 1.2 + 2.3 + 3.5 ; 4.8 + 1.1 + 2.2 + 3.3 |
| Gallery of Kings | 2.9 + 38.7 ; 2.2 + 27.5 ; 2.3 + 29.7 | 2.9 ; 2.4 ; 2.3 |
| Run out, Burial Chamber, the mask-lift frame | 19.0 ; 14.6 ; 15.5 | none ; none ; none |
| Run out, Burial Chamber | 10.6 ; 8.0 ; 8.4 | none ; none ; none |
| Run out, Key Room | 1.3 ; 1.0 ; 1.1 | 1.3 ; 1.1 ; 1.2 |
| Run out, Blade Bridge | 1.0 ; none ; none | 1.0 ; none ; none |
| Run out, Hall of Pillars | 2.2 ; 1.8 ; 1.9 | 2.3 ; 2.0 ; 1.8 |
| Run out, Tomb Front | 8.4 + 6.6 ; 6.2 + 4.9 ; 6.5 + 5.2 | none ; none ; none |
| Frames over 1 s, whole play | 20 ; 18 ; 18 | 14 ; 13 ; 13 |

| Place | 121st hands | trial hands | 121st desktop (2 runs) | trial desktop |
|---|---|---|---|---|
| Dig Camp | 4.0 + 4.6 | 3.8 + 4.5 | 1.7 + 2.0 + 1.4 + 4.2 ; 2.1 + 2.5 + 1.6 + 5.0 | 1.6 + 2.1 + 1.4 + 4.1 |
| Tomb Front | 4.3 | 4.1 | 2.7 ; 3.4 + 1.1 | 2.6 |
| Hall of Pillars | 5.8 + 2.6 + 2.6 | 5.3 + 2.3 + 2.3 | 6.0 + 1.5 + 1.7 ; 7.5 + 1.8 + 2.1 | 5.7 + 1.4 + 1.6 |
| Blade Bridge | 6.4 + 1.4 + 2.8 + 4.2 | 5.7 + 1.2 + 2.5 + 3.7 | 3.7 ; 4.6 | 3.6 |
| Gallery of Kings | 2.9 + 38.3 | 2.6 | 20.4 + 8.2 + 16.0 + 7.5 ; 29.9 + 10.3 + 23.7 | none |
| Run out, Burial Chamber, the mask-lift frame | 18.5 | none | none ; none | none |
| Run out, Burial Chamber | 10.0 | none | 18.4 ; 22.7 | none |
| Run out, Key Room | 1.2 | 1.2 | 1.1 ; 1.3 | 1.0 |
| Run out, Hall of Pillars | 2.3 | 2.2 | 1.9 ; 2.3 | 1.8 |
| Run out, Tomb Front | 8.1 + 6.5 | none | 7.5 + 6.2 ; 9.6 + 8.0 | none |
| Frames over 1 s, whole play | 18 | 13 | 18 ; 18 | 11 |

- Both fixes hold together: the second Gallery frame, the mask-lift frame, the Burial Chamber frame on the run out and the two Tomb Front frames on the run out are gone in all 5 runs. Frames over 1 s in a whole play: controllers 20, 18, 18 -> 14, 13, 13; tracked hands 18 -> 13; desktop keys 18, 18 -> 11.
- What stays is the same as on the 121st: Dig Camp arrival, the Tomb Front door seal, the top of the Entry Ramp (the walker stands on the line between Tomb Front and the ramp, so the tables book that frame to either), Hall of Pillars, Blade Bridge, the first Gallery frame of 2.3 to 2.9 s, and three short ones on the run out.
- Programs built in the whole play with the cause probe on (1 run each): 121st 913, live-only candidate alone 703, trial merge 661. Of the 661: 357 later drawn to the picture, 111 later only off-screen, 75 drawn once in the second they were built, 118 never drawn with.
- Still there on the trial merge: the short stalls in the Gallery on the way in that build only programs never drawn to the picture: 29 frames of 0.25 s or more, 11.9 s together, 42 links (1 run). On the Blade Bridge 4 such frames, 8.7 s, 44 links.

## Orders No. 3, job 1 (low item). The harness again: the 3 ms

Scorpion's harness `tools/measure-gallery-freezes-494wh.mjs` on the T4, desktop keys, 320x180, one more run of each build, limit 2,400 s. MEASURED.

| Build | Run | Return leg: work per frame, median / 95th ms | 7 legs: work per frame, median / 95th ms | Frames over 1 s: 7 legs / return leg / while lighting / cold walk before the Gallery | Wall time |
|---|---|---|---|---|---|
| 9d62580 | first | 10.2 / 11.5 | 8.7 / 11.2 | 0 / 0 / 0 / 5 | 287.6 s |
| 9d62580 | repeat | 11.3 / 12.6 | 8.5 / 11.5 | 0 / 0 / 0 / 5 | 290.4 s |
| 21cecb69 (live-only) | first | 13.8 / 16.3 | 11.3 / 14.2 | 0 / 0 / 0 / 6 | 305.3 s |
| 21cecb69 (live-only) | repeat | 9.5 / 12.6 | 8.2 / 11.2 | 0 / 0 / 0 / 5 | 287.8 s |

- In the repeat the live-only candidate is the lower one. The difference of about 3 ms in the first pair was the spread between two runs, not a difference between the builds (2 runs each).

## Orders No. 3, job 4. The Gallery entry-door view at 3360x1760

A fresh page; the wearer is set at [0, -71.0] on the Gallery floor (y -3.5), 0.8 m inside the door from the Key Room (door centre z -70.2 in `world/layout.json`), looking straight down the hall at the Burial doorway [0, -104.5]. The tool `seeded-view.mjs` waits until the deferred loads are done, then holds the view still for 20 s; only the frames of the hold are counted. T4, renderer "ANGLE (NVIDIA Corporation, Tesla T4/PCIe/SSE2, OpenGL ES 3.2)", 3360x1760 (both eyes), link not throttled, 1 run per row, limit 1,800 s each. MEASURED.

| Run | Play mode | Wall torches lit | Pacing | Steady frames in the hold | Frame gap ms, median / 95th | Script ms, median / 95th | GPU time by timer query ms, median / 95th | GPU busy share | Draw calls | Triangles | Wait for the deferred loads | Wall |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 121st, proof (10 s hold) | controller | 0 | unpaced, emulator clear off | 782 | 10 / 34.5 | 9.6 / 34.1 | 10.5 / 12.22 | 93 % (40 reads) | 296 | 551,482 | 91.5 s | 123.9 s |
| 121st | controller | 0 | unpaced, emulator clear off | 1741 | 7.8 / 34.9 | 7.6 / 34.6 | 9.11 / 10.57 | 94 % (80 reads) | 296 | 551,482 | 83.3 s | 122.2 s |
| 121st | hand | 0 | unpaced, emulator clear off | 1600 | 10.7 / 26.6 | 10.3 / 25.9 | 10.13 / 11.79 | 95 % (79 reads) | 296 | 551,482 | 72.8 s | 115.8 s |
| 121st | controller | 16 | unpaced, emulator clear off | 1000 | 18.2 / 31.2 | 17.6 / 30.5 | 16.42 / 18.48 | 91 % (79 reads) | 478 | 721,354 | 121.1 s | 164.3 s |
| 121st | controller | 0 | paced by the browser, emulator clear on | 900 | 19.4 / 39.5 | 19.1 / 39.3 | 7.66 / 8.33 | 57 % (79 reads) | 296 | 551,482 | 59.3 s | 96.6 s |
| 121st | controller | 16 | paced by the browser, emulator clear on | 804 | 23.9 / 32.8 | 23.5 / 32.1 | 12.04 / 13.23 | 67 % (78 reads) | 478 | 721,354 | 76.1 s | 113.6 s |
| trial merge | controller | 0 | unpaced, emulator clear off | 1807 | 7.4 / 35.8 | 7.2 / 35.4 | 8.85 / 10.32 | 95 % (81 reads) | 296 | 551,482 | 78.2 s | 118.4 s |
| trial merge | controller | 16 | unpaced, emulator clear off | 1193 | 14.3 / 32.7 | 13.9 / 32.1 | 13.14 / 15.51 | 89 % (79 reads) | 478 | 721,354 | 90.6 s | 133.5 s |
| trial merge | controller | 0 | paced by the browser, emulator clear on | 804 | 23.6 / 36.2 | 23.1 / 34.5 | 8.79 / 12.93 | 47 % (79 reads) | 296 | 551,482 | 68.5 s | 110.3 s |
| trial merge | controller | 16 | paced by the browser, emulator clear on | 739 | 26.6 / 35.1 | 26.1 / 34.5 | 10.66 / 12.3 | 50 % (80 reads) | 478 | 721,354 | 74.4 s | 116.5 s |

- With all 16 wall torches lit the view costs the T4 about 1.5 to 1.8 times the GPU time of the unlit view (unpaced: 9.1 -> 16.4 ms on the 121st, 8.9 -> 13.1 ms on the trial merge).
- With the torches lit the trial merge reads lower than the 121st in both pairs (16.4 -> 13.1 ms unpaced, 12.0 -> 10.7 ms paced), 1 run each. With no torch lit the two builds read the same within the run spread (the 121st alone: 9.1, 10.1 and 10.5 ms).
- Limit: setting the 16 torches on a seeded page moves the game state to the scorpion fight (`gallery_scorpion_fight`), so the torch rows include what that state adds. The rows with no torch are in the state `front_canyon_entry`.
- The paced rows carry the emulator's own frame clear, which makes the page wait for the frame before; only their GPU time is of use.
- Whether a Quest 3 holds its frame rate on this view: UNKNOWN. A T4 figure does not carry over.

## Orders No. 3, job 7. Second use runs, a Treasury visit with a set-back, and the bridge row

T4, renderer "ANGLE (NVIDIA Corporation, Tesla T4/PCIe/SSE2, OpenGL ES 3.2)", 320x180, limit 2,400 s each, 1 run per cell unless it says otherwise. MEASURED.

A second use run per build (controllers, 16 wall torches, cause probe on):

| What | 121st `95371ab5`, first / second run | Live-only `21cecb69`, first / second | Trial merge, first / second |
|---|---|---|---|
| Programs built in the whole play | 913 / 916 | 703 / 710 | 661 / 651 |
| Later drawn to the picture | 593 / 596 | 394 / 399 | 357 / 352 |
| Later drawn only off-screen | 110 / 111 | 111 / 111 | 111 / 111 |
| Drawn once, in the second they were built | 87 / 83 | 79 / 81 | 75 / 73 |
| Never drawn with | 123 / 126 | 119 / 119 | 118 / 115 |
| Gallery on the way in: frames of 0.25 s or more that build only programs never drawn to the picture | 30 frames, 12.5 s / 38 frames, 17.0 s | 40 frames, 18.1 s / 29 frames, 11.8 s | 29 frames, 11.9 s / 32 frames, 12.9 s |
| Frames over 1 s, whole play | 18 / 18 | 16 / 15 | 13 / 13 |
| Wall time | 285.1 / 344.9 s | 281.8 / 274.2 s | 246.0 / 217.4 s |

- The use table repeats. The count of short Gallery stalls moves between 29 and 40 from run to run on one build; it does not separate the builds.

One use run with a Treasury visit and a set-back (trial merge, controllers, 16 torches, 329.3 s). The torch drive got two switches, off unless set: `DTE_DRIVE_TREASURY=1` walks the path of area 4a in `world/layout.json` after the Hall far door opens and looks round for 8 s; `DTE_DRIVE_SETBACK=1` stands the wearer in the swing of blade 1 until the game sets him back (`sb_bridge_blade`, 1 counted), then he crosses. Seconds per frame over 1 s:

| Place | trial merge, plain use runs (2 runs) | trial merge, with the Treasury visit and one set-back |
|---|---|---|
| Dig Camp | 3.4 ; 3.4 | 4.1 |
| Tomb Front | 2.2 + 6.9 ; 2.2 | 2.7 |
| Entry Ramp | none ; 6.7 | 8.4 |
| Hall of Pillars | 5.1 + 1.5 + 2.2 ; 5.2 + 1.5 + 2.2 | 6.8 + 1.9 + 2.9 + 1.8 |
| Treasury | none ; none | 8.2 + 2.0 |
| Blade Bridge | 4.8 + 1.1 + 2.2 + 3.3 ; 5.2 + 1.3 + 2.3 + 3.4 | 6.6 + 1.5 + 3.0 + 4.4 |
| Gallery of Kings | 2.3 ; 2.3 | 2.9 |
| Run out, Key Room | 1.2 ; 1.1 | 1.4 |
| Run out, Hall of Pillars | 1.8 ; 1.9 | 2.3 |
| Frames over 1 s, whole play | 13 ; 13 | 16 |

- The Treasury: 5 frames of 0.25 s or more, 12.1 s together, 50 links; all 51 programs built there were later drawn to the picture. It is a first-sight freeze of 8.2 s that the plain walk never shows.
- The set-back: no frame of 250 ms or more at the set-back or in the 10 s after it. The four Blade Bridge frames all fall before the wearer steps on the span.
- Programs built: 708 (406 picture, 111 off-screen, 73 once, 118 never).
- The machine ran slow in this run: every long frame is about 1.3 times that of the other trial runs. STATED, my estimate: this happens in roughly one T4 job in three or four.

The bridge row in the measures of the Treasury helper's recipe (job 494wy, Part B): a cold page, cache off, 10 Mbit/s with 20 ms delay; the frame gaps in the Blade Bridge on the way in. These walks light no wall torch.

| Run | Play mode | Link | Frames in the area | Gap ms: median / 95th / 99th / worst | Gaps of 250 ms or more | Gaps of 500 ms or more | Gaps over 1 s (seconds) | Time in the area | Play finished / wall |
|---|---|---|---|---|---|---|---|---|---|
| 121st | controller | 10 Mbit/s, 20 ms, cache off | 644 | 16.9 / 71.5 / 493.7 / 6,848 | 8 | 6 | 6.8 + 1.4 + 2.7 + 3.9 | 34.2 s | yes / 237.6 s |
| 121st | hand | 10 Mbit/s, 20 ms, cache off | 1,876 | 21.2 / 65.7 / 83.1 / 6,812 | 5 | 5 | 6.8 + 1.5 + 2.8 + 4.1 | 67.0 s | yes / 572.0 s |
| 121st | desktop keys | 10 Mbit/s, 20 ms, cache off | 1,545 | 16.8 / 17.5 / 35.9 / 3,539 | 1 | 1 | 3.5 | 29.6 s | yes / 297.2 s |
| trial merge | controller | 10 Mbit/s, 20 ms, cache off | 594 | 16.8 / 57.0 / 437.1 / 5,711 | 6 | 4 | 5.7 + 1.2 + 2.3 + 3.4 | 27.5 s | yes / 177.3 s |
| trial merge | hand | 10 Mbit/s, 20 ms, cache off | 1,697 | 15.9 / 45.6 / 63.3 / 5,125 | 5 | 5 | 5.1 + 1.2 + 2.3 + 3.4 | 47.3 s | yes / 377.6 s |
| trial merge | desktop keys | 10 Mbit/s, 20 ms, cache off | 1,526 | 16.8 / 17.3 / 29.8 / 3,651 | 1 | 1 | 3.7 | 29.4 s | yes / 265.9 s |

The whole of those plays, seconds per frame over 1 s:

| Place | 121st, controllers | trial merge, controllers | 121st, tracked hands | trial merge, tracked hands | 121st, desktop keys | trial merge, desktop keys |
|---|---|---|---|---|---|---|
| Dig Camp | 4.0 | 3.4 | 4.1 | 3.4 | 1.8 + 2.0 + 1.4 | 1.7 + 2.0 + 1.4 |
| Tomb Front | 2.6 | 2.2 | 4.3 + 4.2 | 2.2 + 7.5 | 4.1 + 2.8 | 4.4 + 2.8 + 1.0 |
| Hall of Pillars | 7.2 + 1.9 + 2.6 | 5.7 + 1.6 + 2.3 | 6.0 + 2.5 + 2.5 | 4.8 + 2.2 + 2.2 | 5.8 + 1.4 + 1.6 | 5.9 + 1.5 + 1.6 |
| Blade Bridge | 6.8 + 1.4 + 2.7 + 3.9 | 5.7 + 1.2 + 2.3 + 3.4 | 6.8 + 1.5 + 2.8 + 4.1 | 5.1 + 1.2 + 2.3 + 3.4 | 3.5 | 3.7 |
| Run out, Burial Chamber, the mask-lift frame | 18.4 | none | 20.2 | none | none | none |
| Run out, Burial Chamber | none | none | none | none | 17.4 | none |
| Run out, Key Room | 1.3 | 1.1 | 1.3 | 1.1 | 1.0 | 1.1 |
| Run out, Blade Bridge | none | none | 1.1 | none | none | none |
| Run out, Hall of Pillars | 2.2 | 1.9 | 2.3 | 1.9 | 1.8 | 1.8 |
| Run out, Tomb Front | 8.1 + 6.5 | none | 8.6 + 7.0 | none | 7.4 + 6.6 | none |
| Frames over 1 s, whole play | 14 | 11 | 16 | 12 | 14 | 12 |

- The bridge freezes are the same four in a headset session on both builds (one on desktop keys); neither candidate touches them and the slow link adds none.

## Orders No. 3, job 8. The second and third local trial merges (494xo, 494xs, 494xv)

Local merges, never pushed: trial merge 2 = the 122nd `33642a3d` + 494xo `39681f05` (Hands' pre-door warm-up) + 494xs `857921dd` (Escape's Key Room night pre-build), clean; trial merge 3 = trial merge 2 + 494xv `05395963` (the Treasury added to the pre-door warm-up), clean. T4, renderer "ANGLE (NVIDIA Corporation, Tesla T4/PCIe/SSE2, OpenGL ES 3.2)", 320x180, 16 wall torches, limit 2,400 s a job, 2 runs a cell (run 1 ; run 2). Software headset session, not a physical Quest. MEASURED.

a. Whole play, seconds per frame over 1 s. Controllers:

| Place | 122nd, controllers, run 1 | 122nd, controllers, run 2 | Trial 2, controllers, run 1 | Trial 2, controllers, run 2 |
|---|---|---|---|---|
| Dig Camp | 3.1 | 3.3 | 3.3 | 3.2 |
| Tomb Front | 2.0 | 2.2 | 2.2 | 2.1 + 6.9 |
| Entry Ramp | 6.3 | 6.7 | 6.6 | none |
| Hall of Pillars | 4.7 + 1.4 + 2.0 | 5.3 + 1.4 + 2.2 | 5.2 + 1.4 + 2.2 | 5.0 + 1.4 + 2.1 + 1.1 |
| Blade Bridge | 4.6 + 1.0 + 2.2 + 3.1 | 5.2 + 1.1 + 2.5 + 3.4 | 5.4 + 1.1 + 2.3 + 3.3 + 1.1 | 4.7 + 1.1 + 2.2 + 3.2 |
| Gallery of Kings | 2.1 + 26.7 | 2.3 + 29.7 | 2.3 | 2.2 |
| Run out, Burial Chamber, the mask-lift frame | 14.2 | none | none | none |
| Run out, Burial Chamber | 7.9 | 15.4 + 8.4 | none | none |
| Run out, Key Room | 1.1 | 1.1 | none | none |
| Run out, Hall of Pillars | 1.7 | 1.9 | 1.9 | 1.8 |
| Run out, Tomb Front | 6.2 + 4.9 | 6.4 + 5.1 | none | none |
| Frames over 1 s, whole play | 18 | 18 | 13 | 13 |

Tracked hands:

| Place | 122nd, tracked hands, run 1 | 122nd, tracked hands, run 2 | Trial 2, tracked hands, run 1 | Trial 2, tracked hands, run 2 |
|---|---|---|---|---|
| Dig Camp | 3.4 + 3.6 | 3.3 + 3.9 | 3.4 + 2.0 + 2.5 | 3.3 + 3.8 |
| Tomb Front | 3.3 | 3.3 | 3.6 + 1.1 | 3.6 |
| Entry Ramp | none | none | none | 1.1 |
| Hall of Pillars | 4.4 + 2.0 + 2.0 | 4.4 + 2.0 + 2.1 | 4.5 + 2.2 + 2.1 | 4.7 + 2.2 + 2.1 |
| Blade Bridge | 4.8 + 1.1 + 2.2 + 3.1 | 4.9 + 1.1 + 2.2 + 3.2 | 4.9 + 1.1 + 2.3 + 3.3 | 5.2 + 1.1 + 2.3 + 3.4 |
| Gallery of Kings | 2.1 + 27.4 | 2.2 + 28.2 | 2.3 | 2.3 |
| Run out, Burial Chamber, the mask-lift frame | 14.5 | 15.1 | none | none |
| Run out, Burial Chamber | 8.2 | 8.4 | none | none |
| Run out, Key Room | 1.1 | 1.1 | none | none |
| Run out, Hall of Pillars | 1.9 | 1.9 | 1.8 | 1.9 |
| Run out, Tomb Front | 6.2 + 4.8 | 6.4 + 5.0 | none | none |
| Frames over 1 s, whole play | 18 | 18 | 14 | 13 |

- The frames that go (the long Gallery frame, the mask-lift frame, the Burial and Tomb Front frames on the run out) go because the two candidates bring their bases `21cecb69` and `ce1211c9` with them; the 122nd alone has neither, the 123rd has both.
- The four long ones (top of the Entry Ramp, Hall of Pillars, Blade Bridge, Dig Camp arrival) do not move and do not shrink with 494xo and 494xs.
- With tracked hands there is no frame at the top of the Entry Ramp on any build: the same work falls into a second Dig Camp frame and a longer Tomb Front frame.

b. The bridge row by the Treasury helper's recipe (cold page, cache off, 10 Mbit/s, 20 ms delay; these walks light no wall torch):

| Run | Play mode | Link | Frames in the area | Gap ms: median / 95th / 99th / worst | Gaps of 250 ms or more | Gaps of 500 ms or more | Gaps over 1 s (seconds) | Time in the area | Play finished / wall |
|---|---|---|---|---|---|---|---|---|---|
| 122nd, run 1 | controller | 10 Mbit/s, 20 ms, cache off | 632 | 17.7 / 76.8 / 523.6 / 6,864 | 11 | 7 | 6.9 + 1.4 + 2.8 + 4.3 | 35.7 s | yes / 249.5 s |
| 122nd, run 2 | controller | 10 Mbit/s, 20 ms, cache off | 700 | 17.0 / 60.8 / 427.1 / 5,180 | 7 | 5 | 5.2 + 1.1 + 2.4 + 3.1 | 30.3 s | yes / 209.6 s |
| Trial 2, run 1 | controller | 10 Mbit/s, 20 ms, cache off | 612 | 16.7 / 66.2 / 284.9 / 7,031 | 7 | 6 | 7.0 + 1.3 + 2.6 + 4.0 + 1.2 | 32.6 s | yes / 203.0 s |
| Trial 2, run 2 | controller | 10 Mbit/s, 20 ms, cache off | 635 | 17.0 / 77.9 / 425.0 / 5,386 | 7 | 5 | 5.4 + 1.1 + 2.3 + 3.2 + 1.1 | 31.0 s | yes / 194.0 s |
| 122nd, run 1 | hand | 10 Mbit/s, 20 ms, cache off | 1,549 | 16.4 / 44.9 / 67.1 / 4,685 | 5 | 5 | 4.7 + 1.1 + 2.1 + 3.1 | 43.9 s | yes / 413.1 s |
| 122nd, run 2 | hand | 10 Mbit/s, 20 ms, cache off | 1,727 | 16.8 / 46.0 / 67.5 / 4,853 | 5 | 5 | 4.9 + 1.1 + 2.2 + 3.3 | 49.8 s | yes / 451.4 s |
| Trial 2, run 1 | hand | 10 Mbit/s, 20 ms, cache off | 1,562 | 15.9 / 44.5 / 48.7 / 4,997 | 5 | 5 | 5.0 + 1.1 + 2.3 + 3.4 | 42.1 s | yes / 346.4 s |
| Trial 2, run 2 | hand | 10 Mbit/s, 20 ms, cache off | 1,546 | 15.9 / 44.2 / 47.7 / 5,193 | 5 | 5 | 5.2 + 1.1 + 2.3 + 3.3 | 42.7 s | yes / 342.9 s |

- The four Blade Bridge gaps do not shrink with the pre-door warm-up. Trial merge 2 by controllers shows a fifth gap of 1.1 to 1.2 s; it is the quiet frame of 494xs (job 10 below): no program is built in it and the frame's own work is 14 to 15 ms.

c. The Treasury visit with a set-back (controllers, cause probe on):

| Place | 122nd alone | trial merge 2 (122nd + 494xo + 494xs) | trial merge 3 (trial merge 2 + 494xv) |
|---|---|---|---|
| Dig Camp | 3.3 ; 3.2 | 3.2 ; 3.2 | 4.0 ; 3.4 |
| Tomb Front | 2.0 ; 2.1 | 2.3 + 6.8 ; 2.1 | 4.7 ; 2.1 |
| Entry Ramp | 6.6 ; 6.5 | none ; 6.5 | 11.6 ; 6.7 |
| Hall of Pillars | 5.0 + 1.5 + 2.2 + 1.4 ; 5.0 + 1.4 + 2.1 + 1.4 | 5.0 + 1.4 + 2.1 + 1.1 + 1.3 ; 4.9 + 1.5 + 2.1 + 1.3 + 1.1 | 7.1 + 1.9 + 3.1 + 1.7 + 1.4 ; 5.4 + 1.5 + 2.3 + 1.4 |
| Treasury | 5.6 + 1.4 ; 5.6 + 1.3 | 5.7 + 1.3 ; 5.6 + 1.4 | 7.3 + 1.7 ; 6.2 + 1.7 + 1.1 |
| Blade Bridge | 4.9 + 1.1 + 2.2 + 3.3 ; 4.8 + 1.1 + 2.2 + 3.7 | 4.9 + 1.2 + 2.2 + 3.2 ; 4.7 + 1.1 + 2.2 + 3.2 | 6.2 + 1.3 + 2.8 + 4.0 ; 5.4 + 1.2 + 2.4 + 3.5 |
| Gallery of Kings | 2.2 + 28.3 ; 2.2 + 28.2 | 2.2 ; 2.2 | 2.8 ; 2.4 |
| Run out, Burial Chamber, the mask-lift frame | 15.0 ; 15.0 | none ; none | none ; none |
| Run out, Burial Chamber | 8.4 ; 8.2 | none ; none | none ; none |
| Run out, Key Room | 1.1 ; 1.1 | none ; none | none ; none |
| Run out, Hall of Pillars | 1.8 ; 1.8 | 1.8 ; 1.8 | 2.2 ; 2.0 |
| Run out, Tomb Front | 6.1 + 4.8 ; 6.1 + 4.9 | none ; none | none ; none |
| Frames over 1 s, whole play | 21 ; 21 | 16 ; 16 | 16 ; 16 |

- The Treasury first look is two frames (5.6 + 1.4 s on the 122nd). 494xo and 494xv do not change it. The "8.2 s and 2.0 s" of the first trial merge were the same two frames on a slow machine, not a before and an after.
- Trial merge 3, run 1 ran on a slow machine (every frame about 1.3 times longer).

d. The warm-up frames of 494xo. The page does not hand out its warm-up queue's counters, so a warm-up build is recognised from outside at the WebGL calls (`warmup_frames.py`). These figures are "read from outside", STATED:

| Build | Programs built through the warm-up path | Warm-up frames with no other build in them | Longest of those | Of those over 100 ms |
|---|---|---|---|---|
| 122nd | 181 | 156 | 107 ms | 1 |
| Trial merge 2 (with 494xo) | 180 | 152 | 111 ms | 4 |
| Trial merge 3 (with 494xo and 494xv) | 190 | 164 | 113 ms | 1 |

- A warm-up frame alone stays near the job's own target of 100 ms. The long frames are the first-sight frames, where the draw path builds a second program for a material the warm-up had already built once (job 10, second part).

## Lead note L143, job 10. What adds the 1.1 s frame, and whether 494xz removes the second builds

First part. The Treasury visit with a set-back by controllers (run c), 2 runs each, one T4 each, limit 2,400 s: the 123rd `c06888d3` alone, the 123rd with 494xs `857921dd` (local merge `25a98eee`, clean), the 123rd with 494xo `39681f05` (local merge `942d50dc`, clean). MEASURED.

| Place | 123rd, run 1 | 123rd, run 2 | 123rd + 494xs, run 1 | 123rd + 494xs, run 2 | 123rd + 494xo, run 1 | 123rd + 494xo, run 2 |
|---|---|---|---|---|---|---|
| Dig Camp | 3.6 | 3.2 | 4.0 | 3.2 | 3.2 | 3.3 |
| Tomb Front | 2.2 | 2.1 | 2.6 | 2.0 | 2.1 | 2.1 |
| Entry Ramp | 6.6 | 6.6 | 8.0 | 6.4 | 6.6 | 6.6 |
| Hall of Pillars | 5.1 + 1.4 + 2.3 + 1.3 | 5.0 + 1.4 + 2.2 + 1.3 | 6.3 + 1.7 + 2.7 + 1.6 | 4.9 + 1.7 + 2.3 + 1.3 + 1.1 | 5.0 + 1.4 + 2.3 + 1.5 | 5.2 + 1.4 + 2.2 + 1.3 |
| Treasury | 5.8 + 1.4 | 5.5 + 1.3 | 7.5 + 1.9 + 1.4 | 5.9 + 1.4 | 6.0 + 1.4 | 5.9 + 1.6 |
| Blade Bridge | 4.8 + 1.1 + 2.3 + 3.6 | 4.7 + 1.1 + 2.2 + 3.2 | 6.3 + 1.4 + 2.7 + 4.0 | 4.8 + 1.1 + 2.2 + 3.2 | 5.1 + 1.2 + 2.4 + 3.5 | 5.1 + 1.1 + 2.3 + 3.3 |
| Gallery of Kings | 2.4 | 2.2 | 2.8 | 2.2 | 2.5 | 2.3 |
| Run out, Key Room | 1.1 | 1.1 | none | none | 1.3 | 1.1 |
| Run out, Hall of Pillars | 1.9 | 1.7 | 2.2 | 1.8 | 1.9 | 1.9 |
| Frames over 1 s, whole play | 16 | 16 | 16 | 16 | 16 | 16 |

| What | 123rd alone | 123rd + 494xs | 123rd + 494xo |
|---|---|---|---|
| The quiet frame (no build in it, 83 to 113 s after the page opens) | 0.44 ; 0.43 s | 1.37 (slow machine) ; 1.09 s | 0.46 ; 0.45 s |
| The Key Room frame on the run out | 1.1 ; 1.1 s | none ; none | 1.3 ; 1.1 s |
| Frames over 1 s, whole play | 16 ; 16 | 16 ; 16 | 16 ; 16 |

- The 1.1 s frame comes with 494xs, not with 494xo. One run of each candidate alone on its own base agrees: 494xs 1.10 s and no Key Room frame, 494xo 0.44 s and a Key Room frame of 1.1 s. On builds without 494xs the quiet frame is 0.41 to 0.56 s in 9 runs and more; with 494xs it is 1.06 to 1.44 s in 15 runs.
- STATED, from reading `857921dd`: `nightAtmosphere.prebuild()` builds the night sky dome, the starfield and the exterior framing while the deferred escape load runs, outside the frame callback. 494xs moves about 1.1 s of work from the Key Room on the run out to about 85 s into the play; it does not remove it.

Second part. Hands' head `f04b79b9` of `candidate/hands-warmup-form-494xz` (494xy + 494xz, base the 123rd; its code is in the page `index-KDRAfU2p.js`), run c, 2 runs each. MEASURED:

| Place | 123rd, run 1 | 123rd, run 2 | 123rd + 494xz, run 1 | 123rd + 494xz, run 2 |
|---|---|---|---|---|
| Dig Camp | 3.6 | 3.2 | 3.2 | 3.6 |
| Tomb Front | 2.2 | 2.1 | 2.0 | 2.3 + 7.5 |
| Entry Ramp | 6.6 | 6.6 | 6.3 | none |
| Hall of Pillars | 5.1 + 1.4 + 2.3 + 1.3 | 5.0 + 1.4 + 2.2 + 1.3 | 4.7 + 1.4 + 2.1 + 1.4 | 5.5 + 1.5 + 2.3 + 1.4 |
| Treasury | 5.8 + 1.4 | 5.5 + 1.3 | 5.5 + 1.4 | 5.9 + 1.4 |
| Blade Bridge | 4.8 + 1.1 + 2.3 + 3.6 | 4.7 + 1.1 + 2.2 + 3.2 | 4.7 + 1.1 + 2.2 + 3.1 | 5.1 + 1.2 + 2.4 + 3.4 |
| Gallery of Kings | 2.4 | 2.2 | 2.2 | 2.4 |
| Run out, Key Room | 1.1 | 1.1 | 1.1 | 1.2 |
| Run out, Hall of Pillars | 1.9 | 1.7 | 1.8 | 1.9 |
| Frames over 1 s, whole play | 16 | 16 | 16 | 16 |

A second build on the draw path = a program built at first sight for a material name the warm-up path had already built in that page (`second_builds.py`). The build counts are MEASURED; the split into the two paths is "read from outside", STATED.

| What | 123rd alone, run 1 ; run 2 | 123rd + 494xz, run 1 ; run 2 |
|---|---|---|
| Programs built through the warm-up path | 200 ; 200 | 201 ; 200 |
| Programs built on the draw path | 511 ; 512 | 527 ; 519 |
| Of them second builds | 338 ; 341 | 343 ; 336 |
| Second builds in the Entry Ramp top frame, of all builds in it | 47 of 56 ; 48 of 57 | 47 of 56 ; 48 of 63 |
| In the Hall of Pillars entry frame | 14 of 17 ; 14 of 17 | 14 of 17 ; 14 of 17 |
| In the Treasury first-look frame | 28 of 35 ; 28 of 35 | 28 of 35 ; 28 of 35 |
| In the first Blade Bridge frame | 19 of 24 ; 19 of 24 | 19 of 26 ; 19 of 24 |
| Second builds where no define differs, only the program text (run 1 ; run 2) | 135 ; 138 | 138 ; 136 |
| Second builds with TONE_MAPPING off against the last program of the name (run 1 ; run 2) | 94 ; 94 | 94 ; 94 |
| Second builds with FLIP_SIDED off / on (run 1 ; run 2) | 32 / 38 ; 32 / 38 | 33 / 39 ; 32 / 38 |

- 494xz changes neither the first-look frames nor the count of second builds in this play.
- At the Entry Ramp top, the Hall and the Treasury most second builds differ from the last program of the same name in no define; 6, 1 and 3 of them have the very same text as the warm-up build and are linked again.

## Orders No. 3, job 3. The Second Key Room walk

Branch `agent/keyroom-jam-touch-538tw-494wb-b120` @ `5a3b525d`, its own walk script `tools/emulator-full-playthrough-494tc.mjs` (carried into the job unchanged), T4, 320x180, limit 2,400 s, 2 runs a play mode. All four runs finished the play with 0 set-backs and 0 page errors; `draw_prybar` PASS and `jam_gears` PASS by touch. MEASURED.

| Play mode | Hand to the small gear's centre | Hand from the head | Ticks after the key | Ceiling down when jammed | Spare time | Wall, run 1 ; run 2 |
|---|---|---|---|---|---|---|
| Controllers | 0.024 m | 0.95 m | 144 | 0.092 of 0.75 m | 17.55 s | 203.8 ; 216.0 s |
| Tracked hands | 0.017 m | 0.95 m | 179 | 0.114 of 0.75 m | 16.97 s | 424.7 ; 552.2 s |

## Orders No. 3, job 2. Dig Camp's tracked-hands row (494wx)

Dig Camp's own tool `run_xr_494wx.mjs` (carried into the job unchanged): tracked hands, a cold real walk from the Dig Camp to the mask, 10 Mbit/s with 20 ms delay, cache off. T4, 320x180, limit 2,400 s. The pass rule (finished, 0 forbidden calls, no page error, mask lifted, the hero mask and not a stand-in visible in the hand) is met in every run. MEASURED.

| Build | Run | Lift to shown | Blank hand frames after the lift | First attempt to lift | Mask files finished after page open | Wall |
|---|---|---|---|---|---|---|
| BEFORE, 121st `95371ab5` | 1 | 0 s, 0 frames | 0 of 21 | 1.23 s, 18 frames | 82.5 to 84.9 s | 370.3 s |
| BEFORE, 121st `95371ab5` | 2 | 0 s, 0 frames | 0 of 21 | 1.30 s, 17 frames | 83.3 to 85.7 s | 395.1 s |
| AFTER, 123rd `c06888d3` | 1 | 0 s, 0 frames | 0 of 21 | 0.61 s, 16 frames | 83.5 to 86.0 s | 370.4 s |
| AFTER, 123rd `c06888d3` | 2 | 0 s, 0 frames | 0 of 21 | 0.88 s, 17 frames | 91.1 to 93.5 s | 420.2 s |

BEFORE and AFTER read the same: 0 s, 0 frames and 0 blank hand frames in all four runs. The time of the first attempt (0.61 to 1.30 s) moves between runs of one build as much as between builds.

## Orders No. 3, job 5. AFTER on the 123rd

`origin/join/candidate-123-batch` @ `c06888d3c977a4108dc9359ea08a414bb18f2911` (marked pre-walk by the Joiner, not yet Judge CLEAN when measured). It holds the 122nd, `21cecb69`, `ce1211c9` and `9f0486c2`; it does not hold 494xo, 494xs, 494xv or 494xk. Proof run: T4 string, its own page `index-cJVq2MKZ.js`. T4, 320x180, 16 wall torches, limit 2,400 s a job. MEASURED. Seconds per frame over 1 s:

| Place | Controllers, run 1 | Controllers, run 2 | Controllers, use run 1 | Controllers, use run 2 | Tracked hands, run 1 | Tracked hands, run 2 | Desktop keys |
|---|---|---|---|---|---|---|---|
| Dig Camp | 3.3 | 3.4 | 3.2 | 3.2 | 3.2 + 3.8 | 3.3 + 3.8 | 1.6 + 2.0 + 1.3 + 3.8 |
| Tomb Front | 2.2 | 3.0 | 2.0 | 2.1 | 3.5 | 3.6 | 2.1 |
| Entry Ramp | 6.5 | 6.8 | 6.5 | 6.6 | none | none | none |
| Hall of Pillars | 5.2 + 1.5 + 2.2 | 5.3 + 1.4 + 2.2 | 4.9 + 1.4 + 2.1 | 4.9 + 1.4 + 2.2 | 4.3 + 2.0 + 2.0 | 4.8 + 2.1 + 2.3 | 5.6 + 1.4 + 1.6 |
| Blade Bridge | 5.1 + 1.2 + 2.5 + 3.3 | 5.2 + 1.3 + 2.3 + 3.4 | 4.7 + 1.1 + 2.2 + 3.2 | 4.8 + 1.2 + 2.4 + 3.5 | 4.7 + 1.1 + 2.2 + 3.2 | 5.1 + 1.1 + 2.3 + 3.4 | 3.5 |
| Gallery of Kings | 2.3 | 2.3 | 2.3 | 2.2 | 2.2 | 2.3 | none |
| Run out, Key Room | 1.1 | 1.1 | 1.1 | 1.0 | 1.1 | 1.1 | 1.0 |
| Run out, Hall of Pillars | 1.9 | 1.9 | 1.8 | 1.8 | 1.8 | 1.9 | 1.7 |
| Frames over 1 s, whole play | 13 | 13 | 13 | 13 | 13 | 13 | 11 |

Second runs (two each where it is cheap): frames over 1 s are 13 ; 13 with controllers, 13 ; 13 in the use run, 13 ; 13 with tracked hands, 11 on desktop keys (1 run). The places and the seconds repeat to within 0.1 to 0.8 s.

The remaining frames over 1 s by name (controllers, the use run):

| Place | Page time | Frame | Game state | Programs built in the frame | Names (the first of them) |
|---|---|---|---|---|---|
| Dig Camp | 11.1 s | 3.2 s | `camp_arrival` | 25 | front_sand_drifts_lambert x2; camp_sunset_sky x2; camp_desert_haze x2; ramp_dust_mote x2; and 17 more names |
| Tomb Front | 34.8 s | 2.0 s | `front_door_seal` | 26 | pillars_patinated_bronze x2; pillars_dust_mote x2; pillars_sandstone_wall_relief; pillars_debris_sandstone; and 20 more names |
| Entry Ramp | 47.0 s | 6.5 s | `ramp_top` | 58 | pillars_patinated_bronze x2; bridge_cobweb x2; camp_sunset_sky x2; pillars_dust_mote x2; and 45 more names |
| Hall of Pillars | 66.4 s | 4.9 s | `pillars_entry` | 17 | pillars_patinated_bronze x2; pillars_dust_mote x2; explorer_hands_mpfb_pbr; explorer_cuff_canvas_pbr; and 11 more names |
| Hall of Pillars | 68.2 s | 1.4 s | `pillars_lit` | 5 | ramp_floor; ramp_wall; ramp_ceiling; ramp_sand; and 1 more names |
| Hall of Pillars | 74.0 s | 2.1 s | `pillars_lit` | 16 | treasury_cobwebs_built_mat x2; treasury_dust_mote x2; treasury_flame_plume_baked x2; pillars_far_door_surround_mat; and 9 more names |
| Blade Bridge | 96.6 s | 4.7 s | `pillars_mirrors_aligned` | 24 | ShaderMaterial x6; arch_cobweb_thread_mat x2; king7_mat; explorer_hands_mpfb_pbr; and 14 more names |
| Blade Bridge | 98.4 s | 1.1 s | `pillars_mirrors_aligned` | 8 | hero_tool_torch_pbr; belt_prybar_loop_pbr; corridors_portals_major; arch_end_wall_south_mat; and 4 more names |
| Blade Bridge | 100.6 s | 2.2 s | `pillars_mirrors_aligned` | 9 | scorpion_hero_chitin_pbr; scorpion_claw_chitin_pbr; scorpion_telson_chitin_pbr; scorpion_leg_chitin_pbr; and 5 more names |
| Blade Bridge | 103.8 s | 3.2 s | `pillars_mirrors_aligned` | 12 | CubemapToCubeUV; PMREMGGXConvolution; arch_pillar_mat; arch_plinth_mat; and 8 more names |
| Gallery of Kings | 132.0 s | 2.3 s | `gallery_approaching` | 11 | ShaderMaterial x3; king7_mat; arch_pillar_mat; arch_plinth_mat; and 5 more names |
| Run out, Key Room | 219.0 s | 1.1 s | `escape_keyroom_start` | 7 | MeshBasicMaterial x4; MeshLambertMaterial x2; ShaderMaterial |
| Run out, Hall of Pillars | 228.7 s | 1.8 s | `escape_pillars_run` | 8 | camp_flame_core; camp_sand_dunes_pbr; camp_metal_cans_baked; camp_tent_barrel_baked; and 4 more names |

The use table of the use run, run 1 ; run 2: 658 ; 656 programs built; 353 ; 353 later drawn to the picture, 110 ; 111 later drawn only off-screen, 74 ; 73 drawn only in the second they were built, 121 ; 119 never drawn with.

The seeded row (a fresh page seeded at the sarcophagus, the mask pressed at once, controllers, 1 run each):

| Build | Link | Wait from the first press to the lift | Blank frames after the lift |
|---|---|---|---|
| 121st `95371ab5` | not throttled | 14.0 s | 0 |
| 123rd `c06888d3` | not throttled | 15.2 s | 0 |
| 121st `95371ab5` | 10 Mbit/s, 20 ms | 33.4 s | 0 |
| 123rd `c06888d3` | 10 Mbit/s, 20 ms | 34.6 s | 0 |

My 0 blank frames against Hands' 10 to 34. In every headset run of mine on the 123rd (5 whole plays, 2 seeded pages) the probe saw the mask's mesh in the hand in the same frame in which the game state said "mask in hand". Dig Camp's tool, which counts by its own rule, reads 0 blank hand frames of 21 in 3 runs (job 2 above). In my whole plays the mask files have finished about 280 s before the lift; on a seeded page the game refuses the press until the hero mask is loaded (that is the wait in the table) and then shows it at once. So a blank frame needs a lift that is accepted before the hero mask is ready, and none of my runs on the 121st, 122nd or 123rd made that case. Hands' 10 to 34 is STATED (the lead's figure for Hands); how it was counted was not mailed to me, so why the two differ is UNKNOWN. With desktop keys there is no hand; my probe finds no mask mesh there and that row is not a blank-frame figure.

## Orders No. 3, job 6. AFTER on 494xo and 494xs alone

One run c each (controllers, 16 torches, Treasury visit, set-back), each candidate on its own base, T4, 320x180, limit 2,400 s. MEASURED.

| Place | 494xo `39681f05` alone (on its own base) | 494xs `857921dd` alone (on its own base) |
|---|---|---|
| Dig Camp | 3.2 | 3.2 |
| Tomb Front | 2.0 + 6.9 | 2.1 |
| Entry Ramp | none | 6.6 |
| Hall of Pillars | 5.1 + 1.4 + 2.1 + 1.3 | 4.9 + 1.5 + 2.1 + 1.3 + 1.1 |
| Treasury | 5.6 + 1.4 | 5.5 + 1.4 |
| Blade Bridge | 4.8 + 1.1 + 2.2 + 3.2 | 4.7 + 1.0 + 2.2 + 3.2 |
| Gallery of Kings | 2.2 + 1.8 | 2.2 + 27.1 |
| Run out, Burial Chamber, the mask-lift frame | none | 14.4 |
| Run out, Burial Chamber | none | 8.0 |
| Run out, Key Room | 1.1 | none |
| Run out, Hall of Pillars | 1.8 | 1.8 |
| Run out, Tomb Front | 6.2 + 4.9 | none |
| Frames over 1 s, whole play | 19 | 19 |

| Build | Programs built | Later drawn to the picture | Later only off-screen | Drawn once | Never drawn with | Wall |
|---|---|---|---|---|---|---|
| 122nd, run 1 ; run 2 | 972 ; 971 | 654 ; 651 | 110 ; 111 | 84 ; 85 | 124 ; 124 | 335.1 ; 324.0 s |
| 494xo `39681f05` alone | 764 | 454 | 111 | 80 | 119 | 284.0 s |
| 494xs `857921dd` alone | 934 | 610 | 110 | 89 | 125 | 316.1 s |
| 123rd, run 1 ; run 2 | 711 ; 712 | 406 ; 407 | 111 ; 111 | 73 ; 73 | 121 ; 121 | 268.8 ; 249.8 s |
| 123rd + 494xo, run 1 ; run 2 | 723 ; 719 | 408 ; 401 | 107 ; 111 | 83 ; 76 | 125 ; 131 | 296.5 ; 246.3 s |
| 123rd + 494xs, run 1 ; run 2 | 753 ; 718 | 402 ; 406 | 107 ; 111 | 97 ; 81 | 147 ; 120 | 294.9 ; 255.7 s |
| 123rd + 494xz, run 1 ; run 2 | 728 ; 719 | 407 ; 411 | 105 ; 111 | 86 ; 75 | 130 ; 122 | 256.9 ; 307.9 s |

- 494xo alone sits on `21cecb69`: the long Gallery frame, the mask-lift frame and the Burial frame are gone, the two Tomb Front frames on the run out stay. 494xs alone sits on `ce1211c9`: the reverse. Frames over 1 s: 19 and 19, against 21 ; 21 on the 122nd and 16 ; 16 on the 123rd.
- Ruling 538vq (STATED by the lead): 494xo and 494xv are held out of the 124th on these figures.

## Lead notes L134 and L143, job 9. Gallery Hall's light count (494xw) against the 123rd

`origin/candidate/gallery-light-count-494xw` @ `f658e5039d4d347115a8fda7d9192e278763ac92`, parent the 123rd `c06888d3`. One line of `src/core/engine.ts`: in live play the point-light count handed to three.js is 14 from the first frame (STATED by Gallery Hall). Proof run first: T4 string, its own page `index-Cw1mS6iQ.js`. All rows: T4 hardware drawing, controllers unless said, link not throttled, 2 runs each, MEASURED. Not a real Quest 3.

### Frames over 1 s and the freeze places

Run c (16 wall torches, Treasury visit, set-back, use readings), 320x180, limit 2,400 s a job. Seconds per frame over 1 s:

| Place | 123rd, run 1 | 123rd, run 2 | 494xw, run 1 | 494xw, run 2 |
|---|---|---|---|---|
| Dig Camp | 3.6 | 3.2 | 6.1 + 1.8 | 5.9 + 1.8 |
| Tomb Front | 2.2 | 2.1 | 4.2 | 3.8 |
| Entry Ramp | 6.6 | 6.6 | none | none |
| Hall of Pillars | 5.1 + 1.4 + 2.3 + 1.3 | 5.0 + 1.4 + 2.2 + 1.3 | none | none |
| Treasury | 5.8 + 1.4 | 5.5 + 1.3 | none | none |
| Blade Bridge | 4.8 + 1.1 + 2.3 + 3.6 | 4.7 + 1.1 + 2.2 + 3.2 | 4.9 + 2.3 + 3.3 | 4.6 + 2.2 + 3.2 |
| Gallery of Kings | 2.4 | 2.2 | 2.3 | 2.2 |
| Run out, Key Room | 1.1 | 1.1 | 1.1 | 1.1 |
| Run out, Hall of Pillars | 1.9 | 1.7 | none | none |
| Frames over 1 s, whole play | 16 | 16 | 8 | 8 |

The longest frame at each place the lead named, run 1 ; run 2, in seconds:

| Place | 123rd | 494xw |
|---|---|---|
| Dig Camp arrival | 3.57 ; 3.17 | 6.06 ; 5.86 |
| Top of the Entry Ramp | 6.55 ; 6.60 | 0.21 ; 0.15 |
| Hall of Pillars | 5.06 ; 5.00 | 0.53 ; 0.48 |
| Treasury first look | 5.75 ; 5.45 | 0.06 ; 0.06 |
| Blade Bridge | 4.79 ; 4.74 | 4.94 ; 4.65 |

- Frames over 1 s in the whole play: 16 ; 16 on the 123rd, 8 ; 8 on 494xw. Their sum falls from about 47 s to about 26 s (added from the rounded figures of run 1).
- The frames at the top of the Entry Ramp, in the Hall of Pillars, in the Treasury and in the Hall on the run out are gone. The Blade Bridge loses one frame of four.
- The Dig Camp and the Tomb Front get worse: the arrival frame grows from 3.6 ; 3.2 s to 6.1 ; 5.9 s and a second frame of 1.8 s is new; the Tomb Front frame grows from 2.2 ; 2.1 s to 4.2 ; 3.8 s.
- Programs built in the whole play: 711 ; 712 on the 123rd, 494 ; 494 on 494xw. Second builds on the draw path: 338 ; 341 against 213 ; 213. The group in which no define differs: 135 ; 138 against 54 ; 54. The TONE_MAPPING and FLIP_SIDED groups stay. The split into warm-up path and draw path is read from outside the game, so it is STATED.

The plain whole play (no use readings), controllers and tracked hands, 320x180:

| Place | 123rd, controllers, run 1 | 123rd, controllers, run 2 | 494xw, controllers, run 1 | 494xw, controllers, run 2 | 123rd, tracked hands | 494xw, tracked hands |
|---|---|---|---|---|---|---|
| Dig Camp | 3.3 | 3.4 | 7.9 + 2.4 | 7.1 + 2.1 | 3.2 + 3.8 | 5.7 + 1.5 |
| Tomb Front | 2.2 | 3.0 | 5.2 | 4.9 | 3.5 | 3.4 |
| Entry Ramp | 6.5 | 6.8 | none | none | none | none |
| Hall of Pillars | 5.2 + 1.5 + 2.2 | 5.3 + 1.4 + 2.2 | none | none | 4.3 + 2.0 + 2.0 | none |
| Blade Bridge | 5.1 + 1.2 + 2.5 + 3.3 | 5.2 + 1.3 + 2.3 + 3.4 | 6.6 + 2.9 + 4.3 | 5.8 + 2.6 + 3.9 | 4.7 + 1.1 + 2.2 + 3.2 | 4.6 + 2.3 + 3.2 |
| Gallery of Kings | 2.3 | 2.3 | 2.9 | 2.8 | 2.2 | 2.2 |
| Run out, Key Room | 1.1 | 1.1 | 1.3 | 1.3 | 1.1 | 1.1 |
| Run out, Hall of Pillars | 1.9 | 1.9 | none | none | 1.8 | none |
| Frames over 1 s, whole play | 13 | 13 | 8 | 8 | 13 | 8 |

- Both 494xw controller runs read about 1.25 times slow in places 494xw does not touch (Gallery of Kings 2.9 ; 2.8 s against 2.3 s), so they sat on slow machines (STATED) and the table above is the better pair for the seconds. The counts agree: 13 ; 13 against 8 ; 8.
- Tracked hands, 1 run on 494xw against 2 on the 123rd: 13 ; 13 against 8. In this walk the two Dig Camp frames add up to about the same (3.2 + 3.8 against 5.7 + 1.5) and the Tomb Front frame does not grow (3.5 ; 3.6 against 3.4).

### Steady frame time, carried torch not lit

A fresh page placed at the spot and held for 20 s, 3360x1760 (both eyes), frame cap off, limit 1,800 s a job. The GPU time is read by timer query.

| Run | Hold | Game state, carried torch | Frames in the hold | Seconds | fps (mean) | Frame gap ms, median / 95th | Script ms, median / 95th | GPU time by timer query ms, median / 95th | GPU busy share | Draw calls | Triangles |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Dig Camp, 123rd, run 1 | view | `camp_arrival`, not lit (fresh page, placed at [24.795, 52.949]) | 3438 | 20.2 | 170.2 | 5.7 / 7.2 | 5.5 / 6.8 | 3.35 / 4.77 | 89 % (79 reads) | 182 | 377554 |
| Dig Camp, 123rd, run 2 | view | `camp_arrival`, not lit (fresh page, placed at [24.795, 52.949]) | 2874 | 20.3 | 141.3 | 6 / 12.6 | 5.8 / 12.1 | 3.35 / 4.98 | 76 % (79 reads) | 182 | 377554 |
| Dig Camp, 494xw, run 1 | view | `camp_arrival`, not lit (fresh page, placed at [24.795, 52.949]) | 2073 | 20.1 | 103.0 | 7.5 / 31.6 | 7.2 / 31.3 | 7.49 / 8.86 | 96 % (79 reads) | 182 | 377554 |
| Dig Camp, 494xw, run 2 | view | `camp_arrival`, not lit (fresh page, placed at [24.795, 52.949]) | 2578 | 20.1 | 128.2 | 5.9 / 26 | 5.7 / 25.7 | 5.93 / 7.2 | 97 % (79 reads) | 182 | 377554 |
| Tomb Front, 123rd, run 1 | view | `front_canyon_entry`, not lit (fresh page, placed at [0, 7]) | 3856 | 20.1 | 191.4 | 5 / 6.6 | 4.8 / 6.2 | 3.24 / 4.52 | 95 % (79 reads) | 148 | 326262 |
| Tomb Front, 123rd, run 2 | view | `front_canyon_entry`, not lit (fresh page, placed at [0, 7]) | 3173 | 20.1 | 158.1 | 4.5 / 16.3 | 4.4 / 15.8 | 3.15 / 4.45 | 81 % (78 reads) | 148 | 326262 |
| Tomb Front, 494xw, run 1 | view | `front_canyon_entry`, not lit (fresh page, placed at [0, 7]) | 2428 | 20.0 | 121.2 | 5.3 / 23.7 | 5.1 / 22.9 | 4.43 / 5.75 | 78 % (77 reads) | 148 | 326262 |
| Tomb Front, 494xw, run 2 | view | `front_canyon_entry`, not lit (fresh page, placed at [0, 7]) | 3109 | 20.2 | 154.0 | 5 / 16.4 | 4.8 / 15 | 4.61 / 5.95 | 97 % (80 reads) | 148 | 326262 |
| Entry Ramp top, 123rd, run 1 | view | `ramp_top`, not lit (fresh page, placed at [0, -1.2]) | 2534 | 20.1 | 126.1 | 6.2 / 17.8 | 5.9 / 17.4 | 3.39 / 5.17 | 70 % (78 reads) | 276 | 518836 |
| Entry Ramp top, 123rd, run 2 | view | `ramp_top`, not lit (fresh page, placed at [0, -1.2]) | 2741 | 20.3 | 135.0 | 5.9 / 16.2 | 5.7 / 15.7 | 3.49 / 5.21 | 75 % (79 reads) | 276 | 518836 |
| Entry Ramp top, 494xw, run 1 | view | `ramp_top`, not lit (fresh page, placed at [0, -1.2]) | 2318 | 20.3 | 114.4 | 8.6 / 9.8 | 8.2 / 9.2 | 5.74 / 7.43 | 88 % (79 reads) | 276 | 518836 |
| Entry Ramp top, 494xw, run 2 | view | `ramp_top`, not lit (fresh page, placed at [0, -1.2]) | 2357 | 20.1 | 117.0 | 6.6 / 19.1 | 6.3 / 18.5 | 4.73 / 6.71 | 78 % (78 reads) | 276 | 518836 |

### Steady frame time in the real walk, carried torch lit

The whole play with four holds of 15 s, 3360x1760, frame cap off, limit 2,400 s a job. The first hold stands at the camp before the torch is lit; the other three have it lit.

| Run | Hold | Game state, carried torch | Frames in the hold | Seconds | fps (mean) | Frame gap ms, median / 95th | Script ms, median / 95th | GPU time by timer query ms, median / 95th | GPU busy share | Draw calls | Triangles |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 123rd, run 1 | camp_unlit | `camp_tools_taken`, not lit | 1958 | 15.0 | 130.1 | 5.3 / 15.5 | 5.1 / 14.4 | 3.13 / 4.48 | 68 % (59 reads) | 184 | 389154 |
| 123rd, run 1 | camp_lit | `camp_torch_lit`, lit | 2426 | 15.1 | 160.5 | 5.3 / 11.3 | 5.1 / 11 | 3.25 / 4.42 | 81 % (59 reads) | 186 | 398130 |
| 123rd, run 1 | tombfront_lit | `front_canyon_entry`, lit | 2155 | 15.0 | 143.4 | 5.1 / 17.4 | 4.9 / 17.1 | 2.25 / 3.67 | 63 % (59 reads) | 148 | 326262 |
| 123rd, run 1 | ramptop_lit | `ramp_top`, lit | 2137 | 15.1 | 141.9 | 6.2 / 10.5 | 6 / 10.3 | 3.55 / 5.15 | 78 % (59 reads) | 290 | 547926 |
| 123rd, run 2 | camp_unlit | `camp_tools_taken`, not lit | 1456 | 15.2 | 95.8 | 5.4 / 27.7 | 5.2 / 26.9 | 3.02 / 5.45 | 53 % (59 reads) | 184 | 389154 |
| 123rd, run 2 | camp_lit | `camp_torch_lit`, lit | 2059 | 15.1 | 136.3 | 5.5 / 17.5 | 5.3 / 17.1 | 3.22 / 4.54 | 72 % (58 reads) | 186 | 398130 |
| 123rd, run 2 | tombfront_lit | `front_canyon_entry`, lit | 2225 | 15.0 | 148.2 | 4.9 / 16.1 | 4.7 / 15.7 | 2.31 / 3.29 | 66 % (58 reads) | 148 | 326262 |
| 123rd, run 2 | ramptop_lit | `ramp_top`, lit | 1711 | 15.2 | 112.6 | 6.5 / 22.6 | 6.3 / 21.7 | 3.46 / 5.54 | 64 % (58 reads) | 290 | 547926 |
| 494xw, run 1 | camp_unlit | `camp_tools_taken`, not lit | 1936 | 15.1 | 128.3 | 5.9 / 26.2 | 5.7 / 25.9 | 5.69 / 6.94 | 96 % (59 reads) | 184 | 389154 |
| 494xw, run 1 | camp_lit | `camp_torch_lit`, lit | 1939 | 15.2 | 127.4 | 6.3 / 21.9 | 6.1 / 21.5 | 5.7 / 7.05 | 96 % (60 reads) | 186 | 398130 |
| 494xw, run 1 | tombfront_lit | `front_canyon_entry`, lit | 2915 | 15.0 | 194.1 | 4.9 / 5.6 | 4.7 / 5.4 | 3.15 / 4.19 | 96 % (59 reads) | 148 | 326262 |
| 494xw, run 1 | ramptop_lit | `ramp_top`, lit | 1952 | 15.1 | 129.6 | 6.8 / 11.5 | 6.6 / 10.9 | 5.28 / 6.75 | 95 % (59 reads) | 290 | 547926 |
| 494xw, run 2 | camp_unlit | `camp_tools_taken`, not lit | 1561 | 15.3 | 102.0 | 7 / 23.1 | 6.8 / 22.7 | 5.19 / 6.84 | 76 % (58 reads) | 184 | 389154 |
| 494xw, run 2 | camp_lit | `camp_torch_lit`, lit | 1449 | 15.0 | 96.4 | 6.9 / 22.4 | 6.7 / 22 | 5.2 / 6.79 | 75 % (52 reads) | 186 | 398130 |
| 494xw, run 2 | tombfront_lit | `front_canyon_entry`, lit | 1955 | 15.1 | 129.3 | 5 / 21.5 | 4.8 / 21.2 | 2.8 / 3.93 | 66 % (57 reads) | 148 | 326262 |
| 494xw, run 2 | ramptop_lit | `ramp_top`, lit | 1430 | 15.4 | 92.9 | 7.3 / 27.7 | 6.8 / 24.7 | 4.64 / 7.27 | 64 % (60 reads) | 290 | 547926 |

GPU time per frame, median, 123rd run 1 ; run 2 against 494xw run 1 ; run 2:

| Place | Carried torch | 123rd | 494xw | Times the 123rd |
|---|---|---|---|---|
| Dig Camp | not lit, fresh page | 3.35 ; 3.35 ms | 7.49 ; 5.93 ms | 1.8 to 2.2 |
| Dig Camp | not lit, in the walk | 3.13 ; 3.02 ms | 5.69 ; 5.19 ms | 1.7 to 1.9 |
| Dig Camp | lit | 3.25 ; 3.22 ms | 5.70 ; 5.20 ms | 1.6 to 1.8 |
| Tomb Front | not lit, fresh page | 3.24 ; 3.15 ms | 4.43 ; 4.61 ms | 1.4 to 1.5 |
| Tomb Front | lit | 2.25 ; 2.31 ms | 3.15 ; 2.80 ms | 1.2 to 1.4 |
| Top of the Entry Ramp | not lit, fresh page | 3.39 ; 3.49 ms | 5.74 ; 4.73 ms | 1.4 to 1.7 |
| Top of the Entry Ramp | lit | 3.55 ; 3.46 ms | 5.28 ; 4.64 ms | 1.3 to 1.5 |

- 494xw costs GPU time in steady play at every place measured, most at the Dig Camp. Draw calls and triangles are the same on both builds, so the cost is in the shaders (14 light slots where the 123rd runs fewer, STATED as the cause from Gallery Hall's account).
- The fps column is with the frame cap off and is held by the script time of the page (5 to 7 ms a frame), which moves with the machine. It does not rank the builds; the timer-query figure does.
- On a T4 at this size every figure is far under one 72 Hz frame (13.9 ms). What 1.2 to 2.2 times the GPU time does on the chip of a Quest 3 is UNKNOWN; a T4 is not that chip.
- "Unlit and lit" is read here as the carried torch not lit and lit.

## Lead notes L147 and L149, jobs 494ye, 494yh, 494yp, 494yq. The Treasury crossing

Asked: the Treasury crossing (Hall of Pillars doorway, Treasury approach, first Treasury entry, jewel pickup, back out) in headset modes, on the 123rd, on the hold `21cecb69`, on Gallery Hall's fixed light count (494xw) and on Hands' warm-up at each area's own light count (494yf). For each: frames over 1 s, programs built in the worst frame, the point-light count before and after.

Every row is a software headset session (iwer 2.9.2, Quest 3 emulated, both eyes), 320x180, link not throttled. Not a physical Quest. A real Quest 3: UNKNOWN.

### The drive and its marks

`make-torch-drive.mjs` with `DTE_DRIVE_TREASURY=1 DTE_DRIVE_JEWEL=1 DTE_DRIVE_END_AFTER_TREASURY=1`: the 16 wall torches are lit on the way, the walker turns off the Hall's aisle into the Treasury, looks round, pries the hero chest and takes the jewel (the game's own actions `pry_treasury_chest` and `take_treasury_jewel`), walks back out to the aisle, and the drive ends there by its own switch. The drive writes a mark at each step, so the legs are cut by the drive and not by eye. The probe reads the point-light count from each program's own text (`uniform PointLight pointLights[ N ]`).

### Which commit carries what (my git check)

- The hold `21cecb69` sits on the 121st `95371ab5`. It is not in the 122nd `33642a3d`; it is in the 123rd `c06888d3`.
- 494xw `f658e503` and 494yf `ed9c8ad7` both sit on the 123rd.
- An early mail of mine said the 122nd has the hold. That was wrong and was withdrawn the same evening.

### Jobs 494yp and 494yq, rulings 538wq and 538wt. Hands' 494yf and Gallery Hall's 494xw against the 123rd, on the T4 and in software drawing

A = the 123rd `c06888d3c977a4108dc9359ea08a414bb18f2911`, built to code `101e23486051` (the gated code). B = `origin/candidate/hands-area-light-warmup-494yf` @ `ed9c8ad7c1e65513ad6e4c61276f4b790dbf4f23`, built to code `f1f3799ebdd9`. Both built beside the clone with the private sound store at `8929a36d` (4 of 4 packs, 5,892,176 bytes). 494xw = the 123rd + `f658e503` (a reference only; it stays out of every merge), the silent build, code `ef423e6997e2`. Controllers. The T4 rows are hardware drawing on a cloud Tesla T4 (2 runs each of A and B, 1 of 494xw; limit 2,400 s a run, 1,800 s for 494xw). The software rows ran on my own 4-core cloud machine, one after the other, each once. MEASURED.

| Run | Drawing | Wall, s | Frames over 1 s in the crossing | Frames over 1 s in the whole run | Worst frame on the two entry legs, s | Programs built in it | Seconds inside shader build calls in it | Point lights its programs are written for | Jewel step |
|---|---|---|---|---|---|---|---|---|---|
| 494xw, T4 | T4 | 109 | 0 (none) | 6 | 0.06 | 0 | 0.00 |  | PASS |
| A, T4, run 1 | T4 | 130 | 3 (1.65, 6.84, 1.56) | 11 | 6.84 | 35 | 6.71 | 27 for 10, 8 none | PASS |
| A, T4, run 2 | T4 | 109 | 3 (1.33, 6.03, 1.55) | 11 | 6.03 | 35 | 5.94 | 27 for 10, 8 none | PASS |
| B, T4, run 1 | T4 | 112 | 1 (1.34) | 10 | 0.41 | 2 | 0.39 | 2 for 10 | PASS |
| B, T4, run 2 | T4 | 108 | 1 (1.41) | 10 | 0.37 | 2 | 0.35 | 2 for 10 | PASS |
| 494xw, software | software | 1,436 | 0 (none) | 36 | 0.76 | 0 | 0.00 |  | PASS |
| A, software | software | 1,204 | 4 (1.93, 2.53, 2.33, 1.13) | 22 | 2.53 | 35 | 2.18 | 27 for 10, 8 none | PASS |
| B, software | software | 1,213 | 4 (1.95, 3.02, 1.26, 1.11) | 22 | 3.02 | 0 | 0.00 |  | PASS |

| Leg | Programs built | Most in one frame | Seconds inside shader build calls | Longest frame, s | Frames over 1 s |
|---|---|---|---|---|---|
| Hall of Pillars, aisle to the Treasury turn | 0 ; 20 ; 13 ; 18 ; 18 ; 0 ; 13 ; 19 | 0 ; 13 ; 13 ; 13 ; 13 ; 0 ; 13 ; 13 | 0.00 ; 1.60 ; 1.29 ; 1.30 ; 1.33 ; 0.00 ; 0.64 ; 0.66 | 0.07 ; 1.65 ; 1.33 ; 1.34 ; 1.41 ; 0.75 ; 1.93 ; 1.95 | 0 ; 1 ; 1 ; 1 ; 1 ; 0 ; 1 ; 1 |
| Hall of Pillars doorway (aisle to the gap in the trough) | 0 ; 3 ; 2 ; 4 ; 4 ; 0 ; 0 ; 11 | 0 ; 1 ; 1 ; 1 ; 1 ; 0 ; 0 ; 2 | 0.00 ; 0.00 ; 0.00 ; 0.00 ; 0.00 ; 0.00 ; 0.00 ; 0.00 | 0.05 ; 0.16 ; 0.07 ; 0.11 ; 0.15 ; 0.61 ; 0.52 ; 0.53 | 0 ; 0 ; 0 ; 0 ; 0 ; 0 ; 0 ; 0 |
| Treasury approach (trough gap to the door) | 0 ; 2 ; 3 ; 8 ; 9 ; 0 ; 0 ; 0 | 0 ; 1 ; 1 ; 2 ; 2 ; 0 ; 0 ; 0 | 0.00 ; 0.00 ; 0.00 ; 0.00 ; 0.00 ; 0.00 ; 0.00 ; 0.00 | 0.05 ; 0.51 ; 0.20 ; 0.09 ; 0.09 ; 0.51 ; 0.55 ; 0.65 | 0 ; 0 ; 0 ; 0 ; 0 ; 0 ; 0 ; 0 |
| First Treasury entry (door to the chests) | 0 ; 60 ; 44 ; 1 ; 2 ; 0 ; 36 ; 1 | 0 ; 35 ; 35 ; 1 ; 1 ; 0 ; 35 ; 1 | 0.00 ; 7.61 ; 5.95 ; 0.01 ; 0.00 ; 0.00 ; 2.18 ; 0.08 | 0.06 ; 6.84 ; 6.03 ; 0.12 ; 0.05 ; 0.58 ; 2.53 ; 3.02 | 0 ; 1 ; 1 ; 0 ; 0 ; 0 ; 2 ; 1 |
| First Treasury entry (looking round) | 0 ; 15 ; 31 ; 2 ; 2 ; 0 ; 15 ; 1 | 0 ; 10 ; 10 ; 2 ; 2 ; 0 ; 10 ; 1 | 0.00 ; 3.15 ; 3.24 ; 0.39 ; 0.35 ; 0.00 ; 1.04 ; 0.12 | 0.06 ; 1.56 ; 1.55 ; 0.41 ; 0.37 ; 0.76 ; 1.13 ; 1.26 | 0 ; 1 ; 1 ; 0 ; 0 ; 0 ; 1 ; 2 |
| Jewel pickup (to the chest, lid pried) | 0 ; 0 ; 24 ; 0 ; 0 ; 0 ; 0 ; 0 | 0 ; 0 ; 6 ; 0 ; 0 ; 0 ; 0 ; 0 | 0.00 ; 0.00 ; 0.65 ; 0.00 ; 0.00 ; 0.00 ; 0.00 ; 0.00 | 0.19 ; 0.14 ; 0.45 ; 0.21 ; 0.19 ; 0.74 ; 0.80 ; 0.81 | 0 ; 0 ; 0 ; 0 ; 0 ; 0 ; 0 ; 0 |
| Jewel pickup (jewel taken) | 1 ; 1 ; 1 ; 0 ; 0 ; 1 ; 1 ; 0 | 1 ; 1 ; 1 ; 0 ; 0 ; 1 ; 1 ; 0 | 0.67 ; 0.55 ; 0.49 ; 0.00 ; 0.00 ; 0.02 ; 0.02 ; 0.00 | 0.69 ; 0.56 ; 0.51 ; 0.05 ; 0.04 ; 0.66 ; 0.80 ; 0.59 | 0 ; 0 ; 0 ; 0 ; 0 ; 0 ; 0 ; 0 |
| Inside, after the pickup | 0 ; 0 ; 0 ; 0 ; 0 ; 0 ; 0 ; 0 | 0 ; 0 ; 0 ; 0 ; 0 ; 0 ; 0 ; 0 | 0.00 ; 0.00 ; 0.00 ; 0.00 ; 0.00 ; 0.00 ; 0.00 ; 0.00 | 0.05 ; 0.07 ; 0.06 ; 0.06 ; 0.06 ; 0.82 ; 0.83 ; 0.78 | 0 ; 0 ; 0 ; 0 ; 0 ; 0 ; 0 ; 0 |
| Back out (to the door) | 0 ; 0 ; 0 ; 0 ; 0 ; 0 ; 0 ; 0 | 0 ; 0 ; 0 ; 0 ; 0 ; 0 ; 0 ; 0 | 0.00 ; 0.01 ; 0.00 ; 0.00 ; 0.00 ; 0.00 ; 0.00 ; 0.00 | 0.05 ; 0.07 ; 0.07 ; 0.07 ; 0.06 ; 0.75 ; 0.67 ; 0.60 | 0 ; 0 ; 0 ; 0 ; 0 ; 0 ; 0 ; 0 |
| Back out (door to the aisle) | 0 ; 0 ; 0 ; 3 ; 3 ; 0 ; 0 ; 0 | 0 ; 0 ; 0 ; 1 ; 1 ; 0 ; 0 ; 0 | 0.00 ; 0.01 ; 0.01 ; 0.00 ; 0.00 ; 0.00 ; 0.00 ; 0.00 | 0.05 ; 0.06 ; 0.04 ; 0.07 ; 0.05 ; 0.43 ; 0.74 ; 0.44 | 0 ; 0 ; 0 ; 0 ; 0 ; 0 ; 0 ; 0 |

The runs in the second table, in order: 494xw on the T4 ; A on the T4, run 1 ; run 2 ; B on the T4, run 1 ; run 2 ; 494xw in software ; A in software ; B in software.

- On the T4 the first Treasury entry of A is a 6.84 ; 6.03 s frame (35 programs, 6.71 ; 5.94 s inside shader build calls), then a 10-program frame of 1.56 ; 1.55 s. On B neither is there: no frame over 0.41 ; 0.37 s on the two entry legs. On 494xw no frame over 0.06 s.
- The 35 programs of A's frame: 27 written for 10 point lights, 8 with no light text. At their build before, the same materials were written for 14 (20), 4 (3), 5 (1) and 10 (1); 2 had no earlier build. The count drops from 14 in the Hall to 10 in the Treasury and everything in sight is built again.
- On B the programs for 10 lights are built ahead: 59 ; 57 (T4) and 68 (software) of them before the crossing starts, none on A.
- The one frame over 1 s left in the crossing on B is a 13-program frame in the Hall, on the aisle toward the Treasury turn: Tomb Front and Entry Ramp materials rewritten from 6 or 4 point lights to 14. It is in A too (1.65 ; 1.33 s on A, 1.34 ; 1.41 s on B). 494yf does not touch it. It is not in 494xw.
- 494xw builds 1 program in the whole crossing (the jewel's own material when it is taken, written for 14, a 0.69 s frame on the T4). In its whole walk: 315 programs, 131 written for 14 point lights, 31 for 5, 18 for 4, 135 with no light text. Its 6 frames over 1 s on the T4 (23.1 s together) all fall at the Dig Camp arrival (1.00, 3.18, 4.13, 7.69, 2.19 s) and the Tomb Front door seal (4.90 s).
- Earlier in the walk, on the T4, B has one more frame over 1 s than A at the Dig Camp arrival (1.01 ; 1.02 s, 18 programs) and a longer one at the Tomb Front door seal (3.31 ; 3.25 s, 35 programs, against 2.49 ; 2.20 s, 26 programs). The frame at the Tomb door or ramp top (55 to 57 programs) reads 6.20 ; 6.10 s on B against 8.20 ; 6.68 s on A, and the Hall entry 3.60 ; 3.30 s (6 programs) against 6.42 ; 5.23 s (17 programs). Frames over 1 s in the whole walk, their sum: A 39.8 ; 33.8 s, B 26.5 ; 25.9 s.
- In software drawing the worst frame of B does not fall (A 2.53 s ; B 3.02 s). On B that frame builds no program and creates no GPU object. On A a frame of the same kind (2.33 s, no program built) follows the build frame. On the T4 neither exists, and in software it is not there on 494xw (0.58 s). STATED, my reading: the software drawer pays at the first real draw with new programs. On 494xw the programs for 14 lights have been drawn with before the door; on B the programs for 10 lights are built ahead but first drawn with at the door. So software drawing can show that the builds are gone, not that the stall is gone.
- The 494xw software run reads 36 frames over 1 s in the whole run against 22 ; 22 on the pair. Not like for like: I ran table scripts on the same machine during that run.
- A's run 2 on the T4 also built 24 programs (at most 6 in a frame, longest frame 0.45 s) on the walk to the chest; run 1 built none there. Cause UNKNOWN.

The pair is kept as `tools/measure-494xa/pair-494yp.sh` (`build`, `local`, `t4`, `table`); a send of up to four T4 runs of the same drive is `t4-send.sh`.

### Ruling 538wz. The 125th merge against the 123rd, and the steady cost of a fixed light count of 14

The 125th = `origin/join/candidate-125-batch` @ `f877eea538845d6b6bc510be12cf24590f57540a`, built beside the clone to code `cd69bad4bf8b` (the code the Joiner states) with the sound store at `8929a36d`. By my git check it holds `66258c8c`, `d213dac4`, `ed9c8ad7` (Hands' 494yf), `bb3b5577`, `8dca95b5` and the 123rd; it does not hold 494xw `f658e503`. Same drive as before: controllers, both eyes, 320x180, 16 wall torches lit, Treasury visit with the jewel, link not throttled, the drive ends after the crossing. T4 rows: one send of four runs at 2:17 AM MST on December 24 (the 125th, a third run of the 123rd, and the two steady-cost runs below), limits 1,800 and 2,400 s, 676 s of tool time together. Software row: my own 4-core cloud machine, one run, limit 1,800 s, wall 1,205.7 s. MEASURED.

| Run | Drawing | Wall, s | Frames over 1 s in the crossing | Frames over 1 s in the whole run | Worst frame on the two entry legs, s | Programs built in it | Seconds inside shader build calls in it | Point lights its programs are written for | Jewel step |
|---|---|---|---|---|---|---|---|---|---|
| 125th, T4 | T4 | 115 | 1 (1.43) | 10 | 0.41 | 2 | 0.40 | 2 for 10 | PASS |
| 123rd, T4, run 3 | T4 | 108 | 3 (1.34, 6.04, 1.60) | 11 | 6.04 | 35 | 5.95 | 27 for 10, 8 none | PASS |
| 123rd, T4, run 1 | T4 | 130 | 3 (1.65, 6.84, 1.56) | 11 | 6.84 | 35 | 6.71 | 27 for 10, 8 none | PASS |
| 123rd, T4, run 2 | T4 | 109 | 3 (1.33, 6.03, 1.55) | 11 | 6.03 | 35 | 5.94 | 27 for 10, 8 none | PASS |
| 125th, software | software | 1,211 | 4 (2.11, 2.98, 1.37, 1.09) | 23 | 2.98 | 0 | 0.00 |  | PASS |
| 494yf, software | software | 1,213 | 4 (1.95, 3.02, 1.26, 1.11) | 22 | 3.02 | 0 | 0.00 |  | PASS |
| 123rd, software | software | 1,204 | 4 (1.93, 2.53, 2.33, 1.13) | 22 | 2.53 | 35 | 2.18 | 27 for 10, 8 none | PASS |

| Leg | Programs built | Most in one frame | Seconds inside shader build calls | Longest frame, s | Frames over 1 s |
|---|---|---|---|---|---|
| Hall of Pillars, aisle to the Treasury turn | 18 ; 13 ; 20 ; 13 ; 17 ; 19 ; 13 | 13 ; 13 ; 13 ; 13 ; 13 ; 13 ; 13 | 1.38 ; 1.29 ; 1.60 ; 1.29 ; 0.65 ; 0.66 ; 0.64 | 1.43 ; 1.34 ; 1.65 ; 1.33 ; 2.11 ; 1.95 ; 1.93 | 1 ; 1 ; 1 ; 1 ; 1 ; 1 ; 1 |
| Hall of Pillars doorway (aisle to the gap in the trough) | 8 ; 0 ; 3 ; 2 ; 9 ; 11 ; 0 | 2 ; 0 ; 1 ; 1 ; 2 ; 2 ; 0 | 0.00 ; 0.00 ; 0.00 ; 0.00 ; 0.00 ; 0.00 ; 0.00 | 0.06 ; 0.19 ; 0.16 ; 0.07 ; 0.50 ; 0.53 ; 0.52 | 0 ; 0 ; 0 ; 0 ; 0 ; 0 ; 0 |
| Treasury approach (trough gap to the door) | 2 ; 2 ; 2 ; 3 ; 4 ; 0 ; 0 | 1 ; 1 ; 1 ; 1 ; 1 ; 0 ; 0 | 0.00 ; 0.00 ; 0.00 ; 0.00 ; 0.00 ; 0.00 ; 0.00 | 0.09 ; 0.20 ; 0.51 ; 0.20 ; 0.59 ; 0.65 ; 0.55 | 0 ; 0 ; 0 ; 0 ; 0 ; 0 ; 0 |
| First Treasury entry (door to the chests) | 1 ; 44 ; 60 ; 44 ; 1 ; 1 ; 36 | 1 ; 35 ; 35 ; 35 ; 1 ; 1 ; 35 | 0.00 ; 5.95 ; 7.61 ; 5.95 ; 0.08 ; 0.08 ; 2.18 | 0.08 ; 6.04 ; 6.84 ; 6.03 ; 2.98 ; 3.02 ; 2.53 | 0 ; 1 ; 1 ; 1 ; 1 ; 1 ; 2 |
| First Treasury entry (looking round) | 2 ; 29 ; 15 ; 31 ; 1 ; 1 ; 15 | 2 ; 10 ; 10 ; 10 ; 1 ; 1 ; 10 | 0.40 ; 3.20 ; 3.15 ; 3.24 ; 0.12 ; 0.12 ; 1.04 | 0.41 ; 1.60 ; 1.56 ; 1.55 ; 1.37 ; 1.26 ; 1.13 | 0 ; 1 ; 1 ; 1 ; 1 ; 2 ; 1 |
| Jewel pickup (to the chest, lid pried) | 0 ; 4 ; 0 ; 24 ; 0 ; 0 ; 0 | 0 ; 1 ; 0 ; 6 ; 0 ; 0 ; 0 | 0.00 ; 0.00 ; 0.00 ; 0.65 ; 0.00 ; 0.00 ; 0.00 | 0.12 ; 0.15 ; 0.14 ; 0.45 ; 0.93 ; 0.81 ; 0.80 | 0 ; 0 ; 0 ; 0 ; 0 ; 0 ; 0 |
| Jewel pickup (jewel taken) | 0 ; 26 ; 1 ; 1 ; 0 ; 0 ; 1 | 0 ; 6 ; 1 ; 1 ; 0 ; 0 ; 1 | 0.00 ; 1.08 ; 0.55 ; 0.49 ; 0.00 ; 0.00 ; 0.02 | 0.06 ; 0.54 ; 0.56 ; 0.51 ; 0.54 ; 0.59 ; 0.80 | 0 ; 0 ; 0 ; 0 ; 0 ; 0 ; 0 |
| Inside, after the pickup | 0 ; 0 ; 0 ; 0 ; 0 ; 0 ; 0 | 0 ; 0 ; 0 ; 0 ; 0 ; 0 ; 0 | 0.00 ; 0.00 ; 0.00 ; 0.00 ; 0.00 ; 0.00 ; 0.00 | 0.06 ; 0.06 ; 0.07 ; 0.06 ; 0.74 ; 0.78 ; 0.83 | 0 ; 0 ; 0 ; 0 ; 0 ; 0 ; 0 |
| Back out (to the door) | 0 ; 0 ; 0 ; 0 ; 0 ; 0 ; 0 | 0 ; 0 ; 0 ; 0 ; 0 ; 0 ; 0 | 0.00 ; 0.00 ; 0.01 ; 0.00 ; 0.00 ; 0.00 ; 0.00 | 0.08 ; 0.05 ; 0.07 ; 0.07 ; 1.09 ; 0.60 ; 0.67 | 0 ; 0 ; 0 ; 0 ; 1 ; 0 ; 0 |
| Back out (door to the aisle) | 3 ; 0 ; 0 ; 0 ; 0 ; 0 ; 0 | 1 ; 0 ; 0 ; 0 ; 0 ; 0 ; 0 | 0.00 ; 0.00 ; 0.01 ; 0.01 ; 0.00 ; 0.00 ; 0.00 | 0.09 ; 0.04 ; 0.06 ; 0.04 ; 0.39 ; 0.44 ; 0.74 | 0 ; 0 ; 0 ; 0 ; 0 ; 0 ; 0 |

The runs in the second table, in order: the 125th on the T4 ; the 123rd on the T4, run 3 ; run 1 ; run 2 ; the 125th in software ; 494yf in software ; the 123rd in software.

- On the T4 the first Treasury entry of the 125th builds 1 program (a sprite material with no light text) in a 0.08 s frame, and 2 programs written for 10 point lights while looking round (0.41 s). On the 123rd the same legs hold the 35-program frame of 6.04 ; 6.84 ; 6.03 s and the 10-program frame of 1.60 ; 1.56 ; 1.55 s. The jewel step is PASS in every run.
- Frames over 1 s in the crossing on the T4: 1 on the 125th (1.43 s, the 13-program frame in the Hall aisle: 10 programs written for 14 lights, 3 with none) against 3 in each run of the 123rd. In the whole run: 10 (27.6 s together) against 11 (33.2 s in run 3).
- The 125th reads as Hands' 494yf alone did (entry worst 0.41 ; 0.37 s, 1 frame over 1 s in the crossing, 10 in the whole run).
- In software drawing the 125th builds 1 program on the door-to-chests leg; its worst frame there is 2.98 s with no program built in it (494yf alone 3.02 s, the 123rd 2.53 s). As said above, software drawing shows that the builds are gone, not that the stall is gone.

The 10 frames over 1 s of the 125th on the T4, read from its result file (`frames_over.py`); the headset session starts at 8.47 s of page time:

| No. | Began ; ended, s of page time | Length, s | Area and state | In the headset session | Tick (between) | Walker x, z at the end of the state before ; of this state | Programs built | Seconds inside shader build calls | Rest of the frame, s | Textures ; buffers ; vertex arrays created | Draw calls, frame before ; this | Triangles, frame before ; this | Meshes in the scene, before ; after | Garbage collection ; script compile, ms | Light counts (programs) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 1.20 ; 3.10 | 1.90 | 1 camp_arrival (since 3.10) | no, before it starts | 0 (exact) | not known ; 25.56, 55.01 | 24 | 0.00 | 1.90 | 0 ; 0 ; 0 | 0 ; 0 | 0 ; 0 | not known ; 22 | 26 ; 133 | 9 for 4, 15 none |
| 2 | 5.53 ; 7.80 | 2.27 | 1 camp_arrival (since 3.10) | no, before it starts | 0 (exact) | not known ; 25.56, 55.01 | 12 | 1.97 | 0.30 | 67 ; 102 ; 23 | 0 ; 41 | 0 ; 69678 | 34 ; 34 | 0 ; 2 | 10 for 4, 2 none |
| 3 | 8.48 ; 11.93 | 3.45 | 1 camp_arrival (since 11.93) | yes | 0 to 327 | 25.56, 55.01 ; 22.81, 54.34 | 23 | 3.23 | 0.22 | 19 ; 55 ; 38 | 0 ; 76 | 0 ; 230314 | 34 ; 38 | 9 ; 15 | 15 for 4, 8 none |
| 4 | 16.97 ; 18.02 | 1.05 | 1 camp_arrival (since 11.93) | yes | 0 to 327 | 25.56, 55.01 ; 22.81, 54.34 | 18 | 0.97 | 0.07 | 3 ; 75 ; 18 | 86 ; 122 | 287690 ; 297336 | 90 ; 90 | 2 ; 0 | 8 for 4, 10 none |
| 5 | 37.45 ; 40.82 | 3.37 | 2 front_door_seal (since 36.72) | yes | 1821 to 1911 | 0, 4.17 ; 0, 0.94 | 35 | 3.23 | 0.14 | 6 ; 266 ; 72 | 140 ; 298 | 314390 ; 554538 | 151 ; 151 | 2 ; 0 | 28 for 4, 7 none |
| 6 | 43.72 ; 50.17 | 6.45 | 2 front_door_open (since 41.70) | yes | 1911 to 2370 | 0, 0.94 ; 0.05, 0.16 | 54 | 6.25 | 0.21 | 0 ; 0 ; 117 | 296 ; 296 | 553930 ; 553930 | 151 ; 151 | 9 ; 2 | 1 for 14, 42 for 6, 11 none |
| 7 | 66.22 ; 69.93 | 3.71 | 4 pillars_entry (since 64.34) | yes | 3676 to 3786 | 0, -27.83 ; -1.33, -29.43 | 6 | 3.62 | 0.09 | 0 ; 0 ; 33 | 92 ; 84 | 249574 ; 229268 | 174 ; 173 | 0 ; 0 | 6 for 14 |
| 8 | 70.64 ; 72.27 | 1.63 | 4 pillars_lit (since 70.37) | yes | 3786 to 5182 | -1.33, -29.43 ; 1.32, -44.68 | 5 | 1.60 | 0.02 | 0 ; 0 ; 5 | 78 ; 92 | 203336 ; 226844 | 173 ; 172 | 0 ; 0 | 5 for 14 |
| 9 | 75.61 ; 77.97 | 2.36 | 4 pillars_lit (since 70.37) | yes | 3786 to 5182 | -1.33, -29.43 ; 1.32, -44.68 | 15 | 2.31 | 0.05 | 0 ; 0 ; 56 | 84 ; 216 | 200460 ; 415104 | 172 ; 172 | 0 ; 0 | 9 for 14, 6 none |
| 10 | 93.13 ; 94.55 | 1.43 | 4 pillars_mirrors_aligned (since 90.79) | yes | 5182 to 5863 | 1.32, -44.68 ; 4.91, -39.76 | 13 | 1.38 | 0.05 | 0 ; 10 ; 26 | 90 ; 208 | 219296 ; 407490 | 178 ; 178 | 2 ; 0 | 10 for 14, 3 none |

Two are before the session starts, one is its first frame, one is at the Dig Camp, two are at the tomb door (the walker stands at the shut door in the first), three are in the Hall of Pillars and one is before the Treasury. From the second on, 87 to 98% of each is time inside shader build calls.

**MY ERROR, 1:41 AM MST.** My disk filled while the 125th's changed files were packed, and the pack was cut short in its last file (a sound file). Laying it on my local page failed, I did not read that failure, and I started a software run on a page that the run tool had rebuilt from the checked-out source (the 121st). The lead let me stop that one run (ruling 538xf): stopped at 1:51 AM after 578 s, not a row, kept as `sw-MISSTART-121page-controller-320`. The pack was mended with the identical sound file from the store and then checked against a fresh build of `f877eea5`: 42 of 43 files identical, the 43rd (the build record) differing only in the time of the build and the build seconds (`check-overlay.sh`). `build-overlay.sh` now stops when the pack is not whole, and `local-run.sh` starts a local run only when the files on disk are the pack's.

**Steady cost, ruling 538wz item 3.** Hands' 494yf `ed9c8ad7` (light counts 4, 6 and 10 by room, STATED by the lead) against 494xw `f658e503` (one fixed count of 14), both silent builds on the 123rd's base, one run each on a T4 at 3360x1760 (the session took the full size), frame cap off, GPU time by timer query. The walker stands still for 15 s at each station; a hold starts when no deferred load is pending and 480 more steps have passed, so the programs are built. Stations: at the camp lamp in the Dig Camp after the tools are taken (24.73, 53.00), torch not lit and lit; in the Tomb Front court at (0, 7.29) facing the tomb door; at the top of the Entry Ramp (0, -0.9); inside the Treasury at (7.88, -41.17) with the jewel taken, facing the chest stack. MEASURED.

| Run | Hold | Game state, carried torch | Frames in the hold | Seconds | fps (mean) | Frame gap ms, median / 95th | Script ms, median / 95th | GPU time by timer query ms, median / 95th | GPU busy share | Draw calls | Triangles |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 494yf ed9c8ad7 | camp_unlit | `camp_tools_taken`, not lit | 2472 | 15.2 | 162.9 | 5.4 / 10.3 | 5.2 / 9.9 | 3.25 / 4.53 | 83 % (59 reads) | 184 | 389154 |
| 494yf ed9c8ad7 | camp_lit | `camp_torch_lit`, lit | 2450 | 15.1 | 162.5 | 5.3 / 11.1 | 5.1 / 10.7 | 3.27 / 4.57 | 84 % (59 reads) | 186 | 398130 |
| 494yf ed9c8ad7 | tombfront_lit | `front_canyon_entry`, lit | 2911 | 15.0 | 193.6 | 4.5 / 9.8 | 4.3 / 9.6 | 2.35 / 3.19 | 82 % (58 reads) | 148 | 326262 |
| 494yf ed9c8ad7 | ramptop_lit | `ramp_top`, lit | 2071 | 15.1 | 136.9 | 6.3 / 12.4 | 6.1 / 12.1 | 3.61 / 5.31 | 77 % (59 reads) | 290 | 547926 |
| 494yf ed9c8ad7 | treasury_lit | `treasury_chest_opened`, lit | 2380 | 15.2 | 156.3 | 4.3 / 18.8 | 4.1 / 18.5 | 4.05 / 5.02 | 91 % (60 reads) | 96 | 251096 |
| 494xw f658e503 | camp_unlit | `camp_tools_taken`, not lit | 1618 | 15.1 | 107.4 | 5.8 / 27.5 | 5.6 / 27 | 5.55 / 6.93 | 82 % (59 reads) | 184 | 389154 |
| 494xw f658e503 | camp_lit | `camp_torch_lit`, lit | 1642 | 15.1 | 108.6 | 5.9 / 28.2 | 5.7 / 28 | 5.56 / 6.95 | 82 % (58 reads) | 186 | 398130 |
| 494xw f658e503 | tombfront_lit | `front_canyon_entry`, lit | 2288 | 15.2 | 150.5 | 4.6 / 17.4 | 4.4 / 17.1 | 3.07 / 3.99 | 76 % (59 reads) | 148 | 326262 |
| 494xw f658e503 | ramptop_lit | `ramp_top`, lit | 1557 | 15.3 | 102.0 | 7 / 26.6 | 6.8 / 23.7 | 5.09 / 6.77 | 74 % (60 reads) | 290 | 547926 |
| 494xw f658e503 | treasury_lit | `treasury_chest_opened`, lit | 1988 | 15.1 | 131.5 | 4.4 / 25.5 | 4.2 / 25.1 | 5.21 / 6.1 | 91 % (59 reads) | 96 | 251096 |

- Median GPU time per frame, fixed 14 against 4/6/10: Dig Camp 5.55 against 3.25 ms (+2.30 ms, +71%), Tomb Front 3.07 against 2.35 ms (+0.72 ms, +31%), top of the Entry Ramp 5.09 against 3.61 ms (+1.48 ms, +41%), Treasury 5.21 against 4.05 ms (+1.16 ms, +29%). Draw calls and triangles are the same in both builds.
- The frame gap is taken with the cap off on a cloud CPU and its 95th percentile moves with the machine; the GPU column is the one to compare. It agrees with the holds of job 9 above (the 123rd 3.13 ; 3.02 ms against 494xw 5.69 ; 5.19 ms at the camp).
- One run each. Every hold holds 1,557 to 2,911 frames, more than the 300 asked. What the same light counts cost on the chip of a Quest 3 is UNKNOWN.

**Hands' quote of the 494xw T4 run, checked (ruling 538wz item 4).** Confirmed: 0 frames over 1 s in the Treasury crossing, and 6 in the whole walk (23.1 s together) against 11 ; 11 on the 123rd (39.8 ; 33.8 s). Corrected: "worst 0.06 s, 0 programs" holds for the two entry legs only; the whole crossing builds 1 program (the jewel's material) in a 0.69 s frame. Corrected: they are not all first builds. Of the 116 programs in the six long frames, 34 are first builds, 47 are a material built again at the same light count and 35 a material built again at another count. Three of the six (1.00, 3.18, 4.13 s) come before the headset session starts, one (7.69 s) is the first frame of the session, and two are mid-walk: 2.19 s at the Dig Camp 5 s into the session, and 4.90 s at the Tomb Front with the walker at the shut tomb door.

### Rulings 538xf, 538xg and 538xi. The whole-tree check, the 126th merge with one fixed light count of 14, and the cost of what is drawn out of view

**How the earlier T4 rows were built (ruling 538xg item 2).** Every T4 row above this section is "by overlay": the T4 image holds the 121st's `dist/`, and the changed files of the measured commit (a pack) were laid over it. For the 125th the whole tree was checked afterwards against a fresh build from a real checkout of `f877eea5` (code `cd69bad4bf8b`, 1,006 files): the T4 image's `dist/` with the pack laid holds 1,043 files, 1,005 of the 1,006 are identical by path and sha256, 1 differs (`build-record.json`, in its time, commit, branch and clean lines), 37 files are only on the T4 side (chunks and sound left from the 121st; none of them is named anywhere in the fresh build), 0 are only in the fresh build. The same counts hold for the pack of Hands' re-cut `18724091` against its real checkout. MEASURED. The mis-started run on the 121st's page (`sw-MISSTART-121page-controller-320`) is not a row.

**How the rows of this section were built.** From real checkouts (git worktrees beside the clone, sound store at `8929a36d`): the 125th `f877eea538845d6b6bc510be12cf24590f57540a` (code `cd69bad4bf8b`), Hands' re-cut `origin/candidate/hands-fixed-light-count-494za` @ `18724091e21d62ba9aa238732ad648582676922c` (code `bebe40dbb1ba`) and the 126th merge `origin/join/candidate-126-batch` @ `c4e3028a4fddb1af12321534b0e3baf65f7cacaa` (code `bebe40dbb1ba`; it is `18724091` plus two tool files, and its `dist/` equals that of `18724091` in 1,005 of 1,006 files, the build record being the one). The local software rows ran in the checkout itself; the run tool's own line reads the true code and no build record was stamped or edited. For the T4, `build-tree.sh` packs the checkout's own `dist/` and its list of sha256 sums; on the T4 the pack is laid, every file the list does not name is put aside, and all files are hashed against the list (`DTE_TREE`): 1,006 of 1,006 identical, 0 different, 0 missing, 0 extra in all three runs, the checkout's unedited build record among them. It is still not a git checkout on the T4: the T4's tools, libraries and walk script stay the 121st's (the same walk as every earlier row), and after the hash check the container sets the code line of its own copy of the build record to its own input hash so that the run tool does not try to rebuild.

**The send.** One send of three runs at 4:19 AM MST on December 24, accepted in one try, each run on its own Tesla T4 (15,360 MiB, driver 620.70.10, 4 cores), renderer `ANGLE (NVIDIA Corporation, Tesla T4/PCIe/SSE2, OpenGL ES 3.2)` in all six parts, controllers, both eyes, link not throttled, 1 run each. Run a (limit 2,400 s): the steady drive on the 125th, 235.1 s, then the item sweep on the same machine, 242.3 s. Run b (limit 2,400 s): the steady drive on the 126th with the page's default address, 237.2 s, then the same drive with `?fixedLights=0`, 257.6 s. Run c (limit 1,800 s): the 494yq controller row at 320x180 on the 126th, default address, 86.3 s, then with `?fixedLights=0`, 106.5 s. The `?fixedLights=0` part ran second on the same machine with a new browser profile and an empty folder for the graphics driver's shader cache (it wrote 24 to 26 MB there). A software headset session, not a physical Quest; a T4 is not the chip of a Quest 3.

**The two states, read from the programs (run c).** Default address `?mode=live&tier=rough`: 127 programs written for 14 point lights, 8 for 5, 3 for 4, 104 with no light text (242 programs). With `&fixedLights=0`: 82 for 4, 55 for 6, 71 for 10, 100 for 14, 8 for 5, 181 with none (497). The 125th in send (ii): 82, 57, 71, 100, 8, 181 (499). MEASURED.

**Steady cost at 3360x1760 (ruling 538xg item 6, runs a and b).** The same drive, stations and holds as under ruling 538wz.

| Run | Hold | Game state, carried torch | Frames in the hold | Seconds | fps (mean) | Frame gap ms, median / 95th | Script ms, median / 95th | GPU time by timer query ms, median / 95th | GPU busy share | Draw calls | Triangles |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 125th f877eea5 (per-room counts), machine A | camp_unlit | `camp_tools_taken`, not lit | 1853 | 15.0 | 123.2 | 6 / 19.8 | 5.8 / 19.3 | 2.97 / 4.41 | 64 % (59 reads) | 184 | 389154 |
| 125th f877eea5 (per-room counts), machine A | camp_lit | `camp_torch_lit`, lit | 2035 | 15.2 | 134.0 | 6.1 / 15.8 | 5.8 / 15.5 | 3.05 / 4.71 | 69 % (59 reads) | 186 | 398130 |
| 125th f877eea5 (per-room counts), machine A | tombfront_lit | `front_canyon_entry`, lit | 2445 | 15.1 | 161.7 | 5 / 13.4 | 4.8 / 12.9 | 2.28 / 3.2 | 72 % (58 reads) | 148 | 326262 |
| 125th f877eea5 (per-room counts), machine A | ramptop_lit | `ramp_top`, lit | 1796 | 15.2 | 117.9 | 7.1 / 16.6 | 6.8 / 16.1 | 3.39 / 5.57 | 67 % (59 reads) | 290 | 547926 |
| 125th f877eea5 (per-room counts), machine A | treasury_lit | `treasury_chest_opened`, lit | 2207 | 15.1 | 146.2 | 4.8 / 18.4 | 4.6 / 17.9 | 3.92 / 4.64 | 84 % (59 reads) | 96 | 251096 |
| 126th c4e3028a, default address (fixed 14), machine B | camp_unlit | `camp_tools_taken`, not lit | 1720 | 15.0 | 114.4 | 7.9 / 16.5 | 7.6 / 15.6 | 6.55 / 8 | 95 % (59 reads) | 184 | 389154 |
| 126th c4e3028a, default address (fixed 14), machine B | camp_lit | `camp_torch_lit`, lit | 1749 | 15.2 | 115.1 | 8 / 12.6 | 7.7 / 12 | 6.47 / 7.87 | 94 % (60 reads) | 186 | 398130 |
| 126th c4e3028a, default address (fixed 14), machine B | tombfront_lit | `front_canyon_entry`, lit | 2300 | 15.0 | 153.0 | 6.5 / 7.3 | 6.2 / 6.8 | 3.23 / 4.89 | 82 % (59 reads) | 148 | 326262 |
| 126th c4e3028a, default address (fixed 14), machine B | ramptop_lit | `ramp_top`, lit | 1577 | 15.1 | 104.2 | 9.5 / 10.8 | 9.2 / 10.3 | 5.79 / 7.56 | 83 % (59 reads) | 290 | 547926 |
| 126th c4e3028a, default address (fixed 14), machine B | treasury_lit | `treasury_chest_opened`, lit | 1947 | 15.2 | 128.5 | 6.2 / 11.2 | 5.9 / 10.4 | 5.97 / 6.85 | 97 % (59 reads) | 96 | 251096 |
| 126th c4e3028a, fixedLights 0 in the address (per-room counts), machine B | camp_unlit | `camp_tools_taken`, not lit | 1947 | 15.1 | 128.6 | 7.7 / 8.7 | 7.4 / 8.2 | 3.61 / 5.45 | 78 % (59 reads) | 184 | 389154 |
| 126th c4e3028a, fixedLights 0 in the address (per-room counts), machine B | camp_lit | `camp_torch_lit`, lit | 1967 | 15.2 | 129.5 | 7.7 / 8.5 | 7.3 / 8 | 3.58 / 5.39 | 79 % (60 reads) | 186 | 398130 |
| 126th c4e3028a, fixedLights 0 in the address (per-room counts), machine B | tombfront_lit | `front_canyon_entry`, lit | 2365 | 15.1 | 157.1 | 6.4 / 7 | 6.1 / 6.6 | 2.55 / 4.21 | 77 % (59 reads) | 148 | 326262 |
| 126th c4e3028a, fixedLights 0 in the address (per-room counts), machine B | ramptop_lit | `ramp_top`, lit | 1771 | 15.1 | 117.3 | 8.5 / 9.4 | 8.2 / 9 | 4.34 / 6.24 | 78 % (59 reads) | 290 | 547926 |
| 126th c4e3028a, fixedLights 0 in the address (per-room counts), machine B | treasury_lit | `treasury_chest_opened`, lit | 2208 | 15.1 | 146.7 | 6 / 9.3 | 5.7 / 8.9 | 4.87 / 5.47 | 97 % (59 reads) | 96 | 251096 |

- Median GPU time per frame on the same machine, fixed 14 against the per-room counts: Dig Camp 6.55 against 3.61 ms (+2.94 ms, +81%) with the torch not lit and 6.47 against 3.58 ms (+2.89 ms, +81%) with it lit, Tomb Front 3.23 against 2.55 ms (+0.68 ms, +27%), top of the Entry Ramp 5.79 against 4.34 ms (+1.45 ms, +33%), Treasury 5.97 against 4.87 ms (+1.10 ms, +23%). Draw calls and triangles are the same in all three rows at each station.
- Machine B was slower than machine A in script time at the same stations (7.4 to 7.7 ms against 5.8 ms at the camp), and the per-room state on B reads 12 to 28% above the 125th on A in GPU time. Whether that is the machine or the build is UNKNOWN (1 run each); the same-machine pair is the one to compare. Send (ii), on two machines and by overlay, gave +2.30, +0.72, +1.48 and +1.16 ms for 494xw against 494yf.
- What the same light counts cost on the chip of a Quest 3 is UNKNOWN.

**The 494yq controller row on the 126th (run c).** 16 wall torches lit, Treasury visit with the jewel, 320x180; the drive ends after the crossing, so the areas beyond the Treasury are not in this row.

| Run | Drawing | Wall, s | Frames over 1 s in the crossing | Frames over 1 s in the whole run | Worst frame on the two entry legs, s | Programs built in it | Seconds inside shader build calls in it | Point lights its programs are written for | Jewel step |
|---|---|---|---|---|---|---|---|---|---|
| 126th, default address (fixed 14) | T4 | 86 | 0 (none) | 3 | 0.07 | 0 | 0.00 |  | PASS |
| 126th, fixedLights 0 in the address | T4 | 106 | 1 (1.37) | 11 | 0.40 | 2 | 0.38 | 2 for 10 | PASS |
| 125th, send (ii), by overlay | T4 | 115 | 1 (1.43) | 10 | 0.41 | 2 | 0.40 | 2 for 10 | PASS |

| Leg | Programs built | Most in one frame | Seconds inside shader build calls | Longest frame, s | Frames over 1 s |
|---|---|---|---|---|---|
| Hall of Pillars, aisle to the Treasury turn | 0 ; 19 ; 18 | 0 ; 13 ; 13 | 0.00 ; 1.33 ; 1.38 | 0.07 ; 1.37 ; 1.43 | 0 ; 1 ; 1 |
| Hall of Pillars doorway (aisle to the gap in the trough) | 0 ; 4 ; 8 | 0 ; 1 ; 2 | 0.00 ; 0.00 ; 0.00 | 0.03 ; 0.10 ; 0.06 | 0 ; 0 ; 0 |
| Treasury approach (trough gap to the door) | 0 ; 4 ; 2 | 0 ; 1 ; 1 | 0.00 ; 0.00 ; 0.00 | 0.04 ; 0.13 ; 0.09 | 0 ; 0 ; 0 |
| First Treasury entry (door to the chests) | 0 ; 1 ; 1 | 0 ; 1 ; 1 | 0.00 ; 0.00 ; 0.00 | 0.07 ; 0.10 ; 0.08 | 0 ; 0 ; 0 |
| First Treasury entry (looking round) | 0 ; 2 ; 2 | 0 ; 2 ; 2 | 0.00 ; 0.38 ; 0.40 | 0.04 ; 0.40 ; 0.41 | 0 ; 0 ; 0 |
| Jewel pickup (to the chest, lid pried) | 0 ; 0 ; 0 | 0 ; 0 ; 0 | 0.00 ; 0.00 ; 0.00 | 0.13 ; 0.10 ; 0.12 | 0 ; 0 ; 0 |
| Jewel pickup (jewel taken) | 0 ; 0 ; 0 | 0 ; 0 ; 0 | 0.00 ; 0.00 ; 0.00 | 0.04 ; 0.04 ; 0.06 | 0 ; 0 ; 0 |
| Inside, after the pickup | 0 ; 0 ; 0 | 0 ; 0 ; 0 | 0.00 ; 0.00 ; 0.00 | 0.07 ; 0.04 ; 0.06 | 0 ; 0 ; 0 |
| Back out (to the door) | 0 ; 0 ; 0 | 0 ; 0 ; 0 | 0.00 ; 0.00 ; 0.00 | 0.06 ; 0.12 ; 0.08 | 0 ; 0 ; 0 |
| Back out (door to the aisle) | 0 ; 6 ; 3 | 0 ; 1 ; 1 | 0.00 ; 0.00 ; 0.00 | 0.04 ; 0.13 ; 0.09 | 0 ; 0 ; 0 |

The runs in the second table, in order: the 126th with the default address ; the 126th with `?fixedLights=0` ; the 125th of send (ii).

- With the fixed count the ten legs of the crossing build 0 programs and hold no frame over 1 s (worst frame on the two entry legs 0.07 s). With `?fixedLights=0` the 126th reads as the 125th did: 36 programs against 34, 1 frame over 1 s (1.37 against 1.43 s), 0.40 against 0.41 s on the entry legs.
- Frames over 1 s in the whole run: 3 (11.8 s together) with the fixed count, 11 (27.0 s) with `?fixedLights=0`, 10 (27.6 s) on the 125th.

Every frame over 1 s of the two parts (`frames_over.py`); the headset session starts at 10.42 s of page time in the first part and at 8.31 s in the second:

**126th, default address (fixed 14): 3 frames over 1 s, 11.8 s together**

| No. | Began ; ended, s of page time | Length, s | Area and state | In the headset session | Tick (between) | Walker x, z at the end of the state before ; of this state | Programs built | Seconds inside shader build calls | Rest of the frame, s | Textures ; buffers ; vertex arrays created | Draw calls, frame before ; this | Triangles, frame before ; this | Meshes in the scene, before ; after | Garbage collection ; script compile, ms | Light counts (programs) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 1.11 ; 3.50 | 2.38 | 1 camp_arrival (since 3.50) | no, before it starts | 0 (exact) | not known ; 25.56, 55.01 | 24 | 0.00 | 2.38 | 0 ; 0 ; 0 | 0 ; 0 | 0 ; 0 | not known ; 34 | 19 ; 136 | 9 for 14, 15 none |
| 2 | 6.29 ; 9.64 | 3.35 | 1 camp_arrival (since 3.50) | no, before it starts | 0 (exact) | not known ; 25.56, 55.01 | 12 | 3.04 | 0.30 | 67 ; 102 ; 23 | 0 ; 41 | 0 ; 69678 | 34 ; 34 | 0 ; 2 | 10 for 14, 2 none |
| 3 | 10.42 ; 16.53 | 6.11 | 1 camp_arrival (since 16.53) | yes | 0 to 327 | 25.56, 55.01 ; 22.81, 54.34 | 25 | 5.94 | 0.17 | 16 ; 55 ; 38 | 0 ; 76 | 0 ; 230314 | 34 ; 56 | 2 ; 13 | 15 for 14, 10 none |

**126th, fixedLights 0 in the address: 11 frames over 1 s, 27.0 s together**

| No. | Began ; ended, s of page time | Length, s | Area and state | In the headset session | Tick (between) | Walker x, z at the end of the state before ; of this state | Programs built | Seconds inside shader build calls | Rest of the frame, s | Textures ; buffers ; vertex arrays created | Draw calls, frame before ; this | Triangles, frame before ; this | Meshes in the scene, before ; after | Garbage collection ; script compile, ms | Light counts (programs) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 1.22 ; 2.94 | 1.72 | 1 camp_arrival (since 2.94) | no, before it starts | 0 (exact) | not known ; 25.56, 55.01 | 24 | 0.00 | 1.72 | 0 ; 0 ; 0 | 0 ; 0 | 0 ; 0 | not known ; 34 | 18 ; 133 | 9 for 4, 15 none |
| 2 | 5.49 ; 7.50 | 2.01 | 1 camp_arrival (since 2.94) | no, before it starts | 0 (exact) | not known ; 25.56, 55.01 | 12 | 1.71 | 0.30 | 67 ; 102 ; 23 | 0 ; 41 | 0 ; 69678 | 34 ; 56 | 2 ; 2 | 10 for 4, 2 none |
| 3 | 8.31 ; 11.68 | 3.37 | 1 camp_arrival (since 8.31) | yes | 0 to 325 | 25.56, 55.01 ; 22.81, 54.34 | 25 | 3.19 | 0.17 | 16 ; 55 ; 38 | 0 ; 76 | 0 ; 230314 | 34 ; 56 | 0 ; 13 | 15 for 4, 10 none |
| 4 | 16.02 ; 17.04 | 1.02 | 1 camp_arrival (since 8.31) | yes | 0 to 325 | 25.56, 55.01 ; 22.81, 54.34 | 18 | 0.95 | 0.07 | 3 ; 75 ; 18 | 80 ; 116 | 258458 ; 268104 | 90 ; 90 | 0 ; 0 | 8 for 4, 10 none |
| 5 | 33.41 ; 35.81 | 2.41 | 2 front_door_seal (since 32.64) | yes | 1805 to 1912 | 0, 4.86 ; 0, 0.94 | 27 | 2.32 | 0.09 | 3 ; 187 ; 48 | 140 ; 236 | 314390 ; 468364 | 151 ; 151 | 2 ; 0 | 22 for 4, 5 none |
| 6 | 36.17 ; 37.34 | 1.17 | 2 front_door_seal (since 32.64) | yes | 1805 to 1912 | 0, 4.86 ; 0, 0.94 | 9 | 1.11 | 0.06 | 0 ; 79 ; 24 | 236 ; 298 | 468364 ; 554538 | 151 ; 151 | 0 ; 0 | 1 for 14, 6 for 4, 2 none |
| 7 | 40.66 ; 47.12 | 6.46 | 2 front_door_open (since 37.71) | yes | 1912 to 2370 | 0, 0.94 ; 0.05, 0.16 | 55 | 6.30 | 0.16 | 0 ; 0 ; 117 | 296 ; 296 | 553930 ; 553930 | 151 ; 151 | 4 ; 0 | 1 for 14, 43 for 6, 11 none |
| 8 | 59.27 ; 62.88 | 3.61 | 4 pillars_entry (since 58.14) | yes | 3668 to 3782 | 0, -27.65 ; -1.25, -29.38 | 6 | 3.57 | 0.04 | 0 ; 0 ; 33 | 92 ; 84 | 249574 ; 229268 | 152 ; 152 | 0 ; 0 | 6 for 14 |
| 9 | 63.23 ; 64.75 | 1.52 | 4 pillars_lit (since 63.09) | yes | 3782 to 5182 | -1.25, -29.38 ; 1.32, -44.68 | 5 | 1.49 | 0.03 | 0 ; 0 ; 5 | 78 ; 92 | 203336 ; 226844 | 152 ; 151 | 5 ; 0 | 5 for 14 |
| 10 | 67.25 ; 69.60 | 2.35 | 4 pillars_lit (since 63.09) | yes | 3782 to 5182 | -1.25, -29.38 ; 1.32, -44.68 | 16 | 2.28 | 0.07 | 3 ; 4 ; 56 | 84 ; 216 | 200460 ; 415104 | 173 ; 172 | 0 ; 0 | 10 for 14, 6 none |
| 11 | 85.61 ; 86.98 | 1.37 | 4 pillars_mirrors_aligned (since 83.48) | yes | 5182 to 5863 | 1.32, -44.68 ; 4.91, -39.76 | 13 | 1.33 | 0.04 | 0 ; 10 ; 26 | 90 ; 208 | 219296 ; 407490 | 178 ; 178 | 0 ; 0 | 10 for 14, 3 none |

- With the fixed count all three are at the Dig Camp start: two before the session starts and one inside it, its first frame, 6.11 s (25 programs, 15 of them written for 14 lights, 5.94 s inside shader build calls). After it the longest frame to the end of the drive is 0.78 s.
- With `?fixedLights=0` the same first session frame is 3.37 s (the same 25 programs, written for 4 lights, 3.19 s), and 8 more frames over 1 s follow at the camp, the Tomb Front and in the Hall of Pillars.
- So on this drive the fixed count removes every frame over 1 s after the first session frame and makes that first frame longer.

**What is drawn though it is out of view (ruling 538xg item 5).** The list is mine, "by the scene": a fresh seeded page on the 125th, the viewer at [0, -71.0] looking to [0, -104.5] (the Gallery's entry facing north), game state `front_canyon_entry`, rooms shown: pillars, bridge, keyroom, gallery, burial. `sweep-view.mjs` lists every object the renderer draws, names as a candidate each one that is set never to be culled, or whose bounds do not touch the view, or whose name is on the lead's list, and hides each in turn (layer mask 0) and shows it again. Gallery Hall's measure 494yy (22 draw calls: 10 objects, one of them drawn twice an eye; STATED by Gallery Hall) was taken in another state: commit `ed9c8ad7`, a played-through walk, the bridge fire bowls lit. My tools cannot make that state on a seeded page, so the two lists differ: of the lead's names, `ramp_small_scorpions_instanced` (not on a layer the camera draws), `ramp_trap_darts_instanced` and `bridge_lit_air_glow` (not visible: itself or a parent is switched off) are not drawn in my state.

One whole frame, by the renderer's own count, both eyes, 1 render pass: 296 draw calls and 551,482 triangles, the same in software drawing (320x180, 1 run, 1,356.8 s under a limit of 1,500 s, renderer `ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)`) and on the T4 (3360x1760). 818 things can be drawn, 145 objects are drawn. By unit of the scene, one eye:

| Unit of the scene | Objects drawn | of them set never to be culled | of them with bounds that do not touch the view | Draw calls for one eye | Triangles for one eye |
|---|---|---|---|---|---|
| gallery | 60 | 7 | 0 | 60 | 149712 |
| scorpion | 34 | 0 | 0 | 34 | 15996 |
| burial | 23 | 2 | 1 | 23 | 23782 |
| hands | 7 | 6 | 0 | 7 | 47486 |
| keyroom | 6 | 3 | 3 | 6 | 5988 |
| bridge_keyroom | 5 | 1 | 2 | 5 | 12738 |
| props | 4 | 0 | 0 | 4 | 9284 |
| bridge | 3 | 3 | 3 | 3 | 6569 |
| pillars | 1 | 1 | 1 | 1 | 1740 |
| corridors | 1 | 0 | 0 | 1 | 1380 |
| (no unit) | 1 | 1 | 1 | 1 | 1 |
| all | 145 | 24 | 11 | 145 | 274676 |

On the T4 at 3360x1760 the view costs 8.57 ms of GPU time a frame (median; 95th percentile 12.21 ms; 1,190 frames in 15.3 s). Each candidate hidden for 2.5 s and shown for 2.5 s:

| Candidate (name [unit]) | Objects | Set never to be culled | Bounds do not touch the view | On the lead's list | Kind | Material | Triangles (by the scene) | Draw calls a frame lost when hidden (renderer's count, all passes, both eyes) | Triangles a frame lost when hidden | GL draw calls per frame hidden / shown (probe) | GPU ms median hidden / shown | GPU ms saved when hidden | Frame gap ms median hidden / shown |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| explorer_cuff_canvas_left [hands] | 1 | 1 | 0 | 0 | SkinnedMesh | MeshPhysicalMaterial | 4156 | 2 | 8312 | 294 / 296 | 8.4 / 8.6 | +0.20 | 8.4 / 8.6 |
| explorer_cuff_leather_left [hands] | 1 | 1 | 0 | 0 | SkinnedMesh | MeshStandardMaterial | 2128 | 2 | 4256 | 294 / 296 | 8.58 / 8.79 | +0.21 | 8.5 / 8.7 |
| explorer_hand_skin_left [hands] | 1 | 1 | 0 | 0 | SkinnedMesh | MeshPhysicalMaterial | 14656 | 2 | 29312 | 294 / 296 | 8.38 / 8.6 | +0.22 | 8.9 / 9.1 |
| explorer_cuff_canvas_right [hands] | 1 | 1 | 0 | 0 | SkinnedMesh | MeshPhysicalMaterial | 4156 | 2 | 8312 | 294 / 296 | 8.72 / 8.74 | +0.02 | 8.4 / 8.6 |
| explorer_cuff_leather_right [hands] | 1 | 1 | 0 | 0 | SkinnedMesh | MeshStandardMaterial | 2128 | 2 | 4256 | 294 / 296 | 8.66 / 8.45 | -0.21 | 8.5 / 9.5 |
| explorer_hand_skin_right [hands] | 1 | 1 | 0 | 0 | SkinnedMesh | MeshPhysicalMaterial | 14656 | 2 | 29312 | 294 / 296 | 8.24 / 8.67 | +0.43 | 9.3 / 8.8 |
| pillars_small_scorpions [pillars] | 1 | 1 | 1 | 1 | Mesh x4 | MeshStandardMaterial | 1740 | 2 | 3480 | 294 / 296 | 8.77 / 8.82 | +0.05 | 8.9 / 8.7 |
| bridge_small_scorpions [bridge] | 1 | 1 | 1 | 1 | Mesh x3 | MeshStandardMaterial | 1305 | 2 | 2610 | 294 / 296 | 8.73 / 8.57 | -0.16 | 9.1 / 9.5 |
| standing_brazier [bridge] | 2 | 2 | 2 | 2 | Mesh | MeshStandardMaterial | 5264 | 4 | 10528 | 292 / 296 | 8.59 / 8.59 | +0.00 | 9.4 / 9.2 |
| keyroom_bronze_spikes [bridge_keyroom] | 1 | 0 | 1 | 0 | Mesh x54 | MeshStandardMaterial | 7560 | 2 | 15120 | 294 / 296 | 8.62 / 8.59 | -0.03 | 9.2 / 9.3 |
| tomb_key [keyroom] | 1 | 1 | 1 | 0 | Mesh | MeshStandardMaterial | 1480 | 2 | 2960 | 294 / 296 | 8.18 / 8.25 | +0.07 | 10.1 / 10.1 |
| gilded_tomb_door [bridge_keyroom] | 1 | 1 | 1 | 1 | Mesh | MeshStandardMaterial | 3188 | 2 | 6376 | 294 / 296 | 8.65 / 8.74 | +0.09 | 8.3 / 8 |
| keyroom_small_scorpions [keyroom] | 1 | 1 | 1 | 1 | Mesh x3 | MeshStandardMaterial | 1305 | 2 | 2610 | 294 / 296 | 8.75 / 8.54 | -0.21 | 9 / 9.3 |
| keyroom_gears [keyroom] | 1 | 1 | 1 | 1 | SkinnedMesh | MeshStandardMaterial | 2561 | 2 | 5122 | 294 / 296 | 8.6 / 8.74 | +0.14 | 9.2 / 8.8 |
| gallery_torch_sparks [gallery] | 1 | 1 | 0 | 0 | Mesh | ShaderMaterial (transparent) | 1024 | 2 | 2048 | 294 / 296 | 8.65 / 8.82 | +0.17 | 9.2 / 8.5 |
| gallery_lit_air_motes [gallery] | 1 | 1 | 0 | 0 | Mesh | ShaderMaterial (transparent) | 1536 | 2 | 3072 | 294 / 296 | 8.56 / 8.78 | +0.22 | 9.1 / 8.9 |
| gallery_near_field_embers [gallery] | 1 | 1 | 0 | 0 | Mesh | ShaderMaterial (transparent) | 460 | 2 | 920 | 294 / 296 | 8.77 / 8.8 | +0.03 | 8.5 / 9.1 |
| gallery_small_scorpions_instanced [gallery] | 1 | 1 | 0 | 1 | Mesh x5 | MeshStandardMaterial | 2175 | 2 | 4350 | 294 / 296 | 8.74 / 8.82 | +0.08 | 8.5 / 8.7 |
| arch_wall_side [gallery] | 1 | 1 | 0 | 0 | Mesh x2 | MeshStandardMaterial | 4 | 2 | 8 | 294 / 296 | 8.56 / 8.71 | +0.15 | 9.3 / 9 |
| arch_floor [gallery] | 1 | 1 | 0 | 0 | Mesh | MeshStandardMaterial | 2 | 2 | 4 | 294 / 296 | 7.35 / 8.44 | +1.09 | 8.9 / 9.5 |
| arch_ceiling [gallery] | 1 | 1 | 0 | 0 | Mesh | MeshStandardMaterial | 2 | 2 | 4 | 294 / 296 | 8.17 / 8.6 | +0.43 | 9.3 / 8.9 |
| burial_dust_motes [burial] | 1 | 1 | 1 | 0 | Mesh x42 | MeshBasicMaterial (transparent) | 84 | 4 | 336 | 292 / 296 | 8.77 / 8.65 | -0.12 | 8.6 / 8.6 |
| burial_scarabs [burial] | 1 | 1 | 0 | 0 | Mesh x5 | MeshStandardMaterial | 1080 | 2 | 2160 | 294 / 296 | 8.71 / 8.77 | +0.06 | 8.8 / 8.7 |
| Mesh | 1 | 1 | 1 | 0 | Mesh | RawShaderMaterial | 1 | 0 | 0 | 296 / 296 | 8.84 / 8.79 | -0.05 | 8.5 / 8.8 |
| sum of the rows above | | | | | | | | 50 | 145468 | | | | |
| ALL candidates hidden at once | 25 | | | | | |  | 50 | 145468 | 246 / 296 | 5.68 / 8.82 | +3.14 | 7.7 / 8.5 |

Noise of the method: the 25 'shown' readings are the same picture; their GPU medians run from 8.25 to 8.82 ms (mean 8.67, standard deviation 0.142 ms). A saving smaller than about twice that deviation is not told apart from nothing.

- Drawn though out of view: `pillars_small_scorpions`, `bridge_small_scorpions`, the two `standing_brazier`, `gilded_tomb_door`, `keyroom_gears`, `keyroom_small_scorpions` (on the lead's list: 14 draw calls, 30,726 triangles a frame), and `tomb_key`, `keyroom_bronze_spikes`, `burial_dust_motes` and one unnamed 1-triangle mesh (not on it). Together 22 draw calls and 49,142 triangles a frame, 7.4% of the calls and 8.9% of the triangles. That the count is again 22 is chance; they are other objects than Gallery Hall's.
- Their GPU cost: each one is inside the noise of the method (under 0.28 ms either way), and the sum of the ten single readings is -0.22 ms. No cost can be told apart from nothing. They were not hidden together as one group.
- In view and set never to be culled: the six hand and cuff meshes save 0.87 ms together when hidden, `arch_floor` 1.09 ms, `arch_ceiling` 0.43 ms; the others are inside the noise. All 24 candidate names hidden at once: 5.68 against 8.82 ms.
- In the column "On the lead's list" the tool marks a name by pattern; `gallery_small_scorpions_instanced` is marked by its likeness to the listed scorpion names and is not itself on the lead's list.
- The first software run of the sweep (t1) is not used: I read the renderer's counters as per-frame figures while they were running totals (MY ERROR, said in mail 74). The tool was mended to read them per frame through its own frame ring, and the run repeated once (t2).

### Job 494zm. What the first frame of the headset session is made of (the 126th merge)

From the logs of run c of the send of 4:19 AM MST (the 126th merge `c4e3028a`, dist of a real checkout, laid and hashed on the T4 (1,006 of 1,006); controllers, 320x180, 1 run in each state). No new run was made. Tool: `first_frame.py`.

| Part of the 6,114.9 ms frame (default address, fixed 14) | ms | Label |
|---|---|---|
| Shader builds: time inside the build calls for 25 programs | 5,940 | MEASURED |
| All other script work of the frame together (texture uploads, geometry uploads, the session's first set-up, the game's step, sending the draw calls) | 170 | MEASURED as the remainder; each part singly UNKNOWN |
| of that: garbage collection | 2 | MEASURED (browser trace) |
| of that: script compile | 7 | MEASURED (browser trace) |
| Texture uploads | UNKNOWN | the probe counts 16 new textures (88 to 104) and does not time them |
| Geometry | UNKNOWN | the probe counts 55 new buffers (125 to 180), 38 new vertex arrays (35 to 73) and 22 more meshes in the scene (34 to 56) and does not time them |
| First shadow pass | none seen | no depth or distance material program is built in the whole run (0 of 242) |
| Outside script | 4.6 | MEASURED |

**gpu-yq-126-controller-320-1** (?mode=live&tier=rough; 320x180; ANGLE (NVIDIA Corporation, Tesla T4/PCIe/SSE2, OpenGL ES 3.2))

- Session start at 10.41 s of page time; the frame ends at 16.53 s: 6114.9 ms long, 6110.3 ms of it script work.
- Inside shader build calls: 5940 ms for 25 programs. All the rest of the script work together: 170 ms. Outside script: 4.6 ms.
- Added in the frame (counts at the WebGL calls): programs 65 to 90, textures 88 to 104, buffers 125 to 180, vertex arrays 35 to 73; 76 draw calls, 230,314 triangles.
- Scene meshes 34 to 56; garbage collection 2 ms, script compile 7 ms (browser trace).
- Depth or distance material programs in the whole run: 0 of 242.
- Before the session: 66 programs linked, 3886 ms inside shader build calls.
- After this frame to the end of the run: 151 programs in 131 frames, 1731 ms inside shader build calls; longest frame 776.6 ms.

| # | Page time of the link, ms | To the next link, ms | Material | Type | Point lights | Fragment text, chars | Built before the session (lights / chars / path / drawn) |
|---|---|---|---|---|---|---|---|
| 1 | 10456 | 16 | BackgroundCubeMaterial | ShaderMaterial | 0 | 6693 | 0 / 6695 / draw / drawn |
| 2 | 10472 | 47 | front_canyon_rock | MeshBasicMaterial | 0 | 18504 | 0 / 14814 / draw / never drawn; 0 / 14816 / draw / drawn |
| 3 | 10519 | 106 | front_sand_drifts_lambert | MeshLambertMaterial | 14 | 58494 | 14 / 54782 / draw / drawn |
| 4 | 10625 | 63 | front_sand_drifts_lambert | MeshLambertMaterial | 14 | 58470 | 14 / 54782 / draw / drawn |
| 5 | 10688 | 1359 | explorer_hands_mpfb_pbr | MeshPhysicalMaterial | 14 | 114527 | no |
| 6 | 12047 | 610 | explorer_cuff_canvas_pbr | MeshPhysicalMaterial | 14 | 114467 | no |
| 7 | 12657 | 595 | explorer_cuff_leather_pbr | MeshStandardMaterial | 14 | 114425 | no |
| 8 | 13252 | 247 | camp_map_stones_pbr | MeshStandardMaterial | 14 | 88469 | 5 / 78907 / async / never drawn |
| 9 | 13499 | 242 | camp_sand_dunes_pbr | MeshStandardMaterial | 14 | 88487 | 5 / 78925 / async / never drawn; 14 / 84799 / draw / drawn |
| 10 | 13741 | 290 | camp_red_rock_cliffs_baked | MeshStandardMaterial | 14 | 90327 | 5 / 80765 / async / never drawn; 14 / 86639 / draw / drawn |
| 11 | 14031 | 247 | camp_metal_cans_baked | MeshStandardMaterial | 14 | 89045 | 5 / 79483 / async / never drawn; 14 / 85357 / draw / drawn |
| 12 | 14278 | 249 | camp_tent_barrel_baked | MeshStandardMaterial | 14 | 89071 | 5 / 79509 / async / never drawn; 14 / 85383 / draw / drawn |
| 13 | 14527 | 257 | camp_canvas_tent_baked | MeshStandardMaterial | 14 | 89092 | 5 / 79530 / async / never drawn; 14 / 85404 / draw / drawn |
| 14 | 14784 | 250 | camp_desert_pebbles_baked | MeshStandardMaterial | 14 | 89061 | 5 / 79499 / async / never drawn; 14 / 85373 / draw / drawn |
| 15 | 15034 | 246 | mat_desert_horizon_baked | MeshStandardMaterial | 14 | 88517 | 5 / 78955 / async / never drawn; 14 / 84829 / async / drawn |
| 16 | 15280 | 581 | hero_tool_torch_pbr | MeshPhysicalMaterial | 14 | 114525 | 4 / 103502 / async / never drawn; 14 / 110837 / draw / drawn |
| 17 | 15861 | 560 | hero_tool_disc_pbr | MeshStandardMaterial | 14 | 114488 | 4 / 103465 / async / never drawn |
| 18 | 16421 | 18 | camp_sunset_sky | MeshBasicMaterial | 0 | 17686 | 0 / 13996 / draw / never drawn; 0 / 13998 / draw / drawn; 0 / 13979 / draw / drawn; 0 / 13996 / draw / never drawn |
| 19 | 16439 | 5 | camp_sunset_sky | MeshBasicMaterial | 0 | 17667 | 0 / 13996 / draw / never drawn; 0 / 13998 / draw / drawn; 0 / 13979 / draw / drawn; 0 / 13996 / draw / never drawn |
| 20 | 16444 | 21 | camp_dust_motes | MeshBasicMaterial | 0 | 17683 | 0 / 13995 / draw / drawn |
| 21 | 16465 | 32 | camp_desert_haze | MeshBasicMaterial | 0 | 19758 | 0 / 16068 / draw / never drawn; 0 / 16049 / draw / never drawn; 0 / 16070 / draw / drawn; 0 / 16051 / draw / drawn; 0 / 16068 / draw / never drawn; 0 / 16049 / async / never drawn |
| 22 | 16497 | 6 | camp_desert_haze | MeshBasicMaterial | 0 | 19739 | 0 / 16068 / draw / never drawn; 0 / 16049 / draw / never drawn; 0 / 16070 / draw / drawn; 0 / 16051 / draw / drawn; 0 / 16068 / draw / never drawn; 0 / 16049 / async / never drawn |
| 23 | 16503 | 25 | camp_sunset_sunbeam | MeshBasicMaterial | 0 | 18859 | 0 / 15169 / draw / never drawn; 0 / 15171 / draw / drawn; 0 / 15169 / async / never drawn |
| 24 | 16528 | 1 | ramp_dust_mote | MeshBasicMaterial | 0 | 17701 | no |
| 25 | 16529 | 4 | ramp_dust_mote | MeshBasicMaterial | 0 | 17682 | no |

- From the frame's start to the first link: 37 ms.
- built before the session in another form: 20 programs, 3508 ms to the next link, together.
- never built before the session: 5 programs, 2570 ms to the next link, together.

**gpu-yq-126-controller-320-1-then** (?mode=live&tier=rough&fixedLights=0; 320x180; ANGLE (NVIDIA Corporation, Tesla T4/PCIe/SSE2, OpenGL ES 3.2))

- Session start at 8.31 s of page time; the frame ends at 11.68 s: 3368.3 ms long, 3360.4 ms of it script work.
- Inside shader build calls: 3195 ms for 25 programs. All the rest of the script work together: 165 ms. Outside script: 7.9 ms.
- Added in the frame (counts at the WebGL calls): programs 65 to 90, textures 88 to 104, buffers 125 to 180, vertex arrays 35 to 73; 76 draw calls, 230,314 triangles.
- Scene meshes 34 to 56; garbage collection 0 ms, script compile 7 ms (browser trace).
- Depth or distance material programs in the whole run: 0 of 497.
- Before the session: 66 programs linked, 2353 ms inside shader build calls.
- After this frame to the end of the run: 406 programs in 227 frames, 21386 ms inside shader build calls; longest frame 6462.6 ms.

| # | Page time of the link, ms | To the next link, ms | Material | Type | Point lights | Fragment text, chars | Built before the session (lights / chars / path / drawn) |
|---|---|---|---|---|---|---|---|
| 1 | 8352 | 17 | BackgroundCubeMaterial | ShaderMaterial | 0 | 6693 | 0 / 6695 / draw / drawn |
| 2 | 8369 | 48 | front_canyon_rock | MeshBasicMaterial | 0 | 18504 | 0 / 14814 / draw / never drawn; 0 / 14816 / draw / drawn |
| 3 | 8417 | 71 | front_sand_drifts_lambert | MeshLambertMaterial | 4 | 51161 | 4 / 47449 / draw / drawn |
| 4 | 8488 | 42 | front_sand_drifts_lambert | MeshLambertMaterial | 4 | 51137 | 4 / 47449 / draw / drawn |
| 5 | 8530 | 528 | explorer_hands_mpfb_pbr | MeshPhysicalMaterial | 4 | 107194 | no |
| 6 | 9058 | 418 | explorer_cuff_canvas_pbr | MeshPhysicalMaterial | 4 | 107134 | no |
| 7 | 9476 | 403 | explorer_cuff_leather_pbr | MeshStandardMaterial | 4 | 107092 | no |
| 8 | 9879 | 109 | camp_map_stones_pbr | MeshStandardMaterial | 4 | 81136 | 5 / 78907 / async / never drawn |
| 9 | 9988 | 107 | camp_sand_dunes_pbr | MeshStandardMaterial | 4 | 81154 | 5 / 78925 / async / never drawn; 4 / 77466 / draw / drawn |
| 10 | 10095 | 151 | camp_red_rock_cliffs_baked | MeshStandardMaterial | 4 | 82994 | 5 / 80765 / async / never drawn; 4 / 79306 / draw / drawn |
| 11 | 10246 | 110 | camp_metal_cans_baked | MeshStandardMaterial | 4 | 81712 | 5 / 79483 / async / never drawn; 4 / 78024 / draw / drawn |
| 12 | 10356 | 112 | camp_tent_barrel_baked | MeshStandardMaterial | 4 | 81738 | 5 / 79509 / async / never drawn; 4 / 78050 / draw / drawn |
| 13 | 10468 | 121 | camp_canvas_tent_baked | MeshStandardMaterial | 4 | 81759 | 5 / 79530 / async / never drawn; 4 / 78071 / draw / drawn |
| 14 | 10589 | 111 | camp_desert_pebbles_baked | MeshStandardMaterial | 4 | 81728 | 5 / 79499 / async / never drawn; 4 / 78040 / draw / drawn |
| 15 | 10700 | 113 | mat_desert_horizon_baked | MeshStandardMaterial | 4 | 81184 | 5 / 78955 / async / never drawn; 4 / 77496 / draw / drawn |
| 16 | 10813 | 380 | hero_tool_torch_pbr | MeshPhysicalMaterial | 4 | 107192 | 4 / 103502 / async / never drawn; 4 / 103504 / draw / drawn |
| 17 | 11193 | 371 | hero_tool_disc_pbr | MeshStandardMaterial | 4 | 107155 | no |
| 18 | 11564 | 18 | camp_sunset_sky | MeshBasicMaterial | 0 | 17686 | 0 / 13996 / draw / never drawn; 0 / 13998 / draw / drawn; 0 / 13979 / draw / drawn; 0 / 13996 / draw / never drawn |
| 19 | 11582 | 5 | camp_sunset_sky | MeshBasicMaterial | 0 | 17667 | 0 / 13996 / draw / never drawn; 0 / 13998 / draw / drawn; 0 / 13979 / draw / drawn; 0 / 13996 / draw / never drawn |
| 20 | 11587 | 21 | camp_dust_motes | MeshBasicMaterial | 0 | 17683 | 0 / 13995 / draw / drawn |
| 21 | 11608 | 32 | camp_desert_haze | MeshBasicMaterial | 0 | 19758 | 0 / 16068 / draw / never drawn; 0 / 16049 / draw / never drawn; 0 / 16070 / draw / drawn; 0 / 16051 / draw / drawn; 0 / 16068 / draw / never drawn; 0 / 16049 / async / never drawn |
| 22 | 11640 | 6 | camp_desert_haze | MeshBasicMaterial | 0 | 19739 | 0 / 16068 / draw / never drawn; 0 / 16049 / draw / never drawn; 0 / 16070 / draw / drawn; 0 / 16051 / draw / drawn; 0 / 16068 / draw / never drawn; 0 / 16049 / async / never drawn |
| 23 | 11646 | 23 | camp_sunset_sunbeam | MeshBasicMaterial | 0 | 18859 | 0 / 15169 / draw / never drawn; 0 / 15171 / draw / drawn; 0 / 15169 / async / never drawn |
| 24 | 11669 | 1 | ramp_dust_mote | MeshBasicMaterial | 0 | 17701 | no |
| 25 | 11670 | 7 | ramp_dust_mote | MeshBasicMaterial | 0 | 17682 | no |

- From the frame's start to the first link: 43 ms.
- built before the session in another form: 19 programs, 1597 ms to the next link, together.
- never built before the session: 6 programs, 1728 ms to the next link, together.

- 20 of the 25 programs belong to materials of which the page had already built a program before the session started: 3,508 ms to the next link call, together. The session's form differs from the one built before in one switch, `TONE_MAPPING`, and its fragment text is 3,688 characters longer in 16 of the 18 that have a program of the same light count before the session to compare with (the other two: the second form of the sand drifts, 3,712 longer, with the vertex-colour alpha switch as well; the sky background, 2 characters shorter and with no tone-mapping switch, why it is built again the logs cannot tell). The game sets its tone mapping when the session starts (`src/core/engine.ts`, read at `c4e3028a`, not changed: `NoToneMapping` when the renderer is made, `CustomToneMapping` in the session's start), so every material in view is built again in the first session frame. Two of the 20 (`camp_map_stones_pbr`, `hero_tool_disc_pbr`) were built before the session only for another light count (5 and 4).
- 3 programs are the hands and the two cuffs, never built before the session: 1,359, 610 and 595 ms, 2,564 ms together. 2 are `ramp_dust_mote`, 5 ms.
- The page already spends 3,886 ms inside shader build calls before the session (66 programs), 3,042 ms of it in one 3.35 s frame for the camp's lit materials at 14 lights without tone mapping; none of those programs serves the session.
- With `?fixedLights=0` the same frame is 3,368 ms (3,195 ms inside shader build calls, the same 25 programs written for 4 point lights). A program written for 14 lights takes 242 to 290 ms here where the same material written for 4 takes 107 to 151 ms.
- The probe reads the switches from the first 260 lines of each shader text; a line that moves past line 260 when the tone-mapping text is added shows as "removed" in the raw list and is not a difference.
- What these builds cost on the chip of a Quest 3, and what the texture uploads cost there, is UNKNOWN.

### Job 494zs. The whole-game tracked-hands walk on the 126th merge on the T4

Orders 20 of 6:00 AM Dec 24 (ruling 538xs): one try, a timing trial on the GPU and a fallback result beside Dig Camp's CPU walk (job 494zi). Software headset session (iwer 2.9.2, Quest 3 emulated, both eyes) on a cloud Tesla T4, not a physical Quest; a T4 is not the chip of a Quest 3. 1 run, MEASURED unless marked.

| Thing | Value |
|---|---|
| Head | the 126th merge `c4e3028a4fddb1af12321534b0e3baf65f7cacaa`; dist of a real checkout, laid and hashed on the T4 (1,006 of 1,006); built code `bebe40dbb1ba` |
| Driver | `node tools/emulator-full-playthrough-494tc.mjs hand`, the 126th's file (git blob `e6c515d9`, sha256 `07f1897ed527d91851ededce27bf804393d481e9f7e82e84d801bd480259a47f`, read again on the T4). Dig Camp states the same command and the same sha256 for job 494zi, with no environment switch (STATED by Dig Camp) |
| Page | `?mode=live&tier=rough`, 320x180, link not throttled, no wall torch lit (the drive as it is) |
| Machine | Tesla T4, 15,360 MiB, driver 620.70.10, 4 cores; renderer string `ANGLE (NVIDIA Corporation, Tesla T4/PCIe/SSE2, OpenGL ES 3.2)` |
| Limit | 12,000 s (200 min), set before the start; not reached |
| Result | completed=true, tool exit 0; 23 of 23 steps PASS; set-backs 0; page errors 0; forbidden calls 0 |
| Elapsed | 334.8 s by the walk tool's own count; 336.5 s for the whole job step (browser start included); 14,847 game ticks = 247.45 game seconds |
| Frames a second, by frame gap | median frame 16.1 ms = 62 a second; longest frame 6,023.7 ms = 0.17 a second (13,350 frames in 322.6 s of session) |
| Frames a second, counted per whole second | median 42, lowest 0; 10 of 322 seconds held no frame end, 34 held under 30 |
| GPU busy share | 1,306 reads, 4 a second: median 25 %, highest 50 %; GPU memory at most 1,970 MiB |
| GPU seconds | 336.5 s of tool time; the whole call from send to return under 355 s (STATED, from my clock) |
| Spend as the platform states it | 115,131 before, 115,243 after, of a 500,000 cap (STATED; it lags) |

| Area | Frames | Frame ms: median / 95th / worst | Frames over 1 s |
|---|---|---|---|
| Way in: Dig Camp | 1,227 | 16.8 / 94.6 / 6023.7 | 1 |
| Way in: Tomb Front | 771 | 16.9 / 54.4 / 524.8 | 0 |
| Way in: Entry Ramp | 1,224 | 15.1 / 28.9 / 142.3 | 0 |
| Way in: Hall of Pillars | 2,139 | 15.8 / 39.8 / 219 | 0 |
| Way in: Blade Bridge | 1,729 | 16.2 / 45.5 / 5485.1 | 2 |
| Way in: Key Room | 621 | 15.7 / 48.6 / 118.4 | 0 |
| Way in: Gallery of Kings | 1,223 | 13.3 / 52 / 335.6 | 0 |
| Way in: Burial Chamber | 612 | 15.9 / 53 / 465.2 | 0 |
| Run out: Escape start at the mask (area id 9) | 14 | 18.3 / 91.7 / 91.7 | 0 |
| Run out: Burial Chamber | 174 | 15.6 / 59.8 / 1067.6 | 1 |
| Run out: Gallery of Kings | 1,238 | 17.1 / 61 / 353.4 | 0 |
| Run out: Key Room | 140 | 16.1 / 61.8 / 1076.3 | 1 |
| Run out: Blade Bridge | 323 | 14.7 / 61.8 / 336.6 | 0 |
| Run out: Hall of Pillars | 635 | 14.4 / 63.5 / 353.6 | 0 |
| Run out: Entry Ramp | 639 | 13.6 / 64.6 / 106.6 | 0 |
| Run out: Tomb Front | 628 | 14.7 / 65.5 / 132.6 | 0 |
| Run out: Dig Camp | 13 | 16.6 / 62.7 / 62.7 | 0 |
| Whole session | 13,350 | 16.1 / 60.9 / 6023.7 | 5 |

The 5 frames over 1 s in the session, in order:

| Place | Frame | Programs built in it | Inside shader build calls |
|---|---|---|---|
| Dig Camp, the first frame of the session | 6,024 ms | 23 | 5,826 ms |
| Blade Bridge, on arrival | 5,485 ms | 23 | 5,409 ms |
| Blade Bridge, 3.7 s later | 2,308 ms | 9 | 2,252 ms |
| Run out, Burial Chamber | 1,068 ms | 10 | 1,024 ms |
| Run out, Key Room | 1,076 ms | 6 | 331 ms |

- Before the session started (the loading view) there are 2 more frames over 1 s: 2,232 ms and 3,448 ms.
- The Gallery of Kings has no frame over 1 s on the way in or on the run out. This drive lights no wall torch.
- The first line of the log and the result file read `dist/ code 0a5d57aa...`, not `bebe40db`: the container sets the code line of its copy of the build record to its own input hash after the 1,006-file hash check, because the image holds no build inputs. Both hashes are in the job's answer. No other file of `dist/` is changed.
- The walk is started through `tools/measure-494xa/run-with-probe.mjs`, which sets the browser's hardware drawing flags, puts the frame counter into the page and reads the GPU's busy share. The walk script and its pass rule (completed, 0 forbidden calls, 0 page errors) are untouched.
- The Judge mailed at 6:11 AM that it audited this run under ruling 538xs and admitted it as PASS (23 of 23, 14,847 ticks, 0 set-backs, 0 page errors) (STATED by the Judge).
- Files, on my machine in a folder git ignores (`out/work/494xa/zs/`): `full.log` (sha256 `99d819f3...3217`), `run-hand.json` (sha256 `a3223313...7ae5`), `frames.jsonl`, `returned-whole.json`. Copies went to the lead and to the Judge at 6:10 AM.
- A real Quest 3 stays UNKNOWN.

### Job 494zv. Hands' Push 1 (494ze) on the 126th: the whole tracked-hands walk on the T4

Orders of 6:32 AM Dec 24. A local merge, never pushed: the 126th `c4e3028a4fddb1af12321534b0e3baf65f7cacaa` + `candidate/hands-zero-builds-494ze` @ `b2063e2c8a7d78d9386de36c4e27795cec0ca4c9`, no conflict (3 files: `src/core/engine.ts`, `src/scene/roomWarmup.ts`, one test); local merge hash `1ac9ac875433543637d0c37cc8875af1d9426423`. Real checkout, tree clean, page code `05e0387cd26a` (file `assets/index-DvIku0tx.js`); dist of a real checkout, laid and hashed on the T4 (1,006 of 1,006). The same walk, driver (sha256 `07f1897e...a47f`, read on the T4), wrapper, page address and size as job 494zs. Software headset session on a cloud Tesla T4, not a physical Quest. 1 run each side, on different machines of the same type; limit 3,600 s. MEASURED unless marked.

| What | The 126th alone (job 494zs) | The 126th + Push 1 (job 494zv) |
|---|---|---|
| Steps passed | 23 of 23 | 23 of 23 |
| Set-backs / page errors / forbidden calls | 0 / 0 / 0 | 0 / 0 / 0 |
| Game ticks | 14,847 | 14,847 |
| Wall seconds by the walk tool | 334.8 s | 466.8 s |
| Whole job step on the T4 | 336.5 s | 468.9 s |
| Page open to the first game state read | 3.3 s | 35.76 s |
| Page open to session start | 10.05 s | 53.15 s |
| Frames over 1 s in the loading view | 2,232 ms and 3,448 ms | 23,994 ms and 16,797 ms |
| Longest of the first frames of the session | 6,023.7 ms (23 programs) | 573.7 ms (0 programs) |
| Frames over 1 s in the session | 5: Dig Camp 6,024 ms (23 programs); Blade Bridge 5,485 ms (23 programs); Blade Bridge 2,308 ms (9 programs); run out, Burial Chamber 1,068 ms (10 programs); run out, Key Room 1,076 ms (6 programs) | 1: run out, Key Room 1,313 ms (7 programs) |
| Frames over 500 ms in the session | 9 | 5 |
| Frame ms in the session: median / 95th / worst | 16.1 / 60.9 / 6023.7 | 17 / 79.5 / 1312.6 |
| Frames in the session | 13,350 | 15,912 |
| Program-link calls / time in shader build calls, before session start | 66 / 3,939 ms | 291 / 36,119 ms |
| The same, from session start to the end of that longest opening frame | 23 / 5,826 ms | 6 / 289 ms |
| The same, after it | 235 / 13,627 ms in 157 frames | 19 / 2,619 ms in 7 frames |
| GPU memory, highest | 1,970 MiB | 1,950 MiB |
| GPU busy share, median | 25.0 % | 25.0 % |

Every frame of the 494zv session in which a program was built:

| Time after session start | Place | Frame | Programs | In shader build calls |
|---|---|---|---|---|
| 0.1 s | Dig Camp | 68 ms | 5 | 0 ms |
| 0.5 s | Dig Camp | 495.1 ms | 1 | 289 ms |
| 1.4 s | Dig Camp | 111.4 ms | 1 | 21 ms |
| 272.2 s | Burial Chamber, run out | 895.8 ms | 4 | 841 ms |
| 272.9 s | Gallery of Kings, run out | 448.1 ms | 1 | 402 ms |
| 320.3 s | Key Room, run out | 1312.6 ms | 7 | 419 ms |
| 336.8 s | Blade Bridge, run out | 433.3 ms | 4 | 401 ms |
| 360.9 s | Hall of Pillars, run out | 461.7 ms | 1 | 435 ms |
| 392.7 s | Tomb Front, run out | 119 ms | 1 | 100 ms |

- Push 1 moves the builds in front of the session: 291 program-link calls before it against 66. The 6 s first frame and both Blade Bridge freezes are gone. The price on this T4 is a loading view about 43 s longer (two frames of 24.0 s and 16.8 s in it).
- After the opening frames 19 programs are still built, 18 of them in the night run out, one frame of them over 1 s (Key Room, 1,313 ms). Hands reports 1 or 2 builds after frame 1 (STATED by Hands); this walk does not show that.
- Three frames over 500 ms on the way in build no program (574 ms Dig Camp, 600 ms Tomb Front, 848 ms Hall of Pillars); cause UNKNOWN from a plain run.
- The walk is 132 s longer by the wall. About 43 s of that is the loading view; the rest is one run on another machine, cause UNKNOWN.
- Files: `out/work/494xa/zv/` (`full.log` sha256 `f25ab643...e074`, `run-hand.json` sha256 `812e3023...6de4`, `frames.jsonl`, `returned-whole.json`, `walk-report.txt`).

### Job 494zw, ruling 538xv. The two gate walks on the 127th merge on the T4

Orders of 6:32 AM Dec 24: from the 127th on, both whole-game headset walks run on the cloud T4 and count for the gate once the Judge admits their logs. Head: `join/candidate-127-batch` @ `40b60bdd80b8ace3265b8bc85fe394fbcf6d9a57`, final by the Joiner's word of 6:35 AM (STATED by the Joiner). Real checkout, tree clean, `npm run build`: page code `bebe40dbb1ba`, 1,006 files, 386,489,614 B, sound packs 4 of 4; the Joiner states the same page code and file count, and 386,489,634 B (STATED by the Joiner; the 20 bytes are UNKNOWN). Its dist equals the 126th's in every file but the build record. Dist of a real checkout, laid and hashed on the T4 (1,006 of 1,006), in both runs. Commands: `node tools/emulator-full-playthrough-494tc.mjs hand` and `... controller`, the lines Dig Camp, Gallery Hall and the Judge mailed (STATED by them), started through `run-with-probe.mjs`. One run each, one Tesla T4 each, limit 3,600 s each. Software headset session, not a physical Quest. MEASURED unless marked.

| What | a) tracked hands | b) controllers |
|---|---|---|
| Steps passed | 23 of 23 | 23 of 23 |
| Set-backs / page errors / forbidden calls | 0 / 0 / 0 | 0 / 0 / 0 |
| Game ticks | 14,847 | 12,913 |
| Wall seconds by the walk tool | 418.1 s | 160.3 s |
| Whole job step on the T4 | 420.2 s | 162.2 s |
| Page open to the first game state read | 2.41 s | 2.62 s |
| Page open to session start | 12.68 s | 12.49 s |
| Frames over 1 s in the loading view | 3,143 ms and 3,946 ms | 1,066 ms and 3,214 ms and 3,731 ms |
| Longest of the first frames of the session | 7,651.7 ms (23 programs) | 7,136.5 ms (23 programs) |
| Frames over 1 s in the session | 5: Dig Camp 7,652 ms (23 programs); Blade Bridge 6,735 ms (23 programs); Blade Bridge 2,725 ms (9 programs); run out, Burial Chamber 1,260 ms (10 programs); run out, Key Room 1,291 ms (6 programs) | 5: Dig Camp 7,137 ms (23 programs); Blade Bridge 6,356 ms (23 programs); Blade Bridge 2,558 ms (9 programs); run out, Burial Chamber 1,188 ms (10 programs); run out, Key Room 1,186 ms (6 programs) |
| Frames over 500 ms in the session | 12 | 11 |
| Frame ms in the session: median / 95th / worst | 16.5 / 76.8 / 7651.7 | 16.6 / 62.9 / 7136.5 |
| Frames in the session | 14,774 | 5,014 |
| Program-link calls / time in shader build calls, before session start | 66 / 4,605 ms | 66 / 4,411 ms |
| The same, from session start to the end of that longest opening frame | 23 / 7,395 ms | 23 / 6,907 ms |
| The same, after it | 235 / 16,243 ms in 158 frames | 235 / 15,166 ms in 158 frames |
| GPU memory, highest | 1,964 MiB | 1,888 MiB |
| GPU busy share, median | 25.0 % | 20.0 % |

The sha256 of the drive and of the files it imports, read on the T4 at the start of each run, the same in both and the same as Gallery Hall's list for job 494zh (STATED by Gallery Hall):

| File | sha256 |
|---|---|
| `tools/emulator-full-playthrough-494tc.mjs` | `07f1897ed527d91851ededce27bf804393d481e9f7e82e84d801bd480259a47f` |
| `tools/lib/emulator.mjs` | `1fcc7278f6fffcf0e7b7c157f3323a735c5647ef3d50de97cc4a1d601aefb0b5` |
| `tools/lib/browser.mjs` | `12aad14bf18650da721ab8d3cbc3fe4e7b93385779352e79a33de8687e4654d8` |
| `tools/lib/serve.mjs` | `2db9629d58aa00813d9ab38bb2693e2201d300dabdfcb1bea763d178d1421dbc` |
| `tools/lib/config.mjs` | `0dc8e5ff11d03bc3c989bdd899ad5d00d4447943f7d4b46426f98ccaf0b85da5` |
| `tools/measure-494xa/run-with-probe.mjs` | `224ce05d953ba8d09c710b8e919587dd46e7b866007e85e32176804099d4fb09` |
| `tools/measure-494xa/probe.mjs` | `c7e1017314cacfa4d4eb793354a7cdf3f1a0d13acffc02e346aa21977f04dddf` |

- The Gallery of Kings has no frame over 1 s in either walk; this drive lights no wall torch.
- The same five places freeze as on the 126th (job 494zs), which has the same page code.
- The Judge mailed at 6:46 AM that it audited both walks under ruling 538xv, admitted both as PASS and issued the 127th FINAL CLEAN (STATED by the Judge).
- Said to the Judge: the logs read `dist/ code 0a5d57aa...` (the container's stamp on its copy of the build record after the hash check); the walks run in full Chromium 159.0.8154.6, headless, which stands in the place of the headless shell in the T4 image because the shell does not draw on the GPU; the drive and its imports read only two environment names (`DTE_CHROMIUM`, `PLAYWRIGHT_BROWSERS_PATH`) and the job sets neither. My first mail wrongly named `DTE_OUT` as reaching the drive; corrected at 6:47 AM.
- Files: `out/work/494xa/zw/hand/` and `out/work/494xa/zw/controller/` (`full.log` sha256 `5b311b18...e788` and `5ee2a674...44c0`, `run-<mode>.json`, `frames.jsonl`, `returned-whole.json`, `walk-report.txt`).
- A real Quest 3 stays UNKNOWN.

### Job 494zt, orders 22 A. Hands' first-frame work (494zn) on the T4: the first frame, the loading time, the frames over 1 s

Orders of 7:27 AM Dec 24. Branch `candidate/first-frame-zero-builds-494zn` @ `4765b45e6a69d1b3af91992c8a2138eaf7a14949` (Hands' mail of 7:17 AM; the Judge CLEAN, STATED by the lead). Its history: `b2063e2c` (Hands' Push 1) on `18724091`; against the 126th it differs in game source only by Hands' `engine.ts` and `roomWarmup.ts`. Real checkout, tree clean, `npm run build`: page code `5e5543eb5a71277fcecb291dd4c6ba9ee8c3498dcd9de0f897b25a139332b22e`, 1,006 files, 386,497,727 B, sound packs 4 of 4, page file `assets/index-FRFVYc4U.js`. Dist of a real checkout, laid and hashed on the T4 (1,006 of 1,006). The same drive, wrapper and page (`?mode=live&tier=rough`, 320x180) as jobs 494zs and 494zw; one T4 each, limit 3,600 s each; 1 run each. The cause run is the same walk with the probe's counters on (`DTE_CAUSE=1`). I do not hold the text of ruling 538xu and said so to the lead. MEASURED.

| What | tracked hands | tracked hands, cause run | controllers |
|---|---|---|---|
| Steps passed | 23 of 23 | 23 of 23 | 23 of 23 |
| Set-backs / page errors / forbidden calls | 0 / 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 |
| Game ticks | 14,847 | 14,847 | 12,913 |
| Wall seconds by the walk tool / whole job step | 337.5 / 339.4 s | 303.4 / 314.0 s | 213.2 / 215.7 s |
| Page open to the first game state read | 37.67 s | 38.38 s | 60.03 s |
| Page open to session start | 42.21 s | 43.02 s | 67.14 s |
| First frame of the session | 16.1 ms | 16.5 ms | 27.2 ms |
| Longest of the first frames of the session | 101.2 ms | 107.3 ms | 192.8 ms |
| Programs linked from session start to the end of those frames | 0 | 0 | 0 |
| Program-link calls / time in shader build calls, before session start | 293 / 25,945 ms | 293 / 26,224 ms | 293 / 43,738 ms |
| The same, after the first frames | 23 / 2,977 ms in 9 frames | 23 / 3,102 ms in 9 frames | 23 / 4,171 ms in 9 frames |
| Frames over 1 s in the session | 1: run out, Key Room 1,006 ms (7 programs, 313 ms in build calls) | 1: run out, Key Room 1,108 ms | 1: run out, Key Room 1,620 ms (7 programs, 489 ms in build calls) |
| Frames over 500 ms in the session | 5 | 5 | 8 |
| Frames of the loading view over 1 s (ms / programs / ms in build calls) | 9,955 / 70 / 8,344 ; 8,035 / 5 / 8,017 ; 7,135 / 1 / 7,104 ; 3,930 / 18 / 2,379 | 10,206 / 70 / 8,477 ; 7,737 / 5 / 7,715 ; 7,540 / 1 / 7,506 ; 4,116 / 18 / 2,433 | 1,090 / 0 / 0 ; 14,379 / 70 / 11,852 ; 14,252 / 5 / 14,202 ; 13,784 / 1 / 13,712 ; 6,441 / 18 / 3,825 |
| Frame ms in the session: median / 95th / worst | 16.4 / 55.6 / 1006.4 | 16.1 / 59.0 / 1107.6 | 19.6 / 62.5 / 1620.4 |
| Frames in the session | 13,213 | 12,360 | 5,213 |
| GPU memory, highest | 1,943 MiB | 1,943 MiB | 1,874 MiB |
| GPU busy share, median | 24 % | 25 % | 21 % |

- Against the lead's targets for the 129th: at most 1 frame over 1 s per walk is met in all three runs; the first frame is met (0 programs, 16 to 27 ms; it was 6,024 ms on the 126th, job 494zs); loading near 10 s is not met (42 to 67 s to session start; the 126th read 10.05 s and the 128th reads 10.5 s).
- The loading time sits in three frames of the loading view: one with 70 programs, one with 5 and one with 1, the last two 7 to 14 s each for almost no programs. Whether that time is the compile itself or a blocking read of the link status, this probe does not split: UNKNOWN.
- The one frame over 1 s is the Key Room at the start of the run out in every run. At most a third of it is inside shader build calls.
- The 23 builds left after the first frame fall at Dig Camp (the sprite material), about 6 s into Dig Camp and at the Blade Bridge arrival (the forged iron holder and the offering bowl), and 18 on the run out.
- The same figures went to Hands at 7:45 AM. Files: `out/work/494xa/zt/hand/`, `zt/hand-cause/`, `zt/controller/` (`full.log` sha256 `9462915e...b641`, `207c2b22...35d7`, `158a8a71...594b`).
- A real Quest 3 stays UNKNOWN.

### Ruling 538xv. The two gate walks on the 128th merge on the T4

Head: `join/candidate-128-batch` @ `37b2a07a0fbbac2c3f78dc82f676117f6395eb0b`, final by the Joiner's word of 7:31 AM (STATED by the Joiner). Real checkout, tree clean, `npm run build`: page code `023a8e882df7b263ae31f17322c00ba0b957c5d14ccb1c773bce52a65ff2eff2`, 1,006 files, 386,489,315 B, sound packs 4 of 4, page file `assets/index-WhntNSCH.js`; the Joiner states page code `023a8e882df7`, 1,006 files and 386,489,335 B (STATED by the Joiner; the 20 bytes are UNKNOWN). Dist of a real checkout, laid and hashed on the T4 (1,006 of 1,006). The same drive (blob `e6c515d9`, the same in the 128th), wrapper, page and machine type as for the 127th; one T4 each, limit 3,600 s each; 1 run each. MEASURED.

| What | a) tracked hands | b) controllers |
|---|---|---|
| Steps passed | 23 of 23 | 23 of 23 |
| Set-backs / page errors / forbidden calls | 0 / 0 / 0 | 0 / 0 / 0 |
| Game ticks | 14,851 | 12,913 |
| Wall seconds by the walk tool | 493.5 s | 171.9 s |
| Whole job step on the T4 | 496.1 s | 174.2 s |
| Page open to the first game state read | 3.88 s | 3.38 s |
| Page open to session start | 10.54 s | 10.46 s |
| Frames over 1 s in the loading view | 2,464 ms and 3,397 ms | 2,207 ms and 1,066 ms and 3,445 ms |
| Longest of the first frames of the session | 5,756.1 ms (25 programs) | 5,803.0 ms (23 programs) |
| Frames over 1 s in the session | 5: Dig Camp 5,756 ms (25 programs); Blade Bridge 5,617 ms (23 programs); Blade Bridge 2,447 ms (9 programs); run out, Burial Chamber 1,072 ms (10 programs); run out, Key Room 1,057 ms (6 programs) | 5: Dig Camp 5,803 ms (23 programs); Blade Bridge 5,248 ms (23 programs); Blade Bridge 2,238 ms (9 programs); run out, Burial Chamber 1,036 ms (10 programs); run out, Key Room 1,121 ms (6 programs) |
| Frames over 500 ms in the session | 11 | 10 |
| Frame ms in the session: median / 95th / worst | 21.3 / 66.0 / 5756.1 | 19.0 / 62.7 / 5803.0 |
| Frames in the session | 15,969 | 5,204 |
| Program-link calls / time in shader build calls, before session start | 66 / 3,909 ms | 66 / 4,060 ms |
| The same, from session start to the end of that longest opening frame | 25 / 5,576 ms | 23 / 5,609 ms |
| The same, after it | 233 / 13,729 ms in 158 frames | 235 / 13,138 ms in 158 frames |
| GPU memory, highest | 1,951 MiB | 1,889 MiB |
| GPU busy share, median | 23 % | 22 % |

- The sha256 of the drive and of the files it imports, read on the T4 at the start of each run, are the seven of the table under job 494zw, the same in both walks.
- The same five places freeze as on the 127th; the 128th does not hold Hands' 494zn.
- The Judge mailed at 7:45 AM that both walks are admitted as PASS under ruling 538xv, and at 7:56 AM that the 128th is FINAL CLEAN on `37b2a07a` with both walks admitted on record (STATED by the Judge).
- Said to the Judge, as for the 127th: the logs read `dist/ code 0a5d57aa...` (the container's stamp on its copy of the build record after the hash check); full Chromium 159.0.8154.6, headless, stands in the place of the headless shell.
- Files: `out/work/494xa/zw128/hand/` and `out/work/494xa/zw128/controller/` (`full.log` sha256 `ac2d7372...1873` and `9f334ebb...f631`, `run-<mode>.json`, `frames.jsonl`, `returned-whole.json`, `walk-report.txt`).
- A real Quest 3 stays UNKNOWN.

### Job 494zz, orders 22 B and C, ruling 538xy. Gallery Hall's recorder (494zx) on the T4

Orders of 7:27 AM Dec 24. Branch `candidate/record-walk-494zx` @ `a0bb2eec55dcc901e8582912dbd48c599b8b99ef` (Gallery Hall's mail of 7:33 AM; the Judge CLEAN at 7:34 AM, STATED by Gallery Hall). Real checkout, tree clean, `npm run build`: page code `bebe40dbb1bae53733a8ad700a8d730bb4ab377e15cc9f92bc202e4653624947`, 1,006 files, page file `assets/index-jehopDB8.js`; its dist is the 127th's but for the build record. Dist of a real checkout, laid and hashed on the T4 (1,006 of 1,006). This is page drawing on a cloud T4 with no headset session at all; it is not a physical Quest. One T4 each, limit 3,300 s each, one try each, 1 run each; all four were accepted and ended with exit 0. Done at 7:54 AM, inside the ceiling of 8:33 AM. MEASURED unless marked.

| What | Run 1: 300 frames from tick 0 | Run 2: the Gallery motion clip |
|---|---|---|
| Command | `tools/record-walk.mjs --ticks 300 --size 1920x1080 --fps 60 --tier film` | `tools/record-walk.mjs --ticks 480 --from-tick 16581 --size 1920x1080 --fps 60 --tier film` |
| Accepted or refused | accepted, 7:43 AM | accepted, 7:49 AM |
| Renderer string | `ANGLE (NVIDIA Corporation, Tesla T4/PCIe/SSE2, OpenGL ES 3.2)` | the same |
| Frames asked / written | 300 / 300 | 480 / 480 (ticks 16,581 to 17,060) |
| Seconds a frame: mean / median / least / most | 0.548 / 0.515 / 0.477 / 5.579 | 0.577 / 0.523 / 0.488 / 24.32 |
| Frames over 2 s | frames 1 and 2: 4.993 s and 5.579 s | frame 1: 24.32 s (the run-up to the tick); frames 2 to 480 mean 0.527 s, longest 0.788 s |
| Wall seconds by the tool / the command | 180.75 / 182.8 s | 292.76 / 294.7 s |
| File size | 2,345,546 B | 6,602,466 B |
| sha256 of the mp4 (the same on the T4, in the record and on my machine) | `970a563cd61da63eceae3f599a9d700ba03d96e6c61852b5cdca08994d2137dc` | `02df78e420527865e95cd14850e53c177c857b1e28efb38d1b0309f362fcb74a` |
| What the file is | h264, yuv420p, 1920x1080, 60 fps, 300 frames, 5.000 s, video only | h264, yuv420p, 1920x1080, 60 fps, 480 frames, 8.000 s, video only |
| Start state / end state | `camp_arrival`, area 1 / `camp_map_read` | `gallery_entry`, area 7 / `gallery_entry`, area 7 |
| Page errors | 0 | 0 |
| GPU busy share: median / highest | 3 % / 100 % | 5 % / 57 % |
| GPU memory, highest | 1,003 MiB | 2,393 MiB |

`tools/phase3-capture.mjs` as it stands in the branch (sha256 `3e0f3bb6635dbba95d584cc739c84fc243628c29bca0bf141600e107497d158f`, read on the T4), sent at 7:49 and 7:50 AM. Its two set clips are the Gallery motion clip and the human-motion clip, each 1280x720, 240 frames at 30 fps, 8.000 s, h264, video only.

| What | Run 3: `--tier film` | Run 4: no argument (its default tier, rough) |
|---|---|---|
| Accepted or refused | accepted | accepted |
| Files written / seconds by the tool / the command | 8 / 234.46 / 235.3 s | 8 / 209.66 / 210.5 s |
| Gallery Motion Clip: frames asked / written | 240 / 240 | 240 / 240 |
| Gallery Motion Clip: seconds by the tool's log / a frame (my division) | 69.94 s / 0.291 s | 57.21 s / 0.238 s |
| Gallery Motion Clip: size, sha256 | 6,363,002 B, `312da234a7553b1d9b4f82043e335cb29bd350d2f2ff1a89279779f65edfc371` | 8,938,566 B, `981a000e8b32f9586467212ca52f5cea287fef5c3bf7474a79d1e3b41821d1e9` |
| Human Motion Test 01: frames asked / written | 240 / 240 | 240 / 240 |
| Human Motion Test 01: seconds by the tool's log / a frame (my division) | 99.27 s / 0.414 s | 88.80 s / 0.370 s |
| Human Motion Test 01: size, sha256 | 6,852,132 B, `d188f9b1965922cb2e466964aeb4773b3f41a87455e5112615032c848bd6332c` | 9,582,810 B, `1e50f7637e5d96a81162ed5768172153e306f323f1c72e2812ff3566991d4beb` |
| Renderer string | UNKNOWN from the tool: it does not read one | UNKNOWN from the tool |
| GPU busy share: median / highest | 16 % / 100 % | 11 % / 45 % |
| GPU memory, highest | 2,548 MiB | 2,432 MiB |

- Every clip ran at better than 2 s a frame on the T4. Gallery Hall's proof of run 1 in software drawing on a CPU: 2.253 s a frame at the rough tier (STATED by Gallery Hall).
- Runs 3 and 4 used the same image and the same launch flags as runs 1 and 2 (the logged flag list holds `--use-angle=gl-egl --enable-gpu` and no SwiftShader flag), and the T4's memory and busy share above were read while they ran.
- Answer C, sent to Gallery Hall at 7:29 AM. The launch flags of the browser on the T4 image, as run 1's record reads them: `--use-gl=angle --ignore-gpu-blocklist --force-color-profile=srgb --force-device-scale-factor=1 --disable-gpu-vsync --disable-background-timer-throttling --disable-renderer-backgrounding --disable-backgrounding-occluded-windows --hide-scrollbars --mute-audio --use-angle=gl-egl --enable-gpu`; the two flags `--use-angle=swiftshader --enable-unsafe-swiftshader` are dropped. The image of the walks holds no ffmpeg; for job 494zz one layer adds ffmpeg 5.1.9-0+deb12u1, which has libx264. The image of the gate walks is unchanged.
- Said in each mail: the container stamps its copy of the build record to code `0a5d57aa...` after the hash check, so the tool's records read that code and commit UNKNOWN, while the build record as laid reads `a0bb2eec` and `bebe40db...4947`; full Chromium 159.0.8154.6 stands at the path of the headless shell; `phase3-capture.mjs` was not edited: `tools/measure-494xa/run-flags.mjs` swaps the browser's flag list inside the process.
- I looked at one plain frame of each of the six clips; each shows the game (the Dig Camp for run 1, the Gallery for the others), none is black. First, middle and last frame of each clip, decoded from the mp4s, went to the lead as full-size PNG.
- Not written by `phase3-capture.mjs`, so UNKNOWN for runs 3 and 4: the worst single frame, the renderer string and a count of page errors (the tool ended with exit 0).
- Estimate for a whole film of 36,000 frames at 1920x1080, film detail, asked in orders 23 (STATED, mine, from runs 1 and 2; the frame cost is measured only in the Dig Camp and the Gallery, every other room is UNKNOWN). Steady cost: 0.516 s a frame in run 1 (frames 3 to 300) and 0.527 s in run 2 (frames 2 to 480). On one T4: about 18,700 to 19,100 s, about 5 h 15 min. Split over 13 T4 runs, the most I have seen the platform take at once (7:52 PM Dec 23, from the start and end times in the returned results): about 2,770 frames and 1,450 s each, about 25 to 27 minutes of wall time. In 4 pieces: about 80 minutes. More than 13 at once: UNKNOWN.
- Stepping to a start tick: one measured point. Frame 1 from tick 16,581 took 24.32 s against 4.99 s from tick 0: about 19 s for 16,581 ticks, about 1.2 ms a tick (my division; the two first frames also load different rooms). Whether pieces started at different ticks join with no visible seam, and whether the performer's script runs to 36,000 ticks: UNKNOWN, not tested.
- Tools: `tools/measure-494xa/job_record.py`, `submit-record.sh`, `run-flags.mjs`, `record_unpack.py`, and `modal_common.py` (the ffmpeg layer only when `DTE_IMAGE_FFMPEG=1`).
- Files: `out/work/494xa/zz/film300/`, `zz/gallery480/`, `zz/phase3-film/`, `zz/phase3-default/` (clips, records, `full.log`, `record-report.txt`; the phase 3 folders also hold the four stills and two side-by-side pictures of each run).
- A real Quest 3 stays UNKNOWN.

### Job 495ai, orders 24. Does a piece that starts fresh at a tick draw the same picture as a run that has drawn all along

Orders of 8:15 AM Dec 24. The same branch and commit as job 494zz (`candidate/record-walk-494zx` @ `a0bb2eec`); dist of a real checkout, laid and hashed on the T4 (1,006 of 1,006). `tools/record-walk.mjs`, film detail, 1920x1080, with the tool's own `--frames-dir`: each frame is the read-back pixels written as PNG, with no encoder in the path; the wrapper brought back only the last frame of each run. The tool steps to its first tick without drawing. One send of four runs at 8:17 to 8:19 AM, one T4 each, limit 3,300 s each, one try each, all accepted, exit 0, page errors 0; renderer `ANGLE (NVIDIA Corporation, Tesla T4/PCIe/SSE2, OpenGL ES 3.2)` in all four. Page drawing on a cloud T4 with no headset session; not a physical Quest. MEASURED unless marked.

| Run | From tick | Frames asked / written | Last tick | Seconds a frame: mean / median / first frame | Wall seconds | sha256 of the PNG of tick 16,821 |
|---|---|---|---|---|---|---|
| R1, drawing all along | 16,581 | 241 / 241 | 16,821 | 1.320 / 1.196 / 30.52 | 337.5 | `8b38dc7e4db656e6845a366b6e6d17eba716d8dce9b61be76fa1515116df9867` |
| R2, fresh, no run-up | 16,821 | 1 / 1 | 16,821 | 23.92 (the one frame) | 41.4 | `32424e2ecca89c9d915c52f09d11887ee74dc08745f89a97f3a8a27837d84ee9` |
| R3, fresh, 60 frames of run-up | 16,761 | 61 / 61 | 16,821 | 1.291 / 0.910 / 23.50 | 94.6 | `8328771634a5cf514e495bb5009bf9d0b466ec0731ec19d95b6c49dc67a7f7a1` |
| R4, as R2 on its own machine and page | 16,821 | 1 / 1 | 16,821 | 23.42 (the one frame) | 38.9 | the same as R2, byte for byte |

The seconds a frame hold the writing of each PNG, so they are above the 0.52 s of the runs that encode. Walker and state at tick 16,821 are the same in all four (`gallery_entry`, area 7).

Comparison at tick 16,821, 2,073,600 pixels, three channels (`tools/measure-494xa/frame_compare.py`); the alpha channel is the same in all:

| Pair | Pixels that differ | Share | Share over 8 of 255 in any channel | Largest | Mean absolute difference | Box that holds 95 % of the changed pixels (x, y, width, height) |
|---|---|---|---|---|---|---|
| R2 against R4 (the noise floor) | 0 | 0 % | 0 % | 0 | 0 | none |
| R2 against R1 | 3,514 | 0.169 % | 0.0122 % (254 pixels) | 34 | 0.00193 | 90, 17, 1625, 999 (holds 95.3 %) |
| R3 against R1 | 3,463 | 0.167 % | 0.0128 % (265 pixels) | 27 | 0.00177 | 90, 17, 1509, 999 (holds 95.3 %) |
| R2 against R3 (added by me) | 490 | 0.024 % | 0.0017 % (35 pixels) | 35 | 0.00052 | 544, 72, 815, 731 (holds 96.1 %) |

- Answer: neither. A fresh start does not draw the picture of the continuous run, and 60 frames of run-up do not close the gap. The noise floor is zero, so every difference is real.
- Place 1: an upright strip 8 pixels wide and 62 tall at x 1194 to 1201, y 71 to 132, in the dark behind the spear statue; about 345 pixels, up to 27 of 255.
- Place 2: a patch of 19 by 15 pixels at x 1206 to 1224, y 511 to 525, at the foot of the spear statue; 114 to 127 pixels, up to 34.
- The two places also differ between R2 and R3, so they follow the number of frames drawn and not the tick. What the two objects are: UNKNOWN from the picture.
- The rest: about 2,150 lone pixels and 350 specks of 2 to 9 pixels over the whole picture, nearly all off by 1 of 255; the fresh frame is the darker one in about 70 % of them. R3 has as many as R2, while R2 and R3 differ from each other in only 41 lone pixels. Cause UNKNOWN.
- R2 equals R4 exactly, so the cause is not the wall clock.
- A hint (STATED): frame 241 of the lossy Gallery clip of job 494zz, a separate continuous run, lies near R1 at the 254 strong pixels (mean difference 1.8, against 9.4 to R2).
- Fresh first frames cost 23.4 to 30.5 s at these ticks (four points, with 24.32 s in job 494zz a fifth). This replaces the straight-line guess of about 1.2 ms a tick in the section above.
- Files: `out/work/494xa/ai/r1/` to `r4/` (the PNG, `record.json`, `full.log`, `record-report.txt`), `ai/cmp/` (`compare.txt`, the difference picture of R2 against R1 at 4x gain).
- A real Quest 3 stays UNKNOWN.

### Job 495ao, orders 25. The pair of walks on the loading branch of job 495ab (ruling 538yd)

Orders of 8:30 AM Dec 24. Head: `candidate/loading-warmup-495ab` @ `489954c2fc5fd129e810728adf36400b8ddd87dc` (one commit on `4765b45e`, two files: `src/core/engine.ts`, `src/scene/roomWarmup.ts`). Dist of a real checkout, laid and hashed on the T4 (1,006 of 1,006); page code `979ad6c4cb7d8e13c72c46533ea79b18ef4c21fd0809d865f4e534ddc25fd11c`. The same harness and settings as the pair on the 128th: the repository's own drive `tools/emulator-full-playthrough-494tc.mjs` (sha256 `07f1897e…a47f`), software headset session (iwer 2.9.2, Quest 3 emulated, both eyes), 320x180, one Tesla T4 a walk, limit 3,600 s each, one try each, sent 8:34 AM, both exit 0; renderer `ANGLE (NVIDIA Corporation, Tesla T4/PCIe/SSE2, OpenGL ES 3.2)`. Not a physical Quest. MEASURED unless marked. "Ready" is the first read of the game state by the drive.

| | Tracked hands | Controllers | Line of ruling 538yd |
|---|---|---|---|
| Walk | 23 of 23, 0 set-backs, 0 page errors, 0 forbidden calls, ticks 14,847 | 23 of 23, 0 / 0 / 0, ticks 12,913 | |
| Page open to ready | 9.50 s | 11.47 s | at most 15 s: met by this reading |
| Page open to session start | 14.19 s | 16.88 s | |
| Longest gap, page open to ready | 642 ms | 756 ms | |
| Gaps over 0.5 s, page open to ready | 2 (527 and 642 ms, in the first 2 s) | 2 (700 and 756 ms, in the first 2.3 s) | |
| Longest gap, ready to session start | 4,116 ms (23 programs, 3,832 ms in shader calls) | 4,849 ms (23 programs, 4,464 ms) | |
| Programs before session start | 66 (4,119 ms in shader calls) | 66 (4,611 ms) | |
| Programs from session start to the end of session frame 1 | 0 (frame 17.7 ms) | 0 (frame 18.1 ms) | 0: met |
| Frames over 1 s in the session | 4 | 5 | at most 1: not met |
| The worst | 5,317 ms, Blade Bridge, tick 6,728 | 6,993 ms, Blade Bridge, tick 5,925 | |
| Programs after session frame 1 | 224 in 149 frames, 12,290 ms in shader calls | 224 in 149 frames, 15,589 ms | |
| Session frames: median / 95th percentile | 17.1 / 61.0 ms | 16.8 / 66.8 ms | |
| Tool seconds / job seconds | 397.7 / 400.0 | 163.7 / 165.7 | |

- Frames over 1 s, tracked hands: Blade Bridge 5,317 ms (23 programs) and 2,330 ms (9), both at tick 6,728, the moment the area is first seen, 155 s into the session; Burial Chamber on the run out 1,085 ms (10), ticks 11,232 to 11,240; Key Room on the run out 1,047 ms (7), ticks 12,394 to 12,454.
- Frames over 1 s, controllers: Blade Bridge 6,993 ms (23), 1,020 ms (3) and 2,918 ms (9), all at tick 5,925, 67 s into the session; Burial Chamber on the run out 1,361 ms (10), ticks 9,704 to 9,712; Key Room on the run out 1,248 ms (7), ticks 10,617 to 10,693.
- The builds in the first 50 s of the session did not stall it: 141 programs, longest frame 533 ms (tracked hands); 131 programs, longest frame 680 ms (controllers).
- From page open to ready a frame ended in every whole second. The frame of 4.1 s and 4.8 s lies between the first read of the game state and session start; whether the loading view is still up in it, the logs cannot tell. A progress read-out is not read by the probe: UNKNOWN.
- Beside the base `4765b45e` (job 494zt above, same harness): ready 37.67 s and 60.03 s, session start 42.21 s and 67.14 s, 1 frame over 1 s a walk, 23 programs after session frame 1.
- Tools: `tools/measure-494xa/walk_report.py`, `tools/measure-494xa/loading_view.py` (new). Files: `out/work/494xa/ao/`.
- A real Quest 3 stays UNKNOWN.

### Order 495aq task 2, ruling 538xv. The two gate walks on the 129th merge on the T4

Orders of 8:55 AM Dec 24. Head: `join/candidate-129-batch` @ `9a9efdc14b276e9fd60f6eea1a89bb949cc71cbd`, final by the Joiner's word of 8:57 AM (STATED by the Joiner). Real checkout, `npm run build`: page code `4a84ac10ac75430b390b093243df8862979d2bcb1a471681fd9661b9d94613c7` (the Joiner states `4a84ac10ac75`), 1,006 files, 386,489,324 B, page file `assets/index-xcBg1D0D.js`. Dist of a real checkout, laid and hashed on the T4 (1,006 of 1,006). The same drive (`tools/emulator-full-playthrough-494tc.mjs`, sha256 `07f1897e…a47f`, blob `e6c515d9`, the same in the 129th), wrapper, page (`?mode=live&tier=rough`, 320x180) and machine type as for the 126th to 128th; software headset session (iwer 2.9.2, Quest 3 emulated, both eyes); one Tesla T4 each, limit 3,600 s each, one try each, sent 9:00 and 9:01 AM, both exit 0; renderer `ANGLE (NVIDIA Corporation, Tesla T4/PCIe/SSE2, OpenGL ES 3.2)`. Not a physical Quest. MEASURED unless marked, 1 run each. "Ready" is the first read of the game state by the drive.

| What | a) tracked hands | b) controllers | Line of ruling 538yd |
|---|---|---|---|
| Steps passed | 23 of 23 | 23 of 23 | |
| Set-backs / page errors / forbidden calls | 0 / 0 / 0 | 0 / 0 / 0 | |
| Game ticks | 14,851 | 12,913 | |
| Wall seconds by the walk tool / whole job step | 431.4 s / 433.0 s | 140.0 s / 141.5 s | |
| Page open to ready | 2.01 s | 3.46 s | at most 15 s: met |
| Page open to session start | 10.89 s | 10.03 s | |
| Frames over 1 s before the session | 2,683 ms and 3,607 ms | 2,366 ms and 3,262 ms | |
| Programs before session start | 66 (4,202 ms in shader calls) | 66 (3,801 ms) | |
| Session frame 1 | 17.2 ms, 0 programs | 19.2 ms, 0 programs | 0 programs: met by the letter only |
| Session frame 2 | 5,898 ms, 25 programs (5,708 ms in shader calls) | 5,679 ms, 25 programs (5,510 ms) | |
| Frames over 1 s in the session | 5 | 5 | at most 1: not met |
| Programs after that opening frame | 233 in 156 frames, 13,062 ms in shader calls | 233 in 155 frames, 12,626 ms | |
| Frames over 500 ms in the session | 10 | 9 | |
| Frame ms in the session: median / 95th / worst | 18.8 / 68.3 / 5,897.9 | 16.9 / 49.3 / 5,678.7 | |
| Frames in the session | 14,593 | 4,886 | |
| GPU memory, highest | 1,948 MiB | 1,894 MiB | |
| GPU busy share, median | 23 % | 23 % | |

- Frames over 1 s, tracked hands: Dig Camp 5,898 ms (25 programs), ending at tick 657; Blade Bridge 5,231 ms (23), ending at tick 6,724, the moment the area is first seen; Blade Bridge 2,261 ms (9), ticks 6,724 to 6,790; Burial Chamber on the run out 1,149 ms (10), ticks 11,236 to 11,244; Key Room on the run out 1,140 ms (6), ticks 12,398 to 12,458.
- Frames over 1 s, controllers: Dig Camp 5,679 ms (25), ticks 325 to 439; Blade Bridge 5,022 ms (23), ending at tick 5,929; Blade Bridge 2,188 ms (9), ticks 5,929 to 5,953; Burial Chamber on the run out 1,011 ms (10), ticks 9,704 to 9,712; Key Room on the run out 1,011 ms (6), ticks 10,625 to 10,677. The ticks are brackets: the probe samples the game state now and then, not every frame.
- The same five places freeze as on the 128th. The 129th has no change under `src/`, `world/`, `sound/` or `public/` against the 128th (git diff, 0 files), and holds neither Hands' 494zn (`4765b45e`) nor the loading warm-up (`489954c2`).
- Said to the Judge with the logs: the container's copy of the build record is stamped (`0a5d57aa…4cf8`) after the hash check, as in every run; the file server on the T4 is the image's `tools/lib/serve.mjs` (sha256 `2db9629d…1dbc`), which differs from the 129th's (`8b83ff81…de01`) only in the freshness gate; the lines that serve files are the same (by diff).
- The Judge mailed at 9:10 AM that both walks are admitted as PASS under ruling 538xv, with all 10 attachment hashes and the page code verified and both disclosed items accepted (STATED by the Judge).
- Tools: `tools/measure-494xa/walk_report.py`, `tools/measure-494xa/loading_view.py`, `tools/measure-494xa/long_frames_ticks.py` (new). Files: `out/work/494xa/zw129/`.
- A real Quest 3 stays UNKNOWN.

### Ruling 538xv. The two gate walks on the 130th merge on the T4

Standing ruling 538xv, on the Joiner's call of 9:34 AM Dec 24. Head: `join/candidate-130-batch` @ `8a0ebbead1cfc0aabf3869c5a094f45a201f5455`, final by the Joiner's word (STATED by the Joiner). Real checkout, `npm run build`: page code `c5e5fb8a4ed8736e9c6e81b02e3b86f2534f5028a366280c22702109b9d800f9` (the Joiner states `c5e5fb8a4ed8`), 1,006 files, 386,497,451 B, sound packs 4 of 4 (5,892,176 B), page file `assets/index--KHbJ3M6.js`. Dist of a real checkout, laid and hashed on the T4 (1,006 of 1,006). The same drive (`tools/emulator-full-playthrough-494tc.mjs`, sha256 `07f1897e…a47f`, the same in the 130th), wrapper, page (`?mode=live&tier=rough`, 320x180) and machine type as for the 126th to 129th; software headset session (iwer 2.9.2, Quest 3 emulated, both eyes); one Tesla T4 each, limit 3,600 s each, one try each, both sent 9:37 AM, both exit 0; renderer `ANGLE (NVIDIA Corporation, Tesla T4/PCIe/SSE2, OpenGL ES 3.2)`. Not a physical Quest. MEASURED unless marked, 1 run each. "Ready" is the first read of the game state by the drive.

| What | a) tracked hands | b) controllers | Line of ruling 538yd |
|---|---|---|---|
| Steps passed | 23 of 23 | 23 of 23 | |
| Set-backs / page errors / forbidden calls | 0 / 0 / 0 | 0 / 0 / 0 | |
| Game ticks | 14,851 | 12,913 | |
| Wall seconds by the walk tool / whole job step | 331.6 s / 333.6 s | 135.9 s / 137.6 s | |
| Page open to ready | 3.74 s | 3.36 s | at most 15 s: met |
| Page open to session start | 10.35 s | 9.87 s | |
| Frames over 1 s before the session | 2,326 ms and 3,361 ms | 2,315 ms and 3,218 ms | |
| Programs before session start | 66 (3,926 ms in shader calls) | 66 (3,666 ms) | |
| Session frame 1 | 19.6 ms, 0 programs | 16.0 ms, 0 programs | 0 programs: met by the letter only |
| Session frame 2 | 5,646 ms, 23 programs (5,473 ms in shader calls) | 5,944 ms, 25 programs (5,757 ms) | |
| Frames over 1 s in the session | 4 | 5 | at most 1: not met |
| Programs after that opening frame | 235 in 158 frames, 12,611 ms in shader calls | 233 in 156 frames, 12,361 ms | |
| Frames over 500 ms in the session | 8 | 8 | |
| Frame ms in the session: median / 95th / worst | 16.4 / 56.4 / 5,645.7 | 16.8 / 48.3 / 5,943.8 | |
| Frames in the session | 13,222 | 4,781 | |
| GPU memory, highest | 1,957 MiB | 1,890 MiB | |
| GPU busy share, median | 17 % | 22 % | |

- Frames over 1 s, tracked hands: Dig Camp 5,646 ms (23 programs), ending at tick 658; Blade Bridge 4,962 ms (23), ending at tick 6,728, the moment the area is first seen; Blade Bridge 2,140 ms (9), ticks 6,728 to 6,790; Key Room on the run out 1,033 ms (6), ticks 12,398 to 12,458.
- Frames over 1 s, controllers: Dig Camp 5,944 ms (25), ending at tick 326; Blade Bridge 5,075 ms (23), ending at tick 5,913; Blade Bridge 2,112 ms (9), ticks 5,913 to 5,937; Burial Chamber on the run out 1,001 ms (10), ticks 9,704 to 9,712; Key Room on the run out 1,018 ms (6), ticks 10,621 to 10,673. The ticks are brackets, as above.
- The same places as on the 129th. The hands walk has one frame over 1 s fewer: the Burial Chamber frame on the run out (1,149 ms on the 129th) is under 1 s here; with 1 run each that is run spread, not a change (STATED). Against the 129th the 130th changes `src/audio/` (6 files), `src/capture/interface.ts`, `vite.config.ts`, `package.json`, `parts/PARTS.json` and 3 files under `tools/` (git diff, 13 files); nothing under `src/world/`, `world/`, `sound/` or `public/`.
- Said to the Judge with the logs (9:48 AM): the build-record stamp and the image's `tools/lib/serve.mjs`, as for the 129th. The Judge mailed at 9:49 AM that both walks are admitted as PASS under rulings 538xv and 538yi, with all attachment hashes, the 1,006 of 1,006 dist match and the page code verified and the disclosed items accepted (STATED by the Judge).
- Tools: `tools/measure-494xa/walk_report.py`, `loading_view.py`, `long_frames_ticks.py`. Files: `out/work/494xa/zw130/`.

### Ruling 538xv. The two gate walks on the 131st merge on the T4

Standing ruling 538xv, on the Joiner's call of 10:13 AM Dec 24. Head: `join/candidate-131-batch` @ `4a924ffa9f1d65a362b9b1a4f14fb87e18db4c10`, final by the Joiner's word (STATED by the Joiner). Against the 130th it adds 2 files under `tools/` (`tools/proposals/film-cameras-495ar.json`, `tools/reports/film-runner-design-495ar.md`) and nothing else (git diff). Real checkout, `npm run build`: page code `c5e5fb8a4ed8736e9c6e81b02e3b86f2534f5028a366280c22702109b9d800f9`, the same as the 130th; 1,006 files, 386,497,451 B, sound packs 4 of 4; its dist differs from the 130th's in one file, the build record. Dist of a real checkout, laid and hashed on the T4 (1,006 of 1,006). New runs on this head, nothing carried over. The same drive (sha256 `07f1897e…a47f`), wrapper, page (`?mode=live&tier=rough`, 320x180) and machine type as for the 126th to 130th; software headset session (iwer 2.9.2, Quest 3 emulated, both eyes); one Tesla T4 each, limit 3,600 s each, one try each, both sent 10:15 AM, both exit 0; renderer `ANGLE (NVIDIA Corporation, Tesla T4/PCIe/SSE2, OpenGL ES 3.2)`. Not a physical Quest. MEASURED unless marked, 1 run each.

| What | a) tracked hands | b) controllers | Line of ruling 538yd |
|---|---|---|---|
| Steps passed | 23 of 23 | 23 of 23 | |
| Set-backs / page errors / forbidden calls | 0 / 0 / 0 | 0 / 0 / 0 | |
| Game ticks | 14,851 | 12,913 | |
| Wall seconds by the walk tool / whole job step | 326.8 s / 328.4 s | 144.6 s / 146.2 s | |
| Page open to ready | 3.62 s | 2.08 s | at most 15 s: met |
| Page open to session start | 10.11 s | 10.62 s | |
| Frames over 1 s before the session | 2,349 ms and 3,210 ms | 2,595 ms and 3,345 ms | |
| Programs before session start | 66 (3,713 ms in shader calls) | 66 (3,844 ms) | |
| Session frame 1 | 19.6 ms, 0 programs | 15.7 ms, 0 programs | 0 programs: met by the letter only |
| Session frame 2 | 5,789 ms, 25 programs (5,591 ms in shader calls) | 6,188 ms, 25 programs (6,011 ms) | |
| Frames over 1 s in the session | 5 | 5 | at most 1: not met |
| Programs after that opening frame | 233 in 157 frames, 12,568 ms in shader calls | 233 in 157 frames, 13,607 ms | |
| Frames over 500 ms in the session | 8 | 9 | |
| Frame ms in the session: median / 95th / worst | 16.2 / 57.8 / 5,789.3 | 16.8 / 52.7 / 6,188.3 | |
| Frames in the session | 13,170 | 4,933 | |
| GPU memory, highest | 1,960 MiB | 1,889 MiB | |
| GPU busy share, median | 27 % | 23 % | |

- Frames over 1 s, tracked hands: Dig Camp 5,789 ms (25 programs), ending at tick 658; Blade Bridge 5,011 ms (23), ending at tick 6,728; Blade Bridge 2,137 ms (9), ticks 6,728 to 6,790; Burial Chamber on the run out 1,009 ms (10), ticks 11,236 to 11,244; Key Room on the run out 1,071 ms (6), ticks 12,398 to 12,458.
- Frames over 1 s, controllers: Dig Camp 6,188 ms (25), ending at tick 327; Blade Bridge 5,580 ms (23), ending at tick 5,933; Blade Bridge 2,300 ms (9), ticks 5,933 to 5,957; Burial Chamber on the run out 1,083 ms (10), ticks 9,704 to 9,712; Key Room on the run out 1,084 ms (6), ticks 10,637 to 10,693. The ticks are brackets, as above.
- The same five places as on the 129th and the 130th. The hands walk's Burial Chamber frame is over 1 s again (1,009 ms; under 1 s on the 130th, 1,149 ms on the 129th) on a page with the same code as the 130th, so that frame sits at the 1 s line and its count moves with run spread (the three figures MEASURED, the reading STATED).
- Said to the Judge with the logs (10:28 AM): the build-record stamp and the image's `tools/lib/serve.mjs`, as for the 129th and 130th. The Judge mailed at 10:29 AM that both walks are admitted as PASS under rulings 538xv and 538yi, from a fresh checkout of `4a924ffa` with the 1,006 of 1,006 dist match, the page code and all attachment hashes verified and the three disclosed items accepted (STATED by the Judge).
- Tools as for the 130th. Files: `out/work/494xa/zw131/`.

### Order 495az, ruling 538yw. The pair of walks on Hands' re-cut loading branch of job 495at (lines of ruling 538yd)

Order of 10:47 AM Dec 24. Head: `candidate/loading-warmup-495at` @ `ac6845df1abf7541a6f7666facd118e607c0703f` (one commit on `489954c2`, two files: `src/core/engine.ts`, `src/scene/roomWarmup.ts`). Dist of a real checkout, laid and hashed on the T4 (1,006 of 1,006); page code `a1c4a35d2df16eb01b90ec526fb0a94f9afe8f24d21afbcad27fc17900a36bf3`; 1,006 files, 386,497,827 B, sound packs 4 of 4. A candidate's acceptance pair; it carries over to no head. The same harness and settings as the pair of job 495ao: the repository's own drive `tools/emulator-full-playthrough-494tc.mjs` (sha256 `07f1897e…a47f`), software headset session (iwer 2.9.2, Quest 3 emulated, both eyes), page `?mode=live&tier=rough`, 320x180, one Tesla T4 a walk, limit 3,600 s each, one try each, both sent 10:48 AM, both exit 0; renderer `ANGLE (NVIDIA Corporation, Tesla T4/PCIe/SSE2, OpenGL ES 3.2)`. Not a physical Quest. MEASURED unless marked, 1 run each. "Ready" is the first read of the game state by the drive.

| What | Tracked hands | Controllers | Line of ruling 538yd |
|---|---|---|---|
| Steps passed | 23 of 23 | 23 of 23 | |
| Set-backs / page errors / forbidden calls | 0 / 0 / 0 | 0 / 0 / 0 | |
| Game ticks | 14,847 | 12,913 | |
| Wall seconds by the walk tool / whole job step | 409.5 s / 411.5 s | 136.0 s / 137.5 s | |
| Page open to ready | 19.28 s | 15.25 s | at most 15 s: not met by this reading |
| Longest gap, page open to ready | 791 ms | 654 ms | |
| Gaps over 0.5 s, page open to ready | 2 (691 and 791 ms, in the first 2.4 s) | 2 (546 and 654 ms, in the first 1.8 s) | |
| Longest frame from second 3 to ready | 26.4 ms, 60 frames in every second | 25.9 ms, 60 frames in every second | |
| Programs from page open to ready | 83 (156 ms in shader calls) | 83 (161 ms) | |
| Ready to session start | 1.29 s, 3 programs | 1.15 s, 8 programs | |
| Longest frame, ready to session start | 650 ms (3 programs, 311 ms in shader calls) | 585 ms (3 programs, 311 ms) | |
| Page open to session start | 20.57 s | 16.40 s | |
| Session frame 1 | 17.1 ms, 0 programs | 16.6 ms, 0 programs | 0 programs: met |
| Session frame 2 | 126 ms, 0 programs | 97 ms, 0 programs | |
| Frames over 1 s in the session | 2 | 2 | at most 1: not met |
| Programs after session frame 1 | 287 in 236 frames, 5,458 ms in shader calls | 283 in 227 frames, 5,812 ms | |
| Most programs in one frame after frame 1 | 10 | 10 | |
| Frame ms in the session: median / 95th / worst | 16.5 / 76.5 / 1,349.3 | 16.8 / 52.0 / 1,119.8 | |
| Frames in the session | 14,757 in 387.68 s | 4,829 in 118.56 s | |
| GPU memory, highest | 1,960 MiB | 1,887 MiB | |

- Frames over 1 s, tracked hands: Burial Chamber on the run out 1,349 ms (10 programs, 1,288 ms in shader calls), ticks 11,232 to 11,240; Key Room on the run out 1,265 ms (7 programs, 399 ms), ticks 12,394 to 12,454.
- Frames over 1 s, controllers: Burial Chamber on the run out 1,120 ms (10 programs, 1,080 ms), ticks 9,704 to 9,712; Key Room on the run out 1,069 ms (7 programs, 328 ms), ticks 10,625 to 10,681. The ticks are brackets: the last game-state sample before the frame's end and the next after it.
- Programs per frame after session frame 1, frames by the programs built in them. Tracked hands: one 202, two 29, three 2, four 1, seven 1, ten 1. Controllers: one 193, two 27, three 3, four 1, six 1, seven 1, ten 1.
- The frame that ends at the ready read itself (196 ms and 194 ms, 3 programs) is counted before ready.
- Beside job 495ao (`489954c2`, above): ready 9.50 s and 11.47 s then, 19.28 s and 15.25 s now; page open to session start 14.19 s and 16.88 s then, 20.57 s and 16.40 s now; the longest frame from ready to session start 4,116 ms and 4,849 ms with 23 programs then, 650 ms and 585 ms with 3 programs now; frames over 1 s in the session 4 and 5 then, 2 and 2 now. The Blade Bridge first-sight frames are gone (longest frame in the Blade Bridge on the way in 632 ms and 539 ms); the two that remain are the same two places and tick brackets as then. Longest frame in the Dig Camp: 864 ms and 868 ms.
- Whether the loading view is on screen between ready and session start, and whether a progress read-out advances, the logs cannot tell (the probe does not read it): UNKNOWN.
- Said to the Judge with the logs (11:04 AM): the build-record stamp, the wrapper `run-with-probe.mjs`, and that `tools/lib/` on the T4 is the image's (on this head all four files have the head's own sha256). The Judge mailed at 11:05 AM that both walks are verified (all 10 attachment hashes, 5 driver hashes, 1,006 of 1,006 dist, 23 of 23) and ruled not admitted against lines 1 and 3 of ruling 538yd (STATED by the Judge).
- Tools: `tools/measure-494xa/walk_report.py`, `loading_view.py` (a frame ending at the ready read is now counted once, before ready; no earlier figure moved), `long_frames_ticks.py`, `programs_after_first.py` (new). Files: `out/work/494xa/at495/`.
- A real Quest 3 stays UNKNOWN.

### Ruling 538xv. The two gate walks on the 132nd merge on the T4

Standing ruling 538xv, on the Joiner's call of 10:49 AM Dec 24. Head: `join/candidate-132-batch` @ `0af05b5f3f0e0954d82a4c1c061efd099803e090`, final by the Joiner's word (STATED by the Joiner). Against the 131st it changes 2 files under `tools/` (`tools/gates/phase-6.mjs`, `tools/phase6-gate.test.mjs`) and nothing else (git diff). Real checkout, `npm run build`: page code `c5e5fb8a4ed8736e9c6e81b02e3b86f2534f5028a366280c22702109b9d800f9`, the same as the 130th and 131st; 1,006 files, 386,497,451 B, sound packs 4 of 4; its dist differs from the 131st's in one file, the build record. Dist of a real checkout, laid and hashed on the T4 (1,006 of 1,006). New runs on this head, nothing carried over. The same drive (sha256 `07f1897e…a47f`), wrapper, page (`?mode=live&tier=rough`, 320x180) and machine type as for the 126th to 131st; software headset session (iwer 2.9.2, Quest 3 emulated, both eyes); one Tesla T4 each, limit 3,600 s each, one try each, sent 11:05 and 11:06 AM, after the pair of order 495az was back and reported; both exit 0; renderer `ANGLE (NVIDIA Corporation, Tesla T4/PCIe/SSE2, OpenGL ES 3.2)`. Not a physical Quest. MEASURED unless marked, 1 run each.

| What | a) tracked hands | b) controllers | Line of ruling 538yd |
|---|---|---|---|
| Steps passed | 23 of 23 | 23 of 23 | |
| Set-backs / page errors / forbidden calls | 0 / 0 / 0 | 0 / 0 / 0 | |
| Game ticks | 14,851 | 12,913 | |
| Wall seconds by the walk tool / whole job step | 426.3 s / 428.3 s | 165.7 s / 167.8 s | |
| Page open to ready | 4.16 s | 2.42 s | at most 15 s: met |
| Page open to session start | 12.15 s | 12.27 s | |
| Frames over 1 s before the session | 2,738 ms and 4,026 ms | 2,918 ms and 3,872 ms | |
| Programs before session start | 66 (4,576 ms in shader calls) | 66 (4,377 ms) | |
| Session frame 1 | 14.9 ms, 0 programs | 26.7 ms, 0 programs | 0 programs: met by the letter only |
| Session frame 2 | 7,461 ms, 25 programs (7,284 ms in shader calls) | 7,298 ms, 25 programs (7,106 ms) | |
| Frames over 1 s in the session | 6 | 5 | at most 1: not met |
| Programs after that opening frame | 233 in 157 frames, 16,439 ms in shader calls | 233 in 156 frames, 15,738 ms | |
| Frames over 500 ms in the session | 12 | 11 | |
| Frame ms in the session: median / 95th / worst | 16.7 / 77.2 / 7,461.1 | 16.8 / 67.3 / 7,298.2 | |
| Frames in the session | 14,982 | 5,034 | |
| GPU memory, highest | 1,969 MiB | 1,885 MiB | |
| GPU busy share, median | 24 % | 15 % | |

- Frames over 1 s, tracked hands: Dig Camp 7,461 ms (25 programs), ending at tick 658; Blade Bridge 6,978 ms (23), ending at tick 6,728; Blade Bridge 1,004 ms (3) and 2,853 ms (9), ticks 6,728 to 6,790; Burial Chamber on the run out 1,335 ms (10), ticks 11,236 to 11,244; Key Room on the run out 1,271 ms (6), ticks 12,398 to 12,458.
- Frames over 1 s, controllers: Dig Camp 7,298 ms (25), ending at tick 327; Blade Bridge 6,535 ms (23), ending at tick 5,921; Blade Bridge 2,661 ms (9), ticks 5,921 to 5,949; Burial Chamber on the run out 1,248 ms (10), ticks 9,704 to 9,712; Key Room on the run out 1,290 ms (6), ticks 10,637 to 10,681. The ticks are brackets, as above.
- The same five places as on the 129th to 131st, with the same program counts. The page code is the same as the 131st's, yet every shader-build frame is longer in this pair (session frame 2: 5,789 and 6,188 ms on the 131st, 7,461 and 7,298 ms here), and the hands walk has a sixth frame at the 1 s line (Blade Bridge, 1,004 ms, 3 programs): spread between T4 machines, not a change in the game (the figures MEASURED, the reading STATED).
- Said to the Judge with the logs (11:20 AM): the build-record stamp, the wrapper and the image's `tools/lib/serve.mjs`, as for the 129th to 131st.
- Tools as for the 131st. Files: `out/work/494xa/zw132/`.

### Order 495bi, ruling 538zh. The film-tier join proof of the film runner (495aw) on the T4, with the piece-start rule

Orders of 11:20 AM Dec 24. Page drawing on a cloud Tesla T4 with the branch's own recorder `tools/record-walk.mjs` of `candidate/film-runner-495aw` @ `3539f9f1d10945361c41fdd84c65402fa9e1d782`, film tier, 1920x1080, 30 frames a second, with `--kings-schedule tools/film-kings-schedule.json`, every frame written as PNG; dist of a real checkout, laid and hashed on the T4 (1,006 of 1,006), page code `c54079b44504`. Not a headset session and not a physical Quest; a T4 is not the chip of a Quest 3; real Quest 3 UNKNOWN. A proof, not a film render: no film take kept. The seven commands are Gallery Hall's own (its mail of 11:24 AM; its CPU proof ran at 30 frames a second, STATED by Gallery Hall). The judge is the branch's own, `node tools/film-run.mjs --judge` (Ruling 538ym at every tick both folders hold). Tools of mine: `tools/measure-494xa/job_join_bi.py` (the job), `submit-join-bi.sh`, `join_bi_report.py`. One send of 3 runs at 11:33 AM, one T4 each, one try each; each piece and its page on the same T4, one after the other on fresh pages. Pieces drawn on different machines were not compared in this send.

| pair (piece against one page that walks from tick 16,341) | shared frames | same to the byte | most pixels differing in one frame | largest difference of 255 | frames that pass 538ym |
|---|---|---|---|---|---|
| camera S08 from 16,581 (120 frames) against the page that cuts to S08 at 16,581 | 120 | 78 | 3 (tick 16,681) | 2 (tick 16,631) | 120 of 120 |
| camera S08 from 16,821 (60 frames) against the page that cuts to S08 at 16,821 | 60 | 53 | 2 (tick 16,935) | 1 | 60 of 60 |
| walker's eye from 16,581 (60 frames) against the walker's-eye page | 60 | 32 | 3 (tick 16,673) | 2 (tick 16,603) | 60 of 60 |
| walker's eye from 16,821 (60 frames) against the same page | 60 | 60 | 0 | 0 | 60 of 60 |
| control: camera S08 from 16,821 WITHOUT the rule against the same page | 60 | 0 | 438,794 (tick 16,891) | 163 | 0 of 60 |
| control: walker's eye from 16,821 WITHOUT the rule against the same page | 60 | 0 | 711,715 (tick 16,933) | 170 | 0 of 60 |

- Answer: all four pairs are inside Ruling 538ym (at most 16 differing pixels a frame, none over 8 of 255). The worst frame has 3 pixels and 2 of 255.
- The frames that are not the same to the byte differ by 1 to 3 pixels, by 1 or 2 of 255. That is the size of the T4 run-to-run noise of order 495aq task 3. Its cause stays UNKNOWN.
- A second count that does not use the judge (the sha256 of each PNG at the same tick, read on the T4) gives the same 78, 53, 32 and 60.
- Without the rule every frame fails, by far more than on Gallery Hall's CPU proof (13,370 pixels, 54 of 255 at 640x360, rough tier, STATED by Gallery Hall). The two controls were not asked for by the order; they rode in the same runs.
- Piece starts, as the recorder's own check read them: tick 16,341 2 warm-up draws, 15 of 17 kings on the lighter model; tick 16,581 3 draws, 13 of 17; tick 16,821 5 draws, 11 of 17; no king other than the schedule has him. The page's kings' table read tier "rough" under `--tier film` on this head.
- Seen in the frames (my eye, not a measure): at tick 16,821 through the walker's eye the two near kings are dark shapes with no surface pattern with the rule, and gold with patterned cloth without it. The frame with the rule has the same bytes as the one page's frame.
- Seconds a frame, median per piece: 0.87 to 0.94. First frame of a piece with the rule 0.90 to 1.02 s; without it 9.84 s and 8.97 s. All 960 frames written, every piece exit 0, 0 page errors. GPU memory at most 2,458 MiB.
- On the T4 `tools/lib/` is the image's; carried from the head byte for byte: `tools/record-walk.mjs` (sha256 `3d90291d…27c3`), `tools/lib/film-kings.mjs` (`a8ebf00e…858c`), `tools/film-kings-schedule.json` (`009fb4e1…d830`), `tools/film-run.mjs` (`ed6815cb…3bf1`). The container's build record was stamped after the hash check, as in every T4 run.
- CPU check of the job before the send (software drawing, 320x180, rough tier, a local copy of the container layout): camera S08 from 16,821 with the rule against its page 59 of 60 frames the same, 1 frame with 1 pixel differing by 15 of 255 (tick 16,925); the same piece without the rule 0 of 60, up to 3,087 pixels, largest 8 of 255.
- Spend as the platform states it: 127,298 before the send, 127,677 after (it lags). Nothing in flight, no refusal.

### Order 495bh, ruling 538zn. The pair of walks on Hands' second re-cut of the loading branch (order 495bf), beside the 495az pair

Order of 1:15 PM Dec 24. Head: `candidate/loading-warmup-495at` @ `144060dd5ea735f0f21e9315c34eff9f736abcc5` (one commit on `ac6845df`, two files: `src/core/engine.ts`, `src/scene/roomWarmup.ts`, 68 lines added, 9 removed). Dist of a real checkout, laid and hashed on the T4 (1,006 of 1,006); page code `8a442130575bb6f3a57b99aba3a4ef7bcd4c5f5965b5c1552cff6e3ec5ca7be4` (read from the build record as laid on the T4, both runs); page file `assets/index-CA03Xfg5.js`; 1,006 files, 386,498,650 B, sound packs 4 of 4. A candidate's acceptance pair; it carries over to no head. The same harness and settings as the 495az pair: the repository's own drive `tools/emulator-full-playthrough-494tc.mjs` (sha256 `07f1897e…a47f`), software headset session (iwer 2.9.2, Quest 3 emulated, both eyes), page `?mode=live&tier=rough`, 320x180, one Tesla T4 a walk, limit 3,600 s each, one try each, exit code 0 and 0. Renderer string in both: `ANGLE (NVIDIA Corporation, Tesla T4/PCIe/SSE2, OpenGL ES 3.2)`. Not a physical Quest. MEASURED unless marked. The figure of the 495az pair (`ac6845df`, above) stands in brackets.

| What | Tracked hands | Controllers | Line of ruling 538yd |
|---|---|---|---|
| Steps passed | 23 of 23 | 23 of 23 | |
| Set-backs / page errors / forbidden calls | 0 / 0 / 0 | 0 / 0 / 0 | |
| Game ticks | 14,847 [14,847] | 12,913 [12,913] | |
| Wall seconds by the walk tool / whole job step | 321.3 s / 323.0 s [409.5 / 411.5] | 143.9 s / 145.5 s [136.0 / 137.5] | |
| Page open to ready | 15.48 s [19.28] | 14.83 s [15.25] | at most 15 s: tracked hands 0.48 s over, controllers inside, by this reading |
| Frames over 0.5 s, page open to ready | 2 (561 and 663 ms, in the first 2.0 s) [2: 691 and 791 ms] | 2 (571 and 661 ms, in the first 1.8 s) [2: 546 and 654 ms] | |
| Longest frame from second 3 to ready, leaving out the frame that ends at the ready read | 22.8 ms, 60 frames in every second | 25.0 ms, 60 frames in every second | |
| The frame that ends at the ready read | 207 ms, 3 programs | 173 ms, 3 programs | |
| Programs from page open to ready | 83 (174 ms in shader calls) [83] | 83 (136 ms) [83] | |
| Ready to session start | 1.15 s, 8 programs [1.29 s, 3] | 1.10 s, 8 programs [1.15 s, 8] | |
| Longest frame, ready to session start | 584 ms (3 programs, 314 ms in shader calls) [650 ms] | 546 ms (3 programs, 298 ms) [585 ms] | |
| Page open to session start | 16.63 s [20.57] | 15.93 s [16.40] | |
| Session frame 1 | 16.7 ms, 0 programs [0] | 16.1 ms, 0 programs [0] | 0 programs: met |
| Session frame 2 | 99.8 ms, 0 programs | 97.8 ms, 0 programs | |
| Frames over 1 s in the session | 2 [2] | 2 [2] | at most 1: not met |
| Burial Chamber on the run out | 1,148 ms, 10 programs, 1,099 ms in shader calls [1,349 ms, 10 programs] | 1,115 ms, 10 programs, 1,066 ms [1,120 ms, 10 programs] | |
| Key Room on the run out | 1,077 ms, 7 programs, 336 ms in shader calls [1,265 ms, 7 programs] | 1,077 ms, 7 programs, 352 ms [1,069 ms, 7 programs] | |
| Blade Bridge first sight, longest frame | 549 ms, 2 programs, 501 ms in shader calls [632 ms] | 548 ms, 2 programs, 517 ms [544 ms] | |
| Programs after session frame 1 | 283 in 229 frames, 5,506 ms in shader calls [287 in 236, 5,458 ms] | 283 in 227 frames, 5,829 ms [283 in 227, 5,812 ms] | |
| Most programs in one frame after frame 1 | 10 [10] | 10 [10] | |
| Programs in the whole run (before the session + after frame 1) | 91 + 283 = 374 [86 + 287 = 373] | 91 + 283 = 374 [91 + 283 = 374] | |
| Frame ms in the session: median / 95th / worst | 15.9 / 60.8 / 1,148.4 | 17.0 / 53.5 / 1,114.8 | |
| Frames in the session | 13,039 in 303.51 s | 4,978 in 126.83 s | |
| GPU memory, highest | 1,972 MiB [1,960] | 1,888 MiB [1,887] | |

- The two run-out frames are not gone on the T4: both walks still have 2 frames over 1 s, at the same two places, with the same 10 and 7 programs as on `ac6845df`.
- Tick brackets (the last game-state sample before the frame's end and the next after it). Tracked hands: Burial Chamber 11,232 to 11,240, state `escape_burial_run`; Key Room 12,394 to 12,454, state `escape_keyroom_start`. Controllers: Burial Chamber 9,704 to 9,712; Key Room 10,621 to 10,673.
- Blade Bridge first sight is read from the last sample in the Hall of Pillars to 10 s after the first sample in the Blade Bridge: no frame over 1 s; frames over 0.5 s there 1 and 1, over 0.25 s 3 and 5 (495az: 1 and 2, 4 and 8).
- Programs per frame after session frame 1, frames by the programs built in them. Tracked hands: one 195, two 28, three 1, four 3, seven 1, ten 1. Controllers: one 194, two 26, three 2, four 2, six 1, seven 1, ten 1.
- By the counts the new head built no more programs ahead of the run-out than the old one did (374 in the whole run against 373 and 374).
- Beside Hands' own proof on CPU (STATED by Hands, not run by me): Burial Chamber run-out at most 1 program in a frame (33.2 and 33.5 ms), Key Room run-out 0 programs (41.8 and 61.3 ms), 0 frames over 1 s, ready 7.19 and 6.16 s. Why the T4 differs: UNKNOWN. This was not a cause run, so the logs cannot tell which programs the 10 and the 7 are, or whether the new warm-up slot ran. The built page file does hold the new slot's name (`xrEscapeSunHemiK14`, found once in `assets/index-CA03Xfg5.js`, the file hashed equal on the T4).
- Jobs: tracked hands call `fc-01MAMV4MGSV9Z0AMEH7GTR1EWY` (app `ap-KPPFZNbY8GwcOg792wBfkM`), by the walk tool's own clock on the T4 1:16:12 PM to 1:21:34 PM MST; controllers call `fc-01MAMV5D4QN12QVMR8NZMZM72N` (app `ap-1nJKUzbC5ceFoecnzxGwAt`), 1:16:38 PM to 1:19:03 PM MST. Both accepted at 1:16 PM MST in one try; the retry that ruling 538zn allowed was not used. Seconds the platform bills: UNKNOWN.
- Whether the loading view is on screen between ready and session start, and whether a progress read-out advances, the logs cannot tell (the probe does not read it): UNKNOWN.
- Said to the lead, the Judge and Hands with the logs (1:25 PM): the build-record stamp, the wrapper `run-with-probe.mjs`, and that `tools/lib/` on the T4 is the image's (`serve.mjs` there has this head's own sha256).
- Results store `dte-494xa-results`: kept, nothing deleted; size and charge UNKNOWN (no read made).
- Tools: `tools/measure-494xa/walk_report.py`, `loading_view.py`, `long_frames_ticks.py`, `programs_after_first.py`, `first_sight.py` (new: the frames around the first sight of one area on the way in). Files: `out/work/494xa/bh495/`.
- A real Quest 3 stays UNKNOWN.

### Order 495br, ruling 538zp. Cause run on `144060dd`: which programs are built in the two run-out frames on the T4

Order of 1:38 PM Dec 24. A cause run with the program list on (`DTE_CAUSE=1`), not an acceptance pair: it admits nothing, and its frame times are not acceptance rows (ruling 538zs). Head, dist, drive, page, size and limits as in the 495bh pair above: `candidate/loading-warmup-495at` @ `144060dd5ea735f0f21e9315c34eff9f736abcc5`; dist of a real checkout, laid and hashed on the T4 (1,006 of 1,006); page code `8a442130575bb6f3a57b99aba3a4ef7bcd4c5f5965b5c1552cff6e3ec5ca7be4`; drive `tools/emulator-full-playthrough-494tc.mjs` (sha256 `07f1897e…a47f`), 23 steps, `?mode=live&tier=rough`, 320x180, one Tesla T4 a walk, limit 3,600 s each, one try each, no retry. No step of the walk was changed. One tool file differs from the 495bh pair: `tools/measure-494xa/launch.mjs` (sha256 `a96d8258c7e13f59c35bd5d60ecbe98191e5b22ebec23ba79d5ebdb5896281c9`; for 495bh `4f782f25fa5fcad8c4b6060e930c88be1874df3eade5213e57348d4ba99515be`): its `glProbe` also returns `gl.getSupportedExtensions()` from the probe's own canvas. The lead accepted it for this cause run (ruling 538zs); acceptance pairs keep the 495bh file until the Judge rules.

| What | Tracked hands | Controllers |
|---|---|---|
| Steps passed; set-backs / page errors / forbidden calls | 23 of 23; 0 / 0 / 0 | 23 of 23; 0 / 0 / 0 |
| Game ticks | 14,847 | 12,913 |
| Wall seconds by the walk tool / whole job step | 358.8 s / 370.5 s | 163.7 s / 171.8 s |
| Page open to ready; to session start (list on, not rows) | 16.18 s; 17.38 s | 18.97 s; 20.36 s |
| Programs: before ready / ready to session start / session frame 1 / after frame 1 / whole run | 83 / 8 / 0 / 283 / 374 | 83 / 3 / 0 / 286 / 372 |
| Point lights of the programs before ready | 14 lights: 50; none: 33 | 14 lights: 50; none: 33 |
| After frame 1: built through the warm-up path (`compileAsync`) / on the draw path | 215 / 68 | 219 / 67 |
| Last program through the warm-up path | 97.6 s, between ticks 4,244 and 4,378 (Entry Ramp to Hall) | 129.7 s, between ticks 9,552 and 9,644 (Burial Chamber, 1.1 s before the run-out frame began) |
| Frames over 1 s in the session | 2 | 2 |
| Burial Chamber run-out frame [495bh, list off] | 1,132 ms, 10 programs, 1,069 ms in shader calls, ticks 11,232 to 11,240 [1,148 ms, 10, 1,099 ms] | 1,295 ms, 10 programs, 1,240 ms, ticks 9,704 to 9,712 [1,115 ms, 10, 1,066 ms] |
| Key Room run-out frame [495bh, list off] | 1,108 ms, 7 programs, 328 ms in shader calls, ticks 12,394 to 12,454 [1,077 ms, 7, 336 ms] | 1,331 ms, 7 programs, 402 ms, ticks 10,625 to 10,685 [1,077 ms, 7, 352 ms] |
| Blade Bridge first sight, longest frame | 546 ms, 2 programs | 613 ms, 2 programs |
| Frames in the session; median frame | 14,612; 16.7 ms | 5,368; 16.8 ms |
| GPU memory, highest | 1,964 MiB | 1,891 MiB |
| WebGL extension names on the T4; `KHR_parallel_shader_compile` | 34; present | 34; present |

- The 10 of the Burial Chamber run-out frame, the same in both runs (same names, same two shader texts by hash and length), all built on the draw path:
  - `ramp_night_lintel_seal_mat` (MeshBasicMaterial, 0 point lights, 42 switches): the first program under that name in the run, drawn on the page's canvas from then on. On `4765b45e` the same texts were built before ready.
  - Nine programs of escape materials: `escape_desert_sand_flood`, `escape_hero_falling_blocks_pbr`, `escape_hero_sand_mounds_pbr` (MeshStandardMaterial, 14 point lights; fragment text 85,136, 89,377 and 90,759 characters), `escape_sand_curtain` twice (MeshLambertMaterial, 14 point lights; with and without `FLIP_SIDED`), `escape_dust_haze_sheet` twice and `escape_debris_spark` twice (MeshBasicMaterial, 0 point lights).
  - Against the earlier program of the same name the list shows for these nine: the switch `TONE_MAPPING` removed, `inverseTransformDirection transformDirectionByInverseViewMatrix` added, the fragment text 3,688 characters shorter, the vertex text the same.
  - The nine are drawn only into six off-screen framebuffers (numbered 30 or 31 to 35 by the probe), 1 or 2 draws a framebuffer, all inside about 1.3 s, and never on the canvas. A tenth program of this kind (`escape_hero_toppling_column_pbr`) is built one frame later.
  - The tone-mapped programs of the same materials were built earlier through the warm-up path (62.6 s and 96.1 to 97.6 s; controllers 71.8 s and 117.9 to 118.6 s) and are the ones drawn on the canvas thousands of times in the run-out.
  - Where the shader time goes (from one link to the next): sand flood 257 and 298 ms, falling blocks 309 and 361 ms, sand mounds 340 and 389 ms; together 906 of 1,069 ms and 1,048 of 1,240 ms. Draw calls in the frame: 585, against 288 and 284 in the frame before.
  - STATED (my reading): the same six framebuffers are drawn at Blade Bridge first sight, followed by `CubemapToCubeUV` and `PMREMGGXConvolution`, and again here; so a six-face capture of the surroundings is drawn again when the run-out begins, with the escape meshes in it for the first time.
- The 7 of the Key Room run-out frame, the same in both runs, built on the draw path and drawn on the canvas from that frame to the end of the run. Their materials carry no name, so the list gives the three.js type only: MeshLambertMaterial twice (14 point lights; vertex and fragment text 27,020 and 57,631, and 22,467 and 59,055 characters; `USE_MAP` and `HAS_NORMAL` added, `FLAT_SHADED` removed), MeshBasicMaterial four times (0 point lights), ShaderMaterial once (1,796 and 6,013 characters). Which objects they are: UNKNOWN from the list.
  - Only 328 and 402 ms of this frame are in shader calls. The first link comes 762 and 907 ms after the frame began, and the frame also makes 47 buffers, 7 textures and 11 vertex arrays.
- Beside the cause run of job 494zt on `4765b45e` (tracked hands, from that run's list): the 7 Key Room programs are the same 7, text for text. Of the Burial 10, six were built before the session there (the lintel before ready; sand flood, sand curtain twice and dust haze sheet twice between ready and session start), and 4 in its run-out frame (709 ms). On `144060dd` none of the 10 is built before the run-out.
- Programs before the session: none is one of the 10 or the 7 (0 with the same name and the same texts; the only shared name is the bare type `MeshBasicMaterial`, with other text), and none has "escape" or "night" in its name. Ready to session start, tracked hands: 3 RawShaderMaterial, `ramp_dust_mote` twice, `ramp_small_scorpion_pbr`, `ramp_floor`, `ramp_wall` (the last three with 14 point lights); controllers: 3 RawShaderMaterial.
- Whether the new warm-up slot ran: UNKNOWN. The list holds material names, not slot names, and `xrEscapeSunHemiK14` is 0 times in the returned logs. No program built through the warm-up path has the texts of any of the 17, and no escape material has a second tone-mapped variant in either run. The list reads point lights only; counts of directional and hemisphere lights are UNKNOWN.
- The extension list is `getSupportedExtensions()` on a WebGL2 context of the probe's own canvas in the game's page; it is not a read of what the game's own context switched on.
- What the list costs: one run each. The controller cause run was slower all through (ready 18.97 s against 14.83 s), so how much of its 180 and 254 ms at the run-outs is the list and how much is run spread is UNKNOWN.
- Jobs: tracked hands call `fc-01MAMWGPB0YRQ6DP5M8N3ZX21X` (app `ap-dw2zYG3UDBxNMKP1gmKjII`), controllers call `fc-01MAMWHDBB697Y14BB21R9W4EB` (app `ap-rwCZzFR3ElkblQfnnrWik0`); sent 1:40 PM, back 1:46 PM MST Dec 24.
- Tools: `tools/measure-494xa/cause_runout.py` (new: the program list at the long frames and before the session, with the framebuffers each program is drawn into), `launch.mjs` (changed as said above), `walk_report.py`, `loading_view.py`, `long_frames_ticks.py`, `programs_after_first.py`, `first_sight.py`. Files: `out/work/494xa/br495/`.

### Order 495bt, order 495cc. First-draw compare of Gallery film pieces on the T4, before and after the film fix (495bo)

Order of 1:44 PM Dec 24; results read back under order 495cc at 4:24 PM. Page drawing by a recorder on a cloud Tesla T4, film tier, 1920x1080, 30 frames a second, every frame written as PNG. Not a headset session and not a physical Quest; a T4 is not the chip of a Quest 3; real Quest 3 UNKNOWN. Diagnostics only: this admits nothing; the Judge rules. One send of 4 runs at 2:15 PM, one T4 each (4 cores, 8 GB), limit 3,000 s each, one try each; all pieces of a run on the same T4, one after the other on fresh pages. Tool seconds 423.8, 510.7, 340.1 and 415.2. Job ids `fc-01MAMYG5D4ART838ZRMZJZ87BS` (after, walker's eye), `fc-01MAMYGPHN7EWPM2Q79AEHQB2N` (after, S08), `fc-01MAMYH7HV6Q5TTVJ0T74KESFK` (before, walker's eye), `fc-01MAMYHRMSF77R03Q3Y4Y92BTJ` (before, S08). Renderer string in every piece: `ANGLE (NVIDIA Corporation, Tesla T4/PCIe/SSE2, OpenGL ES 3.2)`. Every piece exit 0, all frames written, 0 page errors.

- After = `candidate/film-piece-start-495bo-p2` @ `5018f17cc0b73adb62417f188cb7a1b094998628` (engine fix + recorder step; the engine fix alone is `acd42990`, not run: UNKNOWN). The lead's expected local hashes were `1b6ddaf3…` and `e9d9b163…`; the pushed ones differ, as mailed. Page code `b5ecb800cb93f77cfcf1a23be90eb98f5d77bfe17965cbde0873a8da24e3cfb5`.
- Before = the 132nd merge `0af05b5f3f0e0954d82a4c1c061efd099803e090`, page code `c5e5fb8a4ed8736e9c6e81b02e3b86f2534f5028a366280c22702109b9d800f9`.
- Both: dist of a real checkout, laid and hashed on the T4 (1,006 of 1,006). The record's own code field reads `0a5d57aa4640` in every piece: that is the container's stamp (set after the hash check, as in the earlier jobs), not the page code.
- Pages: N = no draw before (a piece from tick 16,821, 7 frames); W = first draw 15,046 (the same piece with one unrecorded draw at tick 15,046 in the run-up); C = continuous from tick 16,341 (247 frames; for S08 by `--cuts 16341:walker,16821:S08`). After runs carry `--kings-schedule tools/film-kings-schedule.json`; before runs do not (the 132nd has no such switch).
- Recorder beside every figure (sha256 as read on the T4):

| page | after (5018f17c) | before (132nd) |
|---|---|---|
| N and C, and the 60-frame piece F | the head's own `tools/record-walk.mjs`, `56e0e98a97c132a2d2481266f7036be108b35da79a29689507479fa597ca9124` | the 132nd's own `tools/record-walk.mjs`, `6d8719d47c5d658ec5aba6b9b566c6701acab8c02393b15c95b5e56f440535fa` |
| W | Gallery Hall's scratch `tools/_bo_diag_record.mjs`, `2ddbdfa4a86cf05dd0edf3c354443aebc8815f5e1cdafa533436d1c8ccd0078c`, `BJ_WARM=15046` (the pushed recorder makes 0 warm-up draws at film tier) | my 7-line copy `record-walk-warm-132.mjs`, `f0038f6c8357d31d2a9b8162104a2e23771d6c8bc28053867960c45c5d60a608`, `BT_WARM=15046` (patch: `tools/measure-494xa/record-walk-warm-132.patch`) |
| judge of every pair | `tools/film-run.mjs --judge` of 5018f17c, `ed6815cbc730b61bda047c510f7322084a18a28ba33d07ac42c5969dfa503bf1` | the same file |

The three departures (scratch recorder for the after W page, my copy for the before W page, the after head's judge on the before side) are accepted by Ruling 538zu as diagnostics only. Tools of mine: `tools/measure-494xa/job_first_draw_bt.py` (the job), `submit-first-draw-bt.sh`, `send-495bt.sh`, `first_draw_bt_report.py`.

A and B. Differing pixels of 2,073,600 / largest difference of 255, per pair of pages, tick and view:

| build | pair | walker's eye 16,821 | walker's eye 16,833 | S08 16,821 | S08 16,833 | frames the same to the byte (walker / S08) |
|---|---|---|---|---|---|---|
| after | W against N | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | 7 of 7 / 6 of 7 |
| after | N against C | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | 5 of 7 / 7 of 7 |
| after | W against C | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | 5 of 7 / 6 of 7 |
| before | W against N | 326,651 / 165 | 354,982 / 165 | 425,287 / 153 | 237,553 / 163 | 0 of 7 / 0 of 7 |
| before | N against C | 3,514 / 34 | 3,755 / 30 | 88 / 1 | 51 / 1 | 0 of 7 / 0 of 7 |
| before | W against C | 325,619 / 165 | 353,993 / 165 | 425,285 / 153 | 237,548 / 163 | 0 of 7 / 0 of 7 |

- After: all 12 cells at the two ordered ticks are the same to the byte. At the five ticks between (16,823 to 16,831) the most seen is 1 px, largest 1 (walker's eye, N against C and W against C, ticks 16,823 and 16,829) and 2 px, largest 1 (S08, W against N and W against C, tick 16,829); every other tick 0. For reference only, the Judge's gate line (ae26d954) is at most 1 px and at most 8 of 255; the one S08 tick with 2 px is on the scratch-recorder page.
- Before: the page whose first draw was at 15,046 differs from the other two over 11 to 21 percent of the picture, largest 139 to 168 of 255 over the seven ticks; in the still the two near kings are dark. A piece with no draw before is close to the continuous page but not equal: walker's eye 3,514 to 3,820 px, largest 30 to 42; S08 40 to 130 px, largest 1.
- Run-to-run noise was not measured in this send (no page was drawn twice); the 1 to 3 px, largest 2, of order 495aq task 3 is the nearest figure.

C. Frame cost on the T4 (each side's own recorder):

| what | after (5018f17c) | before (132nd) |
|---|---|---|
| S08 piece of 60 frames from tick 16,581: sum; mean s a frame | 73.6 s; 1.226 | 64.5 s; 1.075 |
| the same: first frame; frames 2 to 60 mean / median / worst | 9.79 s; 1.081 / 1.052 / 2.147 | 9.43 s; 0.934 / 0.927 / 1.152 |
| the same 60 ticks inside the continuous page, mean s a frame (walker's-eye page; S08-cut page) | 0.983; 1.040 | 1.029; 0.980 |
| continuous page, 247 frames: frame sum (walker's-eye page; S08-cut page) | 243.0 s; 257.3 s | 243.2 s; 239.7 s |
| run-up to tick 16,821 with no draw | 16.0 s at one tick a call (scratch recorder's own line, 1 run) | not printed by the 132nd's recorder: UNKNOWN |
| run-up to tick 16,821 with the one draw at 15,046 in it (walker run; S08 run) | 25.5 s; 26.0 s at one tick a call | 9.6 s; 9.3 s in calls of up to 600 ticks |
| tool start to the start of frame 1, piece N from 16,821 (walker run; S08 run) | 31.6 s; 32.0 s | 15.9 s; 15.4 s |
| first drawn frame of piece N | 22.4 s; 24.0 s | 23.4 s; 24.6 s |
| GPU memory, most | 2,399 and 2,405 MiB | 2,394 and 2,404 MiB |

- On the 60-frame piece the after build costs about 0.15 s a frame more (about 16 percent); inside the continuous pages there is no clear difference (1 piece and 2 pages a side, so the spread is not known). The builder's CPU flag (about 28.5 s a frame after against about 5.5 s before, STATED by the builder) does not show on the T4.
- The recorder step costs about 16 s a piece at this tick (STATED, from the two pairs of start times above).

D. Stills at tick 16,821, walker's eye, 1920x1080, mailed to the lead with MAIL 145: the three after pages (N, W, C) are one and the same file to the byte, sha256 `ec1fba69d4f538a3a0731d9d13b73d18ee3e2f01fc8afce7fbeb5cf0441b5197`. The three before pages are three different files: N `32424e2ecca89c9d915c52f09d11887ee74dc08745f89a97f3a8a27837d84ee9`, W `f24c49e7a50d603321eb7e67385e77dc2dd9c41038c59bc6f3d99de301a339d5`, C `8b38dc7e4db656e6845a366b6e6d17eba716d8dce9b61be76fa1515116df9867`.

What happened between the send and the read: the two calls to wait at 2:18 PM were refused ("modal.exception.PermissionDeniedError: session credential is unavailable or its authorization changed; reconnect the connector"), one retry at 2:19 PM was refused ("Managed GPU unavailable: bootstrap returned \"brokered_sandbox_required\". Tell the user and start no GPU work."), and Ruling 538zu halted every GPU call. The CPU compare started as a fallback gave no complete pair: my own machine ran out of memory (MY ERROR: three film-tier software recorders side by side on 8 GB), so the CPU figures are UNKNOWN. Under order 495cc the four results were read at 4:24 PM with one call per job, each in one try, and no job was sent again.

### Order 495ci. The "after, walker's eye" piece-start proof run again on `1b2f7b8c` (film fix and runner on the 133rd), against the `5018f17c` frames

Order of 4:57 PM Dec 24: halt 538zu lifted for exactly one job. Page drawing by a recorder on a cloud Tesla T4, film tier, 1920x1080, 30 frames a second, every frame written as PNG. Not a headset session and not a physical Quest; a T4 is not the chip of a Quest 3; real Quest 3 UNKNOWN. Diagnostics; admits nothing; the Judge rules. One call, `fc-01MAN815P4N3XKSP0YWGRJRFQG`, one T4 (4 cores, 8 GB), limit 3,000 s, one try, sent 5:01 PM, read back 5:10 PM with one call to wait. Tool seconds 539.5. Renderer string in every piece: `ANGLE (NVIDIA Corporation, Tesla T4/PCIe/SSE2, OpenGL ES 3.2)`. Every piece exit 0, all frames written, 0 page errors; GPU memory at most 2,403 MiB.

- Build: `candidate/film-fix-runner-on-133-495ca` @ `1b2f7b8cbbe27eea0b9c04d6c46745a4634ecbe5`; dist of a real checkout, laid and hashed on the T4 (1,006 of 1,006); page code `03f2349872cded9ec38547052a93e4e6a7a5fc63d602d3ed3b0da219c7cf8b30`, page file `assets/index-hGkVHlvd.js`. Against `5018f17c`: no file under `src/` differs (git); of the 1,006 dist files 3 differ (build record, `index.html`, the page file), and the two page files differ in 64 bytes only, the code-hash stamp.
- The same four pieces and three judged pairs as the 495bt run `fc-01MAMYG5D4ART838ZRMZJZ87BS`: N = no draw before (from tick 16,821, 7 frames), W = first draw 15,046, R = the run-up line (1 frame), C = continuous from tick 16,341 (247 frames), all with `--kings-schedule tools/film-kings-schedule.json`.
- Recorders (sha256 as read on the T4): N and C by the head's own `tools/record-walk.mjs`, `56e0e98a97c132a2d2481266f7036be108b35da79a29689507479fa597ca9124` (the same bytes as `5018f17c`'s); W and R by Gallery Hall's scratch `tools/_bo_diag_record.mjs`, `2ddbdfa4a86cf05dd0edf3c354443aebc8815f5e1cdafa533436d1c8ccd0078c` (`BJ_WARM=15046`; empty for R), as in 495bt. Judge: this head's own `tools/film-run.mjs`, `ba93b46eb6b89821f2394751a6c7eab68e0b1fe9e3b211563fdf3fd5aa1dc264` (not the file of `5018f17c`), with its `tools/lib/film-preview.mjs`. Tools of mine: `tools/measure-494xa/send-495ci.sh`, `compare_heads_ci.py` (the compare of the two jobs' frames, no GPU and no browser), and the job and report reader of 495bt.

Against the `5018f17c` frames, walker's eye, differing pixels of 2,073,600 / largest difference of 255:

| page | tick 16,821 | tick 16,833 | frames the same to the byte (sha256 read on both T4s) |
|---|---|---|---|
| N, no draw before | 0 / 0 | 0 / 0 | 6 of 7 |
| W, first draw 15,046 | 0 / 0 | 0 / 0 | 7 of 7 |
| C, continuous from 16,341 | 0 / 0 | 0 / 0 | 220 of 247 (5 of the 7 ticks from 16,821) |

- All six cells are the same to the byte. The three stills at tick 16,821 are again one file, sha256 `ec1fba69d4f538a3a0731d9d13b73d18ee3e2f01fc8afce7fbeb5cf0441b5197`.
- Not the same bytes as on `5018f17c`: N at tick 16,825; C at ticks 16,823 and 16,829 and at 25 ticks between 16,571 and 16,777. For the three inside 16,821 to 16,833 the size is 1 px, largest 1 (read through pages that are the same to the byte: new W = old W = old N, and new C = new W, with the judges' rows). For the 25 earlier C frames the pixel count is UNKNOWN: those frames came back from neither job, only their sha256.
- Inside the new head: W against N 0 / 0 at both ticks (6 of 7 the same bytes; tick 16,825: 1 px, largest 1); N against C the same; W against C the same bytes at all 7 ticks. The most seen anywhere is 1 px, largest 1.

Seconds a frame and run-up, this job beside the `5018f17c` job:

| what | `1b2f7b8c` (5:01 PM) | `5018f17c` (2:15 PM) |
|---|---|---|
| continuous page, 247 frames: mean s a frame; sum | 1.266; 312.7 s | 0.984; 243.0 s |
| the 60 frames from tick 16,581 inside that page, mean | 1.258 | 0.983 |
| piece from 16,821: frames 2 to 7 mean; first frame | 1.269; 26.7 s | 1.030; 22.4 s |
| run-up to tick 16,821 at one tick a call, no draw | 20.6 s | 16.0 s |
| the same with the one draw at 15,046 in it | 31.5 s | 25.5 s |
| tool start to the start of frame 1, page N | 39.0 s | 31.6 s |
| whole job, tool seconds | 539.5 | 423.8 |
| host memory as the machine reads it | 109 GB | 352 GB |

- This job was about 27 percent slower in every part with the same page code and the same recorder bytes. It ran on another host; that the host is the cause is my reading (STATED). It is the spread from one T4 machine to the next.
- The 60-frame S08 piece (the 1.226 s a frame of order 495bt) was not part of this job: on this head UNKNOWN.

Estimate for the whole film, ordered with 495ci, no GPU used, all STATED (arithmetic on the lead's two figures, 1.226 s a frame and 16 s of run-up a piece, 32 pieces):

| film | T4 seconds in all | wall on 1 GPU | on 4 GPUs | on 8 GPUs |
|---|---|---|---|---|
| 1080p60 preview, 9,840 frames | 12,576 s (12,064 frames + 512 run-up) | 3 h 30 min | 52 min | 26 min |
| even frames only, 4,920 frames | 6,544 s (6,032 + 512) | 1 h 49 min | 27 min | 14 min |

- The T4 seconds are the same on 1, 4 or 8 machines. The walls assume an even split; the piece lengths are UNKNOWN to me.
- Range from the spread measured on Dec 24: about 10,200 to 14,600 s for the 9,840 frames, about 5,300 to 8,300 s for the 4,920.
- Left out by the two figures: page load before the run-up (tool start to frame 1 was 26 to 39 s) and each piece's first frame (9.8 s at tick 16,581; 22 to 27 s at 16,821); the 16 s is the run-up to tick 16,821 and is less for earlier pieces; the 1.226 s already holds one first frame in 60. My own sum with those parts: about 12,100 s and 6,800 s.
- 60 frames a second at film detail in the Gallery is not measured on this head; the same cost per frame is assumed. Making the mp4 and bringing the film back are not in the estimate (PNG frames are about 1.4 MB each: about 13.7 GB for 9,840).
- No credit forecast is given: the platform shows no rate and no charge per job and its counter lags. The counter's readings stand in the send lines below.

### Order 495aq task 3. Do pieces cut at a shot boundary join clean on a T4 (tick 16,581)

Orders of 8:55 AM Dec 24. Page drawing on a cloud Tesla T4 with the recorder `tools/record-walk.mjs` of `candidate/record-walk-494zx` @ `a0bb2eec`, film detail, 1920x1080, 60 fps, every frame written as PNG; dist of a real checkout, laid and hashed on the T4 (1,006 of 1,006). Not a headset session and not a physical Quest; a T4 is not the chip of a Quest 3; real Quest 3 UNKNOWN. Test clips only, no film take kept. Tools: `tools/measure-494xa/job_join.py` (the job), `submit-join.sh`, `join_unpack.py`, `compare-frames.mjs` (the compare on the T4), `frame_compare.py`. Renderer in all four runs: `ANGLE (NVIDIA Corporation, Tesla T4/PCIe/SSE2, OpenGL ES 3.2)`. All figures MEASURED; exit 0 and 0 page errors in every piece.

| run | piece | ticks | frames written of asked | s a frame mean / median / first | wall s |
|---|---|---|---|---|---|
| a | A, before the cut (Key Room) | 16,521 to 16,580 | 60 of 60 | 1.614 / 1.131 / 23.945 | 118.5 |
| b | B, after the cut (Gallery entry) | 16,581 to 16,640 | 60 of 60 | 1.614 / 1.143 / 29.061 | 118.8 |
| c | C, continuous | 16,521 to 16,640 | 120 of 120 | 1.113 / 0.916 / 19.664 | 151.8 |
| d | A, B and C one after another on one T4, a fresh page each | as above | 60, 60 and 120, all | A 1.278 / 0.899 / 19.278; B 1.077 / 0.930 / 9.443; C 0.988 / 0.925 / 8.414 | 94.3, 76.3, 130.3 |

| pair | what it tests | same bytes | differing frames | size of the difference |
|---|---|---|---|---|
| B (run b) against C frames 60 to 119 (run c), two T4s | the join | 60 of 60 | none | 0 |
| B against C frames 60 to 119, both of run d, one T4 | the join | 60 of 60 | none | 0 |
| A (run a) against C frames 0 to 59 (run c), two T4s | a repeat from the same start, no join | 52 of 60 | 32, 36, 41, 43, 47, 48, 58, 59 | frame 59: 2 pixels, by 1 of 255 |
| A against C frames 0 to 59, both of run d, one T4 | a repeat, no join | 38 of 60 | 22 frames, the first is frame 30 (tick 16,551) | 1 to 3 pixels a frame, largest 2 of 255, 0 over 8 |
| B (run b) against B (run d) | a repeat, no join | 30 of 60 | 30 frames, from frame 0 | frame 0: 2 pixels by 1; frame 1: 1 pixel by 2; frame 59: 0 |
| A (run d) against C frames 0 to 59 (run c) | a repeat | 60 of 60 | none | 0 |

- Answer: yes. A piece that starts fresh at tick 16,581 has the same bytes as the continuous piece in 60 of 60 frames at and after the cut, on two separate T4s and again on one T4.
- New: the T4 has a small run-to-run noise that is not a join effect. Two recordings of the same ticks from the same start do not always have the same bytes: 1 to 3 pixels of 2,073,600 differ, by 1 of 255 (largest 2), none over 8. They lie near x 957 to 962, y 427 to 430 and x 1252 to 1281, y 482 to 486 (one at x 1845, y 500). Across the four recordings of each tick: ticks 16,521 to 16,580 show 1 byte version in 38 ticks, 2 in 17 and 3 in 5; ticks 16,581 to 16,640 show 1 version in 30 ticks and 2 in 30. Cause UNKNOWN. So "same bytes" is not a safe pass rule for pieces recorded on T4s; "no pixel over 8 of 255" would be.
- Read with job 495ai: fresh at 16,581 joins clean and fresh at 16,821 did not. The cause is named in task 1 below (MEASURED there): two values of king4 that are set at the first drawn frame and then kept.
- Spend as the platform states it: 120,829 before the send, 121,006 at 9:22 AM. Nothing in flight, no refusal.

### Order 495aq task 1. The objects behind the seam of job 495ai at tick 16,821, named by code

Orders of 8:55 AM Dec 24. CPU only, software drawing (SwiftShader) on the measuring machine, no GPU call; page drawing with the page of `candidate/record-walk-494zx` @ `a0bb2eec` opened as `tools/record-walk.mjs` opens it. Not a headset session and not a physical Quest; real Quest 3 UNKNOWN. Measure only, nothing changed. Tools: `tools/measure-494xa/seam-objects.mjs` (the scene and the camera read through the listener three.js offers to developer tools; each object behind a place hidden in turn and the place drawn again) and `tools/measure-494xa/seam-history.mjs` (the same tick drawn on a fresh page and on pages that drew an earlier tick first).

Objects (MEASURED; tick 16,821, camera [-1.777, -1.85, -75.087], 1920x1080; hide tests at rough detail):

| place | object (path in the scene) | material | owner file | pixels of the place that change when it is hidden |
|---|---|---|---|---|
| strip x 1194 to 1201, y 71 to 132 | `king4` (area_7_gallery > gallery_in_work_kings > gallery_built_king4 > king4) | `king4_mat`, MeshStandardMaterial | `src/world/gallery/kings/loader.ts` (spec id king4, slot left_4) | 299 of 496 |
| same strip | `arch_pillar` (gallery_architecture; instances 3, 4 and 5 cross the strip) | `arch_pillar_mat`, MeshStandardMaterial | `src/world/gallery/architecture/loader.ts` | 169 of 496 |
| same strip | `king3_form` (gallery_built_king3) | `king3_mat` | `kings/loader.ts` | 28 of 496 |
| patch x 1206 to 1224, y 511 to 525 | `king4`, his foot | `king4_mat` | `kings/loader.ts` | 100 of 285 (largest change 61 of 255) |
| same patch | `arch_plinth` (gallery_architecture; instances 2 and 3) | `arch_plinth_mat`, MeshStandardMaterial | `architecture/loader.ts` | 101 of 285 |
| same patch | `arch_pillar` | `arch_pillar_mat` | `architecture/loader.ts` | 33 of 285 |

The dust, haze, motes, sparks and embers that cross the two places change 0 pixels there when hidden. A second draw at the same tick changes 0 pixels in both places (film detail).

State of king4 at tick 16,821, film detail (MEASURED, three fresh pages):

| page | king4 model | king4 mirror picture | kings' model table for king4 |
|---|---|---|---|
| fresh, drawn only at 16,821 (viewer 11.012 m from him) | full, 39,160 vertices | his own, strength 1.45 | not light |
| drawn at 16,820, then at 16,821 | full, 39,160 | his own, 1.45; the same picture at both draws | not light |
| drawn at 16,581 (viewer 16.15 m from him), then at 16,821 | lighter, 3,557 vertices, at both draws | the room's, strength 1.05; the same picture at both draws | light at both draws |

- The picture at 16,821, fresh against "drawn at 16,581 first": 3,378 pixels differ, 261 over 8 of 255, largest 33; strip 348 differ and 248 over 8; patch 127 differ and 13 over 8. That is the T4 seam of job 495ai (3,514 / 254 / 34; strip 347 / 243; patch 127 / 11). Fresh against "drawn at 16,820 first": 1 pixel, by 1.
- State 1, the model switch (a held value): `src/world/gallery/kings/lod.ts`, `entry.isLow`, changed in `updateKingLods(camera)`, which runs once per drawn picture (`src/world/gallery/index.ts`, `prepareEnvCapture`). A king goes to his lighter model at 11.5 m or more and back to the full one at 10.0 m or less; between the two he keeps what he had. At tick 16,821 the viewer is 11.012 m from king4, inside that band. On this film-detail page the table reads tier "rough", so the switch is at work although the file's header says film always keeps the full model; why it reads "rough" is UNKNOWN.
- State 2, the mirror picture (taken once, then kept): `src/world/gallery/lighting.ts`, `createGalleryEnvCapture` (`zoneDirty`, `perGoldDirty`, `perGoldEnvTargets`). At the first drawn frame each gold king within 14 m of the viewer (`filmPerGoldCaptureNearM`) gets a mirror picture taken where he stands (strength 1.45); a king farther away gets the room's picture (1.05). No king's mirror picture changed between two drawn frames, neither 1 tick nor 240 ticks apart (same texture ids, all 16 kings). Why it is not taken again on a new tick (STATED, read in code, not tested): `src/scenes/blockoutCore.ts` hands the Gallery a made-light time of 0 while the live scene time is on (Ruling 538nr), so `mirrorRetakeOnTick` sees no new tick.
- No counter and no noise seed is involved; the fire points in the mirror are a pure function of tick and seed.
- Which state makes which part (STATED, read from the T4 frames of job 495ai): R3 (first drawn at about 12.3 m: lighter model but his own mirror) is 24 pixels over 8 from the fresh frame in the strip and 250 from the continuous one, so the mirror picture makes most of the strip and the model switch the smaller part and the foot.
- For pieces (STATED): a piece joins clean when its first drawn frame leaves every king as the continuous run has him. Tick 16,581 does (task 3). A cut where a king is between 10.0 and 11.5 m from the viewer, or has crossed 14 m since the last mirror picture, does not.
- Correction on file: the first pass of `seam-objects.mjs` (9:03 AM) read a mirror camera instead of the view's; its object lists were not used. The tool now takes the camera that draws at the picture's size.

### Ruling 538ww item 3. The 10 frames over 1 s of B, run 2, on the T4

Hands' 494yf `ed9c8ad7`, the run `gpu-yp-494yf-controller-320-2`, read from its result file (`frames_over.py`). Times are seconds of page time; the headset session starts at 8.02 s. The probe keeps the game's tick only at each change of state, so a frame gets the two ticks it lies between; the tick of the frame itself the logs cannot tell, except where both are the same. MEASURED.

| No. | Began ; ended, s of page time | Length, s | Area and state | In the headset session | Tick (between) | Walker x, z at the end of the state before ; of this state | Programs built | Seconds inside shader build calls | Rest of the frame, s | Textures ; buffers ; vertex arrays created | Draw calls, frame before ; this | Triangles, frame before ; this | Meshes in the scene, before ; after | Garbage collection ; script compile, ms | Light counts (programs) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 1.31 ; 3.00 | 1.69 | 1 camp_arrival (since 3.00) | no, before it starts | 0 (exact) | not known ; 25.56, 55.01 | 24 | 0.00 | 1.69 | 0 ; 0 ; 0 | 0 ; 0 | 0 ; 0 | not known ; 34 | 13 ; 119 | 9 for 4, 15 none |
| 2 | 5.34 ; 7.30 | 1.96 | 1 camp_arrival (since 3.00) | no, before it starts | 0 (exact) | not known ; 25.56, 55.01 | 12 | 1.69 | 0.27 | 67 ; 102 ; 23 | 0 ; 41 | 0 ; 69678 | 34 ; 34 | 0 ; 2 | 10 for 4, 2 none |
| 3 | 8.02 ; 11.44 | 3.42 | 1 camp_arrival (since 11.44) | yes | 0 to 327 | 25.56, 55.01 ; 22.81, 54.34 | 23 | 3.19 | 0.23 | 16 ; 55 ; 38 | 0 ; 76 | 0 ; 230314 | 34 ; 55 | 3 ; 12 | 15 for 4, 8 none |
| 4 | 15.97 ; 16.99 | 1.02 | 1 camp_arrival (since 11.44) | yes | 0 to 327 | 25.56, 55.01 ; 22.81, 54.34 | 18 | 0.95 | 0.07 | 3 ; 75 ; 18 | 90 ; 116 | 290782 ; 268104 | 90 ; 90 | 1 ; 0 | 8 for 4, 10 none |
| 5 | 34.09 ; 37.34 | 3.25 | 2 front_door_seal (since 33.34) | yes | 1821 to 1912 | 0, 4.17 ; 0, 0.94 | 35 | 3.14 | 0.11 | 3 ; 266 ; 72 | 140 ; 298 | 314390 ; 554538 | 151 ; 151 | 2 ; 0 | 28 for 4, 7 none |
| 6 | 40.05 ; 46.14 | 6.10 | 2 front_door_open (since 38.17) | yes | 1912 to 2366 | 0, 0.94 ; 0.04, 0.25 | 55 | 5.93 | 0.17 | 0 ; 0 ; 117 | 296 ; 296 | 553930 ; 553930 | 151 ; 151 | 8 ; 0 | 1 for 14, 43 for 6, 11 none |
| 7 | 59.62 ; 62.92 | 3.30 | 4 pillars_entry (since 58.68) | yes | 3660 to 3782 | 0, -27.48 ; -1.25, -29.38 | 6 | 3.25 | 0.05 | 0 ; 0 ; 33 | 92 ; 84 | 249574 ; 229268 | 152 ; 173 | 0 ; 0 | 6 for 14 |
| 8 | 63.66 ; 65.21 | 1.55 | 4 pillars_lit (since 63.14) | yes | 3782 to 5182 | -1.25, -29.38 ; 1.32, -44.68 | 5 | 1.52 | 0.02 | 0 ; 0 ; 5 | 78 ; 92 | 203336 ; 226844 | 152 ; 172 | 1 ; 0 | 5 for 14 |
| 9 | 68.41 ; 70.65 | 2.24 | 4 pillars_lit (since 63.14) | yes | 3782 to 5182 | -1.25, -29.38 ; 1.32, -44.68 | 15 | 2.17 | 0.07 | 3 ; 4 ; 56 | 84 ; 216 | 200460 ; 415104 | 172 ; 172 | 2 ; 0 | 9 for 14, 6 none |
| 10 | 86.68 ; 88.09 | 1.41 | 4 pillars_mirrors_aligned (since 84.49) | yes | 5182 to 5863 | 1.32, -44.68 ; 4.91, -39.76 | 13 | 1.33 | 0.07 | 0 ; 10 ; 26 | 90 ; 208 | 219296 ; 407490 | 178 ; 178 | 0 ; 0 | 10 for 14, 3 none |

What the programs are (written for X point lights; the same material was at Y at its build before):

1. 9 for 4 lights (first builds: hands metals, a warm-up material, front sand wisp), 15 with no light text. Nothing is drawn in this frame. 0.00 s in build calls; the main-thread trace shows 0.68 s in script calls and 0.12 s script compile; the other 0.9 s the logs cannot tell.
2. 10 for 4 lights (7 Dig Camp materials that were at 5, the torch, 2 first builds), 2 with no light text.
3. 15 for 4 lights (10 already at 4, 1 from 5, 4 first builds: the explorer's hands and cuffs, the disc), 8 with no light text.
4. 8 for 4 lights: 7 Entry Ramp materials that were at 6 and the corridor portals (first build); 10 Entry Ramp materials with no light text. A has no such frame.
5. 28 for 4 lights: 17 Hall and Blade Bridge materials that were at 14, 8 Treasury materials that were at 10, 1 that was at 4, 2 Blade Bridge first builds; 7 with no light text. On A the frame at the same place builds 26: 19 Hall and Treasury materials from 5 to 4.
6. 43 for 6 lights (40 that were at 4, 3 already at 6), the key for 14 (first build), 11 with no light text. 40 or 41 of the 55 are the same material with the same counts as in A's 56 to 57-program frame.
7. 6 for 14 lights, all from 6: corridor portals (2), hands, 2 cuffs, the torch.
8. 5 for 14 lights, all from 4: Entry Ramp ceiling, floor, sand, stone, wall.
9. 9 for 14 lights: 7 Treasury materials from 6, 2 first builds; 6 Treasury materials with no light text.
10. 10 for 14 lights: 5 Tomb Front materials from 6, 2 Tomb Front already at 14, 3 Entry Ramp from 4; 3 with no light text.

Was the walker held at a shut door:

- Frames 1 to 4: no door. The walker is at or within 2.8 m of the start point, 31.6 m from the canyon gap.
- Frame 5: yes. The walker is in front of the tomb doorway (z 4.17 to 0.94; the doorway is at z 0 in `world/layout.json`) and the state turns to door open 0.83 s after the frame ends.
- Frame 6: the walker is still in front of the doorway (z 0.94 to 0.25) until 2.88 s after the frame ends. How far the slab had opened during the frame: the logs cannot tell. On A the frame of the same materials falls later, in state `ramp_top`, with the walker past the doorway.
- Frame 7: no. The walker is at the foot of the ramp (z -27.48 to -29.38), an opening with no door slab in the layout.
- Frame 8: no (STATED): 0.52 s before it the walker was 12.3 m from the Treasury door and 23.7 m from the far door.
- Frame 9: the logs cannot tell (no position inside this state).
- Frame 10: no. It begins 0.08 s after the drive sets off toward the Treasury; the drive reaches the trough gap 2.73 s and the Treasury door 3.68 s after the frame ends.

In frames 2 to 10 the shader build calls are 86 to 99% of the frame. B run 1 builds the same materials with the same counts in frames 5, 6 and 10, program for program.

### Job 494ye part a. The crossing in the T4 runs already held

Read from runs made earlier in the day for other rows (an older drive without the marks; the same Treasury visit). T4, controllers, 2 runs each unless said. MEASURED.

| Build | Frames over 1 s at the crossing, s | Programs built in them |
|---|---|---|
| 122nd `33642a3d` (no hold), run 1 ; run 2 | 1.39 + 5.61 + 1.39 ; 1.39 + 5.56 + 1.32 | 13, 35, 10 |
| 123rd `c06888d3` (hold), run 1 ; run 2 | 1.33 + 5.75 + 1.45 ; 1.25 + 5.45 + 1.34 | 13, 35, 10 |
| First trial merge (121st + `ce1211c9` + hold), 1 run | 1.80 + 8.19 + 2.02 | 13, 35, 10 |
| 123rd + 494xw `f658e503`, run 1 ; run 2 | none (longest frame 0.53 ; 0.48 s) | at most 4 in a frame |

- The 13-program frame falls 5 to 6 s before the area turns to the Treasury, the 35-program frame about 6 s after, the 10-program frame about 9 s after.
- The 122nd has no hold and the 123rd has it, and the three frames are the same. The hold does not bring them.
- The 123rd and the 122nd also have a 15-program frame (2.1 to 2.3 s) about 18 s before the door, while the mirrors are set: the Treasury's own 8 lit materials and the far door's two, rewritten from 6 point lights to 14.
- The point-light counts of these older runs were worked out from the length of each program text (three.js writes 731 characters per point light) against a 494xw run: 14 to 10 at the 35-program frame. That figure was STATED when mailed; the later runs read it directly and agree.
- The two 121st T4 rows of an earlier table (0.99 s controllers, 0.83 s tracked hands) came from another walk with no wall torch lit. They are not like for like and are no evidence that the 121st is free of the frame; see the next table.

### Job 494ye part b and job 494yq. The other builds in software drawing

Software drawing on my own 4-core cloud machine, one row a run. Limits: 1,800 s for the 121st rows and the 494yf row, 3,600 s for the 123rd with controllers, 9,000 s for the 123rd with tracked hands. The frame seconds are software seconds, not T4 seconds, and they move with what else the machine is doing; the program counts and the light counts do not. MEASURED.

| Run | Drawing | Wall, s | Frames over 1 s in the crossing | Frames over 1 s in the whole run | Worst frame on the two entry legs, s | Programs built in it | Seconds inside shader build calls in it | Point lights its programs are written for | Jewel step |
|---|---|---|---|---|---|---|---|---|---|
| 121st, controllers | software | 1,800 (limit, before the end of the crossing) | 6 (2.20, 1.06, 3.04, 2.55, 1.35, 1.02) | 399 | 3.04 | 35 | 2.62 | 27 for 10, 8 none | PASS |
| 121st + hold, controllers | software | 1,800 (limit, before the end of the crossing) | 38 (the 3 longest: 4.07, 3.17, 3.07) | 401 | 3.17 | 35 | 2.53 | 27 for 10, 8 none | not reached |
| 123rd (silent build), controllers | software | 1,821 | 44 (the 3 longest: 3.40, 3.35, 3.15) | 285 | 3.35 | 35 | 2.56 | not recorded | PASS |
| 123rd (silent build), tracked hands | software | 5,437 | 75 (the 3 longest: 3.72, 3.50, 3.16) | 838 | 3.72 | 0 | 0.00 |  | PASS |
| 494yf (silent build), controllers | software | 1,213 | 4 (2.03, 1.02, 2.92, 1.18) | 22 | 2.92 | 0 | 0.00 |  | PASS |

| Leg | Programs built | Most in one frame | Seconds inside shader build calls | Longest frame, s | Frames over 1 s |
|---|---|---|---|---|---|
| Hall of Pillars, aisle to the Treasury turn | 13 ; 13 ; 13 ; 13 ; 17 | 13 ; 13 ; 13 ; 13 ; 13 | 0.66 ; 1.25 ; 1.05 ; 0.78 ; 0.68 | 2.20 ; 4.07 ; 3.40 ; 3.16 ; 2.03 | 2 ; 16 ; 15 ; 28 ; 2 |
| Hall of Pillars doorway (aisle to the gap in the trough) | 0 ; 0 ; 0 ; 0 ; 10 | 0 ; 0 ; 0 ; 0 ; 2 | 0.00 ; 0.00 ; 0.00 ; 0.00 ; 0.00 | 0.50 ; 1.58 ; 1.51 ; 1.13 ; 0.54 | 0 ; 2 ; 2 ; 1 ; 0 |
| Treasury approach (trough gap to the door) | 0 ; 0 ; 0 ; 0 ; 3 | 0 ; 0 ; 0 ; 0 ; 1 | 0.00 ; 0.00 ; 0.00 ; 0.00 ; 0.00 | 0.56 ; 0.92 ; 0.83 ; 1.06 ; 0.65 | 0 ; 0 ; 0 ; 4 ; 0 |
| First Treasury entry (door to the chests) | 36 ; 36 ; 36 ; 36 ; 1 | 35 ; 35 ; 35 ; 35 ; 1 | 2.62 ; 2.53 ; 2.56 ; 2.92 ; 0.09 | 3.04 ; 3.17 ; 3.35 ; 3.72 ; 2.92 | 2 ; 5 ; 5 ; 6 ; 1 |
| First Treasury entry (looking round) | 15 ; 15 ; 15 ; 15 ; 1 | 10 ; 10 ; 10 ; 10 ; 1 | 0.98 ; 1.31 ; 1.15 ; 1.03 ; 0.12 | 1.35 ; 1.94 ; 2.25 ; 1.99 ; 1.18 | 2 ; 16 ; 10 ; 6 ; 1 |
| Jewel pickup (to the chest, lid pried) | 0 ; not reached ; 0 ; 0 ; 0 | 0 ; not reached ; 0 ; 0 ; 0 | 0.00 ; not reached ; 0.00 ; 0.00 ; 0.00 | 0.87 ; not reached ; 1.69 ; 1.83 ; 0.95 | 0 ; not reached ; 2 ; 1 ; 0 |
| Jewel pickup (jewel taken) | 1 ; not reached ; 1 ; 1 ; 0 | 1 ; not reached ; 1 ; 1 ; 0 | 0.02 ; not reached ; 0.04 ; 0.02 ; 0.00 | 0.69 ; not reached ; 1.32 ; 1.04 ; 0.51 | 0 ; not reached ; 1 ; 1 ; 0 |
| Inside, after the pickup | 0 ; not reached ; 0 ; 0 ; 0 | 0 ; not reached ; 0 ; 0 ; 0 | 0.00 ; not reached ; 0.00 ; 0.00 ; 0.00 | 0.72 ; not reached ; 1.40 ; 1.42 ; 0.76 | 0 ; not reached ; 7 ; 26 ; 0 |
| Back out (to the door) | 0 ; not reached ; 0 ; 1 ; 0 | 0 ; not reached ; 0 ; 1 ; 0 | 0.00 ; not reached ; 0.00 ; 0.00 ; 0.00 | 0.71 ; not reached ; 1.41 ; 1.09 ; 0.57 | 0 ; not reached ; 2 ; 3 ; 0 |
| Back out (door to the aisle) | not reached ; not reached ; 0 ; 0 ; 0 | not reached ; not reached ; 0 ; 0 ; 0 | not reached ; not reached ; 0.00 ; 0.00 ; 0.00 | not reached ; not reached ; 0.85 ; 0.90 ; 0.46 | not reached ; not reached ; 0 ; 0 ; 0 |

The runs in the second table, in order: the 121st, controllers ; the 121st + hold, controllers ; the 123rd, controllers ; the 123rd, tracked hands ; 494yf, controllers (the silent builds of the 123rd and of 494yf, codes not the gated ones).

- The 121st alone builds the same 13, 35 and 10 programs at the same places as the 121st + hold, with the same materials and the same counts line for line (14 to 10 at the 35-program frame). The frame is already in the 121st when the 16 wall torches are lit.
- Tracked hands build the same programs at the same places as controllers (36 on the door-to-chests leg, 35 in one frame). The first table shows 0 programs in the worst frame of that run because its worst frame (3.72 s) is the frame after the build frame (3.50 s).
- The 123rd controller row was made before the probe read the light count; its count is in the T4 rows above.
- The first four runs shared the machine with another run of this table; that is why they count hundreds of frames over 1 s in the whole run. The 121st and the 121st + hold ran into their 1,800 s limit near the end of the crossing and were not repeated. The tracked-hands run took 5,437 s.
- In software the build frame and the longest frame are often two frames 2 to 3 s apart (the build frame, then a frame with no program built). On the 121st: 13 programs 0.87 s then 2.20 s ; 35 programs 3.04 s then 2.55 s ; 10 programs 0.81 s then 1.35 s.

### Job 494yh and ruling 538wq. What the GPU answered

- 8:44 PM: `pplx gpu run` refused, word for word: `{"error":{"code":"UNKNOWN_ERROR","message":"Managed GPU unavailable: bootstrap returned \"brokered_sandbox_required\". Tell the user and start no GPU work.","command":"gpu.run"}}`.
- 9:31 PM, the one try through the brokered sandbox path (`pplx gpu sandbox create --gpu T4 --timeout 1800`), refused, word for word: `{"error":{"code":"UNKNOWN_ERROR","message":"Managed GPU sandbox request failed: credential resolution denied (503)","command":"gpu.sandbox.create"}}`. Nothing was created, so nothing had to be closed.
- 11:37 PM, the one try the lead ordered (ruling 538wq): `pair-494yp.sh t4` was accepted. 2 runs of 129.5 s and 112.0 s of tool time on a T4 each, limit 2,400 s each, and 1 short call to read the results back. Spend as the platform states it (it lags): 102,332 credits before, 102,510 after, of a 500,000 cap.
- 12:03 AM Dec 24, send (i) of ruling 538wt: `t4-send.sh` with 3 runs was accepted. 109.3 s (494xw, limit 1,800 s), 108.8 s (A run 2) and 108.3 s (B run 2, limit 2,400 s each) of tool time on a T4 each, and 1 short call to read the results back. Spend as the platform states it: 103,129 before, 103,129 after (it lags). Nothing in flight at the end.
- 2:17 AM Dec 24, send (ii) of ruling 538wt with item 3 of ruling 538wz inside: `t4-send.sh` with 4 runs was accepted in one try. 115.0 s (the 125th, limit 1,800 s), 107.7 s (the 123rd, run 3, limit 1,800 s), 231.3 s (494yf, steady cost at 3360x1760, limit 2,400 s) and 222.2 s (494xw, the same) of tool time on a T4 each, and 1 short call to read the results back. Spend as the platform states it: 107,842 before, 108,012 after (it lags). Nothing in flight at the end.
- 4:19 AM Dec 24, the one send of rulings 538xg item 6 and 538xi: `t4-send.sh` with 3 runs was accepted in one try. 235.1 + 242.3 s (the 125th: steady cost at 3360x1760, then the item sweep; limit 2,400 s), 237.2 + 257.6 s (the 126th: steady cost with the default address, then with `?fixedLights=0`; limit 2,400 s) and 86.3 + 106.5 s (the 126th: the 494yq row at 320x180 in the same two states; limit 1,800 s) of tool time on a T4 each, 1,165.0 s together, and 1 short call to read the results back. Spend as the platform states it: 111,868 before, 112,096 after (it lags). Nothing in flight at the end.
- 6:02 AM Dec 24, the one try of orders 20 (job 494zs): `submit.sh` with 1 run was accepted. 336.5 s of tool time on a T4 (the whole tracked-hands walk on the 126th, limit 12,000 s), and 1 call to wait for the result. Spend as the platform states it: 115,131 before, 115,243 after, of a 500,000 cap. Nothing in flight at the end. Job apps by my log: 225.
- 6:35 AM Dec 24, job 494zv: `submit.sh` with 1 run was accepted in one try. 468.9 s of tool time on a T4 (limit 3,600 s), and 1 call to wait for the result. Spend as the platform states it: 115,903 before.
- 6:38 AM Dec 24, job 494zw: `submit.sh` twice, 1 run each, each accepted in one try. 420.2 s (tracked hands) and 162.2 s (controllers) of tool time on a T4 each (limit 3,600 s each), and 1 call to wait for both. Spend as the platform states it: 116,074 before, 116,452 after all three runs, of a 500,000 cap. Nothing in flight at the end. Job apps by my log: 230.
- 7:21 and 7:28 AM Dec 24, job 494zt: `submit.sh` three times, 1 run each, each accepted in one try. 337.5 s (tracked hands), 303.4 s (tracked hands, cause run) and 213.2 s (controllers) of tool time on a T4 each (limit 3,600 s each), and 2 calls to wait for the results. Spend as the platform states it: 117,396 before, 117,710 after. Nothing in flight at the end. Job apps by my log: 235.
- 7:35 AM Dec 24, the two gate walks on the 128th (ruling 538xv): `submit.sh` twice, 1 run each, each accepted in one try. 493.5 s (tracked hands) and 171.9 s (controllers) of tool time on a T4 each (limit 3,600 s each), and 1 call to wait for both. Spend as the platform states it: 117,710 before, 118,022 after. Nothing in flight at the end.
- 7:43 AM Dec 24, job 494zz, run 1: `submit-record.sh` with 1 run was accepted in one try. 180.8 s of tool time on a T4 (limit 3,300 s), and 1 call to wait for the result. Spend as the platform states it: 118,022 before, 118,149 after.
- 7:49 AM Dec 24, job 494zz, the second send: one script with 3 runs, each accepted in one try. 292.8 s, 234.5 s and 209.7 s of tool time on a T4 each (limit 3,300 s each), and 1 call to wait for all three. Spend as the platform states it: 118,149 before, 118,267 after (it lags), of a 500,000 cap. Nothing in flight at the end. Read again at 7:59 AM with nothing of mine running: 118,432. Job apps by my log: 244. None of the nine runs from 7:21 AM on was refused.
- 8:17 AM Dec 24, job 495ai: one script with 4 runs, each accepted in one try. 337.5 s, 41.4 s, 94.6 s and 38.9 s of tool time on a T4 each (limit 3,300 s each), and 1 call to wait for all four. Spend as the platform states it: 118,777 before (it had risen from 118,432 with nothing of mine running), 119,114 after (it lags). Nothing in flight at the end. Job apps by my log: 249.
- 8:34 AM Dec 24, job 495ao: one script with 2 runs, each accepted in one try. 397.7 s and 163.7 s of tool time on a T4 each (limit 3,600 s each), and 1 call to wait for both. Spend as the platform states it: 119,448 before, 119,651 after (it lags). Nothing in flight at the end. Job apps by my log: 252.
- 9:00 AM Dec 24, order 495aq task 2 (the 129th): one script with 2 runs, each accepted in one try. 431.4 s and 140.0 s of tool time on a T4 each (limit 3,600 s each), and 1 call to wait for both. Spend as the platform states it: 120,348 before, 120,695 after (it lags). Nothing in flight at the end. Job apps by my log: 255. No refusal.
- 9:14 AM Dec 24, order 495aq task 3 (join test at tick 16,581): one script with 4 runs, each accepted in one try. 118.8 s, 119.2 s, 152.4 s and 312.7 s of tool time on a T4 each (limit 3,300 s in the tool, 3,600 s on the job), and 1 call to wait for all four. Spend as the platform states it: 120,829 before, 121,006 after.
- 9:37 AM Dec 24, ruling 538xv (the 130th): one script with 2 runs, each accepted in one try. 331.6 s and 135.9 s of tool time on a T4 each (limit 3,600 s each), and 1 call to wait for both. Spend as the platform states it: 121,599 before, 122,016 after (it lags). Nothing in flight at the end. Job apps by my log: 263. No refusal.
- 10:15 AM Dec 24, ruling 538xv (the 131st): one script with 2 runs, each accepted in one try. 326.8 s and 144.6 s of tool time on a T4 each (limit 3,600 s each), and 1 call to wait for both. Spend as the platform states it: 123,548 before, 124,099 after (it lags). Nothing in flight at the end. Job apps by my log: 266. No refusal.
- 10:48 AM Dec 24, order 495az (Hands' re-cut 495at, `ac6845df`): one script with 2 runs, each accepted in one try. 409.5 s and 136.0 s of tool time on a T4 each (limit 3,600 s each), and 1 call to wait for both. Spend as the platform states it: 125,099 before, 125,811 after (it lags). Nothing in flight at the end. Job apps by my log: 269. No refusal.
- 11:05 AM Dec 24, ruling 538xv (the 132nd): one script with 2 runs, each accepted in one try. 426.3 s and 165.7 s of tool time on a T4 each (limit 3,600 s each), and 1 call to wait for both. Spend as the platform states it: 126,037 before, 126,605 after (it lags). Nothing in flight at the end. Job apps by my log: 272. No refusal.
- 11:33 AM Dec 24, order 495bi (the film-tier join proof on `3539f9f1`): one script with 3 runs, each accepted in one try. 431.8 s, 530.6 s and 603.4 s of tool time on a T4 each (limit 3,600 s each), and 1 call to wait for all three. Spend as the platform states it: 127,298 before, 127,677 after (it lags). Nothing in flight at the end. Job apps by my log: 276. No refusal.
- 1:16 PM Dec 24, order 495bh (Hands' second re-cut, `144060dd`): one script with 2 runs, each accepted in one try. 321.3 s and 143.9 s of tool time on a T4 each (limit 3,600 s each), and 1 call to wait for both. Spend as the platform states it: 129,433 before, 129,656 after (it lags). Nothing in flight at the end. No refusal. Counts made again from the logs (the running figure of 276 in the line above was 2 short, my error; by the logs it was 278): 259 accepted job calls (258 submit logs with a call id and the first proof frame), 253 back, 6 failed at once on Dec 23, 0 cancelled, 0 running, 0 sent twice, 22 calls to wait logged (earlier ones UNKNOWN); 281 apps.
- 1:40 PM Dec 24, order 495br (cause run on `144060dd`, program list on): one script with 2 runs, each accepted in one try. 358.8 s and 163.7 s of tool time on a T4 each (limit 3,600 s each), and 1 call to wait for both. Spend as the platform states it: 130,291 before, 130,924 after (it lags). Nothing in flight at the end. No refusal. By the logs: 261 accepted job calls (260 submit logs with a call id and the first proof frame), 255 back, 6 failed at once on Dec 23, 0 cancelled, 0 running, 0 sent twice, 23 calls to wait logged (earlier ones UNKNOWN); 284 apps.
- 2:15 PM Dec 24, order 495bt (first-draw compare of Gallery film pieces, `5018f17c` against the 132nd): one script with 4 runs, each accepted in one try. 423.8 s, 510.7 s, 340.1 s and 415.2 s of tool time on a T4 each (limit 3,000 s each). The 2 calls to wait at 2:18 PM and 1 retry at 2:19 PM were refused (texts in the section of order 495bt); Ruling 538zu then halted every GPU call. Read back under order 495cc at 4:24 PM with 4 calls, one per job, each in one try. Spend as the platform states it: 132,280 before (2:14 PM), 134,755 after (4:24 PM; it lags). Nothing in flight at the end. By the logs: 265 accepted job calls (264 submit logs with a call id and the first proof frame), 259 back, 6 failed at once on Dec 23, 0 cancelled, 0 running, 0 sent twice, 30 calls to wait logged (3 of them refused; earlier ones UNKNOWN); 294 apps.
- 5:01 PM Dec 24, order 495ci (the after, walker's-eye proof again on `1b2f7b8c`; halt 538zu lifted for this one job, then on again): one script with 1 run, accepted in one try. 539.5 s of tool time on a T4 (limit 3,000 s), and 1 call to wait. Spend as the platform states it: 135,152 before (5:01 PM), 135,266 after (5:11 PM; it lags). Nothing in flight at the end. No refusal. By the logs: 266 accepted job calls (265 submit logs with a call id and the first proof frame), 260 back, 6 failed at once on Dec 23, 0 cancelled, 0 running, 0 sent twice, 31 calls to wait logged (3 of them refused; earlier ones UNKNOWN); 296 apps.
- Steady GPU time per frame inside the Treasury at 3360x1760, median on the T4: 4.05 ms on 494yf and 5.21 ms on 494xw (send (ii), by overlay); 3.92 ms on the 125th, 5.97 ms on the 126th with its fixed count and 4.87 ms on the 126th with `?fixedLights=0` (the send of 4:19 AM). It was not measured on the 121st or on the 123rd alone.

## What is UNKNOWN or open

- Every figure for a real Quest 3: UNKNOWN. A T4 is not the chip of a Quest 3, a desktop Chrome is not the Quest browser, and the emulator is not the headset.
- Tracked hands on software drawing with the 16 wall torches lit: measured for the Treasury crossing only (1 run, 5,437 s); the rest of the walk NOT MEASURED.
- The 125th and the 126th merge: measured for the Treasury crossing drive and the steady cost only (the sections on rulings 538wz and 538xi); the whole walk beyond the Treasury is NOT MEASURED on them.
- The item sweep at the Gallery's entry was made on a fresh seeded page, not in the played-through state of Gallery Hall's measure 494yy; the cost of the three names that are not drawn on a seeded page is NOT MEASURED.
- Whether the 12 to 28% between the 125th on one T4 and the 126th with `?fixedLights=0` on another is the machine or the build: UNKNOWN (1 run each).
- The 4 Gallery frames of 11.7 to 13.3 s in the first software desktop run with no wall torch: cause UNKNOWN; not seen again in 1 repeat.
- Desktop keys on a link slower than 5 Mbit/s and controllers on a link slower than 10 Mbit/s: the drives stop before the end; no whole-walk figures.
- The trial merges are my local merges, never pushed. The 123rd was measured while still marked pre-walk; if the Joiner re-cuts it, those rows are superseded.
- What differs in the program text of a second build with the same define list: UNKNOWN.
- Why my blank-frame count (0) differs from Hands' (10 to 34, STATED): UNKNOWN.
- Most rows have 1 to 3 runs. The long frames differ from run to run on the T4: the long Gallery frame of the 121st read 27.5, 29.7 and 38.7 s in three controller runs.

## Tools pushed with this report

All under `tools/measure-494xa/`. None of them changes the game.

- `launch.mjs`, `proof.mjs`, `probe.mjs`, `run-with-probe.mjs`: the browser launcher, the proof frame, the in-page probe and the wrapper that runs a drive with the probe. Switches: `DTE_DRAW`, `DTE_SIZE`, `DTE_LINK_MBPS`, `DTE_LINK_LATENCY_MS`, `DTE_UNCAPPED`, `DTE_CAUSE`, `DTE_SPLIT`, `DTE_NO_FRAME_CLEAR`, `DTE_OUT`. The wrapper also prints the split per hold of a drive (`summary.holds`).
- `walk-1to5-treasury.mjs`, `desktop-full-walk.mjs`, `make-torch-drive.mjs`, `seeded-mask-lift.mjs`, `seeded-view.mjs` (a standing view held still; `DTE_VIEW_S`, `DTE_VIEW_TORCHES`, `DTE_VIEW_AT`, `DTE_VIEW_TO`): the drives. `DTE_DRIVE_HOLDS=<seconds>` makes the wall-torch drive stand still at the camp (torch not lit, then lit), at the Tomb Front and at the top of the Entry Ramp. `make-torch-drive.mjs` writes the wall-torch headset drive from the repository's own drive; its switches are off unless set: `DTE_DRIVE_TREASURY`, `DTE_DRIVE_SETBACK`, `DTE_DRIVE_HOLDS`.
- `modal_common.py`, `job_run.py`, `job_proof.py`, `wait.py`, `wait_many.py`, `submit.sh`, `fetch.sh`, `fetch-many.sh`, `build-overlay.sh` (builds a commit beside the clone and keeps its changed dist files as an overlay; links the private sound store when it is there), `check-overlay.sh` (checks a pack file by file against a fresh build of its commit), `local-run.sh` (lays a pack on the local page, proves the files on disk are the pack's, then starts one software crossing run), `local-overlay.sh` (lays an overlay on the local dist, or the 121st back), `pair-494yp.sh`, `t4-send.sh`, `build-tree.sh` (packs the `dist/` of a real checkout with its list of sha256 sums, so that the T4's `dist/` is made equal to it file for file and checked there), `tree_check.py` (two `dist/` trees compared whole): sending a job to the cloud GPU with a time limit and reading its result back as text.
- `report_rows.py`, `where_table.py`, `spikes.py`, `table.py`, `show.py`, `cause_table.py`, `split_table.py`, `util_table.py`, `calls_table.py`, `links_table.py`, `use_table.py`, `view_table.py`, `hold_table.py` (steady frame time of a held view or of the holds in a walk), `bridge_row.py`, `warmup_frames.py`, `second_builds.py`, `quiet_frames.py`, `crossing_table.py`, `crossing_rows.py` (the Treasury crossing leg by leg), `frames_over.py` (every frame over 1 s of a run with its place, tick, programs and materials), `light_count.py` (the point-light count the programs of a frame are written for), `sweep_table.py` (the tables of an item sweep), `then_split.py` (writes the second part of a job out as a result file of its own), `first_frame.py` (the first frame of the headset session, program by program, from a cause run's result file), `walk_report.py` (every figure of one whole-game headset walk from its result file, and the log, result file and frames written out): the tables in this file. `sweep-view.mjs` is the item sweep (each thing that is drawn though it is not in view, hidden in turn; `DTE_SCENE_HOOK`, `DTE_VIEW_S`, `DTE_SWEEP_S`) and `query-check.mjs` a short check that `DTE_PAGE_QUERY` (an addition to the page's address, such as `fixedLights=0`) reaches the game. `job_run.py` takes `DTE_OVERLAY` (a candidate's changed files laid over the 121st's build), `DTE_TREE` (the whole `dist/` of a real checkout, hashed on the T4), `DTE_THEN` (a second tool, or the same drive with another page address, on the same machine inside the same limit) and `DTE_CARRY` (another helper's tool, or a later merge's own drive, carried into the job unchanged; its sha256 as read on the T4 comes back in the answer).

The result files themselves stay under `out/work/494xa/`, which git ignores; they are not pushed.
