# R10 Report: Desktop Held-Tool Visibility & Continuity From Real Live and Full-Film Eyes

## Branch & Verification Summary
- **Code branch:** `agent/hands-r10-desktop-held-tools` @ `d26fa353ae12d883faebb5d36d4687b940c0769b` (merged cleanly with `origin/main` @ `ede719fe`; baseline capture `orig` taken on `origin/main` @ `c9dd9c93444149ac04be20f5144019e816439402`)
- **Proof branch:** `agent/hands-r10-desktop-held-tools-proofs` (orphan branch; commit SHA reported in delivery message)
- **Preserved branches (untouched):**
  - R9 code: `agent/hands-r9-production-path` @ `2dfcd0f63a057e93b0e3999fbdc60c48af8255a7` (proofs `agent/hands-r9-production-path-proofs` @ `dc214b06d009ee3190fc373bfeaa53339349ff67`)
  - R8 code: `agent/hands-r8-integration` @ `6af3b280a9691f1f9e0c05788a09d80fe0e4d005` (proofs `8f2ac7df8fca58c661359cea0a635eed39da261d`)
- **In-place reference SHA-256 checks (verified before use):**
  - `T-A.png`: `5a2ac249fc2d60682c2ab25777758d61dae9f1a808847c21b5e91b14adcb8755`
  - `kit/04-LOOK.md`: `5c907eba7d0c23d9d2979b288846eebf551dc34a8332a8c7661dd5395cc8c96d`
- **Automated tests:** `npx tsc --noEmit` (0 errors); `npx vitest run src/core/desktop-held-tools.test.ts src/hands/hands.test.ts src/walk/` — **7 test files, 102/102 tests passed** (including 5 new R10 regression tests in `src/core/desktop-held-tools.test.ts`).

## Two Production Eyes Tested
Both eyes ran against the exact same crate (`camp_crate` at `[22.40, -0.935, 54.39]`), lighting, seed (`1922`), rough tier, and timing (`24 fps` uncut MP4 + unmarked keyframe stills):

1. **Eye A — Live desktop player (`/?mode=live&tier=rough&seed=1922`):**
   - Driven by real desktop inputs (`stepBlockoutLive` in `src/walk/live-step.ts` via `src/main.ts` + `Engine.interactBlockout()` on `E` at `f60` + `Engine.dropHeldBlockout()` on `Q` after `f131`).
   - Approaches the crate, looks down directly at the crate (`minPitchDeg = -52.71°`), presses `E` to pick up the torch, holds at the crate, looks up (`-2.91°`), walks forward carrying the torch, then presses `Q` to drop it.
2. **Eye B — Normal full-expedition autopilot / film director (`/?mode=autopilot&tier=rough&seed=1922`):**
   - Driven by unmodified `WalkSimulation` (`stepBlockoutAutopilot` / `buildFullRouteScript` in `src/walk/simulation.ts`), starting at `tick 540` (leaving map table) through `tick 840` (post-crate carry walk, 120 frames @ 24 fps).
   - Note on film director (`src/capture/filmShots.ts`): the full-expedition film camera uses the autopilot walker pose (`camera.position` = walker eye, `camera.quaternion` from `walker.yaw` and `walker.pitch`).

## Eye That Never Looks at the Crate (Explicit Log)
- **Autopilot / normal full-expedition eye (`Eye B`) NEVER looks at the crate:** `everLooksAtCrate = false`, `crateVisibleFrames = 0 / 120`, `firstCrateInFrustum = null`, `minPitchDeg = -5.73°`, `maxPitchDeg = -5.73°` across every run (`orig`, `trial1`, `trial2`, `trial3`).
- **Exact source proof:** across the entire repository, only three sites ever write `walker.pitch`:
  - `src/walk/state.ts:55` (initializes `pitch: -0.10` rad = `-5.73°`)
  - `src/walk/live-step.ts:119` (desktop mouse drag look in `live` mode)
  - `src/walk/session-input.ts:95,160` (XR / session look)
  - `WalkSimulation` (`src/walk/simulation.ts`) never mutates `walker.pitch`, so the autopilot walker approaches and takes the torch at `tick ~672` (`f53–f56`) while staring straight ahead at `-5.73°` with the crate below the bottom of the frustum (`crateNdc.y = -3.13` to `-5.52`).
- **Live desktop eye (`Eye A`) DOES look directly at the crate:** `everLooksAtCrate = true`, `crateVisibleFrames = 75 / 132`, `minPitchDeg = -52.71°`, crate centered in frame (`crateNdc = [0.077, 0.067]`, `torchNdc = [0.000, 0.126]` on `f59` pre-pickup).

## Uncut Original vs Trial Comparison (Both Eyes)

### Eye A — Live Desktop Player (`132 frames @ 24 fps`, pickup `E` at `f60`, drop `Q` after `f131`)

| Metric | `orig` (`main` @ `c9dd9c93`) | `trial1` (visibility fix only) | `trial2` (REJECTED: world-to-hand torch lerp) | `trial3` (SELECTED: attached hand+torch 0.25 s rise) |
| --- | --- | --- | --- | --- |
| `everLooksAtCrate` | `true` (`75/132`, `-52.71°`) | `true` (`75/132`, `-52.71°`) | `true` (`75/132`, `-52.71°`) | `true` (`75/132`, `-52.71°`) |
| `firstHeldFrame` | `60` | `60` | `60` | `60` |
| `firstVisibleHandFrame` | `null` (never visible) | `60` | `66` | `65` |
| `firstVisibleHeldTorchFrame` | `null` (never visible) | `60` | `60` | `65` |
| Hand & torch first visible together? | N/A (both invisible) | Yes (`f60` = `f60`) | **NO — 6 frames of un-held floating torch (`f60..f65`)** | **Yes (`f65` = `f65`, locked in `toolMount`)** |
| `lostTorchFrameCount` | **`72` (`f60..f131`)** | `0` | `0` | `0` |
| `pickupTransitionJumpM` | `1.1872 m` (invisible) | `1.2695 m` (1-frame snap) | `0.0000 m` (detached float) | `1.4354 m` (off-screen start at `ndc.y = -2.72`, rises smoothly into view at `f65..f72`) |
| `Q` drop restores `ground` / `hands-tools` / hides hands | `ground` / `hands-tools` / `false` | `ground` / `hands-tools` / `false` | `ground` / `hands-tools` / `false` | `ground` / `hands-tools` / `false` |

### Eye B — Normal Full-Expedition Autopilot (`120 frames @ 24 fps`, `ticks 540..840`)

| Metric | `orig` (`main` @ `c9dd9c93`) | `trial1` (visibility fix only) | `trial2` (REJECTED: world-to-hand torch lerp) | `trial3` (SELECTED: attached hand+torch 0.25 s rise) |
| --- | --- | --- | --- | --- |
| `everLooksAtCrate` | `false` (`0/120`, `-5.73°`) | `false` (`0/120`, `-5.73°`) | `false` (`0/120`, `-5.73°`) | `false` (`0/120`, `-5.73°`) |
| `firstHeldFrame` | `56` | `56` | `53` | `53` |
| `firstVisibleHandFrame` | `null` (never visible) | `56` | `59` | `58` |
| `firstVisibleHeldTorchFrame` | `null` (never visible) | `56` | `61` | `58` |
| `lostTorchFrameCount` | **`64` (`f56..f119`)** | `0` | `0` | `0` |
| `pickupTransitionJumpM` | `0.9803 m` (invisible) | `1.6836 m` (1-frame snap) | `0.0000 m` | `1.3765 m` (off-screen below frame, rises smoothly at `f58..f65`) |

### Capture / XR / Parked-Tool Isolation (All Trials)
- `/?mode=capture` with torch forced to `other_hand`: `captureModeHandsVisible = false`, `captureModeTorchParent = "hands-tools"` across `orig`, `trial1`, `trial2`, and `trial3`.
- XR presenting (`renderer.xr.isPresenting === true`) and active `sessionRig` (`inSession === true`): guarded off at `src/core/engine.ts:489-497` and verified by unit test in `src/core/desktop-held-tools.test.ts`.
- Reviewed stills, performer wrist pose, XR, parked/dropped tools, fallbacks, and all 97 existing walk/hands tests remain unchanged.

## Failure Logged Honestly (`trial2`) & Distinction From Animated Grasp
1. **Why `orig` fails:** On `origin/main`, `syncBlockoutTools` hides any tool whose inventory location is `main_hand` or `other_hand` (`obj.visible = false`), while `explorer-hands` remains hidden (`handsRoot.visible = false`) outside `performerClip` / XR. Result: the torch vanishes completely from the moment of pickup (`72/72` held frames lost in `live`, `64/64` in `autopilot`).
2. **What `trial1` proved (smallest separable visibility fix):** Adding `syncDesktopHeldHands()` alone fixes `lostTorchFrameCount` to `0` on both eyes without touching the performer wrist pose, but on the live eye the torch snaps in 1 frame (`1.27 m`) directly from the crate into full-height carry pose (`f59 -> f60`).
3. **Why `trial2` failed (recorded in proofs):** Lerping the torch in world space from the crate to `left.toolMount` over `0.35 s` eliminated the numeric `f59 -> f60` world-position jump (`0.0000 m`), **but visual inspection of mid-lift frame `trial2/live_04b_mid_lift_f64.png` caught a severe visual defect:** the torch floated in mid-air without a hand holding it for 6 frames (`f60..f65`) until the left hand entered on `f66`. `trial2` was rejected and its failure still + clip are preserved in the proof branch.
4. **Why `trial3` was selected (`src/core/engine.ts:480-578, 1344-1368`):** Keeps the torch **strictly locked inside `explorer_tool_mount_left` / `right`** at its rest grip pose on every held frame (zero detached floating, zero mesh overlap, `firstVisibleHandFrame === firstVisibleHeldTorchFrame` on both eyes: `f65` live / `f58` autopilot) and eases the entire `handRig.root.position.y` smoothly upward from `-0.24 m` over `0.25 s` using smoothstep (`u*u*(3 - 2*u)`).
5. **Explicit distinction — post-pickup visibility & carry-rise fix vs animated grasp:**
   - `trial3` is a **post-pickup desktop visibility and attached carry-rise continuity fix**, NOT an animated reach-and-grasp.
   - On `f60` (the frame `E` is pressed in `live` mode), the torch leaves the crate straw and enters the lower-left edge held firmly in the left hand (`f65..f72`) as the hand raises into carry position. No arm reaches down into the crate to close fingers around the resting torch prior to lift; doing so would require a dedicated reach/grasp animation or IK pass, which is out of scope for this separable desktop visibility fix.

## Exact Source References (Final Code on `agent/hands-r10-desktop-held-tools` @ `d26fa353`)
- `src/core/engine.ts:480-485` — `desktopPickupEase` state (`toolId`, `hand`, `startS`, `durationS`).
- `src/core/engine.ts:487-578` — `syncDesktopHeldHands()` (guards off `capture`, `inSession`, `renderer.xr.isPresenting`, `performerClip`, `readingTestCamera`, `customCamera`; unmounts dropped/parked tools cleanly back to `hands-tools`; mounts held tools into `left/right.toolMount` at rest pose; starts `0.25 s` attached carry-rise ease on `toolsGroup -> mount` transition).
- `src/core/engine.ts:1352-1367` — `syncCarriedTorchAndHands()` applies smoothstep `-0.24 m -> 0 m` vertical rise to `handRig.root.position.y` with tool locked in `toolMount`.
- `src/core/engine.ts:1717` — calls `this.syncDesktopHeldHands()` each frame right after `syncBlockoutTools()`.
- `src/core/desktop-held-tools.test.ts` — 5 regression tests covering cold-start hidden hands, attached `0.25 s` carry-rise ease, `Q` drop restoration, `autopilot` parity, and `capture` / XR isolation.

## Immutable Proof Paths (on `agent/hands-r10-desktop-held-tools-proofs`)
All stills are unmarked (zero grids, lines, or overlays) and all MP4s are uncut:
- Report & harness:
  - `R10-REPORT.md`
  - `compare-r10.mjs`
- Original (`origin/main` @ `c9dd9c93`):
  - `orig/summary.json`
  - `orig/orig_live_eye.mp4`, `orig/orig_autopilot_eye.mp4`
  - `orig/live_01_cold_start.png` .. `orig/live_07_after_Q_drop.png`
  - `orig/auto_01_leaving_map_table.png` .. `orig/auto_04_carry_after_crate.png`
- Trial 1 (visibility fix only):
  - `trial1/summary.json`
  - `trial1/trial1_live_eye.mp4`, `trial1/trial1_autopilot_eye.mp4`
  - `trial1/live_01_cold_start.png` .. `trial1/live_07_after_Q_drop.png`
  - `trial1/auto_01_leaving_map_table.png` .. `trial1/auto_04_carry_after_crate.png`
- Trial 2 (rejected failure — 6-frame floating torch, preserved for audit):
  - `trial2/summary.json`
  - `trial2/trial2_live_eye.mp4`, `trial2/trial2_autopilot_eye.mp4`
  - `trial2/live_04b_mid_lift_f64.png` (mid-lift floating-torch failure evidence)
  - `trial2/live_01_cold_start.png` .. `trial2/live_07_after_Q_drop.png`
  - `trial2/auto_01_leaving_map_table.png` .. `trial2/auto_04_carry_after_crate.png`
- Trial 3 (selected — attached hand+torch 0.25 s carry-rise):
  - `trial3/summary.json`
  - `trial3/trial3_live_eye.mp4`, `trial3/trial3_autopilot_eye.mp4`
  - `trial3/live_04b_first_rise_f65.png` (first visible rising hand+torch frame, locked together)
  - `trial3/live_01_cold_start.png` .. `trial3/live_07_after_Q_drop.png`
  - `trial3/auto_01_leaving_map_table.png` .. `trial3/auto_04_carry_after_crate.png`
