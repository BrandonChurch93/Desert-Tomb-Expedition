# Re-Judge 39 — Tomb Front (`front`)

- **Timestamp:** Dec 11, 2026, 4:18 AM MT
- **Branch / Commit:** `quality3/front` @ `87e7086e05f6bdf0b118c215b5d51163ab101d19` (newest head when unit was reached; includes Trial 12 warm sandstone boulders + Trial 13 diagonal canyon shadow chiaroscuro)
- **Score:** **7.2 / 10** (+0.3 vs `2ec7a7de` at 6.9 / 10 — cleanly clears 7.0 minimum!)
- **Frame-time gate (15-draw A/B/A vs branch point `242c116b`, `front-fwd-rough`, 1280x720 rough, MEASURED):**
  - `base-A1`: 404.0 ms median (mean 418.04 ms, 44 draw calls, 74,591 tris)
  - `front-87e7086e`: 398.9 ms median (mean 408.67 ms, 49 draw calls, 75,985 tris)
  - `base-A2`: 404.6 ms median (mean 416.56 ms, 44 draw calls, 74,591 tris)
  - Baseline spread: 0.15% (clean). Cumulative delta vs baseline mean (404.3 ms): **-1.34%** (faster than both baseline legs) -> **PASS** (<= +2%).
- **Sheet:** `judging/q3/sheets/front-87e7086e-sheet.jpg`

## What improved
- Diagonal canyon shadow chiaroscuro across the upper-left frieze, left colossus, and lower doorway/solar medallion dramatically improves `front.test` contrast against `SR2 02`.
- Foreground loose boulders shifted from dark maroon-red to warm dusty ochre-tan desert sandstone matching the sand court.
- Frame time remains a clean -1.34% PASS (0.15% baseline spread).

## Top three gaps (polish toward 8-8.5)
1. **Framing canyon wall silhouette (`front-ref-film`) & flat rear canyon exit (`front-back-rough`):** Framing canyon walls in `front.test` still read too bright orange-red compared to `SR2 02`'s deep dark-brown canyon silhouette (Trial 14 target), and `front-back-rough` still shows two flat untextured tan-brown walls meeting at a sharp vertical crease behind the player.
2. **Smooth clay-like colossi arms & flanking pylons (`front-ref-film`):** Colossi arms, hands, kilt, thin collar strips, and flanking pylon buttresses still read as smooth matte beige clay rather than chiseled, pitted ancient sandstone with carved strata and crevice grain.
3. **Foreground boulder faceting (`front-fwd-rough`):** The warm sandstone color is much better, but the left foreground boulder still shows visible low-poly flat triangular facets.
