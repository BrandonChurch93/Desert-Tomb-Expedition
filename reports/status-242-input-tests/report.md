# Status 242 · Focused Ordinary-Input Tests (Hall Oil, Ramp Brazier, Pressure Stone)

## Scope & Fixture-vs-Play Distinction

- **Target gameplay code:** `main` commit `2081411151dfce502414d89ea6c6616c2fbeb4a5`, tested in a disposable detached worktree (`out/work/main-242`) with zero source edits or speculative fixes.
- **Fixture tests, not live play:** Each test starts from a disclosed deterministic fixture (`WalkSimulation` seeded with `config/showcase.json` `seed`, walker placed directly on the floor at the test coordinates with carried tool state set up), then applies **only ordinary live-play inputs** (`interactLive` for desktop and tracked hand; `stepLiveTicks` with `buildLayoutColliders()` for walking/holding) and inspects actual returned `{ action, detail }` values and resulting mechanism/danger flags and counters. No browser, no full journey, no Hall-to-ledge walk, and no render.

## Summary Verdict — Missing Live-Play Input Transitions

**Yes — all three live-play input transitions are missing on `main` `2081411151dfce502414d89ea6c6616c2fbeb4a5`:**

1. **Hall oil troughs (`pillarsOilLit`, `pillarsOilFireProgress`)**: Missing from `src/walk/live-step.ts` (`interactLive`). Exists only in scripted autopilot (`WalkSimulation.performAction('light_pillars_oil')`) and diagnostic setters in `src/core/engine.ts`. (`stepMechanisms` already advances `pillarsOilFireProgress` over 6.0 s once `pillarsOilLit === true`, but no ordinary live input can set `pillarsOilLit = true`.)
2. **Ramp brazier (`rampBrazierLit`)**: Missing from `src/walk/live-step.ts` (`interactLive`). Exists only in scripted autopilot (`WalkSimulation.performAction('light_ramp_brazier')`) and diagnostic setters.
3. **Ramp pressure stone (`dartStonePressed`, `dartsFired`, `sb_ramp_dart`)**: Missing from both `src/walk/live-step.ts` (`stepLiveTicks` / `interactLive`) and `src/walk/simulation.ts` (`stepOneTick` continuous danger checks). Exists only in scripted autopilot (`press_dart_stone_prybar`, `step_on_dart_stone`). Walking onto `[0.45, -7.7133]` (inside stone bounds `x ∈ [-0.25, 1.15], z ∈ [-8.247, -7.347]`), holding 60 ticks (1.0 s), and walking off to `z = -9.0133` leaves `dartStonePressed = false`, `dartsFired = false`, `setBackCount = 0`; pressing with carried prybar via `interactLive` also returns `{ action: "none", detail: "Nothing within reach" }`.

## Exact Test Results (`vitest run`, 9 tests: 5 passed, 4 failed)

| Case | Disclosed fixture | Ordinary inputs | Actual returned action(s) | Resulting flags / counters | Status on `2081411` |
| --- | --- | --- | --- | --- | :---: |
| `1a` Hall oil · unlit torch in reach | `[-1.9, -3.5, -29.6]`, area `4`, `torch_unlit` | `interactLive(desktop)`, `interactLive(hand@[-2.35,-2.85,-29.6])`, `stepLiveTicks(idle, 60)` | `none` / `none` | `pillarsOilLit: false`, `pillarsOilFireProgress: 0` | PASS (negative guard) |
| `1b` Hall oil · lit torch wrong distance | `[0, -3.5, -40.5]` (area `4`) & `[0, -2.5, -20.0]` (area `3`), `torch_lit` | `interactLive(desktop)`, `stepLiveTicks(idle, 60)` | `none` / `none` | `pillarsOilLit: false`, `pillarsOilFireProgress: 0` | PASS (negative guard) |
| `1c` Hall oil · lit torch in reach | `[-1.9, -3.5, -29.6]`, area `4`, `torch_lit` | `interactLive(desktop)`, `interactLive(hand@[-2.35,-2.85,-29.6])`, `stepLiveTicks(idle, 360)` | `none` / `none` | `pillarsOilLit: false`, `pillarsOilFireProgress: 0` (expected `true`, `1`) | **FAIL (missing transition)** |
| `2a` Ramp brazier · unlit torch in reach | `[1.0, -0.6201, -4.961]`, area `3`, `torch_unlit` | `interactLive(desktop)`, `interactLive(hand@[1.85,0.434,-5.396])`, `stepLiveTicks(idle, 30)` | `none` / `none` | `rampBrazierLit: false` | PASS (negative guard) |
| `2b` Ramp brazier · lit torch wrong distance | `[0.0, -3.25, -26.0]`, area `3`, `torch_lit` | `interactLive(desktop)`, `stepLiveTicks(idle, 30)` | `none` | `rampBrazierLit: false` | PASS (negative guard) |
| `2c` Ramp brazier · lit torch in reach | `[1.0, -0.6201, -4.961]`, area `3`, `torch_lit` | `interactLive(desktop)`, `interactLive(hand@[1.85,0.434,-5.396])`, `stepLiveTicks(idle, 30)` | `none` / `none` | `rampBrazierLit: false` (expected `true`) | **FAIL (missing transition)** |
| `3a` Pressure stone · walk off-stone (left lane) | `[-1.2, -0.8125, -6.5]`, area `3`, `none` | `stepLiveTicks(forward=1, 120)` -> `[-1.2, -9.1]` | `[]` | `dartStonePressed: false`, `dartsFired: false`, `setBackCount: 0` | PASS (negative guard) |
| `3b` Pressure stone · walk on, hold 60 ticks (1.0 s), walk off | `[0.45, -0.8125, -6.5]`, area `3`, `none` | `forward=1` 56 ticks (`z=-7.7133`), `idle` 60 ticks (`z=-7.7133`), `forward=1` 60 ticks (`z=-9.0133`) | `[]` | `dartStonePressed: false`, `dartsFired: false`, `setBackCount: 0`, `lastSetBackId: null` (expected `true`, `true`, `>=1`, `sb_ramp_dart`) | **FAIL (missing transition)** |
| `3c` Pressure stone · safe-distance prybar press | `[0.45, -0.8125, -6.5]`, area `3`, `prybar` | `interactLive(desktop)`, `interactLive(hand@[0.45,-0.914,-7.797])`, `stepLiveTicks(idle, 60)` | `none` / `none` | `dartStonePressed: false`, `dartsFired: false`, `setBackCount: 0` (expected `true`, `true`, `0`) | **FAIL (missing transition)** |

## Limits & Notes

- Passing results on negative cases (`1a`, `1b`, `2a`, `2b`, `3a`) currently pass vacuously for the ignition/prybar cases because no live handler exists yet; once handlers are implemented, these same 9 tests serve directly as the positive + negative regression suite.
- To reuse `pillars-ramp-live-inputs.test.ts` on `main` (or a candidate branch), place it at `src/walk/pillars-ramp-live-inputs.test.ts` and run `STATUS_242_TRACE_OUT=out/work/trace.json npx vitest run src/walk/pillars-ramp-live-inputs.test.ts`.

## Committed Files (`agent/pillars`)

- [pillars-ramp-live-inputs.test.ts](./pillars-ramp-live-inputs.test.ts) — Reusable Vitest regression suite (9 focused fixture tests).
- [trace.json](./trace.json) — Verified deterministic JSON trace against `main` `2081411151dfce502414d89ea6c6616c2fbeb4a5`.
- [vitest-output.txt](./vitest-output.txt) — Exact raw Vitest console output (`4 failed | 5 passed (9)`, 775 ms).
- [report.md](./report.md) — This report.
