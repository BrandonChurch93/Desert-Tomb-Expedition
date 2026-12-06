# Treasury R16 — Playable Moving Entry, Turn Around Nearer Vessel, and Cloth-to-Vessel Fit Check

**Status:** Checkpoint 5 (unmodified `rough`/`film`, retained rejected R15 combined `rough`/`film`, and fit-corrected `rough` complete; fit-corrected `film` rendering).
**Branch:** `agent/treasury-r16-motion` (branched from `origin/main` `a1322716`, merged `f83ab78e`).
**Preserved R15 branches:** `agent/treasury-r15-jars-code` (`11690b1a`) and `agent/treasury-r15-jars-proofs` (`cd64d6f2`) untouched.

## Playable Moving Path (Identical Across All Captures)
- 192 continuous frames at native speed (`24 fps`, `8.0 s` silent H.264 MP4, `1280x720`, `2.5` 60 Hz simulation ticks/frame) starting from actual Area 4a doorway entry (`tick 9246`, `[5.386, -1.90, -39.758]`) under the live carried torch and current room sconce.
- Smoothly approaches and turns around the nearer earthenware vessel (`amphora_fg` at `[8.894, -3.05, -38.575]`, radius `0.275`, height `0.90`, floor `-3.50`, rim `-2.60`) along the real walkable floor before turning back toward the room center and hero chest.

## Cloth-to-Vessel Contact Finding & Fit-Only Fix
- **Retained rejected example (`media/r15_combined_rough/`, `media/r15_combined_film/`):** On the close playable turn (`turn_near_rim`, frame 136), the unmodified R15 combined trial shows visible terracotta triangles cutting through the draped linen skirt hem below the twine knot/tails on `amphora_fg` and along the front skirt hem of `amphora_mid` at BOTH `rough` and `film`.
- **Root cause:** Diagonal and horizontal cloth triangle chords spanning steep hem-lobe `Δv` transitions across the convex upper shoulder bulge dipped inward below the clay radius (`baseClearance` down to `2.2 mm` + uncompensated vertical `ly` offset), while the two hanging twine tails floated proud of the thin linen (`+18.5..22 mm` off jar).
- **Fit-only change (`src/world/treasury/clayJars.ts`, `buildTiedJarClothAndCordR7`):**
  1. Added chordal sagitta compensation + `cols = 26`, `skirtRows = 7` on `rough` (keeping `preview`/`film` within the `< 12,000` triangle test budget).
  2. Locked skirt vertex `ly = jarPt.y` and added an exact 3-pass quad midpoint clearance clamp guaranteeing `>= 2.8 mm` clearance across every horizontal, vertical, and diagonal triangle midpoint on all 3 jars at `rough`, `preview`, and `film`.
  3. Seated the two hanging twine tails directly onto the draped linen (`jPt.r + 7.6..10.6 mm`).
  4. Added automated unit test in `src/world/treasury/clayJars.test.ts` (30/30 treasury tests passing).
- **Verified on `media/fit_rough/`:** Terracotta cut-through is completely eliminated on both `amphora_fg` and `amphora_mid`, twine tails sit cleanly against the linen, and `hall_control` (`e543256137a1`) and `chest_empty` (`b018008309bc`) remain bit-identical.
