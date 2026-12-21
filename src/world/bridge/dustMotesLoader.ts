// The Blade Bridge's hanging dust motes, as a made card and a baked map (part `bridge.dust-motes`, Ruling 538mi
// item 5). Until this ruling one mote was a card made in code (a THREE.PlaneGeometry, ./geometry.ts) and its
// round falloff was worked out in the bridge's own mote shader (./materials.ts, `dustMote`). Now the card comes
// from bridge_dust_mote_card.glb and the falloff from bridge_dust_mote.png, both written by
// pipeline/bridge/build_dust_motes.py with the same numbers.
//
// The file holds ONE card. The bridge draws it many times with its own instanced mesh, seeds and motion
// (./geometry.ts, ./index.ts). The card and map are read with the Entry Ramp's reader (../ramp/dustMoteCard.ts,
// King 7), used as it stands. The bridge keeps its own way of putting them on, because its motes fade as they
// come near the eye (1.6 m to 4.4 m): that depends on where the eye is, so it stays in the shader.

import * as THREE from 'three';
import { loadMadeMoteCard, type MadeMoteCard } from '../ramp/dustMoteCard';

export const BRIDGE_DUST_MOTES_PART_ID = 'bridge.dust-motes';
export const BRIDGE_DUST_MOTE_CARD_NODE = 'bridge_dust_mote_card';
export const BRIDGE_DUST_MOTE_CARD_GLB_URL = '/assets/bridge_keyroom/bridge_dust_mote_card.glb';
export const BRIDGE_DUST_MOTE_MAP_URL = '/assets/bridge_keyroom/bridge_dust_mote.png';
/** The map stores a mote's brightness over this (the brightest the bridge's shader made its core: 0.86 + 0.18). */
export const BRIDGE_MOTE_CORE_GAIN = 1.04;
/** A mote nearer the eye than the first fades out; from the second on it is whole (metres, as ./materials.ts). */
export const BRIDGE_MOTE_NEAR_FADE_M: readonly [number, number] = [1.6, 4.4];
const BRIDGE_MADE_MOTE_KEY = 'bridge_made_mote_card_v1';

export interface LoadedBridgeDustMotes {
  readonly disposables: readonly { dispose(): void }[];
}

/**
 * Puts the made card and its baked map on the bridge's motes and names their part row.
 * The material is the one ./materials.ts made (`dustMote`, a softened MeshBasicMaterial). The card still faces
 * the eye and still fades near it; the round falloff and the core now come from the map, so the shader works
 * neither out. The colour is raised by the core gain once, however often this is called.
 */
export function adoptBridgeDustMoteMade(motes: THREE.InstancedMesh, made: MadeMoteCard): void {
  const material = motes.material as THREE.MeshBasicMaterial;
  motes.geometry = made.geometry;
  if (material.userData.madeMote !== true) {
    material.color.multiplyScalar(BRIDGE_MOTE_CORE_GAIN);
    material.userData.madeMote = true;
  }
  material.map = made.map;
  material.onBeforeCompile = (shader): void => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vBridgeMoteProx;')
      .replace(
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
        vBridgeMoteProx = smoothstep(${BRIDGE_MOTE_NEAR_FADE_M[0].toFixed(1)}, ${BRIDGE_MOTE_NEAR_FADE_M[1].toFixed(1)}, -mvPosition.z);
        `,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vBridgeMoteProx;')
      .replace(
        '#include <map_fragment>',
        /* glsl */ `
        #include <map_fragment>
        diffuseColor.a *= vBridgeMoteProx;
        `,
      );
  };
  material.customProgramCacheKey = (): string => BRIDGE_MADE_MOTE_KEY;
  material.needsUpdate = true;
  motes.userData = { ...motes.userData, partId: BRIDGE_DUST_MOTES_PART_ID };
}

/**
 * Loads the bridge's made card and its map and puts them on the motes. If either file fails to load, nothing is
 * changed and null comes back: the card made in code stands, and stays counted as a stand-in.
 */
export async function loadBridgeDustMotesAsset(
  motes: THREE.InstancedMesh,
  isDisposed: () => boolean,
): Promise<LoadedBridgeDustMotes | null> {
  let made: MadeMoteCard;
  try {
    made = await loadMadeMoteCard(BRIDGE_DUST_MOTE_CARD_GLB_URL, BRIDGE_DUST_MOTE_MAP_URL, BRIDGE_DUST_MOTE_CARD_NODE);
  } catch {
    return null;
  }
  if (isDisposed()) {
    made.geometry.dispose();
    made.map.dispose();
    return null;
  }
  adoptBridgeDustMoteMade(motes, made);
  return { disposables: [made.geometry, made.map] };
}
