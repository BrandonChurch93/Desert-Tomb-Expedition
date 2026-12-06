# Treasury R17: Weakest Linen Fold Audit & Vessel-Specific Adjustment (Checkpoint 1 — Baseline)

Branch: `agent/treasury-r17-linen` (branched from `origin/main` `9cb5c2e918a0f2727cfc088f86805d75da88e106` with R16 fit-corrected jar code from `b1e7d8926e7764f88ffeb28bff363a21b77d30ef`).

## 1. R16 Motion Clips Index (No Repeat Transfers)

All six uncut silent native-speed 24 fps R16 clips remain on branch `agent/treasury-r16-motion` at commit `b1e7d8926e7764f88ffeb28bff363a21b77d30ef`:

| Build / Tier | Exact Relative Path | SHA-256 |
| --- | --- | --- |
| Unmodified `a1322716` (`rough`) | `reports/treasury-r16-motion/media/base_rough/r16_base_rough_motion_24fps_silent.mp4` | `cfe14c2e9815...` (full hash sent in index update; preserved verbatim on `agent/treasury-r16-motion`) |
| Unmodified `a1322716` (`film`) | `reports/treasury-r16-motion/media/base_film/r16_base_film_motion_24fps_silent.mp4` | `6b7f6ad508af...` |
| Rejected R15 combined (`rough`) | `reports/treasury-r16-motion/media/r15_combined_rough/r16_r15_rough_motion_24fps_silent.mp4` | `258f0577625a...` |
| Rejected R15 combined (`film`) | `reports/treasury-r16-motion/media/r15_combined_film/r16_r15_film_motion_24fps_silent.mp4` | `d144452acbc7...` |
| Selected R16 fit (`rough`) | `reports/treasury-r16-motion/media/fit_rough/r16_fit_rough_motion_24fps_silent.mp4` | `29add10ba023...` |
| Selected R16 fit (`film`) | `reports/treasury-r16-motion/media/fit_film/r16_fit_film_motion_24fps_silent.mp4` | `40ec90aaddc8...` |

## 2. Weakest Linen Fold Diagnosis (Baseline Under Live Torch — Entry & Return)

Comparing `reports/treasury-r17-linen/media/base_rough/` and `reports/treasury-r17-linen/media/base_film/` unmarked side-by-side against approved S05 (`Treasury-reference.png`) and `kit/04-LOOK.md` ("Warm torchlight against deep dusty shadow; nothing evenly lit", "matte painted plaster and unpolished limestone"):

- **Weakest linen fold (skirt drape below twine cord, both entry and return):** In approved S05 (foreground amphorae), the cinched flax linen below the twine breaks into crisp, pinched triangular pleats — sharp outward-catching ridge crests separated by deep shadowed tuck valleys right beneath the cord cinch, flaring naturally into angular hem corners. In our R16 baseline (`r17_base_film_entry_near_fold.png`, `r17_base_film_return_near_fold.png`, `r17_base_rough_entry_near_fold.png`, `r17_base_rough_return_near_fold.png`), the skirt uses smooth low-amplitude sine waves (`2.2–6.4 mm` radial displacement) and shallow `±12%` crease shading (`creaseAO = underCordAO * hemSoftness * (0.92 + pleat * 0.12)`). Under the warm live torch on both entry (`tick 9290 / 9335`) and return (`tick 9857 / 9902`), the shallow sinusoidal hills wash out into a smooth, rubbery beige bell with soft blobs instead of crisp linen folds.
- **Secondary weakness (mouth cap / rim rollover):** The top cap (`capRows`) currently has only `0.5–2.2 mm` vertical/radial modulation, reading as a flat rigid drumhead lid under close overhead torchlight rather than taut gathered linen over a clay mouth.

## 3. Next Step (Vessel-Specific Linen Fold Adjustment Only)

Next commit will test one vessel-specific adjustment strictly inside `buildTiedJarClothAndCordR7` (`src/world/treasury/clayJars.ts`) — zero room lighting changes — replacing the shallow rounded sine skirt with crisp pinched ridge pleats, deeper tucked shadow valleys under the twine cinch, and subtle radial rim gathers, while retaining failed/rejected trials and verifying bit-identical hall, chest reveal, chest empty, and floor-contact controls.
