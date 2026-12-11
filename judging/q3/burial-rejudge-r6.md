# Re-Judge 55 — Burial Chamber (`quality3/burial` @ `b38d05cd`)

- **Date/Time:** 2026-12-11 06:42 AM MST (MEASURED via `TZ=America/Boise date`)
- **Branch / Commit:** `quality3/burial` @ `b38d05cd0a120d152b0389b6eb0482e4bc070b49`
- **Previous Score:** `8.1 / 10` (`fb6a6a84`)
- **New Score:** **`8.6 / 10`** (`+0.5`)
- **Blue Ceiling Confirmation:** **FIXED / NO LONGER PRESENT.** The bright flat cobalt-blue ceiling is gone in `burial.walker` and `burial.test`; the vault now reads as a deep smoky midnight-blue starry barrel vault matching `SR2 10`'s nocturnal mood. (Note: an upward-tilted ceiling shot `04-burial-ceiling-film` reveals a sharp diagonal triangle seam cutting across the overhead pale-blue glow patch — logged as Gap 1.)
- **Frame-Time Gate (`burial.walker`, 5-leg interleaved 30-draw A/B/A/B/A vs baseline `242c116b`):** **PASS (`+0.80%`)**
  - Initial 15-draw A/B/A had `2.52%` baseline spread (`1156.2` / `1127.4 ms`), triggering the standing 5-leg interleaved 30-draw rule:
  - Baseline `242c116b` A1: `1139.8 ms` (62 drawCalls, 206,022 tris) (MEASURED)
  - Trial `b38d05cd` B1: `1138.8 ms` (63 drawCalls, 171,360 tris) (MEASURED)
  - Baseline `242c116b` A2: `1135.4 ms` (62 drawCalls, 206,022 tris) (MEASURED)
  - Trial `b38d05cd` B2: `1158.1 ms` (63 drawCalls, 171,360 tris) (MEASURED)
  - Baseline `242c116b` A3: `1142.7 ms` (62 drawCalls, 206,022 tris) (MEASURED)
  - Baseline mean: `1139.30 ms` | Baseline spread: `0.64%` | Trial mean: `1148.45 ms` | Delta: **`+0.80%`** (`<= +2%` PASS)
- **Sheet:** `judging/q3/sheets/burial-b38d05cd-sheet.jpg` (161 KB, unmarked 2x2: `burial.walker` film, `burial.test` film, sarcophagus & gold-wall closeup, upward-tilted vault ceiling shot)

## What Improved
- Deep smoky midnight-blue starry barrel vault completely replaces the bright flat cobalt-blue ceiling.
- Dark soot-weathered granite sarcophagus walls, crisp gold chevron band, and matte-satin lid give the centerpiece genuine monumental weight (`02`, `03`).
- Clean weathered limestone flagstones remove the dark-outlined floor sand decals (`01`, `02`), while hammered gold sheet walls and 24-ray sun discs glow convincingly against the perimeter fire.

## Top Three Remaining Gaps
1. **Diagonal ceiling glow seam & smoke-veil softness (`04-burial-ceiling-film`, `01`, `02`):** Looking up at the barrel vault reveals a sharp 45-degree diagonal triangle cut across the central pale-blue overhead glow patch; in `burial.walker`/`burial.test`, the overhead smoke reads as two localized grey puffs rather than `SR2 10`'s broad, rising translucent smoke veil softening the upper walls and vault.
2. **Flanking treasure density & cobwebbed corners (`01-burial-walker-film`, `02-burial-test-film`):** Compared to `SR2 10`'s stacked dark wooden/brass chests, glittering artifact heaps beside the dais, and cobwebbed upper corners/jambs, the left and right flanks still read somewhat sparse and dark-silhouetted.
3. **Pale front ceramic jars & rising wall soot wisps (`02-burial-test-film`):** The two bright pale-cream ceramic jars flanking the front corners of the dais stand out slightly too clean/uniform against the dark aged bronze/stoneware vessels of `SR2 10`, and the hammered gold walls lack the subtle dark rising soot/smoke wisps licking upward from the perimeter flames.
