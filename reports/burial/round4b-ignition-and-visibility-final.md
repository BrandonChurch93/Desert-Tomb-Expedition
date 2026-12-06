# Burial R4b — Isolated Global Tool Visibility Fix & Current-Main Burial Ignition Motion

## Branch & Commit Lineage (No History Overwritten)

- **Base (`origin/main`)**: `48221df37a9532f72aaa4e15593c137f922986a2`
- **Source branch**: `agent/burial-ignition-r4b` (branched from `48221df3`; R4 `agent/burial-ignition-r4` @ `8d4d9acf` and `agent/burial-proofs-r4` @ `f06066a1` untouched)
  - **Commit 1 (isolated global tool visibility fix)**: `7c4dbd4c91e490a62fb4a310ff33c7bdf941d941`
    - Files: `src/scenes/blockout.ts`, `src/core/engine.ts`, `src/scenes/tool-visibility.test.ts`
  - **Commit 2 (isolated burial ignition motion on current main)**: `cc92ba1e99b54422cf519e5b0f8f436c73f37268`
    - Files: `src/perform/performer.ts`, `src/perform/performer.test.ts`, `src/core/engine.ts`, `src/capture/interface.ts`
- **Immutable R4b proof branch**: `agent/burial-proofs-r4b` @ `166019a191c1f3ac3e15181018627b40c81d7639` (branched from `origin/main` `48221df3`, preserving all prior proof branches untouched)
- **Exact S10 reference verified**: `references/approved/Desert Tomb Expedition - SR2 10 Burial Chamber - 2720x1530.png` (`SHA-256: 05bcbb30c773e383530938b451daf0611aa96e46b0db5ab9b1cf84cb6f142764`)

## Isolated Source File SHA-256s

| File | SHA-256 |
| --- | --- |
| `src/scenes/blockout.ts` | `beab272bd05bf26306068b01882b0382e7739d957be2e4467f451cc9037e7d98` |
| `src/scenes/tool-visibility.test.ts` | `72adee8dadb31782fe64edab29aa1b16e2f9f64343663c18341b874c915ab4c7` |
| `src/perform/performer.ts` | `004ae36bd54a5da7dd0e27b824f2278a261e33e14965236b61b2aeb97c03ea11` |
| `src/perform/performer.test.ts` | `9898c03ba345bdc7fcce388cb2b551068fc1ed097afda3b165c49b032584b45b` |
| `src/core/engine.ts` | `943cb33bbd12091d630b03b04b95ddeced2c41c85630ab05e90a9adb6bfebb4f` |
| `src/capture/interface.ts` | `a1a4750e9bb0477eb320caea6ddb8cb046a8cdd9226c557915305d8b5a12b345` |

## Commit 1 — Isolated Global Tool Visibility Fix (`7c4dbd4c`)

- **Root cause**: `applyToolVisibility()` in `src/scenes/blockout.ts` toggled visibility using the stand-in mesh references (`torchStandIn`, `pryBarStandIn`, `mirrorStandIn`) rather than the hand-mount/prop groups, and `attachLoadedProp()` could drop the hand-mount visibility state when replacing a stand-in with a loaded GLB prop or switching headset/desktop/render modes.
- **Fix**: Preserves visibility state across loaded-prop replacement, keeps camp-crate tools, holder/stowed torch, right-hand pry bar, and headset/render modes strictly scoped, and restores hand-mount visibility deterministically.
- **Verification**:
  - Dedicated unit tests in `src/scenes/tool-visibility.test.ts` (loaded prop vs stand-in, right hand, camp crate, holder/stowed torch, headset/desktop/render modes before/after).
  - Unchanged film-tier control renders: `ctrl_camp_test.png` (all camp crate tools intact), `ctrl_hands_test.png` (loaded left torch + right pry bar intact), `ctrl_burial_test.png` (fixed doorway camera unchanged), `ctrl_burial_walker.png` (unchanged).
  - Full test suite: `npm test` **36/36 PASS**, `npm run typecheck` **PASS**, `npm run dist-check` **PASS**.

## Commit 2 — Burial Left-Hand Ignition Motion on Current Main (`cc92ba1e`)

Trialed exclusively against current `origin/main` (`48221df3`) installed oil geometry (not R3's lower feed), with fixed cameras, layout, and original files untouched:

- **Installed left oil trough (`burial_oil_basins`)**: 12 triangles, bounds `x ∈ [-0.972, -0.652]`, `y ∈ [-3.257, -3.207]`, `z ∈ [-107.41, -105.59]` (oil top `y = -3.207`).
- **Installed left stone trough lip**: 51 triangles, `max y = -3.1245` (`8.25 cm` above oil top).
- **Fire picture vs triangulated surface & light onset**:
  - `burial_flame_cores`: `y ∈ [-3.125, -2.627]`
  - `burial_flame_outer`: `y ∈ [-3.136, -2.266]`
  - `burial_fire_trough_left` PointLight: `[-0.812, -2.86, -106.5]` (`intensity = 0` pre-onset, `3.302` lit)
  - Exact ignition tick: `ignitionContactTick = 168`, `WalkSimulation.runScript = 168`, `Engine.stepBlockoutAutopilot = 169` (+1 tick from autopilot wait/action dispatch order). Equal-tick proof renders `t=168` (dark chamber, flame tip on oil) vs `t=169` (first lit tick, oil trough blazing) at both walker height and low camera confirm exact 1-tick onset.
- **Reach, clearance, and presence proof (all 345 ticks at 60 Hz)**:
  - Feet anchor: `[-0.25, -3.5, -105.375]` on floor `y = -3.500` (`delta = 0.000 m`).
  - Max shoulder-to-hand reach: `0.7733 m` (`<= 0.78 m`), min hand height above floor: `0.6963 m`.
  - Min flame-segment distance to triangulated oil: `0.00014 m` (tick 165).
  - Min iron cage (`torch_iron_cage`) clearance to stone trough lip: **`0.0319 m` (`3.19 cm` clear)**.
  - Min iron cage clearance to triangulated oil: **`0.0184 m` (`1.84 cm` clear)**.
  - Min cloth/hand (`finger_left_index_prox`, `explorer_cuff_left`, `explorer_wrist_wrap_left`) clearance to stone trough lip: **`0.2205 m` (`22.05 cm` clear)**.
  - Frames where torch is absent across all 345 ticks: **`0` (`[]`)**.

## Immutable Proof Branch (`agent/burial-proofs-r4b` @ `166019a1`)

All 23 PNGs (16 individual `1280x720` unmarked film-tier renders in ordinary shared colour + 7 unmarked side-by-side comparison strips) and `proofs/burial/r4b/MANIFEST.json` are committed on `agent/burial-proofs-r4b`:

| Unmarked Strip | SHA-256 |
| --- | --- |
| `proofs/burial/r4b/strips/strip_onset_t168_vs_t169.png` | `0f1f4ff9c24f9f6776991e9440752767535a7a6dea1b09d33bcdfea88d1bee69` |
| `proofs/burial/r4b/strips/strip_walker_2x2.png` | `ce7c364acc1c3a8bb5558c54a415f7c95b092484e0adf1599c9b30e5bd60f6ee` |
| `proofs/burial/r4b/strips/strip_low_2x2.png` | `e29d68e35e8f08f37fa0db0f8b1a849218e7eed51cd3cf1cf793ca7f38d8e166` |
| `proofs/burial/r4b/strips/strip_low_6frame_seq.png` | `b6a5a14e83eb15e19366739ef71f6b01d1bd792423ec0f96fd9da3cd4a8b5acb` |
| `proofs/burial/r4b/strips/strip_controls_camp_hands.png` | `33b60073a3e61f6875aa0adffac273e0d0073180e173b96b5c75770966089d6a` |
| `proofs/burial/r4b/strips/strip_s10_vs_burial_test.png` | `9264ccc3876350f9b01f025e1999dff384f96669045140d2b6e7117dc82b30c3` |
| `proofs/burial/r4b/strips/strip_s10_vs_burial_walker.png` | `96d3c65285c7cb00e3f5d00e9c3d718822603b4ba87e2414c8b15ee1e494e8e7` |
