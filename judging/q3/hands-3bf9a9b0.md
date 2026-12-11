# Re-Judge 50 — Hands (`hands`)

- **Timestamp:** Dec 11, 2026, 5:56 AM MT
- **Branch / Commit:** `quality3/hands` @ `3bf9a9b00ea0ab4c4faf2e509a87a9b93a9d8f8c` (newest head when unit was reached; includes Trials 8–13)
- **Score:** **8.5 / 10** (+0.7 vs `7bc0a68d` at 7.8 / 10 — ties for #1 overall!)
- **Frame-time gate (15-draw A/B/A vs branch point `242c116b`, `hands.test`, 1280x720 rough, MEASURED):**
  - `A1` 2013.8 ms / `3bf9a9b0` 1982.9 ms / `A2` 2002.3 ms (143 draw calls, 911,654 tris vs 143 / 910,358).
  - Baseline spread: 0.57% (crystal clean). Cumulative delta vs baseline mean (2008.05 ms): **-1.25%** (faster than both baseline legs) -> **PASS**.
- **Sheet:** `judging/q3/sheets/hands-3bf9a9b0-sheet.jpg`

## What improved
- Khaki-olive woven canvas sleeves (`T8`), refined cuff grain (`T12`), and interior wrist/cuff occlusion shadow (`T13`) read cleanly and authentically in both daylight and underground torchlight.
- Smoothed thumb/knuckle normals (`T9`), dorsal knuckle creases and tendon shading (`T11`), and tightened pry-bar leather collar (`T10`) close all three prior gaps while running -1.25% faster than branch point.

## Top three gaps (polish toward 9.0)
1. **Left wrist cuff seam bright patch (`01-hands-ref-film`):** In `hands.test`, a tiny pale triangular specular/seam highlight sits at the left cuff opening near the lower-left edge.
2. **Pry-bar hook outer curve faceting (`01-hands-ref-film`, `04-hands-torch-film`):** The curved iron claw still reads slightly blocky/faceted along its outer bend compared to the crisp detail of the torch cage.
3. **Warm torch-bounce tint on right hand (`01-hands-ref-film`):** A subtle warm firelight bounce on the inner side of the right hand and pry-bar in dark rooms would tie both hands even more tightly into the carried torchlight.
