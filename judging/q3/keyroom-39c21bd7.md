# Re-Judge 45 — Key Room (`keyroom`)

- **Timestamp:** Dec 11, 2026, 5:19 AM MT
- **Branch / Commit:** `quality3/keyroom` @ `39c21bd78328b788cf11c46a60f1dc643270bfeb` (newest head when unit was reached; includes Trials 7–13)
- **Score:** **7.9 / 10** (+0.9 vs `e64e9caa` at 7.0 / 10)
- **Frame-time gate (15-draw A/B/A vs branch point `242c116b`, `keyroom.test`, 1280x720 rough, MEASURED):**
  - `A1` 2054.3 ms / `39c21bd7` 2081.1 ms / `A2` 2072.5 ms (175 draw calls, 1,115,012 tris vs 170 / 1,119,186).
  - Baseline spread: 0.88% (clean). Cumulative delta vs baseline mean (2063.4 ms): **+0.86%** -> **PASS** (<= +2%).
- **Sheet:** `judging/q3/sheets/keyroom-39c21bd7-sheet.jpg`

## What improved
- Rough-hewn chipped ashlar walls with mortar joints and torch soot (`T10`) look dramatically more tactile and grounded.
- Verdigris-patinated bronze spikes (`T7`), razor-fine granular falling sand (`T9`), darkened counterweight drum & feathered oil smear (`T8`/`T11`), contact shadows (`T12`), and rough-hewn limestone doorway frames (`T13`) all land cleanly within +0.86% frame time.

## Top three gaps (polish toward 8.5-9)
1. **Smooth sharp-edged pedestal & bright-cream ceiling slab (`01-keyroom-ref-film`):** Both the central stone pedestal and the descending spiked slab still read as clean, sharp-cornered pale-cream geometric boxes compared to `SR1 07`'s heavily chiseled, rough-edged weathered monolith and multi-block stone slab; the bronze key also lies dark/flat rather than catching a strong verdigris-bronze rim highlight.
2. **Crisp parallel dust-shaft ribbons & right-wall torch lighting (`01-keyroom-ref-film`):** The diagonal shafts over the far doorway read as three sharp parallel translucent stripes rather than soft volumetric dusty light haze, and warm right-side torchlight (`SR1 07`) across the spikes and sand is subdued.
3. **Gear alcove architrave & pedestal base polygon (`01-keyroom-ref-film`, `03-keyroom-walk-rough`):** The gear alcove's bevelled frame reads slightly smooth compared to `SR1 07`'s rough inset stone blocks, and `03-keyroom-walk-rough` shows a visible octagonal floor-shadow edge around the pedestal base.
