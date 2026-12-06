# Burial R16: Simulation-Derived Player-Eye Check (Separate from S11)

Date: 2026-12-06  
Branch: `agent/burial-r9-drag-look-isolation`  
Appearance Status: **UNKNOWN** (real writable reserve is `6 MiB < 602 MiB`; zero renders or bakes executed)

## Simulation-Derived Mask-Lift State (`WalkSimulation` + `buildFullRouteScript`)

Derived directly from the recorded full-route expedition (`src/walk/simulation.ts`, `config/showcase.json` seed) at the exact tick `maskLifted` transitions `false -> true` — **zero picked coordinates**, and strictly separate from the `S11` film camera (`> 0.75 m` apart):

- **Tick / Time / State**: `tick = 20996`, `timeS = 349.933 s`, `stateId = 'escape_burial_start'` (`areaId = '9'`, standing beside the open sarcophagus inside Area 8).
- **Player Eye Position**: `[-1.312, -1.35, -111.125]` (`walker.y = -3.0 + walk.eyeHeightM = 1.65`).
- **First Unobstructed Player-Eye Gaze onto Revealed Wrapping**:
  - `lookAt = [0.0552, -2.4459, -111.0423]` (first unobstructed `mummy.glb` forehead vertex visible past the slid-open granite lid and sarcophagus rim).
  - `direction = [0.7794, -0.6247, 0.0472]`.
- **Recorded Inventory at `lift_mask`**:
  - `mask`: `main_hand`
  - `torch`: `rides_at`, `lit = true` (set out of hand prior to lifting mask)
  - `prybar`: `rides_at`
  - `key`: `rides_at`
- **Real Light State**: `burialOilLit = true`, `torchLit = true`, `torchLocation = 'rides_at'`, `carriedTorchActive = false` (`setHandsMounted(false)` — torch is NOT carried in hand at mask lift).
- **Mechanisms**: `sarcophagusUnlocked = true`, `sarcophagusLidOpenProgress = 1.0`, `maskLifted = true`, `burialOilLit = true`, `escapeActive = true`.

## Callable Check & Explicit Failure Guards (`src/world/burial/playerEyeCheck.ts`)

`evaluatePlayerEyeCheck()` raycasts against the real burial chamber + slid-open `sarcophagusLid` (`buildBurialUnit`) + real `mummy.glb` triangles (with stand-in body hidden as in `mountBurialProp`):

- **Positive on-wrap sample at derived eye**: unobstructed hit on `burial_mummy` forehead (`headWeight = 0.9661 > 0.85`) -> **PASS**.
- **Negative off-wrap control sample at same eye**: unobstructed hit on `burial_mummy` adjacent torso (`headWeight = 0`) -> **PASS**.
- **Failure guard — raw walking heading (`yaw = 0, pitch = 0`)**: hits burial back wall (`isMummy = false`) -> **FAILS** with `'Primary camera ray obstructed or off-target'`.
- **Failure guard — aimed at slid-open `sarcophagusLid`**: hits lid (`isMummy = false`) -> **FAILS** explicitly.
- **Failure guard — aimed at off-wrap torso surface**: hits `burial_mummy` with `headWeight = 0` -> **FAILS** with `'outside the forehead wrapping'`.

## Real Capture Hooks & No-Render Path Verification

- `verifyCaptureHooksExist()` confirms all 8 hooks exist in `src/capture/interface.ts` and `src/main.ts`: `window.__DTE__.ready`, `setFormat`, `sessionTestStart`, `sessionMechanisms`, `setHandsMounted`, `setCamera`, `draw`, `pixels`.
- `buildPlayerEyeDryRunPlan()` runs end-to-end with zero browser launch and zero file writes, enforcing the `602 MiB` (`600 MiB` reserve + `2 MiB` output) guard (`freeMiB = 6 < 602 -> ok: false`), generating unique output paths under git-ignored `out/work/burial_r16/`, and marking `appearance: 'UNKNOWN'`.
- Vitest: all 7 burial suites (`25/25` tests) passing (`tests/burial-r16-player-eye-check.test.ts` + R9/R11/R12/R13/R14/R15).
- References on disk: `kit/04-LOOK.md`, `kit/sheets/burial.md` (zero edits or transfers of old pictures).
