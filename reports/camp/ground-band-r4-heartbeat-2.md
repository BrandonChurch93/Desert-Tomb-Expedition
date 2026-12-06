# Ground round 4, check-in 2 (07:26 sandbox clock, Dec 6, 2026)

Under 250 words.

## Staging in code

Commit `b140d11a537793f1aa2abc13f84cdc2debb13e14`: switch `CAMP_GROUND_COURT_FOLLOWS_DRIFT` in `src/world/camp/groundSurface.ts`. The court's sand reads (never writes) the front unit's drift mesh and is pale from the slab's rim on where the drift covers the rim. Colour only; tests hold every point, mapping and triangle of the court's ground the same. Typecheck exit 0; vitest 20 files, 177 tests, exit 0 (4 new). Trial build `d5e2649b7792` (made from the tree before the commit).

## First measure, R3 candidate `72110c660bd0` against trial (MEASURED, 1360x765, same camera)

- Run 11 facing in: my court sand's orange points 72 -> 1; the front floor's 217 -> 217. Picture changed over 1.94 % of its points.
- Run 16 facing in: mine 84 -> 14; front floor 1242 -> 1242. Changed 1.51 %.
- S02's camera (`front.test`): mine 20 -> 0. Changed 1.69 %.
- Runs 10, 14, 18 facing out: the same files, byte for byte. The outward band is untouched.
- Camp controls (`camp.test`, `exterior.camp`): the same files, byte for byte.

## Plainly

It removes my orange smear beside the pale drift when walking in. It does nothing for the band seen walking out: that is the front unit's floor. Three extra views were compared across probes of different view order and differ everywhere; that comparison is void and is being rendered again in matched order.

## Running

Stations and path on the trial; then the R3 candidate again in matched order; then the passage by keys, alone.
