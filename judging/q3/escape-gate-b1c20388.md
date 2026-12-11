# Gate Re-Check 80 — Escape Win-Back (`quality3/escape` @ `b1c20388`)

- **Date / Time (MT):** 2026-12-11, 10:53 AM MST (`TZ=America/Boise`)
- **Branch / Commit:** `quality3/escape` @ `b1c20388e2f42f09c3f820d4c2b02d361c51c16e` (`T19-WB1`)
- **Previous Judged Head:** `d8ffcfd8` (Re-Judge 74 — `8.3 / 10 PROVISIONAL`, `s13a -0.73% PASS`, `s12 +3.31% FAIL`)
- **Contact Sheet:** `judging/q3/sheets/escape-b1c20388-sheet.jpg` (unmarked 2x2: `s13a` rough, `s12` rough, `s13a` film, `s12` film)
- **Verdict:** **8.3 / 10 PASS** (PROVISIONAL **DROPPED** — both gated views PASS; Trial 20 unblocked!)

## Frame-Time Gate (MEASURED, 30 draws/leg A/B/A vs `242c116b`)

### `escape.s13a`
- `base-A1` (`242c116b`): median `761.9 ms` (`66` draw calls, `117,846` tris)
- `trial-B` (`b1c20388`): median `765.7 ms` (`65` draw calls, `118,696` tris)
- `base-A2` (`242c116b`): median `778.7 ms` (`66` draw calls, `117,846` tris)
- Baseline mean: `770.30 ms` | Spread: `2.18%` (vs faster `base-A1`, `+0.50%`)
- **Delta vs baseline mean:** **`-0.60%` — PASS**

### `escape.s12`
- `base-A1` (`242c116b`): median `1769.2 ms` (`208` draw calls, `1,183,130` tris)
- `trial-B` (`b1c20388`): median `1760.1 ms` (`195` draw calls, `1,172,602` tris; `-13` draw calls, `-10,528` tris)
- `base-A2` (`242c116b`): median `1772.0 ms` (`208` draw calls, `1,183,130` tris)
- Baseline mean: `1770.60 ms` | Spread: `0.16%`
- **Delta vs baseline mean:** **`-0.59%` — PASS** (down from `+3.31% FAIL`!)

## Visual Comparison (side-by-side vs `d8ffcfd8`)

- **`escape.s13a`:** Zero visible loss; identical canyon collapse, boulders, sand-fill, and tomb-front silhouette.
- **`escape.s12`:** Buried scorpion cull and Lambert pouring sand curtains show zero visible loss; overall dramatic golden collapse look is fully preserved. Minor close-up note: the 10 replaced immediate-foreground flagstones (`escape_foreground_flagstones`) read slightly flatter/cleaner than `d8ffcfd8`'s stepped PBR slabs (missing the inner carved recess and showing a faint diagonal triangulation seam across the flat top faces). This is small enough that `8.3 / 10` stands cleanly, and PROVISIONAL is dropped.
