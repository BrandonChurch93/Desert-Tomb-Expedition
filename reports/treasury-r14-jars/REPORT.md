# Treasury R14 — Earthenware & Linen at the Chest (Vessel Silhouette/Form vs Cloth Finish)

- Branch: `agent/treasury-r14-jars`
- Preserved earlier branches: `agent/treasury-r6` through `agent/treasury-r13-lighting` untouched and intact.
- R13 lighting comparison note: R13's wall-torch falloff (`agent/treasury-r13-lighting` `@ e18336f3`) was NOT modified or installed by this branch. Mid-round at `12:51:56 UTC`, `origin/main` landed `45132084` ("Keep the treasury wall torch close to the offerings", `distance: 5.5, decay: 2.0`), which entered `agent/treasury-r14-jars` via the mandatory pre-push `git fetch origin main && git merge --no-edit origin/main`. Consequently, Control (`ee45cf85`) and Trial 1 (`fa59d727`) reflect pre-`45132084` lighting (`ede719fe`), while Trial 2 (`fece249f`) and Trial 3 (`8e0a6da7`) reflect post-`45132084` lighting (`de24d5d3` / `4a7719c4`). Within each lighting baseline, every control frame (`hall_control`, `pass_mid`, `chest_revealed`, `chest_empty`) is bit-for-bit identical (verified by SHA-256 in `r14-manifest.json`).

## Verified Reference Inputs
- `Treasury-reference.png` (S05): SHA-256 `12e265ee3aa920b6f2beb6c162be66a9c7701579450b0d3688117ed499661ef6` (verified)
- `04-LOOK.md`: SHA-256 `5c907eba7d0c23d9d2979b288846eebf551dc34a8332a8c7661dd5395cc8c96d` (verified)

## Route Visibility Evidence (Actual Unsteered Expedition Route)
No player steering or diagnostic camera was substituted for the route views:
- `entry_turn` (`tick 9246`, walker `x = 5.386, z = -39.758, yaw = -1.483`): All three foreground earthenware vessels (`amphora_fg`, `amphora_mid`, `amphora_rear`) and their linen mouth covers are already genuinely visible in the lower-right foreground right at the actual doorway entry into Area 4a.
- `pass_eye_height` (`tick 9296`, walker `x = 6.466, z = -39.852, yaw = -1.483`): Ordinary eye-height pass moving past the three foreground jars toward the chest under the live carried torch.
- `pass_mid` (`tick 9352`, walker `x = 7.674, z = -39.958, yaw = -1.483`): By this station the three foreground vessels have exited the right edge of the viewport while the separate small side-chest jar (`treasury.glb` control) remains visible; used as an additional zero-bleed control.
- `near_jars` (`tick 9356`, walker `x = 7.761, z = -39.966`, camera `[7.65, -2.18, -39.55]` looking at `[9.35, -2.72, -38.22]`, `vfov = 44 deg`): One near view of all three foreground earthenware vessels and linen covers under the exact same live carried torch and room sconce.
- Controls retained unchanged across every trial: `hall_control` (`pillars.s04`), `s05` (`treasury.s05`), `chest_revealed` (`tick 9464`), `chest_empty` (`tick 9764`), room shell, fallen figure, cobwebs, and lighting.

## Isolated Trials & Side-by-Side Findings (`rough` and `film`)

### Control — Unchanged `origin/main` (`ee45cf85`)
Proofs: `control-unchanged-rough/` (`r14_ctrl_rough_*.png`), `control-unchanged-film/` (`r14_ctrl_film_*.png`).
- Vessel mismatch vs S05: 7-point faceted `LatheGeometry` profile with floating twin `TorusGeometry` handles (S05 shows handleless hand-turned ovoid storage vessels), bright saturated orange clay, and thick dark cartoon crack lines.
- Cloth mismatch vs S05: Rigid flat-topped `CylinderGeometry` cap with flat untextured beige `linenCloth` and no drape, pleats, overhanging corners, or visible knotted hemp cord.

### Trial 1 — Vessel Silhouette/Form ONLY (`form_only`, commit `fa59d727`, preserved unsuccessful-alone)
Proofs: `trial-1-form-only-rough/` (`r14_t1_rough_*.png`), `trial-1-form-only-film/` (`r14_t1_film_*.png`).
- Isolated change: Replaced only the earthenware vessel geometry (`hand_turned_ovoid_r7` handleless ovoid trio with per-jar height/proportion/lean variation, potter's wheel turning ribs, flat-seated ring feet flush at `y = -3.500 m`, sculpted dusty-sand foot collars, and sandstone-ochre / terracotta-blush / ash-buff kiln-fired clay PBR with fine fissures). Kept the original rigid `CylinderGeometry` cap, `TorusGeometry` cord, and flat untextured `linenCloth` material untouched.
- Observation (`rough` & `film`): Eliminates the cartoon orange clay, thick black cracks, and floating handles, grounding the vessels cleanly on the flagstones. However, vessel silhouette/form alone is insufficient: the flat rigid cylinder cap still reads as a stiff lampshade lid, and `amphora_rear`'s wider ovoid rim visibly clips the top rim of the legacy cylinder cap.

### Trial 2 — Cloth Finish ONLY (`cloth_only`, commit `fece249f`, preserved unsuccessful-alone)
Proofs: `trial-2-cloth-only-rough/` (`r14_t2_rough_*.png`), `trial-2-cloth-only-film/` (`r14_t2_film_*.png`).
- Isolated change: Kept the exact original 7-point `LatheGeometry` vessel, twin `TorusGeometry` handles, and cracked orange `clayAmphora` material untouched. Replaced only the mouth cover with the 4-corner gravity-draped pleated flax-linen cloth + 3-turn braided hemp cord, reef knot, hanging tails, and woven dusty-flax linen PBR.
- Observation (`rough` & `film`): Replaces the rigid cylinder cap with credible gathered linen and braided cord. However, cloth finish alone is insufficient: the unchanged bright-orange faceted vessel with thick black cartoon cracks remains starkly mismatched, and the legacy torus handles + wider legacy shoulder poke through the draped cloth skirt.

### Trial 3 — Combined Vessel Silhouette/Form + Cloth Finish (`combined`, commit `8e0a6da7`)
Proofs: `trial-3-combined-rough/` (`r14_t3_rough_*.png`), `trial-3-combined-film/` (`r14_t3_film_*.png`).
- Combined change: Pairs the hand-turned ovoid vessels, kiln-fired clay PBR, and sculpted dusty-sand foot collars (Trial 1) with the tailored 4-corner gravity-draped woven flax-linen covers and 3-turn braided hemp cord/knot/tails (Trial 2).
- Observation (`rough` & `film`): Resolves both mismatches cleanly across `entry_turn`, `pass_eye_height`, `near_jars`, and `s05` with zero cloth-through-shoulder clipping, zero floating handles, and flush floor contact (`gapMm = 0.0` on all 3 jars). Both `rough` (Play) and `film` (Film) stay consistent in silhouette, clay tone, pleated cloth drape, and cord detail, while all room, fallen-figure, and chest-interaction controls remain bit-identical.

## Verification & Manifest
- Typecheck: `npm run typecheck` passed with zero errors.
- Treasury unit tests: 7/7 test files, 29/29 tests passed (`clayJars.test.ts`, `sconceReach.test.ts`, `chestArt.test.ts`, `fallenFigureAsset.test.ts`, `fallenFigureContact.test.ts`, `shellTier.test.ts`, `treasury.test.ts`).
- Full repository suite: 99/99 test files, 648/648 tests passed (98/99 in parallel + `tools/still-fresh.test.mjs` 1/1 passed solo without SwiftShader contention).
- Complete per-file SHA-256 manifest: `reports/treasury-r14-jars/r14-manifest.json` (64 unmarked PNGs across 4 conditions × 2 tiers × 8 views).
