# R13 — Right Cuff Rear Opening Diagnosis & Local Rear Lining Evaluation

## Verdict & Retention Decision
- **Diagnosis (proven by mesh-space boundary analysis of `public/assets/hands/hand_right.glb`)**: the visible yellow straw crescent on the right-hand prybar deep reach (`06_prybar_close_contact.png`) is **100% inside the rear opening** of `explorer_cuff_canvas_right`, NOT outside the sleeve silhouette.
  - `explorer_cuff_canvas_right` is a `SkinnedMesh` (`skin: 0`) whose actual open rear boundary loop spans `73` vertices across a **non-planar diagonal fold from `z = 0.185 m` to `z = 0.220 m`** (mean center `[-0.0090, -0.0072, 0.2176]`).
  - On the `+x` / `-9°` side (`[0.0404, -0.0128, 0.220]`), the sculpted rim reaches `rimR = 0.0615 m` while R12's `explorer_forearm_continuation_right` is centered at `x = -0.0203` with `contR = 0.0511 m` — creating a **`+10.3 mm` radial opening** inside the cuff rim, extending down the sculpted diagonal notch (`+8.7 mm` at `z = 0.2113 m`, `+7.9 mm` at `z = 0.2025 m`).
- **Retention decision**: **NOT RETAINED** in code on `agent/hands-r13-right-cuff-lining` (code remains at exact R12 parity `0698e596`, with `npx tsc --noEmit` 0 errors and `src/core/desktop-held-tools.test.ts` 5/5 passing).
- **Why both R13 local lining attempts failed (2 of 2 renders used, both preserved as failures)**:
  - **Attempt 1 (`attempt1_failed/`)**: recessed rear lining (`z = 0.2192 -> 0.2032 m`) filtered only `z >= maxZ - 0.001` (`65` vertices at `z ≈ 0.220 m`), missing the sculpted diagonal rim notch (`z = 0.185..0.219 m`), and its inward-sloped single-sided normals were back-face culled from the grazing rear camera angle.
  - **Attempt 2 (`trial_r13_prybar_close.png`, `trial_r13_prybar_lift.png`)**: flush `+Z` annular closure with `DoubleSide` on a cloned `canvasCuffMaterial` closed the `z = 0.220 m` plane, but because it still only extracted `z >= maxZ - 0.001` rather than the full `73`-vertex 1-triangle topological boundary loop spanning `z = 0.185..0.220 m`, the exact same straw crescent remained visible through the unclosed `z = 0.185..0.219 m` sculpted notch.
- **Conspicuous differences (R12 control vs R13 trial)**:
  - Side-by-side comparison of unmarked `control_r12_prybar_close.png` vs `trial_r13_prybar_close.png` shows **no meaningful closure of the straw crescent** (`259,586` bytes vs `260,188` bytes; visually identical crescent inside the right cuff rim).
  - Left hand, torch/prybar contact (`0.0000 m` torch drift, `0.0200 m` torch close lock, `0.0000 m` prybar close lock at crate and ground re-pickup), free look (`0.000°` deviation), ordinary carry, capture, XR, performer, film camera, triggers, sounds, and global lighting/exposure remained **100% unchanged**.

## Exact Next-Step Fix Identified (For R14, Not Rendered Here Due to 2-Render Cap)
- Build the local right cuff rear lining from the **actual topological boundary edges** (all edges shared by exactly 1 triangle with `z > 0.18 m`, covering all `73` vertices across `z = 0.185..0.220 m`), ordered by edge adjacency rather than `z >= maxZ - 0.001`, and attach it as a `SkinnedMesh` sharing `explorer_cuff_canvas_right`'s skeleton/bindMatrix (or parented to `lowerarm_r`) with `DoubleSide` on a cloned `canvasCuffMaterial` so it seals the entire non-planar `z = 0.185..0.220 m` rim notch without enlarging or lengthening the forearm tube.

## Preserved Baselines & Proof Contents (`agent/hands-r13-right-cuff-lining-proofs`)
- Preserved untouched: R11 (`f14bfaf0` / `8c640a37`), R12 (`0698e596` / `d4b0cae1`), R10/R9/R8.
- Matched native-speed 24 fps 1280×720 unmarked videos:
  - `control_r12_live_grasp.mp4` (original unmarked R12 control)
  - `trial_r13_live_grasp.mp4` (R13 Render #2 trial)
  - `trial_r13_look_away_control.mp4` (free-look control, `0.000°` deviation)
- Unmarked stills & preserved failures:
  - `natural_grab_torch_close.png`, `natural_grab_prybar_open_reach.png`, `control_r12_prybar_close.png`, `trial_r13_prybar_close.png`, `trial_r13_prybar_lift.png`, `trial_r13_ordinary_carry.png`, `trial_r13_ground_repickup.png`
  - `attempt1_failed/06_prybar_close_contact.png`, `attempt1_failed/06b_prybar_lift_mid.png`
  - `r13-summary.json`, `capture-r13.mjs`, `R13-REPORT.md`.
