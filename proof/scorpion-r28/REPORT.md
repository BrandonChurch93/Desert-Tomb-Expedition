# Scorpion Round 28 — Foot-Pad / Contact Shadow & Shell / Pincer Definition Proof

## Commits & Preserved Branches
- Runtime branch: `agent/scorpion-runtime-r28`
  - Trial 1 commit (`746893c6ee551d577148fb68a97d860ead0f67ca`): slender tapered arachnid tarsus & rounded dark foot-pad geometry (`public/assets/creatures/scorpion/scorpion.glb` via `tools/refine-scorpion-tarsus.py`), grounded shadow/dust `depthTest: false` fix for `arch_sand` cutout, tighter grounded shadow/dust pass (`src/creatures/scorpionLoader.ts`), and root-walking `ensureGroundGrid()` (`src/creatures/scorpion.ts`).
  - Trial 2 commit (`5ea524a4` — exact full SHA recorded in `MANIFEST.json` / git log): part-aware carapace & pincer finish (`aScorpPart` per-vertex weights on single shared chitin material in `src/creatures/scorpionLoader.ts`, zero extra draw calls, zero extra lights, zero emissive, zero global exposure change).
- Immutable proof branch: `agent/scorpion-look-proof-r28` (branched from `origin/main` @ `97388a22c3d90ef3b1203533983b5b5a0ed88548`).
- Preserved untouched: `origin/main` (`97388a22`), `agent/scorpion-runtime-r26` (`559981c9`), `agent/scorpion-look-proof-r26` (`f01fd0bf`), `agent/scorpion-runtime-r27` (`8ba5d5a7`), `agent/scorpion-look-proof-r27` (`048eca04`), and `references/`.

## Trial 1 — Visible Foot-Pad / Tip Shape & Contact Shadow (Reversible Commit `746893c6`)
- Root cause of R27 artifacts:
  1. Broad blunt leg ends: `scorpion_leg_tibia_mesh` tapered only to a ~16 cm wide blunt cylinder near `x = 1.88 m`.
  2. Tiny pale tip shapes reading above the sand: proven via live A/B visibility toggle. `arch_sand` renders with `depthWrite: false, renderOrder: 2`; when foreground sand overlapped the buried 2–3 cm tip of a planted leg, `scorpion_foot_dust_fx` (`renderOrder: 4, depthTest: true`) failed depth-test right over the buried tip and punched an unshadowed bright sand hole inside the foot shadow.
- Defeated Alternative 1A (`alt1a_shadow_only`): tightening shadow/dust radii on the unchanged blunt R27 GLB with `depthTest: true` failed — the blunt 16 cm leg ends and pale sand cutout still read clearly above the sand (`comparisons/r28_compare_trial1_retreat_t19_r27_vs_alt1a_vs_r28.png`, `comparisons/r28_compare_trial1_approach_t116_r27_vs_alt1a_vs_r28.png`).
- Winning Trial 1:
  - Reshaped `scorpion_leg_tibia_mesh` (`tools/refine-scorpion-tarsus.py`) keeping exact triangle count (`13,856` tris <= 25,000) and exact `1.8788 m` reach while tapering `x in [0.90, 1.88]` into a slender curved arachnid tarsus with a compact rounded dark foot-pad.
  - Set `depthTest: false` on the grounded floor shadow/dust plane (`scorpion_foot_dust_fx`, `renderOrder: 4`), tightened shadow core/halo (`coreR = 0.24`, `haloR = 0.48`), slope-conformed `bodyOvals`, and moved dust plumes slightly outward at low alpha.

## Trial 2 — Shell & Pincer Definition Under Unchanged Gallery Fires (Reversible Commit `5ea524a4`)
- Constraints held strictly: unchanged gallery fires, zero extra lights, zero global exposure change, zero camera change, zero route change, zero emissive, zero extra draw calls.
- Defeated Alternative 2A (`alt2a_uniform_gloss`): lifting specular gloss/envMap uniformly across the shared chitin material washed the dorsal carapace into a flat grey plastic blob and brightened legs and shoulders equally with the pincers (`comparisons/r28_compare_trial2_hiss_t270_trial1_vs_alt2a_vs_r28.png`).
- Winning Trial 2:
  - Added per-vertex `aScorpPart` (`[pincerHeroWeight, carapaceDorsalWeight, darkRecessLegWeight]`) on cloned hero geometries sharing the single chitin material (`src/creatures/scorpionLoader.ts`).
  - Foreground pincers (`claw_hand`, `claw_thumb`, `claw_lower`) receive crisper satin-obsidian roughness (`0.14..0.29`) and warm fire-facing bevels along domes and cutting jaws; dorsal carapace and tail plates stay deep obsidian with curvature-driven plate-lip bevels (tightened overhead envMap lobe to avoid grey dome wash); recessed shoulder sockets (`claw_upper`) and grounded legs stay darker (`roughness 0.40..0.62`), separating torso and pincers cleanly in silhouette in both player view and close 3/4 (`comparisons/r28_compare_player_hiss_t270_vs_S09_TH.png`, `comparisons/r28_compare_close3q_t270_vs_TG_TH.png`).

## Verification & Honest Regression Check
- Typecheck & unit tests: `npm run typecheck` PASS (`0` errors); `npx vitest run src/creatures/` PASS (`7/7` tests — budgets: `13,856` tris <= 25,000, draw calls <= 35, textures <= 4 MB, zero emissive, determinism & rest-bay checks).
- Exact loaded `floor.glb` + `sand.glb` foot audit (`audits/r28_foot_audit.json`, `1,724` tris, `0.50 m` spatial index, `buildTimeMs = 3.43 ms`, `warmed40QueriesPerFrameUs median = 4.49 us`, `lifecycleReentry.passed = true` at `0.0002 mm`):
  - Primary route (`seed 1922`): `maxSamplerErrMm = 0.0006` (R27: `0.0006`), `trueStanceMaxTipSlideMm = 0`, `lowLiftSwingMaxTipSlideMm = 0`, `maxStepTransitionJumpMm = 0`, `trueStanceMaxPenCombinedMm = 4.93 mm` (R27: `1.20 mm`; `0` samples > 5 mm; stone max `4.03 mm`), `trueStanceMaxHoverMm = 6.63 mm` (R27: `5.90 mm`), `warmedRigStepUs median = 62.7 us`.
  - Held-out lateral sand route (`seed 4207`): `maxSamplerErrMm = 0.0007` (R27: `0.0007`), `trueStanceMaxTipSlideMm = 0`, `lowLiftSwingMaxTipSlideMm = 0`, `maxStepTransitionJumpMm = 0`, `trueStanceMaxPenCombinedMm = 6.14 mm` (R27: `1.96 mm`; `11` samples > 5 mm on steep sand bank; stone max `4.02 mm`), `trueStanceMaxHoverMm = 8.46 mm` (R27: `7.00 mm`), `warmedRigStepUs median = 49.9 us`.
  - Regression disclosure: the ~3–4 mm rise in `trueStanceMaxPenCombinedMm` (and ~0.7–1.5 mm hover delta) comes from the downward-drooping rounded foot-pad sole geometry on `scorpion_leg_tibia_mesh` extending ~3–4 mm below the exact tip vertex `x = 1.8788 m` measured across all tibia vertices. It remains sub-centimeter (`<= 4.03 mm` on stone, `<= 6.14 mm` on steep held-out sand drift) with zero tip slide and zero step jump.
- Lead clearance probe (`audits/r28_lead_clearance_probe.json`): `0` intersections across all 6 phases (3,464 overlapping bounding-box checks against 16 plinth + 16 statue boxes).
- Moving clips (`clips/*_640x360_20fps.mp4`, silent, exact same ticks as R27) & temporal shimmer (`audits/r28_shimmer_metrics.json`):
  - `player_cam` (120 frames): `meanAbsDiffRoi = 1.1963` (R27: `2.1861`, -45.3%), `meanSecondDiffFlickerRoi = 1.8671` (R27: `3.5509`, -47.4%), `p99SecondDiffFlickerRoi = 43.0` (R27: `79.0`, -45.6%).
  - `low_side_approach` (45 frames): `meanAbsDiffRoi = 6.9322` (R27: `11.4146`, -39.3%), `meanSecondDiffFlickerRoi = 10.7071` (R27: `16.7511`, -36.1%).
  - `low_side_retreat` (45 frames): `meanAbsDiffRoi = 6.4156` (R27: `10.4717`, -38.7%), `meanSecondDiffFlickerRoi = 10.7497` (R27: `16.6027`, -35.3%).

## Dependency List & Smallest Port From Current `main` (`97388a22`)

### Runtime Dependencies (zero new npm packages)
- Uses only existing repo dependencies (`three`, `typescript`, `vitest`, `tsx`). No changes to `package.json`, `package-lock.json`, `src/main.ts`, room geometry, camera, routes, or lighting.

### Smallest Port From Current `main` (`97388a22`) — Code Files (Required: 3 files; Optional Tests/Tools: 4 files)
Required runtime code:
1. `src/creatures/scorpionGroundIndex.ts` (new, 228 lines): exact-surface `0.50 m` spatial triangle index for `arch_floor` + `arch_sand`.
2. `src/creatures/scorpion.ts` (+413 / -... lines vs `main`): lifecycle-safe `ensureGroundGrid()`, vertical-first liftoff/touchdown swing pose, R23/R24 motion & ground sampling, read-only leg audit state.
3. `src/creatures/scorpionLoader.ts` (+732 / -... lines vs `main`): R25/R28 part-aware `aScorpPart` chitin PBR shader, slope-conforming `depthTest: false` contact shadow & dust pass.

Optional tests & offline audit/asset tools (not loaded at runtime):
4. `src/creatures/scorpion.test.ts` (updated unit test coverage).
5. `tools/refine-scorpion-tarsus.py` (reproducible GLB tarsus/foot-pad mesh refiner).
6. `tools/scorpion-r26-runtime-audit.ts` (R26 runtime sampler audit).
7. `tools/scorpion-r27-foot-audit.ts` (R27/R28 exact-triangle moving-foot & CPU audit).

### Smallest Port From Current `main` (`97388a22`) — Asset Files (5 files, all under `public/assets/creatures/scorpion/`)
1. `public/assets/creatures/scorpion/scorpion.glb` (`487,896` B — R23/R24 rig + R28 refined slender tarsus/foot-pad `scorpion_leg_tibia_mesh`, `13,856` tris).
2. `public/assets/creatures/scorpion/scorpion_albedo.png` (`673,604` B).
3. `public/assets/creatures/scorpion/scorpion_normal.png` (`734,060` B).
4. `public/assets/creatures/scorpion/scorpion_orm.png` (`665,092` B).
5. `public/assets/creatures/scorpion/manifest.json` (updated asset manifest).

### Smallest Delta From R27 (`8ba5d5a7`) — 2 Code Files + 1 Asset File (+1 Offline Script)
- Code: `src/creatures/scorpionLoader.ts`, `src/creatures/scorpion.ts`.
- Asset: `public/assets/creatures/scorpion/scorpion.glb`.
- Optional offline generator: `tools/refine-scorpion-tarsus.py`.
