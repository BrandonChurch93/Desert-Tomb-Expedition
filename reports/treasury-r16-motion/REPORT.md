# Treasury R16 — Playable Moving Entry, Turn Around Nearer Vessel, and Cloth-to-Vessel Fit Check

**Status:** Final (complete across `rough` and `film`).
**Branch:** `agent/treasury-r16-motion` (branched from `origin/main` `a13227165459a3e187de5f51d02cf708880aa9ed`, merged `origin/main` `f83ab78e`).
**Preserved R15 branches (untouched):**
- Code: `agent/treasury-r15-jars-code` `@ 11690b1a5d29f415391130ad9f95e7fe8d87c6ea`
- Proofs: `agent/treasury-r15-jars-proofs` `@ cd64d6f25eed7543b38a32194aac74fac5d29c87`

## Playable Moving Path & Lighting (Identical Across All Captures)
- **Format:** Uncut, silent, native-speed `24 fps` H.264 MP4 (`1280x720`, `192` frames, `8.0 s`, `yuv420p`, no audio stream; `2.5` 60 Hz simulation ticks per frame alternating `2`/`3`).
- **Route:** Begins at actual Area 4a doorway entry (`tick 9246`, `[5.386, -1.90, -39.758]`) under the live flickering carried torch and current room sconce (including the shortened sconce reach on `origin/main`), walks inward at eye height, smoothly curves around the nearer vessel (`amphora_fg` at `[8.894, -3.05, -38.575]`, radius `0.275`, height `0.90`, floor `-3.50`, rim `-2.60`) along the real walkable floor (`>= 0.65 m` clearance from vessels/chests/walls), inspects the rim, cord, pleated skirt, and floor contact in continuous motion, then turns smoothly away toward the room center and hero chest (preserving free-looking).
- **Matched unmarked stills:** Extracted directly from exact frames of the uncut motion path (`entry` f0, `approach` f56, `turn_west` f96, `turn_near_rim` f136, `turn_away` f184), plus `s05` (`treasury.s05`), `chest_empty` (empty chest on return after jewel pickup at `tick 9771`), and `hall_control` (`pillars.s04`).

## Cloth-to-Vessel Weak Point in Motion & Fit-Only Fix
- **Retained rejected example (`media/r15_combined_rough/`, `media/r15_combined_film/`):** On the close playable turn around `amphora_fg` (`turn_near_rim`, frame 136), the unmodified R15 combined trial (`11690b1a`) exhibits clear **cloth-to-vessel cut-through** at BOTH `rough` and `film`: jagged terracotta triangles poke through the draped linen skirt hem directly below and to the right of the twine knot/tails on `amphora_fg`, and along the front skirt hem of `amphora_mid`. In addition, the two hanging twine tails (`+18.5..22 mm` off jar) stand proud of the thin draped linen (`+3..6 mm`) in profile.
- **Root cause (`buildTiedJarClothAndCordR7` in `src/world/treasury/clayJars.ts`):**
  1. Along the steep transitions between long asymmetric hem lobes and tucked edges, horizontal and diagonal cloth triangle chords span large `Δv` across the convex outward-bulging upper shoulder, dipping inward below the clay surface when `baseClearance` tapers to `2.2 mm`.
  2. An uncompensated vertical vertex offset (`ly = jarPt.y + sin(st*pi)*pleat*0.0022`) shifted skirt vertices down into wider clay shoulder radii without re-evaluating `jarPt.r`.
  3. On `rough`, `cols = 20` and `skirtRows = 5` increased horizontal and vertical chordal sagitta (`~4.5–5.0 mm`).
- **Surgical fit-only change (`src/world/treasury/clayJars.ts`, `src/world/treasury/clayJars.test.ts`):**
  1. Added chordal sagitta compensation in neck and skirt clearance and raised `rough` cloth conformance to `cols = 26, skirtRows = 7` (keeping `preview`/`film` strictly under the `12,000`-triangle test budget).
  2. Locked skirt `ly = jarPt.y` exact and added a 3-pass quad midpoint clearance clamp (with synchronized seam column `col === 0 / cols`) guaranteeing `>= 2.8 mm` true clearance on every horizontal, vertical, and diagonal triangle midpoint across all 3 jars at `rough`, `preview`, and `film`.
  3. Seated the two hanging twine tails onto the draped cloth surface (`jPt.r + 7.6..10.6 mm`).
  4. Added an automated triangle-midpoint clearance unit test in `src/world/treasury/clayJars.test.ts` (`30/30` treasury tests passing, `tsc --noEmit` clean).
- **Selected fit-corrected result (`media/fit_rough/`, `media/fit_film/`):** Terracotta cut-through is completely eliminated on both `amphora_fg` and `amphora_mid` at BOTH `rough` and `film`, twine tails rest naturally against the draped linen, and the chosen jar silhouette, terracotta surface, and linen weave remain unchanged.

## Preserved Controls & Scope Boundaries
- No changes to the fallen figure, chests, room shell, other rooms, or lights (`git diff origin/main --stat` touches only `src/world/treasury/{clayJars.ts,clayJars.test.ts,geometry.ts,materials.ts,textures.ts}` and `reports/treasury-r16-motion/`).
- **Bit-identical controls verified in `r16-manifest.json`:**
  - `rough` `hall_control` (`pillars.s04`): `e543256137a1` across unmodified, rejected R15 combined, and selected R16 fit.
  - `rough` `chest_empty` (return after jewel pickup): `b018008309bc` across unmodified, rejected R15 combined, and selected R16 fit.
  - `film` `chest_empty` (return after jewel pickup): `d081e29e9fe6` across unmodified, rejected R15 combined, and selected R16 fit.
  - `film` `hall_control` (`pillars.s04`): verified visually intact (`r16_fit_film_hall_control.png`; byte size reflects async film texture streaming timing during parallel render, with zero code changes outside `src/world/treasury/`).

## What Still Looks Wrong
1. **Base dust collar reads slightly bright/flat from high angles:** In overhead turning views (`turn_west`, `turn_near_rim`), the sculpted sandy foot collar (`collarGeom`) reads a bit pale and ring-like around the dark jar foot rather than deeply shaded floor-crevice occlusion.
2. **Cloth cap top center reads slightly taut from straight above:** When looking almost directly down onto the mouth in `turn_near_rim`, the central mouth cover is smooth with minor radial UV convergence at the exact pole (`r = 0`).
3. **Close-range polygon faceting on `rough` shoulder:** Within `~0.75 m` of `amphora_fg` on `rough` (`radialSegs = 20`), mild faceting is still visible along the terracotta shoulder silhouette (smooth on `film`).
4. **Mid-air cobweb card between `amphora_fg` and `amphora_mid`:** Passing closely around `amphora_fg` reveals the existing room cobweb card floating between the vessels (part of unmodified room staging, left untouched in R16).

## Deliverables Index (`reports/treasury-r16-motion/`)
- `r16-manifest.json`: Master SHA-256 and byte manifest for all 6 capture sets (6 uncut silent native-speed 24 fps MP4s + 48 unmarked stills).
- `media/base_rough/`, `media/base_film/`: Unmodified room (`origin/main` `a1322716`) motion pair + stills.
- `media/r15_combined_rough/`, `media/r15_combined_film/`: Retained rejected R15 combined (`11690b1a`) motion pair + stills (showing skirt cut-through).
- `media/fit_rough/`, `media/fit_film/`: Selected R16 fit-corrected motion pair + stills.
