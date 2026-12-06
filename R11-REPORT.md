# R11 — Crate Finger/Shaft Contact, Film Camera Trace & Look-Away Control

## Verified Inputs (In-Place SHA-256 Check)
- `origin/main`: `ede719fe9b587286b60de38bc10b2735dd942876` (`ede719fe`)
- `config/showcase.json`: `3cb6d3a78abf70d2d363d69993e79aee499a359dd4b2a828a8473fe72c5ee6d1`
- `T-A` (`references/approved/Desert Tomb Expedition - DS T1 - 2720x1530.png`): `5a2ac249fc2d60682c2ab25777758d61dae9f1a808847c21b5e91b14adcb8755`
- `T-B` (`references/approved/Desert Tomb Expedition - DS P1 - 2720x1530.png`): `bb84647b2bf8ec40e45fdb97fce93c5dd73c9584d08b659c163624103da09df0`
- `kit/04-LOOK.md`: `5c907eba7d0c23d9d2979b288846eebf551dc34a8332a8c7661dd5395cc8c96d`
- `kit/sheets/hands.md`: read in full.
- Preserved prior branches untouched: `agent/hands-r10-desktop-held-tools` (`d26fa353`), `agent/hands-r10-desktop-held-tools-proofs` (`8e0287ad`), R9 (`2dfcd0f6`), R8 (`6af3b280`).

## Step 1 — Film Runner Camera Trace (Verdict: Route & Film-Camera Gap)
- **Planned shot in `cut/cut-list.json`**: `m1-s2` (`unit: hands`, `picture: T-A`, `bars: 2`, `4.0–8.0 s`) — "Performer steps to open crate and lifts torch into left hand"; `m1-s3` (`T-B`, `8.0–12.0 s`) follows.
- **No full-film runner exists in the repository**: inspected `package.json` and `tools/`; no script renders `cut/cut-list.json` `m1-s2`.
- **Existing camp film shot (`FILM_SHOTS.S01`, `src/capture/filmShots.ts:103-117`)**: wide establishing camera `[24.5, 0.15, 56.118] -> [23.8, 0.1, 55.2]` looking at `[21.6, -1.05, 52.8]`, `vfov = 50°`. Exported unmarked still `film_S01_wide_camera.png` confirms it frames the tent, crate, and table from afar with no first-person hands — it is NOT the `m1-s2` hand-take shot.
- **Autopilot eye (`WalkSimulation`, `src/walk/simulation.ts`)**: locks `walker.pitch = -0.10 rad (-5.73°)`; crate is outside frustum (`0/120` frames).
- **Diagnostic clip separated**: `camp-motion` (`src/perform/performer.ts:574`) is explicitly a diagnostic performer clip, not the film runner or live player camera, and is excluded from the live reads below.

## Step 2 — Localized Finger-to-Shaft Crate Grasp (`src/core/engine.ts`)
Implemented a localized 3-phase desktop grasp (`reach -> close -> lift`) in `src/core/engine.ts` for both hands (`torch` left, `prybar` right), keeping free look completely untouched and leaving `capture` mode, presenting XR, and session rigs isolated:
- **Snapshot resting pose**: `lastRestingToolPoses` records each resting tool's world position/quaternion before pickup; `blockout.syncTools()` runs before `syncDesktopHeldHands()` in `syncBlockoutVisuals()` so resting props remain visible and stationary during `reach` and `close`.
- **Phase 1 — `reach` (`0.00–0.24 s`)**: hand opens (`relaxed` grip) and moves from the shoulder-side carry pose directly onto the resting prop's shaft pose (`0.0 mm` prop drift). Shoulder-side shaft-roll selection (`0` vs `Math.PI`) keeps the wrist cuff oriented back toward the player's shoulder.
- **Phase 2 — `close` (`0.24–0.38 s`)**: fingers close (`torch` / `prybar` grip) directly around the stationary resting shaft in the crate (`0.0 mm` prop drift; `0.020 m` exact `restMountPos` offset for torch, `0.000 m` for prybar).
- **Phase 3 — `lift` (`0.38–0.72 s`)**: prop mounts into `handRig.toolMount` at `0.0 mm` snap and lifts smoothly as one locked unit into the carried pose.

## Controls & Comparisons
- **R11 Localized Grasp (`r11_live_grasp.mp4`, native 24 fps, 1280×720, unmarked)**:
  - Torch pickup: `reach -> close -> lift` across 9 reach/close frames; `maxTorchDriftDuringReachCloseM = 0.0000 m`; `minLeftMountToTorchDuringCloseM = 0.0200 m` (exact `restMountPos` length); `mountSnapM = 0.0000 m`.
  - Prybar pickup (right hand while left hand carries lit torch): `minRightMountToPrybarDuringCloseM = 0.0000 m`; stationary in crate during crate reach/close (`[21.9998, -0.955, 54.4544]`).
  - Drop (`Q`) + Ground Re-pickup (`E`): drops prybar cleanly to ground (`hands-tools`, `[22.0902, -1.12, 54.5128]`), hides right hand while left hand keeps lit torch (`0.020 m` lock); `E` re-picks prybar from ground with a fresh `reach -> close -> lift` (`rightMountToPrybarM = 0.0000 m` at close and carried).
- **Explicit Look-Away Control (`r11_look_away_control.mp4`, native 24 fps, 1280×720, unmarked)**:
  - Player triggers torch pickup at frame 6 while sweeping free look `+75°` yaw (`52.62° -> 127.62°`) and `+47.7°` pitch (`-52.71° -> -5.00°`).
  - `maxGazeDeviationDeg = 0.000°`, `forcedGazeDetected = false`; grasp completes and carries smoothly without pulling the camera.
- **Preserved R10 Attach-on-Lift Control & Bad Comparison**:
  - R10 attach-on-lift control remains intact on `agent/hands-r10-desktop-held-tools` (`d26fa353`, proofs `8e0287ad`, `live_r10_vs_main.mp4`).
  - Separated bad comparison remains intact on `agent/hands-r10-desktop-held-tools-proofs` (`8e0287ad`, `trial2_detached_bad.mp4` — detached prop/hand drift failure).
- **Capture & XR Separation**:
  - Verified in live browser (`captureModeHandsVisible = false`, `captureModeTorchParent = "hands-tools"`) and unit tests (`npx vitest run src/core/desktop-held-tools.test.ts`: 4/4 passing; `npx tsc --noEmit`: 0 errors).

## Honest Caveat Observed in Visual Inspection
- Because the desktop hand rig has only a short wrist cuff (~24 cm) with no forearm/elbow mesh extending to the body, during deep reach into the crate (`02_torch_reach_open.png`, `03_torch_close_contact.png`, `04_torch_lift_mid.png`, `06_prybar_close_contact.png`) the open rear edge of the wrist cuff is visible near the bottom of the frame. No mesh geometry was altered in R11 to keep the change localized.

## Proof Artifacts on `agent/hands-r11-crate-grasp-proofs`
- `R11-REPORT.md`
- `r11-summary.json`
- `capture-r11.mjs`
- `r11_live_grasp.mp4` (native 24 fps, 1280×720, unmarked)
- `r11_look_away_control.mp4` (native 24 fps, 1280×720, unmarked)
- Unmarked stills: `01_pre_pickup_crate.png`, `02_torch_reach_open.png`, `03_torch_close_contact.png`, `04_torch_lift_mid.png`, `05_torch_carried.png`, `06_prybar_close_contact.png`, `07_both_carried_at_crate.png`, `08_both_carried_horizon.png`, `09_after_Q_drop.png`, `10_repickup_ground_close.png`, `11_repickup_carried.png`, `look_away_01_turning.png`, `look_away_02_turned_away.png`, `film_S01_wide_camera.png`.
