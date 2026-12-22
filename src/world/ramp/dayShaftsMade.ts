// The Entry Ramp's shafts of daylight in the air, as made files (part `ramp.daylight-shafts`, Ruling 538mi item 5).
// Until this ruling `createRampDayShafts()` in ./loader.ts drew the three sheets and their map in code. Now both
// come from pipeline/ramp/build_day_shafts.py: the sheets in ramp_day_shafts.glb, the map in ramp_day_shaft.png.
// Same shape, same numbers; the loader keeps the material, the fade with distance and the daylight strength.

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export const RAMP_DAY_SHAFTS_PART_ID = 'ramp.daylight-shafts';
export const RAMP_DAY_SHAFTS_NODE = 'ramp_day_shafts_baked';
export const RAMP_DAY_SHAFTS_GLB_URL = '/assets/ramp/ramp_day_shafts.glb';
export const RAMP_DAY_SHAFTS_MAP_URL = '/assets/ramp/ramp_day_shaft.png';

export interface RampDayShaftsMade {
  readonly geometry: THREE.BufferGeometry;
  readonly map: THREE.Texture;
}

/**
 * Takes the sheets out of the loaded file: the one mesh named `ramp_day_shafts_baked`, with its points and UVs.
 * The name is read as the file gives it (`userData.name`): the GLTF loader hands out each name once, so when the
 * file's scene carries the same name the mesh itself comes back as `ramp_day_shafts_baked_1`.
 */
export function rampDayShaftsGeometryFrom(scene: THREE.Object3D): THREE.BufferGeometry {
  let found: THREE.Mesh | null = null;
  scene.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh && (m.userData?.name === RAMP_DAY_SHAFTS_NODE || m.name === RAMP_DAY_SHAFTS_NODE) && !found) found = m;
  });
  const mesh = found as THREE.Mesh | null;
  if (!mesh) throw new Error(`ramp day shafts: no mesh named ${RAMP_DAY_SHAFTS_NODE} in the file`);
  const geometry = mesh.geometry;
  if (!geometry.getAttribute('position') || !geometry.getAttribute('uv')) {
    throw new Error('ramp day shafts: the made sheets carry no points or no UVs');
  }
  // The file's own material is not used; the loader's additive shaft material draws the sheets.
  for (const mat of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) mat?.dispose();
  return geometry;
}

/** The map holds plain numbers (how bright, how warm), not colours: no colour space, no smaller copies. */
export function prepareRampDayShaftMap(map: THREE.Texture): THREE.Texture {
  map.colorSpace = THREE.NoColorSpace;
  map.flipY = false;
  map.wrapS = THREE.ClampToEdgeWrapping;
  map.wrapT = THREE.ClampToEdgeWrapping;
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearFilter;
  map.generateMipmaps = false;
  map.needsUpdate = true;
  return map;
}

/** Loads the made sheets and their map. `baseUrl` is given only when the ramp is loaded from another folder. */
export async function loadRampDayShaftsMade(baseUrl?: string): Promise<RampDayShaftsMade> {
  const glbUrl = baseUrl ? `${baseUrl}/ramp_day_shafts.glb` : RAMP_DAY_SHAFTS_GLB_URL;
  const mapUrl = baseUrl ? `${baseUrl}/ramp_day_shaft.png` : RAMP_DAY_SHAFTS_MAP_URL;
  const [gltf, map] = await Promise.all([
    new GLTFLoader().loadAsync(glbUrl),
    new THREE.TextureLoader().loadAsync(mapUrl),
  ]);
  return { geometry: rampDayShaftsGeometryFrom(gltf.scene), map: prepareRampDayShaftMap(map) };
}

/** Puts the made sheets and the made map on the shafts' mesh and names its part row. */
export function adoptRampDayShaftsMade(
  mesh: THREE.Mesh,
  material: THREE.MeshBasicMaterial,
  made: RampDayShaftsMade,
): void {
  const before = mesh.geometry;
  mesh.geometry = made.geometry;
  if (before !== made.geometry) before.dispose();
  material.map = made.map;
  material.needsUpdate = true;
  mesh.userData = { ...mesh.userData, partId: RAMP_DAY_SHAFTS_PART_ID };
}
