# Re-Judge 49 — Hall of Pillars (`pillars`)

- **Timestamp:** Dec 11, 2026, 5:48 AM MT
- **Branch / Commit:** `quality3/pillars` @ `5eea699412297366d316eebeed67e5eb06bfcd71` (newest head when unit was reached; includes Trials 10–16)
- **Score:** **8.2 / 10 PROVISIONAL** (+0.7 vs `bece78b5` at 7.5 / 10; last passing score 7.5 stands until frame-time win-back passes)
- **Frame-time gate (15-draw A/B/A vs branch point `242c116b`, `pillars.s04`, 1280x720 rough, MEASURED):**
  - `A1` 1818.3 ms / `5eea6994` 1866.4 ms / `A2` 1811.8 ms (94 draw calls, 109,894 tris vs 96 / 120,858).
  - Baseline spread: 0.36% (crystal clean). Cumulative delta vs baseline mean (1815.05 ms): **+2.83%** -> **FAIL** (> +2% cumulative; shader/overdraw cost exceeds branch point despite fewer tris/draw calls).
- **Sheet:** `judging/q3/sheets/pillars-5eea6994-sheet.jpg`

## What improved
- Ragged fractured limestone oculus (`T11`) + blazing desert-sky aperture (`T16`) look super faithful to `SR1 04`.
- Dark weathered antique bronze mirror backs (`T13`), carved far-door registers (`T12`), incandescent cream-gold oil-line flame cores (`T14`), and feathered sunlit floor sand drifts (`T10`/`T15`) all elevate the hall noticeably.

## Top three gaps (win-back required first)
1. **REQUIRED frame-time win-back:** Bring `pillars.s04` (+2.83% FAIL, 0.36% baseline spread) back <= +2% vs branch point `242c116b` by trimming fragment/overdraw cost (flame plumes, alpha-masked floor sand discs, or beam/oculus passes).
2. **Brighter volumetric sunbeam & golden bounce onto far door (`01-pillars-s04-film`):** The diagonal sun shaft and mirror-to-mirror bounce beams are still faint compared to `SR1 04`'s blazing beam lighting the mirrors and far golden sun-disc; the far wall & door sit too dark.
3. **Grittier stone floor wear, trough-base cobwebs, & column gold-leaf patina (`01-pillars-s04-film`):** The central aisle reads slightly smooth with scattered pebbles vs `SR1 04`'s dusty pitted stone flags, wispy cobwebs along the trough footings, and hammered gold-leaf sheen on the upper column drums.
