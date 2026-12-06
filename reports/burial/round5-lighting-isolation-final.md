# Burial R5 — Visual-Lighting Isolation (Pre-Ignition Legibility & Post-Ignition Shadow Pockets)

## Branch & Commit Lineage (R4b & All Prior History Preserved Unchanged)

- **Shared room baseline (`origin/main`)**: `ae193edb8a3cdb1d89ae61a0365e585f3251ceaf` (0 changes in `src/` or `world/` relative to `48221df3`)
- **Preserved R4b branches (untouched)**:
  - `agent/burial-ignition-r4b` @ `ee93e152cec3cdc8ce77ac6aeffd707def006b20` (and `reports/burial/round4b-ignition-and-visibility-final.md` unchanged)
  - `agent/burial-proofs-r4b` @ `166019a191c1f3ac3e15181018627b40c81d7639`
- **R5 source branch**: `agent/burial-lighting-r5` (branched from `agent/burial-ignition-r4b` @ `ee93e152`)
  - **Cause 1 commit (pre-ignition carried-torch legibility)**: `cfd30e0efd54e2d7b88fdc007014bc610c487d4f` (`src/core/engine.ts`, `src/scenes/burial-lighting.test.ts`)
  - **Cause 2 commit (post-ignition shadow pockets at sarcophagus & far wall)**: `ecdf8e21032a167049d894e649cf3a90d839544e` (`src/world/burial/spec.ts`, `src/world/burial/chamber/loader.ts`, `src/scenes/burial-lighting.test.ts`)
- **Immutable R5 proof branch**: `agent/burial-proofs-r5` @ `9b347e6d5685b41bf1b7f0892719cc7b41533d50` (branched from `origin/main` `ae193edb`)
- **Exact S10 target verified**: `references/approved/Desert Tomb Expedition - SR2 10 Burial Chamber - 2720x1530.png` (`SHA-256: 05bcbb30c773e383530938b451daf0611aa96e46b0db5ab9b1cf84cb6f142764`)

## Isolated Source File SHA-256s

| File | SHA-256 |
| --- | --- |
| `src/core/engine.ts` | `2e6a317b3b6eb8199e8dae4b9499fb2cc975d8f0e79920bc493c963dc84f0390` |
| `src/world/burial/spec.ts` | `a384588becd3d15f804dd950d2cd7b9d7648f0a81e2bf06b7d2603e1237a472e` |
| `src/world/burial/chamber/loader.ts` | `759d1325b797710d1d4050a0f6ee57f160c48550e167e8ddf92e3c20c2d8c26a` |
| `src/scenes/burial-lighting.test.ts` | `0877bc35b7e406fde1fe13b4913bc8b5fdaf827602c56087ca8868016d0b4565` |

## Cause 1 — Pre-Ignition Carried-Torch Legibility (`cfd30e0e`)

- **Root cause**: `syncCarriedTorchAndHands()` in `src/core/engine.ts` forced `torchAsset.light.intensity = 0; visible = false` whenever `carriedTorchActive` and `mountedToolsInHands` were false during performer clips, even while `walkSim.state.tools.inventory.torch` was held in hand (`main_hand` / `other_hand`) and lit (`lit === true`). That left the hand, iron cage, and nearest stone lip near-black before ignition in R4b.
- **Isolated fix**: Keep `torchAsset.light` active at a tight near-field pool (`PERFORMER_HELD_TORCH_DISTANCE_M = 2.9`, `PERFORMER_HELD_TORCH_INTENSITY_SCALE = 0.16`, `decay = 2.0`, `~2.56 cd` flickered) when a performer clip holds a lit torch in hand. Because the sarcophagus front face stands `3.275 m` from the left trough front, the pool smoothly attenuates to zero before reaching the sarcophagus or far wall.
- **Unchanged invariants**: Zero change to `camp.test` (bit-identical `666,872` bytes to R4b), `gallery.test` (adjacent room untouched), `hands.test`, tool visibility, collision, ignition contact, authored gait, anchors, light positions, or fixed cameras.

## Cause 2 — Post-Ignition Shadow Pockets at Sarcophagus & Far Wall (`ecdf8e21`)

- **Root cause**: All four `BURIAL_FIRE_LIGHTS` had identical left/right intensities and long unshadowed ranges (`5.4` at `16.0 m` back-wall; `3.5` at `10.5 m` front troughs) stacked on top of full-strength Cycles-baked firelight (`BURIAL_CHAMBER_LIGHT_GAIN = 1.0`, `BURIAL_CHAMBER_METAL_SHARE = 1.0`), washing out the dark obsidian sarcophagus and upper far-wall shadow pockets into twin uniform orange channels.
- **Isolated fix (all four light positions preserved unchanged)**:
  - `burial_fire_back_left` (`[-1.55, -2.78, -112.0]`): `baseIntensity: 2.95`, `distance: 5.4`, `color: 0xff9635`
  - `burial_fire_back_right` (`[1.55, -2.78, -112.0]`): `baseIntensity: 1.9`, `distance: 4.6`, `color: 0xff8a2b`
  - `burial_fire_trough_left` (`[-0.812, -2.86, -106.5]`): `baseIntensity: 2.1`, `distance: 3.6`, `color: 0xff9432`
  - `burial_fire_trough_right` (`[0.812, -2.86, -106.5]`): `baseIntensity: 1.45`, `distance: 3.1`, `color: 0xff8628`
  - `BURIAL_CHAMBER_LIGHT_GAIN = 0.72`, `BURIAL_CHAMBER_METAL_SHARE = 0.78`
- **Verification**: `npm run typecheck` **PASS**, `src/world/burial/burial.test.ts` + `src/world/burial/chamber/chamber.test.ts` + `src/scenes/burial-lighting.test.ts` **15/15 PASS**, `npm run dist-check` **PASS**.

## Immutable Proof Branch (`agent/burial-proofs-r5` @ `9b347e6d`)

All 13 individual `1280x720` unmarked film-tier renders (ordinary shared colour) + 5 unmarked comparison strips + `proofs/burial/r5/MANIFEST.json`:

| Unmarked Strip | SHA-256 |
| --- | --- |
| `proofs/burial/r5/strips/strip_r5_preignition_r4b_vs_r5.png` | `17c1ca80161a6ea3c83d2e27b68bd0f18fbd7b4f0a62a1f7d2c2e6efa4d28d31` |
| `proofs/burial/r5/strips/strip_r5_postignition_r4b_vs_r5.png` | `d8cce398e89dea0f7c8f99d73df6cb9b89abd76842b68aac700fee4b85dc6beb` |
| `proofs/burial/r5/strips/strip_r5_onset_walker_low.png` | `9f08a2ca6e505736194f756a010abc567a9806a1d43e68e376aa002a1aabc95b` |
| `proofs/burial/r5/strips/strip_r5_s10_vs_burial_walker.png` | `39d3a40439f7b1fef0faf865691b9b5f73033c8e321f1727194911cb6fc36307` |
| `proofs/burial/r5/strips/strip_r5_controls_camp_gallery_hands.png` | `2574dfe9915488fc13dc3587bce5079f6c52a34d316ce02d72ce0d3f60da942b` |
