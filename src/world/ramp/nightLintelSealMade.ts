// The Entry Ramp's night seal over the bottom doorway, as made files (part `ramp.night-lintel-seal`, lead order
// 538mx). Until this order `loadRampArchitecture()` in ./loader.ts drew the strip and its colour in code. Now both
// come from pipeline/ramp/build_night_lintel_seal.py: the strip in ramp_night_lintel_seal.glb, its colour in
// ramp_night_lintel_seal.png. Same place, same size, same colour; the loader still shows it in the night escape only.

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export const RAMP_NIGHT_LINTEL_SEAL_PART_ID = 'ramp.night-lintel-seal';
export const RAMP_NIGHT_LINTEL_SEAL_NODE = 'ramp_night_lintel_seal';
export const RAMP_NIGHT_LINTEL_SEAL_GLB_URL = '/assets/ramp/ramp_night_lintel_seal.glb';
export const RAMP_NIGHT_LINTEL_SEAL_MAP_URL = '/assets/ramp/ramp_night_lintel_seal.png';

/** Where the strip stands in the ramp's own space: between the bottom doorway's lintel and the sloped ceiling. */
export const RAMP_NIGHT_LINTEL_SEAL_PLACE: readonly [number, number, number] = [0, 0.72, -27.48];

export interface RampNightLintelSealMade {
  readonly geometry: THREE.BufferGeometry;
  readonly map: THREE.Texture;
}

export interface MountedRampNightLintelSeal {
  readonly mesh: THREE.Mesh;
  readonly material: THREE.MeshBasicMaterial;
  dispose(): void;
}

/**
 * Takes the strip out of the loaded file: the one mesh named `ramp_night_lintel_seal`, with its points and UVs.
 * The name is read as the file gives it (`userData.name`): the GLTF loader hands out each name once, so when the
 * file's scene carries the same name the mesh itself comes back as `ramp_night_lintel_seal_1`.
 */
export function rampNightLintelSealGeometryFrom(scene: THREE.Object3D): THREE.BufferGeometry {
  let found: THREE.Mesh | null = null;
  scene.traverse((o) => {
    const m = o as THREE.Mesh;
    if (
      m.isMesh &&
      (m.userData?.name === RAMP_NIGHT_LINTEL_SEAL_NODE || m.name === RAMP_NIGHT_LINTEL_SEAL_NODE) &&
      !found
    ) {
      found = m;
    }
  });
  const mesh = found as THREE.Mesh | null;
  if (!mesh) throw new Error(`ramp night seal: no mesh named ${RAMP_NIGHT_LINTEL_SEAL_NODE} in the file`);
  const geometry = mesh.geometry;
  if (!geometry.getAttribute('position') || !geometry.getAttribute('uv')) {
    throw new Error('ramp night seal: the made strip carries no points or no UVs');
  }
  // The file's own material is not used; the seal's unlit material below draws the strip.
  for (const mat of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) mat?.dispose();
  return geometry;
}

/** The map is a colour (sRGB). One flat colour: nearest texel, no smaller copies. */
export function prepareRampNightLintelSealMap(map: THREE.Texture): THREE.Texture {
  map.colorSpace = THREE.SRGBColorSpace;
  map.flipY = false;
  map.wrapS = THREE.ClampToEdgeWrapping;
  map.wrapT = THREE.ClampToEdgeWrapping;
  map.magFilter = THREE.NearestFilter;
  map.minFilter = THREE.NearestFilter;
  map.generateMipmaps = false;
  map.needsUpdate = true;
  return map;
}

/** Loads the made strip and its map. `baseUrl` is given only when the ramp is loaded from another folder. */
export async function loadRampNightLintelSealMade(baseUrl?: string): Promise<RampNightLintelSealMade> {
  const glbUrl = baseUrl ? `${baseUrl}/ramp_night_lintel_seal.glb` : RAMP_NIGHT_LINTEL_SEAL_GLB_URL;
  const mapUrl = baseUrl ? `${baseUrl}/ramp_night_lintel_seal.png` : RAMP_NIGHT_LINTEL_SEAL_MAP_URL;
  const [gltf, map] = await Promise.all([
    new GLTFLoader().loadAsync(glbUrl),
    new THREE.TextureLoader().loadAsync(mapUrl),
  ]);
  return { geometry: rampNightLintelSealGeometryFrom(gltf.scene), map: prepareRampNightLintelSealMap(map) };
}

/**
 * Makes the seal's mesh from the made strip and the made map: unlit, one-sided, outside the fog, hidden until the
 * loader's `setLight` shows it (night escape only), and named for its part row.
 */
export function mountRampNightLintelSeal(made: RampNightLintelSealMade): MountedRampNightLintelSeal {
  const material = new THREE.MeshBasicMaterial({
    name: 'ramp_night_lintel_seal_mat',
    map: made.map,
    side: THREE.FrontSide,
    fog: false,
  });
  const mesh = new THREE.Mesh(made.geometry, material);
  mesh.name = RAMP_NIGHT_LINTEL_SEAL_NODE;
  mesh.position.set(...RAMP_NIGHT_LINTEL_SEAL_PLACE);
  mesh.visible = false;
  mesh.userData = { unit: 'ramp', areaId: '3', baked: true, partId: RAMP_NIGHT_LINTEL_SEAL_PART_ID };
  return {
    mesh,
    material,
    dispose(): void {
      made.geometry.dispose();
      made.map.dispose();
      material.dispose();
    },
  };
}
