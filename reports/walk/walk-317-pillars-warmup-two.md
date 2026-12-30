# Order 317: two short controllers walks in ONE cloud call, current build d72bf346 against the re-cut fix/pillars-warmup-316 5decef2d

Verdict: the re-cut raises no new WebGL warning. By every count the two walks are the same. The one figure that is worse is the single worst frame, 374.4 ms against 299.5 ms, and that frame is the last frame but one of the re-cut walk. One walk each cannot tell whether that frame is the re-cut or chance.

- new WebGL warnings with the re-cut: 0
- re-cut no worse than the current build on the same machine: no (on that one frame only; without it the answer would be "the same")

Written 6:12 PM MT, Dec 29, 2026, job 494xa, by the GPU and headset measurer. Measure only: nothing in the game was changed.
This is a software headset session on a cloud GPU (T4), not a physical Quest. Real Quest 3: UNKNOWN.
Every figure is MEASURED unless it says STATED or UNKNOWN. One call, one machine; nothing was rerun.

## What was run

- Trigger: the Pillars builder's mail of 6:03 PM MT naming the re-cut. The branch head on the remote was 5decef2dee3387a1a52574e2374f888c8d7870f9, one commit on d72bf34698a51064731fb6b3dc5000b4118686b4, changing two files: src/scene/roomWarmup.ts and src/scene/roomWarmup.test.ts.
- Builds: current build d72bf346, code hash 5426f5941a19, page assets/index-CONzhzpN.js; re-cut 5decef2d, code hash 5ff7e94960c7, page assets/index-C5K-kuoo.js. Each tree on the machine was checked file by file: 1,225 of 1,225 the same as the build made here.
- ONE call, fc-01MB27N577PYQEWK8768WXMY83, sent 6:05:08 PM, back 6:08:32 PM, limit 800 s. Tesla T4, host 104 GiB (the slow kind of host; the four walks of Mail 314 ran on a 164 GiB host, so the figures of the two calls are not to be set against each other).
- Route: controllers, Dig Camp to past the open far door of the Hall of Pillars, then a planned end on Blade Bridge at z -54.76. Order: d72bf346, then 5decef2d. Both walks: 8 of 8 steps, no set-back, no page error.

## Figures per walk

| | W1 current build d72bf346 | W2 re-cut 5decef2d |
|---|---|---|
| Walk time | 91.0 s | 91.7 s |
| Session time (Enter VR to the end) | 62.8 s | 65.4 s |
| Frames in the session | 2,395 | 2,413 |
| Median frame | 16.9 ms | 16.9 ms |
| Median page work per frame | 10.4 ms | 11.6 ms |
| Frames over 100 ms | 103 | 100 |
| Frames over 200 ms | 12 | 12 |
| Frames over 250 ms | 5 | 6 |
| Frames over 500 ms | 0 | 0 |
| Time above 100 ms, summed over the frames over 100 ms | 5,700 ms | 5,714 ms |
| Worst frame | 299.5 ms at 44.8 s, Tomb Front | 374.4 ms at 92.0 s, Blade Bridge just past the far door |
| Far-door stretch (last "pillars lit" sample to the end): worst | 289.5 ms | 374.4 ms |
| Far-door stretch: frames over 100 / 250 ms | 41 / 3 | 42 / 3 |
| Console lines with GL_INVALID_OPERATION or glBlitFramebuffer | 1 (first and last 38.8 s) | 1 (first and last 37.1 s) |
| of these, glBlitFramebuffer | 0 | 0 |
| All console warnings | 2 | 2 |

The one GL_INVALID_OPERATION line is the same in both walks and is not new: "GL_INVALID_OPERATION: glGenerateMipmap: Texture format does not support mipmap generation." The other warning in both is "THREE.WebGLRenderer: Can't change size while VR device is presenting." at the planned end. The 255 glBlitFramebuffer warnings that the 310 fix raised (Mail 314) do not appear with the re-cut.

## The one frame

- The 374.4 ms frame of the re-cut walk has 356 ms of page work and is the last frame but one of the session, 0.03 s before the last frame, at the planned end on Blade Bridge.
- The current-build walk has, in its last second, frames of 282.9 ms (0.92 s before the end, page work 269.4) and 184.6 ms (0.02 s before the end, page work 34.9).
- Without that one frame the re-cut's worst is 292.0 ms, in the Hall of Pillars at the far door.
- Whether the frame comes from the re-cut or from chance: UNKNOWN. One walk each cannot tell, and the order allows no rerun.

## At the far door

Longest frames from the first "mirrors aligned" sample to the step onto Blade Bridge:

- W1 current build: 245.5, 223.4, 261.9 ms.
- W2 re-cut: 252.4, 249.6, 292.0 ms.

No gain shows at the far door in this call. No frame over 500 ms came on either build, so the call cannot show the re-cut removing a far-door freeze.

## Files

- Result (git-ignored): out/work/494xa/gpu/gpu-fx-ctrl-317-pillars-two.json
- Tools: tools/measure-494xa/helpers-296/walk317send.sh (the one call), x314.py (figures per walk and console lines), x317.py (frames over 200 ms and the frames at the far door and at the end).

No paid sound, nothing published, nothing to main.
