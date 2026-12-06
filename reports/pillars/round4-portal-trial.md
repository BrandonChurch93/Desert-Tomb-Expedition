# Pillar Hall R4 — Trial (a): Geometric Doorway-Portal Isolation

- **Branch**: `agent/pillars-r4-portal-trial` (branched cleanly off `origin/main` @ `5df452e1`; unbundled from Trial (b) art)
- **Verdict**: **SAFE NARROW PATCH KEPT** — 19/19 live rough-renderer A/B checks match `origin/main` at `maxDiff = 0` (`0.0000%` pixel diff) while reducing open-door Pillar Hall submission by `128–131` draw calls (`-34%`, ~`91%` of off-axis gallery triangles) with zero room-name hiding.

## Geometric Design (No Area/Room-Name Hiding)

1. **Portals read directly from `world/layout.json`** (`AXIS_DOORWAY_PORTALS` in `src/scene/roomCulling.ts`):
   - `pillars_bridge` (`4 -> 5`): `z ∈ [-54, -53]`, `2.8 m × 4.9 m`, horizontally narrowed continuously by live `pillarsFarDoorOpenProgress ∈ [0, 1]` (full open during `escapeActive`).
   - `bridge_keyroom` (`5 -> 6`): `z ∈ [-66, -65]`, `1.2 m × 2.2 m` (forward-only `clipBackward: false` because `gallery`'s near wall at `z = -70.2` has an unsealed side gap on `origin/main`).
   - `keyroom_gallery` (`6 -> 7`): `z ∈ [-70.2, -70]`, `1.0 m × 2.0 m` (forward-only `clipBackward: false` for the same unsealed near wall).
   - `gallery_burial` (`7 -> 8`): `z ∈ [-105, -104.5]`, `2.2 m × 2.6 m` (bidirectional).
2. **Conservative 3D frustum test** (`aabbPassesDoorwayPortal`):
   - Uses the closer wall face (`zFront` forward, `zBack` backward) + `PORTAL_EDGE_PAD_M = 0.50 m` on all four edges + `PORTAL_THRESHOLD_MARGIN_M = 1.0 m` on either side of every doorway face.
   - Never touches `isLight`, `isSkinnedMesh`, `isPoints` (vertex-shader particles), or `node.visible`; uses `layers.mask` restored before every `applyRoomVisibility` pass.
3. **Render & reflection pass accounting**:
   - Pillar Hall (`pillars.s04`) runs `1` main `PerspectiveCamera` render pass (no `CubeCamera` or planar mirror pass in `pillars`).
   - Gallery `zoneCubeCamera` / `goldCubeCamera` nested renders run inside `createRoomCullStack` (`src/core/engine.ts:388`), which calls `applyRoomCulling` for the inner `CubeCamera` (restoring all portal-culled meshes inside `gallery`) and restores the outer camera's portal culling on `onAfterRender`. Verified by unit test and live `gallery.look` (`maxDiff = 0`).

## Live Rough-Renderer A/B Verification (`1280x720`, seed `42`, `roomCulling ON`)

Comparison of `doorwayPortalCullingEnabled = false` (`origin/main` baseline) vs `true` (this patch):

| Case | Base Calls | Portal Calls | Calls Saved | Max Pixel Diff | Diff % |
|---|---:|---:|---:|---:|---:|
| `s04_door_0.00` | 100 | 91 | 9 | 0 | 0.0000% |
| `s04_door_0.25` | 378 | 247 | 131 | 0 | 0.0000% |
| `s04_door_0.50` | 378 | 249 | 129 | 0 | 0.0000% |
| `s04_door_0.75` | 378 | 249 | 129 | 0 | 0.0000% |
| `s04_door_1.00` | 378 | 250 | 128 | 0 | 0.0000% |
| `regular_shut` (`corridors.pillars`) | 78 | 77 | 1 | 0 | 0.0000% |
| `regular_open` (`corridors.pillars`) | 362 | 234 | 128 | 0 | 0.0000% |
| `mirror_state_0_of_4` | 99 | 90 | 9 | 0 | 0.0000% |
| `mirror_state_1_of_4` | 99 | 90 | 9 | 0 | 0.0000% |
| `mirror_state_2_of_4` | 99 | 90 | 9 | 0 | 0.0000% |
| `mirror_state_3_of_4` | 99 | 90 | 9 | 0 | 0.0000% |
| `back_bridge_to_pillars` (`z = -58` looking `+Z`) | 96 | 94 | 2 | 0 | 0.0000% |
| `back_gallery_to_keyroom` (`z = -82` looking `+Z`) | 235 | 220 | 15 | 0 | 0.0000% |
| `thresh_-52.5_fwd` (pillars side of far door) | 331 | 219 | 112 | 0 | 0.0000% |
| `thresh_-53.5_back` (bridge side of far door) | 111 | 106 | 5 | 0 | 0.0000% |
| `thresh_-69.5_fwd` (keyroom side of gallery door) | 288 | 265 | 23 | 0 | 0.0000% |
| `thresh_-70.7_back` (gallery side of gallery door) | 132 | 130 | 2 | 0 | 0.0000% |
| `control_gallery_look` (CubeCamera reflections) | 255 | 251 | 4 | 0 | 0.0000% |
| `control_front_test` (exterior mesa horizon) | 47 | 47 | 0 | 0 | 0.0000% |

## Automated Checks

- `npm run typecheck`: PASS
- `npx vitest run src/scene/roomCulling.test.ts`: 32/32 PASS (including doorway portal derivation, bidirectional tests, threshold safety, continuous `0..1` aperture, and nested `CubeCamera` restoration)
- `npm run walk`: PASS (full route areas `1..9`, all setbacks, all escape scenarios)
