# Gate Re-Check 81 — Entry Ramp Win-Back (`quality3/ramp` @ `40af4a13`)

- **Date / Time (MT):** 2026-12-11, 11:00 AM MST (`TZ=America/Boise`)
- **Branch / Commit:** `quality3/ramp` @ `40af4a13bc59742d5831d02c6474052e4f68be50` (Trial 32 frame-time win-back)
- **Previous Judged Head:** `97892efd` (Re-Judge 76 — `9.5 / 10 PROVISIONAL`, `+2.69% FAIL`)
- **Contact Sheet:** `judging/q3/sheets/ramp-40af4a13-sheet.jpg` (unmarked 2x2: `ramp.test` rough, `ramp-fwd` rough, `ramp-back` rough, `ramp.test` film)
- **Verdict:** **9.5 / 10 PASS** (PROVISIONAL **DROPPED** — clean #1 on the scoreboard!)

## Frame-Time Gate (MEASURED, 5-leg interleaved 30 draws/leg A/B/A/B/A vs `242c116b`)

- View: `ramp.test`
- `base-A1` (`242c116b`): median `569.6 ms` (`130` draw calls, `183,774` tris)
- `trial-B1` (`40af4a13`): median `528.5 ms` (`137` draw calls, `178,150` tris; `-5,624` tris vs baseline)
- `base-A2` (`242c116b`): median `566.3 ms` (`130` draw calls, `183,774` tris)
- `trial-B2` (`40af4a13`): median `525.4 ms` (`137` draw calls, `178,150` tris)
- `base-A3` (`242c116b`): median `574.3 ms` (`130` draw calls, `183,774` tris)
- Baseline mean: `570.07 ms` | Baseline spread: `1.40%`
- Trial mean: `526.95 ms`
- **Cumulative delta vs baseline mean:** **`-7.56%` — PASS** (down from `+2.69% FAIL`!)

## Zero-Loss Visual Check (side-by-side vs `97892efd`)

1. **Glancing-angle floor & wall texture sharpness:** Zero visible loss; flagstone joints, cracks, starry dado, flaking mural plaster, and ceiling beams remain crisp down the entire ramp across all 4 views.
2. **Flame silhouette:** Zero visible loss; foreground brazier flame and wall torches are indistinguishable in silhouette, taper, and glow.
3. **Sand-feather edge:** Zero visible loss; left and right sand-drift transitions remain completely smooth across all 4 views.
4. **Sun pool & ceiling-slot rim:** Zero banding and zero faceting; crepuscular ray bands, sunlit pressure-plate pool, ceiling-slot bloom, and tripod contact shadows match `97892efd` cleanly.
