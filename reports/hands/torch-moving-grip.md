# Moving Left-Hand Torch Grip & Burial Visibility Report

- **Code branch:** `agent/hands-torch-moving-grip` (branched from `origin/main` @ `49648a1a`)
- **Unmarked proofs branch:** `agent/hands-torch-moving-grip-proofs`
- **Preserved CP2b branches (untouched):** `origin/agent/hands-torch-left-grip` (`04ea3d96`), `origin/agent/hands-torch-left-grip-proofs` (`210fdb7e`)
- **Scope ported:** Only the CP2b left-hand torch finger/thumb/position pose values and axis-aligned mount helper (`TORCH_CARRIED_MOUNT`, `TORCH_PICKUP_MOUNT`, `applyTorchLeftHandMount`, `createMpfbHandRig`) in `src/hands/loader.ts`, wired into all 4 live torch mount sites in `src/core/engine.ts` (`stepSession`, `mountToolsInHands`, `applyPerformerFrame`, `props.brush`), plus live performer torch visibility ordering (`syncBlockoutVisuals()` before `applyPerformerFrame()` + `torchAsset.root.visible = true` when held). No pry-bar changes, no torch material changes, no lighting changes, no stand-in geometry, no `main` writes, no audio changes.

## 1. Deformed-Mesh Exact Contact Across Live Paths (`before` vs `after`)

Measured in Playwright Chromium (`1280x720`, `preview` tier, installed PBR materials and lighting, real `Engine`, real `public/assets/hands/hand_left.glb` `explorer_hand_skin_left` deformed via `applyBoneTransform`, real `public/assets/tools/torch/torch.glb`):

| Live Path / State | `origin/main` (`49648a1a`) Before | `agent/hands-torch-moving-grip` After | Contact Clearances (`hand_l / idx / mid / ring / pinky / thumb`, mm) |
| --- | --- | --- | --- |
| **Live pickup (`camp-motion` `take_tool('torch')` grab / lift / settle)** | Live bug: `stepPerformerClip` called `syncBlockoutVisuals()` after `applyPerformerFrame()`, hiding `torchAsset.root` (`visible = false`); `123` thumb self-hits | **Visible**, **`0` shaft hits**, **`0` self-hits** across grab, lift, and settle | `0.93 / 0.59 / 2.73 / 2.08–2.09 / 0.90 / 1.30` |
| **Live normal carry (`hands.test`, 5 stride phases `0.00..1.40 s`)** | **`1,092–1,096` shaft hits**, **`123` thumb self-hits** (all 4 fingers + thumb + palm penetrating shaft) | **`0` shaft hits**, **`0` self-hits** at all 5 stride phases | `2.34–2.35 / 1.25 / 1.36–1.37 / 1.52–1.53 / 0.35–0.36 / 0.64` |
| **Live stow (`door_seal_holder`)** | `held: false`, `gripCheckApplicable: false` (`0.4111 m` to holder; not counted as failed grip) | `held: false`, `gripCheckApplicable: false` (`0.4111 m` to holder; not counted as failed grip) | N/A (deliberately stowed) |
| **Live re-take from holder** | `torchAsset.root.visible = false` (`123` self-hits) | **Visible**, **`0` shaft hits**, **`0` self-hits** | `0.93 / 0.59 / 2.73 / 2.08 / 0.90 / 1.30` |
| **Live burial dip (pre-ignition & lit)** | `torchAsset.root.visible = false` (`123` self-hits) | **Visible**, **`0` shaft hits**, **`0` self-hits** | `0.93 / 0.59 / 2.73 / 2.08 / 0.90 / 1.30` |

## 2. Burial Chamber: Hidden Hand vs. Unlit Hand (No Lighting Changes)

Without modifying any lighting or knee parameters:

| Burial Mode | `handsPair.root.visible` | `chainVisible` | In-Frustum Hand Verts | `handsLightIntensity` | `burialOilLit` | Mean / P95 Luma in Hand Bbox | Classification |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `burial.walker` (`setBurialTestView`) | `false` (`unmountToolsFromHands()`) | `false` | `0 / 7,834` | `0` | `true` | `0.00 / 0.00` | **`HIDDEN_HAND`** |
| Live burial dip pre-ignition (`applyPerformerFrame`) | `true` | `true` | `7,721 / 7,834` | `0` (`carriedTorchActive = false`) | `false` | `6.10 / 14.48` | **`VISIBLE_BUT_UNLIT_DARK`** |
| Live burial dip lit (`applyPerformerFrame`) | `true` | `true` | `7,721 / 7,834` | `0` (`carriedTorchActive = false`) | `true` | `41.65 / 84.45` | **`VISIBLE_AND_LIT`** |

Root cause: `setBurialTestView` explicitly hides `handsPair.root` (`HIDDEN_HAND`), whereas live `applyPerformerFrame` keeps the left hand visible in the viewport (`7,721/7,834` vertices in frustum) — pre-ignition it is merely unlit (`meanLuma = 6.10 / 255`) because `carriedTorchActive = false` leaves `handsLight.intensity = 0` until the oil channel ignites (`meanLuma = 41.65 / 255`, `p95 = 84.45`).

## 3. Fingertip "Dark Open-Ended Tubes" Symptom Diagnosis (Reverse Carried View)

Comparing `moving.before.carry.reverse.1280x720.png`, `moving.after.carry.reverse.1280x720.png`, `moving.after.pickup.reverse.1280x720.png`, and `moving.after.burial-dip-lit.reverse.1280x720.png` against the loaded `public/assets/hands/hand_left.glb` (`explorer_hand_skin_left`, `7,834` raw verts / `7,357` welded verts / `14,656` tris):

1. **Open surface? Ruled out (`0` open edges on all fingertips).** Welding vertices at `0.05 mm` (to ignore UV seams) yields `56` total boundary edges on the entire hand mesh, **all `56` on `lowerarm_l`** (the forearm rim inside the sleeve). Distal fingertip boundary edges: `index_03_l: 0`, `middle_03_l: 0`, `ring_03_l: 0`, `pinky_03_l: 0`, `thumb_03_l: 0`; `nonManifoldEdges: 0`. Every fingertip is a closed manifold cap.
2. **Backface / winding inversion? Ruled out on all four fingers.** Material uses `THREE.FrontSide`. Geometric-vs-vertex normal checks on the four fingers turning across the shaft: `index_03_l: 0/862` inverted (`minDot = +0.885`), `middle_03_l: 0/940` (`minDot = +0.825`), `ring_03_l: 0/898` (`minDot = +0.736`), `pinky_03_l: 0/898` (`minDot = +0.035`).
3. **Shaft penetration? Present in `before`, eliminated in `after`.** `before` had `1,092` shaft intersections (including `ring_03_l: 104`, `pinky_03_l: 17`, `thumb_03_l: 101`) + `123` thumb self-hits; `after` has **`0` shaft intersections** and **`0` thumb self-hits**.
4. **Actual cause of the dark-tube appearance in `carry.reverse` (`hands.test`):** Overhead-only point-light terminator + shadow-map self-shadowing (`castShadow = true; receiveShadow = true` under `torchAsset.light` directly above the fist with near-zero lower ambient fill in dark `hands.test`). Both `before` and `after` show the same pitch-black shadow band on the undersides and curled-away tips in `carry.reverse`, while the **exact same mesh, material, and CP2b grip** render completely closed, solid fingertips with visible fingernails in `moving.after.pickup.reverse.1280x720.png` (daylight fill) and `moving.after.burial-dip-lit.reverse.1280x720.png` (warm oil-fire light from below/ahead). No pose distortion, lighting change, or stand-in geometry was introduced to mask this.

## 4. Verification & Proof Artifacts

- `npx tsc --noEmit`: PASS
- `npx vitest run src/hands/torchMovingGrip.test.ts`: `4/4` PASS (hero `torch.glb` + `hand_left.glb` across stride phases, live pickup, burial dip, stow + re-take, and closed-manifold/normal audit)
- Full Vitest suite + `npm run build`: verified on `agent/hands-torch-moving-grip`
- Unmarked before/after PNGs (identical cameras, installed PBR material) + 4.0 s silent H.264 MP4 (`moving.after.left-torch-grip.silent.1280x720.mp4`, `-an`, 24 fps, `951,465` bytes, `sha256=bd88b8ceac553a64ce11e2d32adda1b0f260edec88ab83b52dc6300352bfaecd`) pushed to `origin/agent/hands-torch-moving-grip-proofs`.
