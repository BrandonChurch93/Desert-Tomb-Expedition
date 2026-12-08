# Status 242 Follow-Up — Isolated Hall-Oil Ignition Trial (`main` `20814111`)

- **Target base commit (`origin/main`)**: `2081411151dfce502414d89ea6c6616c2fbeb4a5`
- **Published on branch**: `agent/pillars` (patch-only local trial; no merge, installation, deployment, rendering, Hall walk, full expedition, or audio)
- **Unchanged Status 242 baseline**: `reports/status-242-input-tests/` (`fb901778eebc427463643fcd3573a88a7e63f778`) left untouched

## Original vs Patched File Hashes (SHA-256)

| File | Original (`20814111`) | Patched Trial |
| --- | --- | --- |
| `src/walk/live-step.ts` | `408f826b2e6d0fb7f1dfb9628129b0f36493cfcf56f7345f3d9c6b90f335f9fc` (`15,181` B) | `6839a233a71493335233ecb1c316a157a1e276c6c4473101451c8298304f2e3b` |
| `hall-oil-ignition.patch` | — | `c0b23bf20e004b15eb5e39f0fe6449d0b911d6b857ae09dba6f8919872cc850a` |
| `pillars-oil-ignition.test.ts` | — | `dca284917c24d7eb88ad84504c517683aa0833b80c1668b6659d49eb16222098` |
| `trace.json` | — | `48e1fd9a0c5c48ae64cf17da541f46df2519c752d531cac733c920bc4c2b10d1` |

## Isolated Correction Summary

Only `src/walk/live-step.ts` is modified (`hall-oil-ignition.patch`). Using existing `PILLARS_BOUNDS` and `PILLARS_OIL_TROUGHS` (`oil_trough_left`, `oil_trough_right_near`, `oil_trough_right_far`) from `src/world/pillars/spec.ts`:

- Requires walker inside `PILLARS_BOUNDS` (`x ∈ [-5, 5], y ∈ [-3.5, 5.5], z ∈ [-53, -28]`) and `!s.mechanisms.pillarsOilLit`.
- Requires a lit, carried torch (`torch.lit === true`):
  - Desktop (`!by`): `torch.location === 'main_hand' || torch.location === 'other_hand'` and XZ distance from walker to any trough AABB `<= PILLARS_OIL_DESKTOP_REACH_M` (`1.1 m`).
  - Tracked hand (`by`): torch carried specifically in the contacting hand (`by.hand === 'main' ? 'main_hand' : 'other_hand'`) and 3D distance from `by.at` to any trough 3D AABB `<= PILLARS_OIL_HAND_REACH_M` (`HAND_REACH_M = 0.35 m`).
- Sets `s.mechanisms.pillarsOilLit = true` and returns `{ action: 'light_pillars_oil', detail: 'Lit Hall of Pillars oil trough (<trough.id>)' }`. Existing `stepMechanisms()` advances `pillarsOilFireProgress` from `0` to `1` over `6.0 s` (`360` ticks at `60 Hz`).

## Verification & Trace Summary

- `npx tsc --noEmit`: **0 errors** (exit `0`).
- `npx vitest run src/walk/pillars-oil-ignition.test.ts`: **12/12 passed** (`vitest-oil.txt`, 18 recorded cases in `trace.json`), with fresh `WalkSimulation` states per modality and case:
  - **Modality 1 — Ordinary desktop wiring (`bindDesktopControls`)**: `KeyE` near left trough (`1.05 m`) lights and advances `pillarsOilFireProgress` `0 -> 0.5 (180 ticks) -> ~1.0 (360 ticks) -> 1.0 (clamped)`; canvas `click` near right-near trough (`0.75 m`, main hand) lights; `KeyE` near right-far trough (`0.75 m`) lights; look-drag trailing click is suppressed (`pillarsOilLit: false`); beyond reach (`1.15 m`) does not light; no torch / unlit / dropped lit / wall-holder lit do not light; already lit does not re-trigger or reset progress (`0.5`); outside room (ramp `z = -27.8` and treasury `x = 5.2`) does not light.
  - **Modality 2 — Tracked-hand / headset controller (`stepSessionFrame` & `interactLive(..., by)`)**: contacting controller holding lit torch in `other_hand` touching left trough via `stepSessionFrame` trigger (`use`) lights; lit torch in opposite hand (`other_hand`) while `main` controller touches trough does not light; tracked hand near right-near trough edge (`0.30 m <= 0.35 m`) lights while beyond reach (`0.45 m > 0.35 m`) does not; unlit, already lit, and outside room do not light.
- Existing `src/walk/session-input.test.ts` (11) + `src/walk/state-table.test.ts` (39): **50/50 passed**.
- Status 242 baseline suite `pillars-ramp-live-inputs.test.ts` (`vitest-baseline-check.txt`): **6 passed | 3 failed** — Hall oil (`1a`, `1b`, `1c`) now **PASSES**, while ramp brazier (`2c`) and pressure stone (`3b`, `3c`) baseline failures remain **UNCHANGED**.

## Known Gaps

1. **Bare tracked-hand (`kind: 'hand'`) passive touch without trigger**: In `src/walk/session-input.ts`, bare tracked hands (`kind: 'hand'`) hold a tool by keeping `pinch >= 0.5` and set `trigger = 0`, so `stepSessionFrame` does not emit a `'use'` event while a bare hand keeps holding the lit torch and sweeps it into a trough. Headset controllers (`kind: 'controller'`) fire `'use'` via trigger and work end-to-end; bare-hand continuous proximity touch would require a separate `session-input.ts` / tick-loop change (out of scope for this isolated `live-step.ts` patch).
2. **Desktop reach constant (`1.1 m`)**: Chosen so standing flush against or beside any trough (`0.20–1.05 m`, including `state-table.json` `[-1.9, -3.5, -29.6]` at `0.35 m`) succeeds while aisle centre (`2.25 m`) and beyond `1.1 m` fail; desktop click does not raycast/require facing the trough (consistent with existing desktop `interactLive` patterns for door seal and treasury chest).
3. **Intentionally unchanged failures**: Area 3 ramp brazier (`2c`) and Area 3 ramp pressure stone (`3b`, `3c`) remain unimplemented/failing as requested.
4. **No browser/render pass**: Patch-only headless unit/wiring verification; no live Chromium render or visual check was run per instructions.
