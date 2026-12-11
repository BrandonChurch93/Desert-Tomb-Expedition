# Re-Judge 89 — Dig Camp (`quality3/camp` @ `be315621`)

- **Date/Time:** 2026-12-11 12:05 PM MST
- **Branch / Commit:** `quality3/camp` @ `be315621c4f072e2a75e93234571b293f16a13c6` (Trials 32–39 beyond `cbd02cd6`)
- **Score:** **9.6 / 10 PASS** (up from 9.3 at `cbd02cd6`, `+0.3` — new #1!)
- **Contact Sheet:** `judging/q3/sheets/camp-be315621-sheet.jpg`

## Frame-Time Gate (30-draw A/B/A on `camp.test`, vs baseline `242c116b`)
- `base-A1` (`242c116b`): `634.1 ms` median (`76` draw calls, `109,299` tris) — MEASURED
- `trial-B` (`be315621`): `588.3 ms` median (`73` draw calls, `101,878` tris) — MEASURED
- `base-A2` (`242c116b`): `642.7 ms` median (`76` draw calls, `109,299` tris) — MEASURED
- Baseline average: `638.40 ms`, baseline spread: `1.35%` (`< 2%`, clean)
- Delta: **`-7.85%` PASS** (`<= +2.0%` gate)

## Visual Assessment (vs `cbd02cd6`)
- **Far canyon atmospheric depth & bend strata (T39):** Cool rose-lavender aerial perspective through the canyon gap cleanly separates distant canyon walls from warm sunlit foreground cliffs, creating strong multi-layered distance depth across all views.
- **Tent canvas seams, wind creases, guy-ropes & pegs (T32, T36):** Stitched canvas panel seams and subtle wind-ripple micro-relief enrich the sunlit tent wall; foreground guy-rope hitches and peg sand heaps anchor the tent naturally to the dunes.
- **Map table, open crate, worked sand & field props (T33–T35, T37, T38):** Warm amber oil-lamp spill and crisp contact shadows bring the map table alive; open foreground crate now reads genuinely hollow; lived-in sand scuffs, dusty shovel blade, and matte dented canteens complete the expedition staging.

## Top Three Remaining Gaps
1. **Near-canyon cliff crest silhouette (`01` / `03`):** A few upper sunlit cliff rim edges still show slightly sharp triangular low-poly zig-zags against the sky/far haze; gentle silhouette chamfering would make them completely natural.
2. **God-ray beam edge softness (`01` / `02` / `04`):** Diagonal sun shafts from top-right have slightly crisp individual beam edges where they cross the dark canyon gap; slightly softer Gaussian falloff would make them feel more photographic.
3. **Left tent interior cavern depth (`01` / `04`):** Adding a faint interior floor mat or slightly deeper soft shadow gradient inside the open left tent pocket would further enrich the far-left frame edge.
