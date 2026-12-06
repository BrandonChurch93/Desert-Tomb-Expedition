# Bridge R10 — Area 5 Pendulum Blade Contact, Visual-Physical Agreement, and Live Setbacks

## 1. Executive Summary

Bridge R10 investigated why R9 (`agent/bridge-r9` `a553e2a5`, proof `agent/bridge-r9-proof` `b0e29d2e`) stopped dead at Blade 1 at `z = -57.1600 m` under ordinary `KeyW` movement while the burial builder's camp route (`agent/burial-r6-jackal-door` `d3e7e1e9`) crossed the Area 5 bridge.

Four concrete defects were verified against fresh `origin/main` (`9cb5c2e9`):

1. **Frozen blade colliders on `main` (exact cause of the R9 `z = -57.16` block):** `BlockoutScene.syncFromMechanisms()` on `origin/main` (`9cb5c2e9`) and `agent/bridge-r9` (`a553e2a5`) never updated the four Area 5 `Bronze blade 1..4` `BoxCollider`s built from `world/layout.json`. All four remained permanently active at their rest centres `[0, -2.95, -57.4 / -58.9 / -60.4 / -61.9]` with `size [1.5, 0.7, 0.08]`. With `bodyRadius = 0.20 m` (`bodyWidthM = 0.40`), a centred walker moving toward `-z` hits Blade 1's static box face at `-57.4 + 0.04 + 0.20 = -57.1600 m` regardless of blade phase.
2. **Mismatched pendulum kinematics (`src/scenes/mechanisms.ts` vs `src/world/bridge/spec.ts`) — defect in `d3e7e1e9`:** `d3e7e1e9` passed the bridge by syncing `c.centre[0] = Math.sin(m.bladeAnglesRad[idx]) * 7.45` and `c.active = !m.bladeFallen[idx]`, but `src/scenes/mechanisms.ts` still used legacy pendulum constants (`BLADE_MAX_ANGLE_RAD = 0.85 rad`, uniform `omega = 1.4 rad/s`, `phases = [0, 1.45, 2.95, 4.4]`) rather than the rendered `BRIDGE_BLADES` spec (`maxAngleRad = asin(1.75 / 7.45) ≈ 0.2371 rad`, `omega = [1.35, 1.48, 1.62, 1.28]`, `phases = [-π/2, +π/2, 0.18, π - 0.22]`). Consequently, `d3e7e1e9` flung invisible blade colliders out to `±5.60 m` (3.85 m beyond the 5.5 m chamber walls) and out of phase/frequency with the rendered bronze blades.
3. **Missing live `sb_bridge_blade` setbacks (both `main` and `d3e7e1e9`):** Neither `origin/main` nor `d3e7e1e9` triggered `sb_bridge_blade` when a live walker contacted a swinging blade (`resolveHorizontalCollision` only pushed the walker out like a wall, and standing still on a blade Z-plane skipped `moveTo()` entirely).
4. **Live-mode rendered blade freeze on `main`:** `Engine.stepBlockoutLive()` called `syncBlockoutVisuals()` -> `blockout.syncFromMechanisms()` without calling `blockout.step()` or setting `BridgeUnit` blade angles from `m.bladeAnglesRad`. In `?mode=live`, the visible 3D blades remained frozen at `t = 0` (`0.28–0.35 rad` out of sync with live `m.bladeAnglesRad`).

A minimal 5-file correction on `agent/bridge-r10` fixes all four defects without modifying bronze geometry, paving, or faking passage, and adds a 5-test deterministic regression suite (`src/world/bridge/bridge-contact.test.ts`). All unit, walk, and live ordinary-key checks pass with `0.0000 rad` visual-to-physics angle error.

---

## 2. Forensic Branch, Setup, Phase, Collider, and Input-Trace Comparison

| Dimension | `origin/main` (`9cb5c2e9`) / `agent/bridge-r9` (`a553e2a5`) | `agent/burial-r6-jackal-door` (`d3e7e1e9`) | `agent/bridge-r10` (this fix) |
|---|---|---|---|
| Area 5 `BoxCollider` sync in `BlockoutScene.syncFromMechanisms()` | **None.** All 4 `Bronze blade 1..4` colliders stay active at rest `x = 0`, `z = -57.4..-61.9`, `size [1.5, 0.7, 0.08]`. | Updates `c.active = !m.bladeFallen[idx]` and `c.centre[0] = Math.sin(m.bladeAnglesRad[idx]) * 7.45`. | Calls `syncBridgeBladeColliders(this.colliders, m.bladeAnglesRad, m.bladeFallen)` using `bridgeBladeWorldCentre()` (`x = sin(a)*L`, `y = 4.5 - cos(a)*L`). |
| Pendulum amplitude (`maxAngleRad`) | `mechanisms.ts`: `0.85 rad` (`±5.60 m` tip X) vs rendered `BRIDGE_BLADES`: `0.2371 rad` (`±1.75 m` tip X). | Same mismatch as `main`: colliders swing to `±5.60 m` (outside `x ∈ [-2.75, +2.75]` chamber walls). | Unified to `BRIDGE_BLADES` (`asin(1.75 / 7.45) ≈ 0.237101 rad`, `±1.75 m` tip X). |
| Frequencies `omega` (rad/s) & phases (rad) | `mechanisms.ts`: uniform `1.4`, `[0, 1.45, 2.95, 4.4]` vs `BRIDGE_BLADES`: `[1.35, 1.48, 1.62, 1.28]`, `[-π/2, +π/2, 0.18, π - 0.22]`. | Same mismatch: collider phase/frequency diverges immediately from rendered bronze blades. | Unified to `BRIDGE_BLADES` in `src/scenes/mechanisms.ts`; bit-for-bit identical at all ticks. |
| Rendered `BridgeUnit` blades in `?mode=live` | **Frozen at `t = 0`** (`Engine.stepBlockoutLive()` never calls `blockout.step()` or updates `BridgeUnit` angles). | Same live-mode visual freeze as `main`. | `BlockoutScene.syncFromMechanisms()` calls `bridgeUnit.blades[i].setAngleRad(m.bladeAnglesRad[i])`; `maxSimVsMeshAngleDiffRad = 0`. |
| Live horizontal collision & setback (`sb_bridge_blade`) | Static wall blocks at `z = -57.1600 m` (`-57.4 + 0.04 + 0.20`); no `sb_bridge_blade` setback. | Dynamic push-out wall only (no `sb_bridge_blade` setback); standing still on blade Z-plane is immune. | Blade colliders excluded from wall push-out; `hitBridgeBladeIndex()` checked in `moveTo()` and after `sim.stepOneTick()` in `stepLiveTicks()`, triggering `sb_bridge_blade` -> `[0, -3.5, -55.0]` (keeping bridge deployed & fires lit). |
| Player offset / route trace | R9 local bridge test started at near ledge centred (`x ≈ 0`, `z ≈ -55.9`, `yaw ≈ 0`) holding ordinary `KeyW`; stopped at `z = -57.1600 m`. | Burial camp route walked from Area 1 camp (`d3e7e1e9`); passed only because its out-of-sync `±5.60 m` collider happened to be clear of `x = 0` when the walker crossed each blade's Z-plane. | Local bridge test (clearly distinguished from camp playthrough) verifies both failed takes (`sb_bridge_blade`, `sb_bridge_fall`) and timed passes in both `-z` and `+z` directions. |
| Escape fallen blades & shaft falls | Fallen blades still had active rest colliders on `main`; shaft falls worked via `sb_bridge_fall`. | Disabled fallen blade colliders; shaft falls intact. | Fallen blades disabled (`active = false`, `hitBridgeBladeIndex = -1` when `escapeActive` or `bladeFallen[i]`); shaft falls (`sb_bridge_fall`) intact. |

---

## 3. Minimal Correction Implemented

Only 5 production files + 1 regression test file were changed on `agent/bridge-r10` (branched cleanly from `origin/main` `9cb5c2e9`):

- `src/scenes/mechanisms.ts`: Derived `BLADE_Z_POSITIONS`, `BLADE_PHASES_RAD`, `BLADE_OMEGAS_RAD_S`, `BLADE_MAX_ANGLE_RAD`, `bladeTipX()`, and `stepMechanisms()` directly from `BRIDGE_BLADES` (`src/world/bridge/spec.ts`) so simulation kinematics and rendered blades share a single source of truth.
- `src/scenes/colliders.ts`: Added `bridgeBladeIndexForCollider()`, `bridgeBladeWorldCentre()`, `syncBridgeBladeColliders()`, and `hitBridgeBladeIndex()`, and skipped Area 5 blade colliders inside `resolveHorizontalCollision()` so blades act as lethal pendulum hazards rather than static stone walls.
- `src/world/bridge/index.ts`: Added `setAngleRad(angleRad)` on `PendulumBladeHandle`.
- `src/scenes/blockout.ts`: Updated `syncFromMechanisms()` to call `syncBridgeBladeColliders()` and `this.bridgeUnit.blades[i].setAngleRad(m.bladeAnglesRad[i])` for non-fallen blades, locking both collision boxes and live 3D blade meshes to `m.bladeAnglesRad`.
- `src/walk/live-step.ts`: Added `checkBridgeBladeStrike()` inside `moveTo()` and after `sim.stepOneTick()` in `stepLiveTicks()`, triggering `sb_bridge_blade` whenever the walker overlaps any non-fallen blade (whether walking into it or standing still on its Z-plane) while `!m.escapeActive`.
- `src/world/bridge/bridge-contact.test.ts`: Added 5 deterministic regression tests.

No bronze meshes, bridge paving, deck widths, layout coordinates, or references were altered.

---

## 4. Verification Results

### 4.1 Automated Typecheck, Unit, Regression, and Route Checks

- `npm run typecheck`: **PASS** (0 errors).
- `npx vitest run src/world/bridge/bridge-contact.test.ts src/world/bridge/bridge.test.ts src/scenes/blockout.test.ts src/walk/out-of-reach.test.ts`: **PASS** (4 files, 32/32 tests), including all 5 new R10 tests:
  1. Bit-for-bit alignment of `mechanisms.bladeAnglesRad`, `bridgeBladeWorldCentre`, `BoxCollider`s, and `buildBridgeUnit().blades` across ticks.
  2. Contact (`sb_bridge_blade` -> `[0, -3.5, -55.0]`, bridge & fires preserved) vs clearance on all 4 blades, including standing-still strikes.
  3. Timed crossing in both directions (`-z` near->far and `+z` far->near) with 0 setbacks, plus untimed return `+z` into Blade 4 triggering `sb_bridge_blade`.
  4. Fallen blades disabled during escape and shaft falls off the deck side triggering `sb_bridge_fall`.
  5. `BlockoutScene.syncFromMechanisms()` keeps rendered `BridgeUnit` blade angles and colliders locked to sim state without calling `blockout.step()`.
- `npm run walk`: **PASS** (43/43 checks; full route, all setbacks, door-seal gate, all escape room/doorway/span checks).

### 4.2 Live Ordinary-Keys Playtest at the Bridge (Local Bridge Setup)

**Explicit distinction — local bridge setup vs normal camp play:**
This run did **not** replay the full route from Area 1 camp. Instead, it launched the built app at `?mode=live&tier=rough&scene=blockout` (1280x720, Chromium SwiftShader), stepped autopilot once to the Area 5 near-ledge threshold (`tick 15048`, `z = -56.04`, bridge deployed, fires lit, carried lit torch), released `FixedClock` to live `requestAnimationFrame` + `FirstPersonControls`, and drove the walker exclusively with ordinary browser keyboard events (`KeyW`, `KeyD`, `ArrowRight`, `ArrowLeft`).

**Capture method & measured runner rate:**
Unmarked 1280x720 PNGs were read directly from the WebGL renderbuffer via `drawBlockoutFrame(true)` + `window.__DTE__.pixels()` (no overlays, grids, lines, or markers). Measured live runner rate on headless SwiftShader: `384` rAF frames over `882.2 s` (`0.44 FPS`, `1,671` sim ticks, `1.89 ticks/s`, `3.2%` of real-time 60 Hz).

**Take outcomes (4/4 PASS):**
- **Take 1 (Failed take — untimed `KeyW` into centred Blade 1):** Walked into Blade 1 -> triggered `sb_bridge_blade`, returned walker to `[0, -3.5, -55.0]` with bridge still deployed (`bridgeSwing = 1`) and fires still lit (`oilLit = true`, `farLit = true`).
- **Take 2 (Failed take — `KeyD` sideways off bridge deck):** Stepped off the deck edge -> triggered `sb_bridge_fall`, returned walker to `[0.065, -3.5, -55.0]`.
- **Take 3 (Pass — timed ordinary `KeyW` forward `-z` across all 4 blades):** Cleared Blade 1 (`z = -57.95`, confirming the R9 `z = -57.16` wall is gone), midspan (`z = -59.51`), and reached far ledge (`z = -63.8393`) with `0` setbacks during the crossing.
- **Take 4 (Pass — real `ArrowRight` 180° turn + timed ordinary `KeyW` return `+z` across all 4 blades):** Turned to `yaw = -3.123 rad` on the far ledge, crossed midspan (`z = -59.68`), and reached near ledge (`z = -55.434`) with `0` setbacks during the crossing.

**Unmarked Live Stills (`agent/bridge-r10-proof`):**

| File | Take / Moment | Tick | Walker `(x, z, yaw)` | Setbacks (`last`) | Blade X `(1..4)` (m) | Max Sim-vs-Mesh Angle Diff (rad) | SHA-256 |
|---|---|---:|---|---|---|---:|---|
| `r10-fail-01-start-threshold.png` | Local bridge start before Take 1 | 15116 | `(0.1145, -55.9618, -0.0076)` | `0 (null)` | `[-1.202, -0.969, -0.168, -1.700]` | `0` | `5ea0df06fc1bab476d3192de33524daa3e926a4fdc48fd11703344b5c91fa0a0` |
| `r10-fail-02-before-blade1-hit.png` | Take 1: just before untimed Blade 1 contact | 15296 | `(0.1231, -57.0885, -0.0076)` | `0 (null)` | `[-0.274, 1.668, -1.748, 1.039]` | `0` | `5f516ef1364bb52a2379fa71fd9805d051fa2937a6fd39ab25c6c2c84e04361c` |
| `r10-fail-03-blade1-setback.png` | Take 1: post `sb_bridge_blade` setback | 15312 | `(0.0000, -55.0000, -0.0076)` | `1 (sb_bridge_blade)` | `[-0.869, 1.338, -1.552, 0.504]` | `0` | `b2ac4d288957806860cade27239ae9b462fb153ed83f1c559db15dc5c9a2d8a3` |
| `r10-fail-04-shaft-fall-setback.png` | Take 2: post `sb_bridge_fall` setback | 15436 | `(0.0650, -54.9995, -0.0076)` | `2 (sb_bridge_fall)` | `[0.288, -1.427, 1.354, -1.244]` | `0` | `46a1661f8422210f3060b5789285bfeb83b3f5a23424a8e1c91dcb1bf620cf03` |
| `r10-fwd-01-cleared-blade1.png` | Take 3: cleared Blade 1 (`z = -57.95`) | 15660 | `(0.0874, -57.9461, -0.0076)` | `2 (sb_bridge_fall)` | `[-1.546, -1.734, 1.574, -1.321]` | `0` | `cc9f85c475278da3da429e8b52a5ef2e470085f37051bb2eeb70b0a13cffcb2d` |
| `r10-fwd-02-midspan-forward.png` | Take 3: midspan forward (`-z`) | 15816 | `(0.0992, -59.5060, -0.0076)` | `2 (sb_bridge_fall)` | `[1.148, 1.477, -0.079, 1.511]` | `0` | `62ec3e62bcb8bcb11cade95188bfcfd8a886683fdefee6b645b6be8389dcf3b5` |
| `r10-fwd-03-far-ledge-reached.png` | Take 3: far ledge reached (`z = -63.84`) | 16080 | `(0.1321, -63.8393, -0.0076)` | `2 (sb_bridge_fall)` | `[1.525, 1.226, 1.261, 0.665]` | `0` | `6b3db2bd8fd21fb1521669513e7c22dc32d2c8da7309632b79f8270434c19760` |
| `r10-ret-01-turn-back-far-ledge.png` | Take 4: 180° `ArrowRight` turn on far ledge | 16215 | `(0.1321, -63.8393, -3.1230)` | `2 (sb_bridge_fall)` | `[-1.605, -0.970, -1.689, -0.220]` | `0` | `dd75e055316990670a846b8268d029da8ca428497f343a0a377180b2a235639e` |
| `r10-ret-02-midspan-return.png` | Take 4: midspan return (`+z`) | 16487 | `(0.2094, -59.6800, -3.1230)` | `2 (sb_bridge_fall)` | `[-1.697, -0.276, -1.233, 0.614]` | `0` | `4e89eed1e470bac7c1ca336a69d96e4c32c1c6abf96d64be875c6aa722d373fa` |
| `r10-ret-03-returned-near-ledge.png` | Take 4: returned to near ledge (`z = -55.43`) | 16723 | `(0.2884, -55.4340, -3.1230)` | `2 (sb_bridge_fall)` | `[-1.317, -1.021, -1.118, 1.749]` | `0` | `19534f3112770c968605598843c25bcf134e3bbf3350adde7fcc30c3d97b142c` |

---

## 5. Immutable Prior Source & Proof Refs Preserved

- `origin/main` base: `9cb5c2e918a0f2727cfc088f86805d75da88e106` (untouched; no push to `main`).
- R9 source branch: `agent/bridge-r9` (`a553e2a571ef642bb5f827a77eea41cb746f4475`, untouched).
- R9 proof branch: `agent/bridge-r9-proof` (`b0e29d2eb31675d73a9b4b4a4bdd46f88b1b6f3c`, untouched).
- Burial evidence commit compared: `d3e7e1e9691e716514f1f1cc1fcd28e7e3ae5f94` (untouched).
- R10 proof branch: `agent/bridge-r10-proof` (orphan branch holding the 10 unmarked R10 PNGs, `r10-live-metrics.json`, and `round10-blade-contact.md`).
