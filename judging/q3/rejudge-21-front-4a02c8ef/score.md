# Re-Judge 21 — Tomb Front (`quality3/front`)

- **Date (MT):** Dec 11, 2026, 2:00 AM MT
- **Branch:** `quality3/front`
- **Commit (MEASURED):** `4a02c8ef6bb53fae6d9fb1386ed28346a52c758b`
- **Baseline (`242c116b`):** `2.5 / 10`
- **Previous re-judge (`b7f15c0c`):** `4.8 / 10`
- **New score:** **5.5 / 10** (`+3.0` vs baseline, `+0.7` vs previous)
- **Console errors (MEASURED):** `0`
- **Stand-ins count (MEASURED):** `0`
- **Scope check (MEASURED):** Clean — `src/world/front/*` only (plus upstream `kit/PROGRESS.md`).

## Draw Calls & Triangles (MEASURED; baseline `242c116b` UNKNOWN)
- `front-ref-rough` (rough): `49` draw calls, `71,561` triangles
- `front-fwd-rough` (rough): `49` draw calls, `71,561` triangles
- `front-back-rough` (rough): `41` draw calls, `69,162` triangles
- `front-ref-film` (film): `49` draw calls, `71,561` triangles

## Baseline Gaps Status
1. Diagonal canyon shadow slash & sunlit falling sand plumes: **FIXED** (strong diagonal shadow across sand dune/lower facade and golden falling sand wisps evoke `S02` mood).
2. Colossi anatomy, protruding door star-ball, and facade weathering: **PARTLY FIXED** (recessed sun-wheel relief and mottled sandstone facade are much better, but the Trial 4 lower-limb replacement reads as disconnected geometric cylinders/blocks below a cut-off torso waist with hanging elbows and a stray thin dark vertical stick on the right colossus).
3. Blurry dark framing canyon walls, flat sand floor, and rounded pebble boulders: **NOT FIXED** (scheduled for Trial 5).

## Three Most Visible Gaps Now
1. Colossi waist-to-knee assembly (`front-ref-film`, `front-fwd-rough`): the upper torso cuts off abruptly with a jagged dark gap above a blocky lap box; forearms read as detached tilted cylinders and knees/shins as smooth dome-capped cylinders rather than continuous weathered stone legs resting in sand (plus a stray thin dark stick near the right colossus hip).
2. Framing slot-canyon walls (`front-fwd-rough`, `front-ref-film`): still blurry, featureless dark brown-red slabs lacking S02's crisp stratified sandstone rock faces, warm bounce light, and jagged rocky silhouette.
3. Foreground sand floor & boulders (`front-fwd-rough`, `front-ref-film`): flat blurry sand lacks wind-rippled desert relief, and the dark smooth rounded boulders read as soft pebbles instead of angular fractured desert rocks.

## Cross-Unit Notes
- The smooth orange wall visible in `front-back-rough` belongs to Dig Camp (`quality3/camp`), not Tomb Front; zero penalty applied here.

## Regressions
- None observed (`0` console errors, `0` stand-ins).
