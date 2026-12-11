# Re-Judge 86 — Tomb Front (`quality3/front` @ `53af967d`)

- **Date / Time (MT):** 2026-12-11, 11:41 AM MST (`TZ=America/Boise`)
- **Branch / Commit:** `quality3/front` @ `53af967d1457d211fd8a96c360645c03d35be5e2` (Trials 22–29)
- **Previous Judged Head:** `1b48b063` (Re-Judge 72 — `8.3 / 10 PASS`, `+1.91%`)
- **Contact Sheet:** `judging/q3/sheets/front-53af967d-sheet.jpg` (unmarked 2x2: `01-front-ref-rough`, `02-front-fwd-rough`, `03-front-back-rough`, `04-front-ref-film`)
- **Score:** **9.0 / 10 PASS** (`+0.7` vs `8.3` at `1b48b063` — 8th unit to reach 9.0+!)

## Frame-Time Gate (MEASURED, 30 draws/leg A/B/A vs `242c116b`)

- View: `front.test`
- `base-A1` (`242c116b`): median `482.6 ms` (`44` draw calls, `74,591` tris)
- `trial-B` (`53af967d`): median `427.4 ms` (`44` draw calls, `74,179` tris; `+0` draw calls, `-412` tris)
- `base-A2` (`242c116b`): median `497.4 ms` (`44` draw calls, `74,591` tris)
- Baseline mean: `490.00 ms` | Baseline spread: `3.02%` (even vs faster `base-A1` `482.6 ms`, `trial-B` is `-11.44%` faster)
- **Cumulative delta vs baseline mean:** **`-12.78%` — PASS**

## Ordered 4-Part Trial 24 Win-Back Loss Check (side-by-side vs pre-T24 `1b48b063`)

1. **Cast shadows on facade & door (`receiveShadow=false`):** **ZERO visible loss.** The diagonal analytic canyon shadow across the left pylon, left colossus, and lower-left door is 100% intact, and the under-lintel and vertical door-seam shadows are sharper than `1b48b063`.
2. **Facade & door highlights (`MeshStandardMaterial` -> `MeshLambertMaterial`):** **ZERO visible loss.** Matte desert sandstone, carved 16-ray solar wheel, and frieze look richer and more sculpted than `1b48b063`.
3. **Canyon rock detail (3rd noise tap removed):** **Minor smoothing noted.** While T25+T26 horizontal sedimentary strata and near-wall bounce are a huge overall upgrade over `1b48b063`'s crushed black framing walls, the sunlit inner canyon rock flanking the pylons reads slightly smoother/more painterly-banded than `1b48b063`'s fine gritty rock texture. With `-12.78%` headroom, restoring a fine high-frequency micro-grain tap on top of the horizontal strata is recommended.
4. **Sand ripple (4 -> 2 sin calls):** **ZERO visible loss.** Forecourt and shadowed canyon-floor wind ripples remain equally crisp and legible.

## Visual Highlights (T22–T29)

- **Carved 16-ray solar wheel & doorway relief (T22):** Bold, deeply chiseled central solar wheel with crisp bevel catchlights and deep vertical door-seam/under-lintel shadow recesses.
- **Sculpted seated colossi (T23 + T29):** Massive upgrade — articulated headcloth/crown, brow/nose/mouth facial planes, sculpted collars, distinct hands on knees, carved throne panels, and grounded sandstone bases/toes.
- **Lifted stratified canyon walls & faceted boulders (T25–T27):** Eliminated crushed black framing walls in `02-front-fwd-rough` and `03-front-back-rough`, with readable horizontal strata and crisp angular foreground boulders.

## Top Three Gaps (for 9.2+)

1. **Canyon rock micro-grain (T24 item 3):** Restore fine high-frequency sandstone grain over the T25/T26 horizontal strata on the canyon walls so the sunlit rock next to the pylons matches `1b48b063`'s gritty micro-texture while keeping the bold layering.
2. **Reverse-view canyon exit atmosphere (`03-front-back-rough`):** Break up the slightly flat orange-brown sky/exit backdrop with subtle desert-horizon stratification or sunlit canyon-mouth haze gradient.
3. **Colossi throne-plinth sand blending:** Soft wind-blown sand aprons drifting lightly against the newly sculpted throne plinth bases to marry them even more organically into the forecourt sand.
