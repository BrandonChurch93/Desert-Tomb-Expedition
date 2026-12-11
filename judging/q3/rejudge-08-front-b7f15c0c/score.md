# Re-Judge 08 — Tomb Front and Canyon (`quality3/front`)

- **Date (MT):** Dec 11, 2026, 1:02 AM MT
- **Branch:** `quality3/front`
- **Commit (MEASURED):** `b7f15c0cfbebe64e11c695b80b740f153067aa15`
- **Baseline (`242c116b`):** `2.5 / 10`
- **New score:** `4.8 / 10` (`+2.3` vs baseline)
- **Console errors (MEASURED):** `0`
- **Stand-ins count (MEASURED):** `0`
- **Scope check (MEASURED):** Clean — all changes in `src/world/front/*` only.

## Draw Calls & Triangles (MEASURED; baseline `242c116b` UNKNOWN)
- `front-ref-rough` (rough): `46` draw calls, `77,511` triangles
- `front-fwd-rough` (rough): `46` draw calls, `77,511` triangles
- `front-back-rough` (rough): `41` draw calls, `70,046` triangles
- `front-ref-film` (film): `46` draw calls, `77,511` triangles

## Baseline Gaps Status
1. Missing slot-canyon framing walls & floating tomb portal surrounded by empty beige sky voids and floating stepped pyramids (`front-fwd-rough`, `front-ref-film` vs `S02`): **FIXED**
2. Stretched blurry orange-brown canyon walls on return view (`front-back-rough`) and harsh colliding orange-vs-tan ground patchwork on approach (`front-fwd-rough`): **PARTLY FIXED** (ground patchwork completely eliminated and foreground boulders grounded; framing canyon walls remain soft/blurry rather than crisp stratified rock, and the center gap of `front-back-rough` still shows the blurry orange `camp_canyon_cliffs_hero` wall from `camp`).
3. Zero diagonal canyon shadow, zero falling sand plumes, and smooth mannequin colossi with stick fingers and floating knee blocks (`front-ref-film` vs `S02`): **NOT FIXED**

## Three Most Visible Gaps Now
1. Flat, shadowless frontal lighting across the sand dune and facade with zero diagonal canyon shadow slash and zero falling sunlit sand plumes (`front-ref-film` vs `S02`).
2. Smooth mannequin colossi with stick fingers, striped-bar lap plates, and floating cylindrical knee blocks, paired with an overly clean/smooth facade lintel and protruding 3D star-ball sun disc instead of S02's weathered carved sandstone colossi and recessed relief.
3. Soft, blurry vertical shading on the dark framing slot-canyon walls, smooth blurry sand floor with potato-like rounded brown foreground boulders, and the blurry orange `camp` wall visible in the center of `front-back-rough`.

## Regressions
- None observed.
