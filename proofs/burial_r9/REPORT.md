# Burial R9 Report — Mouse Drag-to-Look vs Mask Pickup Isolation

## 1. Root Cause & Smallest Isolated Fix
- **Root cause (`src/main.ts:236-254`):** On the live desktop canvas, releasing a mouse drag (`mousedown` -> `mousemove` -> `mouseup`) fires a trailing browser `click` event on `canvas`. The `click` listener unconditionally called `engine.interactBlockout()` (and `requestPointerLock()`), so dragging the mouse to look away at the open sarcophagus also immediately picked up the gold burial mask (`maskLifted: true`, `escapeActive: true`).
- **Smallest isolated fix:**
  - `src/ui/drag-click-guard.ts` (+43 lines): pure helper `createDragClickGuard(thresholdPx = 6)` tracking drag travel while `dragging && !pointerLocked` and suppressing only the single trailing `click` after a drag of at least `6 px`.
  - `src/main.ts` (+10/-6 lines): wired `dragGuard` into `canvas` `mousedown`/`mouseup`/`mousemove`/`click`.
  - `tests/burial-r9-drag-look-isolation.test.ts` (+32 lines): Vitest unit coverage for drag suppression, stationary/sub-threshold click pass-through, and pointer-locked click pass-through.
- **Untouched:** prerequisites, visuals, audio, film timing, statues, scorpion geometry, `bpy`, licenses, and reference files.

## 2. Local Initializer & Exact DOM Events Tested
- **Initializer:** `http://127.0.0.1:4177/?mode=live&tier=rough&scene=blockout&seed=1922&liveStart=burial_open` (`960x540`, rough live tier, `eye = [-1.312, -1.35, -110.25]`, `feetY = -3.0`, `yaw = -0.95`, `pitch = -0.58`, `burialOilLit = true`, `sarcophagusUnlocked = true`, `lidProgress = 1`, `maskLifted = false`, `escapeActive = false`).
- **Unchanged failing drag baseline (`proofs/burial_r9/baseline_unchanged_failing_drag.png`, `baseline_unchanged_failing_drag_receipt.json`):**
  - Events: `1 mousedown(700, 310)` -> `24 mousemove_drag` (`dx = -420 px`, `dy = -80 px`) -> `1 mouseup(280, 230)` -> browser fired `1 click`.
  - Result: `yaw -0.95 -> +0.10` (`+1.05 rad`), `pitch -0.58 -> -0.38` (`+0.20 rad`), **`maskLifted: false -> true`**, **`maskLoc: "sarcophagus" -> "main_hand"`**, **`escapeActive: false -> true`** (bug reproduced; `0` console errors).
- **Fixed Case A — Corrected drag-to-look away (`fixed_before_drag_open_sarcophagus.png`, `fixed_after_drag_look_away.png`, `fixed_drag_look_away_receipt.json`):**
  - Events: identical `1 mousedown(700, 310)` -> `24 mousemove_drag` (`dx = -420 px`, `dy = -80 px`) -> `1 mouseup(280, 230)` -> browser fired `1 click` (suppressed by `dragGuard`).
  - Result: `yaw -0.95 -> +0.10` (`+1.05 rad`), `pitch -0.58 -> -0.38` (`+0.20 rad`), `yawHoldDrift = 0.000000`, `pitchHoldDrift = 0.000000`, `lidProgress = 1.0` unchanged, **`maskLifted = false`**, **`maskLoc = "sarcophagus"`**, **`escapeActive = false`**, `sandBurialM = 0`, `0` console errors.
- **Fixed Case B — Deliberate stationary click (`fixed_deliberate_click_takes_mask.png`, `fixed_deliberate_click_receipt.json`):**
  - Events: `1 mousedown(480, 270)` -> `0 mousemove_drag` -> `1 mouseup(480, 270)` -> `1 click`.
  - Result: **`maskLifted = true`**, **`maskLoc = "main_hand"`**, **`escapeActive = true`** (unmarked still visually confirms gold mask lifted off the wrapped linen head), `0` console errors.
- **Fixed Case C — Deliberate `KeyE` (`fixed_deliberate_keyE_takes_mask.png`, `fixed_deliberate_keyE_receipt.json`):**
  - Events: `1 keydown(KeyE)`.
  - Result: **`maskLifted = true`**, **`maskLoc = "main_hand"`**, **`escapeActive = true`** (unmarked still matches Case B), `0` console errors.
- **Vitest:** `tests/burial-r9-drag-look-isolation.test.ts` (3/3), `tests/burial-r7-threshold-crossing.test.ts` (2/2), `tests/burial-r8-prerequisite-audit.test.ts` (1/1) — all 6/6 pass.

## 3. Unmarked Visual Comparison vs `S10.png` and `kit/04-LOOK.md`
- **Matches:** At player height on the dais (`eyeY = -1.35 m`), the hammered-gold wall sheets reflect warm firelight from the perimeter oil channel, the black granite sarcophagus with gold zigzag inlay and cartouche lid rests on the dais beside the flaming trough, and the 20-ray sun disc reads clearly behind the trough (`kit/04-LOOK.md` §2–3).
- **Expected differences vs `S10.png`:** `S10.png` is a raised wide chamber view (`3.1 m` above floor, `1.43 m` above walker's eye per `kit/04-LOOK.md` §4) with closed lid, glowing ceiling smoke, and full flanking treasure/sun discs; these local dais-height closeups show the open sarcophagus interior (royal mummy + gold mask before pickup; wrapped linen head after pickup) and rough-tier perimeter flame ribbons with minimal ceiling smoke. No visual or audio changes were made in R9.
