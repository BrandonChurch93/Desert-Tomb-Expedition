# Re-Judge 31 — Burial Chamber (`quality3/burial`)

- **Date (MT):** Dec 11, 2026, 3:18 AM MT
- **Branch:** `quality3/burial`
- **Commit (MEASURED):** `9b52dcee47f5760ef37674b687b6a489008389ea`
- **Baseline (`242c116b`):** `5.0 / 10` (previous re-judge `ef208fba`: `6.4 / 10`)
- **New score:** **6.8 / 10** (`+1.8` vs baseline, `+0.4` vs `ef208fba`)
- **Console errors (MEASURED):** `0`
- **Stand-ins count (MEASURED):** `0`

## Frame-Time Check (15 draws, `burial-fwd-rough`, cumulative vs branch point `242c116b`, MEASURED)
- `A1` (`242c116b`): `728.3 ms` median (`57` drawCalls, `203,276` triangles)
- `B` (`9b52dcee`): `762.6 ms` median (`60` drawCalls, `197,354` triangles)
- `A2` (`242c116b`): `752.5 ms` median (`57` drawCalls, `203,276` triangles)
- **Result:** `+3.0%` (`762.6 ms` vs `740.4 ms` A/B/A avg) — **FAIL against 2% rule (cumulative vs branch point)** (+3 drawCalls vs baseline; needs speed win-back).

## Draw Calls & Triangles (MEASURED)
- `burial-ref-rough` / `burial-ref-film`: `60` calls, `197,354` tris
- `burial-doorway-rough`: `61` calls, `198,734` tris
- `burial-fwd-rough`: `60` calls, `197,354` tris (baseline `242c116b`: `57` calls, `203,276` tris)
- `burial-back-rough`: `223` calls, `1,200,565` tris
- `burial-mask-film`: `59` calls, `187,978` tris

## Baseline Gap Status
- Roaring rear fire wall & hammered gold wall glow: **FIXED** (`burial-ref-film` & `burial-doorway-rough` look dramatic and rich).
- Seamless billowing vault smoke: **PARTLY FIXED** (hard card edges gone, but still reads as an overly opaque bright white-grey oval in upper center rather than diffused misty haze over the starry vault).
- Mask close-up (`S11`) chin gap, floating cylinder beads, flat disc garlands, linen fold texture: **NOT FIXED**.

## Three Most Visible Gaps Now
1. **Mask close-up (`burial-mask-film`, `S11`):** Open shadow gap under the chin/neck, rigid cylindrical bead braids floating off the mummy linen, flat wood-grain-like brown linen with jagged black zigzag shadows, and flat tan disc strips instead of crisp botanical garlands.
2. **Vault smoke puff (`burial-ref-film`, `S10`):** Upper-center ceiling smoke is too bright and opaque white-grey, obscuring the starry vault instead of S10's soft atmospheric gray mist rising across the whole chamber.
3. **Foreground vessels & speed budget:** Foreground dark jars/braziers remain smooth glossy cones alongside bright cream front urns; and `burial-fwd-rough` is **+3.0% cumulative vs branch point `242c116b` (FAIL)** with +3 drawCalls.

## Regressions
- Cumulative walking-view frame time (`+3.0%` vs `242c116b`) exceeds the 2% rule (FAIL).
