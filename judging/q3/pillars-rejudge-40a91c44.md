# Re-Judge 92 — Hall of Pillars (`quality3/pillars` @ `40a91c44`)

- **Date/Time:** 2026-12-11 12:33 PM MST
- **Branch / Commit:** `quality3/pillars` @ `40a91c4470eac9f26e40ce7c6e60ace61f0c0bcc` (Trials 29–34 beyond `27e2dd6b`)
- **Score:** **9.4 / 10 PASS** (up from 9.0 at `27e2dd6b`, `+0.4`)
- **Contact Sheet:** `judging/q3/sheets/pillars-40a91c44-sheet.jpg`

## Frame-Time Gate (5-leg interleaved 30-draw A/B/A/B/A on `corridors.pillars`, vs baseline `242c116b`)
- Initial 3-leg 30d read `+3.23%` (`664.1` vs `645.5 / 641.1 ms`); immediately confirmed with 5-leg interleaved 30-draw A/B/A/B/A:
  - `base-A1` (`242c116b`): `653.0 ms` (`75` draw calls, `98,997` tris) — MEASURED
  - `trial-B1` (`40a91c44`): `656.4 ms` (`73` draw calls, `87,649` tris) — MEASURED
  - `base-A2` (`242c116b`): `640.7 ms` (`75` draw calls, `98,997` tris) — MEASURED
  - `trial-B2` (`40a91c44`): `653.8 ms` (`73` draw calls, `87,649` tris) — MEASURED
  - `base-A3` (`242c116b`): `641.7 ms` (`75` draw calls, `98,997` tris) — MEASURED
- Baseline avg `645.13 ms` (max spread `1.91%`, `< 2%`), trial avg `655.10 ms`
- Delta: **`+1.55%` PASS** (`<= +2.0%` gate; note tight `0.45%` headroom)

## Visual Assessment (vs `27e2dd6b`)
- **Oil-trough flames & side-wall charcoal soot (T30, T34):** Flames now burn with richer orange-amber tongues, wilder height variation, and rising embers, anchored by world-space charcoal soot plumes rising along the side walls behind the troughs.
- **Warm sandstone ceiling slabs, skylight rim bounce & sunbeam flares (T29, T32):** Coffered ceiling slabs catch warm skylight bounce, the forward sunbeam upper edge is softer, and mirror-bounce bloom flares add crisp optical energy.
- **Floor contact AO & dappled daylight pools (T31, T33):** Crisp grounding shadows under the oil-trough curbing and mirror pedestals plus soft dappled sunlight pools enrich the aisle floor.

## Top Three Remaining Gaps
1. **Reverse-view sunbeam opacity (`04-player-back-rough`):** Looking back toward the entry doorway, the diagonal sunbeam shaft still reads slightly dense/opaque white-cream compared to the delicate forward beam.
2. **Curbing cobweb decals (`01` / `04` / `05`):** The small pale cobweb fans along the inner oil-trough walls still read slightly bright/geometric against the warm sandstone; softer opacity and warmer dusty tint will integrate them better.
3. **Frame-time headroom (`+1.55%` on 5-leg 30d):** Only `0.45%` below the `+2.0%` gate ceiling; pair the next polish trial with a small shader/overdraw win-back to keep comfortable headroom.
