# Re-Judge 72 — Tomb Front (`quality3/front` @ `1b48b063`)

- **Date/Time:** 2026-12-11 09:37 AM MST (MEASURED via `TZ=America/Boise date`)
- **Branch / Commit:** `quality3/front` @ `1b48b0637aab35f4982be0b2fa8305960e67396b`
- **Previous Score:** `7.9 / 10` (`043decb5`)
- **New Score:** **`8.3 / 10`** (`+0.4` — breaks cleanly into the 8s!)
- **Frame-Time Gate (`front.test`, 5-leg interleaved 30-draw A/B/A/B/A vs baseline `242c116b`):** **PASS (`+1.91%` — thin headroom under `+2.0%`!)**
  - Baseline `242c116b`: A1 `483.5 ms` | A2 `478.6 ms` | A3 `492.3 ms` -> **mean `484.80 ms`**, spread `2.83%` (44 drawCalls, 74,591 tris) (MEASURED)
  - Trial `1b48b063`: B1 `501.4 ms` | B2 `486.7 ms` -> **mean `494.05 ms`** (44 drawCalls, 72,891 tris) (MEASURED)
  - Delta vs baseline mean: **`+1.91%` PASS** (keep future trials zero-cost or trim ~1-2% for breathing room)
- **Sheet:** `judging/q3/sheets/front-1b48b063-sheet.jpg` (106 KB, unmarked 2x2: `front.test` rough, `front-fwd` rough, `front-back` rough, `front.test` film)

## What Improved (T20–T21)
- **Steeper diagonal shadow & deep foreground canyon shadow band (`6da8b062`, `1b48b063`):** Crisp diagonal sun-shadow slashing across the left colossus and sunlit doorway while plunging the foreground canyon floor and silhouetted framing boulders into deep dramatic shade (`SR2 S02` chiaroscuro).
- **Softer falling sand veils (`1b48b063`):** Wispy, natural sunlit sand-drift streams over the upper lintel and star frieze instead of hard vertical bars.
- **Clean stratified canyon rock:** Confirmed zero diagonal canyon-rock striping on all views.

## Top Three Remaining Gaps (for 8.7+)
1. **Sun-disc & doorway relief depth (`01-front-ref-rough`, `04-front-ref-film`):** The central carved sun-disc on the sealed stone tomb door reads slightly faint/pale under direct sunlight; deepening the recessed carved stone grooves and vertical door-seam shadow would create a bold iconic centerpiece.
2. **Colossi monolithic stone weathering:** Both seated colossi read slightly smooth/clay-like on their torsos and arms compared to the richly weathered canyon cliffs; subtle sandstone pitting, wind-eroded cracks, and deeper collar/facial shadow relief would elevate them to ancient monolithic carvings.
3. **Canyon exit reverse view (`03-front-back-rough`):** Looking back out through the narrow canyon gap, the distant exterior canyon bend reads as a smooth orange-brown gradient; subtle stratified sandstone texture would strengthen the reverse walking view.
