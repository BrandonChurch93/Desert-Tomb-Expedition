# Re-Judge 77 — Scorpion (`quality3/scorpion` @ `326b8d3b`)

- **Date / Time (MT):** 2026-12-11, 10:28 AM MST (`TZ=America/Boise`)
- **Branch / Commit:** `quality3/scorpion` @ `326b8d3b35482f33125ee16d2aeabff2a2d1d2c4` (Trial 16 on top of T14+T15)
- **Previous Judged Head:** `fb504276` (Re-Judge 75 — `8.2 / 10 PASS`, `-0.79%`)
- **Contact Sheet:** `judging/q3/sheets/scorpion-326b8d3b-sheet.jpg` (unmarked 2x2: `01-scorpion-ref-rough`, `02-scorpion-fwd-rough`, `03-scorpion-side-rough`, `04-scorpion-ref-film`)
- **Score:** **8.4 / 10 PASS** (`+0.2` vs `8.2` at `fb504276`)

## Frame-Time Gate (MEASURED, 30 draws per leg, A/B/A vs `242c116b`)

- View: `scorpion.test`
- `base-A1` (`242c116b`): median `2479.5 ms` (`167` draw calls, `408,004` tris)
- `trial-B` (`326b8d3b`): median `2504.0 ms` (`168` draw calls, `408,022` tris; `+1` draw call, `+18` tris)
- `base-A2` (`242c116b`): median `2451.0 ms` (`167` draw calls, `408,004` tris)
- Baseline mean: `2465.25 ms` | Baseline spread: `1.16%`
- **Cumulative delta vs baseline mean:** **`+1.57%` — PASS** (`<= +2.0%` limit)

## Visual Findings (side-by-side vs `fb504276`)

- **Tail, telson & pincer mass (Trial 16):** Noticeably beefier segmented tail rings, a heavier bulbous venom gland and sharper curved needle stinger looming over the doorway, and substantially heavier, more menacing armored pincer palms in both `ref` and `fwd` views — at zero added draw calls or triangles vs `fb504276`.

## Top Three Gaps

1. **Dust puff shape & placement:** The front-left and rear dust plumes still read slightly like soft cotton clouds sitting slightly detached beside the leg tips rather than tighter, denser sand-spray/contact rings hugging the foot-to-flagstone impact points.
2. **Belly & leg-tip grounding shadow:** The dark contact shadow directly beneath the scorpion's thorax/abdomen and tarsi on the bright sandstone floor is still fairly soft, leaving a slight floating feel under the belly.
3. **Close-up foreground pincer shading (`03-scorpion-side-rough`):** Even with the improved silhouette mass, the close-up foreground claw face still shows slightly faceted low-poly edges and a broad/blurry orange reflection blotch.
