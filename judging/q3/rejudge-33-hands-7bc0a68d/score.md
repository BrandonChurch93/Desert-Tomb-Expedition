# Re-Judge 33 — Hands ()

- **Date (MT):** Dec 11, 2026, 3:06 AM MT
- **Branch:** `quality3/hands`
- **Commit (MEASURED):** `7bc0a68dde6aec63ff4244eaf232baae30bffb2f`
- **Baseline (`242c116b`):** `6.0 / 10` (previous re-judge `710ab667`: `7.2 / 10`)
- **New score:** **7.8 / 10** (`+1.8` vs baseline, `+0.6` vs `710ab667`)
- **Console errors (MEASURED):** `0`
- **Stand-ins count (MEASURED):** `0`

## Frame-Time Check (15 draws, `hands.test`, cumulative vs branch point `242c116b`, MEASURED)
- `A1` (`242c116b`): `1938.4 ms` median (`143` drawCalls, `910,358` tris)
- `B` (`7bc0a68d`): `1911.2 ms` median (`143` drawCalls, `911,654` tris)
- `A2` (`242c116b`): `1921.1 ms` median (`143` drawCalls, `910,358` tris)
- **Baseline spread:** `0.90%` (`<= 2%` — VALID). **Result:** **`-0.96%` (`1911.2 ms` vs `1929.75 ms` avg) — PASS (cumulative vs branch point)**.

## Key Room Wall Sconce Check (`keyroom-sconce-rough`, MEASURED)
- Cleanly mounted on the sandstone wall between the gear alcove and far door — riveted wrought-iron backplate, cross-bracket, and warm glow onto the ashlar wall, zero clipping or floating.

## Draw Calls & Triangles (MEASURED)
- `hands-ref-rough` / `hands-ref-film`: `143` calls, `911,654` tris (baseline: `143` / `910,358`)
- `hands-camp-rough`: `83` calls, `155,303` tris
- `hands-gallery-rough`: `221` calls, `922,780` tris
- `keyroom-sconce-rough`: `169` calls, `1,120,182` tris (baseline `keyroom.test`: `170` / `1,119,186`)

## Baseline Gap Status
- Charred oil-soaked burlap with glowing ember seams: **FIXED** (big craft upgrade inside the iron cage).
- Key Room wall sconce: **FIXED** (cleanly mounted and lit).
- Snugger pry-bar leather/copper collar & smoother hand creases: **PARTLY FIXED**.

## Three Most Visible Gaps Now (Polish toward 8.5–9.0)
1. **Hand/finger shading:** Right-hand thumb/knuckle facets and left-thumb pale-peach rim highlight read slightly polygonal in daylight (`hands-camp-rough`).
2. **Pry-bar collar ears:** Rectangular copper/leather collar band still juts out slightly wide on both sides of the hammered shaft.
3. **Sleeve cuffs:** Left-hand cuff opening could show finer woven cloth grain and deeper interior wrist shadow.

## Regressions
- None.
