// Order 425: Single source of truth for hand-to-action routing, belt-grab task priority,
// and tap-pinch keep-held behavior across Areas 1–10.
import { ALL_TOOL_IDS, type ToolId } from '../hands/tools';
import type { FullWalkState } from './simulation';
import type { HandSlot } from './state-table';

export type HandActionRole =
  | 'light'
  | 'strike'
  | 'lever'
  | 'unlock'
  | 'brush'
  | 'fit'
  | 'carry'
  | 'pull'
  | 'turn';

export type RoutingTool = ToolId | 'jewel' | 'none';

export interface HandActionRoute {
  readonly action: string;
  readonly areas: readonly string[];
  readonly tool: RoutingTool;
  readonly role: HandActionRole;
  /** When tool === 'torch', whether the torch must be lit (true) or unlit (false) to match this hand. */
  readonly requiresLitTorch?: boolean;
  /** Order 391 / 406 / 425: keep held tool/mask in hand when releasing a tracked-hand tap-pinch or controller grip. */
  readonly keepHeldOnTapRelease: boolean;
}

/**
 * Canonical hand-to-action routing table across Areas 1–10:
 * - torch lights (camp lamp, ramp brazier/torches, pillars oil, bridge oil, key room torches, gallery torches, burial oil)
 * - pry bar strikes and levers (camp crates, ramp dart stone, treasury chest, key room gears, gallery scorpion, burial lid)
 * - key unlocks (burial sarcophagus)
 * - brush clears dust (front door seal, treasury relief wall)
 * - disc fits seal (front door seal)
 * - mask and jewel are carried (treasury jewel, burial golden mask, escape mask carry)
 */
export const HAND_ACTION_ROUTING_TABLE: readonly HandActionRoute[] = [
  // Area 1: Dig Camp
  { action: 'light_torch', areas: ['1'], tool: 'torch', role: 'light', requiresLitTorch: false, keepHeldOnTapRelease: true },
  { action: 'open_camp_crate', areas: ['1'], tool: 'prybar', role: 'lever', keepHeldOnTapRelease: false },

  // Area 2: Tomb Front
  { action: 'brush_door_seal', areas: ['2'], tool: 'brush', role: 'brush', keepHeldOnTapRelease: false },
  { action: 'door_open', areas: ['2'], tool: 'disc', role: 'fit', keepHeldOnTapRelease: false },

  // Area 3: Entry Ramp
  { action: 'light_ramp_brazier', areas: ['3'], tool: 'torch', role: 'light', requiresLitTorch: true, keepHeldOnTapRelease: true },
  { action: 'light_ramp_wall_torch', areas: ['3'], tool: 'torch', role: 'light', requiresLitTorch: true, keepHeldOnTapRelease: true },
  { action: 'press_dart_stone_prybar', areas: ['3'], tool: 'prybar', role: 'lever', keepHeldOnTapRelease: false },

  // Area 4: Hall of Pillars
  { action: 'light_pillars_oil', areas: ['3', '4'], tool: 'torch', role: 'light', requiresLitTorch: true, keepHeldOnTapRelease: true },
  { action: 'align_mirror', areas: ['4'], tool: 'none', role: 'turn', keepHeldOnTapRelease: false },
  { action: 'align_four_mirrors', areas: ['4'], tool: 'none', role: 'turn', keepHeldOnTapRelease: false },

  // Area 4a: Treasury
  { action: 'pry_treasury_chest', areas: ['4a'], tool: 'prybar', role: 'lever', keepHeldOnTapRelease: false },
  { action: 'take_treasury_jewel', areas: ['4a'], tool: 'jewel', role: 'carry', keepHeldOnTapRelease: false },
  { action: 'brush_treasury_wall', areas: ['4a'], tool: 'brush', role: 'brush', keepHeldOnTapRelease: false },

  // Area 5: Blade Bridge
  { action: 'light_bridge_oil', areas: ['5'], tool: 'torch', role: 'light', requiresLitTorch: true, keepHeldOnTapRelease: true },
  { action: 'pull_bridge_chain', areas: ['5'], tool: 'none', role: 'pull', keepHeldOnTapRelease: true },

  // Area 6: Key Room
  { action: 'take_key', areas: ['6'], tool: 'key', role: 'carry', keepHeldOnTapRelease: false },
  { action: 'light_keyroom_torch', areas: ['6'], tool: 'torch', role: 'light', requiresLitTorch: true, keepHeldOnTapRelease: true },
  { action: 'jam_gears', areas: ['6'], tool: 'prybar', role: 'lever', keepHeldOnTapRelease: false },
  { action: 'pull_prybar_from_gears', areas: ['6'], tool: 'prybar', role: 'lever', keepHeldOnTapRelease: false },

  // Area 7: Gallery of Kings
  // Note: strike_scorpion & light_gallery_torch keep keepHeldOnTapRelease: false (214 regression fix 8e19de3ae:
  // preserves mid-swing pry-bar drop 494sm and post-ward torch drop 494tp).
  { action: 'light_gallery_torch', areas: ['7'], tool: 'torch', role: 'light', requiresLitTorch: true, keepHeldOnTapRelease: false },
  { action: 'strike_scorpion', areas: ['7'], tool: 'prybar', role: 'strike', keepHeldOnTapRelease: false },

  // Area 8: Burial Chamber
  { action: 'light_burial_oil', areas: ['7', '8'], tool: 'torch', role: 'light', requiresLitTorch: true, keepHeldOnTapRelease: true },
  { action: 'unlock_sarcophagus', areas: ['8'], tool: 'key', role: 'unlock', keepHeldOnTapRelease: true },
  { action: 'unlock_sarcophagus_blocked', areas: ['8'], tool: 'key', role: 'unlock', keepHeldOnTapRelease: true },
  { action: 'push_sarcophagus_lid', areas: ['8'], tool: 'prybar', role: 'lever', keepHeldOnTapRelease: true },
  { action: 'sarcophagus_lid_sliding', areas: ['8'], tool: 'prybar', role: 'lever', keepHeldOnTapRelease: true },
  { action: 'lift_mask', areas: ['8'], tool: 'mask', role: 'carry', keepHeldOnTapRelease: true },
  { action: 'lift_mask_waiting', areas: ['8'], tool: 'mask', role: 'carry', keepHeldOnTapRelease: true },

  // Areas 9–10: Night Escape & Canyon Mouth
  { action: 'carry_mask_escape', areas: ['9', '10'], tool: 'mask', role: 'carry', keepHeldOnTapRelease: true },
] as const;

const ROUTE_BY_ACTION: ReadonlyMap<string, HandActionRoute> = new Map(
  HAND_ACTION_ROUTING_TABLE.map((row) => [row.action, row]),
);

export function getHandActionRoute(action: string): HandActionRoute | undefined {
  return ROUTE_BY_ACTION.get(action);
}

export function shouldKeepHeldOnTapRelease(action: string): boolean {
  return ROUTE_BY_ACTION.get(action)?.keepHeldOnTapRelease ?? false;
}

/** Tool currently held in `hand`, or `null` if that hand is empty. */
export function heldToolInHand(state: FullWalkState, hand: HandSlot): ToolId | null {
  const slotLoc = hand === 'main' ? 'main_hand' : 'other_hand';
  for (const id of ALL_TOOL_IDS) {
    if (state.tools.inventory[id].location === slotLoc) return id;
  }
  return null;
}

/**
 * True when `hand` holds the exact tool (and torch lit state, if applicable) assigned to `action`
 * in `HAND_ACTION_ROUTING_TABLE`.
 */
export function handMatchesAction(state: FullWalkState, hand: HandSlot, action: string): boolean {
  const route = ROUTE_BY_ACTION.get(action);
  if (!route) return false;
  const held = heldToolInHand(state, hand);
  if (!held || route.tool !== held) return false;
  if (held === 'torch' && route.requiresLitTorch !== undefined) {
    return state.tools.inventory.torch.lit === route.requiresLitTorch;
  }
  return true;
}

export interface BeltTaskRule {
  readonly areaId: string;
  readonly task: string;
  readonly when: (state: FullWalkState) => boolean;
  readonly prefer: readonly ToolId[];
  /** When `'torch'` is in `prefer`, whether a lit torch is needed (true), unlit (false), or either (undefined). */
  readonly requireLitTorch?: boolean;
}

/**
 * Canonical per-area belt-grab priority table:
 * When multiple belted tools sit within `HAND_REACH_M`, reaching to the belt returns
 * the item the current task in that area needs.
 */
export const BELT_TASK_PRIORITY_TABLE: readonly BeltTaskRule[] = [
  // Area 1: Dig Camp — lever shut crates with prybar, or grab unlit torch to light at lamp
  {
    areaId: '1',
    task: 'lever shut camp crates',
    when: (s) => !s.mechanisms.campCrateLidsOpen.every(Boolean),
    prefer: ['prybar', 'torch'],
  },
  {
    areaId: '1',
    task: 'light unlit torch at camp oil lamp',
    when: (s) => !s.tools.inventory.torch.lit,
    prefer: ['torch'],
    requireLitTorch: false,
  },

  // Area 2: Tomb Front — brush dust off door seal, then fit sun disc
  {
    areaId: '2',
    task: 'brush door seal',
    when: (s) => !s.mechanisms.doorSunDiscTurned && !s.mechanisms.doorSealBrushed,
    prefer: ['brush', 'disc'],
  },
  {
    areaId: '2',
    task: 'fit sun disc in door seal',
    when: (s) => !s.mechanisms.doorSunDiscTurned && s.mechanisms.doorSealBrushed,
    prefer: ['disc', 'brush'],
  },

  // Area 3: Entry Ramp — light brazier, press dart stone with prybar, light wall torches
  {
    areaId: '3',
    task: 'light ramp brazier',
    when: (s) => !s.mechanisms.escapeActive && !s.mechanisms.rampBrazierLit,
    prefer: ['torch', 'prybar'],
    requireLitTorch: true,
  },
  {
    areaId: '3',
    task: 'press dart trap stone with prybar',
    when: (s) => !s.mechanisms.escapeActive && !s.mechanisms.dartStonePressed,
    prefer: ['prybar', 'torch'],
    requireLitTorch: true,
  },
  {
    areaId: '3',
    task: 'light ramp wall torches',
    when: (s) => !s.mechanisms.escapeActive && s.mechanisms.rampWallTorchesLit.some((lit) => !lit),
    prefer: ['torch'],
    requireLitTorch: true,
  },

  // Area 4: Hall of Pillars — light oil troughs
  {
    areaId: '4',
    task: 'light Hall of Pillars oil troughs',
    when: (s) => !s.mechanisms.pillarsOilLit,
    prefer: ['torch'],
    requireLitTorch: true,
  },

  // Area 4a: Treasury — pry open hero chest, then brush relief wall
  {
    areaId: '4a',
    task: 'pry open treasury chest',
    when: (s) => !s.mechanisms.treasuryChestOpened,
    prefer: ['prybar', 'brush'],
  },
  {
    areaId: '4a',
    task: 'brush treasury relief wall',
    when: (s) => s.mechanisms.treasuryChestOpened && !s.mechanisms.treasuryWallBrushed,
    prefer: ['brush', 'prybar'],
  },

  // Area 5: Blade Bridge — light oil basin
  {
    areaId: '5',
    task: 'light blade bridge oil basin',
    when: (s) => !s.mechanisms.bridgeOilBasinLit,
    prefer: ['torch'],
    requireLitTorch: true,
  },

  // Area 6: Key Room — jam gears during active trap, or light wall torches
  {
    areaId: '6',
    task: 'jam key room gears during trap',
    when: (s) => s.mechanisms.keyRoomTrapActive && !s.mechanisms.keyRoomGearsJammed,
    prefer: ['prybar', 'torch'],
    requireLitTorch: true,
  },
  {
    areaId: '6',
    task: 'light key room wall torches',
    when: (s) => s.mechanisms.keyRoomWallTorchesLit.some((lit) => !lit),
    prefer: ['torch', 'prybar'],
    requireLitTorch: true,
  },

  // Area 7: Gallery of Kings — strike scorpion with prybar, or light wall torches
  {
    areaId: '7',
    task: 'strike giant scorpion with prybar',
    when: (s) => s.mechanisms.scorpionEmerged && !s.mechanisms.scorpionDefeated && !s.mechanisms.escapeActive,
    prefer: ['prybar', 'torch'],
    requireLitTorch: true,
  },
  {
    areaId: '7',
    task: 'light gallery wall torches',
    when: (s) => !s.mechanisms.escapeActive && s.mechanisms.galleryTorchesLit.some((lit) => !lit),
    prefer: ['torch', 'prybar'],
    requireLitTorch: true,
  },

  // Area 8: Burial Chamber — light oil channel, unlock sarcophagus with key, lever lid with prybar
  {
    areaId: '8',
    task: 'light burial oil channel',
    when: (s) => !s.mechanisms.burialOilLit,
    prefer: ['torch', 'key', 'prybar'],
    requireLitTorch: true,
  },
  {
    areaId: '8',
    task: 'unlock sarcophagus with tomb key',
    when: (s) => s.mechanisms.burialOilLit && !s.mechanisms.sarcophagusUnlocked,
    prefer: ['key', 'prybar', 'torch'],
    requireLitTorch: true,
  },
  {
    areaId: '8',
    task: 'lever sarcophagus lid with prybar',
    when: (s) => s.mechanisms.sarcophagusUnlocked && s.mechanisms.sarcophagusLidOpenProgress === 0,
    prefer: ['prybar', 'torch'],
    requireLitTorch: true,
  },

  // Areas 9–10: Night Escape & Canyon Mouth — keep mask and lit torch ready
  {
    areaId: '9',
    task: 'carry mask and torch during night escape',
    when: (s) => s.mechanisms.escapeActive,
    prefer: ['mask', 'torch'],
    requireLitTorch: true,
  },
  {
    areaId: '10',
    task: 'carry mask and torch to canyon mouth',
    when: (s) => s.mechanisms.escapeActive,
    prefer: ['mask', 'torch'],
    requireLitTorch: true,
  },
] as const;

export interface BeltCandidate {
  readonly id: ToolId;
  readonly distanceM: number;
}

/** Ordered belt-tool preference for the active task in `state.areaId`. */
export function preferredBeltToolsForTask(state: FullWalkState): {
  readonly prefer: readonly ToolId[];
  readonly requireLitTorch?: boolean;
} {
  for (const rule of BELT_TASK_PRIORITY_TABLE) {
    if (rule.areaId === state.areaId && rule.when(state)) {
      return { prefer: rule.prefer, requireLitTorch: rule.requireLitTorch };
    }
  }
  return { prefer: [] };
}

/**
 * Picks which belted tool within `HAND_REACH_M` a belt grab returns:
 * prefers the tool required by the current task in `BELT_TASK_PRIORITY_TABLE`,
 * falling back to the nearest belted tool by distance.
 */
export function pickBeltToolForTask(
  state: FullWalkState,
  candidates: readonly BeltCandidate[],
): ToolId | null {
  if (candidates.length === 0) return null;
  const { prefer, requireLitTorch } = preferredBeltToolsForTask(state);
  for (const wanted of prefer) {
    if (wanted === 'torch' && requireLitTorch !== undefined && state.tools.inventory.torch.lit !== requireLitTorch) {
      continue;
    }
    if (candidates.some((c) => c.id === wanted)) {
      return wanted;
    }
  }
  let best = candidates[0];
  for (let i = 1; i < candidates.length; i++) {
    if (candidates[i].distanceM < best.distanceM) best = candidates[i];
  }
  return best.id;
}
