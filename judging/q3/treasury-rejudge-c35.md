# Re-Judge 85 — Treasury (`quality3/treasury` @ `d4b3a774`)

- **Date / Time (MT):** 2026-12-11, 11:37 AM MST (`TZ=America/Boise`)
- **Branch / Commit:** `quality3/treasury` @ `d4b3a77401c8cc92275feab6116b0196bb31a809` (Changes 34 + 35)
- **Previous Judged Head:** `3eb94e29` (Re-Judge 78 — `8.8 / 10 PASS`, `-14.46%`)
- **Contact Sheet:** `judging/q3/sheets/treasury-d4b3a774-sheet.jpg` (unmarked 2x2: `01-refcam-rough`, `02-player-in-rough`, `04-player-back-rough`, `05-refcam-film`)
- **Score:** **9.0 / 10 PASS** (`+0.2` vs `8.8` at `3eb94e29` — 7th unit to reach 9.0+!)

## Frame-Time Gate (MEASURED, 30 draws/leg A/B/A vs `242c116b`)

### `walk` view (`pos=[6.2,-1.85,-39.5], lookAt=[10.5,-2.3,-40.5], vfov=43`)
- `base-A1` (`242c116b`): median `889.9 ms` (`45` draw calls, `74,124` tris)
- `trial-B` (`d4b3a774`): median `881.6 ms` (`45` draw calls, `74,529` tris)
- `base-A2` (`242c116b`): median `887.7 ms` (`45` draw calls, `74,124` tris)
- Baseline mean: `888.80 ms` | Spread: `0.25%`
- **Delta vs baseline mean:** **`-0.81%` — PASS**

### `treasury.s05`
- `base-A1` (`242c116b`): median `1092.9 ms` (`50` draw calls, `80,850` tris)
- `trial-B` (`d4b3a774`): median `934.7 ms` (`49` draw calls, `79,103` tris; `-1` draw call, `-1,747` tris)
- `base-A2` (`242c116b`): median `1080.7 ms` (`50` draw calls, `80,850` tris)
- Baseline mean: `1086.80 ms` | Spread: `1.12%`
- **Delta vs baseline mean:** **`-14.00%` — PASS**

## Visual Findings (side-by-side vs `3eb94e29`)

- **Back east wall & upper-right lift (Change 34):** Eliminated the flat-black drop-off behind the hero chest and in the upper-right corner; carved masonry seams, faint hieroglyphic panels, and delicate upper-right cobwebs now read softly and frame the hero chest silhouette cleanly.
- **Foreground terracotta amphorae patina (Change 35):** Tactile kiln-fired clay micro-pitting, weathered spall pockets, burnished glaze variation, and crisp dark floor contact shadows transform the two foreground-right amphorae.

## Top Three Gaps (for 9.2+)

1. **Left-foreground sand mound silhouette:** The sand drift under the left-foreground golden bowls/vessels still has a slightly smooth dome profile; a wind-shaped ridge crest and finer granular ripple catchlights would sharpen the foreground.
2. **Leaning golden statue patina & grounding (`02-player-in-rough`):** The leaning statue against the left-rear wall still reads slightly smooth/uniform; finer chiseled patina detail and tighter floor/wall contact shadows would ground it.
3. **Foreground chest iron straps & wood contrast:** Subtle warm metallic rim glint along the iron bands and nail heads of the foreground closed chests would bring them up to the tactile richness of the hero chest and pitted amphorae.
