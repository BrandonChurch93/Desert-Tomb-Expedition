# Re-Judge 22 — Key Room (`quality3/keyroom`)

- **Date (MT):** Dec 11, 2026, 2:06 AM MT
- **Branch:** `quality3/keyroom`
- **Commit (MEASURED):** `3340d33dc8d6b4de15a08597407118114cfc0b69`
- **Baseline (`242c116b`):** `4.5 / 10`
- **Previous re-judge (`d642d19f`):** `5.7 / 10`
- **New score:** **6.3 / 10** (`+1.8` vs baseline, `+0.6` vs previous)
- **Console errors (MEASURED):** `0`
- **Stand-ins count (MEASURED):** `0`
- **Scope check (MEASURED):** Clean — `src/world/keyroom/*` only (plus upstream `kit/PROGRESS.md`).

## Draw Calls & Triangles (MEASURED; baseline `242c116b` UNKNOWN)
- `keyroom-ref-rough` (rough): `175` draw calls, `1,114,754` triangles
- `keyroom-fwd-rough` (rough): `173` draw calls, `1,114,426` triangles
- `keyroom-back-rough` (rough): `137` draw calls, `207,657` triangles
- `keyroom-ref-film` (film): `175` draw calls, `1,114,754` triangles

## Baseline Gaps Status
1. Monochrome orange-brown wash, torch smears, and polka-dot dust motes: **PARTLY FIXED** (dust motes are crisp/fine and wall torch smears are gone, though the walls still read as clean uniformly-lit tan bricks rather than `S07`'s deep shadowy chiseled stone).
2. Swirly marble pedestal & ceiling slab with dark cap and pasted-on patches: **FIXED** (pale granular chiseled sandstone monoliths with hand-cut edges).
3. Gear alcove & moody shadowed exit door: **NOT FIXED** (scheduled for Trial 5).

## Three Most Visible Gaps Now
1. Smooth uniform tan brick walls & bright washed-out cream exit door (`keyroom-ref-film`, `keyroom-fwd-rough`): walls still look like flat tile-like bricks with even lighting and the far exit door reads like a bright pale cream panel instead of `S07`'s rough-hewn shadowy ashlar stone and dark smoky recessed exit with diagonal torchlight rays.
2. Gear recess alcove (`keyroom-ref-film`): the crisp protruding picture-frame molding and lone dark-green gear + bright cream cylinder read simple and flat compared to `S07`'s deeply recessed rough stone niche with massive interlocking verdigris-bronze gears, chains, oil grime, and cobwebs.
3. Pedestal shading & clean floor trim strips (`keyroom-ref-film`, `keyroom-fwd-rough`): pedestal top vs front face still has a flat-shaded contrast seam (plus a small shiny rectangle beside the key), and the two pale smooth baseboard strips along the left/right floor edges look like modern trim rather than dusty flagstone masonry.

## Regressions
- None observed (`0` console errors, `0` stand-ins).
