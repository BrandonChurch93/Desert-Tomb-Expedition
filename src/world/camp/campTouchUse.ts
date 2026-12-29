// The camp's two uses by touch in a headset session (kit/03-METHOD.md, The hands and the tools: "A use is forgiving:
// it is read by where things end up, not by a precise gesture"). The hand that holds the unlit torch at the oil
// lamp's flame lights it; the hand that holds the pry bar at a shut crate that nothing stands on levers its lid.
// No press: a wearer with the torch in one hand and the bar in the other has both hands shut, and a tracked hand has
// no trigger. The presses (desktop key, a controller's trigger, an empty hand's close) are as they were.
// Pure state and arithmetic: no three.js, no clock, no chance.

import { lightWalkerTorch, type ToolSystemState, type Vec3 } from '../../hands/tools';
import type { HandSlot } from '../../walk/state-table';
import { CAMP_CRATE_LIDS, distanceToCrateBox, type CampCrateFields } from './campCrates';
import { syncCampLampTouchWords, type CampHandKind } from './campLampTouchWords';
import { CAMP_MAP_TABLE, CAMP_OIL_LAMP } from './spec';

const MAP_TABLE_TURN_RAD = (CAMP_MAP_TABLE.turnYDeg * Math.PI) / 180;
const MAP_TABLE_COS = Math.cos(MAP_TABLE_TURN_RAD);
const MAP_TABLE_SIN = Math.sin(MAP_TABLE_TURN_RAD);
const MAP_TABLE_HX = CAMP_MAP_TABLE.size[0] / 2;
const MAP_TABLE_HZ = CAMP_MAP_TABLE.size[2] / 2;

/**
 * Horizontal distance (m) from (x, z) to the camp map table's oriented 2-D footprint,
 * matching its drawnYaw collider (src/scenes/colliders.ts).
 */
export function distanceToCampMapTableXZ(x: number, z: number): number {
  const dx = x - CAMP_MAP_TABLE.centre[0];
  const dz = z - CAMP_MAP_TABLE.centre[2];
  const lx = dx * MAP_TABLE_COS - dz * MAP_TABLE_SIN;
  const lz = dx * MAP_TABLE_SIN + dz * MAP_TABLE_COS;
  const ox = Math.max(0, Math.abs(lx) - MAP_TABLE_HX);
  const oz = Math.max(0, Math.abs(lz) - MAP_TABLE_HZ);
  return Math.hypot(ox, oz);
}

/**
 * Order 211: horizontal reach from any edge of the camp map table so a visitor standing
 * naturally at the front (including front-left, >1.6 m from the far-right oil lamp) or
 * any other side of the map table can light the torch on first press.
 */
export const CAMP_LAMP_TABLE_EDGE_REACH_M = 0.95;

/**
 * From the hand that holds the unlit torch to the lamp's flame, in three dimensions. The torch's own length
 * (0.624 m from grip to head in the model), up to the next 10 mm: its head can be at the flame from that far.
 */
export const CAMP_LAMP_TOUCH_M = 0.65;
/**
 * From the hand that holds the pry bar to a shut crate's box, in three dimensions. The bar's own length
 * (0.456 m in the model), up to the next 10 mm: its tip can be under the lid from that far.
 */
export const CAMP_CRATE_BAR_TOUCH_M = 0.46;
/**
 * From the walker to the lamp's flame, on the ground, for the desktop key's press to light the unlit torch he holds:
 * beside the table, the same 1.6 m from which the key takes the map and lays it back (campMap.ts). It was 3.0 m,
 * which lit the torch from the camp's entry side on the way to the tool crate (Ruling 538oc item 2).
 * A hand's press in a headset session (a controller's trigger) has the same reach, measured the same way, from the
 * walker and not from the hand (Ruling 538or item 1; it was 3.0 m).
 */
export const CAMP_LAMP_KEY_REACH_M = 1.6;

/**
 * Does a press light the unlit torch at the camp's lamp? The torch is in a hand, and the walker stands within
 * `CAMP_LAMP_KEY_REACH_M` of the flame on the ground. In a headset the press must be of the hand that holds the
 * torch: "an empty hand's press at the lamp lights nothing" (Ruling 538or item 1). The session gives each press
 * its hand (src/walk/session-input.ts), so the control map is kept as built. The key has no hand: either holds.
 */
export function campLampPressLights(
  tools: ToolSystemState,
  walker: { readonly x: number; readonly z: number },
  pressBy?: HandSlot,
): boolean {
  const torch = tools.inventory.torch;
  const holds = SLOT_OF[torch.location];
  if (torch.lit || !holds || (pressBy && pressBy !== holds)) return false;
  const f = CAMP_OIL_LAMP.firePoint;
  return (
    Math.hypot(f[0] - walker.x, f[2] - walker.z) < CAMP_LAMP_KEY_REACH_M ||
    distanceToCampMapTableXZ(walker.x, walker.z) <= CAMP_LAMP_TABLE_EDGE_REACH_M
  );
}

export interface CampTouchUse {
  readonly hand: HandSlot;
  readonly at: Vec3;
  readonly action: 'light_torch' | 'pry_camp_crate';
  readonly detail: string;
}

const SLOT_OF: Record<string, HandSlot | undefined> = { main_hand: 'main', other_hand: 'other' };

/**
 * What the two hands, as they are now, light or lever by touch alone. `handAt` gives a hand's place in the world,
 * or null when it is not tracked. Changes the state it is given; at most one use for each tool in a call.
 * `handKind`, where the session gives it, says what a hand is this frame (a controller or a tracked hand; null when
 * it is not tracked): with it the lamp's words for tracked hands are kept (campLampTouchWords.ts, Ruling 538pd).
 */
export function campTouchUses(
  state: { readonly tools: ToolSystemState; readonly mechanisms: CampCrateFields; readonly walker?: { readonly x: number; readonly z: number } },
  handAt: (hand: HandSlot) => Vec3 | null,
  handKind?: (hand: HandSlot) => CampHandKind | null,
): CampTouchUse[] {
  const uses: CampTouchUse[] = [];
  const inv = state.tools.inventory;

  const torchHand = SLOT_OF[inv.torch.location];
  if (torchHand && !inv.torch.lit) {
    const at = handAt(torchHand);
    const f = CAMP_OIL_LAMP.firePoint;
    if (at && Math.hypot(at[0] - f[0], at[1] - f[1], at[2] - f[2]) <= CAMP_LAMP_TOUCH_M) {
      lightWalkerTorch(state.tools);
      uses.push({ hand: torchHand, at, action: 'light_torch', detail: 'Lit torch at camp oil lamp' });
    }
  }
  // After the touch: a torch lit in this call has no words in it.
  if (handKind && state.walker) {
    const handsAre = torchHand ? handKind(torchHand) ?? handKind(torchHand === 'main' ? 'other' : 'main') : null;
    syncCampLampTouchWords({ tools: state.tools, walker: state.walker }, handsAre);
  }

  const barHand = SLOT_OF[inv.prybar.location];
  if (barHand) {
    const at = handAt(barHand);
    if (at) {
      const m = state.mechanisms;
      let best = -1;
      let bestD = CAMP_CRATE_BAR_TOUCH_M;
      CAMP_CRATE_LIDS.forEach((crate, i) => {
        if (crate.blocked || m.campCrateLidsOpen[i]) return;
        const d = distanceToCrateBox(crate, at);
        if (d <= bestD) { bestD = d; best = i; }
      });
      if (best >= 0) {
        m.campCrateLidsOpen[best] = true;
        m.campClosedCratesOpened = m.campCrateLidsOpen.filter(Boolean).length;
        uses.push({ hand: barHand, at, action: 'pry_camp_crate', detail: `Levered open the ${CAMP_CRATE_LIDS[best].name}` });
      }
    }
  }
  return uses;
}
