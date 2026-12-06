# Left-Hand Torch Grip Audit & Checkpoint 1 (`agent/hands-torch-left-grip`)

Base branch: `agent/hands-torch-basket-v3` (`98264a2a`) — isolated corrected torch branch, separate from the pry-bar branch.
Reference: `T-A` (`references/approved/Desert Tomb Expedition - DS T1 - 2720x1530.png`, SHA-256 `5a2ac249fc2d60682c2ab25777758d61dae9f1a808847c21b5e91b14adcb8755`).

## 1. Verified Fault in Existing Left-Hand Torch Grip (`before`)

Measured directly from the deformed `explorer_hand_skin_left` (`hand_left.glb`, 1,704 tris) against `hero_torch` (`public/assets/tools/torch/torch.glb`, 5,800 tris) via exact Möller-Trumbore triangle-triangle intersection and Ericson closest surface distance (`src/hands/exactTorchContact.ts`):

| Pose | Mount `(x, y, z)` / rot | Exact Hand-vs-Torch Intersections | Thumb-vs-Finger Self-Intersections | Visual & Structural Finding |
| :--- | :--- | ---: | ---: | :--- |
| `before` carried (`hands.test` / `mountToolsInHands`) | `(0, -0.08, 0)` / `(-0.20, 0, 0.08)` | **1,092** | **123** | Thumb impaled straight through wood shaft; palm and all 4 fingers slice through the 44 mm shaft |
| `before` pickup (`syncCarriedTools` / `props.brush`) | `(0, -0.02, 0)` / `(-0.20, 0, 0.08)` | **945** | **123** | Same severe impalement plus ~12 mm off-axis lateral shaft shift because Y changed without following the tilted shaft axis |

## 2. Checkpoint 1 Change & Quantitative Results (`after-cp1`)

- Extracted `createMpfbHandRig`, `TORCH_CARRIED_MOUNT`, `TORCH_PICKUP_MOUNT` (shifted +60 mm strictly along the tilted `(-0.20, 0, 0.08)` shaft axis: `[-0.0048, -0.0212, -0.0119]`), and `applyTorchLeftHandMount` in `src/hands/loader.ts`.
- Wired `applyTorchLeftHandMount` in `src/core/engine.ts` for carried (`mountToolsInHands`) and pickup (`syncCarriedTools`, `props.brush`) mounts. Right hand, torch surface, carry/stow, and lighting are untouched.
- Added exact-mesh unit test `src/hands/torchLeftGrip.test.ts` (2/2 passing; verifies `0` intersections, `0` thumb self-intersections, intentional contact face clearances, rigid-motion invariance, and penetration counterexample).

| Pose | Exact Hand-vs-Torch Intersections | Thumb-vs-Finger Self-Intersections | Intentional Contact Face Min Clearances (mm) |
| :--- | ---: | ---: | :--- |
| `after-cp1` carried | **0** | **0** | palm `3.92`, index `3.43`, middle `0.27`, ring `0.89`, pinky `1.28`, thumb `0.87` |
| `after-cp1` pickup | **0** | **0** | palm `2.62`, index `3.10`, middle `1.58`, ring `1.05`, pinky `2.19`, thumb `2.14` |

Unchanged-camera `hands.test` (`2720x1530`, `tier: film`, `seed: 1`, `scene: blockout`) vs `torch-v3` baseline:
- Outside left hand (`x >= 950`): **2 px** (`0.0001%`) — proves right hand, pry bar, torch surface, and room lighting are unchanged.

## 3. Honest Visual Critique & Next Step (Checkpoint 2)

Inspecting the unmarked `hands.test.left-grip-cp1.torch-close.880x1150.png` side by side with `hands.test.torch-v3.torch-close.880x1150.png` shows that while all penetration is eliminated, shifting `dx = 0.026` with shallower finger curls opened the player-camera silhouette into an open-C / hitchhiker thumb pose rather than a tight closed fist around the shaft. Checkpoint 2 will tighten the closed-fist wrap and bring the thumb cleanly across the shaft while preserving `0` hand-vs-torch intersections and `0` thumb self-intersections in both carried and pickup poses.
