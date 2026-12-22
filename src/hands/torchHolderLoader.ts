// Browser-side loader for the sculpted forged-iron torch holder GLBs
// (wall sconce, standing tripod cresset, and driven sand stake) + baked wrought-iron PBR maps.
// Part id: ramp.iron-wall-holders-for-the-walker-s-own-torch (owned by Hands under Ruling 509b).
// Strictly local assets under /assets/hands/; never runs in Node/Vitest (typeof window === 'undefined').

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { syncStandInFlags } from '../parts/register';
import { loadSection, sectionLoadRetry } from '../core/sectionLoadRetry';
import type { TorchHolderAsset, TorchHolderVariant } from './models';

export const TORCH_HOLDER_PART_ID = 'ramp.iron-wall-holders-for-the-walker-s-own-torch';

/**
 * Treasury owns the sole visible west-wall sconce at x = 5.605..5.95, z = -38.6
 * (matching src/hands/models.ts). Skip adding the Hands GLB iron bracket mesh on
 * holder_treasury_entry while keeping root + socketAnchor active for torch mounting.
 */
export function shouldSkipTorchHolderGlbMesh(holderRootName: string): boolean {
  return holderRootName === 'holder_treasury_entry';
}

export const TORCH_HOLDER_GLB_URLS: Readonly<Record<TorchHolderVariant, string>> = {
  standing: '/assets/hands/torch_holder_standing.glb',
  wall: '/assets/hands/torch_holder_wall.glb',
  stake: '/assets/hands/torch_holder_stake.glb',
} as const;

export const TORCH_HOLDER_MAP_URLS = {
  albedo: '/assets/hands/holder_iron_albedo.webp',
  normal: '/assets/hands/holder_iron_normal.webp',
  orm: '/assets/hands/holder_iron_orm.webp',
} as const;

export interface TorchHolderUpgradeHandle {
  readonly upgradedCount: number;
  dispose(): void;
}

function loadTexture(loader: THREE.TextureLoader, url: string, srgb: boolean): Promise<THREE.Texture> {
  return new Promise((resolve, reject) => {
    loader.load(
      url,
      (tex) => {
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
        tex.anisotropy = 4;
        tex.needsUpdate = true;
        resolve(tex);
      },
      undefined,
      (err) => reject(err instanceof Error ? err : new Error(`Failed to load ${url}`)),
    );
  });
}

function loadGlbGeometry(loader: GLTFLoader, url: string): Promise<THREE.BufferGeometry> {
  return new Promise((resolve, reject) => {
    loader.load(
      url,
      (gltf) => {
        let found: THREE.BufferGeometry | null = null;
        gltf.scene.traverse((node) => {
          if (found) return;
          const mesh = node as THREE.Mesh;
          if (mesh.isMesh && mesh.geometry) {
            found = mesh.geometry;
          }
        });
        if (!found) {
          reject(new Error(`No mesh geometry found in ${url}`));
          return;
        }
        resolve(found);
      },
      undefined,
      (err) => reject(err instanceof Error ? err : new Error(`Failed to load ${url}`)),
    );
  });
}

/**
 * Replaces the procedural code-staged stand-in meshes inside each TorchHolderAsset
 * with sculpted forged-iron GLB meshes carrying baked wrought-iron WebP PBR maps,
 * while preserving socketAnchor, visibility, and any Burial rim shader hook on
 * `holder_sarcophagus`.
 */
export async function upgradeTorchHoldersInBrowser(
  holders: readonly TorchHolderAsset[],
  options?: { isDisposed?: () => boolean },
): Promise<TorchHolderUpgradeHandle | null> {
  if (typeof window === 'undefined' || holders.length === 0) return null;
  if (options?.isDisposed?.()) return null;

  if (sectionLoadRetry() !== null) {
    for (const holder of holders) {
      holder.root.traverse((node) => {
        const mesh = node as THREE.Mesh;
        if (mesh.isMesh && !mesh.userData?.glbTorchHolder) {
          mesh.visible = false;
        }
      });
    }
  }

  const gltfLoader = new GLTFLoader();
  const texLoader = new THREE.TextureLoader();

  const [standingGeo, wallGeo, stakeGeo, albedoMap, normalMap, ormMap] = await loadSection(
    'hands.torch_holders',
    () =>
      Promise.all([
        loadGlbGeometry(gltfLoader, TORCH_HOLDER_GLB_URLS.standing),
        loadGlbGeometry(gltfLoader, TORCH_HOLDER_GLB_URLS.wall),
        loadGlbGeometry(gltfLoader, TORCH_HOLDER_GLB_URLS.stake),
        loadTexture(texLoader, TORCH_HOLDER_MAP_URLS.albedo, true),
        loadTexture(texLoader, TORCH_HOLDER_MAP_URLS.normal, false),
        loadTexture(texLoader, TORCH_HOLDER_MAP_URLS.orm, false),
      ]),
  );

  if (options?.isDisposed?.()) {
    standingGeo.dispose();
    wallGeo.dispose();
    stakeGeo.dispose();
    albedoMap.dispose();
    normalMap.dispose();
    ormMap.dispose();
    return null;
  }

  const geosByVariant: Record<TorchHolderVariant, THREE.BufferGeometry> = {
    standing: standingGeo,
    wall: wallGeo,
    stake: stakeGeo,
  };

  const baseIronMaterial = new THREE.MeshStandardMaterial({
    name: 'hands_forged_iron_holder_glb',
    color: 0xffffff,
    map: albedoMap,
    normalMap,
    normalScale: new THREE.Vector2(1.15, 1.15),
    aoMap: ormMap,
    aoMapIntensity: 0.72,
    roughnessMap: ormMap,
    roughness: 1.0,
    metalnessMap: ormMap,
    metalness: 1.0,
    side: THREE.FrontSide,
  });

  const extraMaterials: THREE.Material[] = [];
  let upgradedCount = 0;

  for (const holder of holders) {
    const geo = geosByVariant[holder.variant];
    if (!geo) continue;

    // Detect if Burial already attached its firelight rim shader (burial.dais.torchStandRim.v2)
    // to the stand-in meshes of holder_sarcophagus; preserve it verbatim with zero new programs.
    type RimHook = {
      onBeforeCompile: THREE.Material['onBeforeCompile'];
      customProgramCacheKey: THREE.Material['customProgramCacheKey'];
    };
    let existingRimHook: RimHook | null = null;

    const standInMeshes: THREE.Mesh[] = [];
    holder.root.traverse((node) => {
      const mesh = node as THREE.Mesh;
      if (!mesh.isMesh) return;
      if (mesh.userData?.glbTorchHolder) return;
      standInMeshes.push(mesh);
      if (!existingRimHook && mesh.material instanceof THREE.MeshStandardMaterial) {
        const key = mesh.material.customProgramCacheKey?.();
        if (key === 'burial.dais.torchStandRim.v2') {
          existingRimHook = {
            onBeforeCompile: mesh.material.onBeforeCompile,
            customProgramCacheKey: mesh.material.customProgramCacheKey,
          };
        }
      }
    });

    for (const oldMesh of standInMeshes) {
      oldMesh.visible = false;
      oldMesh.parent?.remove(oldMesh);
    }

    if (shouldSkipTorchHolderGlbMesh(holder.root.name)) {
      syncStandInFlags(holder.root);
      continue;
    }

    let mat: THREE.MeshStandardMaterial = baseIronMaterial;
    const rimHook = existingRimHook as RimHook | null;
    if (rimHook) {
      mat = baseIronMaterial.clone();
      mat.onBeforeCompile = rimHook.onBeforeCompile;
      mat.customProgramCacheKey = rimHook.customProgramCacheKey;
      extraMaterials.push(mat);
    }

    const glbMesh = new THREE.Mesh(geo, mat);
    glbMesh.name = `torch_holder_${holder.variant}_glb`;
    glbMesh.castShadow = true;
    glbMesh.receiveShadow = true;
    glbMesh.userData.glbTorchHolder = true;
    glbMesh.userData.part = TORCH_HOLDER_PART_ID;
    glbMesh.userData.unit = 'hands';
    glbMesh.userData.isStandIn = false;
    glbMesh.userData.standin = false;
    holder.root.add(glbMesh);
    syncStandInFlags(holder.root);
    upgradedCount++;
  }

  return {
    upgradedCount,
    dispose: () => {
      standingGeo.dispose();
      wallGeo.dispose();
      stakeGeo.dispose();
      albedoMap.dispose();
      normalMap.dispose();
      ormMap.dispose();
      baseIronMaterial.dispose();
      for (const m of extraMaterials) m.dispose();
    },
  };
}
