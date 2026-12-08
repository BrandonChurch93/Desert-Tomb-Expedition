# Status 251 · The Hall torch at full hold

The new trial fixes the missing moment in the previous recording, but it does not clear the grip for play. At the lowest point the fingertips stand out on the right; the thumb still blends into the palm and leather handle on the left. The build’s ordinary desktop Use action also does not start the dip at this spot. Keep the pose and the oil interaction out of the playable build.

## What the recording shows

The [original stills, clip, trace and trial patch](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/tree/30444ceeae7e3f70e9053c85b5851fbede64377b/reports/status-250-desktop-torch-full-hold-grip) are from a separate Hall trial. They are not a recording of the current playable build. The worker reports pressing E on its own version; the lead checked the trace, viewed the original stills and tested the current build’s input separately, without replaying the walk.

| Picture | Simulation tick | What it establishes |
| --- | ---: | --- |
| 3994 · Aiming the Torch at Unlit Oil | 21 | This sample is from just before the keypress at the same tick: the torch is in carry, the oil unlit, and no dip has started. |
| 3995 · Grip at the Full Hold | 39 | Exactly 18 ticks (0.300 seconds) after ignition, at full dip weight. The oil is lit. The curled fingertips are visible, but the opposite thumb is not distinct. |
| 3996 · Back in the Carry Pose | 69 | At 0.800 seconds the dip weight is zero. The oil stays lit as the torch comes back up. |
| 3997 · Torch Dip and Recovery | — | Silent 960 × 540 H.264 trial preview, 21 encoded frames, 1.080 seconds. The exposure of the hold is verified from the simulation trace, not the movie playback rate. |

All 20 recorded simulation samples have the same walker pose, camera position, camera rotation and field of view; all report the hand asset loaded. The trace contains no finger or torch matrices. The pictures do not establish physical contact with the oil, and they do not validate a headset grip. The crossing flame shapes are a separate visual defect.

## Why the animation is not playable on the tested code

The test uses [main at the start of this check](https://github.com/BrandonChurch93/Desert-Tomb-Expedition/commit/42a234bfb7f52e9fa6f7b23733ee3e9aaee2d13c). The worker’s pose patch was applied only to an isolated copy. Its engine preimage is `d69cbc432d6b9a522d54d924fe1b3d0ceca96a3d`; its postimage is `f14bd46a295aefca3cd5aa732f857415f5f6d565`. Ordinary input, the encounter fallback and scripted actions came from main, not the worker’s interaction branch.

| Call | Actual result | Hall oil |
| --- | --- | --- |
| `interactLive(sim, liveNumbers(config))`, with no XR hand, holding a lit torch | `{action: "none", detail: "Nothing within reach"}` | Unlit → unlit |
| `DesktopEncounter.use(state)`, same point | `null` both without and with a main-hand pry bar. Ordinary Use still returned `none` with the bar. | Unlit → unlit |
| `performAction({kind: "action", action: "light_pillars_oil"})`, fresh matched state | `true` | Unlit → lit |

The player stood at `[-1.55, -3.5, -29.8]` in area `4`; yaw `1.28`, pitch `-0.79`. The fallback’s positive control returned `swing_prybar` in the gallery, as expected. In the tested Hall state neither desktop path returns `light_pillars_oil`, so the patched `interactBlockout` would **not set its dip-start tick**. The scripted action writes the oil state directly; it is not a substitute for the desktop trigger and does not call that wrapper.

## Recovery and scope of testing

The procedural hand rig was placed at the recorded camera pose without opening a browser or calling a renderer. We sampled the wrist, grip mount and torch world matrices in carry, at 0.30 seconds and at 0.80 seconds. All three changed during the hold. The largest absolute component difference between carry and recovery was exactly zero for each. That is evidence about the transforms, not the appearance of the loaded hand mesh.

The four focused suites (desktop torch, hands, sleeve and live motion) passed **22/22**. A separate audit passed **3/3** for the ordinary input path, the scripted comparison and the three recovery matrices. [Audit fixture](hall-audit.fixture.txt) · [Compact test receipt](checks.txt). To repeat the audit separately, put the fixture at `src/walk/hall-audit.test.ts` in an isolated checkout with the linked trial patch applied; run just that file with Vitest’s Node environment. The unmodified build needs no such file.

Next: restore a separately testable oil target for ordinary desktop Use; it should work with an aimed, lit torch and do nothing on a miss or an already-lit trough. Adjust the thumb silhouette independently, preserving the carry position and recovery. No runtime code, art or deployment changed in this status.

The [delivery clock receipt](clock-status.txt) records 60.48 of 72 quality hours used, with 11.52 until graphics review. This is a review interval, not a release estimate.
