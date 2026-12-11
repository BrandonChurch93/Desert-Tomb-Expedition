# Re-Judge 07 — Treasury (`quality3/treasury`)

- **Date (MT):** Dec 11, 2026, 12:55 AM MT
- **Branch:** `quality3/treasury`
- **Commit (MEASURED):** `bd9f35a7721f796b2357d40fc9c813bf470c1b01`
- **Baseline (`242c116b`):** `4.0 / 10`
- **Previous re-judge (`75bf8355`):** `4.2 / 10`
- **New score:** `5.2 / 10` (`+1.2` vs baseline, `+1.0` vs previous)
- **Console errors (MEASURED):** `0`
- **Stand-ins count (MEASURED):** `0` across all 6 shots (including `05-refcam-film` after `rough -> film` switch in a single session)
- **Scope check (MEASURED):** In-unit files (`src/world/treasury/*`, `public/assets/pillars_treasury/*`) plus the two Lead-approved out-of-unit edits (`1b7b4f3e` in `src/world/pillars/geometry.ts`, `bd9f35a7` in `src/core/engine.ts`).

## Draw Calls & Triangles (MEASURED; baseline `242c116b` UNKNOWN)
- `01-refcam-rough` (rough): `51` draw calls, `84,066` triangles
- `02-player-in-rough` (rough): `46` draw calls, `77,340` triangles
- `03-player-statue-rough` (rough): `40` draw calls, `72,596` triangles
- `04-player-back-rough` (rough): `43` draw calls, `55,541` triangles
- `05-refcam-film` (film, after rough): `51` draw calls, `84,066` triangles
- `06-player-in-film` (film): `46` draw calls, `97,427` triangles

## Baseline Gaps Status
1. Severe wall z-fighting on `04-player-back-rough`, bright white threshold light-leak strip, and primitive stand-in statue + spiked-disc obstruction in `treasury.s05`: **FIXED**
2. Flat monochrome muddy orange-brown lighting and 2D printed walls vs S05's cool carved stone, dramatic chiaroscuro, and gleaming scorpion jewel: **NOT FIXED**
3. Crude foreground props (sand mound, clay jars, uniform chests) and bright floating cartoon spiderweb decals: **NOT FIXED**

## Three Most Visible Gaps Now
1. Flat monochrome orange-brown lighting and 2D printed scorpion/star wall panels instead of S05's cool carved limestone relief, deep vault shadow falloff, and directional spotlighting.
2. Dark, under-lit hero scorpion jewel inside an intact dark chest (vs S05's glowing golden scorpion jewel resting in a weathered, brightly spotlighted open chest), plus the bright blown-out square hotspot behind the left doorway torch on `04-player-back-rough` and the bright yellow altar slab in lower-right `05-refcam-film`.
3. Smooth low-detail foreground props (blob-like left sand mound, plastic-sheen clay jars, uniform wooden chests) and bright floating cartoon spiderweb decals (especially the floating web in front of the center chest and top room corners).

## Regressions
- None observed.
