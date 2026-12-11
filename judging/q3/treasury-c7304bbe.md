# Re-Judge 36 — Treasury (`treasury`)

- **Timestamp:** Dec 11, 2026, 3:58 AM MT
- **Branch / Commit:** `quality3/treasury` @ `c7304bbec300a7e05fe18d3a7ec56e2f2674b43e` (newest head when unit was reached; includes speed win-back `36d5c404`, sand mound `ae3dbcf7`, antique bronze vessels `875459f4`, doorway torch plate removal `30f6a590`)
- **Score:** **7.5 / 10** (+0.9 vs `069a8e6f` at 6.6 / 10 — clears 7.0 minimum)
- **Frame-time gate (15-draw A/B/A vs branch point `242c116b`, `02-player-in-rough`, 1280x720 rough, MEASURED):**
  - `base-walk-A1`: 896.8 ms median (mean 902.12 ms, 45 draw calls, 74,124 tris)
  - `treas-walk-c7304bbe`: 905.2 ms median (mean 909.25 ms, 46 draw calls, 74,851 tris)
  - `base-walk-A2`: 883.9 ms median (mean 897.87 ms, 45 draw calls, 74,124 tris)
  - Baseline spread: 1.45% (clean). Cumulative delta vs baseline mean (890.35 ms): **+1.67%** -> **PASS** (<= +2%).
- **Sheet:** `judging/q3/sheets/treasury-c7304bbe-sheet.jpg`

## What improved
- Lower-left sand mound now has desert silt texture, ripples, and skirt shadow, replacing the smooth pale-grey blob.
- Offering urns, bowls, and goblets on the sand mound now read as tarnished antique tomb bronze rather than glossy orange vases.
- Flat pale-grey plate and mounting blocks behind the doorway torch in `04-player-back-rough` are cleanly removed.
- Frame time recovered to +1.67% PASS with 46 draw calls and 74,851 tris.

## Top three gaps (polish toward 8.5-9)
1. **Right foreground altar slab & bright orange goblet (`05-refcam-film`):** A large smooth pinkish-grey rectangular slab and glossy orange chalice still dominate the lower-right corner of `treasury.s05`, whereas `SR2 05` frames weathered terracotta amphorae with tied cloth tops.
2. **Leaning statue finish & vault lighting (`05-refcam-film`, `02-player-in-rough`):** The leaning statue reads as bright glossy orange-copper rather than tarnished antique gold/bronze, and the upper/far vault falls into near-total black punctuated by large white bokeh-like dust orbs instead of soft dusty depth, cobwebs, and warm hero lighting on the open scorpion chest.
3. **Hero chest weathering & doorway threshold decals (`02-player-in-rough`, `04-player-back-rough`):** Chest planks look uniform rather than splintered/aged, and two flat tan triangular sand patches at the doorway threshold in `04-player-back-rough` read as clipped decals.
