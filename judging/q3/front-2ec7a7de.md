# Re-Judge 35 — Tomb Front (`front`)

- **Timestamp:** Dec 11, 2026, 3:52 AM MT
- **Branch / Commit:** `quality3/front` @ `2ec7a7de16884e8d61c487095e6be29fc7dc7af6` (newest head when unit was reached; note Trial 12 `364d61b9` arrived mid-capture and will be judged next pass)
- **Score:** **6.9 / 10** (+0.8 vs `c15f57e2` at 6.1 / 10)
- **Frame-time gate (15-draw A/B/A vs branch point `242c116b`, `front-fwd-rough`, 1280x720 rough, MEASURED):**
  - `base-A1`: 428.0 ms median (mean 433.15 ms, 44 draw calls, 74,591 tris)
  - `front-2ec7a7de`: 404.1 ms median (mean 416.57 ms, 49 draw calls, 75,985 tris)
  - `base-A2`: 412.6 ms median (mean 423.39 ms, 44 draw calls, 74,591 tris)
  - Baseline spread: 3.66%, trial faster than BOTH baseline legs (-3.85% vs baseline mean 420.3 ms) -> **PASS** (<= +2%).
- **Sheet:** `judging/q3/sheets/front-2ec7a7de-sheet.jpg`

## What improved
- Stratified sandstone canyon walls in `front.test` and `front-fwd-rough` now show crisp horizontal sedimentary bedding instead of smooth featureless walls.
- Seated colossi legs are separated with a center gap, knee planes, shin crests, and seamless torso-to-leg color match. (Right-hip torch holder prop dropped per Lead ruling.)
- Wind-rippled drifted sand court and diagonal shadow line read cleanly.

## Top three gaps
1. **Canyon-wall silhouette & facade diagonal shadow chiaroscuro:** Framing canyon walls in `front.test` are too bright orange-red compared to the deep dark-brown canyon silhouette in `SR2 02`, and the facade lacks the sharp diagonal shadow across the left colossus and carved cliff-face rock texture on the flanking pylons and upper brow.
2. **Colossi sculptural craft & stone grain:** Arms, elbows, hands, kilt, and thin crescent collar strips still read as smooth matte beige clay rather than chiseled, pitted ancient sandstone with deeper relief and crevice shadow.
3. **Rear canyon exit (`front-back-rough`) & foreground boulders (at `2ec7a7de`):** Looking back down the canyon in `front-back-rough` reveals two flat untextured tan-brown walls meeting at a sharp vertical crease; foreground boulders at `2ec7a7de` are dark faceted maroon-red polyhedra (addressed in Trial 12 `364d61b9`, not yet in this capture).
