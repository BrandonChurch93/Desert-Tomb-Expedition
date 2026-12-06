# Burial R10: Shared Input Path Check, Regression Test, and Trial 5 Forensic Trace

Branch: `agent/burial-r9-drag-look-isolation` (compared against `origin/main` at `f65e368c`).

## 1. Comparison of R9 Click-vs-Drag Code Against Current Shared Input Path

Comparing `origin/main..HEAD` across `src/main.ts`, `src/ui/`, `src/walk/session-input.ts`, and `src/core/engine.ts`:

- **Current `origin/main` (`f65e368c`)**: `src/main.ts:222-254` uses an unguarded `let dragging = false;` flag. When the user drags the mouse on the unlocked canvas to look around and releases over the canvas, the browser fires a synthetic `click` event right after `mouseup`, and `canvas.addEventListener('click', ...)` unconditionally calls `engine.interactBlockout()` — triggering nearby pickup/use (including lifting the mask from the open sarcophagus and starting escape).
- **Shared input paths untouched**:
  - `src/walk/session-input.ts` (VR / WebXR and shared session input) is completely untouched.
  - `src/core/engine.ts` (`interactBlockout()`, camera look application, live stepping) is completely untouched.
  - Keyboard interaction (`KeyE`, `KeyQ`) in `src/main.ts` is completely untouched.
  - Pointer-locked camera look (`document.pointerLockElement === canvas`) and pointer-locked click are completely untouched (`onMouseMove` ignores movement while `pointerLocked === true`, so `suppressNextClick` stays `false`).
- **Smallest applicable change**:
  - `src/ui/drag-click-guard.ts` (46 lines): pure stateful helper `createDragClickGuard(thresholdPx = 6)` tracking `dragging`, accumulated Euclidean pointer travel `dragDistancePx`, and a one-shot `suppressNextClick` latch.
  - `src/main.ts` (10 lines changed): swaps `let dragging = false` for `const dragGuard = createDragClickGuard()`, calls `dragGuard.onMouseDown()` / `onMouseMove(e.movementX, e.movementY, locked)` / `onMouseUp()`, keeps camera look rotation identical (`if (locked || dragGuard.isDragging()) { yawDelta -= ...; pitchDelta -= ...; }`), and gates only the unlocked canvas `click` handler with `if (dragGuard.consumeClickSuppression()) return;`.
- **Verdict**: Yes — the smallest change applies cleanly without taking over camera look, without altering deliberate stationary/`< 6 px` click, without altering pointer-locked click or `KeyE`/`KeyQ`, and without altering nearby interactions. Off-canvas drag release (where no `click` fires after `mouseup`) also recovers cleanly because the next `onMouseDown()` clears `suppressNextClick = false`.

## 2. Branch-Only Regression Test (`tests/burial-r9-drag-look-isolation.test.ts`)

Expanded `tests/burial-r9-drag-look-isolation.test.ts` to 6 focused tests (all passing via `npx vitest run`):

1. **Unit — unlocked drag suppression**: drag `>= 6 px` suppresses the single trailing click and resets immediately.
2. **Unit — deliberate clicks & edge cases**: stationary click, sub-threshold tremor (`< 6 px`), off-canvas drag release followed by a fresh click, and pointer-locked drag + click all pass through.
3. **Simulation — open sarcophagus look drag**: dragging `-420 px` horizontally / `-80 px` vertically rotates `walker.yaw` (`+1.05 rad`) and `walker.pitch` (`+0.20 rad`) cleanly with zero camera override/drift, suppresses the trailing click, and leaves `maskLifted === false`, `escapeActive === false`, and `sarcophagusLidOpenProgress === 1`.
4. **Simulation — deliberate stationary click at open sarcophagus**: takes the mask (`action === 'take_mask'`, `maskLifted === true`, `escapeActive === true`).
5. **Simulation — deliberate `KeyE` at open sarcophagus**: takes the mask even immediately after a suppressed look drag (`KeyE` is never gated by the click guard).
6. **Simulation — unrelated nearby interaction (Area 1 camp)**: standing beside the Area 1 supply crate, a look drag does not accidentally pick up the torch; a deliberate stationary click picks up the torch (`location === 'other_hand'`); moving to the Area 1 camp oil lamp and pressing `KeyE` lights the torch (`action === 'light_torch'`, `lit === true`).

## 3. Reused Existing R9 Receipts and Unmarked Images (No New Renders)

No new photo session or camp walk was run. The four existing R9 receipts and unmarked PNGs on this branch remain intact:

- `proofs/burial_r9/baseline_unchanged_failing_drag.png` + `baseline_unchanged_failing_drag_receipt.json`
- `proofs/burial_r9/fixed_after_drag_look_away.png` + `fixed_drag_look_away_receipt.json`
- `proofs/burial_r9/fixed_deliberate_click_takes_mask.png` + `fixed_deliberate_click_receipt.json`
- `proofs/burial_r9/fixed_deliberate_keyE_takes_mask.png` + `fixed_deliberate_keyE_receipt.json`

## 4. Trial 5 Forensic Trace: Timeout vs. Obstruction

Forensic inspection of `proofs/burial_r8/trial5_receipt.json` proves Trial 5 ended short at `z = -104.8443` (`9.4 cm` south of the `z = -104.75` `areaId = "7"` boundary) **100% due to the script's `180,000 ms` wall-clock timeout — NOT an obstruction**:

- `escape_return_area7` began at frame 92 (`wallMs = 1,348,007 ms`, `eye = [-0.0753, -1.35, -108.5126]`, `setBacks = 0`).
- Every forward `ShiftLeft+KeyW` step moved unobstructed north by `+0.48 m` to `+0.67 m` with zero collision stall or lateral deflection:
  - `f=95`: `dz = +0.4802 m`
  - `f=98`: `dz = +0.5024 m`
  - `f=99`: `dz = +0.5024 m`
  - `f=102`: `dz = +0.5258 m`
  - `f=105`: `dz = +0.6698 m`
  - `f=106`: `dz = +0.5024 m`
  - `f=108 -> final still`: `dz = +0.4853 m`, landing at `x = -0.0825, z = -104.8443` dead-center of the `1.6 m`-wide north doorway (`setBacks = 0`).
- Because each headless SwiftShader `page.screenshot()` call took `10.0–13.9 s` of wall time, just 17 recorded frames (`f=92..108`) elapsed `188,682 ms` (`> 180,000 ms` `timeoutMs`). Nine of those 17 frames (~`105 s` wall time) were spent on `ArrowLeft`/`ArrowRight` `±0.314 rad` yaw oscillation across `π` rather than forward steps.
- `walkTo` exited via `Date.now() < deadline` while advancing freely through open doorway space (`9.4 cm` short of `areaId = "7"`). Camp return is **not** marked solved.
