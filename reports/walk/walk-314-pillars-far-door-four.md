# Order 314: four short controllers walks in ONE cloud call, current build d72bf346 against fix/pillars-mirror-frame-310 eab5f7e4

Verdict: the fix is not better and it raises a new WebGL error. No far-door freeze came on either build in this call, so the call cannot show the fix removing it.

- far-door freeze with the fix: same
- fix no worse than the current build on the same machine: no (for the new WebGL error; by frames alone the two builds are the same)

Written 5:12 PM MT, Dec 29, 2026, job 494xa, by the GPU and headset measurer. Measure only: nothing in the game was changed.
This is a software headset session on a cloud GPU (T4), not a physical Quest. Real Quest 3: UNKNOWN.
Every figure is MEASURED unless it says STATED or UNKNOWN. One call, one machine; nothing was rerun.

## What was run

- Lead Order 314 (about 5:00 PM MT), which replaced the Pillars builder's request for 3 + 3 walks: one call, four short controllers walks, in the order current build, fix, fix, current build.
- Current build `d72bf34698a51064731fb6b3dc5000b4118686b4` (join/candidate-175-batch; code hash `5426f5941a19`, page code `assets/index-CONzhzpN.js`).
- Fix `eab5f7e4ffba29e543d1bc6817a85490ea6ce3be` (fix/pillars-mirror-frame-310; one commit on d72bf346, `src/scene/roomWarmup.ts` and its test; built 4:55 PM, exit 0, code hash `80dd8d17e23c`, page code `assets/index-B9u7WqgT.js`).
- Each tree was laid on the image's own files before its walk and checked: 1,225 of 1,225 files identical to the build, four times out of four.
- Call `fc-01MB246944QT5QYX2YN11TCTT6`, sent 5:04:35 PM, back 5:10:38 PM. Limit 1,500 s for the call, 400 s a walk. Machine asked: T4. Host memory 164 GiB (172,173,888 kB).
- Drive: the drive of Mails 305 and 312 (`make-places-296.mjs`) in the new mode `pill310`: unchanged from the Dig Camp to the step through the open far door of the Hall of Pillars (z -55), then 2 s more of frames, then a planned end. Controllers, 1280x720. Each walk has a new browser profile; walks 2 to 4 also get an empty folder for the graphics driver's shader cache.
- Every walk: 8 of 8 steps, ended as planned at z -54.76 in the Blade Bridge room, 0 set-backs, 0 page errors.

## Figures

| | 1. d72bf346 | 2. eab5f7e4 | 3. eab5f7e4 | 4. d72bf346 |
|---|---|---|---|---|
| Walk seconds | 81.9 | 86.4 | 78.5 | 83.7 |
| Enter VR allowed after | 24.7 s | 24.4 s | 23.6 s | 23.7 s |
| Session frames | 2,304 | 2,392 | 2,298 | 2,370 |
| Median frame | 16.9 ms | 16.9 ms | 16.9 ms | 16.9 ms |
| Median page work per frame | 9.4 ms | 11.1 ms | 9.8 ms | 10.2 ms |
| Frames over 100 / 250 / 500 ms | 97 / 2 / 0 | 103 / 5 / 0 | 82 / 2 / 0 | 99 / 1 / 0 |
| Frames over 200 ms | 9 | 8 | 9 | 9 |
| Sum of the frames over 200 ms | 2,129 ms | 2,052 ms | 2,108 ms | 2,074 ms |
| Worst frame overall | 286.7 ms, Tomb Front | 282.9 ms, Tomb Front | 301.6 ms, Hall of Pillars at the far door | 264.9 ms, Tomb Front |
| Worst frame from oil lit to the end | 262.6 ms, just through the door (z -54.76) | 265.8 ms, at the door (z -53.42) | 301.6 ms, at the door (z -53.33) | 226.8 ms, by the last mirror (z -44.68) |
| Frames over 250 ms from oil lit to the end | 1 | 1 | 1 | 0 |
| Console warnings | 2 | 258 | 258 | 2 |

"From oil lit to the end" is the stretch from the last sample in the state `pillars_lit` to the end of the walk: the four mirrors are aligned, the far door opens, the wearer walks through it. The place of a frame is that of the page's last sample before it.

## What it says

- The far-door freeze of earlier calls (843.5 ms on 8e0b7a3f, 800.4 ms on 1f85c45f, both controllers, separate calls) came in no walk here, on either build. It comes and goes between calls; this call had none, so it cannot show the fix removing it.
- By frames the two builds are the same on this machine: the same median, 8 or 9 frames over 200 ms in every walk, no frame over 302 ms. The count over 250 ms (2, 5, 2, 1) moves with frames that sit just under or just over that line.
- New with the fix, on both fix walks and on neither current-build walk: 255 console warnings `GL_INVALID_OPERATION: glBlitFramebuffer: Attempt to blit from a multisampled framebuffer and the bounds or format of the color buffer don't match with the draw framebuffer.`, first at 25.0 s and 24.2 s (when the headset session starts), last at 68.5 s and 68.6 s, where the browser writes `WebGL: too many errors, no more errors will be reported to the console for this context.` Whether the error goes on after that: UNKNOWN (the browser no longer reports it).
- The other two warnings are on all four walks (one `glGenerateMipmap` line, one `Can't change size while VR device is presenting`).
- Whether the new error shows on a real Quest 3: UNKNOWN.

## Tools

- `tools/measure-494xa/job_run.py`: `DTE_MORE_TREES=<name>;<name>;...` runs the same drive once more for each named build on the same machine; `DTE_WALK_CAP` caps each walk.
- `tools/measure-494xa/make-places-296.mjs`: mode `pill310` (the output of mode `main301` is unchanged, byte for byte).
- `tools/measure-494xa/helpers-296/walk314send.sh` (the one call; it refuses a second send) and `x314.py` (the figures above).

No paid sound, nothing published, nothing to main.
