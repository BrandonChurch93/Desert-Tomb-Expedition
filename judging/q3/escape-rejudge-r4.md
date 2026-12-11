# Re-Judge 57 — Escape (`quality3/escape` @ `fcb1cf67`)

- **Date/Time:** 2026-12-11 07:14 AM MST (MEASURED via `TZ=America/Boise date`)
- **Branch / Commit:** `quality3/escape` @ `fcb1cf67e47f586efcfb4ab589c3490789cff1ac`
- **Previous Score:** `6.4 / 10` (`97adde7a`)
- **New Score:** **`7.0 / 10`** (`+0.6` — clears the `7.0` floor! All 13 units are now `>= 7.0`!)
- **Frame-Time Gates (30-draw A/B/A vs baseline `242c116b`):** **BOTH PASS (FASTER THAN BASELINE)**
  - `escape.s13a`:
    - Baseline `242c116b` A1: `799.1 ms` (66 drawCalls, 117,846 tris) (MEASURED)
    - Trial `fcb1cf67` B: `768.7 ms` (65 drawCalls, 118,464 tris) (MEASURED)
    - Baseline `242c116b` A2: `783.7 ms` (66 drawCalls, 117,846 tris) (MEASURED)
    - Baseline mean: `791.40 ms` | Baseline spread: `1.95%` | Delta: **`-2.87%` PASS**
  - `escape.s12`:
    - Baseline `242c116b` A1: `1790.0 ms` (208 drawCalls, 1,183,130 tris) (MEASURED)
    - Trial `fcb1cf67` B: `1782.4 ms` (207 drawCalls, 1,180,254 tris) (MEASURED)
    - Baseline `242c116b` A2: `1821.4 ms` (208 drawCalls, 1,183,130 tris) (MEASURED)
    - Baseline mean: `1805.70 ms` | Baseline spread: `1.74%` | Delta: **`-1.29%` PASS**
- **Sheet:** `judging/q3/sheets/escape-fcb1cf67-sheet.jpg` (105 KB, unmarked 2x2: `escape.s12` film, `escape.s13a` film, `escape.s13b` film, `04-canyon-out-rough` canyon-mouth exit walk frame)

## What Improved
- **Trial 12 (`9605e586`):** Softened `s13a` exterior doorway sand mound and added neutral silver-grey moonlit collapse mist billows across the court floor (`02-s13a-ref-film`).
- **Trial 13 (`0f74bd73`):** Warm golden-cream collapse dust billows around the toppling pillar and far gallery doorway in `01-s12-ref-film` while cutting overdraw (`-1.29%`, `207` vs `208` drawCalls).
- **Trial 13b (`fcb1cf67`):** Widened and moon-lifted `s13b` canyon-mouth framing cliffs — completely removing the solid-black right wall in `04-canyon-out-rough` — while merging `s13a` cliff/mist draw calls (`-2.87%`, `65` vs `66` drawCalls).

## Top Three Remaining Gaps
1. **`s12` foreground sand floor & collapse debris (`01-s12-ref-film`):** The foreground sand floor still reads as a uniform flat orange-tan sheet lacking cracked flagstone joints, scattered rubble chunks, and dust-burst clouds around the fallen column drums (`SR3 12`), and the falling ceiling debris lacks the dramatic broken starry ceiling chunks of the reference.
2. **`s13a` upper facade moonlight & foreground boulder angularity (`02-s13a-ref-film`):** The upper lintel/arch above the two colossi reads slightly dark/flat compared to `SR4 13a`'s moonlit cracked stone lintel and star frieze, and the foreground dark boulders read somewhat smooth/rounded compared to angular shattered limestone blocks.
3. **`s13b` night sky richness & moonlit ground mist (`03-s13b-ref-film`, `04-canyon-out-rough`):** The night sky lacks `SR4 13b`'s richer Milky Way band and denser starfield, and adding subtle moonlit sand ripples/wispy ground mist across the canyon mouth floor would bring `s13b` much closer to the reference.
