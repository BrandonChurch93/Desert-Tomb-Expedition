# Re-Judge 82 — Blade Bridge (`quality3/bridge` @ `eaa02f88`)

- **Date / Time (MT):** 2026-12-11, 11:08 AM MST (`TZ=America/Boise`)
- **Branch / Commit:** `quality3/bridge` @ `eaa02f88d8f1f8794e2081f8e61ab0d6a37e7120` (Trials 23–27)
- **Previous Judged Head:** `799457e6` (Re-Judge 61 — `9.3 / 10 PASS`, `+0.18%`)
- **Contact Sheet:** `judging/q3/sheets/bridge-eaa02f88-sheet.jpg` (unmarked 2x2: `bridge-ref-rough`, `bridge-fwd-rough`, `bridge-back-rough`, `bridge-ref-film`)
- **Score:** **9.5 / 10 PASS** (`+0.2` vs `9.3` at `799457e6` — **TIED #1** on the 13-unit scoreboard!)

## Frame-Time Gate (MEASURED, 30 draws/leg A/B/A vs `242c116b`)

- View: `bridge.test`
- `base-A1` (`242c116b`): median `2237.7 ms` (`206` draw calls, `1,166,683` tris)
- `trial-B` (`eaa02f88`): median `2259.2 ms` (`206` draw calls, `1,172,315` tris; `+0` draw calls, `+5,632` tris)
- `base-A2` (`242c116b`): median `2252.3 ms` (`206` draw calls, `1,166,683` tris)
- Baseline mean: `2245.00 ms` | Baseline spread: `0.65%`
- **Cumulative delta vs baseline mean:** **`+0.63%` — PASS**

## Visual Findings (side-by-side vs `799457e6`)

- **Hammered bronze sunburst blades:** Richer specular sunburst rays, brighter crescent cutting-edge bevel highlights, and warmer fire-bounce reflections across the swaying blades in both forward and backward views.
- **Refined corner cobwebs:** Significantly softer, subtler translucent gossamer corner cobwebs compared to `799457e6`'s slightly bright graphic web fans.
- **Golden doorway glow & masonry:** Warmer golden atmospheric halo illuminating the far solar-disc doorway surround and lotus-banded columns, paired with deeper sandstone cracks and soot-darkened mortar joints across the chasm walls and narrow walkway slabs.

## Top Three Gaps (for 9.6+)

1. **Chasm depth mist & firelight falloff:** Adding a subtle layer of warm-to-cool dark chasm mist below the narrow bridge deck would give the abyss even more vertical scale without raising draw calls.
2. **Brazier flame base embers & soot:** A touch of dark soot staining on the stone ledges behind the two far braziers and slightly more varied flame-tip curl would complete the far fire framing.
3. **Chain link specular catchlights:** Subtle warm fire-glint highlights on the suspended iron chain links nearest the braziers would lift the foreground silhouettes against the stone walls.
