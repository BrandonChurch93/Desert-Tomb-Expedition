# Re-Judge 73 — Gallery Hall (`quality3/hall` @ `53f9fc8e`)

- **Date/Time:** 2026-12-11 09:49 AM MST (MEASURED via `TZ=America/Boise date`)
- **Branch / Commit:** `quality3/hall` @ `53f9fc8e383efc7a99d3361588ef75d845195bbb`
- **Previous Score:** `7.0 / 10` (`32012cf5`)
- **New Score:** **`7.4 / 10 PROVISIONAL`** (`+0.4` look improvement; **`gallery.look` `-1.16%` PASS**, **near-door walking view `+18.76%` FT FAIL — awaiting Lead win-back ruling**)
- **Frame-Time Gates (30-draw A/B/A vs baseline `242c116b`):**
  - `gallery.look`: **PASS (`-1.16%`)**
    - Baseline `242c116b` A1: `2340.0 ms` | A2: `2315.4 ms` -> **mean `2327.70 ms`**, **spread `1.06%`** (251 drawCalls, 1,138,724 tris) (MEASURED)
    - Trial `53f9fc8e` B: `2300.6 ms` (251 drawCalls, 1,129,754 tris) (MEASURED)
  - **Extra Check (b) — Hall near-door walking view (`pos: [0,-1.85,-78.0]`, `lookAt: [0,-1.6,-70.3]`, `vfov: 43`):** **FAIL (`+18.76%`)**
    - Baseline `242c116b` A1: `1578.3 ms` | A2: `1559.7 ms` -> **mean `1569.00 ms`**, **spread `1.19%`** (142 drawCalls, 356,271 tris) (MEASURED)
    - Trial `53f9fc8e` B: `1863.4 ms` (143 drawCalls, 356,325 tris) (MEASURED)
- **Extra Check (a) — 1-px Gallery `still-fresh.test.mjs` miss:** Confirmed SwiftShader render noise (not a real regression; passes 1/1 standalone), and **`origin/quality3/still-fresh-tolerance` (`96c226a2`, already merged in `quality3/integration-01` where `703/703` passed) ALREADY COVERS IT** (`diffGt1 <= 1`, `maxDelta <= 15`).
- **Sheet:** `judging/q3/sheets/hall-53f9fc8e-sheet.jpg` (185 KB, unmarked 2x2: `gallery.test` film, `gallery.look` film, `gallery-back-lit` rough from `z=-96`, `gallery-back-firesout` rough from `z=-96`)

## What Improved (T4–T5)
- **Sand heap silhouette, color, and floor apron (`7af85b55`, `53f9fc8e`):** The dark-orange hard-edged pyramid is completely gone — replaced by a natural pale-sand cone at rest with a soft hollow skirt and thin apron running seamlessly out into the flagstones with zero hard foot line from both ends of the hall (`gallery.look` and `z=-96` walking height).

## Top Three Remaining Gaps (for 8.0+)
1. **Ceiling soot fade & starry vault transition:** The bright cobalt-blue starry ceiling still meets the upper cornice abruptly with minimal torch-soot darkening along the edges.
2. **Flagstone floor mist & micro-relief:** The central stone floor still reads slightly dry/flat compared to `SR3 S08`'s low drifting golden-amber floor haze and slightly richer worn bevel contrast.
3. **Torch light shafts & cobweb wisps:** Subtle warm volumetric light cones around the wall torches and delicate upper-capital cobweb wisps would elevate the hall's atmosphere into the 8s (after resolving the `+18.76%` near-door walking view win-back).
