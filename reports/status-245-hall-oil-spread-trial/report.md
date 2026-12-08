# Status 245 · Hall of Pillars Contact-Origin Progressive Oil Ignition Trial

- **Branch:** `agent/pillars` (isolated trial; not merged to `main`)
- **Base upstream commit:** `origin/main` `735f40338a9c99cea81f75afc6545f7b38cd1514` (upstream build left unchanged)
- **Prior trial carried forward:** `8418d088a4798d1e8b5ac19518248db4ea9c9252` (Status 243 deliberate contact: desktop aim+reach and tracked raw-hand held-pinch / controller burning-tip contact)

## Summary of Changes (`hall-oil-progressive-spread.patch`)

1. **Contact-origin capture (`src/scenes/mechanisms.ts`, `src/walk/live-step.ts`):**
   - Added `pillarsOilOrigin: Vec3 | null` to `MechanismState` (initialized `null`, cleared back to `null` and `pillarsOilFireProgress = 0` when `pillarsOilLit` resets to `false`).
   - Desktop aimed oil contact (`interactLive`) records the exact ray-surface hit `[hitX, hitY, hitZ]` on the contacted recessed oil bed.
   - Tracked raw-hand (held pinch, no trigger) and controller burning-tip contact (`tryLightPillarsOilByTorchTip` in `stepSessionFrame`) records the burning tip clamped to the contacted trough's recessed oil surface bounds.
2. **Origin-driven progressive flame & light spread (`src/world/pillars/index.ts`, `src/scenes/blockout.ts`):**
   - Added `setOilFireProgress(progress, origin)` plus exported helpers `oilFireSpreadDistance`, `oilFireFlameFactor`, and `oilFireLightFactor` while preserving backward-compatible `setTroughsLit(lit)`.
   - Wired `BlockoutScene` (`src/scenes/blockout.ts`) to drive `pillarsUnit.setOilFireProgress` from `m.pillarsOilFireProgress` (0 -> 1 over 6.0 s) and `m.pillarsOilOrigin` instead of switching every flame and light on at once.
   - Flames advance down the contacted trough first with a 3.5 m cross-aisle lag before catching the opposite trough; unreached flame instances are zero-scaled and unreached trough lights stay `visible = false, intensity = 0`. Resetting `progress = 0` extinguishes all flames and lights cleanly.

## Verification

- **TypeScript (`tsc-patched.log`):** `npx tsc --noEmit` exited 0 (0 errors).
- **Targeted Vitest (`vitest-patched.log`):** 4/4 test files, **37/37 tests passed**:
  - `src/walk/pillars-oil-contact.test.ts` (16/16 — all Status 243 aimed desktop, raw hand, and controller contact & rejection cases preserved)
  - `src/walk/pillars-oil-spread.test.ts` (7/7 — actual Three.js `pillars_flames_core` / `pillars_flames_outer` instance scales and `trough_light_*` intensities at dark-start, onset, middle, end, and reset; opposite-end origin directionality; desktop/raw-hand/controller origin capture; mechanism reset)
  - `src/world/pillars/pillars.test.ts` (7/7)
  - `src/scenes/blockout.test.ts` (7/7)
- **Room-only visual capture (`hall-oil-onset.png`, `hall-oil-middle.png`, `hall-oil-end.png`, `stills-meta.json`):**
  - Rendered with a standalone room-only `buildPillarsUnit` scene using normal Hall materials (Blender Hall GLB loaded: `blenderAssetLoaded: true`), existing `pillars.test` camera (`[-0.003, -2.114, -27.067]` looking at `[0.016, -1.109, -37.017]`, FOV `53.27°`), and left-near contact origin `[-2.55, -2.906, -29.6]`:
    - **Onset (`progress = 0.08`, `t = 0.48 s`):** `3 / 42` active flames only at the left-near foreground trough; `trough_light_left_near = 1.144`; `left_far`, `right_near`, and `right_far` lights all `0`. Visually confirmed: warm orange glow only on the left foreground column base and nearby flagstones while the right trough and far hall remain dark under the roof sun shaft.
    - **Middle (`progress = 0.45`, `t = 2.70 s`):** `22 / 42` active flames across the near-left and near-right bays; `trough_light_left_near = 4.95`, `trough_light_right_near = 4.218`; `left_far` and `right_far` lights remain `0`. Visually confirmed: near columns and both foreground troughs are lit while the far troughs, far braziers, and far door remain dark.
    - **End (`progress = 1.00`, `t = 6.00 s`):** `42 / 42` active flames and all 4 trough lights at full flickering intensity (`4.484`, `4.973`, `5.012`, `4.285`). Visually confirmed: both full troughs, sconces, and far tripod braziers illuminate the entire hall and far door, matching the approved `S04` lighting layout.

## Limitations & What Remains

- Visual stills were captured in headless Chromium (SwiftShader) via a room-only renderer; no physical headset run is claimed.
- Changes live as a self-contained patch + evidence bundle on `agent/pillars`; integration into `main` (and any future ramp brazier / pressure-stone live-play work outside this Hall trial) remains for coordinator review.
