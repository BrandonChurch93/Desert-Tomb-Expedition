# Re-Judge 97 — Tomb Front (`quality3/front` @ `6359aad8`)

- **Date/Time:** 2026-12-11 01:10 PM MST
- **Branch / Commit:** `quality3/front` @ `6359aad857729ec3624275326c7b8cf67b5ae3fd` (Trials 30–33 beyond `53af967d`)
- **Score:** **9.4 / 10 PASS** (up from 9.0 at `53af967d`, `+0.4`)
- **Contact Sheet:** `judging/q3/sheets/front-6359aad8-sheet.jpg`

## Frame-Time Gate (30-draw A/B/A on `front.test`, vs baseline `242c116b`)
- `base-A1` (`242c116b`): `494.8 ms` median (`44` draw calls, `74,591` tris) — MEASURED
- `trial-B` (`6359aad8`): `469.4 ms` median (`45` draw calls, `74,663` tris) — MEASURED
- `base-A2` (`242c116b`): `505.3 ms` median (`44` draw calls, `74,591` tris) — MEASURED
- Baseline average: `500.05 ms`, baseline spread: `2.10%` (even vs faster `base-A1 494.8 ms`, delta is `-5.13%`)
- Delta: **`-6.13%` PASS** (`<= +2.0%` gate)

## Visual Assessment (vs `53af967d`)
- **Weathered flagstone causeway & plinth sand drifts (T32, T33):** Laid sandstone flagstones emerging from wind-blown sand between the twin colossi plus natural sand banking around both throne plinths ground the tomb entrance with strong architectural presence.
- **Canyon rock micro-grain (T30):** Crisp sandstone grit restored across both flanking canyon walls removes the former smooth band look.
- **Reverse-view sunlit canyon exit atmosphere (`03-front-back-rough`, T31):** Bright sunlit desert haze with warm diagonal sunset shafts transforms the formerly flat orange slot exit.

## Top Three Remaining Gaps
1. **Facade upper cornice & crown detail (`01` / `02` / `04`):** At `6359aad8`, the heavy upper sandstone block above the star frieze still reads slightly plain (note: builder's follow-up Trial 34 at `7c8be8af` already adds the carved cavetto cornice & frieze).
2. **Reverse-view far canyon strata (`03-front-back-rough`):** Subtle distant strata lines peeking softly through the sunlit desert haze would give the reverse view even greater distance realism.
3. **Colossi crevice dust & chisel patina (`01` / `04`):** Deeper wind-blown sand-dust settling in the colossi lap/shoulder/crown crevices and subtle chisel micro-pitting would match the newly detailed flagstones and canyon walls.
