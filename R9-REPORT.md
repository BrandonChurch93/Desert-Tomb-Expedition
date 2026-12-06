# R9 Production-Path Trace, True-Surface Comparison, and Fix Report

## 1. Branch & Verification Summary
- **R9 work branch:** `agent/hands-r9-production-path` @ `2dfcd0f63a057e93b0e3999fbdc60c48af8255a7` (merged cleanly with `origin/main` `c9dd9c93`)
- **R9 proofs branch:** `agent/hands-r9-production-path-proofs` (includes `orig/`, `r8/`, `r9/` unmarked stills, uncut MP4 clips, `summary.json`, `R9-HEARTBEAT.md`, and `R9-REPORT.md`)
- **R8 preserved intact:** `agent/hands-r8-integration` @ `6af3b280a9691f1f9e0c05788a09d80fe0e4d005` (proofs `8f2ac7df8fca58c661359cea0a635eed39da261d`)
- **Reference verification:**
  - `T-A.png` SHA-256: `5a2ac249fc2d60682c2ab25777758d61dae9f1a808847c21b5e91b14adcb8755` (exact match)
  - `04-LOOK.md` SHA-256: `5c907eba7d0c23d9d2979b288846eebf551dc34a8332a8c7661dd5395cc8c96d`
- **Build & tests:** `npx tsc --noEmit` clean; `npx vitest run src/core/torch-pickup-integration.test.ts` 4/4 passing (including new R9 desktop `live`/`autopilot` held-hands, `capture` isolation, cold start, and dropped-tool restoration tests).

---

## 2. Shipped Entry-Path Trace & Hands Policy

### Policy Citations
- `kit/04-LOOK.md` §4 (line 67): *"Show the player's own hands in view; keep them out of the way in stills you judge beside the reference pictures."*
- `kit/sheets/hands.md`: Explorer hands (`hand_left.glb`, `hand_right.glb`) are carried in first-person across the expedition, while judged picture stills (`camp.test`..`burial.test`, `gallery.test`, `gallery.look`) hide hands.

### Shipped Entry Paths
1. **Desktop live play (`/` or `/?mode=live`, `src/main.ts` -> `Engine`):**
   - **Pre-R9 bug (present on both `origin/main` `056d9a4e` and R8 `6af3b280`):** `BlockoutScene` initializes `handsPair.root.visible = false` (`src/scenes/blockout.ts`), and `blockout.syncTools()` hides any tool whose `location` becomes `'other_hand'` or `'main_hand'`. Nothing in the desktop `live` render loop ever showed `handsPair` or mounted held tools onto `handsPair.{left,right}.toolMount`. Result: when the player took the torch from the camp crate, the torch vanished (`afterTakeHandsVisible = false`, `afterTakeTorchVisible = false`).
2. **Desktop full-expedition autopilot (`/?mode=autopilot`, `src/main.ts` -> `buildFullRouteScript` in `src/walk/simulation.ts`):**
   - Same pre-R9 bug as `live`: once the autopilot took tools from the camp crate (`tick 680`), `handsPair.root.visible` remained `false` and the torch disappeared from the scene.
3. **Performer / film capture clips (`tools/perform.mjs`, `startPerformerClip('human-motion' | 'camp-motion')`, `src/core/engine.ts` `applyPerformerFrame`):**
   - Shows both explorer hands from the ordinary production eye (`vfov = 58°`, `eyePos` from performer head pose). Used for the uncut first-person camp crate torch pickup and pry-bar pickup comparison.
4. **Capture / judged stills (`/?mode=capture`, `src/capture/interface.ts`, `src/capture/filmShots.ts`), diagnostic/reading views (`readingTestCamera`, `customCamera`), and WebXR (`inSession` / `drawSession`):**
   - Intentionally untouched. `capture` mode keeps `handsPair.root.visible = false` unless explicitly mounted by a performer clip or film shot.

---

## 3. Smallest Production-Path Fix (R9)

Two surgical changes in `src/core/engine.ts` (zero changes to crate/torch world coordinates, simulation event ticks, XR, or judged stills):
1. **`syncDesktopHeldHands()` gated strictly to desktop `live` and `autopilot`:**
   - Guard: `(this.mode === 'live' || this.mode === 'autopilot') && !this.inSession && !this.performerClip && !this.readingTestCamera && !this.customCamera`.
   - When no tool is held (cold start or all tools parked/dropped), `handsPair.root.visible = false` and any previously mounted tool is cleanly returned to `toolsGroup`.
   - When tools are held (`other_hand` / `main_hand`), mounts the held tool(s) onto `handsPair.{left,right}.toolMount`, applies the matching grip & walking stride motion (`applyHandsMotionPose`), and sets `handsPair.root.visible = true`.
2. **Palm-pivoted 22% forearm pronation during stationary camp-crate contact (`applyPerformerFrame`):**
   - `hand_left.glb` is a single sculpted grip mesh whose bore is vertical in carry pose while the resting crate torch shaft is horizontal (`90°` tilt).
   - Smoothly pronating `handsPair.left.root` by `22%` toward the resting shaft axis while pivoting around `toolMount` (ramping `0 -> 1` over `torchCueStart..torchContactTick-1` and `1 -> 0` over `torchContactTick..torchTransferEndTick`) brings the fingertips closer around the stationary leather grip without kinking the wrist cuff or dipping any skin vertex below the straw.
   - *(Failed trial preserved in findings: a `55%` pronation trial reached `0.7 mm` closest distance at `t=306` but introduced `49.4 mm` straw penetration across 184 vertices and a visible cuff twist; dialing to `22%` eliminated both defects while still cutting closest skin-to-shaft distance by 40% vs R8 and increasing skin vertices within 10 mm by +76%.)*

---

## 4. Matched Original vs R8 vs R9 Comparison (Ordinary Production Eye)

Measured from the live scene geometry (`3,917` left-hand skin vertices vs `1,943` torch shaft surface vertices; `strawTopY = -0.9438 m`; `crateRimTopY = -0.9000 m`; planted torch `[22.3992, -0.9350, 54.3937]`).

### Shipped Desktop Autopilot Check (`/?mode=autopilot` & `/?mode=capture`)
| Check | `orig` (`056d9a4e`) | `r8` (`6af3b280`) | `r9` (`2dfcd0f6`) |
| --- | --- | --- | --- |
| `captureModeHandsVisible` | `false` | `false` | `false` |
| `coldStartHandsVisible` | `false` | `false` | `false` |
| `afterTakeHandsVisible` (`tick 680`) | `false` | `false` | **`true`** |
| `afterTakeTorchVisible` (`tick 680`) | `false` | `false` | **`true`** |
| `afterTakeTorchParent` (`tick 680`) | `hands-tools` (hidden) | `hands-tools` (hidden) | **`explorer_tool_mount_left`** |

### Torch Motion Continuity & First-Motion Tick (`human-motion` Uncut Clip)
| Metric | `orig` (`056d9a4e`) | `r8` (`6af3b280`) | `r9` (`2dfcd0f6`) |
| --- | --- | --- | --- |
| Actual torch first-motion tick | `234` (72 ticks early) | **`306`** | **`306`** |
| Max pre-contact drift (`t <= 305`) | `0.9567 m` | **`0.0000 m`** | **`0.0000 m`** |
| Max pre-contact rotation (`t <= 305`) | `91.12°` | **`0.00°`** | **`0.00°`** |
| Max single-tick step jump | `0.9567 m` (`t=234`) | `0.0393 m` (`t=342`) | `0.0393 m` (`t=342`) |
| Max single-tick rotation step | `91.12°` (`t=234`) | `5.04°` (`t=326`) | **`4.56°`** (`t=323`) |

### True Surface Distance & Straw Penetration Across Key Production-Eye Views
| View | Metric | `orig` (`056d9a4e`) | `r8` (`6af3b280`) | `r9` (`2dfcd0f6`) |
| --- | --- | --- | --- | --- |
| `04_fp_on_contact` (`t=306`, stationary shaft) | Torch drift / tilt | `0.2193 m` / `20.4°` (already teleported) | `0.0000 m` / `90.0°` | **`0.0000 m` / `90.0°`** |
| | Palm-mount to torch origin | `0.0200 m` | `0.1018 m` | `0.1035 m` |
| | **Closest skin-to-shaft surface** | `0.0006 m` (mid-air snap) | `2.5 mm` | **`1.5 mm`** |
| | **Skin verts <= 10 mm / <= 20 mm** | `423 / 737` (snapped) | `86 / 364` | **`151 / 455` (+76%)** |
| | **Straw penetration (`minY` vs `-0.9438`)** | **`184.5 mm` (`3,917/3,917` below)** | `0.0 mm` (`+4.6 mm` clear) | **`0.0 mm` (`+8.9 mm` clear, `0` below)** |
| `05_fp_after_contact_lift` (`t=323`) | Torch lift / tilt | `0.0725 m` / `20.4°` | `0.0564 m` / `45.3°` | `0.0554 m` / `44.1°` |
| | **Closest skin-to-shaft surface** | `0.0006 m` | `0.9 mm` | **`0.9 mm`** |
| | **Skin verts <= 10 mm / <= 20 mm** | `423 / 737` | `132 / 596` | **`141 / 624`** |
| | **Straw penetration** | **`155.4 mm` (`3,864/3,917` below)** | `0.0 mm` (`+20.4 mm` clear) | **`0.0 mm` (`+22.2 mm` clear, `0` below)** |
| `06_fp_recovery` (`t=359`) | Closest skin / <=10 mm / straw pen | `0.6 mm` / `423` / `0.0 mm` | `0.6 mm` / `423` / `0.0 mm` | `0.6 mm` / `423` / `0.0 mm` |
| `07_fp_prybar_control` (`t=397`) | Closest skin / <=10 mm / straw pen | `0.6 mm` / `423` / `0.0 mm` | `0.6 mm` / `423` / `0.0 mm` | `0.6 mm` / `423` / `0.0 mm` |
| `08_fp_burial_carry` (lit walker carry) | Closest skin / <=10 mm / tilt | `1.2 mm` / `201` / `18.0°` | `1.2 mm` / `201` / `18.0°` | `1.2 mm` / `201` / `18.0°` |

---

## 5. What the Player Actually Sees
- **Ordinary desktop play & autopilot (`09_desktop_autopilot_carry.png`):** On cold start in camp, the torch sits visibly in the straw crate with empty hands out of the way. Once picked up, the left explorer hand enters the lower-left foreground holding the upright torch cleanly instead of the torch disappearing. Dropping/parking the torch returns it to the world and hides empty hands; `capture` mode stills remain untouched.
- **First-person camp crate handoff (`r9/r9_fp_pickup.mp4` and unmarked stills `01`–`07`):** From the ordinary production eye (`58°` vFOV), the player watches the torch stay completely still on the straw as the left hand descends (`01`–`03`), closes onto the leather grip at `t=306` (`1.5 mm` true skin-to-shaft surface clearance, `151` skin vertices within `10 mm`, `+8.9 mm` above straw, seamless sleeve cuff) (`04`), lifts and rights the shaft smoothly out of the crate (`05`), recovers into upright carry (`06`), and keeps the torch steady during right-hand pry-bar pickup (`07`). Ordinary lit carry in the burial chamber (`08`) is unchanged.
- **Asset limit noted honestly:** Because `hand_left.glb` is a single static sculpted grip mesh without articulated finger bones, the closed finger ring cannot open/articulate individual phalanges around a horizontal cylinder beyond the natural wrist-pronation range (`22%`) without twisting the cuff or dipping below the straw bed. Full finger-by-finger wrap on a resting horizontal shaft would require an articulated hand rig or a dedicated horizontal-grasp hand pose asset.
