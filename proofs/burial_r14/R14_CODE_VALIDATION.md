# Burial R14: Code-Only Validation for Status 176 (Pinned Three.js 0.185.0 Shader Trace)

Date: 2026-12-06  
Branch: `agent/burial-r9-drag-look-isolation`  
Scope: Separate code-only validation tracing the R13 linen-relief hook from `src/world/burial/mummyLoader.ts` into pinned `three@0.185.0` shader chunks. Zero previews, bakes, media opens, clones, or production changes.

## End-to-End Trace (`mummyLoader.ts` -> `three@0.185.0`)

- **Call site**: `src/world/burial/index.ts:314` calls `loadBurialMummyProps(group)` once per `createBurialUnit` instance; an async `disposed` guard (`index.ts:316-319`) disposes late loads and `dispose()` (`index.ts:334`) cleans up geometry, material, and textures.
- **Model & node transforms**: `public/assets/burial/mummy/mummy.glb` has a single node (`nodes: [{"mesh":0,"name":"burial_mummy"}]`) with no `translation`, `rotation`, `scale`, or `matrix`. `mountBurialProp` sets `model.position.set(0.0, -2.86, -110.25)` with identity rotation/scale on the parent `gltf.scene`; vertex shader attributes `position` and `normal` remain in exact `mummy.glb` object space, matching offline `POSITION` and `NORMAL` accessors.
- **Pinned `ShaderLib.standard` chunk order (`three@0.185.0`)**:
  - Vertex: `#include <common>` (106) -> `#include <begin_vertex>` (813) -> `#include <project_vertex>` (932).
  - Fragment: `#include <common>` (1190) -> `#include <map_fragment>` (2461, computes `mummyHeadW`) -> `#include <roughnessmap_fragment>` (2605) -> `#include <metalnessmap_fragment>` (2639) -> `#include <normal_fragment_begin>` (2673) -> `#include <normal_fragment_maps>` (2707).
  - `mummyLoader.ts` attaches `map`, `normalMap`, `aoMap`, `roughnessMap`, and `metalnessMap` (`mummy_orm.png`, `NoColorSpace`), enabling `USE_MAP`, `USE_METALNESSMAP`, `USE_ROUGHNESSMAP`, `USE_NORMALMAP`, and `USE_NORMALMAP_TANGENTSPACE`.
- **Program-cache isolation (`node_modules/three/build/three.module.js:7905, 7955`)**: `WebGLPrograms` hashes `material.customProgramCacheKey()` into the program cache key array. `treasure_piles` and all other `MeshStandardMaterial`s return `''` (and `chamber/loader.ts:179` uses `'burial.chamber.metalShare'`).

## Mismatches Found & Narrow Branch Fixes

A minimal failing test (`tests/burial-r14-shader-validation.test.ts`) was written first and confirmed **3 failures** against the R13 code before applying the narrow fix in `src/world/burial/mummyLinenRelief.ts`:

1. **Texture colour space (sRGB vs linear light) — FIXED**:
   - `mummyLoader.ts:226` loads `mummy_albedo.png` with `THREE.SRGBColorSpace`, so WebGL2 decodes `texture2D(map, vMapUv)` into **linear** RGB inside `ShaderChunk.map_fragment`.
   - R13 multiplied linear `diffuseColor.rgb` by `[0.80, 0.78, 0.75]` (only `~[0.903, 0.893, 0.877]` in sRGB — leaving forehead sRGB luminance at `~131.6`, `+17.5` sRGB R-channel higher than the offline sRGB multiplication).
   - Fix: replaced `albedoMul` with `albedoMulLinear: [0.606, 0.573, 0.528]` in both the fragment shader and `evaluateMummyLinenReliefSample` (using exact IEC 61966-2-1 sRGB EOTF/OETF), so CPU and GPU match within `< 0.01` sRGB units and reach the intended `~0.80x` sRGB aged-flax darkening (`R = 134.36` on forehead mean `168.8`).
2. **Tangent-space normal renormalization — FIXED**:
   - `ShaderChunk.normal_fragment_maps` scales `mapN.xy` while keeping `mapN.z` unchanged, then calls `normalize(tbn * mapN)`, dividing XY magnitude by `length(mapN)`.
   - R13's CPU evaluator did not divide by `hypot(nx, ny, mapN.z)`, overstating post-normalization XY magnitude (`0.4000` vs true normalized `0.3842` at `[0.20, 0.19]`, delta `0.0158`).
   - Fix: updated `evaluateMummyLinenReliefSample` to normalize `(nx, ny, baseZ)` by `Math.hypot(nx, ny, baseZ)`, matching `normalize(tbn * mapN)` identically.
3. **Program-cache key parameterization — FIXED**:
   - R13 returned a static `'burial_mummy_linen_relief_r13'` regardless of `params`, risking program-cache reuse if two parameter sets were ever tested on separate materials.
   - Fix: `customProgramCacheKey` now encodes `burial_mummy_linen_relief_r14:${JSON.stringify(params)}`.

## What Code Establishes vs What Only a Rendered Comparison Can Establish

- **Established by code & Vitest (17/17 passing across R9/R11/R12/R13/R14; zero TypeScript errors in touched burial/test files, with 1 pre-existing unrelated `src/walk/live-step.ts:268` error on branch)**:
  - Exact object-space coordinate/normal equivalence (`mummy.glb` identity node transform; `position`/`normal` unmodified by `mountBurialProp`).
  - Valid `three@0.185.0` `ShaderLib.standard` chunk ordering and `USE_*` macro bindings.
  - Exact linear-light colour-space parity (`< 0.01` sRGB delta between GPU shader and CPU evaluator) and exact tangent-normal renormalization parity with `ShaderChunk.normal_fragment_maps`.
  - Program-cache isolation from `treasure_piles`, chamber materials, and differing parameter sets; single-load + disposal guard in `src/world/burial/index.ts`.
  - Exact `0.000000` delta on outside-mask controls (neck, torso, body gold/metal, gilded bier).
- **Only a rendered comparison can establish (remains `UNKNOWN` until rendered under a clean disk budget)**:
  - Actual perceived wrapped-forehead linen readability under the live Burial Chamber firelight and ACESFilmic tone mapping at the 1.65 m eye.
  - Whether the feathered jaw/temple transition (`y in [0.31, 0.36]`, `z in [-0.80, -0.73]`) looks seamless in motion and from oblique angles.
  - Whether the `1.45x` normal boost + `0.06` mip-attenuated weave produces crisp cloth relief without moire, over-darkening, or harsh grazing highlights relative to `S11` and `kit/04-LOOK.md`.
