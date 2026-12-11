# Re-Judge 67 — Hands (`quality3/hands` @ `9bac2bef`)

- **Date/Time:** 2026-12-11 09:02 AM MST (MEASURED via `TZ=America/Boise date`)
- **Branch / Commit:** `quality3/hands` @ `9bac2befa2ea968bff1c8868e1a755e419a931b5`
- **Previous Score:** `8.5 / 10` (`3bf9a9b0`)
- **New Score:** **`8.9 / 10`** (`+0.4` — knocking on the door of `9.0`!)
- **Frame-Time Gate (`hands.test`, 30-draw A/B/A vs baseline `242c116b`):** **PASS (`-0.98%`, faster than both baseline legs)**
  - Baseline `242c116b` A1: `1956.9 ms` | A2: `1994.7 ms` -> **mean `1975.80 ms`**, **spread `1.93%`** (143 drawCalls, 910,358 tris) (MEASURED)
  - Trial `9bac2bef` B: `1956.5 ms` (143 drawCalls, 911,654 tris) (MEASURED)
  - Delta vs baseline mean: **`-0.98%` PASS**
- **Sheet:** `judging/q3/sheets/hands-9bac2bef-sheet.jpg` (127 KB, unmarked 2x2: `hands.test` rough, `hands-camp` rough, `hands-gallery` rough, `hands.test` film)

## What Improved (T14–T18)
- **Weathered wood grain & charred collar gradient (`d5c86466`):** Replaced the near-black torch handle tube with authentic weathered warm wood grain and subtle charring right under the hammered brass collar, legible in dark rooms, gallery, and camp daylight.
- **Blackened forged iron pry-bar hook (`e9e6ae35`, `9bac2bef`):** Eliminated chunky Voronoi facets in favor of authentic blackened forged iron with crisp scraped-steel bevel edges and a rich darker leather grip loop.
- **Warm torch bounce on inner right hand & pry bar (`94fac9f0`):** Warm amber firelight catches the inner right thumb, fingers, and left edge of the pry-bar hook in dark rooms, uniting both hands in the same light source.
- **Seamless woven canvas cuffs (`f4900aa4`):** Eliminated the UV wrap seam on both sleeves across all lighting environments.

## Top Three Remaining Gaps (to break 9.0+)
1. **Knuckle/tendon micro-relief & desert grime in daylight (`02-hands-camp-rough`):** Under bright camp sunlight, the backs of both hands and thumbs read slightly smooth/uniform compared to the rich material detail of the cuffs, wood shaft, and iron; subtle knuckle creases, tendon shading, and dusty grime would elevate the hands to 9.0+.
2. **Torch upper cage rim-scatter & soot wisps (`01-hands-ref-rough`, `04-hands-ref-film`):** Subtle warm amber rim-scatter along the top iron cage bars and slightly softer rising soot wisps above the flame tip would heighten dark-room realism.
3. **Finger-to-shaft grip contact darkening:** Subtle ambient-occlusion darkening where the fingers and thumbs wrap around the torch wood shaft and leather pry-bar grip would anchor both grips even more convincingly.
