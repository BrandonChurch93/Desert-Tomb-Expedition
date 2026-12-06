# Hands R15 — Minimal Integration & Dependency Map (`origin/main` vs R10 / R11 / R12 / R14)

## Plain Answer on `origin/main` (`a4468e49b4bc790e9e4477708dc44c3e2182414e`)
- **Does `explorer_forearm_continuation_{left,right}` exist on `origin/main`?** **No.** `origin/main:src/hands/loader.ts` stops at the open rear rim of `explorer_cuff_canvas_{left,right}` (`z = 0.2200 m`).
- **Does ordinary desktop first-person hand rendering exist on `origin/main`?** **No.** On `origin/main:src/core/engine.ts`, `handsPair.root.visible` is only enabled for performer clips, `?hero=1` preview, and WebXR. In ordinary desktop play, picking up the torch or prybar hides the world tool with no visible hands or carried tools (`main_control/06_prybar_close_contact.png`, `main_control/08_both_carried_horizon.png`).
- **Can the R14 folded-cuff sleeve improvement be used on `origin/main` WITHOUT bundling R11's crate/ground pickup reach-close-lift behavior?** **Yes.** Tested and verified on `agent/hands-r15-minimal-cuff-carry` (`fc73f3966ba21086c77f8a1c333cb657f54144d1`), which cuts directly from `origin/main` (`a4468e49`) and eliminates all `211` lines of R11's pickup reach/close/lift choreography.

## Exact Dependency Map (Smallest Safe Change per Visible Improvement)
1. **Layer 1 — Folded 64-vertex skinned forearm sleeve geometry (`src/hands/loader.ts`, `+250` lines):**
   - Standalone-compilable on `origin/main`, defaults `visible = false` so capture, XR, performer, and hero preview are 100% untouched.
   - Extracts each hand's own 64-vertex topological rear boundary loop (`z = 0.2200 m`, CCW in XY), lofts outward with corrected CCW winding (`dot = +0.997`), and binds as a `THREE.SkinnedMesh` to `lowerarm_{l,r}`.
   - *Alone on `origin/main`*: invisible in desktop play because `origin/main` never shows desktop hands.
2. **Layer 2 — Minimum real dependency for visible desktop carry + continuous cuffs (`src/core/engine.ts`, `+92` lines; tested on `agent/hands-r15-minimal-cuff-carry` @ `fc73f396`):**
   - Adds `syncDesktopHeldHands()` (derived from R10's ordinary carry mounting without R10's `desktopPickupEase` or R11's reach/close/lift) plus the 8-line desktop-only `explorer_forearm_continuation_{left,right}.visible` gate (`false` in capture, XR, performer, readingTest, and `customCamera` film camera).
   - **Total minimal production diff on `origin/main`**: `2` production files (`src/hands/loader.ts` +250, `src/core/engine.ts` +92 = `+342` lines) + `src/core/desktop-cuff-carry.test.ts` (`+160` lines, 2/2 passing; `src/capture/filmShots.test.ts` 6/6 passing; `npx tsc --noEmit` 0 errors).
   - **Saved vs full R14 bundle (`833` lines)**: removes `211` lines of R11 pickup choreography (`desktopGrasp`, `computeDesktopGraspHandWorld`, reach/close/lift state machine).
3. **Layer 3 — Optional crate/ground reach-close-lift grasp choreography (R11, `+211` lines in `src/core/engine.ts`, preserved on `agent/hands-r14-folded-cuff-lining` @ `f4ae0481`):**
   - Strictly optional and cleanly separable from Layer 1 + Layer 2. Only needed if desktop pickup should animate reaching down to the crate/ground before entering ordinary carry (which is also where the deep downward reach angle exposes the rear cuff rim).

## Left vs Right Cuff Diagnosis (Torchlight & Shadow)
- **Geometry (`hand_left.glb` vs `hand_right.glb`)**: identical radial range (`r = [0.0366, 0.0596] m`) and Y range (`[-0.0522, +0.0487] m`), with a `1.8 mm` source-mesh X-centroid offset (`left +0.0165 m` vs `right -0.0147 m`, while `lowerarm_l/r` is mirrored `±0.0222 m`). Extracting each hand's own 64-vertex topological rear loop in `src/hands/loader.ts` adapts automatically to both hands with zero hardcoded mirror error.
- **Pose & lighting**: left carries the T-A pitch torch (`forearm.rotation.x = -0.24`, roll `+0.20 rad`), right carries the T-B iron prybar (`forearm.rotation.x = 0`, roll `+0.266 rad`). Both cuffs read continuously with natural khaki-olive linen shading matching `kit/04-LOOK.md` and the approved tool/hand references in both ambient/shadow (`r15_candidate/08_both_carried_horizon.png`, `look_away_01_turning.png`, `look_away_02_carried_away.png`) and warm torchlight (`r14_reference/08_both_carried_horizon.png`).
- **One subtle behavior difference noted on R15 minimal vs R14**: in R15 minimal, mounting the torch immediately on the pickup tick (without R11's multi-frame reach/close window) lets `syncTools` skip `torchAsset` while `torch.parent === toolMount` before the first carried-flame tick; carried cuffs in `r15_candidate/08_both_carried_horizon.png` therefore show shadow/ambient lighting while `r14_reference/08_both_carried_horizon.png` shows warm torchlight. Both show clean cuff geometry, zero dark cap, zero separation, and `0.000°` gaze deviation on turn-away (`forcedGazeDetected: false`, `captureModeHandsVisible: false`).

## Preserved Branches & Proof Contents (`agent/hands-r15-minimal-cuff-carry-proofs`)
- Preserved untouched: R10 (`d26fa353`), R11 (`f14bfaf0` / `8c640a37`), R12 (`0698e596` / `d4b0cae1`), R13 (`6a9d5f7b` / `b56aab8c`), R14 (`f4ae0481` / `327ef9d8`).
- Proof bundle contents:
  - `R15-REPORT.md`, `r15-minimal-vs-main.patch` (`origin/main`-relative reviewable patch)
  - Unmarked native-scale moving pair: `main_control/main_live_grasp.mp4` (untreated `origin/main` `a4468e49`) vs `r15_candidate/r15_minimal_live.mp4` + `r15_candidate/r15_minimal_turn_away.mp4`
  - Unmarked stills: `main_control/`, `r15_candidate/` (`07_both_carried_at_crate.png`, `08_both_carried_horizon.png`, `look_away_01_turning.png`, `look_away_02_carried_away.png`), `r14_reference/` (torchlight carry + deep reach), `r12_original_cuff/` (inverted-winding crescent), and `r13_failed_flat/` (both failed flat attempts).
