# R3 Hands Pass Report — Cuff Continuity, Shared Mount, and Thumb-Rim Shading

## Branch and Proofs
- Code branch: `agent/hands-r3-cuff-and-thumb` (branched from shared `main` `0cc54135`; fetched and merged with `origin/main` before push)
- Preserved prior controls (untouched): `agent/hands-torch-left-grip` (`04ea3d96`), `agent/hands-torch-moving-grip` (`4f7e04ed`), `agent/hands-torch-finish-v1` (`d5d57a3e`), `agent/hands-route-port-977c` (`cfecec42`), `agent/hands-route-finish-977c` (`f45bcbf3`)
- Immutable unmarked proofs branch: `agent/hands-r3-cuff-and-thumb-proofs` @ `e798d695c4bf85fd1a458a57a51882adf49a7f74`
  - `r3-hands/baseline-0cc5/` — 6 baseline unmarked stills + `audit.json`
  - `r3-hands/cuff-only-v2/` — 6 Commit-1-only geometric/cuff stills + `audit.json`
  - `r3-hands/r3-final/` — 8 final stills (including tight thumb close-ups at carry and dip) + silent 4 s motion clip (`r3_hand_motion_clip.mp4`, 64 frames @ 16 fps: pickup, carry, burial dip, upper-body turn) + `metrics.json`
  - `r3-hands/manifest.json` — exact byte counts and SHA-256 checksums for all 24 proof files

## 1. Baseline Isolation on `0cc54135`
Audit across 5 real animated player-eye views (`01_carry_hands_test`, `02_keyroom_exit_player`, `03_upper_body_turn`, `04_burial_dip_player`, `05_pickup_reach`) plus `06_reverse_wrist_check`:

- **Camera near plane ruled out:** `nearClip = 0` vertices across all 5 player-eye views. Proximal cuff vertices sit at `camZ = -0.245..-0.368 m`, well ahead of `camera.near = 0.05 m`.
- **Views showing the defect on `0cc54135`:**
  - `02_keyroom_exit_player` and `03_upper_body_turn`: both wrists show cut-off open cuff loops and a protruding bare forearm stump inside the viewport; the right-hand empty carry exposes a hollow dark hole in the cuff.
  - `04_burial_dip_player` and `05_pickup_reach`: left forearm terminates mid-frame as a floating cuff loop with bare skin stump behind it; thumb underside shows a harsh dark rim under the near flame.
  - `06_reverse_wrist_check`: confirms open single-sided cuff geometry and hollow gap between skin and canvas cuff.
  - `01_carry_hands_test`: partially masks the cuff end at the bottom frame border, which is why player-eye views caught it.
- **Root cause (geometry + missing sleeve segment + material):**
  1. **Missing proximal sleeve segment:** `explorer_cuff_canvas` terminates at local `z = 0.220 m` while `explorer_hand_skin` protrudes to `z = 0.2684 m` inside the viewport.
  2. **Open boundary loops:** GLB wrist sub-meshes have unclosed boundary edges (192 canvas, 150 leather, 1008 skin).
  3. **Single-sided backface culling:** cuff canvas/leather materials used `THREE.FrontSide (0)`, so viewing into the rolled cuff folds from player-eye angles culled the interior faces into floating open loops.

## 2. Scoped Remedies (Separated Commits)
1. **Commit 1 (`21d79f31`) — Geometric/cuff remedy only (`src/hands/loader.ts`):**
   - Enabled `side: THREE.DoubleSide` on cuff canvas and leather trim materials (`explorer_cuff_canvas`, `explorer_cuff_leather`).
   - Added `buildProximalSleeveContinuation(side, canvasMat)` — a slim, closed woven-cloth sleeve continuation (`z = 0.145..0.376 m`, `rx/ry <= 0.0525 m`, bounded `cx <= 0.028 m`) reusing the existing cuff canvas PBR maps so rolled torch-grip poses stay slim and exit below the viewport without swinging into the foreground sightline.
   - Added `buildCuffInteriorLining(side)` — a recessed dark cloth interior baffle (`z = 0.095..0.155 m`) sealing the wrist-to-cuff opening from every player and reverse angle.
   - Verified alone in `r3-hands/cuff-only-v2/` before touching mount or shading: 0 open loops, 0 bare stumps, 0 holes, 0 foreground dome occlusion.
2. **Commit 2 (`b9b01a94`) — Shared mount & performer API test (`src/hands/loader.ts`, `src/core/engine.ts`, `src/core/performer-prop-placement.test.ts`):**
   - Ported the CP2b shared left-hand torch mount (`TORCH_CARRIED_MOUNT`, `TORCH_PICKUP_MOUNT`, `applyTorchLeftHandMount`, `createMpfbHandRig`) onto `0cc54135` across all 4 mount sites in `src/core/engine.ts` while preserving `0cc54135`'s `applyPerformerFrame` -> `syncBlockoutVisuals` ordering.
   - Resolved Test 1 in `src/core/performer-prop-placement.test.ts` to assert real motion ownership (invariant `torchAsset.root` local mount over repeated updates) and axial shaft clearance (`< 0.5 mm` lateral drift along the tilted shaft axis), while keeping Tests 2 & 3 (parked torch pickup/drop + right-hand pry bar and untouched brush) intact.
3. **Commit 3 (`9032502e`) — Separated thumb-rim & fingertip shading (`src/hands/nearLightKnee.ts`, `src/core/engine.ts`):**
   - Wired live `setCarriedFlameWorldPos()` from `Engine` without changing camera, room, light, or pose.
   - Softened grazing normal-map contrast (`nmKeep = mix(0.18, 1.0, smoothstep(-0.18, 0.28, geoNdL_n))`) and applied a C1-continuous cylindrical roll-off (`cylShade`) with warm shadow-side penumbra bounce while retaining dorsal `handMicroRelief` skin grain.
   - Preserved the brass collar isolation path (`tools/torch-collar-pixels.test.mjs`).

## 3. Occlusion, Collar Penetration, Fallback, and Render Cost
- **Occlusion:** Zero foreground sightline occlusion across all 6 player-eye and reverse views (`01`–`06`) and across the 64-frame silent motion clip (`pickup`, `carry`, `dip`, `upper-body turn`). Bounding `cx <= 0.028 m` and `rx/ry <= 0.0525 m` prevents the sleeve from entering the upper/mid viewport under `+1.45 rad` torch roll.
- **Collar penetration:** `0` penetrations. Confirmed in tight close-ups `07_thumb_close_carry.png` and `08_thumb_close_dip.png`, and enforced quantitatively in `performer-prop-placement.test.ts` (`< 0.5 mm` lateral shaft drift; thumb and curled fingers sit cleanly below the brass collar on the dark wood / stitched leather handle).
- **Procedural fallback:** When `mpfb-hands-explorer.glb` is unavailable, `src/hands/models.ts` (`explorer_cuff_{side}`) already builds a closed `CylinderGeometry` sleeve (`z <= 0.276 m`) plus torus cuff roll with zero open loops; `applyTorchLeftHandMount` operates identically on both procedural and GLB hand rigs via `toolMount`.
- **Render cost:**
  - Geometry delta (both hands combined): `+4` draw calls, `+672` triangles (`+576` for 2× `explorer_sleeve_continuation` + `+96` for 2× `explorer_cuff_interior_lining`), representing `~0.011%` of `hands.test` triangles (`~6.1M`) and `~0.006%` of keyroom triangles (`~10.6M`).
  - Texture / pass delta: `0` additional textures (reuses existing cuff canvas `map`/`normalMap`/`roughnessMap`), `0` additional render passes, and `1` `vec3` uniform (`uCarriedFlameWorldPos`) on the existing hand near-light knee shader.

## 4. Verification Summary
- `npx tsc --noEmit`: PASS (0 errors)
- `npm run build`: PASS (`dist/` built cleanly)
- `npx vitest run src/hands/ src/core/performer-prop-placement.test.ts tools/torch-collar-pixels.test.mjs`: **7 test files passed, 27 tests passed (27/27)**
  - `src/hands/hands.test.ts` (5/5)
  - `src/hands/heroLoader.test.ts` (3/3)
  - `src/hands/tools.test.ts` (7/7)
  - `src/hands/nearLightKnee.test.ts` (7/7)
  - `src/hands/heroToolPartId.test.ts` (1/1)
  - `src/core/performer-prop-placement.test.ts` (3/3)
  - `tools/torch-collar-pixels.test.mjs` (1/1)
