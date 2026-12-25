# Order 495cj Part (2) — Clearing Judge HOLD on `candidate/escape-night-prebuild-495bu @ 7c7c3afa91dc834c3d3dfc1ceeb625d2f0442c1d`

- **Candidate (untouched)**: `origin/candidate/escape-night-prebuild-495bu @ 7c7c3afa91dc834c3d3dfc1ceeb625d2f0442c1d` vs base `144060dd5` (`Order 495bf`).
- **Hardware & Order 495ch compliance (MEASURED)**: CPU software drawing (SwiftShader), 1 browser at a time, all viewports `<= 1280x720` (desktop `960x540`, `iwer` `640x360`). Software headset (`iwer`, Quest 3 profile) is NOT a real Quest 3; real Quest 3 stays UNKNOWN. No cloud GPU call made (Ruling 538zu).
- **`MemAvailable` before each browser launch (MEASURED)**:
  - `7c7c3afa` desktop: 4,756 MB; `7c7c3afa` `iwer`: 4,728 MB.
  - `144060dd` desktop: 4,761 MB; `144060dd` `iwer`: 4,682 MB.

## 1. 0-Pixel Proof on `7c7c3afa` vs `144060dd` (MEASURED)

| View | Mode | Lighting | Resolution | Differing px | Max diff | Same PNG bytes | SHA-256 (12) |
|---|---|---|---|---|---|---|---|
| `camp.test` | Desktop (`mode=capture&tier=rough`) | Day | 960x540 | **0 / 518,400** | 0 | true | `59ef07334723` |
| `front.test` | Desktop (`mode=capture&tier=rough`) | Day | 960x540 | **0 / 518,400** | 0 | true | `cf3a141d71a3` |
| `escape.s12` | Desktop (`mode=capture&tier=rough`) | Night | 960x540 | **0 / 518,400** | 0 | true | `20db36698346` |
| `escape.s13a` | Desktop (`mode=capture&tier=rough`) | Night | 960x540 | **0 / 518,400** | 0 | true | `15d4544ba09f` |
| `escape.s13b` | Desktop (`mode=capture&tier=rough`) | Night | 960x540 | **0 / 518,400** | 0 | true | `2912dbbf64a2` |
| Camp arrival (`0, 8, yaw=0`) | Software headset (`iwer`, Quest 3 profile) | Day | 640x360 | **0 / 230,400** | 0 | true | `6f642a6514b5` |
| Canyon/front (`0, -10, yaw=pi`, `escapeActive=true`) | Software headset (`iwer`, Quest 3 profile) | Night | 640x360 | **0 / 230,400** | 0 | true | `f14c1a6171ed` |

## 2. Why the Remaining 47 Buffers / 11 VAOs Are NOT Pre-Built in WebXR

- Three.js r185 has no public API to upload `BufferGeometry` VBOs or create `WebGLVertexArrayObject`s without executing a draw call (`WebGLAttributes.update()` and `WebGLBindingStates.setup()` are private inside `WebGLRenderer`).
- In `src/world/escape/escapePointLightBudget.ts:786`, the 4x4 off-screen warmup draw is deliberately gated behind `if (!xrPresenting)` because calling `renderer.setRenderTarget(warmupTarget)` + `renderer.render(...)` inside an `onBeforeRender` hook while a WebXR stereo session is presenting corrupts/clobbers the active XR stereo eye framebuffer/viewport and `gl.readPixels` stalls the stereo pipeline.
- Meanwhile, the expensive GPU operations — GLSL `linkProgram` (7 -> 0) and `createTexture` / `texImage2D` (7 -> 0–1) — are already eliminated by `renderer.compile()` + `initObjectMaterialTextures()` in `7c7c3afa`. The remaining 47 VBOs / 11 VAOs belong to small procedural geometries (< 1 MB total) whose `gl.bufferData` + `gl.createVertexArray` calls take microseconds, so skipping an off-screen WebXR render pass is the safer, cleaner engineering choice.
