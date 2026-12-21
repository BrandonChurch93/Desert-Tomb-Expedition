// The Key Room's drifting dust motes, as a made card and a baked map (part `keyroom.dust-motes`, Ruling 538mj
// item 4). Until this ruling one mote was a card made in code (a THREE.PlaneGeometry) with its round falloff
// worked out in the shader of ../shared/softMotes.ts, and the motes had no part row. Now the card comes from
// keyroom_dust_mote_card.glb and the falloff from keyroom_dust_mote.png, both written by King 7's
// pipeline/ramp/build_dust_motes.py (--out-dir public/assets/keyroom --name keyroom_dust_mote --radius 1), and
// they are put on the room's motes by King 7's loader (../ramp/dustMoteCard.ts). No second copy of either.
//
// The file holds ONE card of radius 1. The room draws it many times with its own instanced mesh, seeds and motion
// (./geometry.ts, ./index.ts): the motes move every tick, their number changes with the tier, and each mote's
// size is its instance scale. If the two files fail to load, the card made in code stands (the fallback).

import type * as THREE from 'three';
import { adoptMadeMoteCard, loadMadeMoteCard, type MadeMoteCard } from '../ramp/dustMoteCard';

export const KEYROOM_DUST_MOTES_PART_ID = 'keyroom.dust-motes';
export const KEYROOM_DUST_MOTE_CARD_NODE = 'keyroom_dust_mote_card';
export const KEYROOM_DUST_MOTE_CARD_GLB_URL = '/assets/keyroom/keyroom_dust_mote_card.glb';
export const KEYROOM_DUST_MOTE_MAP_URL = '/assets/keyroom/keyroom_dust_mote.png';
/** The radius the card is made with: `createSoftMoteGeometry(1)` in ./geometry.ts (the instance scale sizes a mote). */
export const KEYROOM_DUST_MOTE_CARD_RADIUS_M = 1;

/** Loads the Key Room's made card and its map. */
export function loadKeyroomDustMoteMade(): Promise<MadeMoteCard> {
  return loadMadeMoteCard(KEYROOM_DUST_MOTE_CARD_GLB_URL, KEYROOM_DUST_MOTE_MAP_URL, KEYROOM_DUST_MOTE_CARD_NODE);
}

/** Puts the made card and baked map on the Key Room's motes and names their part row. */
export function adoptKeyroomDustMoteMade(motes: THREE.InstancedMesh, made: MadeMoteCard): void {
  adoptMadeMoteCard(motes, made, KEYROOM_DUST_MOTES_PART_ID);
  motes.userData = { ...motes.userData, isStandIn: false, standin: false };
}
