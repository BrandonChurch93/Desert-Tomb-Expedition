# Re-Judge 24 — Dig Camp (`quality3/camp`)

- **Date (MT):** Dec 11, 2026, 2:19 AM MT
- **Branch:** `quality3/camp`
- **Commit (MEASURED):** `e86eff5c03a062b1c891a814900eb291c57501db`
- **Baseline (`242c116b`):** `3.5 / 10`
- **Previous re-judge (`b740d385`):** `6.5 / 10`
- **New score:** **7.1 / 10** (`+3.6` vs baseline, `+0.6` vs previous) — **MEETS 7.0 BAR (6th UNIT >= 7.0)**
- **Console errors (MEASURED):** `0`
- **Stand-ins count (MEASURED):** `0`
- **Scope check (MEASURED):** Clean — `src/world/camp/*` only (plus upstream `kit/PROGRESS.md`).
- **Cross-unit `front-back-rough` verification (MEASURED):** Smooth orange camp cliff wall is **100% CLEARED** from the Tomb Front straight canyon corridor (corridor opens cleanly back to the bent turn; minor sand floor z-patch at the unit seam noted for cross-unit polish).

## Draw Calls & Triangles (MEASURED; baseline `242c116b` UNKNOWN)
- `camp-ref-rough` (rough): `74` draw calls, `88,164` triangles
- `camp-fwd-rough` (rough): `65` draw calls, `72,804` triangles
- `camp-back-rough` (rough): `50` draw calls, `65,687` triangles
- `camp-ref-film` (film): `74` draw calls, `88,164` triangles
- `front-back-rough` (rough): `37` draw calls, `45,991` triangles

## Baseline Gaps Status
1. Sunlit desert beige sand palette, raking shadows, and sunset sunbeams: **FIXED** (warm beige sand ripples, crisp long shadows, golden right-side sunbeams).
2. Cross-unit camp cliff wall clipping Tomb Front straight corridor: **FIXED** (verified clear on `front-back-rough`).
3. Smooth crates & flat tent canvas: **FIXED** (weathered wooden plank crates and sun-bleached dusty khaki tent canvas with tension folds).

## Three Most Visible Gaps Now (Polish Toward 8–9)
1. Red canyon cliff masonry (`camp-ref-film`, `camp-fwd-rough`, `camp-back-rough`): cliffs still read as uniform dark rust-brown bumpy noise rather than `S01`'s tall sunlit terracotta/ochre stratified sandstone buttresses with pale sunlit crests and deep shadowy recesses.
2. Upper-right sunset burst & ground sand haze (`camp-ref-film`): sunbeams still read as a modest misty streak on the far right rather than `S01`'s radiant warm golden sunset flare fanning across the dunes plus low drifting dust around the tent base and crate.
3. Foreground equipment crate detail (`camp-ref-film`): crate planks and straw bed still read slightly crisp/clean and tools slightly dark compared to `S01`'s rustic weathered crate, bright metallic sun-dial glint, and textured straw tufts.

## Cross-Unit Notes
- The stretched orange vertical back cliff visible inside the center canyon cleft belongs to Tomb Front (`front_slot_canyon_walls`), not Dig Camp; zero penalty applied.

## Regressions
- None observed (`0` console errors, `0` stand-ins).
