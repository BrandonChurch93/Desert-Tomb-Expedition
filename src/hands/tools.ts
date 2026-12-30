// Tools, hand/holster/holder slots, dropped/unreachable timers, and floating world-space
// pick-up messages (kit/02-SUBJECT.md, Things the walker holds or picks up & The pick-up messages;
// kit/08-BUILD-ORDER.md, Phase 2, steps 1 and 4).
// Deterministic: no wall clock, no Math.random. Works both headlessly and with Three.js.

import * as THREE from 'three';
import { isPartStandIn } from '../parts/register';
import { preloadMaskIfInBurialChamber } from './heroLoader';
import {
  MESSAGE_FONT_FAMILY,
  MESSAGE_FONT_LICENSE,
  MESSAGE_FONT_PACKAGE,
  MESSAGE_FONT_STYLE,
  MESSAGE_FONT_URL,
  MESSAGE_FONT_WEIGHT,
  ensureMessageFontLoaded,
  getLoadedMessageFontFaces,
  isMessageFontLoadedInBrowser,
  type LoadedFontFaceSummary,
} from './font';
import {
  WALK_STATE_TABLE,
  createInitialInventory,
  canTurnSunDiscAtDoorSeal,
  isToolWithWalker,
  stepToolsAndMessages,
  type ActiveMessage,
  type DoorSealCheck,
  type HandSlot,
  type ToolId,
  type ToolInventory,
  type ToolLocation,
  type ToolState,
  type Vec3,
} from '../walk/state-table';

export type { ActiveMessage, DoorSealCheck, HandSlot, ToolId, ToolInventory, ToolLocation, ToolState, Vec3 };

/** Primary four tools carried or used from the start/camp (plus key & mask found later). */
export const PRIMARY_TOOL_IDS: readonly ToolId[] = ['torch', 'prybar', 'disc', 'brush'] as const;
export const ALL_TOOL_IDS: readonly ToolId[] = ['torch', 'prybar', 'disc', 'brush', 'key', 'mask'] as const;

export interface IronHolder {
  id: string;
  areaId: string;
  unit: string;
  position: Vec3;
  note: string;
  isDoorSealHolder?: boolean;
}

/**
 * Builder-placed iron torch holders (kit/02-SUBJECT.md, What the walker can do: The torch's holders).
 * At least one in every inside room (3, 4, 4a, 5 near & far ledge, 6, 7, 8 at sarcophagus)
 * plus one stake-with-ring driven into the sand drift beside the door seal (area 2).
 */
export const IRON_TORCH_HOLDERS: readonly IronHolder[] = [
  {
    id: 'holder_door_seal',
    areaId: '2',
    unit: 'front',
    position: [0.85, 0.85, 1.1],
    note: 'Iron stake with ring driven into the sand drift beside the tomb door seal (nothing fixed to the carved front).',
    isDoorSealHolder: true,
  },
  {
    id: 'holder_ramp_top',
    areaId: '3',
    unit: 'ramp',
    position: [2.1, 1.35, -3.0],
    note: 'Wall iron holder near the top of the entry ramp.',
  },
  {
    id: 'holder_pillars_entry',
    areaId: '4',
    unit: 'pillars',
    position: [-2.4, -2.0, -30.5],
    note: 'Iron holder beside the near-left column of the hall of pillars.',
  },
  {
    id: 'holder_treasury_entry',
    areaId: '4a',
    unit: 'treasury',
    position: [6.0, -2.1, -38.6],
    note: 'Wall iron holder inside the treasury doorway.',
  },
  {
    id: 'holder_bridge_near',
    areaId: '5',
    unit: 'bridge',
    position: [-2.55, -2.0, -55.0],
    note: 'Wall iron holder on the near ledge of the blade bridge.',
  },
  {
    id: 'holder_bridge_far',
    areaId: '5',
    unit: 'bridge',
    position: [-2.55, -2.0, -64.4],
    note: 'Wall iron holder on the far ledge of the blade bridge.',
  },
  {
    id: 'holder_keyroom',
    areaId: '6',
    unit: 'keyroom',
    position: [1.25, -2.0, -66.8],
    note: 'Wall iron holder on the right wall of the key room.',
  },
  {
    id: 'holder_gallery',
    areaId: '7',
    unit: 'gallery',
    position: [-3.3, -2.0, -73.0],
    note: 'Iron holder on the near-left pillar of the gallery of kings.',
  },
  {
    id: 'holder_sarcophagus',
    areaId: '8',
    unit: 'burial',
    position: [-1.85, -1.8, -110.25],
    note: 'Standing iron holder on the raised platform beside the sarcophagus lid stop.',
  },
] as const;

/**
 * Floating world-space message styling per config/showcase.json messages.look:
 * "floating words, warm white, soft shadow, no panel"
 * Zero sound (messages.sound === 'none'); never fixed to screen (messages.fixedToScreen === false).
 */
export interface MessageVisualStyle {
  look: string;
  fontFamily: string;
  color: string;
  shadowColor: string;
  fallbackShadowColor: string;
  shadowBlurPx: number;
  fallbackShadowBlurPx: number;
  edgeColor: string;
  edgeWidthPx: number;
  hasPanel: false;
  hasBox: false;
  hasCard: false;
  fixedToScreen: false;
  sound: 'none';
  readDistanceM: number;
  /** World-space vertical height of a single message line sized to read at readDistanceM. */
  worldLineHeightM: number;
}

export const MESSAGE_VISUAL_STYLE: MessageVisualStyle = {
  look: 'floating words, warm white, soft shadow, no panel',
  fontFamily: `"${MESSAGE_FONT_FAMILY}"`,
  color: '#F6EFE0',
  shadowColor: 'rgba(14, 10, 6, 0.78)',
  fallbackShadowColor: 'rgba(8, 6, 4, 0.96)',
  shadowBlurPx: 10,
  fallbackShadowBlurPx: 16,
  edgeColor: 'rgba(8, 6, 4, 0.92)',
  edgeWidthPx: 32,
  hasPanel: false,
  hasBox: false,
  hasCard: false,
  fixedToScreen: false,
  sound: 'none',
  readDistanceM: WALK_STATE_TABLE.timing.readDistanceM,
  worldLineHeightM: 0.14,
};

/**
 * Film-tier canvas sizing for floating world-space messages (exact 4x scale of Phase 2's
 * 64 px / 146 px layout so CAP_RATIO stays identical while keeping <= 1.0 frame pixel
 * per letter pixel at 4K 2160p from messages.readDistanceM down to half that distance).
 */
export const MESSAGE_CANVAS_SPEC = {
  fontPx: 256,
  padX: 144,
  padY: 112,
  canvasHeightPx: 584,
  shadowScale: 4,
  shadowOffsetYPx: 8,
  minAnisotropy: 4,
} as const;

/**
 * Live/headset canvas scale relative to 4K film-tier `MESSAGE_CANVAS_SPEC` (Order 250).
 * 0.375 -> 96 px font / 219 px tall (still >2.3x supersampled on Quest 3 at readDistanceM)
 * without mipmaps: cuts uncompressed sRGB prompt strip VRAM by ~9.5x (~185 MiB saved).
 */
export const LIVE_MESSAGE_CANVAS_SCALE = 0.375;

export interface FloatingWordSpriteOptions {
  /** Scale factor relative to 4K `MESSAGE_CANVAS_SPEC` (default 1.0 for 4K film capture). */
  canvasScale?: number;
}

export interface WorldMessagePlacement {
  thing: ToolId;
  kind: ActiveMessage['kind'];
  text: string;
  worldPosition: Vec3;
  atReadingDistance: boolean;
  strongShadow: boolean;
  style: MessageVisualStyle;
  /** Optional 3D distance from walker to the referenced tool (used to gate in-reach prompt display). */
  walkerDistanceM?: number;
  /** Optional display reach override for `syncWorldMessages` (defaults to 2.5 m when omitted). */
  maxDisplayDistanceM?: number;
  /** How strongly the words are drawn, 1 to 0; left out where they stand whole (only the far words fade). */
  opacity?: number;
}

/** Initial world positions of the tools in world/layout.json. */
export const INITIAL_TOOL_POSITIONS: Record<ToolId, Vec3> = {
  // Open crate (world/layout.json line 192): centre [22.225, -1.05, 54.381], size [1.1, 0.3, 0.6], turnY 62.2 deg.
  // All three tools sit prominently atop the golden straw nest inside the crate footprint (ORDER 495fl/495he, agreed with Hands).
  // Exact Merge 164 X/Z coordinates and disc Y (-0.93) are preserved so gameplay pickup order and Trial 166 remain invariant.
  torch: [22.3992, -0.84, 54.3937],
  prybar: [21.9998, -0.85, 54.4544],
  // Sun disc propped 42 deg from horizontal toward the S01 camera on the right half of the straw nest (y = -0.93 exact).
  disc: [22.3035, -0.93, 54.0606],
  brush: [25.556, -0.35, 55.011],
  key: [-0.6, -2.46, -68.0],
  mask: [0, -2.475, -111.188],
};

/**
 * Resting world orientations (Euler 'YXZ': [rx, ry, rz] radians) for the three tools while
 * lying in the straw bed of the open camp crate (ry = 62.2 deg matches CAMP_OPEN_CRATE.turnYDeg).
 */
const CRATE_YAW_RAD = (62.2 * Math.PI) / 180;
const DISC_CRATE_TILT_RAD = (42.0 * Math.PI) / 180;
export const CRATE_TOOL_ROTATIONS: Record<'torch' | 'prybar' | 'disc', readonly [number, number, number]> = {
  torch: [0, CRATE_YAW_RAD, Math.PI / 2 - 0.18],
  prybar: [-0.42, CRATE_YAW_RAD + 0.14, Math.PI / 2 - 0.18],
  disc: [-Math.PI / 2 + DISC_CRATE_TILT_RAD, CRATE_YAW_RAD, 0],
};

/** Non-overlapping local offsets for start messages at the open crate (elevated cleanly above geometry). */
const CRATE_MESSAGE_OFFSETS: Record<'torch' | 'prybar' | 'disc', Vec3> = {
  torch: [-0.32, 0.72, -0.2],
  prybar: [0.0, 0.72, 0.0],
  disc: [0.32, 0.72, 0.2],
};

export interface ToolSystemState {
  inventory: ToolInventory;
  positions: Record<ToolId, Vec3>;
  torchHolderId: string | null;
  activeMessages: WorldMessagePlacement[];
  doorSealMessages: WorldMessagePlacement[];
  walkerPos?: Vec3;
  /** Last tracked head height (m) supplied by headset calls so per-tick 5-arg steps do not snap riding tools back to 0.90 m (Ruling 538vw). */
  lastHeadHeightM?: number;
}

export function createToolSystemState(): ToolSystemState {
  const inventory = createInitialInventory();
  const positions: Record<ToolId, Vec3> = {
    torch: [...INITIAL_TOOL_POSITIONS.torch],
    prybar: [...INITIAL_TOOL_POSITIONS.prybar],
    disc: [...INITIAL_TOOL_POSITIONS.disc],
    brush: [...INITIAL_TOOL_POSITIONS.brush],
    key: [...INITIAL_TOOL_POSITIONS.key],
    mask: [...INITIAL_TOOL_POSITIONS.mask],
  };
  return {
    inventory,
    positions,
    torchHolderId: null,
    activeMessages: [],
    doorSealMessages: [],
  };
}

export function cloneToolSystemState(s: ToolSystemState): ToolSystemState {
  const inv = {} as ToolInventory;
  const pos = {} as Record<ToolId, Vec3>;
  for (const id of ALL_TOOL_IDS) {
    inv[id] = { ...s.inventory[id] };
    pos[id] = [s.positions[id][0], s.positions[id][1], s.positions[id][2]];
  }
  return {
    inventory: inv,
    positions: pos,
    torchHolderId: s.torchHolderId,
    activeMessages: s.activeMessages.map((m) => ({
      ...m,
      worldPosition: [m.worldPosition[0], m.worldPosition[1], m.worldPosition[2]],
    })),
    doorSealMessages: s.doorSealMessages.map((m) => ({
      ...m,
      worldPosition: [m.worldPosition[0], m.worldPosition[1], m.worldPosition[2]],
    })),
  };
}

function handToLocation(hand: HandSlot): ToolLocation {
  return hand === 'main' ? 'main_hand' : 'other_hand';
}

function defaultHandForTool(id: ToolId): HandSlot {
  if (id === 'torch') return 'other';
  return 'main';
}

export function canRideOnWalker(id: ToolId): boolean {
  // A lit torch never rides on the walker; mask has no place to ride.
  return id === 'prybar' || id === 'disc' || id === 'brush' || id === 'key';
}

function findInHand(inv: ToolInventory, hand: HandSlot): ToolState | undefined {
  const loc = handToLocation(hand);
  return Object.values(inv).find((t) => t.location === loc);
}

/** Pick up a tool into a hand (moves any previous occupant of that hand to its holster/belt if it can ride, else other hand). */
export function pickUpTool(
  sys: ToolSystemState,
  id: ToolId,
  preferredHand?: HandSlot,
): void {
  const tool = sys.inventory[id];
  const hand: HandSlot = preferredHand ?? defaultHandForTool(id);
  const occupant = findInHand(sys.inventory, hand);
  if (occupant && occupant.id !== id) {
    if (canRideOnWalker(occupant.id)) {
      occupant.location = 'rides_at';
    } else {
      const altHand: HandSlot = hand === 'main' ? 'other' : 'main';
      const altOcc = findInHand(sys.inventory, altHand);
      if (!altOcc) {
        occupant.location = handToLocation(altHand);
        occupant.lastHand = altHand;
      } else if (canRideOnWalker(altOcc.id)) {
        altOcc.location = 'rides_at';
        occupant.location = handToLocation(altHand);
        occupant.lastHand = altHand;
      }
    }
  }
  if (id === 'torch') {
    sys.torchHolderId = null;
  }
  tool.location = handToLocation(hand);
  tool.everPickedUp = true;
  tool.lastHand = hand;
  tool.droppedElapsedS = 0;
  tool.unreachableElapsedS = 0;
  tool.farReminderShown = false;
  tool.distanceM = 0;
}

/** Holster a tool at its ridesAt slot (pry bar -> belt loop, disc/key -> satchel, brush -> belt). */
export function holsterTool(sys: ToolSystemState, id: ToolId): boolean {
  if (!canRideOnWalker(id)) return false;
  const tool = sys.inventory[id];
  tool.location = 'rides_at';
  tool.everPickedUp = true;
  tool.droppedElapsedS = 0;
  tool.unreachableElapsedS = 0;
  tool.farReminderShown = false;
  tool.distanceM = 0;
  return true;
}

/** Place the torch in a specific iron holder (keeps it lit; door-seal holder counts as with the walker at the door seal). */
export function placeTorchInHolder(sys: ToolSystemState, holderId: string): IronHolder {
  const holder = IRON_TORCH_HOLDERS.find((h) => h.id === holderId);
  if (!holder) throw new Error(`Unknown iron torch holder: ${holderId}`);
  const torch = sys.inventory.torch;
  torch.everPickedUp = true;
  torch.location = holder.isDoorSealHolder ? 'door_seal_holder' : 'rides_at';
  torch.droppedElapsedS = 0;
  torch.unreachableElapsedS = 0;
  torch.farReminderShown = false;
  torch.distanceM = 0;
  sys.torchHolderId = holder.id;
  sys.positions.torch = [...holder.position];
  return holder;
}

/** Take the torch back from an iron holder into a hand. */
export function takeTorchFromHolder(sys: ToolSystemState, hand: HandSlot = 'other'): void {
  sys.torchHolderId = null;
  pickUpTool(sys, 'torch', hand);
}

/** Light the walker's torch (SP14: at the camp oil lamp). */
export function lightWalkerTorch(sys: ToolSystemState): void {
  sys.inventory.torch.lit = true;
}

/** Drop a tool on the ground at a world position. */
export function dropTool(sys: ToolSystemState, id: ToolId, position: Vec3): void {
  const tool = sys.inventory[id];
  if (id === 'torch') sys.torchHolderId = null;
  tool.location = 'ground';
  tool.droppedElapsedS = 0;
  tool.unreachableElapsedS = 0;
  tool.farReminderShown = false;
  sys.positions[id] = [position[0], position[1], position[2]];
}

/** Mark a tool as unreachable (e.g., down the bridge shaft, behind a dropped slab, under escape sand). */
export function markToolUnreachable(sys: ToolSystemState, id: ToolId, position?: Vec3): void {
  const tool = sys.inventory[id];
  if (id === 'torch') sys.torchHolderId = null;
  tool.location = 'unreachable';
  tool.droppedElapsedS = 0;
  tool.unreachableElapsedS = 0;
  tool.farReminderShown = false;
  if (position) {
    sys.positions[id] = [position[0], position[1], position[2]];
  }
}

/** Embed the sun disc into the tomb door slab (SP15: stays in the slab and goes down with it). */
export function embedSunDiscInDoorSlab(sys: ToolSystemState): void {
  const disc = sys.inventory.disc;
  disc.location = 'door_slab_embedded';
  disc.everPickedUp = true;
  disc.droppedElapsedS = 0;
  disc.unreachableElapsedS = 0;
  disc.farReminderShown = false;
  sys.positions.disc = [0, 0.9, 0.32];
}

/**
 * Restore all carried tools to the walker after a set-back (kit/02-SUBJECT.md, How danger works).
 * In the escape, the mask is always in the walker's main hand.
 * After a key-room ceiling set-back, the key returns to the pedestal and the pry bar to the belt loop.
 */
export function restoreToolsAfterSetBack(
  sys: ToolSystemState,
  opts: { inEscape: boolean; keyRoomReset?: boolean; walkerPos: Vec3 },
): void {
  const inv = sys.inventory;
  if (inv.torch.everPickedUp) {
    sys.torchHolderId = null;
    inv.torch.location = 'other_hand';
    inv.torch.droppedElapsedS = 0;
    inv.torch.unreachableElapsedS = 0;
    inv.torch.farReminderShown = false;
  }
  if (inv.prybar.everPickedUp) {
    inv.prybar.location = opts.inEscape || opts.keyRoomReset ? 'rides_at' : 'main_hand';
    inv.prybar.droppedElapsedS = 0;
    inv.prybar.unreachableElapsedS = 0;
    inv.prybar.farReminderShown = false;
  }
  if (inv.disc.everPickedUp && inv.disc.location !== 'door_slab_embedded') {
    inv.disc.location = 'rides_at';
    inv.disc.droppedElapsedS = 0;
    inv.disc.unreachableElapsedS = 0;
    inv.disc.farReminderShown = false;
  }
  inv.brush.location = 'rides_at';
  inv.brush.droppedElapsedS = 0;
  inv.brush.unreachableElapsedS = 0;
  inv.brush.farReminderShown = false;

  if (opts.keyRoomReset) {
    inv.key.location = 'pedestal';
    inv.key.everPickedUp = false;
    inv.key.droppedElapsedS = 0;
    inv.key.unreachableElapsedS = 0;
    sys.positions.key = [...INITIAL_TOOL_POSITIONS.key];
  } else if (inv.key.everPickedUp) {
    inv.key.location = 'rides_at';
    inv.key.droppedElapsedS = 0;
    inv.key.unreachableElapsedS = 0;
  }

  if (opts.inEscape) {
    inv.mask.everPickedUp = true;
    inv.mask.location = 'main_hand';
    inv.mask.lastHand = 'main';
    inv.mask.droppedElapsedS = 0;
    inv.mask.unreachableElapsedS = 0;
    inv.mask.farReminderShown = false;
    if (inv.prybar.location === 'main_hand') {
      inv.prybar.location = 'rides_at';
    }
  }
  syncCarriedPositions(sys, opts.walkerPos);
}

const DEFAULT_RIDE_HEIGHT_M = 0.9;
const FALLBACK_RIDE_HEAD_HEIGHT_M = 1.6;
const FALLBACK_RIDE_DROP_PER_HEAD_M = 0.75;
const FALLBACK_RIDE_HEIGHT_MIN_M = 0.3;

function resolveRideHeightM(headHeightM?: number): number {
  if (typeof headHeightM !== 'number' || !Number.isFinite(headHeightM) || headHeightM >= FALLBACK_RIDE_HEAD_HEIGHT_M) {
    return DEFAULT_RIDE_HEIGHT_M;
  }
  return Math.max(
    FALLBACK_RIDE_HEIGHT_MIN_M,
    DEFAULT_RIDE_HEIGHT_M - (FALLBACK_RIDE_HEAD_HEIGHT_M - headHeightM) * FALLBACK_RIDE_DROP_PER_HEAD_M,
  );
}

/** Update world positions of held/riding tools to follow the walker. */
export function syncCarriedPositions(
  sys: ToolSystemState,
  walkerPos: Vec3,
  headHeightM?: number,
): void {
  sys.walkerPos = [walkerPos[0], walkerPos[1], walkerPos[2]];
  preloadMaskIfInBurialChamber(walkerPos[2]);
  if (typeof headHeightM === 'number' && Number.isFinite(headHeightM)) {
    sys.lastHeadHeightM = headHeightM;
  }
  const rideM = resolveRideHeightM(
    typeof headHeightM === 'number' && Number.isFinite(headHeightM) ? headHeightM : sys.lastHeadHeightM,
  );
  for (const id of ALL_TOOL_IDS) {
    const tool = sys.inventory[id];
    if (tool.location === 'main_hand') {
      sys.positions[id] = [walkerPos[0] + 0.25, walkerPos[1] + 1.15, walkerPos[2] - 0.3];
    } else if (tool.location === 'other_hand') {
      sys.positions[id] = [walkerPos[0] - 0.25, walkerPos[1] + 1.15, walkerPos[2] - 0.3];
    } else if (tool.location === 'rides_at') {
      if (id === 'torch' && sys.torchHolderId) {
        const holder = IRON_TORCH_HOLDERS.find((h) => h.id === sys.torchHolderId);
        if (holder) sys.positions.torch = [...holder.position];
      } else {
        sys.positions[id] = [walkerPos[0], walkerPos[1] + rideM, walkerPos[2]];
      }
    } else if (tool.location === 'door_seal_holder') {
      const doorHolder = IRON_TORCH_HOLDERS.find((h) => h.isDoorSealHolder)!;
      sys.positions[id] = [...doorHolder.position];
    }
  }
}

function distance3(a: Vec3, b: Vec3): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

/**
 * How far each thing's stand-in reaches above the point where it lies, and to its sides, in metres: the box round
 * the dropped stand-in, MEASURED from the scene in the headset emulator (tools/emulator-rooms.mjs sets the drawn
 * words against the scene's own boxes), rounded up. To be measured again when a stand-in gives way to its model.
 */
export const DROPPED_THING_REACH: Record<ToolId, { up: number; side: number }> = {
  torch: { up: 0.56, side: 0.1 },
  prybar: { up: 0.28, side: 0.13 },
  disc: { up: 0.16, side: 0.16 },
  brush: { up: 0.13, side: 0.03 },
  key: { up: 0.21, side: 0.07 },
  mask: { up: 0.23, side: 0.28 },
};
/** The words above a dropped thing stand at least this far above where it lies. */
export const DROPPED_WORDS_ABOVE_M = 0.38;
/** The least gap between a thing's top and the lower edge of its words, and the least angle between them at the eye. */
const DROPPED_WORDS_GAP_M = 0.05;
const DROPPED_WORDS_CLEAR_RAD = (1 * Math.PI) / 180;

/**
 * How far above a dropped thing its words stand, so that their line never hides the thing it names
 * (kit/03-METHOD.md, The pick-up messages, Verification test: a message "never hides the thing it names").
 * The words stand above the thing's top. Seen from above, from a standing eye beside the thing, a line just over
 * the thing would lie across it: there the words are raised until their lower edge clears the far top edge of the
 * thing's box as the eye sees it. From further off the height is the plain one. A pure number from the state.
 */
export function droppedWordsHeightM(thing: ToolId, toolPos: Vec3, walkerEye: Vec3): number {
  const reach = DROPPED_THING_REACH[thing];
  const half = MESSAGE_VISUAL_STYLE.worldLineHeightM / 2;
  const plain = Math.max(DROPPED_WORDS_ABOVE_M, reach.up + half + DROPPED_WORDS_GAP_M);
  const eyeUp = walkerEye[1] - toolPos[1];
  const across = Math.hypot(walkerEye[0] - toolPos[0], walkerEye[2] - toolPos[2]);
  if (eyeUp <= plain) return plain;
  // Angles below the level of the eye: to the far top edge of the thing's box, and to the lower edge of the words.
  const top = Math.atan2(eyeUp - reach.up, across + reach.side) - DROPPED_WORDS_CLEAR_RAD;
  const lowEdge = (h: number) => Math.atan2(eyeUp - h, across) + Math.atan2(half, Math.hypot(across, eyeUp - h));
  if (lowEdge(plain) <= top) return plain;
  let lo = plain;
  let hi = eyeUp;
  if (lowEdge(hi) > top) return hi;
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2;
    if (lowEdge(mid) <= top) hi = mid;
    else lo = mid;
  }
  return hi;
}

function computeMessageWorldPosition(
  msg: ActiveMessage,
  toolPos: Vec3,
  walkerEye: Vec3,
  indexInGroup: number,
): Vec3 {
  if (msg.kind === 'take' && (msg.thing === 'torch' || msg.thing === 'prybar' || msg.thing === 'disc')) {
    const off = CRATE_MESSAGE_OFFSETS[msg.thing];
    return [toolPos[0] + off[0], toolPos[1] + off[1], toolPos[2] + off[2]];
  }
  if (msg.atReadingDistance) {
    const dx = toolPos[0] - walkerEye[0];
    const dy = toolPos[1] - walkerEye[1];
    const dz = toolPos[2] - walkerEye[2];
    const len = Math.hypot(dx, dy, dz) || 1;
    const d = MESSAGE_VISUAL_STYLE.readDistanceM;
    return [
      walkerEye[0] + (dx / len) * d,
      walkerEye[1] + (dy / len) * d * 0.25 + 0.08 + indexInGroup * 0.2,
      walkerEye[2] + (dz / len) * d,
    ];
  }
  // Dropped above the thing, clear of it as the walker's eye sees it
  return [toolPos[0], toolPos[1] + droppedWordsHeightM(msg.thing, toolPos, walkerEye), toolPos[2]];
}

/**
 * Step tool timers (dropSeconds, dropFarM, returnSeconds) and compute floating world-space messages.
 * `brightBackground` enables the fallback stronger shadow (never a panel or card).
 */
export function stepToolSystem(
  sys: ToolSystemState,
  dtSeconds: number,
  walkerPos: Vec3,
  eyeHeightM: number = WALK_STATE_TABLE.timing.eyeHeightM,
  brightBackground = false,
  headHeightM?: number,
): WorldMessagePlacement[] {
  syncCarriedPositions(sys, walkerPos, headHeightM);
  const walkerEye: Vec3 = [walkerPos[0], walkerPos[1] + eyeHeightM, walkerPos[2]];

  for (const id of ALL_TOOL_IDS) {
    const tool = sys.inventory[id];
    if (tool.location === 'ground') {
      tool.distanceM = distance3(walkerPos, sys.positions[id]);
    } else {
      tool.distanceM = 0;
    }
  }

  const rawMessages = stepToolsAndMessages(sys.inventory, dtSeconds, WALK_STATE_TABLE);
  // If an unreachable tool returned, sync its position right away.
  syncCarriedPositions(sys, walkerPos, headHeightM);

  sys.activeMessages = rawMessages.map((m, idx) => ({
    thing: m.thing,
    kind: m.kind,
    text: m.text,
    worldPosition: computeMessageWorldPosition(m, sys.positions[m.thing], walkerEye, idx),
    atReadingDistance: m.atReadingDistance,
    strongShadow: brightBackground,
    style: MESSAGE_VISUAL_STYLE,
    walkerDistanceM: distance3(walkerPos, sys.positions[m.thing]),
    ...(m.opacity !== undefined ? { opacity: m.opacity } : {}),
  }));

  return sys.activeMessages;
}

/**
 * Check the door-seal way-forward gate and populate world-space messages if blocked.
 * Torch standing in the door-seal iron holder counts as with the walker.
 */
export function evaluateDoorSealGate(
  sys: ToolSystemState,
  sealBrushed: boolean,
  walkerPos: Vec3,
  eyeHeightM: number = WALK_STATE_TABLE.timing.eyeHeightM,
  brightBackground = false,
): DoorSealCheck & { worldMessages: WorldMessagePlacement[] } {
  const check = canTurnSunDiscAtDoorSeal(sys.inventory, sealBrushed, WALK_STATE_TABLE);
  const walkerEye: Vec3 = [walkerPos[0], walkerPos[1] + eyeHeightM, walkerPos[2]];
  const worldMessages: WorldMessagePlacement[] = check.messages.map((m, idx) => ({
    thing: m.thing,
    kind: m.kind,
    text: m.text,
    worldPosition: computeMessageWorldPosition(m, sys.positions[m.thing], walkerEye, idx),
    atReadingDistance: m.atReadingDistance,
    strongShadow: brightBackground,
    style: MESSAGE_VISUAL_STYLE,
  }));
  sys.doorSealMessages = worldMessages;
  return { ...check, worldMessages };
}

/**
 * Wrap long floating world-space messages into at most two balanced centered lines so wide cues
 * (like the Gallery Scorpion cue) stay well inside each Quest 3 eye's stereo FOV at 1.0–1.5 m.
 */
export function wrapFloatingMessageLines(text: string, maxCharsPerLine = 32): string[] {
  const trimmed = text.trim();
  if (trimmed.length <= maxCharsPerLine) return [trimmed];
  const semi = trimmed.indexOf('; ');
  if (semi > 0 && semi + 1 < trimmed.length - 1) {
    return [trimmed.slice(0, semi + 1).trim(), trimmed.slice(semi + 2).trim()];
  }
  const mid = Math.floor(trimmed.length / 2);
  let split = -1;
  let bestDist = Infinity;
  for (let i = 1; i < trimmed.length - 1; i++) {
    if (trimmed[i] === ' ') {
      const dist = Math.abs(i - mid);
      if (dist < bestDist) {
        bestDist = dist;
        split = i;
      }
    }
  }
  if (split <= 0) return [trimmed];
  return [trimmed.slice(0, split).trim(), trimmed.slice(split + 1).trim()];
}

/**
 * Create a Three.js world-space floating words sprite for a message.
 * Plain serif letters in warm white with a soft dark shadow; NO panel, box, or card; zero sound.
 * Drawn last with depthTest: false so scene geometry, held tools, and headset hands never cover the text.
 * Safe in headless/Node environments (falls back to a minimal transparent sprite without DOM canvas).
 */
export function createFloatingWordSprite(
  placement: WorldMessagePlacement,
  options?: FloatingWordSpriteOptions,
): THREE.Sprite {
  let texture: THREE.Texture | null = null;
  const scale =
    options?.canvasScale !== undefined && Number.isFinite(options.canvasScale) && options.canvasScale > 0
      ? Math.min(1, options.canvasScale)
      : 1;
  const lines = wrapFloatingMessageLines(placement.text);
  const specH = Math.max(16, Math.round(MESSAGE_CANVAS_SPEC.canvasHeightPx * scale));
  const lineStepPx = Math.round(specH * 0.68);
  let canvasHeightPx: number = lines.length > 1 ? specH + (lines.length - 1) * lineStepPx : specH;
  let aspect = 4;

  if (typeof document !== 'undefined' && typeof document.createElement === 'function') {
    if (document.fonts && !isMessageFontLoadedInBrowser()) {
      throw new Error(
        `Required message font "${MESSAGE_FONT_FAMILY}" (${MESSAGE_FONT_WEIGHT}) is not loaded; refusing to draw floating words with a machine font.`,
      );
    }

    const canvas = document.createElement('canvas');
    const fontPx = Math.max(12, Math.round(MESSAGE_CANVAS_SPEC.fontPx * scale));
    const padX = Math.max(8, Math.round(MESSAGE_CANVAS_SPEC.padX * scale));
    const shadowScale = MESSAGE_CANVAS_SPEC.shadowScale * scale;
    const shadowOffsetYPx = Math.max(1, Math.round(MESSAGE_CANVAS_SPEC.shadowOffsetYPx * scale));
    const minAnisotropy = MESSAGE_CANVAS_SPEC.minAnisotropy;
    const fontSpec = `${MESSAGE_FONT_WEIGHT} ${fontPx}px ${placement.style.fontFamily}`;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.font = fontSpec;
      const maxLineW = Math.max(...lines.map((ln) => ctx.measureText(ln).width));
      const minW = Math.max(64, Math.round(256 * scale));
      const w = Math.max(minW, Math.ceil(maxLineW + padX * 2));
      const h = canvasHeightPx;
      canvas.width = w;
      canvas.height = h;
      aspect = w / h;

      // Clear transparent canvas — NO panel, box, or card.
      // Order 234: two-pass dark outline + soft shadow so letters read over bright sand, mirrors, and gold.
      ctx.clearRect(0, 0, w, h);
      ctx.font = fontSpec;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round';
      ctx.lineWidth = Math.max(1, placement.style.edgeWidthPx * scale);
      ctx.strokeStyle = placement.style.edgeColor;
      ctx.shadowColor = placement.style.fallbackShadowColor;
      ctx.shadowBlur = placement.style.fallbackShadowBlurPx * shadowScale;
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = shadowOffsetYPx;
      const startY = h / 2 - ((lines.length - 1) * lineStepPx) / 2;
      for (let i = 0; i < lines.length; i++) {
        ctx.strokeText(lines[i], w / 2, startY + i * lineStepPx);
      }
      ctx.shadowColor = 'transparent';
      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;
      ctx.fillStyle = placement.style.color;
      for (let i = 0; i < lines.length; i++) {
        ctx.fillText(lines[i], w / 2, startY + i * lineStepPx);
      }

      texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      const useMipmaps = scale >= 1;
      texture.generateMipmaps = useMipmaps;
      texture.minFilter = useMipmaps ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter;
      texture.magFilter = THREE.LinearFilter;
      if (useMipmaps) texture.anisotropy = minAnisotropy;
      texture.needsUpdate = true;
    }
  }

  const material = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });
  const sprite = new THREE.Sprite(material);
  sprite.renderOrder = 999;
  const lineH = placement.style.worldLineHeightM;
  const worldH = lineH * (canvasHeightPx / specH);
  sprite.scale.set(worldH * aspect, worldH, 1);
  sprite.position.set(
    placement.worldPosition[0],
    placement.worldPosition[1],
    placement.worldPosition[2],
  );
  sprite.name = `msg_${placement.thing}_${placement.kind}`;
  const msgStandIn = isPartStandIn('hands.pickup-messages');
  sprite.userData = {
    unit: 'hands',
    partId: 'hands.pickup-messages',
    isStandIn: msgStandIn,
    standin: msgStandIn,
    messageThing: placement.thing,
    messageKind: placement.kind,
    messageText: placement.text,
    fontFamily: MESSAGE_FONT_FAMILY,
    canvasHeightPx,
    fixedToScreen: false,
    hasPanel: false,
    hasEdge: true,
    sound: 'none',
    strongShadow: placement.strongShadow,
    baseWorldScale: [worldH * aspect, worldH] as [number, number],
  };
  return sprite;
}

const _msgLocalPos = new THREE.Vector3();
const _msgWorldPos = new THREE.Vector3();

/**
 * Order 336: uniformly shrinks a desktop world-space floating word sprite when the camera
 * stands so close that its base world width/height would clip at the viewport edges, while
 * leaving normal reading distances (and XR headset rendering, which never calls this) at 1.0x.
 */
export function fitFloatingWordSpriteToCamera(
  sprite: THREE.Sprite,
  camera: THREE.PerspectiveCamera,
  maxWidthFraction = 0.84,
  maxHeightFraction = 0.8,
): number {
  let base = sprite.userData?.baseWorldScale as [number, number] | undefined;
  if (!Array.isArray(base) || base.length < 2) {
    base = [sprite.scale.x, sprite.scale.y];
    sprite.userData = { ...sprite.userData, baseWorldScale: base };
  }
  const [baseW, baseH] = base;
  if (!(baseW > 0) || !(baseH > 0)) return 1;
  camera.updateMatrixWorld(true);
  camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
  sprite.updateWorldMatrix(true, false);
  _msgWorldPos.setFromMatrixPosition(sprite.matrixWorld);
  _msgLocalPos.copy(_msgWorldPos).applyMatrix4(camera.matrixWorldInverse);
  const zDepth = -_msgLocalPos.z;
  if (!Number.isFinite(zDepth) || zDepth <= 0.05) {
    sprite.scale.set(baseW, baseH, 1);
    return 1;
  }
  const fovRad = THREE.MathUtils.degToRad(camera.fov);
  const viewH = 2 * zDepth * Math.tan(fovRad * 0.5);
  const viewW = viewH * (Number.isFinite(camera.aspect) && camera.aspect > 0 ? camera.aspect : 16 / 9);
  if (!(viewW > 0) || !(viewH > 0)) {
    sprite.scale.set(baseW, baseH, 1);
    return 1;
  }
  const scaleFactor = Math.min(1, (maxWidthFraction * viewW) / baseW, (maxHeightFraction * viewH) / baseH);
  sprite.scale.set(baseW * scaleFactor, baseH * scaleFactor, 1);
  return scaleFactor;
}

/** Restores a floating word sprite to its unscaled world-space size (used before XR eye draws). */
export function restoreFloatingWordSpriteScale(sprite: THREE.Sprite): void {
  const base = sprite.userData?.baseWorldScale as [number, number] | undefined;
  if (Array.isArray(base) && base.length >= 2 && base[0] > 0 && base[1] > 0) {
    sprite.scale.set(base[0], base[1], 1);
  }
}

export {
  isToolWithWalker,
  MESSAGE_FONT_FAMILY,
  MESSAGE_FONT_LICENSE,
  MESSAGE_FONT_PACKAGE,
  MESSAGE_FONT_STYLE,
  MESSAGE_FONT_URL,
  MESSAGE_FONT_WEIGHT,
  ensureMessageFontLoaded,
  getLoadedMessageFontFaces,
  isMessageFontLoadedInBrowser,
  type LoadedFontFaceSummary,
};

export {
  DEFAULT_HANDS_SEED,
  buildBronzeKey,
  buildExplorerBrush,
  buildExplorerHand,
  buildExplorerHandsPair,
  buildGoldMask,
  buildHandsRig,
  buildPitchTorch,
  buildPryBar,
  buildSunDisc,
  buildToolMesh,
  buildTorchHolderMesh,
  measureAssetMetrics,
  type AssetMetrics,
  type BrushAsset,
  type ExplorerHandAsset,
  type ExplorerHandOptions,
  type ExplorerHandsPair,
  type GoldMaskAsset,
  type HandGripPose,
  type HandSide,
  type HandsBuildOptions,
  type HandsRigAsset,
  type KeyAsset,
  type PryBarAsset,
  type SunDiscAsset,
  type TorchAsset,
  type TorchHolderAsset,
  type TorchHolderOptions,
  type TorchHolderVariant,
} from './models';
export { HandsMaterialLibrary } from './textures';
