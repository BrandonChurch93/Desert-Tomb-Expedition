# Order 312: two headset walks on join/candidate-175-batch @ d72bf346 (Orders 300 and 302 reverted, 303 kept), set against A fb7a3ed1

Verdict: controllers are no worse than A (2 / 0 / 0 against 3 / 0 / 0). Hands are worse than A by the figures (12 / 1 / 0 against 2 / 0 / 0), but that call ran on a slower cloud machine, so it is not a fair pair and cannot say that the build is worse.

Written 4:27 PM MT, Dec 29, 2026, job 494xa, by the GPU and headset measurer. Measure only: nothing in the game was changed.
This is a software headset session on a cloud GPU (T4), not a physical Quest. Real Quest 3: UNKNOWN.
Every figure is MEASURED unless it says STATED or UNKNOWN. One call per walk; no walk was rerun.

## What was run

- Head `d72bf34698a51064731fb6b3dc5000b4118686b4`, named by the Joiner's mail of 4:10 PM MT and by the Lead's GO of 4:14 PM (the walks were already sent; no second run). No Order 307 on it.
- Against A (`fb7a3ed1`) it differs in `src/walk/live-step.ts`, `src/walk/session-input.ts` and two test files: 28 lines added, 4 removed (Order 303).
- Build exit 0, code hash `5426f5941a19`, 1,225 of 1,225 files identical to the build tree, page code `assets/index-CONzhzpN.js`.
- Drive: the same as Mail 305 (`make-places-296.mjs`, mode `main301`). Limit 900 s per call. Machine asked: T4.
- Controllers: call `fc-01MB2171KXWSMKYC87C20PVS0Q`, sent 4:12:34 PM, back 4:15:53 PM.
- Hands only: call `fc-01MB217W71JHZJ5YHBWHH32F5B`, sent 4:13:01 PM, back 4:26:17 PM.

## Figures

| | A controllers (fb7a3ed1) | d72bf346 controllers | A hands (fb7a3ed1) | d72bf346 hands |
|---|---|---|---|---|
| Places reached | 25 of 25 | 25 of 25 | 25 of 25 | 25 of 25 |
| Total seconds | 192.0 | 190.1 | 559.9 | 769.0 |
| Enter VR allowed after | 24.0 s | 23.7 s | 26.3 s | 29.4 s |
| Set-backs / page errors | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 |
| Median frame | 16.8 ms | 16.9 ms | 16.0 ms | 17.2 ms |
| 95th frame | 61.4 ms | 57.7 ms | 82.3 ms | 103.9 ms |
| Frames over 250 / 500 / 1000 ms | 3 / 0 / 0 | 2 / 0 / 0 | 2 / 0 / 0 | 12 / 1 / 0 |
| Way in: frames over 250 ms | 2 | 1 | 1 | 11 |
| Way in: worst frame | 260.7 ms, Tomb Front | 273.7 ms, Tomb Front (door seal) | 255.7 ms, Dig Camp | 314.3 ms, Dig Camp |
| Escape: frames over 250 ms | 1 | 1 | 1 | 1 |
| Escape: worst frame | 336.2 ms, Dig Camp, last frame (4.6 ms page work) | 306.6 ms, Dig Camp, last frame (5.2 ms page work) | 404.2 ms, Dig Camp, last frame (5.3 ms page work) | 511.2 ms, Dig Camp, last frame (6.8 ms page work) |
| Host memory of the cloud machine | 164 GiB | 336 GiB | 164 GiB | 104 GiB |

Frames over 250 ms on d72bf346, per place:
- Controllers: way in Tomb Front 1 (273.7); escape Dig Camp 1 (306.6, last frame). Every other place 0. Worst per place on the way in: Hall of Pillars 230.7, Blade Bridge 235.8, Gallery 166.7 ms. On the escape: Blade Bridge 159.1, Entry Ramp 73.8, Tomb Front 80.2 ms. No cluster.
- Hands: way in Dig Camp 7 (253.8 to 314.3), Tomb Front 3 (257.3, 278.9, 294.6), Blade Bridge 1 (307.6 while crossing); escape Dig Camp 1 (511.2, last frame). Every other place 0. Worst per place on the way in: Entry Ramp 225.2, Hall of Pillars 182.9, Gallery 233.6 ms. On the escape: Blade Bridge 207.4, Entry Ramp 154.0, Tomb Front 165.6 ms. No cluster, no frame over 1 s.

## Why the hands call is not a fair pair

The hands call landed on a cloud machine with 104 GiB of host memory. The only other walk of Orders 296 to 312 on such a machine, the hands walk of 6c7a265c, shows the same slow shape; the two hands calls on 164 GiB machines do not.

| Hands walk | Host memory | Total s | Seconds of game time | Median page work per frame | Frames over 100 ms | over 200 ms | over 250 ms |
|---|---|---|---|---|---|---|---|
| A fb7a3ed1 | 164 GiB | 559.9 | 380.0 | 10.5 ms | 193 | 10 | 2 |
| 1f85c45f | 164 GiB | 574.7 | 374.8 | 11.2 ms | 187 | 9 | 2 |
| 6c7a265c | 104 GiB | 820.5 | 371.8 | 15.9 ms | 1,566 | 27 | 10 |
| d72bf346 | 104 GiB | 769.0 | 375.5 | 13.6 ms | 1,388 | 23 | 12 |

- The median page work per frame is 30 % above A's (13.6 against 10.5 ms): the machines differ.
- The same build walked with controllers on another machine shows 2 / 0 / 0.
- STATED (my reading): the extra hands frames of 250 to 314 ms are frames that sit at 200 to 250 ms on the faster machines and cross the line on the slower one. Whether the build itself adds any: UNKNOWN from this call. Not rerun (the order says no rerun).

## Picture

- Against A: Hall of Pillars stills 0.00 % mean pixel change (every view, both walks). Kings and wall part of the Gallery still: 0.50 % (controllers), 0.12 % (hands).
- No king reads dark with 16 of 16 wall torches lit, seen by eye. One far-wall king reads duller, olive-gold with a dark headpiece, still lit, as on every head walked today.

## Other

- Loads: 797 files, 110,137,454 bytes in both walks. Console: 0 errors, 2 warnings each. Failed requests: UNKNOWN (the tool counts finished loads).
- Machine: Tesla T4, driver 620.70.10, 15,360 MiB, both calls.
- Stills mailed, 2 in total, controllers, both eyes, 1280x720: `312-d72bf346-controllers-hall-of-pillars-oil-lit-both-eyes.png` (sha256 6c8c60f1fb3680fb...), `312-d72bf346-controllers-gallery-kings-torches-lit-both-eyes.png` (sha256 714cfef89f994951...).
- Results on the measurer's sandbox (not pushed): `out/work/494xa/gpu/gpu-fx-<ctrl|hand>-296-main301-cand72.json`.

No paid sound, nothing published, nothing pushed to main. No real Quest was used.
