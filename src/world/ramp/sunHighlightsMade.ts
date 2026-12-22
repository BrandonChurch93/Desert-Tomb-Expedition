// The Entry Ramp's sunlit patches, as made files (part `ramp.sun-highlights`, Ruling 538mi item 5).
// Until this ruling `createRampDayShafts()` in ./loader.ts drew the five patches (the glow in the ceiling coffer
// under the roof breach, the bounce on the right-hand cornice, the pool and its bright core on the floor round
// the trap stone, the spill in from the tomb door) and their soft round map in code. Now both come from
// pipeline/ramp/build_sun_highlights.py: the patches in ramp_sun_highlights.glb, each point with its colour and
// strength, and the map in ramp_sun_highlight.png. Same shape, same numbers; the loader keeps the material, the
// fade with distance and the daylight strength.

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export const RAMP_SUN_HIGHLIGHTS_PART_ID = 'ramp.sun-highlights';
export const RAMP_SUN_HIGHLIGHTS_NODE = 'ramp_sun_highlights';
export const RAMP_SUN_HIGHLIGHTS_GLB_URL = '/assets/ramp/ramp_sun_highlights.glb';
export const RAMP_SUN_HIGHLIGHTS_MAP_URL = '/assets/ramp/ramp_sun_highlight.png';

export interface RampSunHighlightsMade {
  readonly geometry: THREE.BufferGeometry;
  readonly map: THREE.Texture;
}

/**
 * Takes the patches out of the loaded file: the one mesh named `ramp_sun_highlights`. The name is read as the file
 * gives it (`userData.name`): the GLTF loader hands out each name once, so when the file's scene carries the same
 * name the mesh itself comes back as `ramp_sun_highlights_1`.
 */
export function rampSunHighlightsGeometryFrom(scene: THREE.Object3D): THREE.BufferGeometry {
  let found: THREE.Mesh | null = null;
  scene.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh && (m.userData?.name === RAMP_SUN_HIGHLIGHTS_NODE || m.name === RAMP_SUN_HIGHLIGHTS_NODE) && !found) found = m;
  });
  const mesh = found as THREE.Mesh | null;
  if (!mesh) throw new Error(`ramp sun highlights: no mesh named ${RAMP_SUN_HIGHLIGHTS_NODE} in the file`);
  const geometry = mesh.geometry;
  const color = geometry.getAttribute('color');
  if (!geometry.getAttribute('position') || !geometry.getAttribute('uv') || !color || color.itemSize !== 4) {
    throw new Error('ramp sun highlights: the made patches carry no points, no UVs or no colour with strength');
  }
  // The file's own material is not used; the loader's additive material draws the patches.
  for (const mat of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) mat?.dispose();
  return geometry;
}

/** The map is a colour (sRGB) with the soft round falloff in alpha: no smaller copies, as the code's map had none. */
export function prepareRampSunHighlightMap(map: THREE.Texture): THREE.Texture {
  map.colorSpace = THREE.SRGBColorSpace;
  map.flipY = false;
  map.premultiplyAlpha = false;
  map.wrapS = THREE.ClampToEdgeWrapping;
  map.wrapT = THREE.ClampToEdgeWrapping;
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearFilter;
  map.generateMipmaps = false;
  map.needsUpdate = true;
  return map;
}

/** Loads the made patches and their map. `baseUrl` is given only when the ramp is loaded from another folder. */
export async function loadRampSunHighlightsMade(baseUrl?: string): Promise<RampSunHighlightsMade> {
  const glbUrl = baseUrl ? `${baseUrl}/ramp_sun_highlights.glb` : RAMP_SUN_HIGHLIGHTS_GLB_URL;
  const mapUrl = baseUrl ? `${baseUrl}/ramp_sun_highlight.png` : RAMP_SUN_HIGHLIGHTS_MAP_URL;
  const [gltf, map] = await Promise.all([
    new GLTFLoader().loadAsync(glbUrl),
    new THREE.TextureLoader().loadAsync(mapUrl),
  ]);
  return { geometry: rampSunHighlightsGeometryFrom(gltf.scene), map: prepareRampSunHighlightMap(map) };
}

/** Puts the made patches and the made map on the highlights' mesh and names its part row. */
export function adoptRampSunHighlightsMade(mesh: THREE.Mesh, made: RampSunHighlightsMade): void {
  const material = mesh.material as THREE.MeshBasicMaterial;
  const before = mesh.geometry;
  mesh.geometry = made.geometry;
  if (before !== made.geometry) before.dispose();
  material.map = made.map;
  material.needsUpdate = true;
  mesh.userData = { ...mesh.userData, partId: RAMP_SUN_HIGHLIGHTS_PART_ID };
}
