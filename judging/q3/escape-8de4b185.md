# Re-Judge 46 — Escape (`escape`)

- **Timestamp:** Dec 11, 2026, 5:29 AM MT
- **Branch / Commit:** `quality3/escape` @ `8de4b1858a2e63038011e0f5186abedcfc33d68c` (newest head when unit was reached; adds Trial 9 Fix C + Trial 10 Fix D since `6224d760`)
- **Score:** **5.8 / 10** (+0.6 vs `6224d760` at 5.2 / 10 — remains the ONLY unit below 7.0, with both major defect fixes cleanly landed)
- **Frame-time gate (15-draw A/B/A vs branch point `242c116b`, 1280x720 rough, MEASURED):**
  - `escape.s13a`: `A1` 787.0 ms / `8de4b185` 753.8 ms / `A2` 770.2 ms (70 draw calls, 119,172 tris vs 66 / 117,846). Cumulative delta **-3.19%** (faster than both baseline legs) -> **PASS**.
  - `escape.s12`: `A1` 1814.2 ms / `8de4b185` 1740.3 ms / `A2` 1821.1 ms (207 draw calls, 1,180,450 tris vs 208 / 1,183,130). Baseline spread 0.38% (clean), cumulative delta **-4.26%** (faster than both baseline legs) -> **PASS**.
- **Sheets:** `judging/q3/sheets/escape-8de4b185-s12-s13a-sheet.jpg`, `judging/q3/sheets/escape-8de4b185-s13b-walk-sheet.jpg`

## What improved
- Fix C (`e799cd58`) completely seals the pale-blue sky floor hole in `09-player-canyon-out-rough` with a rippled moonlit sand apron.
- Fix D (`8de4b185`) completely clears the giant black scorpion leg/pincer from the `escape.s12` bottom-right foreground.
- Both `escape.s13a` (-3.19%) and `escape.s12` (-4.26%) are faster than both branch-point legs, giving generous headroom for T11–T15.

## Top three gaps (T11–T15 to clear 7.0)
1. **Pixelated blocky blue night cliff walls (`06-s13a-ref-film`, `08-s13b-ref-film`):** Flanking canyon walls still read as low-res stretched blue-grey blocks rather than natural fractured moonlit desert rock (`SR4 13a` / `SR4 13b`) -> T11.
2. **`escape.s13a` stark bright-white sand mound & floating slab (`06-s13a-ref-film`):** The central rubble mound is a crisp bright-white flat triangle lacking billowing moonlit collapse dust mist (`SR4 13a`), and a detached rectangular stone slab hovers in mid-air above the left colossus -> T12.
3. **`escape.s12` flat orange floor & sparse collapse drama (`04-s12-ref-film`) + `escape.s13b` night sky/dunes (`08-s13b-ref-film`):** `s12` needs billowing impact dust clouds, fallen/toppling king & starry-ceiling debris, and textured floor sand (`SR3 12`, T13–T14); `s13b` needs `SR4 13b`'s Milky Way band, rippled moonlit dunes, and low desert mist (T15).
