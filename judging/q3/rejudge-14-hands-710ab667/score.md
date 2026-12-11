# Re-Judge 14 — Hands, Torch and Pry Bar (`quality3/hands`)

- **Date (MT):** Dec 11, 2026, 1:23 AM MT
- **Branch:** `quality3/hands`
- **Commit (MEASURED):** `710ab6676b5e6f345b946c5972cb9a99d905672d`
- **Baseline (`242c116b`):** `6.0 / 10`
- **New score:** **7.2 / 10** (`+1.2` vs baseline) — **MEETS 7.0 BAR**
- **Console errors (MEASURED):** `0`
- **Stand-ins count (MEASURED):** `0`
- **Scope check (MEASURED):** Clean — `src/hands/*`, `public/assets/hands/*`, `public/assets/tools/*` only.

## Draw Calls & Triangles (MEASURED; baseline `242c116b` UNKNOWN)
- `hands-ref-rough` (rough): `143` draw calls, `911,654` triangles
- `hands-camp-rough` (rough): `76` draw calls, `148,107` triangles
- `hands-gallery-rough` (rough): `221` draw calls, `922,780` triangles
- `hands-ref-film` (film): `143` draw calls, `911,654` triangles
*(Counts include the full underlying scene — Gallery of Kings or Dig Camp — behind the mounted hands.)*

## Baseline Gaps Status
1. Open claw-grip right hand & dark matte silhouette pry bar missing DS P1 scraped steel and riveted leather belt loop: **FIXED** (right hand fingers wrap firmly around the pry bar cord grip; pry bar sits in crisp 3/4 profile with forged scraped-steel highlights and riveted leather belt loop).
2. Smooth clay/plastic skin shading, stiff knuckle bends, and left hand loosely clipping torch handle: **PARTLY FIXED** (weathered skin pore/mottling micro-detail, matte roughness breakup, and left hand firmly seated on the stitched leather wrap; left fingertips around the right edge of the torch handle still show slightly sharp low-poly joint creases).
3. Short soft-edged orange flame nub & flat matte mustard-yellow brass collar: **FIXED** (tall multi-tongued translucent licking flames with smoke/sparks rising from the iron cage, plus tarnished metallic antique brass collar with champagne-gold specular gleam).

## Three Most Visible Gaps Now (Polish Beyond 7.0)
1. Pry bar riveted leather belt loop sticks out as two slightly stiff flat horizontal tabs rather than a snug, curved leather strap hugging the octagonal shaft (`hands-camp-rough`, `hands-ref-film`).
2. Left hand fingertips curling around the right side of the torch handle show slightly sharp low-poly creases and minor dark-shadow pinching between fingers (`hands-camp-rough`, `hands-gallery-rough`).
3. Torch burlap bundle inside the iron cage still reads slightly clean/smooth beige in `hands-camp-rough` and `hands-ref-film` compared to DS T1's oil-soaked, charred burlap with glowing red ember seams peeking between the iron straps.

## Regressions
- None observed.
