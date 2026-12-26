/**
 * Authored GLB + RGBA gossamer map drop-in for `treasury.cobwebs`.
 *
 * Loads the sculpted 3D sagging catenary cobweb drapes (`cobwebs.glb` with baked
 * `COLOR_0` torchlight-to-far-corner vertex tint) and RGBA gossamer filament texture
 * (`cobwebs_albedo.png`, playable WebP twin in play mode). Uses standard
 * `THREE.MeshBasicMaterial` (zero custom shader programs) and replaces the code-built
 * `treasury_cobwebs` stand-in once loaded.
 */
import * as THREE from 'three';
import { defaultBlenderAssetIo, type BlenderAssetIo } from '../pillarsTreasury/blenderAssets';

export const TREASURY_COBWEBS_PART_ID = 'treasury.cobwebs';
export const TREASURY_COBWEBS_GLB = '/assets/treasury/cobwebs.glb';
export const TREASURY_COBWEBS_ALBEDO = '/assets/treasury/cobwebs_albedo.png';

export interface LoadedTreasuryCobwebs {
  readonly mesh: THREE.Mesh;
  readonly material: THREE.MeshBasicMaterial;
  readonly triangles: number;
  readonly drawCalls: number;
  readonly dispose: () => void;
}

function countTriangles(mesh: THREE.Mesh): number {
  const g = mesh.geometry;
  if (g.index) return Math.floor(g.index.count / 3);
  const pos = g.getAttribute('position');
  return pos ? Math.floor(pos.count / 3) : 0;
}

export async function attachTreasuryCobwebs(
  group: THREE.Group,
  io: BlenderAssetIo | null | undefined,
  isCurrent: () => boolean,
): Promise<LoadedTreasuryCobwebs | null> {
  const activeIo = io ?? defaultBlenderAssetIo();
  if (!activeIo) return null;

  let loaded: THREE.Object3D;
  let albedo: THREE.Texture;
  try {
    [loaded, albedo] = await Promise.all([
      activeIo.loadGlb(TREASURY_COBWEBS_GLB),
      activeIo.loadTexture(TREASURY_COBWEBS_ALBEDO),
    ]);
  } catch (err) {
    console.warn('[treasury] Cobwebs asset not loaded; stand-in stays visible.', err);
    return null;
  }

  if (!isCurrent()) {
    albedo.dispose();
    loaded.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) {
        (o as THREE.Mesh).geometry?.dispose();
      }
    });
    return null;
  }

  let sourceMesh: THREE.Mesh | null = null;
  loaded.traverse((o) => {
    if (!sourceMesh && (o as THREE.Mesh).isMesh) {
      sourceMesh = o as THREE.Mesh;
    }
  });
  if (!sourceMesh) {
    albedo.dispose();
    return null;
  }

  const foundMesh = sourceMesh as THREE.Mesh;
  const geom = foundMesh.geometry;
  const hasVertexColors = geom.getAttribute('color') !== undefined;

  albedo.colorSpace = THREE.SRGBColorSpace;
  albedo.flipY = false;
  albedo.wrapS = THREE.ClampToEdgeWrapping;
  albedo.wrapT = THREE.ClampToEdgeWrapping;
  albedo.needsUpdate = true;

  const material = new THREE.MeshBasicMaterial({
    name: 'treasury_cobwebs_built_mat',
    map: albedo,
    color: 0xb4a084,
    vertexColors: hasVertexColors,
    transparent: true,
    opacity: 0.62,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  material.userData.softWeb = true;

  const mesh = new THREE.Mesh(geom, material);
  mesh.name = 'treasury_cobwebs_built';
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  mesh.userData = {
    unit: 'treasury',
    category: 'effect',
    partId: TREASURY_COBWEBS_PART_ID,
    builtAsset: true,
  };

  // Hide and detach code-built stand-in cobwebs mesh once built asset is ready
  const standIn = group.getObjectByName('treasury_cobwebs');
  if (standIn) {
    standIn.visible = false;
    standIn.parent?.remove(standIn);
  }

  group.add(mesh);

  const triangles = countTriangles(mesh);
  return {
    mesh,
    material,
    triangles,
    drawCalls: 1,
    dispose: () => {
      mesh.parent?.remove(mesh);
      geom.dispose();
      material.dispose();
      albedo.dispose();
    },
  };
}
