# Re-Judge 18 — Gallery Kings (`quality3/kings`)

- **Date (MT):** Dec 11, 2026, 1:39 AM MT
- **Branch:** `quality3/kings`
- **Commit (MEASURED):** `cdc30cc62cbe20174778e256be29670f944a6b38`
- **Baseline (`242c116b`):** `6.0 / 10`
- **Previous re-judge (`6a4edc0c`):** `7.0 / 10`
- **New score:** **7.3 / 10** (`+1.3` vs baseline, `+0.3` vs previous) — **MEETS 7.0 BAR**
- **Console errors (MEASURED):** `0`
- **Stand-ins count (MEASURED):** `0`
- **Scope check (MEASURED):** Clean — `src/world/gallery/kings/*`, `public/assets/gallery/bay1/*`, `public/assets/gallery/kings/*` only.

## Draw Calls & Triangles (MEASURED; baseline `242c116b` UNKNOWN)
- `01-player-fwd-rough` (rough): `223` draw calls, `966,334` triangles
- `02-player-back-rough` (rough): `256` draw calls, `713,602` triangles
- `03-king1-rough` (rough): `57` draw calls, `210,879` triangles
- `04-king1-film` (film): `57` draw calls, `210,879` triangles
- `05-king3-film` (film): `106` draw calls, `347,626` triangles
- `06-king7-film` (film): `68` draw calls, `330,250` triangles
- `07-king8-film` (film): `108` draw calls, `450,644` triangles

## Baseline Gaps Status
1. Blown-out pale/washed gold exposure and washed lapis across Bays 2–8: **FIXED** (including King 6's deepened burnished antique gold torso/shoulders and carved warm limestone stepped crown in Trial 3).
2. King 1 crossed forearms, fists, and rods (`04-king1-film`): **FIXED**
3. King 3 black elbow seam & clay-looking right arm (`05-king3-film`): **FIXED** (black crease completely healed; right arm now reads as hammered burnished antique bronze-gold).

## Three Most Visible Gaps Now (Polish Toward 8–9)
1. King 8 robe (`07-king8-film`) still reads as smooth glossy dark-navy porcelain/plastic with clean stars rather than cracked matte carved lapis stone (Trial 5 in progress).
2. Low-poly untextured grey-beige rubble chunks in front of King 3's plinth (`01-player-fwd-rough`, `02-player-back-rough`; `KING3_RUBBLE` in `src/world/gallery/kings/spec.ts`) read as flat smooth clay polygons against the weathered stone floor.
3. Thin dark diagonal scratch line on King 3's right cheek and slightly pale/smooth beige crown spikes (`05-king3-film`) compared to the rich hammered bronze-gold arm and face.

## Cross-Unit Items (Outside Kings Scope)
- Cream doorway voids (`02-player-back-rough`) and smooth orange center aisle sand cone belong to Gallery Hall.

## Regressions
- None observed.
