# Burial R7 — Real Player Area 7 <-> Area 8 Crossing Proof

## Summary
Proved a real ordinary desktop player crossing across the Area 7 <-> Area 8 route boundary (`z = -105.0` / `areaId` switch at `z = -104.75`) starting in adjoining Area 7 (Gallery of Kings) via the actual expedition route — no in-room Area 8 initializer, no teleport, no spawn change, and no hidden geometry.

## Code Audit & Isolated Correction (vs unchanged `main`)
- **Collider check (`z = -104.5 .. -105.0`, Area 7 <-> Area 8):** Verified by code (`src/scenes/colliders.ts`, `tests/burial-r7-threshold-crossing.test.ts`) that no collider blocks the doorway in normal or escape state.
- **Real state gate found by code (`src/walk/live-step.ts` `interactLive`):** In ordinary desktop `live` mode, `KeyE` (`interactLive`) did not wire Area 8's burial puzzle or escape state (`light_burial_oil`, `unlock_sarcophagus`, `push_sarcophagus_lid`, `lift_mask` / `escapeActive`), and allowed picking up `mask` through the closed sarcophagus lid without triggering `escapeActive`.
- **Isolated correction:**
  1. `src/walk/live-step.ts`: Gated `mask` out of generic lying-tool pickup while `location === 'sarcophagus'`, and wired Area 8 `KeyE` (`interactLive`) to run the exact real burial puzzle/escape sequence (`burialOilLit` with lit torch -> `sarcophagusUnlocked` with earned bronze `key` -> `sarcophagusLidOpenProgress` 6 s granite slide -> `lift_mask` setting `maskLifted = true` and `escapeActive = true`).
  2. `src/capture/interface.ts`: Exposed existing `engine.clock.release()` as `releaseClock()` so a harness can advance the real route to adjoining Area 7 (`gallery_scorpion_defeated`) and hand real-time control directly to ordinary desktop `?mode=live` keyboard and mouse input.
- **Verification (`npx vitest run`):** 27/27 tests passed across `tests/burial-r7-threshold-crossing.test.ts` (full round-trip + negative controls), `tests/burial-r6-doorway-measure.test.ts`, `src/walk/burial-gaze-isolation.test.ts`, and `src/walk/simulation.test.ts`.

## Separate Checks
- **Fixed S10 & Look Reference:** Opened approved `S08.png` (`52c5393d...`), `S10.png` (`05bcbb30...`), and `04-LOOK.md` (`5c907eba...`). No camera, finish, lighting, or statue changes were made.
- **Approach (Area 7 -> Area 8 across `z = -105.0`):** Started in Area 7 (`areaId = "7"`, `eye = [0, -1.85, -102.435]`, `burialOilLit = false`, `sarcophagusUnlocked = false`, `lidProgress = 0`, `escapeActive = false`). Held real `KeyW` across `z = -104.5 -> -104.75 -> -105.0` (`r7_02_on_threshold_enter.png`: `areaId = "8"`, `eye = [0, -1.85, -105.2083]`), lit oil (`KeyE`), climbed dais (`feetY: -3.5 -> -3.0`, `z = -108.63`), unlocked sarcophagus with earned bronze key (`KeyE`), and slid lid open (`KeyE`, `lidProgress = 1.0`, `r7_03_after_area8_puzzle_open.png`).
- **Camera (Free Turn):** Real single continuous canvas mouse drag (`-420 px` X) rotated `yaw` from `0.000000` to `1.050000 rad`; 4 zero-input hold frames recorded `holdDriftRad = 0.000000` (zero pull-back).
- **Return (Area 8 -> Area 7 across `z = -105.0` in active escape):** Pressed `KeyE` to lift gold burial mask (`maskLifted = true`, `maskLoc = "main_hand"`, `escapeActive = true`, `sandBurialM` rising), turned north via real `ArrowLeft` (`r7_04_free_turn_and_escape_start.png`: `yaw = 3.3800 rad`, clear doorway view), and held `ShiftLeft + KeyW` to sprint back across `z = -105.0 -> -104.75 -> -104.5` into Area 7 (`r7_05_after_return_area7_escape.png`: `areaId = "7"`, `eye = [1.2852, -1.85, -101.6811]`, `feetY = -3.5`, `escapeActive = true`, `maskLifted = true`).
- **Creature Check:** Defeated `ScorpionRig` remains clear of the Area 7 <-> Area 8 doorway plane (R6 local rest-heading fix preserved; no statues altered).

## Earlier Harness Failures (Reported)
- **Passes 1 & 2:** After the free-turn mouse drag, pointer lock remained active on the canvas, so repositioning the cursor for a second drag reversed yaw and steered the escape run into the Area 8 NW corner (`[-2.9255, -1.85, -105.2]`, `areaId = "8"`). Fixed by using real keyboard `ArrowLeft` for the north turn.
- **Pass 3:** Escape run aligned through the doorway (`x = +0.4665`) but hit the 90 s SwiftShader wall-clock timeout at `z = -105.0497` (`0.05 m` short of `-105.0`). Fixed by raising the SwiftShader loop deadline to 180 s in Pass 4.
