# Re-Judge 27 — Tomb Front (`quality3/front`)

- **Date (MT):** Dec 11, 2026, 2:38 AM MT
- **Branch:** `quality3/front`
- **Commit (MEASURED):** `c15f57e2c03168492af1d4f5bc0c865bc649dfd4`
- **Baseline (`242c116b`):** `2.5 / 10`
- **Previous re-judge (`4a02c8ef`):** `5.5 / 10`
- **New score:** **6.1 / 10** (`+3.6` vs baseline, `+0.6` vs previous)
- **Console errors (MEASURED):** `0`
- **Stand-ins count (MEASURED):** `0`
- **Scope check (MEASURED):** Clean — `src/world/front/*` only (plus upstream `kit/PROGRESS.md`).

## Draw Calls & Triangles (MEASURED; baseline `242c116b` UNKNOWN)
- `front-ref-rough` (rough): `49` draw calls, `72,537` triangles
- `front-fwd-rough` (rough): `49` draw calls, `72,537` triangles
- `front-back-rough` (rough): `41` draw calls, `69,370` triangles
- `front-ref-film` (film): `49` draw calls, `72,537` triangles

## Baseline Gaps Status
1. Colossi waist-to-knee & arm continuity: **PARTLY FIXED** (broken elbows/floating forearms are fixed, but limbs/waist still read as smooth geometric tubes and faceted wrap, and the thin dark stick under the right colossus's right arm is still present).
2. Framing slot-canyon walls: **PARTLY FIXED** (warmer tone and jagged edge silhouette, but the wall texture itself is still heavily blurred/stretched low-frequency orange-brown rather than crisp dark-shadowed craggy sandstone).
3. Foreground sand floor & boulders: **PARTLY FIXED** (wind-rippled sand relief is a big upgrade; boulders now have angular silhouettes but are untextured flat-shaded solid brown polygons).

## Three Most Visible Gaps Now
1. Blurry low-resolution framing canyon walls (`front-fwd-rough`, `front-ref-film`): the left and right canyon walls still show a heavily smeared low-frequency orange-brown texture instead of `S02`'s crisp, dark-shadowed, fractured sandstone rock faces framing the sunlit tomb.
2. Colossi sculptural craft & stray stick (`front-ref-film`, `front-fwd-rough`): the lofted arms, knees, and faceted waist wrap still read as smooth geometric tubes/prism rather than thick chiselled weathered sandstone buried in sand, and a thin dark vertical stick still hangs under the right colossus's right arm.
3. Flat-shaded untextured foreground boulders (`front-fwd-rough`): the angular boulders look like solid untextured low-poly brown crystals lacking weathered sandstone grain, crevices, and grounded sand accumulation.

## Regressions
- None observed (`0` console errors, `0` stand-ins).
