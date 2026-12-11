# Re-Judge 29 — Key Room (`quality3/keyroom`)

- **Date (MT):** Dec 11, 2026, 2:59 AM MT
- **Branch:** `quality3/keyroom`
- **Commit (MEASURED):** `e64e9caa60b94dc9feb1305c1ab16c808140c6b8`
- **Baseline (`242c116b`):** `4.5 / 10`
- **Previous re-judge (`3340d33d`):** `6.3 / 10`
- **New score:** **7.0 / 10** (`+2.5` vs baseline, `+0.7` vs previous) — **MEETS 7.0 BAR (7th UNIT >= 7.0!)**
- **Console errors (MEASURED):** `0`
- **Stand-ins count (MEASURED):** `0`
- **Scope check (MEASURED):** Clean — `src/world/keyroom/*` only (plus upstream `kit/PROGRESS.md`).

## Draw Calls & Triangles (MEASURED; baseline `242c116b` UNKNOWN)
- `keyroom-ref-rough` (rough): `175` draw calls, `1,115,086` triangles
- `keyroom-fwd-rough` (rough): `173` draw calls, `1,114,742` triangles
- `keyroom-back-rough` (rough): `136` draw calls, `207,621` triangles
- `keyroom-ref-film` (film): `175` draw calls, `1,115,086` triangles

## Baseline Gaps Status
1. Moody shadowed exit door & diagonal golden torchlight shafts: **FIXED**
2. Gear alcove inset chiseled masonry & gear visibility: **PARTLY FIXED** (inset stone masonry and raised verdigris look much better, though the bright cream counterweight drum and flat black oval sill oil still distract).
3. Clean floor edges & softened pedestal seam: **FIXED** (pale baseboard strips removed, shiny plate sunk flush, pedestal edge softened).

## Three Most Visible Gaps Now (Polish Toward 8–9)
1. Gear alcove counterweight & sill oil (`keyroom-ref-film`): the bright pale cream cylinder with black bands sitting in front of the gears and the sharp flat black oval oil patch on the sill still distract compared to `S07`'s huge interlocking weathered bronze gears, dark hanging iron chain, cobwebs, and smeared grease on the stone sill.
2. Wall masonry surface roughness (`keyroom-ref-film`, `keyroom-fwd-rough`): walls still show clean uniform rectangular brick tiles with crisp thin grout lines instead of `S07`'s rough-hewn chipped ashlar blocks with irregular mortar and corner cobwebs.
3. Falling sand curtains (`keyroom-ref-film`, `keyroom-fwd-rough`): vertical sand streams off the ceiling slab corners read slightly like smooth translucent beige sheets with sparse blocky flecks rather than `S07`'s fine granular streams of falling sand and dust.

## Regressions
- None observed (`0` console errors, `0` stand-ins).
