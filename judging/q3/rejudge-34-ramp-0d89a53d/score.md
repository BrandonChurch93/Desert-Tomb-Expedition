# Re-Judge 34 — Entry Ramp (`quality3/ramp`)

- **Date (MT):** Dec 11, 2026, 3:11 AM MT
- **Branch:** `quality3/ramp`
- **Commit (MEASURED):** `0d89a53dfc8f19c95e09a3d758d1b6f877e1ccc9`
- **Baseline (`242c116b`):** `5.0 / 10` (previous re-judge `002f332c`: `7.7 / 10`)
- **New score:** **8.4 / 10** (`+3.4` vs baseline, `+0.7` vs `002f332c`) — **NEW #1 UNIT ON SCOREBOARD**
- **Console errors (MEASURED):** `0`
- **Stand-ins count (MEASURED):** `0`

## Frame-Time Check (15 draws, `ramp-fwd-rough`, cumulative vs branch point `242c116b`, MEASURED)
- `A1` (`242c116b`): `598.9 ms` median (`127` drawCalls, `167,574` tris)
- `B` (`0d89a53d`): `619.0 ms` median (`136` drawCalls, `175,264` tris)
- `A2` (`242c116b`): `606.1 ms` median (`127` drawCalls, `167,574` tris)
- **Baseline spread:** `1.19%` (`<= 2%` — VALID). **Result:** **`+2.74%` (`619.0 ms` vs `602.5 ms` avg) — FAIL against 2% rule (cumulative vs branch point)** (`+9` drawCalls vs baseline; Trial 12 sand-drift additions pushed drawCalls back up from Trial 11's 117 to 136).

## Draw Calls & Triangles (MEASURED)
- `ramp-ref-rough`: `139` calls, `191,464` tris (baseline `ramp.test`: `130` / `183,774`)
- `ramp-fwd-rough`: `136` calls, `175,264` tris (baseline: `127` / `167,574`)
- `ramp-back-rough`: `95` calls, `122,982` tris
- `ramp-ref-film`: `139` calls, `178,799` tris
- `bridge-back-rough`: `82` calls, `192,733` tris (still clean, zero bright rectangle)

## Baseline Gap Status
- True 3D carved-stucco bas-relief wall figures, sunbursts, and scorpions: **FIXED** (outstanding sculptural depth and hairline plaster cracks).
- Crisper multi-ray sun shaft & dust motes: **FIXED**.
- Organic scalloped warm-ochre sand drifts along baseboards: **FIXED**.
- Lower-left dart-hole bar seam: **FIXED**.

## Three Most Visible Gaps Now (Polish toward 9.0)
1. **Cumulative frame time (+2.74% FAIL):** Merge Trial 12's sand-drift meshes to recover the ~9 drawCalls added over baseline () and bring  back under .
2. **Dark far doorway haze & floor trigger slab:** The far doorway at the bottom of the ramp is a uniform soft brown-black gradient rather than showing a faint glimpse of the Pillars chamber threshold, and the central trigger slab edges look slightly crisp/new compared to S03's worn stone.
3. **Foreground brazier silhouette ():** The tripod bowl rim shows a slightly bright white rim edge against the glowing embers rather than blackened cast iron.

## Regressions
- Cumulative walking-view frame time ( vs ) exceeds the 2% rule (FAIL).
