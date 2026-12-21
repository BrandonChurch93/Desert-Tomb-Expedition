# Shared Flame-and-Glow Map Set — How to Wire

Maps rendered deterministically in Blender 4.5.17 by `pipeline/shared/bake_flame_maps.py` (`228,419 B` total, under the `400,000 B` cap):

- `/assets/shared/flame/flame_tongue.png` (512x512 RGBA, `123,640 B`) — vertical flickering torch tongue + incandescent core with clean zero border (`v = 0` base, `v = 1` tip).
- `/assets/shared/flame/flame_glow.png` (256x256 RGBA, `51,285 B`) — warm golden radial halo glow.
- `/assets/shared/flame/flame_smoke.png` (256x256 RGBA, `53,494 B`) — wispy charcoal soot plume.

## Wiring into a Wall-Torch or Brazier Shader (e.g. `src/world/gallery/bay1/flame.ts`)

1. Import the cached singleton loader so all torches share one GPU upload (`228,419 B` fetched once per page load):
   ```ts
   import { getSharedFlameMaps } from '../../../hands/flameMaps';
   const flameMaps = getSharedFlameMaps();
   ```
2. Add `uFlameMap: { value: flameMaps.tongue }` and `uGlowMap: { value: flameMaps.glow }` to each flame `THREE.ShaderMaterial`'s `uniforms` (and `uSmokeMap: { value: flameMaps.smoke }` for smoke plumes, or `map: flameMaps.glow` on any `MeshBasicMaterial` glow/ember sprites).
3. In the fragment shader, replace procedural `sin`/`cos`/noise color generation with `texture2D(uFlameMap, ...)` and `texture2D(uGlowMap, ...)`:
   - Compute a view-aligned horizontal coordinate across the 3D plume silhouette:
     ```glsl
     vec3 N = normalize(vNormalView);
     vec3 V = normalize(vViewDir);
     vec3 rightV = normalize(cross(vec3(0.0, 1.0, 0.0), V));
     float side = clamp(dot(N, rightV), -1.0, 1.0);
     ```
   - Animate `u = clamp(0.5 + side * 0.38 + sway, 0.02, 0.98)` and `v = clamp(vH * 0.92 + 0.04 - drift, 0.02, 0.98)` with non-looping time/seed offsets, sample two offset layers of `uFlameMap` plus `uGlowMap`, and tint with the layer's `uColorBase` / `uColorMid` / `uColorTip`.
4. Do not dispose the shared textures when disposing an individual torch rig — they are owned by the page-lifetime cache in `src/hands/flameMaps.ts`.
