# Re-Judge 95 — Scorpion (`quality3/scorpion` @ `275991ca`)

- **Date/Time:** 2026-12-11 12:57 PM MST
- **Branch / Commit:** `quality3/scorpion` @ `275991ca43aba168bc28bfb83c123fa339d434ae` (Trials 19–21 beyond `8dfe3caf`)
- **Score:** **9.1 / 10 PASS** (up from 8.8 at `8dfe3caf`, `+0.3` — 11th unit at 9.0+!)
- **Contact Sheet:** `judging/q3/sheets/scorpion-275991ca-sheet.jpg`

## Frame-Time Gate (30-draw A/B/A on `scorpion.test`, vs baseline `242c116b`)
- `base-A1` (`242c116b`): `2542.0 ms` median (`167` draw calls, `408,004` tris) — MEASURED
- `trial-B` (`275991ca`): `2571.0 ms` median (`168` draw calls, `408,022` tris) — MEASURED
- `base-A2` (`242c116b`): `2542.4 ms` median (`167` draw calls, `408,004` tris) — MEASURED
- Baseline average: `2542.20 ms`, baseline spread: `0.02%` (`< 2%`, ultra-tight)
- Delta: **`+1.13%` PASS** (`<= +2.0%` gate)

## Visual Assessment (vs `8dfe3caf`)
- **Wet obsidian-amber telson & aculeus needle (T20):** The venom bulb and curved stinger now gleam with lacquered obsidian-amber contrast and a razor-sharp Fresnel silhouette edge against the dark lapis wall.
- **Close-up foreground pincer (T19):** Split-normal smoothing and seamless 3D obsidian chitin granulation eliminate the former stretched grey-orange specular blotch in `03-scorpion-side-rough`.
- **Leg joint crevice dust & chitin ridge highlights (T21):** Crisp ridge highlights and tucked sandstone dust separate the armored leg segments cleanly across both wide and forward shots.

## Top Three Remaining Gaps
1. **Close-up pincer micro-bump vs faceting (`03-scorpion-side-rough`):** A few soft low-poly specular diamond facets still show on the close-up outer pincer shell; finer micro-bump normal perturbation / roughness variation will mask the triangulation completely.
2. **Foot-tip sand-dust puffs (`01` / `02` / `04`):** The translucent dusty tufts around the front tarsus tips still read slightly fuzzy; tightening them into crisper displaced floor shadow/sand-clump contact will ground the legs even more convincingly.
3. **Under-thorax shadow & chelicerae/ocelli glint (`01` / `02`):** Deepening the dark shadow occlusion directly beneath the central belly while adding a tiny glint on the front chelicerae tips and ocelli eyes will sharpen player-distance menace.
