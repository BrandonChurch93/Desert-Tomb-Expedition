# Re-Judge 25 — Entry Ramp (`quality3/ramp`)

- **Date (MT):** Dec 11, 2026, 2:25 AM MT
- **Branch:** `quality3/ramp`
- **Commit (MEASURED):** `002f332c88e591fe0772763997dbcc69283db529`
- **Baseline (`242c116b`):** `5.0 / 10`
- **Previous re-judge (`90406947`):** `7.1 / 10`
- **New score:** **7.7 / 10** (`+2.7` vs baseline, `+0.6` vs previous) — **NEW HIGHEST SCORE SO FAR**
- **Console errors (MEASURED):** `0`
- **Stand-ins count (MEASURED):** `0`
- **Scope check (MEASURED):** Clean — `public/assets/ramp/*` and `src/world/ramp/*` only (plus upstream `kit/PROGRESS.md`).
- **Cross-unit `bridge-back-rough` verification (MEASURED):** Glowing white rectangle through the doorway is **100% GONE**, while `ramp-back-rough` preserves bright exterior canyon daylight.

## Draw Calls & Triangles (MEASURED; baseline `242c116b` UNKNOWN)
- `ramp-ref-rough` (rough): `159` draw calls, `189,540` triangles
- `ramp-fwd-rough` (rough): `153` draw calls, `172,908` triangles
- `ramp-back-rough` (rough): `112` draw calls, `121,052` triangles
- `ramp-ref-film` (film): `159` draw calls, `176,875` triangles
- `bridge-back-rough` (rough): `82` draw calls, `192,733` triangles

## Baseline Gaps Status
1. Cooler dusty limestone palette & organic chipped plaster relief: **FIXED**
2. Wide volumetric sunbeam & dusky stone-sepia depth haze: **FIXED**
3. Cross-unit `bridge-back-rough` glowing white portal: **FIXED**

## Three Most Visible Gaps Now (Polish Toward 8.5–9.0)
1. Lower-left horizontal dark bar seam between the first two dart holes (`ramp-ref-film`, `ramp-fwd-rough`) — scheduled for Trial 8.
2. Volumetric sunbeam definition (`ramp-ref-film`): wide shaft is a great improvement, though still slightly diffuse compared to `S03`'s crisp multi-ray beams slanting from a visible upper-right ceiling skylight onto a sharper sunlit floor patch around the trigger stone.
3. Painted wall figures & side sand banks (`ramp-ref-film`, `ramp-fwd-rough`): wall figures still read slightly flat/cutout-like and floor sand banks look gently scalloped rather than `S03`'s subtly carved stone relief and irregular drifted sand.

## Regressions
- None observed (`0` console errors, `0` stand-ins).
