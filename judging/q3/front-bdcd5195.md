# Re-Judge 48 — Tomb Front (`front`)

- **Timestamp:** Dec 11, 2026, 5:41 AM MT
- **Branch / Commit:** `quality3/front` @ `bdcd519571002772aa95378c59b5a41a38f0e0c5` (newest head when unit was reached; includes Trials 14–18)
- **Score:** **7.9 / 10** (+0.7 vs `87e7086e` at 7.2 / 10) — **FRAME TIME FAIL** (needs quick draw-call/tri win-back)
- **Frame-time gate (vs branch point `242c116b`, `front.test`, 1280x720 rough, MEASURED):**
  - 15-draw A/B/A: `A1` 486.0 ms / `bdcd5195` 507.8 ms / `A2` 498.0 ms (49 draw calls, 79,825 tris vs 44 / 74,591). Baseline spread 2.44%, cumulative delta **+3.21%** vs mean (slower than both legs).
  - 30-draw A/B/A: `A1` 517.4 ms / `bdcd5195` 525.7 ms / `A2` 493.6 ms (49 draw calls, 79,825 tris vs 44 / 74,591). Baseline spread 4.71%, cumulative delta **+3.99%** vs mean (slower than both legs).
  - Verdict: **FAIL** (> +2% cumulative; +5 draw calls and +5,234 tris added since branch point).
- **Sheet:** `judging/q3/sheets/front-bdcd5195-sheet.jpg`

## What improved
- Trial 14 desaturates the framing canyon walls into deep silhouetted dark-brown desert sandstone.
- Trials 15 & 18 add authentic chiseled sandstone grain, mineral pitting, anatomical crevice AO, collar bands, and kilt waist relief across the colossi.
- Trial 17 weathers both flanking pylons with sandstone strata and inner-reveal AO. (Note: the flat rear canyon exit cliff visible in `04-front-back-rough` is Dig Camp's `camp_canyon_cliffs`, already fixed in Camp Trial 20 `0f73a9a6`.)

## Top three gaps (plus frame-time win-back required)
1. **Frame-time win-back (REQUIRED):** Reclaim the +5 draw calls (49 vs 44) and +5,234 triangles (79,825 vs 74,591) so `front.test` returns <= +2% vs branch point `242c116b`.
2. **Foreground canyon shadow & silhouetted boulders (`01-front-ref-film`):** Foreground sand sits brightly lit right to the bottom edge without `SR2 02`'s deep foreground canyon shadow band, crisp wind-rippled foreground dunes, and silhouetted framing rocks.
3. **Diagonal canyon shadow chiaroscuro & falling sand streaks (`01-front-ref-film`):** Both colossi still receive very similar warm light rather than `SR2 02`'s dramatic deep cool shadow across the left colossus vs blazing sun on the right; falling sand/dust streaks above the frieze read as crisp vertical translucent stripes.
