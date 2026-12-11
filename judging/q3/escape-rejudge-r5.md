# Re-Judge 65 — Escape (`quality3/escape` @ `1970d832`)

- **Date/Time:** 2026-12-11 08:43 AM MST (MEASURED via `TZ=America/Boise date`)
- **Branch / Commit:** `quality3/escape` @ `1970d8320a426b1871fa0e938e3ae2f0aab48af1`
- **Previous Score:** `7.0 / 10` (`fcb1cf67`)
- **New Score:** **`7.8 / 10`** (`+0.8` — huge leap across `s12`, `s13a`, and `s13b`!)
- **Frame-Time Gates (30-draw A/B/A vs baseline `242c116b`):** **BOTH PASS**
  - `escape.s13a`:
    - Baseline `242c116b` A1: `795.3 ms` | A2: `762.1 ms` (mean `778.70 ms`, spread `4.26%`; 66 drawCalls, 117,846 tris) (MEASURED)
    - Trial `1970d832` B: `790.6 ms` (65 drawCalls, 118,472 tris) (MEASURED)
    - Delta vs mean: **`+1.53%` PASS** (also 15-draw A/B/A: A1 `800.4 ms`, B `783.5 ms`, A2 `767.7 ms`, mean `784.05 ms`, delta `-0.07%`; combined mean `+0.73%` PASS)
  - `escape.s12`:
    - Baseline `242c116b` A1: `1763.4 ms` | A2: `1767.4 ms` (mean `1765.40 ms`, spread `0.23%`; 208 drawCalls, 1,183,130 tris) (MEASURED)
    - Trial `1970d832` B: `1777.1 ms` (207 drawCalls, 1,180,262 tris) (MEASURED)
    - Delta vs mean: **`+0.66%` PASS**
- **Sheet:** `judging/q3/sheets/escape-1970d832-sheet.jpg` (117 KB, unmarked 2x2: `escape.s12` film, `escape.s13a` film, `escape.s13b` film, `04-canyon-out-rough`)

## What Improved (T14–T17)
- **T14 (`c685369b`) & T15 (`32ea9411`):** Dramatic `s12` upgrade — large tumbling ceiling chunks falling from the dark starry ceiling, weathered sand with resting shattered floor slabs & rubble on both sides, and warm dust-burst clouds around the toppled column drum and doorway.
- **T16 (`68c82ba6`):** Top lintel and upper tomb facade in `s13a` are now clearly moonlit cool-slate sandstone framing the cracked entrance instead of a near-black slab.
- **T17 (`1970d832`):** Gorgeous `s13b` night sky with diagonal Milky Way band, denser twinkling starfield, and soft silver-blue moonlit ground mist drifting across the canyon mouth toward the warm glowing camp.

## Top Three Remaining Gaps
1. **`s12` immediate foreground sand & starry ceiling chunk detail (`01-s12-ref-film`):** The bottom foreground strip of the sand floor still has a slightly uniform orange-tan band with few small pebbles/cracked flagstone joints peeking through, and the falling ceiling blocks could show a touch of dark-blue starry plaster on one face plus denser golden-cream impact dust plumes.
2. **`s13a` & `04-canyon-out-rough` foreground dark boulders:** The rounded dark brown-purple foreground boulders on the left floor of `s13a` and bottom-left of `04-canyon-out-rough` still read as smooth dark pebbles compared to the crisp angular limestone blocks on the right.
3. **`s13b` distant mesa shading (`03-s13b-ref-film`):** Under moonlight, the twin distant desert mesas still show subtle horizontal step-banding/faceted shading; softening their moonlit ridge shading would elevate `s13b` into the 8s.
