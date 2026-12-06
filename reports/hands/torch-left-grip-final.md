# Left-Hand Torch Grip Final Report (`agent/hands-torch-left-grip`)

Base branch: `agent/hands-torch-basket-v3` (`98264a2a`) — isolated corrected torch branch, separate from the pry-bar branch.
Reference: `T-A` (`references/approved/Desert Tomb Expedition - DS T1 - 2720x1530.png`, SHA-256 `5a2ac249fc2d60682c2ab25777758d61dae9f1a808847c21b5e91b14adcb8755`).

## 1. Verified Fault in Existing Left-Hand Torch Grip (`before`)

Measured directly from the deformed `explorer_hand_skin_left` (`hand_left.glb`, 1,704 tris) against `hero_torch` (`public/assets/tools/torch/torch.glb`, 5,800 tris) via exact Möller-Trumbore triangle-triangle intersection and Ericson closest surface distance (`src/hands/exactTorchContact.ts`):

| Pose | Mount `(x, y, z)` / rot | Exact Hand-vs-Torch Intersections | Thumb-vs-Finger Self-Intersections | Visual & Structural Finding |
| :--- | :--- | ---: | ---: | :--- |
| `before` carried (`hands.test` / `mountToolsInHands`) | `(0, -0.08, 0)` / `(-0.20, 0, 0.08)` | **1,092** | **123** | Thumb impaled straight through wood shaft; palm and all 4 fingers slice through the 44 mm shaft |
| `before` pickup (`syncCarriedTools` / `props.brush`) | `(0, -0.02, 0)` / `(-0.20, 0, 0.08)` | **945** | **123** | Same severe impalement plus ~12 mm off-axis lateral shaft shift from changing Y without following the tilted shaft axis |

## 2. Final Fix & Quantitative Proof (`final` / `after-cp2b`)

- Tightened the left-hand `torch` grip in `src/hands/loader.ts` (`dx = 0.020, dy = -0.048, dz = -0.016`, `f01 = [0.60, 0.62, 0.55, 0.47]`, `f02 = [0.92, 0.96, 0.88, 0.77]`, `f03 = [0.66, 0.72, 0.66, 0.56]`, `thumb = [-0.15, -0.80, 0.40, 0.55, 0.47]`, `splay = [0.075, 0.02, -0.02, -0.075]`), preserving the MPFB hand mesh and all other grips untouched.
- Defined `TORCH_CARRIED_MOUNT` (`(0, -0.08, 0)`, `(-0.20, 0, 0.08)`) and axis-aligned `TORCH_PICKUP_MOUNT` (`(-0.0048, -0.0212, -0.0119)`, `(-0.20, 0, 0.08)`) via `applyTorchLeftHandMount` and wired it into `src/core/engine.ts` (`mountToolsInHands`, `syncCarriedTools`, `props.brush`). Carry, stow, lighting, torch surface, and right hand are unchanged.
- Added exact-mesh unit test `src/hands/torchLeftGrip.test.ts` verifying `0` intersections, `0` thumb self-intersections, intentional contact face clearances (`dot >= 0.35`), rigid-motion invariance, and penetration counterexamples.

| Pose | Exact Hand-vs-Torch Intersections | Thumb-vs-Finger Self-Intersections | Intentional Contact Face Min Clearances (mm) |
| :--- | ---: | ---: | :--- |
| `final` carried | **0** | **0** | palm `2.39`, index `1.25`, middle `1.36`, ring `1.52`, pinky `0.36`, thumb `0.64` |
| `final` pickup | **0** | **0** | palm `0.84`, index `0.59`, middle `2.73`, ring `2.09`, pinky `0.90`, thumb `1.30` |

## 3. Whole-World Verification & Checks

- `npx tsc --noEmit`: pass
- `npx vitest run`: **85/85 test files, 578/578 tests passed** (including `src/hands/torchLeftGrip.test.ts` and `tools/torch-collar-pixels.test.mjs`)
- `npm run build`: pass (`code cd7a60b723b6`)
- Unchanged-camera `hands.test` (`2720x1530`, `tier: film`, `seed: 1`, `scene: blockout`) vs `torch-v3` baseline:
  - Outside left hand (`x >= 950`): **0 px (`0.0000%`)** — confirms right hand, pry bar, torch surface, and room lighting are bit-identical outside the left hand.
- Visual review of unmarked `hands.test.left-grip-final.torch-close.880x1150.png` and the 4 unmarked `after-cp2b` views (`carried` & `pickup` × `player-close` & `reverse-front`) confirms a tight closed-fist silhouette with the thumb curled cleanly onto the wood/leather shaft, all four fingertips hugging the shaft without flare or clipping, and clean reverse-front wrap in both carried and pickup poses.
