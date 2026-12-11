# Re-Judge 11 — Burial Chamber and Mask (`quality3/burial`)

- **Date (MT):** Dec 11, 2026, 1:13 AM MT
- **Branch:** `quality3/burial`
- **Commit (MEASURED):** `ef208fba51dd8abe86c540431eedf0e7dcc50202`
- **Re-baseline (`0e77f94f`):** `5.0 / 10` (zero credit given for the `burial.test` camera move per Lead Ruling 1)
- **New score:** `6.4 / 10` (`+1.4` vs re-baseline)
- **Console errors (MEASURED):** `0`
- **Stand-ins count (MEASURED):** `0`
- **Scope check (MEASURED):** Clean — `src/world/burial/*`, `public/assets/burial/*`, plus the Lead-approved `0e77f94f` edit in `src/core/engine.ts`.
- **Doorway walk-through (`burial-doorway-rough`, `z = -104.2`):** Clean unobstructed entry framing the twin fire troughs, flanking gold sun disks, vaulted starry ceiling, and central sarcophagus.

## Draw Calls & Triangles (MEASURED; baseline `242c116b` UNKNOWN)
- `burial-ref-rough` (rough): `129` draw calls, `218,888` triangles
- `burial-doorway-rough` (rough): `130` draw calls, `220,268` triangles
- `burial-fwd-rough` (rough): `129` draw calls, `218,888` triangles
- `burial-back-rough` (rough): `224` draw calls, `1,206,539` triangles *(looks back through doorway into full Gallery of Kings)*
- `burial-ref-film` (film): `129` draw calls, `218,888` triangles
- `burial-mask-film` (film): `52` draw calls, `171,404` triangles

## Baseline Gaps Status
1. Flanking side-wall gold sun disks and smoky blue vaulted star ceiling with moonbeam haze (camera move excluded from credit): **PARTLY FIXED** (both flanking sculpted gold sun disks and the curved blue vaulted starry ceiling with moonlight zenith glow are now in place and look strong; chamber haze and rear fire wall are still noticeably lighter/calmer than S10's billowing smoke clouds and roaring fire line).
2. Close-up mask (`burial-mask-film` vs `S11`): **PARTLY FIXED** (headdress now has luminous cobalt lapis-lazuli star tiles and the glowing yellow cushion is replaced by matte weathered beige linen wrappings; however, the beaded necklace reads as floating bright-blue/gold cylinders clipping through the collar edge, the floral garlands read as small scattered pale petal clumps, the dark chin-gap cutout remains, and the headrest block on the left is still a smooth brown slab).
3. Sarcophagus interior & foreground canopic jars/braziers: **PARTLY FIXED** (sarcophagus interior is now dusty speckled dark granite instead of pitch-black with orange streaks; foreground canopic jars and braziers in `burial-ref-film` remain smooth low-detail primitives).

## Three Most Visible Gaps Now
1. Close-up mask & mummy craft (`burial-mask-film` vs `S11`): floating bright-blue/gold cylinder bead necklace clipping through the rigid collar rim, small scattered petal clumps instead of woven dried floral garlands, remaining dark chin-gap cutout under the jaw, and smooth flat wooden headrest slab.
2. Smooth, low-detail foreground canopic jars, black unlit pedestal braziers, and clean flat floor flagstones (`burial-ref-film` vs `S10`'s weathered cluttered treasure piles, detailed urns, and scattered gold/debris on rough stone).
3. Lighter chamber atmosphere and modest rear flame line (`burial-ref-film` vs `S10`'s thick billowing blue-white smoke clouds under the vaulted sky and tall roaring rear fire trench).

## Regressions
- None observed.
