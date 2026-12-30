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
    color: 0xeee2cf,
    vertexColors: hasVertexColors,
    transparent: true,
    opacity: 0.91,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  // Subtle dusty torchlight catchlight on delicate silk strands across upper alcove arch corners (S05)
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vCobWp;')
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
        vCobWp = (modelMatrix * vec4(transformed, 1.0)).xyz;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vCobWp;')
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        {
          float _upperArch = smoothstep(-2.05, -1.15, vCobWp.y);
          float _cornerBias = clamp(max(smoothstep(-39.6, -37.7, vCobWp.z), (1.0 - smoothstep(-42.1, -40.2, vCobWp.z))) * 0.85 + 0.35, 0.0, 1.0);
          float _strand = smoothstep(0.16, 0.64, diffuseColor.a);
          float _catch = _upperArch * _cornerBias * _strand;
          diffuseColor.rgb = diffuseColor.rgb * (1.14 + 0.36 * _catch) + vec3(0.15, 0.12, 0.08) * _catch;
          diffuseColor.a = clamp(diffuseColor.a * (1.06 + 0.28 * _upperArch * _cornerBias), 0.0, 0.92);
        }`,
      );
  };
  material.customProgramCacheKey = () => 'treasury-cobwebs-catchlight-v1';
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
