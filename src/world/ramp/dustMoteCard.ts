// The Entry Ramp's hanging dust motes, as a made card and a baked map (part `ramp.dust-motes`, Ruling 538mi item 5).
// Until this ruling one mote was a card made in code (a THREE.PlaneGeometry) and its round falloff was worked out
// in the shader of ../shared/softMotes.ts. Now the card comes from ramp_dust_mote_card.glb and the falloff from
// ramp_dust_mote.png, both written by pipeline/ramp/build_dust_motes.py with the same numbers.
//
// The file holds ONE card. The ramp draws it many times with its own instanced mesh, seeds and motion
// (./geometry.ts, ./index.ts): the motes move every tick and their number changes with the tier.
//
// Another room can use `loadMadeMoteCard` and `adoptMadeMoteCard` as they stand, with its own two files (written
// by the same script with --out-dir, --name and --radius) and its own part row id.

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export const RAMP_DUST_MOTES_PART_ID = 'ramp.dust-motes';
export const RAMP_DUST_MOTE_CARD_NODE = 'ramp_dust_mote_card';
export const RAMP_DUST_MOTE_CARD_GLB_URL = '/assets/ramp/ramp_dust_mote_card.glb';
export const RAMP_DUST_MOTE_MAP_URL = '/assets/ramp/ramp_dust_mote.png';
/** The map stores a mote's brightness over this (the brightest the old shader made its core: 1 + 0.6). */
export const MADE_MOTE_CORE_GAIN = 1.6;
const MADE_MOTE_KEY = 'dte_made_mote_card_v1';

export interface MadeMoteCard {
  readonly geometry: THREE.BufferGeometry;
  readonly map: THREE.Texture;
}

/**
 * Takes the card out of a loaded file: the one mesh named `node`, with its points and UVs.
 * The name is read as the file gives it (`userData.name`): the GLTF loader hands out each name once, so when the
 * file's scene carries the same name the mesh itself comes back as `<node>_1`.
 */
export function madeMoteCardFrom(scene: THREE.Object3D, node: string): THREE.BufferGeometry {
  let found: THREE.Mesh | null = null;
  scene.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh && (m.userData?.name === node || m.name === node) && !found) found = m;
  });
  const mesh = found as THREE.Mesh | null;
  if (!mesh) throw new Error(`made dust mote: no mesh named ${node} in the file`);
  const geometry = mesh.geometry;
  if (!geometry.getAttribute('position') || !geometry.getAttribute('uv')) {
    throw new Error(`made dust mote: the card ${node} carries no points or no UVs`);
  }
  // The file's own material is not used; the room's mote material draws the card.
  for (const mat of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) mat?.dispose();
  return geometry;
}

/** The map holds plain numbers (how bright, how thick), not colours: no colour space, no smaller copies. */
export function prepareMadeMoteMap(map: THREE.Texture): THREE.Texture {
  map.colorSpace = THREE.NoColorSpace;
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

/** Loads a made card (the mesh named `node` in the file at `glbUrl`) and its map. */
export async function loadMadeMoteCard(glbUrl: string, mapUrl: string, node: string): Promise<MadeMoteCard> {
  const [gltf, map] = await Promise.all([
    new GLTFLoader().loadAsync(glbUrl),
    new THREE.TextureLoader().loadAsync(mapUrl),
  ]);
  return { geometry: madeMoteCardFrom(gltf.scene, node), map: prepareMadeMoteMap(map) };
}

/** Loads the ramp's made card and its map. */
export function loadRampDustMoteMade(): Promise<MadeMoteCard> {
  return loadMadeMoteCard(RAMP_DUST_MOTE_CARD_GLB_URL, RAMP_DUST_MOTE_MAP_URL, RAMP_DUST_MOTE_CARD_NODE);
}

/**
 * Puts a made card and its baked map on a room's motes and names their part row.
 * The material must be the one ../shared/softMotes.ts softened (a MeshBasicMaterial). The card still faces the
 * eye (the same vertex code as there); the round falloff and the bright core now come from the map, so the
 * shader works neither out. The colour is raised by the core gain once, however often this is called.
 */
export function adoptMadeMoteCard(motes: THREE.InstancedMesh, made: MadeMoteCard, partId: string): void {
  const material = motes.material as THREE.MeshBasicMaterial;
  const before = motes.geometry;
  motes.geometry = made.geometry;
  if (before !== made.geometry) before.dispose();
  if (material.userData.madeMote !== true) {
    material.color.multiplyScalar(MADE_MOTE_CORE_GAIN);
    material.userData.madeMote = true;
  }
  material.map = made.map;
  material.onBeforeCompile = (shader): void => {
    shader.vertexShader = shader.vertexShader.replace(
      '#include <project_vertex>',
      /* glsl */ `
        vec4 moteCentre = vec4(0.0, 0.0, 0.0, 1.0);
        float moteScale = 1.0;
        #ifdef USE_INSTANCING
          moteCentre = instanceMatrix * moteCentre;
          moteScale = length(instanceMatrix[0].xyz);
        #endif
        vec4 mvPosition = modelViewMatrix * moteCentre;
        mvPosition.xy += position.xy * moteScale;
        gl_Position = projectionMatrix * mvPosition;
        `,
    );
  };
  material.customProgramCacheKey = (): string => MADE_MOTE_KEY;
  material.needsUpdate = true;
  motes.userData = { ...motes.userData, partId };
}

/** Puts the ramp's made card and baked map on the ramp's motes (part `ramp.dust-motes`). */
export function adoptRampDustMoteMade(motes: THREE.InstancedMesh, made: MadeMoteCard): void {
  adoptMadeMoteCard(motes, made, RAMP_DUST_MOTES_PART_ID);
}
