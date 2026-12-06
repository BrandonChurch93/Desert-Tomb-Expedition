final

# Blade Bridge — Round 29 Final Report

- Code branch: `agent/bridge-look` (no merge to `main`)
- Code commit: `3849a58c` (narrow 3-file patch on top of R28 `bf375d3c`: `src/world/bridge/spec.ts`, `src/world/bridge/geometry.ts`, `src/world/bridge/bridge.test.ts`)
- Proof-only branch (never merged): `proof/bridge-r29-stills`, commit `7f989943` (8 selected unmarked proof stills under `proof/r29/`; all originals kept intact in `out/work/stills/`; no large attachment batch sent)
- Rows: `stand-in` (unchanged)
- Untouched: `world/layout.json`, `src/scenes/colliders.ts`, `src/world/keyroom/`, `src/walk/`, `parts/PARTS.json`, camera, blade cadence/timing, and all other areas.

## 1. Visible Deck Geometry (`1.60 m` Total, Zero Invisible Strip)

- Kept the `1.12 m` worn central paving (`x in [-0.56, +0.56]`, top at world `y = -3.50 m`) and added two real, visible `0.24 m` darker weathered stone shoulders (`x in [-0.80, -0.56]` and `[+0.56, +0.80]`, recessed `2 cm` at world `y = -3.52 m` for a clear curb read) merged directly into each breakable plank (`bridge_deck_plank_0..4`).
- Widened the descending causeway pier to `1.56 m` (`x in [-0.78, +0.78]`) so the full `1.60 m` stone deck is visually grounded while preserving the deep black void beyond `±0.80 m`.
- **Measured `Box3` world bounds (code only, both `rough` and `film` tiers)**:
  - Every plank `bridge_deck_plank_0..4` in `rough`: `min.x = -0.8000 m`, `max.x = +0.8000 m`, `max.y = -3.5000 m`.
  - Every plank `bridge_deck_plank_0..4` in `film`: `min.x = -0.8000 m`, `max.x = +0.8000 m`, `max.y = -3.5000 m`.
  - `rough` vs `film` agreement: `< 1e-4 m` across X and Z on all 5 planks.
  - Layout/collider support (`BRIDGE_SHAFT.deckHalfWidthM`): `0.8000 m` -> **0.0000 m invisible strip**.
- **Four actual foot positions checked by code (`src/world/bridge/bridge.test.ts`)**:
  - `(-0.78, -59.75)` (left shoulder inside): `onVisibleMesh = true`, `onBridgeDeck = true`, `fallsIntoBridgeShaft = false`, `floorHeightAt = -3.5000 m`.
  - `(-0.82, -59.75)` (left void outside): `onVisibleMesh = false`, `onBridgeDeck = false`, `fallsIntoBridgeShaft = true`, `overBridgeShaft = true`.
  - `(+0.78, -59.75)` (right shoulder inside): `onVisibleMesh = true`, `onBridgeDeck = true`, `fallsIntoBridgeShaft = false`, `floorHeightAt = -3.5000 m`.
  - `(+0.82, -59.75)` (right void outside): `onVisibleMesh = false`, `onBridgeDeck = false`, `fallsIntoBridgeShaft = true`, `overBridgeShaft = true`.
- **Bridge collapse preservation**: `breakableDeck.breakPlank(2, 1)` drops the entire `1.60 m` plank (central paving + both `0.24 m` shoulders + pier) as one rigid piece (`droppedBox.max.y < -10.0 m`).
- **S06 10-box Lab check (`bridge.fit.r29.final.png` vs S06)**: `Mean |dL| = 6.7` (improved from R28's `7.0`), `Mean dE76 = 12.6` (`walkway_deck` `dL = -7.2` vs R28 `-10.0`).

## 2. Far Door Audit (Consecutive Peak Pair, Max Per-Tick Travel, Edge & Return States)

- R28's `15432 / 15460 / 15484 / 15512` frames are retained as spaced snapshots.
- **Computed max per-tick travel** (cubic smoothstep `3u^2 - 2u^3` over `z in [-63.4, -61.8]`, `L = 1.6 m`, `travel = 2.2 m`, walk speed `1.30 m/s` at `60 Hz` = `0.021667 m/tick`):
  - Analytic peak at midpoint `z = -62.60 m`: `(1.5 / 1.6) * (1.3 / 60) * 2.2 = 0.04469 m/tick` (`4.47 cm/tick`).
- **Live consecutive film pair at the peak travel tick**:
  - `T = 15471`: `walker.z = -62.59667`, `shutFrac = 0.503125`, `doorY = -1.30687 m` (`proof/r29/bridge.door.peak.T.png`).
  - `T+1 = 15472`: `walker.z = -62.61833`, `shutFrac = 0.482816`, `doorY = -1.26219 m` (`proof/r29/bridge.door.peak.T1.png`).
  - Measured 1-tick delta: **`+0.04468 m`** (`4.47 cm` in 1 single 60 Hz tick — matches analytic peak, zero jump).
- **Unobstructed return sample (live walk)**:
  - `tick = 22222`: `walker.z = -61.92000`, `keyTaken = true`, `escapeActive = true`, `shutFrac = 0.000000`, `doorY = -0.20000 m` (`proof/r29/bridge.door.return.clear.png`).
- **Standing still, reversing on approach, real key-room door states, and zero-snap state switches** (verified by unit tests in `src/world/bridge/bridge.test.ts`):
  - Standing still at `-62.6 m`: `delta = 0.000 m`.
  - Reversing on approach (`-63.4 -> -61.8` at `1.30 m/s`): smoothly re-lowers with `maxStep <= 0.04469 m/tick`, zero snap.
  - Real key-room door states: `keyRoomDoorDropProgress` (`0 -> 1` over `1.0 s` on key lift, `1 -> 0` over `3.0 s` on gear jam) drives `entryShutFrac` continuously (`0.0 -> 0.5 -> 1.0 -> 0.0`).
  - Return state switches: `keyTaken: false -> true` at pedestal (`z = -67.2`) and `escapeActive: false -> true` at burial (`z = -111.1`) both occur where `smooth(z) === 0`, producing **`0.000 m` snap**.

## 3. Portable Patch / Recipe & Test Results

- **Narrow portable patch**: `git cherry-pick 3849a58c` (or diff `bf375d3c..3849a58c`: 3 files — `src/world/bridge/spec.ts`, `src/world/bridge/geometry.ts`, `src/world/bridge/bridge.test.ts`; plus R28's smooth-door commit `1bf594de` in `src/scenes/blockout.ts` & `src/core/engine.ts` if porting onto `main`).
- **Verification**:
  - `npx vitest run src/world/bridge/bridge.test.ts src/walk/out-of-reach.test.ts`: **18/18 passed**.
  - `npm run walk`: **PASS** (full route + all set-backs & escape checks).
  - `npm run typecheck` & `npm run build`: **PASS** (`0` errors).

## 4. Proof-Only Branch Manifest (`proof/bridge-r29-stills` @ `7f989943`)

All originals retained in `out/work/stills/`; exact paths, byte lengths, and original SHA-256 hashes on `proof/bridge-r29-stills`:

- `proof/r29/bridge.fit.r28.beside.r29.png` | `4174849` bytes | `f48c50bf3e319dccd078f9c320fa5ed346b7e09a8b549c4598f55b4dc79a3444` (exact shared before/after, `5440x1530` unmarked)
- `proof/r29/s06.beside.bridge.fit.r29.png` | `10541517` bytes | `f6c71f789e6100a020b42b6e5d5a200c2e12be8038cd8d023759210a52658531` (S06 beside R29, `5440x1530` unmarked)
- `proof/r29/bridge.fit.r29.final.png` | `4263032` bytes | `32c55665c94928c69439c77b7b3bcb99a6dbb3dd43d3b57a56e4367bb374754e` (R29 fit view, `2720x1530` film, `tick = 2811`)
- `proof/r29/bridge.deck.side.r29.png` | `3833078` bytes | `ae940ce5b0f8f654c56352e9c8174d82d9133e8daf2e15910814534d9b8558eb` (unmarked side view, `2720x1530` film)
- `proof/r29/bridge.deck.overhead.r29.png` | `3611737` bytes | `fb2b310ed3038cce6ab998d3d53c199063eab8620193ecb13f4e885f3ad85425` (unmarked overhead view, `2720x1530` film)
- `proof/r29/bridge.door.peak.T.png` | `3473549` bytes | `148c570d9790c3cf425ad10f3b9cec26f1bd0a9f45e2fd80be7fae8c77ef1e62` (consecutive peak frame `T = 15471`, `2720x1530` film)
- `proof/r29/bridge.door.peak.T1.png` | `3470630` bytes | `a334a0d00977cf5836f4ecb2171d5d9fba7c610400e6514ec3234e6c94c9e650` (consecutive peak frame `T+1 = 15472`, `2720x1530` film)
- `proof/r29/bridge.door.return.clear.png` | `3465929` bytes | `ec1510dc014265d5a0d4d7c4ca9c855ce5d7c86527af92619bdd4a48dcbeceb5` (unobstructed return sample `tick = 22222`, `2720x1530` film)
