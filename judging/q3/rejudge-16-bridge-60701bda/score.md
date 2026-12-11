# Re-Judge 16 — Blade Bridge (`quality3/bridge`)

- **Date (MT):** Dec 11, 2026, 1:30 AM MT
- **Branch:** `quality3/bridge`
- **Commit (MEASURED):** `60701bda388fbfb3f4179e996d6e7d21a1b16084`
- **Baseline (`242c116b`):** `5.5 / 10`
- **Previous re-judge (`0efed76f`):** `6.7 / 10`
- **New score:** **7.4 / 10** (`+1.9` vs baseline, `+0.7` vs previous) — **MEETS 7.0 BAR (HIGHEST SO FAR)**
- **Console errors (MEASURED):** `0`
- **Stand-ins count (MEASURED):** `0`
- **Scope check (MEASURED):** Clean — `src/world/bridge/*` only.

## Draw Calls & Triangles (MEASURED; baseline `242c116b` UNKNOWN)
- `bridge-ref-rough` (rough): `206` draw calls, `1,170,479` triangles *(includes Key Room + Gallery ahead)*
- `bridge-fwd-rough` (rough): `196` draw calls, `1,148,734` triangles
- `bridge-back-rough` (rough): `103` draw calls, `199,049` triangles
- `bridge-ref-film` (film): `206` draw calls, `1,170,479` triangles

## Baseline Gaps Status
1. Fire-bowl flame wall clipping, dull doorway surround, and floating white/black wall block on return wall (`bridge-back-rough`): **FIXED** (roaring multi-tongued flames with zero clipping, bright champagne-gold doorway surround, grounded forged-iron pull-chain bracket & grooved pulley wheel).
2. Bright orange-plastic pendulum blades, chunky chains, clean brick walls, and bright cartoon cobwebs: **FIXED** (dark weathered bronze blades with gleaming honed worn-steel cutting bevels and crisp sunburst rays, slim oval iron chains, weathered stone walls, subtle cobwebs).
3. Smooth uniform bridge flagstones, dim fire bowls, and shallow chasm pit: **FIXED** (cracked/scarred weathered flagstones, roaring fire bowls, deeper dark chasm abyss).

## Three Most Visible Gaps Now (Polish Toward 8–9)
1. Side walls still read as slightly uniform, regular-coursed warm-tan brick blocks compared to S06's rough-hewn dusty sandstone masonry with dramatic volumetric upper sun-shafts and soft smoky chasm mist.
2. Flanking gilded columns still read slightly smooth bright yellow-gold cylinders rather than S06's dusty, distressed antique gold leaf with subtle surface wear.
3. Bridge side ledges/lip transitions into the dark chasm look slightly sharp and clean compared to S06's chipped, dusty broken-stone bridge edges.

## Cross-Unit Items (Outside `src/world/bridge/`, Not Scored Against Bridge)
- Bright horizontal rectangle seen far through the Hall of Pillars doorway on `bridge-back-rough` (Entry Ramp's daylight opening — owned by Entry Ramp; check after integration with Ramp Trial 4).
- Empty wall bracket `holder_bridge_far` on left forward wall (`src/hands/tools.ts`).
- Dark starry void through far doorway (Area 6 Key Room).

## Regressions
- None observed.
