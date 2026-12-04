// Loader for the corridors kit: the doorway throats between the tomb's rooms and the bronze sconces at the
// ramp's and the key room's wall torches. Built in Blender by pipeline/blender/corridors/build_corridors.py and
// stored whole in public/assets/corridors/corridors_hero.glb (two meshes, two baked map sets inside the file).
// Nothing is fetched from another host; nothing here needs bpy.
//
// - The .glb is authored in the coordinates of world/layout.json: it is added at the origin with no offset.
// - It is a look only. Walking, doors and puzzle triggers come from world/layout.json through
//   src/scenes/colliders.ts and the simulation, and none of them reads these meshes or the mesh hidden here.
// - Nothing glows: emissive is forced to zero.

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { syncStandInFlags } from '../../parts/register';

export const CORRIDORS_BASE_URL = '/assets/corridors';
export const CORRIDORS_GLB = 'corridors_hero.glb';

/** The order's budget for the kit. */
export const CORRIDORS_BUDGET = {
  trianglesMax: 25_000,
  drawCallsMax: 4,
  bytesMax: 12 * 1024 * 1024,
} as const;

/**
 * The staging meshes in code that the kit stands in for.
 * `ramp_foot_wall` (src/world/ramp/geometry.ts) is the three plain boxes of the wall at the foot of the ramp.
 * The other throats are faces of each room's merged wall mesh and cannot be hidden alone: the kit lines them
 * a few centimetres inside the opening instead, and those wall meshes stay as they are.
 */
export const CORRIDORS_STAGING_MESH_NAMES: readonly string[] = ['ramp_foot_wall'];

export interface CorridorsPortalDef {
  readonly id: number;
  readonly name: string;
  readonly opening: string;
  readonly axis: 'x' | 'z';
  readonly centre: readonly [number, number, number];
  readonly width: number;
  readonly height: number;
  readonly from: number;
  readonly to: number;
}

export interface CorridorsManifest {
  readonly unit: 'corridors';
  readonly file: { readonly name: string; readonly bytes: number; readonly sha256: string };
  readonly meshes: readonly { readonly name: string; readonly triangles: number; readonly surface_m2: number; readonly map_px: number }[];
  readonly triangles_total: number;
  readonly draw_calls: number;
  readonly emissive: number;
  readonly portals: readonly CorridorsPortalDef[];
  readonly sconces: readonly { readonly fire: string; readonly unit: string; readonly p: readonly [number, number, number] }[];
}

/** Whether the manifest's totals stay inside the order's budget. */
export function corridorsWithinBudget(manifest: CorridorsManifest): boolean {
  return (
    manifest.triangles_total <= CORRIDORS_BUDGET.trianglesMax &&
    manifest.draw_calls <= CORRIDORS_BUDGET.drawCallsMax &&
    manifest.file.bytes <= CORRIDORS_BUDGET.bytesMax &&
    manifest.emissive === 0
  );
}

/** Hides the staging the kit stands in for, anywhere under `root`. Nothing is deleted. Returns the names it hid. */
export function hideCorridorsStaging(root: THREE.Object3D): string[] {
  const hidden: string[] = [];
  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh && CORRIDORS_STAGING_MESH_NAMES.includes(obj.name)) {
      obj.visible = false;
      obj.userData.hiddenBy = 'corridors';
      hidden.push(obj.name);
    }
  });
  return hidden;
}

export interface LoadedCorridors {
  /** The kit, in world coordinates (position 0, 0, 0). */
  readonly group: THREE.Group;
  readonly triangles: number;
  readonly drawCalls: number;
  readonly materials: readonly THREE.MeshStandardMaterial[];
  readonly dispose: () => void;
}

export interface LoadCorridorsOptions {
  readonly baseUrl?: string;
}

export async function loadCorridors(options: LoadCorridorsOptions = {}): Promise<LoadedCorridors> {
  const base = options.baseUrl ?? CORRIDORS_BASE_URL;
  const gltf = await new GLTFLoader().loadAsync(`${base}/${CORRIDORS_GLB}`);

  const group = new THREE.Group();
  group.name = 'corridors_built';
  group.userData = { blenderAsset: true, builtBy: 'blender', unit: 'corridors', state: 'in work' };

  const materials: THREE.MeshStandardMaterial[] = [];
  const textures = new Set<THREE.Texture>();
  const geometries: THREE.BufferGeometry[] = [];
  let triangles = 0;
  let drawCalls = 0;

  const meshes: THREE.Mesh[] = [];
  gltf.scene.updateMatrixWorld(true);
  gltf.scene.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) meshes.push(o as THREE.Mesh);
  });
  for (const m of meshes) {
    m.geometry.applyMatrix4(m.matrixWorld);
    m.position.set(0, 0, 0);
    m.quaternion.identity();
    m.scale.set(1, 1, 1);
    m.updateMatrix();
    const mat = m.material as THREE.MeshStandardMaterial;
    mat.emissive = new THREE.Color(0, 0, 0);
    mat.emissiveIntensity = 0;
    mat.emissiveMap = null;
    // The ORM sheet carries occlusion in red: use it where the file did not already name it.
    if (!mat.aoMap && mat.roughnessMap) mat.aoMap = mat.roughnessMap;
    for (const t of [mat.map, mat.normalMap, mat.roughnessMap, mat.metalnessMap, mat.aoMap]) {
      if (t) {
        t.anisotropy = 8;
        textures.add(t);
      }
    }
    mat.needsUpdate = true;
    m.castShadow = true;
    m.receiveShadow = true;
    m.userData = { ...group.userData, kind: 'wall', mesh: m.name };
    materials.push(mat);
    geometries.push(m.geometry);
    const idx = m.geometry.getIndex();
    triangles += (idx ? idx.count : m.geometry.getAttribute('position').count) / 3;
    drawCalls += 1;
    group.add(m);
  }
  syncStandInFlags(group);

  return {
    group,
    triangles,
    drawCalls,
    materials,
    dispose: () => {
      for (const g of geometries) g.dispose();
      for (const t of textures) t.dispose();
      for (const m of materials) m.dispose();
      group.removeFromParent();
    },
  };
}
