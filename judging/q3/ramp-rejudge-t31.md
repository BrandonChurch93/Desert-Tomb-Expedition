# Re-Judge 76 — Entry Ramp (`quality3/ramp` @ `97892efd`)

- **Date / Time (MT):** 2026-12-11, 10:18 AM MST (`TZ=America/Boise`)
- **Branch / Commit:** `quality3/ramp` @ `97892efd38db005c50ce0abed7312e9b24a635df` (Trials 29–31)
- **Previous Judged Head:** `eb6d3146` (Re-Judge 66 — `9.4 / 10 PASS`, `+1.04%`)
- **Contact Sheet:** `judging/q3/sheets/ramp-97892efd-sheet.jpg` (unmarked 2x2: `ramp.test` rough, `ramp-fwd` rough, `ramp-back` rough, `ramp.test` film)
- **Score:** **9.5 / 10 PROVISIONAL** (`+0.1` visual polish over `9.4`, **FAIL** on frame-time gate; last clean PASS remains `9.4` at `eb6d3146`)

## Frame-Time Gate (MEASURED, 5-leg interleaved 30 draws/leg A/B/A/B/A vs `242c116b`)

- View: `ramp.test`
- `base-A1` (`242c116b`): median `574.6 ms` (`130` draw calls, `183,774` tris)
- `trial-B1` (`97892efd`): median `595.5 ms` (`139` draw calls, `186,978` tris; `+9` draw calls, `+3,204` tris)
- `base-A2` (`242c116b`): median `569.9 ms` (`130` draw calls, `183,774` tris)
- `trial-B2` (`97892efd`): median `585.2 ms` (`139` draw calls, `186,978` tris)
- `base-A3` (`242c116b`): median `580.1 ms` (`130` draw calls, `183,774` tris)
- Baseline mean: `574.87 ms` | Baseline spread: `1.77%`
- Trial mean: `590.35 ms`
- **Cumulative delta vs baseline mean:** **`+2.69%` — FAIL** (exceeds `+2.0%` cumulative limit; win-back required)

## Visual Findings (side-by-side vs `eb6d3146`)

- **Brazier tripod contact shadows (T31):** Clean, believable floor contact shadows beneath the iron tripod and three feet ground the foreground brazier firmly on the sunlit stone slabs.
- **Ceiling-slot sun-shaft bloom (T29):** Softer upper-right beam edge and subtle warm sunlit rim glow where the shaft leaves the ceiling slot.
- **Dart-port depth (T30):** Slightly crisper recessed shadow depth in the mid-wall dart ports.

## Top Three Gaps

1. **Frame-time win-back (BLOCKING):** Bring `ramp.test` cumulative delta back within `+2.0%` (ideally `<= +1.0%`) vs `242c116b` with zero visual loss (e.g., trim transparent overdraw or reduce the `+9` extra draw calls vs baseline) to drop PROVISIONAL and lock `9.5 / 10`.
2. **Foreground brazier ember bed & smoke wisps:** Adding a subtle glowing charcoal-ember bed inside the bronze bowl rim and a wisp of rising heat-haze/smoke above the flame would complete the foreground hero prop.
3. **Far corridor doorway atmospheric mist:** A touch more warm floating dust haze at the dark far corridor threshold would add one last layer of depth separation down the descending ramp.
