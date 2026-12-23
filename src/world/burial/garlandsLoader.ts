// Loader for the two dried flower garlands of the burial chamber (area 8; part id: burial.dried-flower-garlands).
// Runtime only: reads public/assets/burial/garlands/{dried_flower_garlands.glb, manifest.json, *_albedo.png,
// *_normal.png, *_orm.png}.  No bpy, no build-time code.  Built by pipeline/burial/build_dried_flower_garlands.py.

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { isPartStandIn } from '../../parts/register';
import { BURIAL_SARCOPHAGUS, type Vec3 } from './spec';

export const BURIAL_GARLANDS_BASE_URL = '/assets/burial/garlands';
export const BURIAL_GARLANDS_MANIFEST = 'manifest.json';

export const BURIAL_GARLANDS_FILES = {
  model: 'dried_flower_garlands.glb',
  albedo: 'dried_flower_garlands_albedo.png',
  normal: 'dried_flower_garlands_normal.png',
  orm: 'dried_flower_garlands_orm.png',
} as const;

/** Canonical asset URLs for burial.dried-flower-garlands (Rule 56). */
export const BURIAL_GARLANDS_URLS = {
  model: '/assets/burial/garlands/dried_flower_garlands.glb',
  albedo: '/assets/burial/garlands/dried_flower_garlands_albedo.png',
  normal: '/assets/burial/garlands/dried_flower_garlands_normal.png',
  orm: '/assets/burial/garlands/dried_flower_garlands_orm.png',
} as const;

export const BURIAL_GARLANDS_BUDGET = {
  maxTriangles: 8_000,
  maxDrawCalls: 1,
} as const;

export const BURIAL_GARLANDS_MAP_SIZES: readonly number[] = [512, 1024, 2048];

/** Centre of the sarcophagus cavity's floor (matches BURIAL_MUMMY_ORIGIN). */
export const BURIAL_GARLANDS_ORIGIN: Vec3 = [
  BURIAL_SARCOPHAGUS.boxCentre[0],
  BURIAL_SARCOPHAGUS.boxCentre[1] - BURIAL_SARCOPHAGUS.boxSize[1] / 2 + BURIAL_SARCOPHAGUS.bottomThickness,
  BURIAL_SARCOPHAGUS.boxCentre[2],
];

export const BURIAL_GARLANDS_LOADED_NAME = 'burial_dried_flower_garlands_loaded';

/** Code stand-in mesh that the loaded garlands model replaces. */
export const BURIAL_GARLANDS_REPLACES: readonly string[] = ['burial_body_garlands'];

export interface BurialGarlandsManifestAsset {
  readonly model: string;
  readonly maps: readonly string[];
  readonly triangles: number;
  readonly drawCalls: number;
  readonly materials: number;
  readonly originWorld: readonly [number, number, number];
}

export interface BurialGarlandsManifest {
  readonly id: string;
  readonly state: string;
  readonly mapSize: number;
  readonly emissive: boolean;
  readonly asset: BurialGarlandsManifestAsset;
  readonly totalBytes: number;
  readonly files: Readonly<Record<string, { readonly bytes: number; readonly sha256: string }>>;
}

export function checkBurialGarlandsManifest(manifest: BurialGarlandsManifest): string[] {
  const problems: string[] = [];
  if (!BURIAL_GARLANDS_MAP_SIZES.includes(manifest.mapSize)) {
    problems.push(`map size ${manifest.mapSize} is not in ${BURIAL_GARLANDS_MAP_SIZES.join(', ')}`);
  }
  if (manifest.emissive) {
    problems.push('emissive must be off');
  }
  const asset = manifest.asset;
  if (!asset) {
    problems.push('manifest lists no asset');
    return problems;
  }
  if (asset.triangles > BURIAL_GARLANDS_BUDGET.maxTriangles) {
    problems.push(`triangles ${asset.triangles} > ${BURIAL_GARLANDS_BUDGET.maxTriangles}`);
  }
  if (asset.drawCalls > BURIAL_GARLANDS_BUDGET.maxDrawCalls) {
    problems.push(`draw calls ${asset.drawCalls} > ${BURIAL_GARLANDS_BUDGET.maxDrawCalls}`);
  }
  if (asset.originWorld.some((c, i) => Math.abs(c - (BURIAL_GARLANDS_ORIGIN[i] ?? NaN)) > 1e-6)) {
    problems.push(`origin ${asset.originWorld.join(', ')} is not ${BURIAL_GARLANDS_ORIGIN.join(', ')}`);
  }
  let total = 0;
  for (const name of [
    BURIAL_GARLANDS_FILES.model,
    BURIAL_GARLANDS_FILES.albedo,
    BURIAL_GARLANDS_FILES.normal,
    BURIAL_GARLANDS_FILES.orm,
  ]) {
    const entry = manifest.files[name];
    if (!entry) {
      problems.push(`manifest lists no ${name}`);
      continue;
    }
    total += entry.bytes;
  }
  if (total !== manifest.totalBytes) {
    problems.push(`total bytes ${manifest.totalBytes} is not the files' sum ${total}`);
  }
  return problems;
}

export interface BurialGarlandsMaps {
  readonly albedo: THREE.Texture;
  readonly normal: THREE.Texture;
  readonly orm: THREE.Texture;
}

export function createBurialGarlandsMaterial(maps: BurialGarlandsMaps): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    name: 'burial_dried_flower_garlands_mat',
    map: maps.albedo,
    normalMap: maps.normal,
    normalScale: new THREE.Vector2(1.0, 1.0),
    aoMap: maps.orm,
    aoMapIntensity: 1.0,
    roughnessMap: maps.orm,
    roughness: 1.0,
    metalnessMap: maps.orm,
    metalness: 0.0,
    emissive: 0x000000,
    emissiveIntensity: 0,
    side: THREE.DoubleSide,
  });
}

export function mountBurialGarlands(
  burialGroup: THREE.Object3D,
  model: THREE.Object3D,
  material: THREE.MeshStandardMaterial,
): THREE.Mesh[] {
  const meshes: THREE.Mesh[] = [];
  model.name = BURIAL_GARLANDS_LOADED_NAME;
  model.position.set(BURIAL_GARLANDS_ORIGIN[0], BURIAL_GARLANDS_ORIGIN[1], BURIAL_GARLANDS_ORIGIN[2]);
  model.userData = {
    unit: 'burial',
    areaId: '8',
    partId: 'burial.dried-flower-garlands',
    isStandIn: isPartStandIn('burial.dried-flower-garlands'),
    standin: isPartStandIn('burial.dried-flower-garlands'),
  };
  model.traverse((node) => {
    if (!(node instanceof THREE.Mesh)) return;
    if (node.geometry.attributes.uv && !node.geometry.attributes.uv1) {
      node.geometry.setAttribute('uv1', node.geometry.attributes.uv);
    }
    node.material = material;
    node.castShadow = false;
    node.receiveShadow = true;
    node.userData = { ...model.userData };
    meshes.push(node);
  });
  for (const name of BURIAL_GARLANDS_REPLACES) {
    const standIn = burialGroup.getObjectByName(name);
    if (standIn) {
      standIn.visible = false;
      standIn.removeFromParent();
    }
  }
  burialGroup.add(model);
  return meshes;
}

export interface LoadedBurialGarlands {
  readonly root: THREE.Object3D;
  readonly meshes: readonly THREE.Mesh[];
  readonly material: THREE.MeshStandardMaterial;
  readonly dispose: () => void;
}

async function loadMap(
  loader: THREE.TextureLoader,
  url: string,
  colorSpace: THREE.ColorSpace,
): Promise<THREE.Texture> {
  const tex = await loader.loadAsync(url);
  tex.flipY = false;
  tex.colorSpace = colorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export async function loadBurialGarlands(
  burialGroup: THREE.Object3D,
  baseUrl: string = BURIAL_GARLANDS_BASE_URL,
): Promise<LoadedBurialGarlands> {
  const urls =
    baseUrl === BURIAL_GARLANDS_BASE_URL
      ? BURIAL_GARLANDS_URLS
      : {
          model: `${baseUrl}/${BURIAL_GARLANDS_FILES.model}`,
          albedo: `${baseUrl}/${BURIAL_GARLANDS_FILES.albedo}`,
          normal: `${baseUrl}/${BURIAL_GARLANDS_FILES.normal}`,
          orm: `${baseUrl}/${BURIAL_GARLANDS_FILES.orm}`,
        };
  const texLoader = new THREE.TextureLoader();
  const [gltf, albedo, normal, orm] = await Promise.all([
    new GLTFLoader().loadAsync(urls.model),
    loadMap(texLoader, urls.albedo, THREE.SRGBColorSpace),
    loadMap(texLoader, urls.normal, THREE.NoColorSpace),
    loadMap(texLoader, urls.orm, THREE.NoColorSpace),
  ]);
  const material = createBurialGarlandsMaterial({ albedo, normal, orm });
  const root = gltf.scene;
  const meshes = mountBurialGarlands(burialGroup, root, material);
  for (const mesh of meshes) {
    mesh.geometry.computeBoundingBox();
    mesh.geometry.computeBoundingSphere();
  }
  const dispose = (): void => {
    burialGroup.remove(root);
    for (const mesh of meshes) {
      mesh.geometry.dispose();
    }
    material.dispose();
    albedo.dispose();
    normal.dispose();
    orm.dispose();
  };
  return { root, meshes, material, dispose };
}
