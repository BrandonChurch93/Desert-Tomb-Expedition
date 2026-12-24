# Order 495cg — Steady-State Film Frame Time Bisect (CPU Only, Measure Only)

- **Settings (identical across all 7 runs)**: `node tools/record-walk.mjs --from-tick 16341 --ticks 108 --size 320x180 --fps 5 --tier film --camera walker` (9 frames total: frame 0 at tick `16341`, followed by `n = 8` steady-state frames at ticks `16353..16437`), CPU software drawing (`ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)`).
- **Hardware caveat**: All figures below are MEASURED on CPU software drawing (SwiftShader). Cloud Tesla T4 cost is **UNKNOWN** until measured (no GPU call made, Ruling 538zu); real Quest 3 stays **UNKNOWN**.

## Bisect Results (`n = 8` frames after the first, MEASURED)

| # | Commit | `--kings-schedule` | First frame (tick 16,341) | Median s/f (`n=8`) | Mean s/f (`n=8`) | Min–Max s/f (`n=8`) | Wall s | Page errors |
|---|---|---|---|---|---|---|---|---|
| 1 | `0af05b5f` (BEFORE) | no | 39.324 s | **1.847 s** | 1.865 s | 1.740–2.157 s | 68.726 s | 0 |
| 2 | `be38f978` (kings' table by tier) | no | 36.826 s | **1.807 s** | 1.825 s | 1.770–1.959 s | 64.530 s | 0 |
| 3 | `94665d66` (piece-start rule tier) | no | 36.126 s | **1.849 s** | 1.869 s | 1.781–2.044 s | 62.472 s | 0 |
| 4 | **`acd42990`** (495bo P1: stepped capture scene time) | no | 37.774 s | **18.807 s** | 18.847 s | 18.700–19.125 s | 199.569 s | 0 |
| 5 | **`acd42990`** (495bo P1: stepped capture scene time) | **yes** | 35.997 s | **18.898 s** | 18.926 s | 18.573–19.357 s | 198.824 s | 0 |
| 6 | `5018f17c` (495bo P2: 1 tick a call) | no | 38.591 s | **18.750 s** | 18.814 s | 18.545–19.350 s | 212.904 s | 0 |
| 7 | `5018f17c` (495bo P2: 1 tick a call) | **yes** | 38.839 s | **18.902 s** | 18.964 s | 18.712–19.349 s | 214.278 s | 0 |

## Cause

- **Culprit commit**: **`acd42990a37d2e1ccaa8c812716b6e4ad363659f`** (`Order 495bo (Ruling 538zl, P1): a stepped capture page takes the walk tick as the scene's time`), which jumps steady-state median frame time by **10.17x** (1.849 s -> 18.807 s MEASURED).
- **`--kings-schedule tools/film-kings-schedule.json`**: **no effect** (18.807 s vs 18.898 s at `acd42990`; 18.750 s vs 18.902 s at `5018f17c`).
- **Exact mechanism**:
  1. In `src/core/engine.ts:749-756`, `acd42990` enabled `this.blockout.step(s.tick, tickS)` for `steppedCapture` (`mode=capture`), advancing `blockout.simTimeS = s.tick / 60` on every drawn frame, while deliberately keeping `if (this.mode === 'live') this.blockout.setLiveSceneTick(s.tick, tickS)` — leaving `blockout.liveSceneTime = false`.
  2. In `src/scenes/blockoutCore.ts:3273`, `this.galleryUnit.setLitTorches(m.galleryTorchesLit, this.simTimeS, this.liveSceneTime ? 0 : this.simTimeS)` therefore passes a **new `madeLightTimeS = this.simTimeS`** (and new `tick = Math.round(madeLightTimeS * 60)`) on every film frame instead of `0`.
  3. In `src/world/gallery/lighting.ts:1042-1046` (`setLitFires`), `tick !== lastTick` invokes `mirrorRetakeOnTick({ exactFrames, tier, perGoldAllowed, anyLit })`:
     - On `mode=capture`, `exactFrames` is `true` -> `retake.zone = true` -> sets `zoneDirty = true` on **every frame** (full synchronous 6-face CubeCamera + PMREM recapture).
     - On `tier=film` with lit torches, `retake.perGold = true` -> sets `perGoldDirty = true` on **every frame** (full synchronous 6-face CubeCamera + PMREM recapture **per gold target**).
     - In addition, `builtArch`, `builtKingsList`, and `builtBay1` receive changing `madeLightTimeS` on every frame and re-sum their light layers on every frame.

## Film-Page-Only vs T4 Cost

- **Not a live-play / headset cost**: Live play (`mode=live`) sets `liveSceneTime = true` (holding `madeLightTimeS = 0` under Ruling 538nr), has `exactFrames = false`, and does not run `tier=film` per-gold captures.
- **Film-capture cost on a Tesla T4**: Because `acd42990` triggers `zone` + `perGold` 6-face CubeCamera + PMREM recaptures and light-layer re-sums on every `mode=capture&tier=film` frame where Gallery torches are lit, **those extra GPU render passes would also execute on a Tesla T4 recording the film**, though the exact T4 seconds/frame cost is **UNKNOWN until measured on a T4** (no GPU call made under Ruling 538zu). Real Quest 3 remains **UNKNOWN**.

## Smallest Proposed Remedy (Proposal Only, No Candidate Edit)

- **Option A (smallest, 1-line, matches Ruling 538nr)**: In `src/core/engine.ts:752`, call `this.blockout.setLiveSceneTick(s.tick, tickS)` for `steppedCapture` as well (removing the `if (this.mode === 'live')` guard), or pass `0` for `madeLightTimeS` when only `tick` changes without a `litKey` change. This keeps flames, sparks, lit air, dust, scorpions, and live torch lights deterministic at `s.tick` (preserving 495bo's bit-for-bit page joins) while computing Gallery's baked lightmaps and 6-face + per-gold cubemaps **once per lit-torch pattern** instead of on every frame.
- **Option B (if the film explicitly wants flickering mirror reflections on `tier=film`)**: In `src/world/gallery/lighting.ts:692` (`mirrorRetakeOnTick`), retake `perGold` only on `litKey` change (not every `tick !== lastTick`), or cadence-limit `zone`/`perGold` retakes on `tier=film` (e.g., every N ticks), since per-gold 6-face CubeCamera + PMREM on every single frame is the dominant per-frame cost.
