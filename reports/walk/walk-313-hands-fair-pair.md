# Order 313: the hands walk of A fb7a3ed1 and of d72bf346 inside ONE cloud call (one machine)

Verdict: no worse than A on the same machine: YES. Both builds give 2 / 0 / 0 frames over 250 / 500 / 1000 ms, in the same two places.

Written 5:05 PM MT, Dec 29, 2026, job 494xa, by the GPU and headset measurer. Measure only: nothing in the game was changed.
This is a software headset session on a cloud GPU (T4), not a physical Quest. Real Quest 3: UNKNOWN.
Every figure is MEASURED unless it says STATED or UNKNOWN. One pair, one call; nothing was rerun.

## What was run

- Lead Order 313 (4:32 PM MT): the hands walk of Mail 312 once more as a fair pair, both builds inside one call, A first.
- A = `fb7a3ed159a0553fc7004177803a4f604434c53a` (code hash `d808f2815dcd`, page code `assets/index-C_9tM-hH.js`), then `d72bf34698a51064731fb6b3dc5000b4118686b4` (code hash `5426f5941a19`, page code `assets/index-CONzhzpN.js`). Both builds are the ones of Mails 305 and 312, not rebuilt. Each tree was laid on the image's own files and checked: 1,225 of 1,225 files identical to the build, for both.
- Call `fc-01MB22H8ST5RQ6W37VHDBJRDAB`, sent 4:35:38 PM, back 5:02:01 PM. Limit 2,400 s for the whole call. Machine asked: T4. Host memory 164 GiB (172,173,892 kB), the same kind as A's hands call of Mail 305.
- Drive: the same as Mails 305 and 312 (`make-places-296.mjs`, mode `main301`), tracked hands only, 1280x720. Each walk has a new browser profile; the second walk also gets an empty folder for the graphics driver's shader cache.

## Figures

| | A fb7a3ed1 (walk 1) | d72bf346 (walk 2) |
|---|---|---|
| Places reached | 25 of 25 | 25 of 25 |
| Total seconds | 538.2 | 555.7 |
| Enter VR allowed after | 23.5 s | 24.0 s |
| Set-backs / page errors | 0 / 0 | 0 / 0 |
| Session frames | 20,944 | 21,355 |
| Median frame | 15.8 ms | 16.0 ms |
| 95th percentile frame | 82.7 ms | 83.6 ms |
| Median page work per frame | 10.1 ms | 10.5 ms |
| Frames over 100 ms | 172 | 192 |
| Frames over 250 / 500 / 1000 ms | 2 / 0 / 0 | 2 / 0 / 0 |
| Way in: frames over 250 ms | 1, Dig Camp on arrival, 252.6 ms | 1, Dig Camp on arrival, 255.1 ms |
| Escape: frames over 250 ms | 1, Dig Camp, the session's last frame, 400.2 ms (6.6 ms page work) | 1, Dig Camp, the session's last frame, 409.2 ms (6.1 ms page work) |
| Escape worst: Blade Bridge / Entry Ramp / Tomb Front | 161.1 / 120.5 / 112.9 ms | 172.7 / 119.8 / 122.8 ms |
| Console | 0 errors, 2 warnings | 0 errors, 2 warnings |

## What it says

- On one machine the two builds are alike: the same count, the same two places, worst frames 2.5 and 9.0 ms apart.
- The 12 / 1 / 0 of Mail 312 hands (call `fc-01MB217W71JHZJ5YHBWHH32F5B`, host memory 104 GiB, median page work 13.6 ms, 1,388 frames over 100 ms) was the slower machine and not the build: d72bf346 gives 2 / 0 / 0 here.
- STATED: d72bf346 ran second, in a machine the first walk had warmed. It is 3 % slower in time and 4 % in page work per frame. That is inside what one build shows between two calls on this kind of machine (A: 559.9 s and 10.5 ms in Mail 305, 538.2 s and 10.1 ms here), so I do not read it as a difference of the builds.
- No escape cluster and no frame over 1 s on either build.

## What is missing

- Picture: the stills of the second walk did not come back. My tool returned only that walk's end pictures, so there is no new picture figure for this pair. The picture figures of Mail 312 (Hall of Pillars stills 0.00 % changed against A, kings and wall 0.12 %, no king dark) are from separate calls and still stand.
- Real Quest 3: UNKNOWN.

## Tools

- `tools/measure-494xa/job_run.py`: the record of a later walk in the same call is now read for tracked hands too (`run-hand.json`), and only if it was written after that walk began; `DTE_THIRD_PICS=1` asks for the later walk's pictures.
- `tools/measure-494xa/helpers-296/walk313send.sh` (the one call; it refuses a second send) and `x313.py` (splits the result, host memory, page work, frames over 100 ms).

No paid sound, nothing published, nothing to main.
