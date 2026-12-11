# Re-Judge 38 — Burial Chamber (`burial`)

- **Timestamp:** Dec 11, 2026, 4:14 AM MT
- **Branch / Commit:** `quality3/burial` @ `d6479e0e65caf9c80eff1058fb60577532420997` (newest head when unit was reached; includes Trials 7–11)
- **Score:** **7.6 / 10** (+0.8 vs `9b52dcee` at 6.8 / 10 — cleanly clears 7.0 minimum)
- **Frame-time gate (30-draw-per-leg A/B/A vs branch point `242c116b`, `burial-fwd-rough`, 1280x720 rough, MEASURED):**
  - `base-A1`: 760.5 ms median (mean 765.45 ms, 57 draw calls, 203,276 tris)
  - `burial-d6479e0e`: 759.0 ms median (mean 768.39 ms, 58 draw calls, 168,606 tris)
  - `base-A2`: 766.8 ms median (mean 767.34 ms, 57 draw calls, 203,276 tris)
  - Baseline spread: 0.82% (clean). Cumulative delta vs baseline mean (763.65 ms): **-0.61%** (faster than both baseline legs) -> **PASS** (<= +2%).
- **Sheets:** `judging/q3/sheets/burial-d6479e0e-s10-sheet.jpg`, `judging/q3/sheets/burial-d6479e0e-s11-sheet.jpg`

## What improved
- 30-draw A/B/A frame-time check is a clean -0.61% PASS (occluded mummy/mask cull dropped triangles from 203,276 to 168,606).
- S10 vault smoke is now soft and translucent, showing the starry vault through wispy tendrils instead of an opaque white-grey oval.
- S11 mask under-chin hollow is cleanly sealed by the sculpted antique-gold neck gorget; mummy wrapping now reads as coarse-woven antique Egyptian linen; beaded necklace cords sit flush on the chest.

## Top three gaps (polish toward 8.5-9)
1. **S11 burial pillow, flower garlands, & mask patina (`burial-mask-film`):** The pillow beneath the mask still reads as a sharp-edged rectangular wooden-toned board with smooth wavy stripes rather than a soft crumpled antique linen shroud (`SR1 11`), the shoulder garlands read as sparse flat brown disc sticks, and the mask gold/enamel look slightly clean/new compared to `SR1 11`'s patinated hammered gold and dusty interior haze.
2. **S10 foreground canopic jars, dark braziers, & bright ceiling blue (`burial-ref-film`):** The two pale-tan foreground jars still look smooth and unweathered, the foreground brazier bowls are dark silhouettes, and the vaulted ceiling blue reads slightly bright/clean compared to `SR2 10`'s deep smoky midnight-blue vault.
3. **S10 foreground floor & firelight drama (`burial-ref-film`):** Adding weathered debris/soot variation on the central stone tiles and richer firelight warmth toward the sarcophagus base will move S10 closer to `SR2 10`'s dramatic symmetry.
