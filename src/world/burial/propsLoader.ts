// Runtime loader for the remaining Area 8 (Burial Chamber) props built in Blender 4.5.17:
// sarcophagus foot lock, 4 canopic jars, 7 treasure chests, 18 amphorae/bowls, and 3 oil basins.
// Reads public/assets/burial/props/burial_props.glb (no bpy, no build-time code).

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export const BURIAL_PROPS_BASE_URL = '/assets/burial/props';
export const BURIAL_PROPS_MODEL = 'burial_props.glb';
export const BURIAL_PROPS_MANIFEST = 'manifest.json';
export const BURIAL_PROPS_LOADED_NAME = 'burial_props_loaded';

export const BURIAL_PROPS_BUDGET = {
  maxTriangles: 15_000,
  maxBytes: 512 * 1024,
} as const;

/** All 6 procedural staging meshes in src/world/burial/geometry.ts replaced by burial_props.glb. */
export const BURIAL_PROPS_REPLACES: readonly string[] = [
  'burial_sarcophagus_lock',
  'burial_canopic_jars_alabaster',
  'burial_canopic_gold_accents',
  'burial_chests_wood',
  'burial_treasure_bronze',
  'burial_oil_basins',
];

export interface BurialPropsManifest {
  readonly unit: string;
  readonly areaId: string;
  readonly model: string;
  readonly triangles: number;
  readonly bytes: number;
  readonly sha256: string;
  readonly replacesStandIns: readonly string[];
}

export interface LoadedBurialProps {
  readonly root: THREE.Object3D;
  readonly meshes: readonly THREE.Mesh[];
  readonly dispose: () => void;
}

/** Validates manifest budgets and required stand-in coverage; returns [] when all checks hold. */
export function checkBurialPropsManifest(manifest: BurialPropsManifest): string[] {
  const problems: string[] = [];
  if (manifest.unit !== 'burial' || manifest.areaId !== '8') {
    problems.push(`unexpected unit/areaId: ${manifest.unit}/${manifest.areaId}`);
  }
  if (manifest.model !== BURIAL_PROPS_MODEL) {
    problems.push(`unexpected model: ${manifest.model}`);
  }
  if (manifest.triangles <= 0 || manifest.triangles > BURIAL_PROPS_BUDGET.maxTriangles) {
    problems.push(`triangles ${manifest.triangles} out of (0, ${BURIAL_PROPS_BUDGET.maxTriangles}]`);
  }
  if (manifest.bytes <= 0 || manifest.bytes > BURIAL_PROPS_BUDGET.maxBytes) {
    problems.push(`bytes ${manifest.bytes} out of (0, ${BURIAL_PROPS_BUDGET.maxBytes}]`);
  }
  for (const name of BURIAL_PROPS_REPLACES) {
    if (!manifest.replacesStandIns.includes(name)) {
      problems.push(`manifest missing replaced stand-in ${name}`);
    }
  }
  return problems;
}

/** Mounts the Blender props root into the burial group and hides all 6 procedural stand-in meshes. */
export function mountBurialProps(burialGroup: THREE.Object3D, model: THREE.Object3D): THREE.Mesh[] {
  for (const name of BURIAL_PROPS_REPLACES) {
    const standIn = burialGroup.getObjectByName(name);
    if (standIn) {
      standIn.visible = false;
    }
  }
  const meshes: THREE.Mesh[] = [];
  model.traverse((node) => {
    const mesh = node as THREE.Mesh;
    if (mesh.isMesh) {
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      meshes.push(mesh);
    }
  });
  model.name = BURIAL_PROPS_LOADED_NAME;
  model.position.set(0, 0, 0);
  model.userData = {
    ...model.userData,
    unit: 'burial',
    areaId: '8',
    isStandIn: false,
    standin: false,
    kind: 'props',
  };
  burialGroup.add(model);
  return meshes;
}

/** Loads burial_props.glb in the browser and mounts it in the burial unit's group. */
export async function loadBurialProps(
  burialGroup: THREE.Object3D,
  options: { readonly baseUrl?: string } = {},
): Promise<LoadedBurialProps> {
  const baseUrl = options.baseUrl ?? BURIAL_PROPS_BASE_URL;
  const gltf = await new GLTFLoader().loadAsync(`${baseUrl}/${BURIAL_PROPS_MODEL}`);
  const root = gltf.scene;
  const meshes = mountBurialProps(burialGroup, root);
  for (const mesh of meshes) {
    mesh.geometry.computeBoundingBox();
    mesh.geometry.computeBoundingSphere();
  }
  const dispose = (): void => {
    burialGroup.remove(root);
    for (const mesh of meshes) {
      mesh.geometry.dispose();
      if (Array.isArray(mesh.material)) {
        for (const mat of mesh.material) mat.dispose();
      } else {
        mesh.material.dispose();
      }
    }
  };
  return { root, meshes, dispose };
}
