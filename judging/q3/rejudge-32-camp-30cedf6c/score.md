# Re-Judge 32 — Dig Camp (`quality3/camp`)

- **Date (MT):** Dec 11, 2026, 3:25 AM MT
- **Branch:** `quality3/camp`
- **Commit (MEASURED):** `30cedf6c45e0b4534394da3e8196bfd9bf7f7800`
- **Baseline (`242c116b`):** `3.5 / 10` (previous re-judge `e86eff5c`: `7.1 / 10`)
- **New score:** **7.8 / 10** (`+4.3` vs baseline, `+0.7` vs `e86eff5c`)
- **Console errors (MEASURED):** `0`
- **Stand-ins count (MEASURED):** `0`

## Frame-Time Check (15 draws, `camp-fwd-rough`, cumulative vs branch point `242c116b`, MEASURED)
- `A1` (`242c116b`): `605.1 ms` median (`67` drawCalls, `94,255` triangles — also baseline Camp count for Lead)
- `B` (`30cedf6c`): `526.4 ms` median (`65` drawCalls, `73,720` triangles)
- `A2` (`242c116b`): `624.1 ms` median (`67` drawCalls, `94,255` triangles)
- **Result:** **`-14.4%` (`526.4 ms` vs `614.6 ms` A/B/A avg) — PASS (cumulative vs branch point)** (`-2` drawCalls, `-20,535` triangles).

## Draw Calls & Triangles (MEASURED)
- `camp-ref-rough` / `camp-ref-film`: `74` calls, `89,080` tris
- `camp-fwd-rough`: `65` calls, `73,720` tris (baseline `242c116b`: `67` calls, `94,255` tris)
- `camp-back-rough`: `52` calls, `65,775` tris
- `front-back-rough`: `37` calls, `46,907` tris (corridor completely clear)

## Baseline Gap Status
- Sunlit stratified canyon cliffs & diagonal golden sunbeams: **FIXED**.
- Weathered foreground crate with straw bed & recognizable tools: **FIXED**.
- Corridor clearance at `front-back-rough`: **FIXED** (still clear).

## Three Most Visible Gaps Now (Polish toward 8.5–9.0)
1. **Canyon cliff tiling & gap haze:** Subtle repeating horizontal texture seams on the far cliffs in `camp-back-rough`, and a flat pale-cream sky cutout in the canyon gap instead of S01's radiant sunset haze veil.
2. **Tent roof & water jugs:** Tent roof shows a mild faceted/quilted shading pattern rather than smooth woven canvas folds, and the pair of grey milk-can jugs look slightly uniform.
3. **Foreground pebbles:** Scattered desert pebbles read as small polygonal faceted chunks sitting on the sand rather than partially wind-buried sandstone chips.

## Regressions
- None.
