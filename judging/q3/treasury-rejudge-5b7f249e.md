# Re-Judge 98 — Treasury (`quality3/treasury` @ `5b7f249e`)

- **Date/Time:** 2026-12-11 01:20 PM MST
- **Branch / Commit:** `quality3/treasury` @ `5b7f249e6b11887b09c7ec70d090c5e80bc12b6f` (Changes 36–38 beyond `d4b3a774`)
- **Score:** **9.3 / 10 PASS** (up from 9.0 at `d4b3a774`, `+0.3`)
- **Contact Sheet:** `judging/q3/sheets/treasury-5b7f249e-sheet.jpg`

## Frame-Time Gates (30-draw A/B/A vs baseline `242c116b`)
1. Walk (`02-player-in-rough`):
   - `base-A1` (`242c116b`): `915.9 ms` median (`46` draw calls, `75,132` tris) — MEASURED
   - `trial-B` (`5b7f249e`): `925.1 ms` median (`47` draw calls, `75,541` tris) — MEASURED
   - `base-A2` (`242c116b`): `917.4 ms` median (`46` draw calls, `75,132` tris) — MEASURED
   - Baseline average: `916.65 ms`, baseline spread: `0.16%` (`< 2%`, ultra-tight)
   - Delta: **`+0.92%` PASS** (`<= +2.0%` gate)
2. Reference (`treasury.s05`):
   - `base-A1` (`242c116b`): `1112.0 ms` median (`50` draw calls, `80,850` tris) — MEASURED
   - `trial-B` (`5b7f249e`): `961.8 ms` median (`50` draw calls, `79,107` tris) — MEASURED
   - `base-A2` (`242c116b`): `1118.5 ms` median (`50` draw calls, `80,850` tris) — MEASURED
   - Baseline average: `1115.25 ms`, baseline spread: `0.58%` (`< 2%`, clean)
   - Delta: **`-13.76%` PASS** (`<= +2.0%` gate)

## Visual Assessment (vs `d4b3a774`)
- **Wind-sculpted foreground sand mound (Change 36):** Replaces the smooth rounded mound with natural asymmetric lobes, S-curved diagonal dune crest, and slip-face ripples cleanly tucked under the golden vessels.
- **Leaning golden statue patina & contact shadows (Change 37):** Chiselled antique-gold patina, crevice tarnish, and floor/wall contact shadows ground the leaning statue convincingly into the corner behind the chariot wheel.
- **Foreground chest iron straps (Change 38):** Crisp metallic rim glints along the forged-iron bands and studs add tactile material contrast on the foreground chests.

## Top Three Remaining Gaps
1. **Back-right wall & ceiling shadow readability (`01`, `02`, `05`):** At `5b7f249e`, the upper-right carved wall and ceiling slabs behind the open hero chest remain very dark (note: builder's follow-up Change 39 at `f9766764` already addresses room readability).
2. **Hero open-chest gold mound & inner lid bounce (`01`, `02`, `05`):** Slightly richer coin/gem sparkle micro-variation and a soft warm gold-bounce highlight on the open inner chest lid would elevate the centerpiece treasure.
3. **Foreground amphora clay-to-dust transition (`01`, `05`):** Softening the slightly sharp horizontal boundary between the darker clay shoulder and lighter dusty lower belly on the two right-foreground jars will make them feel even more natural.
