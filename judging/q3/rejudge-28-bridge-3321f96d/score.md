# Re-Judge 28 — Blade Bridge (`quality3/bridge`)

- **Date (MT):** Dec 11, 2026, 2:44 AM MT
- **Branch:** `quality3/bridge`
- **Commit (MEASURED):** `3321f96daa88e890ae67da275b5399be59334fd1`
- **Baseline (`242c116b`):** `5.5 / 10`
- **Previous re-judge (`60701bda`):** `7.4 / 10`
- **New score:** **8.0 / 10** (`+2.5` vs baseline, `+0.6` vs previous) — **FIRST UNIT TO REACH 8.0 / 10!**
- **Console errors (MEASURED):** `0`
- **Stand-ins count (MEASURED):** `0`
- **Scope check (MEASURED):** Clean — `src/world/bridge/*` only (plus upstream `kit/PROGRESS.md`).

## Draw Calls & Triangles (MEASURED; baseline `242c116b` UNKNOWN)
- `bridge-ref-rough` (rough): `206` draw calls, `1,171,163` triangles
- `bridge-fwd-rough` (rough): `196` draw calls, `1,149,282` triangles
- `bridge-back-rough` (rough): `103` draw calls, `199,597` triangles
- `bridge-ref-film` (film): `206` draw calls, `1,171,163` triangles

## Baseline Gaps Status
1. Cooler weathered sandstone chamber walls & overhead volumetric sun-shaft glow: **FIXED**
2. Hammered antique gold leaf pillars, sun emblem, and doorway patina: **FIXED**
3. Chipped, dusty broken-stone outer bridge edges & chasm brink weathering: **FIXED**

## Three Most Visible Gaps Now (Polish Toward 9.0)
1. Foreground entry ledge & chasm drop (`bridge-ref-film`): entry stone slabs along the bottom edge still have crisp straight cuts and the chasm walls drop straight into flat matte black rather than `S06`'s crumbly cracked stone entry brink, corner cobweb wisps, and shadowed stone fading into the pit.
2. Bright thin orange wall-ledge highlight line (`bridge-ref-film` lower-left, `bridge-back-rough` lower-right): a sharp orange-gold specular line runs straight along the pit wall ledge.
3. Blade sun hubs & brazier flames (`bridge-ref-film`, `bridge-fwd-rough`): central sun hubs on the swinging blades read as slightly uniform matte orange-copper instead of gleaming weathered brass, and the braziers emit slightly tall smooth yellow flame curtains.

## Cross-Unit Notes
- The white rectangle visible through the far doorway in `bridge-back-rough` belongs to Entry Ramp and is already verified fixed on `quality3/ramp` (`002f332c`); zero penalty applied.

## Regressions
- None observed (`0` console errors, `0` stand-ins).
