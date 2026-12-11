# Re-Judge 69 — Gallery Kings (`quality3/kings` @ `5412a213`)

- **Date/Time:** 2026-12-11 09:16 AM MST (MEASURED via `TZ=America/Boise date`)
- **Branch / Commit:** `quality3/kings` @ `5412a21317c2510da79cd9190149af9ddc62ce2f` (newest head at start; T20 `b8e068e9` pushed mid-measurement and queued for next pass)
- **Previous Score:** `8.8 / 10` (`242ee2e2`)
- **New Score:** **`9.1 / 10`** (`+0.3` — **FOURTH `9.0+` UNIT ON THE SCOREBOARD!**)
- **Frame-Time Gate (`gallery.look`, 30-draw A/B/A vs baseline `242c116b`):** **PASS (`-0.15%`, 5 fewer draw calls)**
  - Baseline `242c116b` A1: `2321.6 ms` | A2: `2353.6 ms` -> **mean `2337.60 ms`**, **spread `1.37%`** (251 drawCalls, 1,138,724 tris) (MEASURED)
  - Trial `5412a213` B: `2334.2 ms` (246 drawCalls, 1,135,713 tris) (MEASURED)
  - Delta vs baseline mean: **`-0.15%` PASS**
- **Sheet:** `judging/q3/sheets/kings-5412a213-sheet.jpg` (203 KB, unmarked 2x2: `gallery.look` rough, `player-back` rough, `gallery.king1.close` film, `gallery.look` film)

## What Improved (T17–T19)
- **King 1 cobalt-lapis & burnished gold chevrons (`5412a213`):** Replaced the dark brown-and-cream zebra stripes with deep royal cobalt-lapis and burnished antique gold chevrons that unify King 1 with the cobalt murals and starry vault.
- **King 6 stepped-ziggurat fortress crown patina (`b663ca49`):** Aged sandstone/travertine & antique gold patina reads authentically in both wide and close-up angles.
- **Far-bay King 5 (`left_6`) dark-gold readability (`7e089892`):** Cleanly lifted out of silhouette shadow without emissive or added lights.

## Top Three Remaining Gaps (for 9.3+)
1. **King 1 lotus crown specular gleam (`03-king1-film`):** Crown petals read slightly matte-warm; brightening their metallic gold specular sheen (targeted by T20 `b8e068e9`) will make the foreground crown pop in `gallery.look`.
2. **King 8 (`02-player-back-rough`) lapis-blue specular balance:** Under nearby torchlight, King 8's cobalt-lapis torso reads slightly uniform satin-blue; adding subtle mineral veining/roughness breakup across the lapis shell would match King 1's material richness.
3. **Plinth foot-contact AO across bays:** Subtly deepening the dark contact shadow right under the kings' gilded sandals/toes where they meet the dusty sandstone plinths would ground the statues even more firmly.
