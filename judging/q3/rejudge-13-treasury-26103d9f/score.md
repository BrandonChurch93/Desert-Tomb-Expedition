# Re-Judge 13 — Treasury (`quality3/treasury`)

- **Date (MT):** Dec 11, 2026, 1:20 AM MT
- **Branch:** `quality3/treasury`
- **Commit (MEASURED):** `26103d9fb88694a1464905c9ae16e13459195c9c`
- **Baseline (`242c116b`):** `4.0 / 10`
- **Previous re-judge (`bd9f35a7`):** `5.2 / 10`
- **New score:** `6.3 / 10` (`+2.3` vs baseline, `+1.1` vs previous)
- **Console errors (MEASURED):** `0`
- **Stand-ins count (MEASURED):** `0` across all 6 shots (single-session `rough -> film` switch verified)
- **Scope check (MEASURED):** Clean — `src/world/treasury/*`, `public/assets/pillars_treasury/*`, plus the two Lead-approved shared edits (`1b7b4f3e` in `src/world/pillars/geometry.ts`, `bd9f35a7` in `src/core/engine.ts`).

## Draw Calls & Triangles (MEASURED; baseline `242c116b` UNKNOWN; prior `bd9f35a7` 40–51 calls / 55,541–97,427 tris)
- `01-refcam-rough` (rough): `51` draw calls, `84,076` triangles
- `02-player-in-rough` (rough): `46` draw calls, `77,350` triangles
- `03-player-statue-rough` (rough): `40` draw calls, `72,606` triangles
- `04-player-back-rough` (rough): `43` draw calls, `55,551` triangles
- `05-refcam-film` (film, after rough): `51` draw calls, `84,076` triangles
- `06-player-in-film` (film): `46` draw calls, `97,437` triangles

## Baseline Gaps Status
1. Severe wall z-fighting on `04-player-back-rough`, bright white threshold light-leak strip, and primitive stand-in statue + spiked-disc obstruction in `treasury.s05`: **FIXED**
2. Flat monochrome muddy orange-brown lighting and 2D printed walls vs S05's cool carved stone, dramatic chiaroscuro, and gleaming scorpion jewel: **PARTLY FIXED** (cool grey-taupe stone palette, velvety dark rear chiaroscuro falloff, and gleaming golden scorpion jewel are major upgrades; however, the lower-right altar slab in `05-refcam-film` is over-bright cream-white, the blown-out white rectangle behind the left doorway torch on `04-player-back-rough` stands out sharply, and the open hero chest itself is slightly dim compared to S05's spotlighted chest rim/lid).
3. Crude foreground props (sand mound, clay jars, uniform chests) and bright floating cartoon spiderweb decals: **PARTLY FIXED** (all bright floating cartoon spiderweb decals are gone and replaced with subtle corner cobwebs; smooth grey-white left sand mound and glossy orange terracotta jars/vessels still need dusty matte weathering).

## Three Most Visible Gaps Now
1. Over-bright cream-white foreground altar slab in lower-right `05-refcam-film` stealing visual focus from the hero chest, paired with the blown-out white rectangular card behind the left doorway torch on `04-player-back-rough`.
2. Smooth flat grey-white blob sand mound on lower-left `05-refcam-film` and glossy bright-orange vessels/terracotta jars instead of S05's rough dusty sand/rubble pile and matte cracked desert terracotta jars.
3. Hero open chest & lid remain slightly dim in `05-refcam-film` compared to S05's warm directional spotlight pooling across the open chest lid, weathered wood grain, and golden scorpion jewel.

## Regressions
- None observed (the cooler wall palette makes the pre-existing white card behind the left doorway torch on `04-player-back-rough` and the bright right altar slab in `05-refcam-film` more noticeable).
