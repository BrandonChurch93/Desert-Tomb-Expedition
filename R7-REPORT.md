# R7 Real Pickup Proof Report — Planted Resting Torch & Continuous Weight Transfer

## Branches & Commits
- **Unchanged production baseline:** `origin/main` @ `345f4aa1`
- **R6 baseline (preserved untouched):** `agent/hands-r6-higher-grasp` @ `c171589b33950055161fcc1a1b8711eef36b4baa`
- **R7 constrained fix (work branch only):** `agent/hands-r7-real-pickup` @ `c6bf908bc5d2a4297a6f44a47348f3daf93d0d4d`
- **R7 proofs branch:** `agent/hands-r7-real-pickup-proofs`
- **Preserved controls (all untouched):** `origin/main`, `agent/hands-r4-cuff-forearm-reach` (`3cc94dcc`), `agent/hands-r4c-arm-shoulder-pitch` (`cb7abb5c`), `agent/hands-r5b-crouch-only` (`1c1bfb1f`), `agent/hands-r5b-crouch-wrist` (`d5b83cbd`), `agent/hands-r6-higher-grasp` (`c171589b`).
- **Verification:** `npx tsc --noEmit` (0 errors) and `npx vitest run src/perform/ src/hands/ src/world/camp/crate-tools.test.ts` (7/7 files, 30/30 tests passed).

## Root Cause Found in Production & R6
In the actual fixed-tick production pickup (`human_motion` clip, 60 Hz, `stepPerformerClip`), two defects combined to summon the torch before the hand ever reached it:
1. **Premature teleport at tick 234:** `WalkSimulation` completed `move_to` and executed `{ kind: 'action', action: 'take_tool', toolId: 'torch' }` at tick `234` — 14 ticks before `human_motion_take_torch` began (tick `248`) and 71 ticks before contact (tick `305`). `applyPerformerFrame()` immediately reparented `torchAsset.root` into `explorer_tool_mount_left`, teleporting the torch **`0.9675 m`** and snapping it **`90.6 deg`** out of the crate into the chest-height hand before the reach even started.
2. **Off-target reach:** `human_motion_take_torch` aimed `targetWorld` at `[22.075, y, 54.461]` (`0.344 m` away from the planted resting torch shaft center `[22.4085, -0.9350, 54.3760]`, over the pry bar).

## Constrained R7 Correction (`c6bf908b`)
- `src/core/engine.ts`: Run `syncBlockoutVisuals()` before `applyPerformerFrame()` in `startPerformerClip` / `stepPerformerClip` so the pickup visual handoff owns torch visibility without `syncTools()` hiding the planted prop. Keep `torchAsset.root` planted at `INITIAL_TOOL_POSITIONS.torch` (`[22.3992, -0.9350, 54.3937]`) and `CRATE_TOOL_ROTATIONS.torch` (`[0, 62.2 deg, 90 deg]`) with relaxed open left hand until exact grasp settle (`localU = 0.50`, tick `305`), then smoothly `lerpVectors` / `slerpQuaternions` (C1 smoothstep) across ticks `305..337` into the upright `explorer_tool_mount_left` carry pose.
- `src/perform/performer.ts`: Aim `human_motion_take_torch` and `take_torch_from_crate` `targetWorld` at `[22.441, -0.792, 54.413]` (derived directly from the planted resting torch shaft center `[22.4085, -0.9350, 54.3760]` plus left-hand palm/skin clearance above rendered straw top `-0.9438 m`), keeping `crouchRefY: -0.98`, `walkCommands`, `human_motion_take_prybar`, seated crate props, and event timing unchanged.

## Quantified Comparison (Fixed-Tick Production Pickup, `human_motion`, 60 Hz)

| Metric | Production (`345f4aa1`) | R6 (`c171589b`) | R7 Fix (`c6bf908b`) |
| --- | --- | --- | --- |
| First torch motion tick | `234` (before reach) | `234` (before reach) | `308` (after contact at `305`) |
| Max pre-contact drift from crate (`ticks 228..304`) | `0.9675 m` | `0.9675 m` | **`0.0000 m`** |
| Max pre-contact rotation from crate (`ticks 228..304`) | `103.0 deg` | `103.0 deg` | **`0.0 deg`** |
| Max single-tick position jump (`ticks 228..360`) | `0.9675 m` (t=234) | `0.9675 m` (t=234) | **`0.0394 m`** (t=342) |
| Max single-tick rotation step (`ticks 228..360`) | `90.6 deg` (t=234) | `90.6 deg` (t=234) | **`4.5 deg`** (t=321) |
| Tick 298 (`just before contact`) torch drift / rot | `0.3694 m` / `97.0 deg` | `0.3801 m` / `97.0 deg` | **`0.0000 m` / `0.0 deg`** |
| Tick 305 (`on contact`) torch drift / rot | `0.3739 m` / `94.7 deg` | `0.3809 m` / `94.7 deg` | **`0.0000 m` / `0.0 deg`** |
| Tick 305 (`on contact`) finger-to-shaft distance | `0.0011 m` (summoned) | `0.0011 m` (summoned) | **`0.0226 m`** (surface contact on planted shaft) |
| Tick 305 (`on contact`) hand-to-straw clearance | `-0.1849 m` (1.7% above) | `+0.0551 m` (100% above) | **`+0.0042 m` (100% above)** |
| Tick 305 (`on contact`) shoulder-to-left-hand length | `1.536 m` (stretched) | `0.701 m` | **`0.563 m`** (natural crouched arm) |
| Tick 322 (`after contact lift`) finger-to-shaft / straw clear | `0.0011 m` / `-0.1558 m` | `0.0011 m` / `+0.0690 m` | **`0.0013 m` / `+0.0201 m` (100%)** |
| Tick 358 (`recovery`) torch `upDot` / `capVertsInFrustum` | `0.9234` / `0` | `0.9234` / `0` | **`0.9356` / `0`** |
| Tick 396 (`prybar control`) torch `upDot` / `capVertsInFrustum` | `0.9207` / `0` | `0.9207` / `0` | **`0.9321` / `0`** |
| Ordinary carry (`08`) torch `upDot` / `fingerToShaftM` | `0.9510` / `0.0016 m` | `0.9510` / `0.0016 m` | **`0.9510` / `0.0016 m`** (identical) |

## Attached Normal-Eye Stills & Uninterrupted Clip
- `r7_02_fp_mid_approach.png` (tick `278`): Empty left hand descending toward the planted resting torch (`0.0000 m` drift).
- `r7_03_fp_just_before_contact.png` (tick `298`): Empty left hand arriving directly over the planted resting torch shaft (`0.0000 m` drift).
- `r7_04_fp_on_contact.png` (tick `305`): Left fingers closing directly onto the planted resting torch shaft (`0.0000 m` drift, `+0.0042 m` above straw, `0.563 m` arm length).
- `r7_05_fp_after_contact_lift.png` (tick `322`): Continuous weight-transfer lift and righting in the gripping hand (`0.0013 m` finger-to-shaft, max `4.5 deg/tick`, zero snap).
- `r7_06_fp_recovery.png` (tick `358`), `r7_07_fp_prybar_control.png` (tick `396`), `r7_08_fp_ordinary_carry.png`: Upright carry, pry-bar pickup, and ordinary carry preserved cleanly.
- `r7_fp_pickup_uninterrupted.mp4`: Uninterrupted silent normal-eye fixed-tick clip (`ticks 228..360`).
