# Re-Judge 51 — Escape (`escape`)

- **Timestamp:** Dec 11, 2026, 6:05 AM MT
- **Branch / Commit:** `quality3/escape` @ `97adde7af857a69838b7967f205490d73edef696` (newest head when unit was reached; adds T11 stratified night cliffs + T11b floating slab fix since `8de4b185`)
- **Score:** **6.4 / 10** (+0.6 vs `8de4b185` at 5.8 / 10 — project score rises to 6.4; only 0.6 away from 7.0!)
- **Frame-time gate (15-draw A/B/A vs baseline `242c116b`, 1280x720 rough, MEASURED):**
  - `escape.s13a`: `A1` 776.9 ms / `97adde7a` 799.4 ms / `A2` 801.4 ms (70 draw calls, 119,172 tris vs 66 / 117,846). Baseline spread 3.10%, cumulative delta **+1.30%** vs mean (and faster than A2 801.4 ms) -> **PASS**.
  - `escape.s12`: `A1` 1833.8 ms / `97adde7a` 1835.9 ms / `A2` 1833.7 ms (207 draw calls, 1,180,450 tris vs 208 / 1,183,130). Baseline spread 0.01% (crystal clean), cumulative delta **+0.12%** -> **PASS**.
- **Sheets:** `judging/q3/sheets/escape-97adde7a-s12-s13a-sheet.jpg`, `judging/q3/sheets/escape-97adde7a-s13b-walk-sheet.jpg`

## What improved
- T11 (`3ba4f554`) completely removes the blocky pixelated blue cliff walls across `s13a`, `s13b`, and `09-player-canyon-out-rough`, replacing them with dark stratified moonlit canyon sandstone.
- T11b (`97adde7a`) completely removes the floating rectangular stone slab above the left colossus in `s13a`.
- Both `s13a` (+1.30%) and `s12` (+0.12%, 0.01% spread) pass frame time cleanly.

## Top three gaps (T12–T15 to clear 7.0)
1. **`escape.s13a` stark bright-white sand mound & missing collapse mist (`06-s13a-ref-film`):** Central rubble mound is still a crisp bright-white flat-shaded polygon lacking `SR4 13a`'s billowing moonlit collapse dust mist -> T12.
2. **`escape.s12` flat uniform orange floor & sparse collapse drama (`04-s12-ref-film`):** Gallery floor still reads as a uniform flat orange sheet with sparse slabs; needs billowing impact dust clouds, textured/rippled sand, and fallen/toppling debris (`SR3 12`) -> T13–T14.
3. **`escape.s13b` plain night sky & smooth camp ground (`08-s13b-ref-film`):** Needs `SR4 13b`'s Milky Way band, rippled moonlit dunes, and low ground mist -> T15.
