# Re-Judge 37 — Scorpion (`scorpion`)

- **Timestamp:** Dec 11, 2026, 4:07 AM MT
- **Branch / Commit:** `quality3/scorpion` @ `e79f5ac5af95d7ecec589aa67b28314053fd0bb3` (newest head when unit was reached)
- **Score:** **7.4 / 10** (+0.9 vs `235a5269` at 6.5 / 10 — look clears 7.0, frame time needs win-back)
- **Frame-time gate (15-draw A/B/A vs branch point `242c116b`, `scorpion-fwd-rough`, 1280x720 rough, MEASURED):**
  - `base-A1`: 2485.7 ms median (mean 2508.37 ms, 156 draw calls, 407,982 tris)
  - `scorp-e79f5ac5`: 2546.0 ms median (mean 2560.68 ms, 158 draw calls, 408,090 tris)
  - `base-A2`: 2500.1 ms median (mean 2509.32 ms, 156 draw calls, 407,982 tris)
  - Baseline spread: 0.58% (clean). Cumulative delta vs baseline mean (2492.9 ms): **+2.13%** -> **FAIL** (> +2% by 0.13%).
- **Sheet:** `judging/q3/sheets/scorpion-e79f5ac5-sheet.jpg`

## What improved
- Side-view close-torch claw specular blowout (`scorpion-side-rough`) is cleanly fixed: the foreground claw now holds controlled matte-satin roll-off.
- Dorsal carapace ridge catchlights, dark splayed arachnid legs, sharp forked pincers, and towering tail/stinger silhouette read much stronger against the hall.
- Subtle warm backdrop dust haze helps separate the scorpion silhouette from the rear doorway and blue wall.

## Top three gaps
1. **Frame-time gate (+2.13% FAIL):** Merge or trim the extra 2 draw calls / alpha overdraw from Trial 8's floor dust clouds to recover <= +2% vs branch point.
2. **Floor dust cloud texture & foot-tip puffs (`scorpion-ref-film`, `scorpion-fwd-rough`):** The under-belly dust currently reads as a smooth flat tan oval haze rather than textured, billowing sand puffs erupting around the front foot tips and lower legs (`SR3 09`).
3. **Pincer rim-light & dorsal crevice dust (`scorpion-ref-film`):** The giant pincer palms still read fairly uniform dark matte charcoal compared to `SR3 09`'s gleaming wet-obsidian claws catching warm torch rim-light and dusty-tan sediment in the dorsal carapace crevices.
