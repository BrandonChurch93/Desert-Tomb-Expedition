# Re-Judge 78 — Treasury (`quality3/treasury` @ `3eb94e29`)

- **Date / Time (MT):** 2026-12-11, 10:33 AM MST (`TZ=America/Boise`)
- **Branch / Commit:** `quality3/treasury` @ `3eb94e297f324d254a6b0644bc7a1b7019c91217` (Changes 27–33)
- **Previous Judged Head:** `e98915f4` (Re-Judge 58 — `8.3 / 10 PASS`, `-13.46%`)
- **Contact Sheet:** `judging/q3/sheets/treasury-3eb94e29-sheet.jpg` (unmarked 2x2: `01-refcam-rough`, `02-player-in-rough`, `04-player-back-rough`, `05-refcam-film`)
- **Score:** **8.8 / 10 PASS** (`+0.5` vs `8.3` at `e98915f4`)

## Frame-Time Gate (MEASURED, 30 draws per leg, A/B/A vs `242c116b`)

- View: `treasury.s05`
- `base-A1` (`242c116b`): median `1084.8 ms` (`50` draw calls, `80,850` tris)
- `trial-B` (`3eb94e29`): median `926.3 ms` (`49` draw calls, `79,103` tris; `-1` draw call, `-1,747` tris)
- `base-A2` (`242c116b`): median `1080.9 ms` (`50` draw calls, `80,850` tris)
- Baseline mean: `1082.85 ms` | Baseline spread: `0.36%`
- **Cumulative delta vs baseline mean:** **`-14.46%` — PASS** (14.5% faster than baseline)

## Visual Findings (side-by-side vs `e98915f4`)

- **Hero chest lighting, linen cushion & splintered plank (Changes 28–30):** The warm golden-ochre upper-left light pool lifts the hero chest out of shadow, the draped pleated linen cloth cushion frames the golden scorpion cleanly, and the asymmetric splintered front-plank notch breaks up the boxy chest edge.
- **Chiseled limestone walls & confined lapis grooves (Changes 27 & 31):** Crisp stone joints and fissures on the left wall, with matte lapis-blue pigment cleanly confined inside the carved scorpion grooves and zero glow/halo.
- **Cobweb veils (Change 32):** Subtle gossamer cobweb veils in the upper wall/ceiling coves add authentic tomb age at zero extra draw calls.

## Top Three Gaps (for 9.0+)

1. **Back-wall & upper-right separation:** Behind the hero chest and along the upper-right wall/corner, the stone still drops nearly to flat black so the carved hieroglyphs and cobwebs barely read; a subtle warm ambient bounce or dusty atmospheric lift behind the chest would frame the hero silhouette better.
2. **Foreground amphorae & left sand mound:** The two foreground-right terracotta amphorae still read slightly smooth/matte (more clay micro-pitting, weathered glaze variation, and tighter floor contact shadow would sharpen them), and the left-foreground sand mound under the gold vessels still has a slightly smooth dome silhouette.
3. **Leaning statue patina & grounding:** In the closer walking view (`02-player-in-rough`), the leaning golden statue against the left-rear wall reads slightly smooth/uniform; finer chiseled patina detail and tighter floor/wall contact shadows would ground it.
