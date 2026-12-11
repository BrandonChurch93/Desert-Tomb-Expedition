# Re-Judge 44 — Burial Chamber (`burial`)

- **Timestamp:** Dec 11, 2026, 5:12 AM MT
- **Branch / Commit:** `quality3/burial` @ `fb6a6a842dd40478259a32421c76eb35a34be67e` (newest head when unit was reached; includes Trials 12–14: weathered S10 jars, draped linen bolster, 3D curled dried lotus rosettes)
- **Score:** **8.1 / 10** (+0.5 vs `d6479e0e` at 7.6 / 10)
- **Frame-time gate (vs branch point `242c116b`, 1280x720 rough, MEASURED):**
  - `burial.walker` initial 30-draw A/B/A: `A1` 1098.3 ms / `fb6a6a84` 1113.5 ms / `A2` 1074.7 ms (2.17% baseline spread, +2.49% vs mean — noisy host spike during B).
  - `burial.walker` confirmation 15-draw A/B/A: `cA1` 1144.7 ms / `fb6a6a84` 1069.8 ms / `cA2` 1125.4 ms (63 draw calls, 171,352 tris vs 62 / 206,022). Baseline spread 1.70% (clean), cumulative delta **-5.75%** (faster than both baseline legs) -> **PASS**.
  - `burial.test` 30-draw A/B/A: `A1` 104.6 ms / `fb6a6a84` 101.6 ms / `A2` 107.8 ms (28 draw calls, 145,966 tris vs 28 / 157,814) -> **-4.33% PASS**.
- **Sheets:** `judging/q3/sheets/burial-fb6a6a84-s10-sheet.jpg`, `judging/q3/sheets/burial-fb6a6a84-s11-sheet.jpg`

## What improved
- Trial 13 completely replaces the stiff rectangular pillow board with a soft, organic draped antique linen bolster cradling the funerary mask.
- Trial 14 replaces the flat brown disc garland sticks with lush 3D curled dried lotus rosettes draping naturally down both shoulders like `SR1 11`.
- Trial 12 adds matte weathering and tomb patina to the S10 foreground jars; frame time stays cleanly faster than branch point.

## Top three gaps (polish toward 8.5-9)
1. **S11 mask gold/enamel patina & interior atmosphere (`03-burial-mask-film`):** The gold face, neck gorget, and collar enamels still look bright and newly polished compared to `SR1 11`'s patinated hammered antique gold, tarnished grooves, and warm dusty light shafts; the interior granite box walls also read heavily white-speckled vs `SR1 11`'s dark soot-weathered granite.
2. **S10 bright cobalt vault & sparse smoke (`01-burial-s10-film`, `02-burial-walker-rough`):** The vaulted ceiling blue reads as a bright royal-cobalt band (with a flat rectangular ceiling panel visible overhead in `burial.walker`) rather than `SR2 10`'s deep smoky midnight-blue vault with rich rising fire haze.
3. **S10 dark foreground braziers & flat floor sand decals (`01-burial-s10-film`, `04-burial-mummy-film`):** The two flanking foreground brazier bowls still read as dark silhouettes, and the floor tiles in `burial.mummy.close` show flat dark-outlined sand patches rather than gritty continuous dust.
