# Treasury R17: Weakest Linen Fold Audit & Vessel-Specific Adjustment

- **Branch:** `agent/treasury-r17-linen` (branched cleanly from `origin/main` `9cb5c2e918a0f2727cfc088f86805d75da88e106` with R16 fit-corrected jar code from `b1e7d8926e7764f88ffeb28bff363a21b77d30ef`; zero changes to `references/`, zero whole-room lighting edits, zero audio/full film/deploy).
- **Code modified:** `src/world/treasury/clayJars.ts` (`buildTiedJarClothAndCordR7` only).
- **Verification:** `npm run typecheck` clean; `npx vitest run src/world/treasury/` **30 / 30 passed** (7 test files, including `clayJars.test.ts` 4/4, `sconceReach.test.ts` 4/4, `treasury.test.ts` 5/5, `chestArt.test.ts` 2/2, `fallenFigureContact.test.ts` 4/4, `fallenFigureAsset.test.ts` 7/7, `shellTier.test.ts` 4/4).

---

## 1. R16 Motion Clips Index (No Repeat Transfers)

All six uncut, silent, native-speed 24 fps (192 frames, 8.0 s) R16 clips remain on branch `agent/treasury-r16-motion` at commit `b1e7d8926e7764f88ffeb28bff363a21b77d30ef` (zero duplicate copies added to this branch):

| Build / Tier | Exact Relative Path (on `agent/treasury-r16-motion`) | Bytes | SHA-256 |
| --- | --- | ---: | --- |
| Unmodified `a1322716` (`rough`) | `reports/treasury-r16-motion/media/base_rough/r16_base_rough_motion_24fps_silent.mp4` | 2,867,789 | `cfe14c2e9815c2fad56edd400170721abe7d53e6ac1127b619f35f5b39b713c7` |
| Unmodified `a1322716` (`film`) | `reports/treasury-r16-motion/media/base_film/r16_base_film_motion_24fps_silent.mp4` | 2,734,064 | `6b7f6ad508afef5f18df8897486272a3d6d1fd7d58ff199c3edf3f1a56fda110` |
| Rejected R15 combined (`rough`) | `reports/treasury-r16-motion/media/r15_combined_rough/r16_r15_rough_motion_24fps_silent.mp4` | 2,814,361 | `258f0577625ae4f00834a1f53950898a354802a88c6e09d956db9f3fe76fbd20` |
| Rejected R15 combined (`film`) | `reports/treasury-r16-motion/media/r15_combined_film/r16_r15_film_motion_24fps_silent.mp4` | 2,677,637 | `d144452acbc76ae4f9232f345c6118760e3f7fbec4be6d191c361246cc1c5672` |
| Selected R16 fit (`rough`) | `reports/treasury-r16-motion/media/fit_rough/r16_fit_rough_motion_24fps_silent.mp4` | 2,816,661 | `29add10ba0237479abb98ea51956ec0e994c52d4de506ab85d58e956b8187bbe` |
| Selected R16 fit (`film`) | `reports/treasury-r16-motion/media/fit_film/r16_fit_film_motion_24fps_silent.mp4` | 2,667,224 | `40ec90aaddc83d1cc72956f1110b3c95bb8072acf169ba28dfb3994c3c10aecb` |

---

## 2. Weakest Linen Fold Diagnosis (Under Live Torch — Entry & Return)

Unmarked side-by-side comparison of `media/base_rough/` and `media/base_film/` against approved S05 (`Treasury-reference.png`) and `kit/04-LOOK.md` ("Warm torchlight against deep dusty shadow; nothing evenly lit", matte unpolished surfaces):

- **Weakest linen fold (skirt drape below twine cord on both entry and return):** In approved S05 (foreground amphora cluster), the cinched unbleached linen below the twine cord breaks into sharp, pinched triangular pleats — bright torch-catching ridge flanks separated by deep dark-shadowed tuck valleys right below the cord cinch, flaring cleanly into angular hem corners. In the R16 baseline (`base_film/r17_base_film_entry_near_fold.png`, `base_film/r17_base_film_return_near_fold.png`, and `base_rough` equivalents), the skirt used smooth, shallow sine waves (`2.2–6.4 mm` radial displacement) with weak `±12%` crease shading (`0.92 + pleat * 0.12`). Under the live carried torch on both entry (`tick 9290 / 9335`) and return (`tick 9857 / 9902`), the shallow rounded bumps washed out into a smooth, rubbery beige bell.
- **Secondary weakness (mouth cap / rim rollover):** The top cap (`capRows`) had only `0.5–2.2 mm` vertical/radial modulation, reading as a rigid flat drumhead lid under overhead torchlight rather than taut gathered linen over a clay mouth.

---

## 3. Vessel-Specific Linen Fold Adjustment (Zero Room-Light Changes)

Modified only `buildTiedJarClothAndCordR7` in `src/world/treasury/clayJars.ts` (exact same triangle count, `cols = 26` on `rough` / `cols = 64` on `film`, `< 12,000` triangles preserved, zero room light or wall/floor/chest edits):

1. **Single phase-warped pinched-ridge field modulated multiplicatively by corner proximity:** Replaced overlapping smooth sine waves with `basePleat = Math.pow(1 - Math.abs(Math.sin(warpedTheta * 4.0 + ph * 0.5)), 2.1)` (8 organic uneven gathers, `2*PI`-periodic with zero seam jump), multiplied by `cornerWeight` around the 4 cloth corner lobes (`hem.angles[0..3]`) and `tuckSuppress` at `hem.tuckAngle`. Multiplicative modulation keeps every tuck valley at true `0.0` while raising corner-aligned ridges cleanly (`foldAmp = 7.5 mm` below the cord flaring to `25 mm` at the corner lobes).
2. **Directional shadow valleys under the twine cinch:** Deepened valley self-occlusion (`underCordAO` `0.36 -> 0.94`, `valleyContrast` `0.38 -> 1.14`) so pinched ridge flanks catch warm torchlight while tucked valleys hold dark shadow under both entry and return torch angles.
3. **Mouth-rim tension gathers:** Connected `capRows` rollover (`+6.2 mm` radial gather modulation, `-16 mm` concave mouth sag, `0.70 -> 0.98` central sag shading) to the same `ridgePleat` phase while preserving `+5 mm` vertical clearance above the clay lip.
4. **Quad-centroid clearance guard:** Added the quad centroid `(pa+pb+pc+pd)*0.25` to the 3-pass `minMidpointClearanceM = 0.0028` clamp and kept valley `baseClearance` at `4.4 mm + chordSagitta`, eliminating the 3-pixel rough-tier pinhole observed in Trial 2.

---

## 4. Retained Failed Views

All failed / insufficient views are preserved unmarked under `reports/treasury-r17-linen/media/`:

1. **`media/base_rough/` and `media/base_film/` (9 stills each):** R16 baseline showing the original washed-out smooth-bell linen skirt under live torchlight on entry and return.
2. **`media/failed_trial1_rough/` and `media/failed_trial1_film/` (9 stills each):** First R17 fold trial using additive incommensurate waves (`rWave1 + rWave2 + cornerRidge`). Visual inspection and pixel diff (`only 2,016 px > 25` on `entry_near_fold` film) showed overlapping waves filled in the tuck valleys so `ridgePleat` rarely dropped below `~0.35`, leaving the fold improvement too weak to read in passing motion.
3. **`media/failed_trial2_rough_pinhole/r17_failed_trial2_rough_entry_near_fold_pinhole.png`:** Second R17 trial with `baseClearance = 0.0032` and edge-midpoint-only clamping. Film was clean, but rough-tier inspection caught a tiny ~3-pixel terracotta pinhole inside one deep valley on `amphora_mid`, fixed in the final build by bumping `baseClearance` to `0.0044` and adding the quad-centroid check.

---

## 5. Controls Verification

| Control View | `rough` (Base vs Final) | `film` (Base vs Final) | Result |
| --- | --- | --- | --- |
| `hall_control` (`pillars.s04`) | `e543256137a1` vs `e543256137a1` (`maxD = 0`) | `a9e445414646` (matches R16 `fit_film_hall_control.png` `a9e445414646` bit-for-bit; `base_film` had captured before async Pillars GLB textures settled) | **Unchanged (bit-identical)** |
| `chest_reveal` (`tick 9461`, open chest + jewel) | `358e18f3068c` vs `358e18f3068c` (`maxD = 0`) | `f77102329c06` vs `f77102329c06` (`maxD = 0`) | **Bit-identical** |
| `chest_empty` (`tick 9767`, empty lined chest) | `b018008309bc` vs `b018008309bc` (`maxD = 0`) | `d081e29e9fe6` vs `d081e29e9fe6` (`maxD = 0`) | **Bit-identical** |
| `floor_contact` (`tick 9335`, low grazing feet check) | Lower 600 px (all 3 jar feet & floor): `maxD = 0`, `0` changed px | Lower 600 px (all 3 jar feet & floor): `maxD = 0`, `0` changed px | **All jar feet & floor bit-identical** (only upper-right `amphora_mid` skirt edge at `y < 120 px` updated) |

---

## 6. What Changes to a Passing Player (Honest Assessment)

**What clearly improves on both entry and return (`rough` and `film`):**
- **Entry pass (`entry_pass` / `entry_near_fold`):** As the player walks into the treasury carrying the live torch (`12,690 px > 15` changed on `entry_pass` film; `59,509 px > 15` on `entry_near_fold` film), the three offering jars no longer read as smooth beige bells under the twine. Crisp pinched linen ridges catch warm golden torchlight on their north-west/west flanks while deep shadowed tuck valleys anchor the cloth beneath the cord cinch, with zero terracotta cut-through or rough-tier pinholes.
- **Return pass (`return_pass` / `return_near_fold`):** Walking back out past the jars from the opposite side (`48,718 px > 15` changed on `return_pass` film; `57,329 px > 15` on `return_near_fold` film), the opposite flanks of the pinched corner ridges catch the live torch while the away flanks fall into genuine shadow, making the woven cloth read consistently as draped linen in both travel directions without altering room lighting.

**What still looks imperfect (honestly noted, out of scope for this single fold pass):**
- Looking straight down onto the top center of the jar mouth cap in close proximity reveals a faint radial UV pinch star at the pole (`uvRad = s * 0.95`).
- The smaller separate jar behind the foreground chest uses its own procedural geometry outside `clayJars.ts` and remains unchanged.
- The pale sculpted dust-drift collar discs around the jar bases (`contactShadowMaterial`) still read slightly uniform against the warm floor slabs; left untouched because R17 scoped strictly to one vessel-specific linen fold adjustment.
