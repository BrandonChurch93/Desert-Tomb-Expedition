/**
 * Made wall-sconce flames for Area 4a Side Treasury (`treasury.sconce-flames`,
 * `treasury_sconce_flame_core` and `treasury_sconce_flame_outer`, Ruling 538mi item 2 &
 * Ruling 538mo item 5), reusing the Blade Bridge / Hall of Pillars baked flame picture
 * (`public/assets/bridge_keyroom/bridge_flame_plume.webp`, 0 B added to dist/).
 *
 * Replaces both code-drawn `createTorchPlumeMaterials` `ShaderMaterial`s with one plain
 * `THREE.MeshBasicMaterial` carrying the baked flame map (left half = hot core, right half =
 * amber outer tongue), moves each crossed-card UV into its half, and clears the stand-in flag.
 * Preserves the sconce light, deterministic sway/scale flicker, and lit/unlit visibility.
 */
import * as THREE from 'three';
import { isPartStandIn } from '../../parts/register';
import { defaultBlenderAssetIo, type BlenderAssetIo } from '../pillarsTreasury/blenderAssets';

export const TREASURY_SCONCE_FLAMES_PART_ID = 'treasury.sconce-flames';
export const TREASURY_SCONCE_FLAME_PLUME_URL = 'assets/bridge_keyroom/bridge_flame_plume.webp';

/** Two halves of `bridge_flame_plume.webp`, matching `src/world/bridge/geometry.ts` & `troughFlamesLoader.ts`. */
export const TREASURY_SCONCE_FLAME_CORE_U: readonly [number, number] = [0.004, 0.496];
export const TREASURY_SCONCE_FLAME_OUTER_U: readonly [number, number] = [0.504, 0.996];

/** Ruling 538iv Item 3c: Treasury fire geometry ceiling (<= 640 triangles). */
export const TREASURY_FIRE_TRIANGLE_CEILING = 640;

export interface TreasurySconceFlamesHandle {
  readonly flamePlume: THREE.Texture;
  readonly material: THREE.MeshBasicMaterial;
  dispose(): void;
}

function moveUvIntoHalf(geometry: THREE.BufferGeometry, [uMin, uMax]: readonly [number, number]): Float32Array {
  const uv = geometry.attributes.uv as THREE.BufferAttribute;
  const before = Float32Array.from(uv.array as ArrayLike<number>);
  for (let i = 0; i < uv.count; i++) {
    uv.setX(i, uMin + uv.getX(i) * (uMax - uMin));
  }
  uv.needsUpdate = true;
  return before;
}

export async function attachTreasurySconceFlames(
  flameCoreMesh: THREE.Mesh,
  flameOuterMesh: THREE.Mesh,
  io: BlenderAssetIo | null | undefined,
  isCurrent: () => boolean,
): Promise<TreasurySconceFlamesHandle | null> {
  const activeIo = io ?? defaultBlenderAssetIo();
  if (!activeIo) return null;

  let flamePlume: THREE.Texture;
  try {
    flamePlume = await activeIo.loadTexture(TREASURY_SCONCE_FLAME_PLUME_URL);
  } catch (err) {
    console.warn('[treasury] sconce_flames map load failed; keeping fallback.', err);
    return null;
  }

  if (!isCurrent()) {
    flamePlume.dispose();
    return null;
  }

  flamePlume.colorSpace = THREE.SRGBColorSpace;
  flamePlume.wrapS = THREE.ClampToEdgeWrapping;
  flamePlume.wrapT = THREE.ClampToEdgeWrapping;
  flamePlume.anisotropy = 4;
  flamePlume.needsUpdate = true;

  const material = new THREE.MeshBasicMaterial({
    name: 'treasury_flame_plume_baked',
    map: flamePlume,
    color: 0xffffff,
    transparent: true,
    opacity: 1.0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    toneMapped: false,
  });

  const meshes = [flameCoreMesh, flameOuterMesh] as const;
  const prevMaterials = [flameCoreMesh.material, flameOuterMesh.material] as const;
  const prevUserData = [{ ...flameCoreMesh.userData }, { ...flameOuterMesh.userData }] as const;
  const uvBefore = [
    moveUvIntoHalf(flameCoreMesh.geometry, TREASURY_SCONCE_FLAME_CORE_U),
    moveUvIntoHalf(flameOuterMesh.geometry, TREASURY_SCONCE_FLAME_OUTER_U),
  ] as const;

  const standIn = isPartStandIn(TREASURY_SCONCE_FLAMES_PART_ID);
  for (const m of meshes) {
    m.material = material;
    m.userData = {
      ...m.userData,
      partId: TREASURY_SCONCE_FLAMES_PART_ID,
      isStandIn: standIn,
      standin: standIn,
    };
  }

  let handleDisposed = false;
  return {
    flamePlume,
    material,
    dispose: () => {
      if (handleDisposed) return;
      handleDisposed = true;
      meshes.forEach((m, i) => {
        m.material = prevMaterials[i];
        const uv = m.geometry.attributes.uv as THREE.BufferAttribute | undefined;
        if (uv) {
          (uv.array as Float32Array).set(uvBefore[i]);
          uv.needsUpdate = true;
        }
        m.userData = prevUserData[i];
      });
      material.dispose();
      flamePlume.dispose();
    },
  };
}
