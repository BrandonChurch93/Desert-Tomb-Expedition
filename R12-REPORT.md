# R12 — Desktop-Only Forearm Sleeve Continuation During Deep Crate Reach

## Scope & Preserved Baselines
- Preserved unchanged: `agent/hands-r11-crate-grasp` (`f14bfaf02001b66e1d04e6a736b21cfa1e1a6d03`) and `agent/hands-r11-crate-grasp-proofs` (`8c640a378fcb68f5f93b75b90080de38dddadbcc`), plus R10/R9/R8.
- New branch: `agent/hands-r12-forearm-cuff` (cut from R11, merged `origin/main` cleanly).
- Unchanged: film runner, gameplay triggers, sounds, global exposure, GLB assets, and `kit/04-LOOK.md` / `T-A` / `T-B` targets.
- Render budget used: 2 of 2 render processes.

## Localized Change (`src/hands/loader.ts`, `src/core/engine.ts`)
- Measured `explorer_cuff_canvas_left` and `explorer_cuff_canvas_right` rear rim geometry directly from `public/assets/hands/hand_left.glb` and `hand_right.glb`: `z = 0.080..0.220 m`, rear center `(±0.0185, -0.002, 0.2156)`, `rAvg = 0.0479 m` (`rMin = 0.0366 m`, `rMax = 0.0601 m`).
- Added procedural desktop-only forearm sleeve continuation mesh `explorer_forearm_continuation_${side}` inside `loadMpfbHandModel()` (`src/hands/loader.ts`) sharing `pbr.canvasCuffMaterial`, with `visible = false` by default:
  - Starts tucked inside the cuff (`z = 0.175 m`, `r = 0.049 m`) and extends smoothly to `z = 0.96 m` (`r = 0.072 m`) with subtle cloth-fold ripples, UV range restricted to `v = [0.34, 0.92]` (avoiding repeating cuff-hem bands), and a closed rear cap at `z = 0.96 m`.
- Wired `setDesktopForearmContinuationVisible()` in `src/core/engine.ts`:
  - Enabled only during active desktop live/autopilot grasp and carry inside `syncDesktopHeldHands()`.
  - Explicitly forced `false` in `unmountToolsFromHands()`, when no tool is held, and on early-return guards for `capture`, presenting `XR`, `performerClip`, `inSession`, `readingTestCamera`, and `customCamera`.

## R11 Unchanged vs R12 Comparison (Unmarked Native 24 fps, 1280×720)
- **Torch deep reach, close, and lift (`02_torch_reach_open.png`, `03_torch_close_contact.png`, `04_torch_lift_mid.png`, `r12_live_grasp.mp4`)**:
  - Unchanged R11 showed the open rear cuff rim terminating mid-frame above the bottom viewport edge.
  - R12 continues the weathered canvas sleeve cleanly off the bottom viewport edge throughout reach, close, and lift while preserving exact finger-to-shaft contact: `0.0000 m` torch drift across 9 reach/close frames, `0.0200 m` mount-to-torch at close (`0.0 mm` contact error), `0.0000 m` mount snap on lift.
- **Prybar deep reach, recovery (`Q` drop + `E` ground re-pickup), and ordinary carry (`06_prybar_close_contact.png`, `07_both_carried_at_crate.png`, `08_both_carried_horizon.png`, `09_after_Q_drop.png`, `10_repickup_ground_close.png`, `11_repickup_carried.png`)**:
  - Prybar close contact remains `0.0000 m` at both crate and ground re-pickup; drop (`Q`) cleanly restores `hands-tools` and hides the right hand while the left hand continues carrying the lit torch (`0.0200 m`).
  - Ordinary carry (`08_both_carried_horizon.png`) is visually unchanged and clean.
- **Freely turning away (`r12_look_away_control.mp4`, `look_away_01_turning.png`, `look_away_02_carried_away.png`)**:
  - Sweeping `+75°` yaw and `+47.7°` pitch mid-grasp produces `maxGazeDeviationDeg = 0.000°` (`forcedGazeDetected = false`).
- **Capture, XR, and performer separation**:
  - Live browser check: `captureModeHandsVisible = false`, `captureModeTorchParent = "hands-tools"`.
  - Unit tests (`npx vitest run src/core/desktop-held-tools.test.ts`: 5/5 passing; `npx tsc --noEmit`: 0 errors) verify `explorer_forearm_continuation_left/right` remains `visible = false` in `capture`, presenting `XR`, and `performerClip`, and turns `false` on drop.

## Preserved Failure & Honest Remaining Caveat
- **Preserved Render #1 failure (`attempt1_failed/02_torch_reach_open.png`, `attempt1_failed/06_prybar_close_contact.png`)**: initial `z = 0.195..0.72 m` cylinder with `v * 2.2` UVs stopped slightly short of the bottom frame edge in `02`, repeated cuff-hem stripes along the arm, and left a visible crescent gap at the cuff rim in `06`.
- **Remaining minor defect in Render #2 (`06_prybar_close_contact.png`)**: extending to `z = 0.96 m` and restricting UVs to `v = [0.34, 0.92]` fixed the frame-exit truncation and UV banding completely, and closed the torch-side join cleanly; however, on the right-hand prybar deep reach (`06_prybar_close_contact.png`), a small ~4 mm crescent sliver of straw remains visible right inside the single-sided sculpted rear flare (`rMax = 0.0601 m`) of `explorer_cuff_canvas_right`. Because both render processes (2/2) are used, this is reported honestly rather than hidden.
