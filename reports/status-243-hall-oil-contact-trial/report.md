# Status 243 — Isolated Hall-Oil Deliberate-Contact Trial (`origin/main` `753884fc`)

- **Verified game-code base (`origin/main`)**: `753884fc87d9d6863f721d810681b8d368031ec1` ("Record the final Status 242 reference check")
- **Published on branch**: `agent/pillars` (separate trial files/patch/tests only; `main` untouched; no merge, installation, render, full walk, deployment, or audio)
- **Preserved prior reports**: `reports/status-242-input-tests/` (`fb901778`) and `reports/status-242-hall-oil-trial/` (`4e148273`) left untouched

## Original vs Patched File Hashes (SHA-256)

| File | Original (`origin/main` `753884fc`) | Patched Trial |
| --- | --- | --- |
| `src/hands/models.ts` | `6854fe3d64e7a382de0405a81e0f372328a76aea140d4cb60a8f8240631d0e41` | `bc9e59a867552e9cbfd37e7744f658f9fdf935abd5888171f86a6dadef94530d` |
| `src/world/pillars/spec.ts` | `e19f809db187aebae6798e866f7bc4b4cfe917fb4503fd8244a9b71f2aee5c29` | `e52596f3dde17df0fde4dc541761d0dec35f622e5b1763e9925d0fbae4c2e477` |
| `src/world/pillars/geometry.ts` | `7034d834bf18c434657ae15963d92f35f0288a6cb3edf780e072748bed9d4b6c` | `91fe8f4295e55e45ddae0bc59a66fbf954f805b45aa9adf2a40d7b25417e9410` |
| `src/core/engine.ts` | `0b4fc28beca58eb7a1dc7d67d491e5091f6c1385ee2b2cc1917361344066f429` | `7980c6c0d2d85bffa807285ef4e87c7f514c367d317199af5a250866b012f74f` |
| `src/walk/live-step.ts` | `408f826b2e6d0fb7f1dfb9628129b0f36493cfcf56f7345f3d9c6b90f335f9fc` | `49ddfbd1d97d6667830f2718e6966545c95f361be55212151b5f859d752642bc` |
| `src/walk/session-input.ts` | `f965e3cf804b96e84d33e017128ec162ff53a88ef112c4b10d14aa4ec494d747` | `71e7eae59bb75a17f8ee571e08ae354886a448e4971dbc9a742091e22c00399a` |
| `hall-oil-deliberate-contact.patch` | — | `378195cafff2cc7a8e9ae88dd7287b63e8c4c6e604ef3bf31c37f1b30f474103` |
| `pillars-oil-contact.test.ts` | — | `56c82fbfc7168cd8fe6c68981a03c2bba8ba96807200745253c78c0143886ad9` |
| `trace.json` | — | `c8c7ed6feb253976a798141148505541b60753755f01b1b374f8ce23815c9605` |

## Deliberate-Contact Design (Single Source of Truth)

1. **Shared held-torch & oil-bed geometry (no duplicate constants)**:
   - `src/hands/models.ts` exports `TORCH_FLAME_TIP_LOCAL = [0, 0.305, 0]`, `TORCH_BURNING_HEAD_RADIUS_M = 0.065` (linen `r=0.053`, iron cage `r=0.057`, flame envelope), `EXPLORER_TOOL_MOUNT_LOCAL = [0, -0.032, -0.056]`, `HELD_TORCH_IN_MOUNT_POSITION = [0, -0.02, 0]`, `HELD_TORCH_IN_MOUNT_ROTATION = [-0.2, 0, 0.08]`, and `heldTorchBurningTipInHandLocal()` (exact pure-math parity with Three.js `hand.root -> toolMount -> torch.root -> torch_flame_tip` used by `src/core/engine.ts`).
   - `src/world/pillars/spec.ts` exports `pillarsOilSurfaceBounds(trough)` using the exact recessed oil-bed constants shared with `src/world/pillars/geometry.ts` (`insetX=0.12`, `insetZ=0.13`, `midY = ty + th * 0.32`, `thickness = 0.04`).
2. **Ordinary desktop deliberate contact (`src/walk/live-step.ts` `interactLive`, `!by`)**:
   - Casts the walker's eye-aim ray from `[w.x, w.eyeY, w.z]` along `(w.yaw, w.pitch)` against each trough's recessed `pillarsOilSurfaceBounds(trough)`.
   - Requires walker inside `PILLARS_BOUNDS`, `!pillarsOilLit`, lit carried torch (`main_hand` or `other_hand`), ray intersection `<= 1.85 m`, and horizontal reach from walker to hit point `<= 1.25 m`.
   - Rejects adjacent-but-not-aimed, looking away/upward/opposite, look-drag (`bindDesktopControls`), beyond reach, empty/unlit/dropped/wall-holder torch, already lit, and outside room.
3. **Tracked raw hands & controllers per-frame burning-tip contact (`src/walk/session-input.ts` `stepSessionFrame` -> `tryLightPillarsOilByTorchTip`)**:
   - Dedicated narrow function `tryLightPillarsOilByTorchTip(sim, tipWorld)` — NEVER calls generic `interactLive` every frame, so it cannot trigger chests, door seals, pickups, tool releases, or relighting.
   - Runs on every stepped frame (`whole > 0`) for whichever hand currently carries the lit torch (`main_hand` or `other_hand`), whether `kind: 'hand'` (held pinch, NO trigger) or `kind: 'controller'` (held grip, NO trigger).
   - Transforms `heldTorchBurningTipInHandLocal()` through `heldHand.quaternion`, `heldHand.position`, and `sessionToWorld` — independent of `sample.head.quaternion` (head facing away does not preclude real tracked contact), and distinguishes burning-tip contact (`<= 0.065 m`) from hand/wrist or shaft alone at the oil surface.

## Original vs Patched Test & Typecheck Outputs

| Check | Original (`origin/main` `753884fc`) | Patched Trial |
| --- | --- | --- |
| `npx tsc --noEmit` | Exit `0` (`original-tsc.txt`, 0 errors) | Exit `0` (`patched-tsc.txt`, 0 errors) |
| `pillars-oil-contact.test.ts` (16 cases) | **6 failed | 10 passed** (`original-vitest.txt`: all 6 positive deliberate-contact cases `D1, D2, D3, H1, H2, H3` fail-first; all 10 negative/safety guards pass) | **16 passed | 0 failed** (`patched-vitest.txt`, `trace.json`) |
| Existing `state-table.test.ts` (39) + `session-input.test.ts` (11) + `hands.test.ts` (5) + `pillars.test.ts` (7) | — | **62 passed | 0 failed** (`existing-vitest.txt`) |

## Approximations & Unsupported Inputs (Plain Summary)

1. **Desktop torch contact is modeled as eye-aim ray + reach onto the recessed oil bed (`1.85 m` ray / `1.25 m` horizontal)**: Desktop has no independent 6-DoF hand pose, so pressing `KeyE` / `click` while aiming down at the oil surface within arm's reach represents deliberately lowering the carried lit torch onto the oil. There is no animated desktop arm-dip kinematics in this patch.
2. **Tracked burning-tip check samples end-of-frame pose (not continuous swept-segment intersection)**: Very fast sub-frame whip motions that pass completely through the `0.04 m` oil slab + `0.065 m` head radius (`~0.17 m` vertical band) between two sampled frames without landing inside the band on a frame are not swept-intersected.
3. **Desktop opposite-hand distinction**: On desktop, `KeyE` / `click` does not distinguish left-hand vs right-hand button press; a lit carried torch in either `main_hand` or `other_hand` can ignite when aimed within reach (opposite-hand rejection is enforced in tracked hand/controller mode, where each hand has its own 3D pose; desktop "opposite" is tested as aiming toward the opposite trough across the aisle beyond reach).
4. **Status 242 `1c` compatibility note**: Status 242's baseline test `1c` pressed `KeyE` beside the left trough at `yaw = 0, pitch = 0` (looking straight down the aisle, not at the oil). Under Status 243 deliberate-contact rules, adjacent-but-not-aimed intentionally does NOT ignite (`D4`).
5. **Out of scope / untouched**: Ramp brazier, pressure stone, mirrors, other mechanisms, browser/render pass, and audio are untouched.
