import * as THREE from 'three';

/**
 * The flames of the hall's two oil troughs, drawn the Blade Bridge way (Ruling 538mj item 3;
 * `src/world/bridge/braziersFlamesLoader.ts`): once the baked flame picture has loaded, both code-drawn
 * `createPlumeMaterial` shader materials on `pillars_flames_core` and `pillars_flames_outer` give way to one plain
 * `THREE.MeshBasicMaterial` that carries the picture, and the two meshes stop being stand-ins.
 *
 * The picture is the Blade Bridge's own (`bridge_flame_plume.webp`: flame core in the left half, outer tongue in
 * the right half), so the hall's fire and the bridge's fire are one look. Each card's `uv` is moved into its half
 * here, at the swap, so the code-drawn flame keeps its whole-card `uv` until then and if the load fails.
 *
 * Nothing here touches a light, the race of the fire along the troughs, or which state shows the flames.
 */

export const HALL_TROUGH_FLAME_PLUME_URL = '/assets/bridge_keyroom/bridge_flame_plume.webp';

/** The two halves of the picture, as on the Blade Bridge (`src/world/bridge/geometry.ts`). */
export const HALL_TROUGH_FLAME_CORE_U: readonly [number, number] = [0.004, 0.496];
export const HALL_TROUGH_FLAME_OUTER_U: readonly [number, number] = [0.504, 0.996];

export interface LoadedHallTroughFlames {
  readonly flamePlume: THREE.Texture;
  readonly material: THREE.MeshBasicMaterial;
  readonly dispose: () => void;
}

function moveUvIntoHalf(geometry: THREE.BufferGeometry, [uMin, uMax]: readonly [number, number]): Float32Array {
  const uv = geometry.attributes.uv as THREE.BufferAttribute;
  const before = Float32Array.from(uv.array as ArrayLike<number>);
  for (let i = 0; i < uv.count; i++) uv.setX(i, uMin + uv.getX(i) * (uMax - uMin));
  uv.needsUpdate = true;
  return before;
}

export async function loadHallTroughFlamesAsset(
  flameCoreMesh: THREE.InstancedMesh,
  flameOuterMesh: THREE.InstancedMesh,
  loadTexture: (url: string) => Promise<THREE.Texture>,
  isDisposed: () => boolean,
): Promise<LoadedHallTroughFlames | null> {
  if (isDisposed()) return null;

  let flamePlume: THREE.Texture;
  try {
    flamePlume = await loadTexture(HALL_TROUGH_FLAME_PLUME_URL);
  } catch {
    return null; // the code-drawn flames stay, flagged as stand-ins
  }
  if (isDisposed()) {
    flamePlume.dispose();
    return null;
  }

  flamePlume.colorSpace = THREE.SRGBColorSpace;
  flamePlume.wrapS = THREE.ClampToEdgeWrapping;
  flamePlume.wrapT = THREE.ClampToEdgeWrapping;
  flamePlume.anisotropy = 4;
  flamePlume.needsUpdate = true;

  // The same material as the Blade Bridge's baked flames.
  const material = new THREE.MeshBasicMaterial({
    name: 'pillars_flame_plume_baked',
    map: flamePlume,
    color: 0xffffff,
    transparent: true,
    opacity: 1.0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    toneMapped: false,
  });

  const codeDrawn = [flameCoreMesh.material, flameOuterMesh.material] as const;
  const uvBefore = [
    moveUvIntoHalf(flameCoreMesh.geometry, HALL_TROUGH_FLAME_CORE_U),
    moveUvIntoHalf(flameOuterMesh.geometry, HALL_TROUGH_FLAME_OUTER_U),
  ] as const;
  flameCoreMesh.material = material;
  flameOuterMesh.material = material;
  for (const m of [flameCoreMesh, flameOuterMesh]) {
    m.userData = { ...m.userData, isStandIn: false, standin: false };
  }

  return {
    flamePlume,
    material,
    dispose: () => {
      [flameCoreMesh, flameOuterMesh].forEach((m, i) => {
        m.material = codeDrawn[i];
        const uv = m.geometry.attributes.uv as THREE.BufferAttribute | undefined;
        if (uv) {
          (uv.array as Float32Array).set(uvBefore[i]);
          uv.needsUpdate = true;
        }
        m.userData = { ...m.userData, isStandIn: true, standin: true };
      });
      material.dispose();
      flamePlume.dispose();
    },
  };
}
