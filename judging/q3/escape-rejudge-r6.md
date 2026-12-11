# Re-Judge 74 — Escape (`quality3/escape` @ `d8ffcfd8`)

- **Date/Time:** 2026-12-11 10:02 AM MST (MEASURED via `TZ=America/Boise date`)
- **Branch / Commit:** `quality3/escape` @ `d8ffcfd883350e0884be466e12431363d0f1920c`
- **Previous Score:** `7.8 / 10` PASS (`1970d832`)
- **New Score:** **`8.3 / 10 PROVISIONAL`** (`+0.5` major visual leap; **PROVISIONAL due to `escape.s12` `+3.31%` FT FAIL** — win-back required before further look trials; last clean PASS `7.8` at `1970d832`)
- **Frame-Time Gates (30-draw A/B/A vs baseline `242c116b`):**
  - `escape.s13a`: **PASS (`-0.73%`)** — Base A1 `767.6 ms`, A2 `770.6 ms` (mean `769.10 ms`, spread `0.39%`, 66 dc, 117,846 tris) vs Trial B `763.5 ms` (65 dc, 118,696 tris) (MEASURED)
  - `escape.s12`: **FAIL (`+3.31%` — OVER `+2.0%`)** — Base A1 `1751.9 ms`, A2 `1775.1 ms` (mean `1763.50 ms`, spread `1.32%`, 208 dc, 1,183,130 tris) vs Trial B `1821.8 ms` (207 dc, 1,180,270 tris) (MEASURED)
- **Sheet:** `judging/q3/sheets/escape-d8ffcfd8-sheet.jpg` (122 KB, unmarked 2x2: `escape.s12` film, `escape.s13a` film, `escape.s13b` film, `04-canyon-out-rough`)

## What Improved (T18–T19)
- **T18 (`9cecfd99`):** Replaced smooth brown-purple foreground pebbles in `escape.s13a` with crisp, cleaved, stratified angular moonlit sandstone boulders matching the canyon walls (`-0.73%` PASS).
- **T19 (`d8ffcfd8`):** Dramatic `escape.s12` upgrade — tumbling ceiling chunks showing indigo-blue starry plaster undersides, half-buried foreground cracked flagstones & rubble, and billowing golden-cream impact dust cloud around the toppled column drum.

## Top Three Remaining Gaps (after `escape.s12` win-back)
1. **Immediate priority — `escape.s12` frame-time win-back:** Bring `escape.s12` back under `+2.0%` vs `242c116b` (trim alpha overdraw / screen area on the 2 added impact dust sheets or simplify shader cost) while preserving the visual leap so `8.3` locks cleanly.
2. **`04-canyon-out-rough` foreground boulders:** The rounded dark-brown foreground boulders at bottom-left of the canyon-mouth exit view still read smoother than the newly cleaved angular boulders in `s13a`.
3. **`s13b` distant twin mesa shading (`03-s13b-ref-film`):** Soften the horizontal step-banding/faceted shading on the distant twin mesas under moonlight.
