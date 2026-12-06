# Burial R17: Recorded Film/Autopilot Gaze Reveal Geometry Check

Date: 2026-12-06  
Branch: `agent/burial-r9-drag-look-isolation`  
Scope: Focused geometry check sampling the existing recorded film/autopilot gaze (`Engine.applyAutopilotBurialGaze`, `src/core/engine.ts:592-650`) tick-by-tick (`60 Hz`, `film.fps = 30`, `captureFovDegrees = 70` -> `vfov = 43.00°` at 16:9) against the real sarcophagus lid, resting burial mask, sarcophagus rim, and `mummy.glb` wrapped forehead. R16 (`playerEyeCheck.ts`) preserved untouched; zero renders, zero engine/route/control/settings changes.

## Answer: Does a Viewer of the Recorded Expedition See the Revealed Wrapping?

**Yes — immediately on the mask-lift tick, near the center of the 16:9 viewport, for `20` simulation ticks (`0.333 s`, `10` film frames at `30 fps`) before escape-heading gaze recovery turns it out of the frustum.**

## Measured Visibility Metrics (`sampleRecordedFilmGazeReveal`, `seed = 1922`)

- **First visible tick / film frame**: `tick = 20991`, `t = 349.850 s`, `filmFrame = 10496` (the exact tick `maskLifted` transitions `false -> true`).
- **Last visible tick / film frame**: `tick = 21010`, `filmFrame = 10505`.
- **Visible duration**: **`20 ticks` (`0.333 s`, `10` film frames @ `30 fps`)**.
- **Peak unobstructed coverage** (at `tick = 20991`, `filmFrame = 10496`): **`52 / 53` (`98.1%`)** strided wrapped-forehead vertices unobstructed.
- **Peak on-screen extent** (at `tick = 20991`, `70°` HFOV / `43.00°` VFOV, 16:9):
  - Width: **`11.82%`** of viewport (`151 px` at `1280x720`)
  - Height: **`14.01%`** of viewport (`101 px` at `1280x720`)
  - Bounding-box area: **`1.66%`** of viewport
  - Center NDC: `(+0.126, -0.127)` (near frame center)
- **What obscures it before lift**: `burial_sarcophagus_lid` (during lid slide), then the resting gold burial mask (`burial_mask_gold`, `burial_mask_carnelian`, `burial_mask_lapis`, `burial_mask_turquoise`), plus `1/53` edge grazing on `burial_sarcophagus_box`.
- **Why visibility ends**: `gaze_recovery_turned_out_of_frustum` — `applyAutopilotBurialGaze` immediately enters its escape-recovery branch (`src/core/engine.ts:635`) on `maskLifted === true`, turning yaw at `95 deg/s` and pitch at `60 deg/s` toward `[0, -3.5, -107.375]`.
- **Naturally derived torch state preserved**: `burialOilLit = true`, `torchLit = true`, `torchLocation = 'rides_at'`, `carriedTorchActive = false`.

## Film-Side Code Status & Optional Smallest Adjustment (Not Applied)

- Because the existing filmed gaze already shows the revealed forehead wrapping cleanly (`52/53` unobstructed samples, `151x101 px` at `1280x720`), **no change was made** to `src/core/engine.ts`, player controls, route, sound, prompt, references (`kit/04-LOOK.md`, `kit/sheets/burial.md`), or settings.
- **Optional smallest film-side adjustment (proposal only, if `0.333 s` is deemed too brief for a viewer)**: add a ~`0.45–0.50 s` post-lift hold timer inside `Engine.applyAutopilotBurialGaze` (`src/core/engine.ts:635`, autopilot/film-only, never called in live/XR) before starting the `95 deg/s` escape-heading recovery. That extends reveal visibility from `0.33 s` to `~0.80 s` inside the existing `wait 1 s` beat after `lift_mask` with zero impact on route timing, player controls, or live mode.
