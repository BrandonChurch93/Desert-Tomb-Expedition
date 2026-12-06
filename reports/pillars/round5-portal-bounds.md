# Hall of Pillars — Round 5 Track 1: Escape Moving `InstancedMesh` Bounds Audit & Fix

**Branch:** `agent/pillars-r5-portal` (branched off preserved `agent/pillars-r4-portal-trial` @ `93c70970`, cleanly merged with `origin/main` @ `a55b9185`). Kept strictly separate from R4 art (`agent/pillars-r4-art`) and R5 art (`agent/pillars-r5-art-main`).

## Diagnosis: Stale Math vs. Missing Pixels vs. No Effect

1. **Stale math — CONFIRMED (before fix):**
   - `finishInstanceUpdate(mesh)` in `src/world/escape/index.ts` invalidated `mesh.boundingSphere = null` after `setMatrixAt(...)`, leaving `mesh.boundingBox` cached from whichever frame first called `computeBoundingBox()`.
   - Deterministic before-fix witness (`frame 177 -> 360`, `seed = 42`, `initialProgress = 0.55`, `out/work/r5-portal/verify-r5-portal-escape-before.json`):
     - `escape_falling_ceiling_chunks` (12 instances): `deltaMin = 0.8143 m`, `deltaMax = 1.0186 m` (`Y: -2.991..4.795` stale vs `-2.177..5.777` fresh).
     - `escape_falling_rubble_blocks` (24 instances): `deltaMin = 0.9509 m`, `deltaMax = 0.6959 m` (`Y: -3.779..3.915` stale vs `-2.829..4.531` fresh).
     - `escape_debris_sparks` (72 instances): `deltaMin = 1.1330 m`, `deltaMax = 0.6159 m` (stale across X/Y/Z).
2. **Actual missing pixels on current portal candidate — NONE (`0` diff pixels; no effect on Area 9 today):**
   - Because `escape` (Area 9) spans the full tomb and is excluded from `CULL_ROOM_IDS` (`src/scene/roomCulling.ts`), `applyRoomCulling` does not portal-cull `escape.group`. Thus the stale `boundingBox` caused **0 missing pixels** in the current portal candidate, while remaining a genuine latent bounds-owner bug for any `boundingBox` consumer.
3. **Narrow Fix Applied:**
   - **Bounds owner (`src/world/escape/index.ts`):** Added `mesh.boundingBox = null;` alongside `mesh.boundingSphere = null;` in `finishInstanceUpdate(mesh)`.
   - **Regression test (`src/world/escape/movingBounds.test.ts`):** Extended all 3 moving escape `InstancedMesh` tests to assert `mesh.boundingBox` is invalidated (`null`) after every `update()` and tracks fresh matrices identically across forward, backward, and repeated seeks (`177 -> 360 -> 720 -> 360 -> 177 -> 177`).
   - **Portal culling safety (`src/scenes/blockout.ts`):** Tracked `inst.instanceMatrix.version` in `portalInstancedBoxVersion` (`WeakMap<THREE.InstancedMesh, number>`) so `applyRoomCulling` recomputes `inst.boundingBox` whenever any culled room's `InstancedMesh` updates its instance matrices, ensuring no moving `InstancedMesh` can ever be hidden by a stale box.

## Post-Fix Verification (All PASS)

- `npm run typecheck`: PASS
- `npx vitest run src/world/escape/movingBounds.test.ts`: 3/3 PASS
- `npx vitest run src/scene/roomCulling.test.ts`: 32/32 PASS (including nested `CubeCamera` restoration)
- Post-fix stale audit (`verify-r5-portal-escape-after.json`): all 3 escape `InstancedMesh`es report `hadBox: false`, `stale: false`, `deltaMinM = 0`, `deltaMaxM = 0`.
- Nested reflection (`CubeCamera` mid-frame during escape): `beforeCulledCount = 52 -> innerCulledCount = 38 -> afterCulledCount = 52`, `exactRestore: true`.

### Live A/B Pixel & Draw-Call Witness (Portal OFF vs. ON, `1280×720` `rough`)

| Case | Escape | `t` (s) | Base Calls | Portal Calls | Saved | `maxDiff` | Diff % |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| `escape_f177_pillars_fwd_to_bridge` | on | 2.95 | 807 | 187 | 620 | 0 | 0.0000% |
| `escape_f360_pillars_fwd_to_bridge` | on | 6.00 | 801 | 187 | 614 | 0 | 0.0000% |
| `escape_f720_pillars_fwd_to_bridge` | on | 12.00 | 801 | 187 | 614 | 0 | 0.0000% |
| `escape_edge_pillars_side_fwd` | on | 6.00 | 782 | 184 | 598 | 0 | 0.0000% |
| `escape_edge_pillars_in_door_back` | on | 6.00 | 691 | 124 | 567 | 0 | 0.0000% |
| `escape_edge_bridge_side_back` | on | 6.00 | 114 | 108 | 6 | 0 | 0.0000% |
| `escape_burial_back_to_gallery` | on | 6.00 | 258 | 251 | 7 | 0 | 0.0000% |
| `escape_gallery_fwd_to_burial` | on | 6.00 | 108 | 108 | 0 | 0 | 0.0000% |
| `escape_gallery_back_to_keyroom` | on | 6.00 | 167 | 167 | 0 | 0 | 0.0000% |
| `freeplay_pillars_fwd_open` | off | 2.00 | 225 | 172 | 53 | 0 | 0.0000% |
| `freeplay_bridge_back_open` | off | 2.00 | 581 | 89 | 492 | 0 | 0.0000% |

### Unmarked A/B Proof Hashes (Byte-Identical Base vs. Portal)

- `esc-f177-pillars-fwd-{base,portal}.png`: `1,337,038` bytes, sha256 `10ed388fc71621a3e71175cd9d801a7906066cf634c6e9b1d54f014c0bec041d`
- `esc-f360-pillars-fwd-{base,portal}.png`: `1,336,080` bytes, sha256 `5ad2146c570abdac725a1a314b26a30679bedbf569b6c7b5bc49a961771950d5`
- `esc-f360-bridge-back-{base,portal}.png`: `1,273,684` bytes, sha256 `c80476e114aebc557b2b68c171953d19250ea8c8381b9e127b3e0f78fb5bd5a4`
- `esc-f360-burial-back-{base,portal}.png`: `559,842` bytes, sha256 `f41fc618f875823d53988b0acd1b2806b8ca028c2d06fe91addd746b35183881`
