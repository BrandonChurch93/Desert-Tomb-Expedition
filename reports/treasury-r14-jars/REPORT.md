# Treasury R14 — Earthenware & Linen at the Chest (Checkpoint 1: Unchanged Control)

Branch: `agent/treasury-r14-jars` (branched from `origin/main` `@ ede719fe`).
Earlier branches (`agent/treasury-r6` through `agent/treasury-r13-lighting`) are untouched and intact.
R13 local lamp falloff (`agent/treasury-r13-lighting` `@ e18336f3`) is treated as a comparison only and is NOT installed on this branch; all room lights, geometry, fallen figure, and chest interactions remain unchanged as controls.

## Verified References
- `Treasury-reference.png` (S05): SHA-256 `12e265ee3aa920b6f2beb6c162be66a9c7701579450b0d3688117ed499661ef6` (verified)
- `04-LOOK.md`: SHA-256 `5c907eba7d0c23d9d2979b288846eebf551dc34a8332a8c7661dd5395cc8c96d` (verified)

## Route Visibility Evidence (Unchanged Control)
- Actual entry turn into Area 4a (`entry_turn`, `tick 9246`, walker `x = 5.386, z = -39.758, yaw = -1.483`): all three foreground earthenware amphorae (`amphora_fg`, `amphora_mid`, `amphora_rear`) and their linen caps are already genuinely visible in the lower-right foreground without any player steering or diagnostic substitution.
- Ordinary eye-height pass (`pass_eye_height`, `tick 9296`, walker `x = 6.466, z = -39.852, yaw = -1.483`): the three vessels remain prominent in the lower-right foreground as the walker approaches the chest; by `pass_mid` (`tick 9352`, `x = 7.674`), the three foreground vessels have exited the right edge of the frame while the smaller side-chest jar remains visible.
- Near view under the same live carried torch (`near_jars`, `tick 9356`, walker `x = 7.761, z = -39.966`, camera `[7.65, -2.18, -39.55]` looking at `[9.35, -2.72, -38.22]`, `vfov = 44 deg`): exposes both mismatches against S05 clearly at both `rough` and `film`:
  - Vessel silhouette/form: faceted 7-point lathe profile, floating twin torus handles (S05 shows handleless hand-turned ovoid storage jars), bright saturated orange clay, and thick cartoon black crack lines.
  - Cloth finish: rigid flat-topped `CylinderGeometry` cap with no drape, pleats, overhanging cloth corners, woven flax texture, or visible knotted hemp cord.

## Checkpoint 1 Proof Folders
- `reports/treasury-r14-jars/control-unchanged-rough/` (8 unmarked PNGs + `r14_ctrl_rough_manifest.json`)
- `reports/treasury-r14-jars/control-unchanged-film/` (8 unmarked PNGs + `r14_ctrl_film_manifest.json`)

## Next Trials (In Progress)
1. Trial 1 (`trial-1-form-only`): isolate vessel silhouette/form + clay surface/foot contact only, retaining original `origin/main` rigid cylinder cloth cap & torus cord unchanged.
2. Trial 2 (`trial-2-cloth-only`): isolate draped flax-linen cloth finish + braided hemp cord/knot only, retaining original `origin/main` 7-point lathe vessel & torus handles unchanged.
3. Trial 3 (`trial-3-combined`): combine vessel silhouette/form + draped flax-linen cloth finish together at both `rough` and `film`.
