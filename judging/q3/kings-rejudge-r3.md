# Re-Judge 54 — Gallery Kings (`quality3/kings` @ `242ee2e2`)

- **Date/Time:** 2026-12-11 06:29 AM MST (MEASURED via `TZ=America/Boise date`)
- **Branch / Commit:** `quality3/kings` @ `242ee2e225cb5aa7e3d7aa3172bf7e5555d2843d`
- **Previous Score:** `8.4 / 10` (`5e56dc1e`)
- **New Score:** **`8.8 / 10`** (`+0.4`)
- **Frame-Time Gate (`gallery.look`, 15 draws, A/B/A vs baseline `242c116b`):** **PASS (`+1.06%`)**
  - Baseline `242c116b` A1: `2432.1 ms` (251 drawCalls, 1,138,724 tris) (MEASURED)
  - Trial `242ee2e2` B: `2452.1 ms` (246 drawCalls, 1,135,713 tris) (MEASURED)
  - Baseline `242c116b` A2: `2420.6 ms` (251 drawCalls, 1,138,724 tris) (MEASURED)
  - Baseline mean: `2426.35 ms`; baseline leg spread: `0.47%` (MEASURED)
  - Delta: `+1.06%` (`<= +2%` PASS)
- **Sheet:** `judging/q3/sheets/kings-242ee2e2-sheet.jpg` (187 KB, unmarked 2x2: `gallery.look` film, King 3 closeup, King 7 & King 2 closeup, King 5 far-bay closeup)
- **Lead Sighting Note ("small white blocky crown"):** Confirmed by comparing `01-gallery-look-film` against `SR1 Anchor Kings 5 to 8`: King 6 (left bay 2, bearded architect) intentionally wears a stepped stone ziggurat/fortress crown in the approved anchor. It is an anchor-faithful feature, not stray geometry, though its shader currently reads slightly pale/chalky cream-white in `gallery.look` and would benefit from warming toward aged sandstone/gilded stone.

## What Improved
- Hero foreground and mid-hall kings (King 7 twin daggers & obsidian/red scale wrap, King 2 ram horns & rainbow scale cloak, King 3 turquoise-and-gold diamond lattice & leaning pose, King 4) show crisp sculpted anatomy, rich inlay color separation, and convincing warm gold PBR speculars while reducing draw calls (`251 -> 246`) and triangles (`1,138,724 -> 1,135,713`).

## Top Three Remaining Gaps
1. **Far-bay king lighting (`04-king5-film`, left bay 6 `z=-92.9`):** King 5 (`king5_left6`) and the bays beyond him are almost completely silhouetted in darkness because the far-bay torches provide minimal illumination on the statue face and torso, hiding King 5's tall gold crown, beaded collar, and rosette wrap (`SR1 Anchor Kings 5 to 8`).
2. **King 1 wrap & lotus crown (`01-gallery-look-film`, front-left):** King 1's wrap reads as pale cream/brown diagonal stripes rather than the deep cobalt-lapis and burnished gold chevron bands of `SR3 08`, and his lotus crown reads slightly dull/matte bronze compared to the bright specular gold petals of the reference.
3. **King 6 fortress crown tone & King 3 sunburst density (`01-gallery-look-film`, `02-king3-film`):** Warm King 6's pale cream stepped fortress crown toward aged sandstone/gold to match `SR1 Anchor Kings 5 to 8`, and densify King 3's radial sunburst fan behind his helmet to match `SR3 08`'s fuller golden rays.
