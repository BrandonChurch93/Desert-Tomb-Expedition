// Small scorpions of the Hall of Pillars (area 4) and the Blade Bridge (area 5): when they scatter.
// The walk state table has them "scatter away from walker's light" in both rooms. A scorpion runs for its dark
// place once the walker's burning torch is within reach of it in the same room, or once the room's own fire burns.
// The run itself is Treasury's: computeSmallCreaturePose (src/world/treasury/spec.ts). No three.js in this file.

import type { MechanismState } from '../../scenes/mechanisms';
import { BRIDGE_SMALL_SCORPIONS } from '../bridge/spec';
import { PILLARS_SMALL_SCORPIONS } from '../pillars/spec';
import type { SmallCreatureSpec } from '../treasury/spec';

/** How near, on the floor plan, the walker's burning torch must come to a small scorpion for it to run. */
export const SMALL_SCORPION_LIGHT_REACH_M = 3.5;

/** Where the walker's light is on the floor plan, or null when the torch does not burn. */
export interface WalkerLight {
  readonly areaId: string;
  readonly x: number;
  readonly z: number;
}

/** The walker's light: the torch burns and is in a hand or rides on the body. A torch left lying is not it. */
export function carriedTorchLight(
  torch: { readonly lit: boolean; readonly location: string },
  areaId: string,
  walkerX: number,
  walkerZ: number,
): WalkerLight | null {
  const carried = torch.location === 'main_hand' || torch.location === 'other_hand' || torch.location === 'rides_at';
  return torch.lit && carried ? { areaId, x: walkerX, z: walkerZ } : null;
}

/** Marks every scorpion of `specs` within reach of the light as scattered. Returns how many ran on this call. */
export function scatterNearLight(
  scattered: boolean[],
  specs: readonly SmallCreatureSpec[],
  lightX: number,
  lightZ: number,
  reachM: number = SMALL_SCORPION_LIGHT_REACH_M,
): number {
  let ran = 0;
  for (let i = 0; i < specs.length; i++) {
    if (scattered[i]) continue;
    const home = specs[i]!.homePos;
    if (Math.hypot(home[0] - lightX, home[2] - lightZ) <= reachM) {
      scattered[i] = true;
      ran += 1;
    }
  }
  return ran;
}

/** Which bridge scorpions sit on the far ledge (lit by the two far fire bowls); the others sit on the near ledge. */
function onFarLedge(spec: SmallCreatureSpec): boolean {
  return spec.homePos[2] < -60;
}

/** The hall is 25 m long from z -28 (entry) to z -53; the trough fire runs its length as its progress goes 0 to 1. */
const HALL_ENTRY_Z = -28;
const HALL_LENGTH_M = 25;

/** True once the trough fire, racing from the entry end, has come level with this hall scorpion. */
function troughFireReached(m: MechanismState, spec: SmallCreatureSpec): boolean {
  if (!m.pillarsOilLit) return false;
  const along = Math.min(1, Math.max(0, (HALL_ENTRY_Z - spec.homePos[2]) / HALL_LENGTH_M));
  return m.pillarsOilFireProgress >= along;
}

/** True once the bridge room's own fire burns by this scorpion: the basin on the near ledge, the bowls on the far. */
function bridgeFireReached(m: MechanismState, spec: SmallCreatureSpec): boolean {
  return onFarLedge(spec) ? m.bridgeFarBowlsLit : m.bridgeOilBasinLit;
}

/**
 * One tick of the small scorpions of areas 4 and 5. Once scattered a scorpion stays in its dark place: no set-back
 * and no escape state brings it back.
 */
export function stepSmallScorpions(m: MechanismState, light: WalkerLight | null): void {
  for (let i = 0; i < PILLARS_SMALL_SCORPIONS.length; i++) {
    if (troughFireReached(m, PILLARS_SMALL_SCORPIONS[i]!)) m.pillarsSmallScorpionsScattered[i] = true;
  }
  for (let i = 0; i < BRIDGE_SMALL_SCORPIONS.length; i++) {
    if (bridgeFireReached(m, BRIDGE_SMALL_SCORPIONS[i]!)) m.bridgeSmallScorpionsScattered[i] = true;
  }
  if (!light) return;
  if (light.areaId === '4') scatterNearLight(m.pillarsSmallScorpionsScattered, PILLARS_SMALL_SCORPIONS, light.x, light.z);
  if (light.areaId === '5') scatterNearLight(m.bridgeSmallScorpionsScattered, BRIDGE_SMALL_SCORPIONS, light.x, light.z);
}

/**
 * What the hall draws: scattered by the walker's light, or reached by the trough fire (so a view staged with the
 * fires lit and no tick run shows no scorpion out on the floor).
 */
export function pillarsSmallScorpionsScattered(m: MechanismState): boolean[] {
  return PILLARS_SMALL_SCORPIONS.map(
    (spec, i) => m.pillarsSmallScorpionsScattered[i] === true || troughFireReached(m, spec),
  );
}

/** What the bridge room draws: as the hall, with the basin for the near ledge and the bowls for the far ledge. */
export function bridgeSmallScorpionsScattered(m: MechanismState): boolean[] {
  return BRIDGE_SMALL_SCORPIONS.map(
    (spec, i) => m.bridgeSmallScorpionsScattered[i] === true || bridgeFireReached(m, spec),
  );
}
