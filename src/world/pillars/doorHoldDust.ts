// The dust that falls from a lintel while a door waits for the next rooms to download, as a made card and a
// baked map (part `pillars.door-hold-dust`).
//
// The cue is the scene's (src/scenes/blockoutCore.ts, `updateDoorHoldCue`): after 0.3 s of a hold it shows one
// line of words and 28 grains falling in the doorway. The grains were 28 points made in code with no part row, so
// they were counted as a stand-in whenever a door held (measured at the Hall of Pillars' far door while the
// bridge's section loads; the same grains fall at the other four doors).
//
// Now ONE card comes from door_hold_dust_card.glb and its round falloff from door_hold_dust.png, both written by
// the Entry Ramp's script (pipeline/ramp/build_dust_motes.py --out-dir public/assets/shared/door_hold
// --name door_hold_dust --radius 0.0114583, King 7), and read with the Entry Ramp's reader
// (../ramp/dustMoteCard.ts), used as it stands. The scene still works out where each grain is, every frame; this
// file only draws the made card at those places. Where the two files have not loaded, the points made in code
// stand, still counted as a stand-in, and in live play the files are asked for again (./quietReAsk.ts).

import * as THREE from 'three';
import { MADE_MOTE_CORE_GAIN, adoptMadeMoteCard, loadMadeMoteCard, type MadeMoteCard } from '../ramp/dustMoteCard';
import { quietReAsk } from './quietReAsk';

export const DOOR_HOLD_DUST_PART_ID = 'pillars.door-hold-dust';
export const DOOR_HOLD_DUST_CARD_NODE = 'door_hold_dust_card';
export const DOOR_HOLD_DUST_CARD_GLB_URL = '/assets/shared/door_hold/door_hold_dust_card.glb';
export const DOOR_HOLD_DUST_MAP_URL = '/assets/shared/door_hold/door_hold_dust.png';
export const DOOR_HOLD_DUST_MADE_NAME = 'door_hold_lintel_dust_made';
/** The grains of one cue (the scene's count). */
export const DOOR_HOLD_DUST_COUNT = 28;
/** The colour and the thickness the points made in code carried (src/scenes/blockoutCore.ts). */
export const DOOR_HOLD_DUST_COLOUR = 0xd8bd8a;
export const DOOR_HOLD_DUST_OPACITY = 0.78;
/** The card's side in metres: the number the points carried as their size. */
export const DOOR_HOLD_DUST_CARD_SIDE_M = 0.055;

export interface DoorHoldDustMade {
  /** The made grains: one instanced mesh, hidden until a cue shows. */
  readonly mesh: THREE.InstancedMesh;
  /** Draws the grains at `positions` (x, y, z for each grain, as the scene worked them out this frame). */
  show(positions: ArrayLike<number>): void;
  hide(): void;
  readonly disposables: readonly { dispose(): void }[];
}

/**
 * The made grains from a loaded card and map. The brightest point of a grain is the colour the points had: the
 * map stores brightness over the reader's core gain, and the reader raises the colour by that gain once.
 */
export function buildDoorHoldDustMade(made: MadeMoteCard): DoorHoldDustMade {
  const material = new THREE.MeshBasicMaterial({
    color: DOOR_HOLD_DUST_COLOUR,
    transparent: true,
    opacity: DOOR_HOLD_DUST_OPACITY,
    depthWrite: false,
  });
  material.color.multiplyScalar(1 / MADE_MOTE_CORE_GAIN);
  // The instanced mesh starts on a card of its own that the reader swaps for the made one and disposes.
  const mesh = new THREE.InstancedMesh(new THREE.BufferGeometry(), material, DOOR_HOLD_DUST_COUNT);
  adoptMadeMoteCard(mesh, made, DOOR_HOLD_DUST_PART_ID);
  mesh.name = DOOR_HOLD_DUST_MADE_NAME;
  mesh.userData = { ...mesh.userData, unit: 'pillars' };
  mesh.frustumCulled = false;
  mesh.visible = false;
  const place = new THREE.Matrix4();
  return {
    mesh,
    show(positions: ArrayLike<number>): void {
      const n = Math.min(DOOR_HOLD_DUST_COUNT, Math.floor(positions.length / 3));
      for (let i = 0; i < n; i += 1) {
        place.makeTranslation(positions[i * 3], positions[i * 3 + 1], positions[i * 3 + 2]);
        mesh.setMatrixAt(i, place);
      }
      mesh.count = n;
      mesh.instanceMatrix.needsUpdate = true;
      mesh.visible = true;
    },
    hide(): void {
      mesh.visible = false;
    },
    disposables: [made.geometry, made.map, material],
  };
}

/**
 * Loads the made card and its map and hands the made grains to `onMade`, once. If either file fails to load,
 * nothing is handed over (the points made in code stand) and, in live play, the files are asked for again with
 * the section rule's waits until they load or the scene is gone. Without a window (tests) nothing is asked for.
 */
export function loadDoorHoldDustMade(onMade: (made: DoorHoldDustMade) => void, gone: () => boolean): void {
  if (typeof window === 'undefined') return;
  const once = async (): Promise<boolean> => {
    let card: MadeMoteCard;
    try {
      card = await loadMadeMoteCard(DOOR_HOLD_DUST_CARD_GLB_URL, DOOR_HOLD_DUST_MAP_URL, DOOR_HOLD_DUST_CARD_NODE);
    } catch {
      return false;
    }
    if (gone()) {
      card.geometry.dispose();
      card.map.dispose();
      return true;
    }
    onMade(buildDoorHoldDustMade(card));
    return true;
  };
  void once().then((ok) => {
    if (!ok) quietReAsk(once, gone);
  });
}
