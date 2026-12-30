# Order 327: the W1 walk on fix/warmup-before-vr-326 (ced48d5d), against ca43537d in the same call

Verdict: on the 326 head the freezes on the walk from Dig Camp to past the far door of the Hall of Pillars are almost gone: 3 frames over 100 ms where the references have 102 and 103, and no shading-program link call during the walk. The price is a preparing card that holds Enter VR back 31.7 s longer. One frame got worse: 408.7 ms at Tomb Front as the door seal opens.

Written 7:43 PM MT, Dec 29, 2026, job 494xa, by the GPU and headset measurer. Measure only: nothing in the game was changed.
This is a software headset session on a cloud GPU (T4), not a physical Quest. Real Quest 3: UNKNOWN, including how long the preparing card runs there.
Every figure is MEASURED in this one call unless it says STATED or UNKNOWN. No paid sound call. Nothing published or deployed. Nothing to main.

## What was run

- Head under test: fix/warmup-before-vr-326 at ced48d5d16ad1d3eb2de6f7cfd9d02bf89b9fa93, one commit on ca43537d (4 files: src/core/engine.ts, src/main.ts, src/scene/roomWarmup.ts and its test). Built here, build exit 0, code hash 3fa00207e319, tree on the machine 1,225 of 1,225 files the same. Page assets/index-BGfu6ALB.js.
- Second walk of the same call, same machine: ca43537d3198 (page assets/index-CLOL7F7_.js, code hash 19ae47465d43). Order of walks: ced48d5d first, ca43537d second.
- ONE call: fc-01MB2CYX15Q8380BJMN2NVJ0G7, sent 7:37:50 PM, back 7:41:15 PM MT, limit 800 s. Tesla T4, driver 620.70.10, host 164 GiB.
- Walk: the W1 script of Order 317, unchanged (generated drive sha256 c3c1465b0b62fb39 on both heads). Controllers. 8 of 8 steps on both, no set-back, no page error, the planned end on Blade Bridge at the same game tick (6,428) on both.
- No profile recording in this call (as in the d72bf346 W1 reference). Link calls are counted by the probe that is in every run.

## Result

| Figure | ced48d5d (326 head) | ca43537d, same call | d72bf346 W1 (Order 317, separate call) | d72bf346 profiled (Order 324, separate call) |
|---|---|---|---|---|
| Frames over 100 / 250 / 500 ms | 3 / 1 / 0 | 89 / 1 / 0 | 103 / 5 / 0 | 102 / 0 / 0 |
| Sum of the frames over 100 ms | 690 ms | 12,922 ms | 16,000 ms | 14,378 ms |
| Worst frame | 408.7 ms, Tomb Front, door seal | 292.4 ms, Tomb Front, canyon entry | 299.5 ms, Tomb Front | 249.7 ms, Dig Camp |
| Link calls during the walk | 0 | 164 | 179 | 191 |
| Link calls before Enter VR | 427 | 157 | 157 | 157 |
| Enter VR allowed, page clock | 56.0 s | 24.3 s | 27.2 s | 25.3 s |
| Headset time of the walk | 40.3 s | 54.5 s | 62.8 s | 63.5 s |
| Frames | 2,304 | 2,293 | 2,395 | 2,473 |
| Median / 95th percentile frame | 16.8 / 28.5 ms | 16.8 / 56.1 ms | | |
| Frames over 50 ms | 11 | 123 | | |
| Host memory | 164 GiB | 164 GiB | 104 GiB | 336 GiB |

The two right-hand columns come from other calls on other hosts and are given because the order asks for them; only the two left-hand columns were run side by side.

## Where the long frames are on ced48d5d

All three frames over 100 ms:

| When in the session | Length | Place | What was going on |
|---|---|---|---|
| 1.3 s | 149.5 ms | Dig Camp | arrival, just after the session began |
| 11.3 s | 408.7 ms | Tomb Front | at the door (x 0, z 0.9), as the door seal opens; the page's own work in that frame was 399.5 ms; no link call |
| 40.3 s | 132.3 ms | Blade Bridge | the last frame of the walk, at the planned end; the page's own work was 8 ms |

- Top three places by frames over 100 ms: Tomb Front 1, Dig Camp 1, Blade Bridge 1. Hall of Pillars 0 (ca43537d in the same call: Hall of Pillars 27, Dig Camp 26, Tomb Front 18).
- The 408.7 ms frame: cause UNKNOWN, because no profile was recorded in this call. On ca43537d in the same call the frame at the same spot and game tick (1,911) was 234.6 ms. It is the only frame over 250 ms on ced48d5d and it is longer than the worst frame of either reference.

## The preparing card

- ced48d5d: when the test first looked (page ready, 24.7 s on the page clock) Enter VR was NOT yet allowed. It became allowed 31.3 s later, at 56.0 s on the page clock. At the press the preparing line was gone and the page said all rooms prepared (__areasPrepared true).
- ca43537d, same call: Enter VR was already allowed when the test first looked, 24.3 s on the page clock. The card still read "Preparing the tomb, 7%", and the page said rooms not prepared; the rest of that work then ran during the walk.
- Difference in the same call: 31.7 s later on the page clock. Cross-check from another call: ca43537d in the Order 325 call was allowed at 23.7 s.
- STATED by the Pillars builder (local software drawing, not a T4): 11.82 s to 27.06 s from page ready to Enter VR allowed.
- Not measured: how the percentage on the card moves during the wait. Real Quest 3: UNKNOWN; a headset's GPU links programs at a different speed, so the 31 s must not be read as a headset figure.

## Still

One both-eyes still of ced48d5d sent with the result mail: Hall of Pillars with the oil lit. Both eyes show the hall, the lit troughs and the sun door as in earlier walks.

## Tools

- tools/measure-494xa/helpers-296/walk327send.sh: the one send (the W1 send of Order 317 with the two heads of this order).
- tools/measure-494xa/helpers-296/x327.py: the reader of the figures above.
