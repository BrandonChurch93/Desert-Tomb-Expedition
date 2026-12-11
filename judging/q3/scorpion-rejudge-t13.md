# Re-Judge 64 — Scorpion Win-Back Re-Measure (`quality3/scorpion` @ `0e057741`)

- **Date/Time:** 2026-12-11 08:21 AM MST (MEASURED via `TZ=America/Boise date`)
- **Branch / Commit:** `quality3/scorpion` @ `0e0577411d009c8e18f6bcdf0f38aaaa1361a71f`
- **Previous Status:** `7.5 / 10 PROVISIONAL` (`25b98b20`, FT FAIL `+3.41%` 30d; last PASS `7.4` at `3867be21`)
- **New Status:** **`7.5 / 10` PASS (PROVISIONAL LABEL DROPPED — ZERO PROVISIONAL SCORES REMAIN ON THE 13-UNIT BOARD!)**
- **Frame-Time Gate (`scorpion.test`, 30-draw A/B/A vs baseline `242c116b`):** **PASS (`+0.19%`)**
  - Baseline `242c116b` A1: `2542.8 ms` (167 drawCalls, 408,004 tris) (MEASURED)
  - Trial `0e057741` B1: `2522.1 ms` (168 drawCalls, 408,018 tris) (MEASURED)
  - Baseline `242c116b` A2: `2491.9 ms` (167 drawCalls, 408,004 tris) (MEASURED)
  - Baseline mean: `2517.35 ms` | Baseline spread: `2.02%` | Delta vs mean: **`+0.19%` PASS** (`+1.21%` even against the faster baseline leg `A2`, well under `+2.0%`)
- **Visual Look Check:** Side-by-side comparison of `scorpion-0e057741-sheet.jpg` vs `scorpion-25b98b20-sheet.jpg` confirms the look is unchanged. Unblocked to resume look trials (starting with Re-Judge 56 Gap 1: legible foot-tip contact shadows & billowing sand puffs).
- **Sheet:** `judging/q3/sheets/scorpion-0e057741-sheet.jpg` (93 KB, unmarked 2-up: `scorpion.test` rough + low foot-contact rough)
