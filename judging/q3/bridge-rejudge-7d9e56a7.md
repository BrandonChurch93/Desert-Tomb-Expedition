# Re-Judge 94 — Blade Bridge (`quality3/bridge` @ `7d9e56a7`)

- **Date/Time:** 2026-12-11 12:47 PM MST
- **Branch / Commit:** `quality3/bridge` @ `7d9e56a7265cb40ddcb42b9b2cd224b90a925531` (Trials 28–31 + win-back beyond `eaa02f88`)
- **Score:** **9.6 / 10 PASS** (up from 9.5 at `eaa02f88`, `+0.1` — 3-way tie #1!)
- **Contact Sheet:** `judging/q3/sheets/bridge-7d9e56a7-sheet.jpg`

## Frame-Time Gate (30-draw A/B/A on `bridge.test`, vs baseline `242c116b`)
- `base-A1` (`242c116b`): `2265.8 ms` median (`206` draw calls, `1,166,683` tris) — MEASURED
- `trial-B` (`7d9e56a7`): `2247.8 ms` median (`206` draw calls, `1,172,315` tris) — MEASURED
- `base-A2` (`242c116b`): `2235.4 ms` median (`206` draw calls, `1,166,683` tris) — MEASURED
- Baseline average: `2250.60 ms`, baseline spread: `1.35%` (`< 2%`, clean)
- Delta: **`-0.12%` PASS** (`<= +2.0%` gate)

## Visual Assessment (vs `eaa02f88`)
- **Dusty weathered limestone-buff sandstone walls (T28):** Removes the former reddish-orange cast so the chamber masonry harmonizes naturally with Key Room and Hall of Pillars.
- **Smoked antique hammered-bronze blades (T29):** Deeper antique patina on the fluted sun-rays with warm gold hubs gives the swinging pendulums real forged metallic weight.
- **Chasm depth mist & far brazier soot/flames (T30, T31):** Cool-slate chasm depth mist below warm firelight falloff adds abyss depth beside the bridge, and charred ledge soot + curled flame tips ground the far flanking braziers.
- **Win-back (`7d9e56a7`):** Restores negative frame-time delta (`-0.12%`) with zero visible loss.

## Top Three Remaining Gaps
1. **Chain-link specular catchlights near braziers:** At `7d9e56a7`, hanging chain links still read mostly dark matte iron near the bright far braziers (note: builder's follow-up `2bfe86cf` addresses this).
2. **Lower-corner cobweb decals:** Faint translucent cobweb fans at the lower-left/lower-right entry corners read slightly geometric; softer strands and warmer dusty tint will integrate them seamlessly.
3. **Far portal upper glow transition:** Gently softening the vertical luminance transition where the bright gilded columns meet the darker upper shadowed entablature will further polish the far focal point.
