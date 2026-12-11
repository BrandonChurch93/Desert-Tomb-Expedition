# Re-Judge 19 — Treasury (`quality3/treasury`)

- **Date (MT):** Dec 11, 2026, 1:43 AM MT
- **Branch:** `quality3/treasury`
- **Commit (MEASURED):** `069a8e6fc0e34a49abfd1bc18933c2a622fbf6d5`
- **Baseline (`242c116b`):** `4.0 / 10`
- **Previous re-judge (`26103d9f`):** `6.3 / 10`
- **New score:** `6.6 / 10` (`+2.6` vs baseline, `+0.3` vs previous)
- **Console errors (MEASURED):** `0`
- **Stand-ins count (MEASURED):** `0` across all 6 shots (single-session `rough -> film` switch verified)
- **Scope check (MEASURED):** Clean — `src/world/treasury/*`, `public/assets/pillars_treasury/*`, plus the two Lead-approved shared edits (`1b7b4f3e`, `bd9f35a7`).

## Draw Calls & Triangles (MEASURED; identical to prior `26103d9f`; baseline `242c116b` UNKNOWN)
- `01-refcam-rough` (rough): `51` draw calls, `84,076` triangles
- `02-player-in-rough` (rough): `46` draw calls, `77,350` triangles
- `03-player-statue-rough` (rough): `40` draw calls, `72,606` triangles
- `04-player-back-rough` (rough): `43` draw calls, `55,551` triangles
- `05-refcam-film` (film, after rough): `51` draw calls, `84,076` triangles
- `06-player-in-film` (film): `46` draw calls, `97,437` triangles

## Baseline Gaps Status
1. Severe wall z-fighting on `04-player-back-rough`, bright white threshold light-leak strip, and primitive stand-in statue + spiked-disc obstruction in `treasury.s05`: **FIXED**
2. Flat monochrome muddy orange-brown lighting and 2D printed walls vs S05's cool carved stone, dramatic chiaroscuro, and gleaming scorpion jewel: **PARTLY FIXED** (cool grey-taupe stone palette, velvety dark rear chiaroscuro, warm focal spotlight on the open hero chest/lid, and gleaming golden scorpion jewel are strong; however, a pale grey rectangular plate still sits visibly behind the left doorway torch on `04-player-back-rough`, and the lower-right altar slab still dominates the foreground of `05-refcam-film`).
3. Crude foreground props (sand mound, clay jars, uniform chests) and bright floating cartoon spiderweb decals: **PARTLY FIXED** (cartoon cobwebs gone and cloth-capped clay jars weathered; however, the lower-left sand mound is still a smooth pale-grey blob and the bronze/gold offering vases on the left mound and right doorway still read bright glossy orange).

## Three Most Visible Gaps Now
1. Smooth pale-grey blob sand mound on lower-left `05-refcam-film` covered with bright glossy orange vases/bowls instead of S05's rough dusty sand/rubble pile with tarnished antique bronze vessels.
2. Distinct pale-grey rectangular plate still visible behind the left doorway torch on `04-player-back-rough` (appears to be a wall plaque/backplate mesh or unblended light card rather than wall stone).
3. Large lower-right altar slab in `05-refcam-film` still blocks the matte cloth-capped terracotta jars in the foreground corner (vs S05's unobstructed terracotta jars framing the lower right).

## Regressions
- None observed.
