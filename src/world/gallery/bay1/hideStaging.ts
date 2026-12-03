// Non-destructive Bay Left 1 staging hider.
// Keeps every code-staging mesh in the scene with its stand-in flag intact (never deletes it),
// hiding only the Bay Left 1 region (x <= 0.0, z in [-77.85, -73.85]) and Torch Left 2 staging
// once the built Blender Bay Left 1 has loaded.

import * as THREE from 'three';

const ZERO_MAT = new THREE.Matrix4().makeScale(0, 0, 0);

/**
 * Hides only Bay Left 1's staging geometry (via world-space fragment discard in the bay box)
 * and Torch Left 2's staging light & flame instance 0, leaving all staging meshes and flags intact.
 */
export function hideBay1CodeStaging(
  stagingMeshes: readonly THREE.Mesh[],
  stagingLights: readonly THREE.PointLight[],
): void {
  // 1. Hide staging PointLight for Torch Left 2 (index 0) so the built bay's baked lightmap & flame lead
  const torchLeft2Light = stagingLights.find((l) => l.name === 'gallery_torch_light_left_2');
  if (torchLeft2Light) {
    torchLeft2Light.visible = false;
  }

  // 2. Hide staging instanced flame 0 (left pillar 2) without removing the InstancedMesh
  for (const mesh of stagingMeshes) {
    if (
      mesh instanceof THREE.InstancedMesh &&
      (mesh.name === 'gallery_torch_flames_core' || mesh.name === 'gallery_torch_flames_outer')
    ) {
      mesh.setMatrixAt(0, ZERO_MAT);
      mesh.instanceMatrix.needsUpdate = true;
    }
  }

  // 3. Patch staging materials to discard fragments strictly inside Bay Left 1's footprint
  //    (including Torch Left 2's instanced staging flame, since torches.ts updates instance matrices each tick)
  const patched = new Set<THREE.Material>();
  for (const mesh of stagingMeshes) {
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const mat of mats) {
      if (!mat || patched.has(mat)) continue;
      if (mesh.name === 'gallery_giant_scorpion') {
        continue;
      }
      patched.add(mat);
      const isInstancedFlame =
        mesh.name === 'gallery_torch_flames_core' || mesh.name === 'gallery_torch_flames_outer';
      const prevCompile = mat.onBeforeCompile;
      mat.customProgramCacheKey = () =>
        `staging_hide_bay1_${isInstancedFlame ? 'flame_' : ''}${mat.type}`;
      mat.onBeforeCompile = (shader, renderer) => {
        if (prevCompile) prevCompile(shader, renderer);
        shader.vertexShader = shader.vertexShader
          .replace(
            '#include <common>',
            `#include <common>
            varying vec3 vBay1ClipWorldPos;`,
          )
          .replace(
            '#include <worldpos_vertex>',
            `#include <worldpos_vertex>
            vec4 bay1ClipWp = vec4(transformed, 1.0);
            #ifdef USE_INSTANCING
              bay1ClipWp = instanceMatrix * bay1ClipWp;
            #endif
            vBay1ClipWorldPos = (modelMatrix * bay1ClipWp).xyz;`,
          );
        shader.fragmentShader = shader.fragmentShader
          .replace(
            '#include <common>',
            `#include <common>
            varying vec3 vBay1ClipWorldPos;`,
          )
          .replace(
            '#include <clipping_planes_fragment>',
            isInstancedFlame
              ? `#include <clipping_planes_fragment>
            bool inBay1Flame =
              vBay1ClipWorldPos.x >= -3.65 && vBay1ClipWorldPos.x <= -3.15 &&
              vBay1ClipWorldPos.z >= -77.65 && vBay1ClipWorldPos.z <= -77.05 &&
              vBay1ClipWorldPos.y >= -1.50 && vBay1ClipWorldPos.y <= -0.30;
            if (inBay1Flame) {
              discard;
            }`
              : `#include <clipping_planes_fragment>
            bool inBay1Wall =
              vBay1ClipWorldPos.x >= -4.58 && vBay1ClipWorldPos.x <= -4.42 &&
              vBay1ClipWorldPos.z >= -77.36 && vBay1ClipWorldPos.z <= -73.84 &&
              vBay1ClipWorldPos.y >= -3.65 && vBay1ClipWorldPos.y <= 3.05;
            bool inBay1Left =
              vBay1ClipWorldPos.x > -4.42 && vBay1ClipWorldPos.x <= 0.01 &&
              vBay1ClipWorldPos.z >= -77.36 && vBay1ClipWorldPos.z <= -73.84 &&
              vBay1ClipWorldPos.y >= -3.65 && vBay1ClipWorldPos.y <= 1.94;
            bool inBay1Pillar2 =
              vBay1ClipWorldPos.x >= -4.38 && vBay1ClipWorldPos.x <= -3.30 &&
              vBay1ClipWorldPos.z >= -77.82 && vBay1ClipWorldPos.z <= -76.88 &&
              vBay1ClipWorldPos.y >= -3.48 && vBay1ClipWorldPos.y <= 1.94;
            bool inBay1Floor =
              vBay1ClipWorldPos.x >= -4.55 && vBay1ClipWorldPos.x <= 4.55 &&
              vBay1ClipWorldPos.z >= -77.34 && vBay1ClipWorldPos.z <= -73.86 &&
              vBay1ClipWorldPos.y >= -3.65 && vBay1ClipWorldPos.y <= -3.44;
            if (inBay1Wall || inBay1Left || inBay1Pillar2 || inBay1Floor) {
              discard;
            }`,
          );
      };
      mat.needsUpdate = true;
    }
  }
}
