# Re-Judge 12 — Entry Ramp (`quality3/ramp`)

- **Date (MT):** Dec 11, 2026, 1:17 AM MT
- **Branch:** `quality3/ramp`
- **Commit (MEASURED):** `9040694707788f6a018696df27986c34fe51f854`
- **Baseline (`242c116b`):** `5.0 / 10`
- **Previous re-judge (`da6c8e0f`):** `5.8 / 10`
- **New score:** **7.1 / 10** (`+2.1` vs baseline, `+1.3` vs previous) — **MEETS 7.0 BAR**
- **Console errors (MEASURED):** `0`
- **Stand-ins count (MEASURED):** `0`
- **Scope check (MEASURED):** Clean — `src/world/ramp/*` and `public/assets/ramp/*` only.

## Draw Calls & Triangles (MEASURED; baseline `242c116b` UNKNOWN)
- `ramp-ref-rough` (rough): `159` draw calls, `189,552` triangles
- `ramp-fwd-rough` (rough): `153` draw calls, `172,920` triangles
- `ramp-back-rough` (rough): `112` draw calls, `121,064` triangles
- `ramp-ref-film` (film): `159` draw calls, `176,887` triangles

## Baseline Gaps Status
1. Flat painted murals, boxy trigger stone, and crude brazier (`ramp-ref-film` vs `S03`): **FIXED** (deep stucco bas-relief figures/scorpions/sunbursts with directional shading, weathered trigger stone, and hero tripod brazier with multi-tongued translucent flame).
2. Dark unlit entrance void / flat cream card on return view (`ramp-back-rough`): **FIXED** (sunlit desert canyon vista + soft doorway bloom veils spilling onto the ramp floor).
3. Dark-grout tile floor grid, jagged sand-drift edges, and sharp pitch-black far-doorway void (`ramp-fwd-rough`, `ramp-ref-film`): **FIXED** (weathered limestone flagstones, feathered windblown sand drifts, and warm golden-umber atmospheric depth haze dissolving the far doorway).

## Three Most Visible Gaps Now (Polish Beyond 7.0)
1. Overall palette remains warmer golden-amber than S03's cooler dusty weathered limestone, and the relief figures still read slightly stylized/uniform rather than S03's chipped, peeling plaster and deeply sculpted figures.
2. Sunbeams still read as thin discrete diagonal streaks rather than S03's single wide volumetric sunlit dust shaft pouring from above.
3. Minor dark bracket/dart-hole seam along the lower-left wall (`ramp-fwd-rough`, `ramp-ref-film`) and slightly smooth sculpted sand-bank ripples along the baseboards.

## Regressions
- None observed.
