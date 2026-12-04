// Shared soft fire for the tomb rooms: the plume shader first written for the hall of pillars' oil troughs
// (src/world/pillars/softFx.ts), plus the sizes and colours a single torch, sconce or brazier flame needs.
// Pure function of (time, place): no film, no texture and no cone.

import * as THREE from 'three';
import { createPlumeCardGeometry, createPlumeMaterial } from '../pillars/softFx';

export { createPlumeCardGeometry, createPlumeMaterial, createShaftMaterial } from '../pillars/softFx';
export type { PlumeOptions, ShaftOptions } from '../pillars/softFx';

export interface TorchPlumeMaterials {
  readonly flameCore: THREE.ShaderMaterial;
  readonly flameOuter: THREE.ShaderMaterial;
}

/** How much wider than the old flame's foot the card is: the plume only fills the card's middle. */
export const TORCH_PLUME_WIDTH = 4.4;
/** How much taller than the old flame the card is: the plume's crest stands at about two thirds of the card. */
export const TORCH_PLUME_HEIGHT = 1.55;

/** A hot pale core inside a wider amber body, for one small fire (wall torch, sconce, brazier bowl). */
export function createTorchPlumeMaterials(prefix: string): TorchPlumeMaterials {
  return {
    flameCore: createPlumeMaterial({
      name: `${prefix}_flame_core`,
      core: 0xfff0c4,
      mid: 0xffb040,
      tip: 0xff6a12,
      opacity: 0.9,
      tongues: 1.0,
    }),
    flameOuter: createPlumeMaterial({
      name: `${prefix}_flame_outer`,
      core: 0xffa032,
      mid: 0xf2590c,
      tip: 0x8a1c02,
      opacity: 0.75,
      tongues: 1.5,
    }),
  };
}

/**
 * Two crossed upright cards that stand where a flame of the given foot radius and height stood: the foot of the
 * card sits where the old flame's foot sat (half the height below the origin).
 */
export function createTorchPlumeGeometry(radius: number, height: number): THREE.BufferGeometry {
  const width = radius * TORCH_PLUME_WIDTH;
  return createPlumeCardGeometry(width, width, height * TORCH_PLUME_HEIGHT, height * 0.5);
}

/** Moves the fire on: the outer body runs a little out of step with the core. */
export function setTorchPlumeTime(materials: TorchPlumeMaterials, timeS: number): void {
  materials.flameCore.uniforms.uTime.value = timeS;
  materials.flameOuter.uniforms.uTime.value = timeS + 3.7;
}
