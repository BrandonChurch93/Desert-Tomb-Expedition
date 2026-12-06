# R8 Integration Report — Real Torch Pickup on Current Main, Seek/Reload & Full-Expedition Replay

## Branches, Commits & Reference Check
- **Current `origin/main` base:** `056d9a4e` (fast-forwarded cleanly from `fc16811d`; zero conflicts).
- **R8 work branch (fresh off current main, no main push):** `agent/hands-r8-integration` @ `6af3b280a9691f1f9e0c05788a09d80fe0e4d005`
  - Ported ONLY the 3 necessary pickup files (`src/hands/loader.ts`, `src/perform/performer.ts`, `src/core/engine.ts`) plus the repeatable regression test (`src/core/torch-pickup-integration.test.ts`). Zero unrelated animation, art, or event-timing changes.
- **R8 proofs branch:** `agent/hands-r8-integration-proofs`
- **Preserved trials & controls (all untouched):** `origin/main`, `agent/hands-r4-cuff-forearm-reach` (`3cc94dcc`), `agent/hands-r4c-arm-shoulder-pitch` (`cb7abb5c`), `agent/hands-r5b-crouch-only` (`1c1bfb1f`), `agent/hands-r5b-crouch-wrist` (`d5b83cbd`), `agent/hands-r6-higher-grasp` (`c171589b`), `agent/hands-r7-real-pickup` (`c6bf908b`).
- **Original S-Torch (`T-A.png`) SHA-256 verified:** `5a2ac249fc2d60682c2ab25777758d61dae9f1a808847c21b5e91b14adcb8755` (exact match).

## Key Integration Bug Caught & Fixed in R8
While integrating R7 against `src/core/performer-prop-placement.test.ts` and seek/reload/re-enter-camp cases, we found that an unguarded `idx < torchContactTick` rule would override tomb carry (`z = -3, -59, -106`), holder parking (`holder_keyroom`), ground drops, and re-entering camp with an already-lit torch.
- **Fix in `src/core/engine.ts`:** Scoped the crate-planted and weight-transfer override strictly to `inCampCratePickup = hasTorchPickupCue && !inv.torch.lit && (inv.torch.location === 'camp_crate' || (torchHeld && this.walkSim.state.areaId === '1' && distToCrateTorch < 1.5))`.
- Because `applyPerformerFrame(idx)` is stateless with respect to `idx`, seeking backward across the pickup cleanly restores the planted crate pose (`0.0000 m`, `0.0 deg`), skipping forward mounts upright carry immediately, seeking into mid-transfer interpolates cleanly, reloading resets to tick 0, and re-entering Area 1 (`camp`) carrying a lit torch never snaps it back into the crate.

## Repeatable Regression & Verification Results
- `npx tsc --noEmit`: 0 errors.
- `npx vitest run src/core/torch-pickup-integration.test.ts src/core/performer-prop-placement.test.ts`: **2/2 files, 6/6 tests passed** (`14.92 s`).
- `npx vitest run src/perform/ src/hands/ src/world/camp/crate-tools.test.ts src/scenes/blockout.test.ts`: **8/8 files, 37/37 tests passed**.
- **Unmodified full-expedition replay (`buildFullRouteScript({ includeTreasury: true, escapeRun: true })` via `stepBlockoutAutopilot`):**
  - Verified from Area 1 camp (`camp_crate` planted torch -> `camp_tools_taken` -> `camp_torch_lit`) through Area 8 burial chamber (`burialOilLit`, `burial_lid_open`, `escape_burial_start`) to canyon mouth (`[4.589, -1.2, 28.553]`, `< 0.05 m`, `setBackCount = 0`), with zero shifted simulation events (`WalkSimulation` reference `endStateId = escape_canyon_mouth`).

## Live Browser Verification on Current Main (`r8-main`, Normal-Eye FP, No Staged Camera)
- **Pre-contact planted invariant (`ticks 228..304`):** `firstMotionTick = 308`, `maxPreContactDriftM = 0.0000 m`, `maxPreContactRotDeg = 0.0 deg`.
- **Transfer continuity (`ticks 228..360`):** `maxStepJumpM = 0.0394 m` (tick `342`), `maxStepRotDeg = 4.5 deg/tick` (tick `321`), zero snap.
- **Closest ordinary-eye contact (`tick 305`):** torch drift `0.0000 m` / `0.0 deg`, `fingerToShaftM = 0.0226 m` (surface contact on resting shaft), `handToStrawClearanceM = +0.0042 m` (100% above straw), `shoulderToLeftHandM = 0.563 m`, `capVertsInFrustum = 0`.
- **After-contact lift (`tick 322`):** `fingerToShaftM = 0.0013 m`, `handToStrawClearanceM = +0.0201 m` (100% above straw), `torchShaftUpDot = 0.7622`.
- **Controls preserved:** recovery (`tick 358`, `upDot = 0.9356`), pry-bar pickup (`tick 396`, `upDot = 0.9321`, right-hand pry-bar mounted cleanly), burial chamber ordinary carry (`burial.walker`, `upDot = 0.9510`, `fingerToShaftM = 0.0016 m`, `capVertsInFrustum = 0`).

## Limitations Stated Explicitly
- In `?scene=blockout` unmodified autopilot mode (`stepBlockoutAutopilot` without `startPerformerClip` or an XR headset session), `handsPair.root.visible` is `false` by design; therefore visual first-person hand-to-shaft contact and the moving pickup sequence are captured from the live fixed-tick performer clip (`human-motion`, normal-eye camera, no staging camera), while the unmodified full-expedition autopilot replay (camp -> burial chamber -> escape) is verified deterministically through `stepBlockoutAutopilot` in `src/core/torch-pickup-integration.test.ts` and burial chamber carry (`burial.walker`) is verified live in Chromium (`r8_08_fp_burial_carry.png`).
