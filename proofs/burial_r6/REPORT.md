# Burial R6 Technical Report — Gallery-to-Burial Doorway Protrusion Trace & Local Fix

## Root Cause (Measured by Code)

Measuring all visible meshes in `BlockoutScene` against the Area 7 <-> Area 8 doorway opening (`x ∈ [-1.1, +1.1]`, `y ∈ [-3.5, -0.9]`, `z ∈ [-105.0, -104.5]`) in `tests/burial-r6-doorway-measure.test.ts` proved that the dark glossy twin-pronged protrusion seen in R5 was **not** jackal statues (zero Area 7/8 statues cross the doorway). It was the articulated **`ScorpionRig`** (`unit: 'scorpion'`, `Giant scorpion`) resting at `SCORPION_REST_POS = [-2.3, -2.9, -103.4]` with rest heading `yawRad = +Math.PI * 0.5` (`+90°`, facing `+X` straight across the doorway):

- **Before (`yawRad = +90°`)**: `ScorpionRig` spanned `x ∈ [-3.8256, +1.0216]` (`+2.1216 m` past the west jamb `x = -1.1`, blocking `96.4%` of the doorway width) and `z ∈ [-105.1675, -101.6325]`, with **6 meshes** (`scorpion_claw_palm_mesh_R`, `scorpion_claw_forearm_mesh_R`, `scorpion_claw_movable_mesh_R`, `scorpion_claw_upper_mesh_R`, `scorpion_leg_R0_femur_mesh`, `scorpion_leg_R0_tibia_mesh`) piercing the doorway opening box and extending `0.1675 m` past `z = -105.0` into Area 8.

## Local Placement Correction & Scope Discipline

- **Single local change**: In `src/creatures/scorpion.ts` (lines 298 and 589), changed `ScorpionRig`'s rest heading from `yawRad = Math.PI * 0.5` (`+90°`) to `yawRad = -0.10` (`-5.73°`, crouched in the dark west end bay facing north-northwest down the gallery).
- **After (`yawRad = -0.10 rad`)**:
  - **0** scorpion meshes pierce `doorOpeningBox` (`z ∈ [-105.0, -104.5]`, `x ∈ [-1.1, +1.1]`).
  - **0.0000 m** penetration into Area 8 (`rootBoxMin.z = -104.9367 > -105.0`).
  - **0** claw meshes in the doorway corridor; doorway-X overlap drops `-83.5%` (from `+2.1216 m` to `+0.3491 m`, leaving `84.1%` of the doorway width unobstructed including 100% of the aisle centerline).
  - Clears Area 7 west wall `x = -4.4` by `+0.1050 m` (`rootBoxMin.x = -4.2950`).
- **Scope preserved**: Zero changes to global culling, gallery assets, film camera, timing, controls, materials, lighting, or `SCORPION_REST_POS`. R5 originals (`proofs/burial_r5/*`) and branch `agent/burial-r5-live-proof` (`f5ccfc90`) remain untouched.

## Visual & Live Desktop Verification

- **Unmarked Before vs After**: Comparing `proofs/burial_r6/stills/before_01_sarcophagus_look_away.png` (preserved R5 original) side by side with `after_01_sarcophagus_look_away.png` confirms the horizontal black claws across the doorway are completely gone and the sightline down the Hall of Statues is wide open.
- **Threshold, look-back & reverse return**: `after_02_threshold.png` (`[-0.0364, -3.5, -106.2027]`, reached via real desktop mouse drag with `0.000000 rad` error + `ShiftLeft+KeyW`) shows the full unobstructed gallery aisle with the resting scorpion tucked in the dark west end bay on the right; `after_03_turn_back_burial.png` (after `183°` desktop `ArrowLeft` turn) and `after_04_reverse_return.png` (`[-0.5141, -3.0, -108.0296]`) show the open sarcophagus, mummy, gold burial mask, sun disc, and oil troughs cleanly composed.
- **Honest scope note**: The live desktop run used the clearly labeled test-only engine initializer (`?liveStart=burial_open`) and reached `z = -106.2027` (`1.2 m` south of `z = -105.0`) within the SwiftShader wall-clock budget before turning back; it is not claimed as a full expedition traversal.
- **Normal-speed motion**: `proofs/burial_r6/burial_r6_crossing_30fps.mp4` (`640x360`, 30fps, silent H.264 `yuv420p`, `8.967 s`, `913,505` bytes, `DECODE_OK`).
- **Negative control & tests**: `tests/burial-r6-doorway-measure.test.ts` plus `scorpion.test.ts`, `scorpionLoader.test.ts`, `burial-gaze-isolation.test.ts`, and `filmShots.test.ts` all pass (`16/16`), with the negative control proving the pre-fix `+90°` heading is immediately flagged (`>=4` piercing meshes, `>2.0 m` jamb protrusion, `>0.15 m` burial penetration).
