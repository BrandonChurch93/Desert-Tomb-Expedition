# Re-Judge 40 — Blade Bridge (`bridge`)

- **Timestamp:** Dec 11, 2026, 4:25 AM MT
- **Branch / Commit:** `quality3/bridge` @ `db775b91eface5abab48407a828c34ad0605d91c` (newest head when unit was reached; includes Trials 9–13)
- **Score:** **8.5 / 10** (+0.5 vs `3321f96d` at 8.0 / 10 — new #1 unit!)
- **Frame-time gate (15-draw A/B/A vs branch point `242c116b`, `bridge-fwd-rough`, 1280x720 rough, MEASURED):**
  - `base-A1`: 1814.2 ms median (mean 1805.54 ms, 196 draw calls, 1,144,938 tris)
  - `bridge-db775b91`: 1778.8 ms median (mean 1786.55 ms, 196 draw calls, 1,149,798 tris)
  - `base-A2`: 1804.4 ms median (mean 1809.31 ms, 196 draw calls, 1,144,938 tris)
  - Baseline spread: 0.54% (clean). Cumulative delta vs baseline mean (1809.3 ms): **-1.69%** (faster than both baseline legs) -> **PASS** (<= +2%).
- **Sheet:** `judging/q3/sheets/bridge-db775b91-sheet.jpg`

## What improved
- Cracked, chipped limestone foreground entry ledge slabs now match the weathered bridge deck.
- Chasm walls fade naturally into deep pit shadow, and the bright orange emissive strip on the left pit wall ledge is cleanly removed.
- Gleaming weathered antique brass blade sun hubs and compact multi-tongued roaring brazier flames elevate the hero metalwork and firelight warmth.
- Frame time is a clean -1.69% PASS (0.54% baseline spread).

## Top three gaps (polish toward 9.0-9.5)
1. **Left-wall pulley bracket & foreground corner cobwebs (`bridge-ref-film`, `bridge-fwd-rough`):** The thin black pulley bracket on the left wall still reads slightly detached (Trial 14 target), and delicate dusty cobwebs in the lower-left/lower-right entry corners (`SR3 06`) would frame the foreground brink.
2. **Overhead golden dust shaft & atmospheric haze (`bridge-ref-film`, `bridge-fwd-rough`):** A broader soft ceiling dust shaft washing over the far golden portal and columns would match `SR3 06`'s dusty depth and soften the stark black open doorway contrast.
3. **Side masonry weathering (`bridge-ref-film`, `bridge-fwd-rough`):** Side ashlar courses are slightly cleaner/more uniform than the richly chipped bridge deck; subtle block wear and brazier soot would tie walls and floor together.
