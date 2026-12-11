# Re-Judge 75 — Scorpion (`quality3/scorpion` @ `fb504276`)

- **Date / Time (MT):** 2026-12-11, 10:10 AM MST (`TZ=America/Boise`)
- **Branch / Commit:** `quality3/scorpion` @ `fb504276d43393483c0435fd5f794262ec78e54e` (Trials 14 + 15)
- **Previous Judged Head:** `0e057741` (Re-Judge 64 — `7.5 / 10 PASS`, `+0.19%`)
- **Contact Sheet:** `judging/q3/sheets/scorpion-fb504276-sheet.jpg` (unmarked 2x2: `01-scorpion-ref-rough`, `02-scorpion-fwd-rough`, `03-scorpion-side-rough`, `04-scorpion-ref-film`)
- **Score:** **8.2 / 10 PASS** (`+0.7` vs `7.5` at `0e057741`)

## Frame-Time Gate (MEASURED, 30 draws per leg, A/B/A vs `242c116b`)

- View: `scorpion.test`
- `base-A1` (`242c116b`): median `2491.1 ms` (`167` draw calls, `408,004` tris)
- `trial-B` (`fb504276`): median `2478.1 ms` (`168` draw calls, `408,022` tris; `+1` draw call, `+18` tris)
- `base-A2` (`242c116b`): median `2504.8 ms` (`167` draw calls, `408,004` tris)
- Baseline mean: `2497.95 ms` | Baseline spread: `0.55%`
- **Cumulative delta vs baseline mean:** **`-0.79%` — PASS** (well under `+2.0%` limit)

## Visual Findings (side-by-side vs `0e057741`)

- **Chitin & carapace leap (Trial 14):** Huge step up from the flat charcoal silhouette at `0e057741`. The exoskeleton now reads as gleaming dark obsidian-mahogany chitin with beaded carapace tubercles, crisp warm torchlight rim/specular catchlights across the head shield, segmented tail rings, chelicerae, and articulated legs, plus glowing amber eyes in close-up.
- **Dust puffs (Trial 15):** Warm sand-dust plumes around the feet add welcome motion and grounding cues without hurting frame time (`+1` draw call, `-0.79%`).

## Top Three Gaps

1. **Dust puff shape & placement:** The front-left and rear dust plumes read slightly like soft fuzzy cotton clouds sitting slightly detached beside the leg tips rather than tighter, denser sand-spray/contact rings hugging the foot-to-flagstone impact points.
2. **Belly & leg-tip grounding shadow:** Despite the dust puffs, the dark contact shadow directly underneath the scorpion's thorax/abdomen and tarsi on the bright sandstone floor is still fairly soft, leaving a slight floating feel under the belly.
3. **Close-up pincer geometry & reflection:** In the close-up side view (`03-scorpion-side-rough`), the foreground pincer shows slightly faceted low-poly silhouette edges, blunt claw tips, and a slightly broad/blurry orange reflection blotch across its face (note: Trial 16 `326b8d3b` arrived right after this run completed and will be judged in the next cycle).
