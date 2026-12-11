# Re-Judge 09 — Dig Camp (`quality3/camp`)

- **Date (MT):** Dec 11, 2026, 1:05 AM MT
- **Branch:** `quality3/camp`
- **Commit (MEASURED):** `296b7a5576e02e653d1532ce00c1d290e3e03f0a`
- **Baseline (`242c116b`):** `3.5 / 10`
- **New score:** `5.4 / 10` (`+1.9` vs baseline)
- **Console errors (MEASURED):** `0`
- **Stand-ins count (MEASURED):** `0`
- **Scope check (MEASURED):** Clean — all changes in `src/world/camp/*` only.

## Draw Calls & Triangles (MEASURED; baseline `242c116b` UNKNOWN)
- `camp-ref-rough` (rough): `80` draw calls, `98,539` triangles
- `camp-fwd-rough` (rough): `71` draw calls, `83,495` triangles
- `camp-back-rough` (rough): `52` draw calls, `65,959` triangles
- `camp-ref-film` (film): `80` draw calls, `98,539` triangles

## Baseline Gaps Status
1. Flat unshaded playdough sand with zero cast shadows and missing golden sunset sky/sunbeams (`camp-fwd-rough`, `camp-back-rough`, `camp-ref-film` vs `S01`): **PARTLY FIXED** (wind-rippled sand, grounded prop/tent/crate shadows, golden upper-right sky, and warm sunbeams are all now present; sunset glare, foreground blown-sand haze, and crisp directional shadow contrast are still softer than S01).
2. Blobby low-poly blurred orange cliff curtain with rounded rock lumps and stray floating black arc: **PARTLY FIXED** (blobby orange curtain and stray black arc removed, replaced by stratified reddish-brown cliffs with an open canyon cleft and angular talus; cliff walls still read as low-poly vertically faceted stepped columns with a sharp horizontal haze band at the cliff base).
3. Duplicate lanterns on map table, flat solid-yellow straw slab in open crate, stiff flat tent canvas with stick guy-ropes, and smooth grey cylinder cans (`camp-ref-film`): **NOT FIXED**

## Three Most Visible Gaps Now
1. Foreground camp props (`camp-ref-film` vs `S01`): duplicate unlit black + glowing cylinder lanterns on the map table, flat solid-yellow straw slab inside the open crate, stiff flat triangular tent canvas with rigid stick guy-ropes, and smooth grey cylinder petrol cans.
2. Low-poly vertically faceted stepped columns on the stratified canyon cliffs (`camp-back-rough`, `camp-ref-film`) with an abrupt pale haze band along the cliff-base seam, rather than S01's naturally weathered fractured rock faces.
3. Sunset atmosphere (`camp-ref-film` vs `S01`): upper-right sun flare/rays and drifting foreground sand haze are softer than S01's bright rim-lit dust atmosphere, and the camp sand reads slightly saturated yellow-orange rather than sunlit desert beige with crisp raking shadows.

## Regressions
- None observed.
