// The live tick of the walk (kit/05-ARCHITECTURE.md, The state): one code path for the desktop's keys and mouse
// and for what a headset session tracks. The engine calls these; a node test can call them with no page.
// No wall clock and no chance: the state changes from the inputs alone.
import { areaIdAtPosition, BRIDGE_SHAFT, escapeCeilingChunkColliders, fallsIntoBridgeShaft, floorHeightAt, hitBridgeBlade, keyRoomSide, LAYOUT_AREAS, overBridgeShaft, resolveHorizontalCollision, syncBridgeBladeColliders, syncEscapeFallenColumnColliders, syncScorpionCollider, type BoxCollider } from '../scenes/colliders';
import { GALLERY_TORCHES, type GalleryTorchSpec } from '../world/gallery/spec';
import { PILLARS_MIRRORS, PILLARS_OIL_TROUGHS } from '../world/pillars/spec';
import { distanceToPillarsOilTrough, PILLARS_TROUGH_TOUCH_M } from '../world/pillars/oilTroughTouchUse';
import { KEYROOM_GEAR_RECESS, KEYROOM_TORCHES } from '../world/keyroom/spec';
import { BRIDGE_SOLIDS } from '../world/bridge/spec';
import { BURIAL_FIRE_TROUGHS, BURIAL_MASK, BURIAL_SARCOPHAGUS } from '../world/burial/spec';
import { distanceToBurialOilTrough, BURIAL_OIL_TOUCH_M } from '../world/burial/oilTouchLight';
import { burialMaskHandReach } from '../world/burial/maskGrabReach';
import { clearPendingMaskLift, rememberPendingMaskLift, tryFirePendingDesktopMaskLift } from '../world/burial/pendingMaskLift';
import {
  canDesktopStrikeScorpion,
  chooseDesktopGalleryTarget,
  DESKTOP_SCORPION_STRIKE_REACH_M,
  isScorpionStrikingWalker,
  SCORPION_APPROACH_PROMPT_REACH_M,
} from './desktopEncounter';
import { TREASURY_AMPHORAE, TREASURY_AREA_ID, TREASURY_CHESTS, TREASURY_GOLD_HEAP } from '../world/treasury/spec';
import { keepOnCampSand } from '../world/camp/campSandEdge';
import { campHiddenCrateToolM, campMapDropsOnTable, campMapWinsPress, carryCampMap, dropCampMap, isCampMapHeld, takeCampMap } from '../world/camp/campMap';
import { campCrateContestDistance, pressCampCrate } from '../world/camp/campCrates';
import { CAMP_CRATE_BAR_TOUCH_M, CAMP_LAMP_TOUCH_M, campLampPressLights } from '../world/camp/campTouchUse';
import { clearReadDistanceM, showBlockedPressWords, showWrongToolWords, tidyPressWords } from './press-words';
import { treasuryChestTouchDistanceM } from '../world/treasury/spec';
import {
  RAMP_AREA_ID,
  RAMP_BRAZIER,
  RAMP_FIRE_LIGHT_REACH_M,
  RAMP_TRAP_PRYBAR_REACH_M,
  RAMP_TRAP_REARM_WAIT_S,
  RAMP_TRAP_STONE,
  RAMP_WALL_TORCHES,
  isOnRampTrapStone,
} from '../world/ramp/spec';
import {
  ALL_TOOL_IDS,
  IRON_TORCH_HOLDERS,
  MESSAGE_VISUAL_STYLE,
  canRideOnWalker,
  dropTool,
  embedSunDiscInDoorSlab,
  evaluateDoorSealGate,
  holsterTool,
  lightWalkerTorch,
  markToolUnreachable,
  pickUpTool,
  placeTorchInHolder,
  stepToolSystem,
  takeTorchFromHolder,
  type ToolId,
  type Vec3,
  type WorldMessagePlacement,
} from '../hands/tools';
import { checkTransitionTools, isToolWithWalker, type HandSlot } from './state-table';
import type { FullWalkState, WalkSimulation } from './simulation';
import { followLiveStates } from './live-states';
import { handMatchesAction, pickBeltToolForTask, type BeltCandidate } from './hand-action-routing';
import {
  DESKTOP_VIEW_HALF_ANGLE_RAD,
  GALLERY_TORCH_REACH_M,
  findNearestUnlitGalleryTorchInView,
  isTargetInWalkerView,
  pickBridgeDesktopTarget,
  pickBurialDesktopTarget,
  pickGalleryDesktopTarget,
  pickKeyRoomDesktopTarget,
  pickPillarsDesktopTarget,
  pickPrimaryInteractionTarget,
  pickRampTarget,
  type InteractionTargetKind,
  type PickTargetOptions,
  type PickedInteractionTarget,
} from './target-picker';

export {
  DESKTOP_VIEW_HALF_ANGLE_RAD,
  GALLERY_TORCH_REACH_M,
  findNearestUnlitGalleryTorchInView,
  isTargetInWalkerView,
  pickBridgeDesktopTarget,
  pickBurialDesktopTarget,
  pickGalleryDesktopTarget,
  pickKeyRoomDesktopTarget,
  pickPillarsDesktopTarget,
  pickPrimaryInteractionTarget,
  pickRampTarget,
  type InteractionTargetKind,
  type PickTargetOptions,
  type PickedInteractionTarget,
};

/** 3D touch radius from a hand holding a lit torch to a Gallery wall torch's fire point (SP18). */
export const GALLERY_TORCH_TOUCH_RADIUS_M = 0.85;

function hasCarriedLitTorch(state: FullWalkState): boolean {
  const torch = state.tools.inventory.torch;
  if (!torch.lit) return false;
  if (torch.location === 'main_hand' || torch.location === 'other_hand') return true;
  return torch.location === 'rides_at' && state.tools.torchHolderId === null;
}

/** Ruling 538rj item 5 (494rl): only a lit torch held in a hand may light oil troughs or basins. */
function hasHeldLitTorch(state: FullWalkState): boolean {
  const torch = state.tools.inventory.torch;
  return torch.lit && (torch.location === 'main_hand' || torch.location === 'other_hand');
}

export function findNearestUnlitGalleryTorch(
  x: number,
  z: number,
  litFlags: readonly boolean[],
  maxDistM: number,
): GalleryTorchSpec | null {
  let best: GalleryTorchSpec | null = null;
  let bestDist = maxDistM;
  for (const t of GALLERY_TORCHES) {
    if (litFlags[t.index]) continue;
    const d = Math.hypot(x - t.x, z - t.z);
    if (d <= bestDist) {
      bestDist = d;
      best = t;
    }
  }
  return best;
}

export function isWithinGalleryTorchTouch(
  handWorldPos: Vec3,
  t: GalleryTorchSpec,
  touchRadiusM = GALLERY_TORCH_TOUCH_RADIUS_M,
): boolean {
  const d3 = Math.hypot(
    handWorldPos[0] - t.firePoint[0],
    handWorldPos[1] - t.firePoint[1],
    handWorldPos[2] - t.firePoint[2],
  );
  if (d3 <= touchRadiusM) return true;
  // Order 391: Gallery wall torches sit 2.5 m above the floor (y = -1.0, bracket y = -1.5) beside plinths.
  // Allow a raised lit torch (shoulder/head height, y >= -2.15, never waist-height walk-by at y = -2.6)
  // within 0.95 m horizontally of the torch bracket to light it naturally in tracked-hands VR.
  return (
    Math.hypot(handWorldPos[0] - t.x, handWorldPos[2] - t.z) <= 0.95 &&
    handWorldPos[1] >= t.y - 0.65 &&
    handWorldPos[1] <= t.firePoint[1] + 0.65
  );
}

/**
 * SP18: in XR, touching a Gallery wall torch's flame point with a hand holding the lit torch lights it directly.
 */
export function tryTouchLightGalleryTorch(
  sim: WalkSimulation,
  handWorldPos: Vec3,
  touchRadiusM = GALLERY_TORCH_TOUCH_RADIUS_M,
): { action: string; detail: string } | null {
  const s = sim.state;
  if (s.areaId !== '7' || !s.tools.inventory.torch.lit) return null;
  const m = s.mechanisms;
  let best: GalleryTorchSpec | null = null;
  let bestDist = Infinity;
  for (const t of GALLERY_TORCHES) {
    if (m.galleryTorchesLit[t.index]) continue;
    if (!isWithinGalleryTorchTouch(handWorldPos, t, touchRadiusM)) continue;
    const d = Math.hypot(
      handWorldPos[0] - t.firePoint[0],
      handWorldPos[1] - t.firePoint[1],
      handWorldPos[2] - t.firePoint[2],
    );
    if (d < bestDist) {
      bestDist = d;
      best = t;
    }
  }
  if (!best) return null;
  sim.performAction({ kind: 'action', action: 'light_gallery_torches', torchIndices: [best.index] });
  return {
    action: 'light_gallery_torch',
    detail: `Lit gallery wall torch (${best.side} pillar ${best.pillarNumber})`,
  };
}

/** The move and turn asked for in a tick. The keys, the mouse, the sticks and the head all fill this one shape. */
export interface LiveMoveInput {
  forward: number;
  right: number;
  turn: number;
  run: boolean;
  yawDelta?: number;
  pitchDelta?: number;
  /** A session only: the head's own step across the floor since the last stepped frame, world metres [dx, dz]. */
  headShift?: readonly [number, number];
}

/** The numbers of `config/showcase.json` the live tick reads. */
export interface LiveNumbers {
  tickHz: number;
  bodyWidthM: number;
  eyeHeightM: number;
  walkSpeedMps: number;
  runSpeedMps: number;
  smoothDegreesPerSecond: number;
  /** config walk.reach.doorSealM: how near the walker stands to the shut door seal of the tomb front to have reached it. */
  doorSealReachM: number;
  /** config walk.reach.ironHolderDesktopM: how near he stands to an iron torch holder for the desktop keys to answer. */
  ironHolderDesktopReachM: number;
}

/** The two reaches that `config/showcase.json` holds under walk.reach (Ruling 538mi item 2). */
export type LiveReach = Pick<LiveNumbers, 'doorSealReachM' | 'ironHolderDesktopReachM'>;

/** Where the Hall of Pillars oil troughs are lit from at the doorway approach, on the floor plan [x, z]. */
export const PILLARS_TROUGH_POINT: readonly [number, number] = [-1.9, -29.6];
/** How near the walker must stand to the doorway trough point, in metres on the floor plan. */
export const PILLARS_TROUGH_REACH_M = 3.5;
/** How near the walker must stand to either oil trough's centerline along the Hall of Pillars aisle, in metres (1.55 m from the trough's inner edge, covering standing beside the rim, far end, and mirrors while leaving the center aisle out of reach). */
export const PILLARS_TROUGH_SEGMENT_REACH_M = 1.85;
/** Aisle-side half-width limit so the Treasury room behind the right trough (x >= 4.0) stays out of reach. */
const PILLARS_TROUGH_AISLE_MAX_X = 3.2;

/** Floor-plan line segments [x, zMin, zMax] derived from the Hall of Pillars oil trough geometry. */
export const PILLARS_TROUGH_SEGMENTS: readonly { readonly id: string; readonly x: number; readonly zMin: number; readonly zMax: number }[] =
  PILLARS_OIL_TROUGHS.map((t) => ({
    id: t.id,
    x: t.centre[0],
    zMin: t.centre[2] - t.size[2] / 2,
    zMax: t.centre[2] + t.size[2] / 2,
  }));

/** Nearest floor-plan point on any Hall of Pillars oil trough segment and its 2D distance in metres. */
export function nearestPillarsTroughPoint(x: number, z: number): { x: number; z: number; distance: number } {
  let bestX = PILLARS_TROUGH_POINT[0];
  let bestZ = PILLARS_TROUGH_POINT[1];
  let bestDist = Infinity;
  for (const seg of PILLARS_TROUGH_SEGMENTS) {
    const cz = Math.max(seg.zMin, Math.min(seg.zMax, z));
    const d = Math.hypot(x - seg.x, z - cz);
    if (d < bestDist) {
      bestDist = d;
      bestX = seg.x;
      bestZ = cz;
    }
  }
  return { x: bestX, z: bestZ, distance: bestDist };
}

/**
 * Ruling 538mm + Order 275: the oil troughs answer by distance to the nearest trough segment anywhere along
 * the Hall of Pillars aisle (excluding the Treasury side behind the right trough), and also from the ramp's
 * doorway stand point just outside z = -28.0. The action and its prompt both ask this one question.
 */
export function withinPillarsTroughReach(x: number, z: number): boolean {
  if (z <= -28.0 && Math.abs(x) <= PILLARS_TROUGH_AISLE_MAX_X) {
    if (nearestPillarsTroughPoint(x, z).distance < PILLARS_TROUGH_SEGMENT_REACH_M) {
      return true;
    }
  }
  return Math.hypot(PILLARS_TROUGH_POINT[0] - x, PILLARS_TROUGH_POINT[1] - z) < PILLARS_TROUGH_REACH_M;
}

export function liveNumbers(config: any): LiveNumbers {
  return {
    tickHz: config.clock.tickHz,
    bodyWidthM: config.walk.bodyWidthM,
    eyeHeightM: config.walk.eyeHeightM,
    walkSpeedMps: config.walk.walkSpeedMps,
    runSpeedMps: config.walk.runSpeedMps,
    smoothDegreesPerSecond: config.walk.turn.smoothDegreesPerSecond,
    doorSealReachM: config.walk.reach.doorSealM,
    ironHolderDesktopReachM: config.walk.reach.ironHolderDesktopM,
  };
}

/** A hand that grips, uses or lets go, and where it is in the world. Without it, the desktop's press. */
export interface LiveHand {
  hand: HandSlot;
  at: Vec3;
  /** True: the press is a use alone and picks nothing up (a controller's trigger). */
  useOnly?: boolean;
  /** Session input kind when called from a headset frame ('hand' | 'controller'). */
  handKind?: 'hand' | 'controller';
  /** World-space forward unit vector of the pressing hand/controller (Ruling 538rw). */
  forward?: Vec3;
  /** Ruling 538uw (494xq): a session's tracked head, its height over the floor under the walker; the riding height is taken from it. */
  headHeightM?: number;
}

/**
 * How near a tracked hand must be to a thing, its riding place or an iron holder to take it or set it there.
 * It has no key in `config/showcase.json`: the builder's number, as the desktop's 3.2 m below is.
 */
export const HAND_REACH_M = 0.35;
/** Order 406: tracked-hand / controller 3D reach to the Blade Bridge pull chain on the east wall (matches mirror/prop 0.7 m comfort reach). */
export const BRIDGE_CHAIN_HAND_REACH_M = 0.75;
/**
 * Order 384: 3D reach from a tracked hand or controller to a golden burial mask dropped on dry ground
 * during escape, so a standing or seated headset player can pick it back up without kneeling to the floor.
 */
export const DROPPED_MASK_HAND_REACH_M = 1.25;
/** Order 384: plain-language prompt when an escaping player approaches the canyon mouth without the golden mask. */
export const ESCAPE_CANYON_MISSING_MASK_TEXT = 'You left the golden mask behind. Go back and pick it up.';
export const ESCAPE_CANYON_RETURNING_MASK_TEXT = 'The golden mask is returning to your hand.';
export const ESCAPE_CANYON_MISSING_MASK_Z_MIN = 24.0;
/** Where the things that ride on the walker ride, above the floor under him (src/hands/tools.ts, syncCarriedPositions): never above this. */
const RIDE_HEIGHT_M = 0.9;
/** Ruling 538uw (494xq): the head's height at which they ride at RIDE_HEIGHT_M; how far they come down for each metre the head comes down; their lowest. */
export const RIDE_HEAD_HEIGHT_M = 1.6;
export const RIDE_DROP_PER_HEAD_M = 0.75;
export const RIDE_HEIGHT_MIN_M = 0.3;
/**
 * Ruling 538uw (494xq): the riding height, taken from the head's height over the floor under the walker. Head at
 * 1.6 m or higher, or no head given (the desktop): 0.9 m. Head at 1.2 m: 0.6 m. Head at 0.9 m: 0.375 m.
 */
export function rideHeightM(headHeightM?: number): number {
  if (headHeightM === undefined || !Number.isFinite(headHeightM)) return RIDE_HEIGHT_M;
  const lowerM = Math.max(0, RIDE_HEAD_HEIGHT_M - headHeightM) * RIDE_DROP_PER_HEAD_M;
  return Math.max(RIDE_HEIGHT_MIN_M, RIDE_HEIGHT_M - lowerM);
}
/** Reach, on the floor plan, from the walker to a hall-of-pillars mirror on its stand (centres from world/layout.json area 4). */
export const PILLARS_MIRROR_REACH_M = 3.2;

/** Area 5 (Blade Bridge) oil basin lip and 3D torch-touch reach (Ruling 538rl item 4). */
export const BRIDGE_OIL_BASIN_LIP: Vec3 = [-2.3, -3.1, -55.2];
export const BRIDGE_OIL_BASIN_TOUCH_M = 0.65;
/**
 * Vertical touch reach above the Blade Bridge oil basin rim (top at y = -3.10, 0.40 m above floor -3.5)
 * when holding a 0.624 m lit torch directly over the basin (horizontal <= 0.40 m).
 * Matches BURIAL_OIL_TOUCH_M (0.85 m) so a standing VR player lights the basin at waist height without crouching,
 * while horizontal walk-by passes at >= 0.80 m still stay unlit.
 */
export const BRIDGE_OIL_BASIN_SURFACE_TOUCH_M = 0.85;
function isWithinBridgeOilBasinTouch(at: Vec3): boolean {
  if (dist3d(at, BRIDGE_OIL_BASIN_LIP) <= BRIDGE_OIL_BASIN_TOUCH_M) return true;
  if (distToBox3d(BRIDGE_SOLIDS.oilBasin.centre, BRIDGE_SOLIDS.oilBasin.size, at) <= CAMP_LAMP_TOUCH_M) return true;
  const c = BRIDGE_SOLIDS.oilBasin.centre;
  const s = BRIDGE_SOLIDS.oilBasin.size;
  const dx = Math.max(0, Math.abs(at[0] - c[0]) - s[0] * 0.5);
  const dz = Math.max(0, Math.abs(at[2] - c[2]) - s[2] * 0.5);
  const dy = at[1] - (c[1] + s[1] * 0.5);
  return Math.hypot(dx, dz) <= 0.4 && dy >= 0 && dy <= BRIDGE_OIL_BASIN_SURFACE_TOUCH_M;
}
/**
 * 3D hand grab reach to the pry bar wedged in the Key Room gear recess (bp at x = -2.76, 0.16 m inside
 * the west wall face x = -2.60). Covers the protruding 0.65 m pry-bar handle so VR hands/controllers can
 * pull it free without shoving past the wall face.
 */
export const KEYROOM_PRYBAR_PULL_HAND_REACH_M = 0.65;
/**
 * Hip-slot offsets in walker-local space (`right` along +X when yaw = 0, `forward` along -Z when yaw = 0).
 * Keeping belt/pack tools at waist centre preserves centre-waist grab order while placing the tomb key
 * at the left-hip canvas satchel so a headset hand reaching to the left hip pulls the key directly
 * without being blocked behind pry bar, sun disc, or brush.
 */
export const RIDING_SLOT_OFFSETS: Readonly<Partial<Record<ToolId, { right: number; forward: number }>>> = {
  key: { right: -0.16, forward: 0.08 },
  brush: { right: 0.155, forward: -0.085 },
};

export function ridingToolWorldPosition(
  walker: { x: number; y: number; z: number; yaw: number },
  id: ToolId,
  fallback: Vec3,
  rideM: number = RIDE_HEIGHT_M,
): Vec3 {
  const off = RIDING_SLOT_OFFSETS[id];
  if (off) {
    const cosY = Math.cos(walker.yaw);
    const sinY = Math.sin(walker.yaw);
    return [
      walker.x + cosY * off.right - sinY * off.forward,
      walker.y + rideM,
      walker.z - sinY * off.right - cosY * off.forward,
    ];
  }
  return fallback;
}
const heroChest = TREASURY_CHESTS.find((chest) => chest.isHeroOpenable)!;
const chestRoom = LAYOUT_AREAS.find((area) => area.id === TREASURY_AREA_ID)!.bounds;
/** Aim at the rim of the same chest the renderer builds, in world space. */
export const TREASURY_CHEST_INTERACT_POS: Vec3 = [
  heroChest.centre[0], heroChest.centre[1] + heroChest.size[1] / 2, heroChest.centre[2],
];
/** Reach from the walker's carry height for a desktop press (covers the straight-in stop against the lower-left chest at 1.81 m). */
export const TREASURY_CHEST_DESKTOP_REACH_M = 2.2;
/** Maximum 3D reach from a tracked hand to the hero chest rim/jewel centre (0.25 m half-depth + 0.35 m HAND_REACH_M). */
export const TREASURY_CHEST_HAND_REACH_M = 0.6;
/** Interactive coins spot at the south-west edge of TREASURY_GOLD_HEAP (world/layout.json Area 4a). */
export const TREASURY_COINS_INTERACT_POS: Vec3 = [
  TREASURY_GOLD_HEAP.centre[0] - 0.382,
  TREASURY_GOLD_HEAP.centre[1] + 0.1,
  TREASURY_GOLD_HEAP.centre[2] + TREASURY_GOLD_HEAP.size[2] * 0.5 - 0.1,
];
/** Interactive clay pot spot beside the south-wall clay jars cluster (world row is silent on loose pots; placed beside the clay jars). */
export const TREASURY_POT_INTERACT_POS: Vec3 = [8.45, -3.2, -37.85];
/** Reach for Area 4a interactive jars, pot, and coins (Ruling 538rf 494qu). */
export const TREASURY_PROP_HAND_REACH_M = 0.7;
export const TREASURY_PROP_DESKTOP_REACH_M = 0.8;

interface TreasuryPropRuntime {
  brokenJarIds: Set<string>;
  potState: 'intact' | 'held' | 'broken';
}

const treasuryPropStateMap = new WeakMap<FullWalkState, TreasuryPropRuntime>();

function treasuryPropRuntime(s: FullWalkState): TreasuryPropRuntime {
  let st = treasuryPropStateMap.get(s);
  if (!st) {
    st = { brokenJarIds: new Set<string>(), potState: 'intact' };
    treasuryPropStateMap.set(s, st);
  }
  return st;
}

/**
 * Additive Area 4a interactive props handler (Ruling 538rf 494qu): big storage jars (TREASURY_AMPHORAE),
 * clay pot at TREASURY_GOLD_HEAP edge, and coins at TREASURY_GOLD_HEAP. Works on controllers, tracked hands,
 * and desktop; emits the WalkEvents Sound wired for pack_core cues P07/P09/P10/P12/P17.
 */
function interactTreasuryProps(
  s: FullWalkState,
  pos: Vec3,
  by?: LiveHand,
): { action: string; detail: string } | null {
  const rt = treasuryPropRuntime(s);
  const reach = by ? TREASURY_PROP_HAND_REACH_M : TREASURY_PROP_DESKTOP_REACH_M;
  const distTo = (tx: number, ty: number, tz: number) =>
    by
      ? Math.hypot(tx - by.at[0], ty - by.at[1], tz - by.at[2])
      : Math.hypot(tx - pos[0], tz - pos[2]);

  // 1. Three big clay storage jars (TREASURY_AMPHORAE from world/layout.json)
  let bestJar: (typeof TREASURY_AMPHORAE)[number] | null = null;
  let bestJarD = Infinity;
  for (const jar of TREASURY_AMPHORAE) {
    if (rt.brokenJarIds.has(jar.id)) continue;
    const d = distTo(jar.centre[0], jar.centre[1] + 0.1, jar.centre[2]);
    if (d <= reach && d < bestJarD) {
      bestJar = jar;
      bestJarD = d;
    }
  }
  if (bestJar) {
    rt.brokenJarIds.add(bestJar.id);
    s.events.push({ tick: s.tick, type: 'mechanism', cue: 'P12', detail: 'treasury_jar_break' });
    s.events.push({ tick: s.tick, type: 'mechanism', cue: 'P11', detail: 'treasury_shards_scatter' });
    return { action: 'break_treasury_jar', detail: `Broke treasury jar: ${bestJar.id}` };
  }

  // 2. Clay pot at TREASURY_GOLD_HEAP edge (pickup -> smash, or pry bar break)
  if (rt.potState !== 'broken') {
    const potD = distTo(TREASURY_POT_INTERACT_POS[0], TREASURY_POT_INTERACT_POS[1], TREASURY_POT_INTERACT_POS[2]);
    if (potD <= reach) {
      const hasPrybar = isToolWithWalker(s.tools.inventory.prybar, false);
      const desktopPrybarInHand = !by && s.tools.inventory.prybar.location === 'main_hand';
      if (rt.potState === 'intact' && ((hasPrybar && by?.useOnly) || desktopPrybarInHand)) {
        rt.potState = 'broken';
        s.events.push({ tick: s.tick, type: 'mechanism', cue: 'P10', detail: 'treasury_pot_prybar_break' });
        s.events.push({ tick: s.tick, type: 'mechanism', cue: 'P11', detail: 'treasury_shards_scatter' });
        return { action: 'break_treasury_pot_prybar', detail: 'Broke treasury clay pot with pry bar' };
      }
      if (rt.potState === 'intact') {
        rt.potState = 'held';
        s.events.push({ tick: s.tick, type: 'tool', cue: 'P07', detail: 'treasury_pot_pickup' });
        return { action: 'pickup_treasury_pot', detail: 'Picked up treasury clay pot' };
      }
      rt.potState = 'broken';
      s.events.push({ tick: s.tick, type: 'mechanism', cue: 'P09', detail: 'treasury_pot_smash' });
      s.events.push({ tick: s.tick, type: 'mechanism', cue: 'P11', detail: 'treasury_shards_scatter' });
      return { action: 'smash_treasury_pot', detail: 'Smashed treasury clay pot on stone' };
    }
  }

  // 3. Coins at TREASURY_GOLD_HEAP (repeatable)
  const coinsD = distTo(TREASURY_COINS_INTERACT_POS[0], TREASURY_COINS_INTERACT_POS[1], TREASURY_COINS_INTERACT_POS[2]);
  if (coinsD <= reach) {
    s.events.push({ tick: s.tick, type: 'tool', cue: 'P17', detail: 'treasury_coins_drop' });
    s.events.push({ tick: s.tick, type: 'tool', cue: 'P18', detail: 'treasury_coin_single_drop' });
    return { action: 'drop_treasury_coins', detail: 'Poured treasury coins' };
  }

  return null;
}

/** Additive Area 4a prompts for interactive jars, clay pot, and coins (Ruling 538rf 494qu). */
function treasuryPropPrompts(
  state: FullWalkState,
  add: (thing: ToolId, text: string, x: number, y: number, z: number, maxDist?: number) => void,
): void {
  const rt = treasuryPropRuntime(state);
  const w = state.walker;
  let nearestJar: (typeof TREASURY_AMPHORAE)[number] | null = null;
  let nearestJarD = Infinity;
  for (const jar of TREASURY_AMPHORAE) {
    if (rt.brokenJarIds.has(jar.id)) continue;
    const d = Math.hypot(jar.centre[0] - w.x, jar.centre[2] - w.z);
    if (d <= TREASURY_PROP_DESKTOP_REACH_M && d < nearestJarD) {
      nearestJar = jar;
      nearestJarD = d;
    }
  }
  if (nearestJar) {
    add('prybar', 'E: Break clay jar', nearestJar.centre[0], -2.6, nearestJar.centre[2], TREASURY_PROP_DESKTOP_REACH_M);
  }
  if (rt.potState !== 'broken') {
    const label = rt.potState === 'held' ? 'E: Smash clay pot' : 'E: Pick up clay pot';
    add('prybar', label, TREASURY_POT_INTERACT_POS[0], -2.7, TREASURY_POT_INTERACT_POS[2], TREASURY_PROP_DESKTOP_REACH_M);
  }
  add('disc', 'E: Pour coins', TREASURY_COINS_INTERACT_POS[0], -2.7, TREASURY_COINS_INTERACT_POS[2], TREASURY_PROP_DESKTOP_REACH_M);
}

/**
 * A blade of the bridge that swings into a walker who stands in its path reaches him as it reaches one who walks
 * into it (kit/02-SUBJECT.md line 292: "A blade, or a fall from the bridge"; config/showcase.json, walk.note: the
 * body's shape "is what a dart, a blade, a creature's strike or a falling piece touches"). `moveTo` asks only on a
 * tick with a stride, so a walker who stood still in a blade's line was passed through. Not in the escape, where no
 * blade strikes.
 */
function bladeReachesStandingWalker(sim: WalkSimulation, colliders: readonly BoxCollider[], n: LiveNumbers): void {
  const w = sim.state.walker;
  const m = sim.state.mechanisms;
  if (m.escapeActive || !overBridgeShaft(w.x, w.z)) return;
  syncBridgeBladeColliders(colliders, m.bladeAnglesRad, m.bladeFallen);
  if (!hitBridgeBlade(w.x, w.y, w.z, n.bodyWidthM * 0.5, n.eyeHeightM, colliders)) return;
  sim.triggerSetBack('sb_bridge_blade');
  sim.state.areaId = areaIdAtPosition(w.x, w.z);
}

/**
 * Maximum horizontal distance per collision substep (Ruling 538rh / 494ra).
 * Every closed or held door slab is at least 0.20 m thick; stepping at most 0.08 m per substep ensures no
 * room-scale head shift or stride can tunnel through any closed or held door or thin wall.
 */
const MAX_COLLISION_SUBSTEP_M = 0.08;

function moveTo(sim: WalkSimulation, colliders: readonly BoxCollider[], n: LiveNumbers, x: number, z: number): void {
  const w = sim.state.walker;
  const totalDx = x - w.x;
  const totalDz = z - w.z;
  const totalDist = Math.hypot(totalDx, totalDz);
  const maxStep = Math.min(MAX_COLLISION_SUBSTEP_M, Math.max(0.02, n.bodyWidthM * 0.2));
  if (totalDist <= maxStep) {
    moveToSingleStep(sim, colliders, n, x, z);
    return;
  }
  const substeps = Math.ceil(totalDist / maxStep);
  const stepX = totalDx / substeps;
  const stepZ = totalDz / substeps;
  const startSetBacks = sim.state.danger.setBackCount;
  for (let i = 0; i < substeps; i++) {
    const prevX = w.x;
    const prevZ = w.z;
    moveToSingleStep(sim, colliders, n, prevX + stepX, prevZ + stepZ);
    if (sim.state.danger.setBackCount !== startSetBacks) return;
    // If blocked cleanly on both axes, further substeps along the same vector cannot pass the barrier.
    if (Math.hypot(w.x - prevX, w.z - prevZ) < 1e-6) return;
  }
}

function moveToSingleStep(sim: WalkSimulation, colliders: readonly BoxCollider[], n: LiveNumbers, x: number, z: number): void {
  [x, z] = keepOnCampSand(x, z); // the dig camp's drawn sand ends: he stops short of its three open sides
  const w = sim.state.walker;
  const m = sim.state.mechanisms;
  syncBridgeBladeColliders(colliders, m.bladeAnglesRad, m.bladeFallen);
  syncScorpionCollider(colliders, m.scorpionEmerged, m.scorpionDefeated, m.escapeActive, m.scorpionPosition);
  syncEscapeFallenColumnColliders(colliders, m.escapeActive, m.escapePillarsFallen);
  if (!m.escapeActive && hitBridgeBlade(x, w.y, z, n.bodyWidthM * 0.5, n.eyeHeightM, colliders)) {
    sim.triggerSetBack('sb_bridge_blade');
    sim.state.areaId = areaIdAtPosition(w.x, w.z);
    return;
  }
  const activeChunks = escapeCeilingChunkColliders(m.escapeActive, w.z);
  const effectiveColliders = activeChunks.length > 0 ? [...colliders, ...activeChunks] : colliders;
  const res = resolveHorizontalCollision(x, w.y, z, n.bodyWidthM * 0.5, n.eyeHeightM, effectiveColliders, { x: w.x, z: w.z });
  // The shaft under the blade bridge (world/layout.json, area 5, "Shaft"): a walker who steps off a ledge's edge or
  // off the bridge's side has fallen, and is set back to the start of the bridge (kit/02-SUBJECT.md line 292:
  // "A blade, or a fall from the bridge | The near ledge, at the start of the bridge: [0, -3.5, -55.0]").
  if (fallsIntoBridgeShaft(res.x, res.z, m.bridgeSwingProgress, m.escapeActive ? m.escapeBridgeSegmentsBroken : 0)) {
    const escapeSb =
      m.escapeFurthestRoom === 'bridge' || m.escapeFurthestRoom === 'outside'
        ? 'sb_escape_bridge_fall'
        : `sb_escape_${m.escapeFurthestRoom}`;
    sim.triggerSetBack(m.escapeActive ? escapeSb : 'sb_bridge_fall');
    sim.state.areaId = areaIdAtPosition(w.x, w.z);
    return;
  }
  w.x = res.x;
  w.z = res.z;
  w.y = floorHeightAt(res.x, res.z);
  w.eyeY = w.y + n.eyeHeightM;
  sim.state.areaId = areaIdAtPosition(w.x, w.z);
  // The raised stone of the entry ramp (SP11): a foot on it fires the darts and the walker is set back to the top
  // of the ramp. Pressed first with the pry bar it is spent and safe. The trap is of the way in, not of the escape.
  if (!m.escapeActive && !m.dartStonePressed && sim.state.areaId === RAMP_AREA_ID && isOnRampTrapStone(w.x, w.z)) {
    sim.performAction({ kind: 'action', action: 'step_on_dart_stone' });
    // State table, sb_ramp_dart: "Trap resets ready to trigger again." The stone stays down and the darts stay in
    // the far wall for the wait, then `stepOneTick` makes the trap ready. The fires stay lit and the tools stay.
    m.rampTrapRearmAtS = sim.state.elapsedSeconds + RAMP_TRAP_REARM_WAIT_S;
    sim.state.areaId = areaIdAtPosition(w.x, w.z);
    return;
  }
  const maskLoc = sim.state.tools.inventory.mask.location;
  const maskInHand = maskLoc === 'main_hand' || maskLoc === 'other_hand';
  if (m.escapeActive && maskInHand && w.z >= 28.5 && sim.state.stateId !== 'escape_canyon_mouth') {
    sim.performAction({ kind: 'action', action: 'transition_state', targetStateId: 'escape_canyon_mouth' });
  }
}

/**
 * How near the walker stands to a key room wall torch to light it with the torch in his hand, on the floor plan
 * (kit/02-SUBJECT.md, Lighting fires: "Wall torches and braziers catch when touched and stay lit"). It has no key in
 * `config/showcase.json`: the builder's number, an arm and a torch from the wall.
 */
export const KEYROOM_WALL_TORCH_REACH_M = 2.0;

/** How far from the walker the desktop's press picks a lying thing up, on the floor plan. */
export const DESKTOP_PICKUP_REACH_M = 3.2;

/**
 * How near the middle of his view a thing must be for the walker to aim at it: the angle between where he looks
 * and the line from his eye to the thing (Ruling 538mr). It has no key in `config/showcase.json`: the builder's
 * number, 20 degrees, inside the half height of every desktop view.
 */
export const KEYROOM_AIM_CONE_RAD = 0.35;

/** The angle between where the walker looks and the line from his eye to a point in the world, in radians. */
export function aimAngleTo(state: FullWalkState, point: readonly [number, number, number]): number {
  const w = state.walker;
  const cosPitch = Math.cos(w.pitch);
  // the camera's own turn order (src/core/engine.ts): yaw about the upright, then pitch
  const fx = -Math.sin(w.yaw) * cosPitch, fy = Math.sin(w.pitch), fz = -Math.cos(w.yaw) * cosPitch;
  const dx = point[0] - w.x, dy = point[1] - w.eyeY, dz = point[2] - w.z;
  const len = Math.hypot(dx, dy, dz);
  if (len < 1e-6) return 0;
  return Math.acos(Math.max(-1, Math.min(1, (fx * dx + fy * dy + fz * dz) / len)));
}

/**
 * Forward ray (t >= 0) vs axis-aligned box intersection (slab test).
 * Used by Ruling 538rw to test the head or pressing controller forward ray against the burial mask's own bounds.
 */
export function rayIntersectsBox(
  origin: readonly [number, number, number],
  dir: readonly [number, number, number],
  centre: readonly [number, number, number],
  size: readonly [number, number, number],
): boolean {
  let tMin = 0;
  let tMax = Infinity;
  for (let i = 0; i < 3; i++) {
    const half = size[i] * 0.5;
    const min = centre[i] - half;
    const max = centre[i] + half;
    const d = dir[i];
    if (Math.abs(d) < 1e-8) {
      if (origin[i] < min || origin[i] > max) return false;
    } else {
      const inv = 1 / d;
      let t1 = (min - origin[i]) * inv;
      let t2 = (max - origin[i]) * inv;
      if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
      tMin = Math.max(tMin, t1);
      tMax = Math.min(tMax, t2);
      if (tMin > tMax) return false;
    }
  }
  return tMax >= 0;
}

/**
 * Ruling 538rw + Order 396: true when either the walker's head forward ray or the pressing controller's forward ray
 * intersects the golden burial mask's bounds OR faces the mask within a natural forward cone (~31 deg horizontal,
 * not aimed straight up at the ceiling), so level dais-front trigger presses work while stray presses facing away do not.
 */
function facesBurialMaskCone(origin: Vec3, dir: Vec3): boolean {
  if (dir[1] > 0.35) return false;
  const toX = BURIAL_MASK.centre[0] - origin[0];
  const toZ = BURIAL_MASK.centre[2] - origin[2];
  const toLen = Math.hypot(toX, toZ);
  const dirLen = Math.hypot(dir[0], dir[2]);
  if (toLen < 1e-4 || dirLen < 1e-4) return false;
  return (toX * dir[0] + toZ * dir[2]) / (toLen * dirLen) >= 0.85;
}

export function pointsAtBurialMask(state: FullWalkState, by?: LiveHand): boolean {
  const w = state.walker;
  const cosPitch = Math.cos(w.pitch);
  const headOrigin: Vec3 = [w.x, w.eyeY, w.z];
  const headDir: Vec3 = [-Math.sin(w.yaw) * cosPitch, Math.sin(w.pitch), -Math.cos(w.yaw) * cosPitch];
  if (rayIntersectsBox(headOrigin, headDir, BURIAL_MASK.centre, BURIAL_MASK.boundsSize)) return true;
  if (facesBurialMaskCone(headOrigin, headDir)) return true;
  if (by?.forward && rayIntersectsBox(by.at, by.forward, BURIAL_MASK.centre, BURIAL_MASK.boundsSize)) return true;
  if (by?.forward && facesBurialMaskCone(by.at, by.forward)) return true;
  return false;
}

/**
 * The unlit key room wall torch a press lights from where the walker stands, or -1. His torch is lit and in a hand,
 * he stands inside the room, and the wall torch is in reach: the nearest one, when both are. The press and its
 * prompt both ask here, so they never disagree. Three things come before it:
 * - the key, while it lies on the pedestal and the walker stands nearer to it than to the wall torch;
 * - the key, while it lies dropped within the desktop press's reach, unless he aims at a wall torch in reach:
 *   it is within `KEYROOM_AIM_CONE_RAD` of the middle of his view and nearer the middle than the key; then that
 *   wall torch is the one, nearest or not (Ruling 538mr: the press goes to what he aims at; aiming at neither,
 *   the key comes first). Not for a headset hand (`byHand`), which takes what lies within its own short reach
 *   first;
 * - the gears, while the trap runs and the walker stands where a press jams them.
 * The index is that of `KEYROOM_TORCHES` and of `keyRoomWallTorchesLit`.
 */
export function keyRoomWallTorchInReach(state: FullWalkState, byHand = false): number {
  const torch = state.tools.inventory.torch;
  const m = state.mechanisms;
  const { x, z } = state.walker;
  if (!torch.lit || (torch.location !== 'main_hand' && torch.location !== 'other_hand')) return -1;
  if (keyRoomSide(z) !== 1) return -1;
  if (((m.keyRoomTrapActive && !m.keyRoomGearsJammed) || (m.keyRoomGearsJammed && m.keyRoomDoorsLockedOpen && state.tools.inventory.prybar.location === 'gear_recess')) && Math.hypot(-1.9 - x, -68.8 - z) < 3.5) return -1;
  let best = -1, bestDist = KEYROOM_WALL_TORCH_REACH_M;
  KEYROOM_TORCHES.forEach((spec, i) => {
    if (m.keyRoomWallTorchesLit[i]) return;
    const d = Math.hypot(spec.flamePos[0] - x, spec.flamePos[2] - z);
    if (d <= bestDist) { bestDist = d; best = i; }
  });
  if (best >= 0 && state.tools.inventory.key.location === 'pedestal') {
    const key = state.tools.positions.key;
    if (Math.hypot(key[0] - x, key[2] - z) < bestDist) return -1;
  }
  if (best >= 0 && !byHand && state.tools.inventory.key.location === 'ground') {
    const key = state.tools.positions.key;
    if (Math.hypot(key[0] - x, key[2] - z) < DESKTOP_PICKUP_REACH_M) {
      // of the unlit wall torches in reach, the one nearest the middle of his view
      let aimed = -1, aimedAngle = aimAngleTo(state, key);
      KEYROOM_TORCHES.forEach((spec, i) => {
        if (m.keyRoomWallTorchesLit[i]) return;
        if (Math.hypot(spec.flamePos[0] - x, spec.flamePos[2] - z) > KEYROOM_WALL_TORCH_REACH_M) return;
        const angle = aimAngleTo(state, spec.flamePos);
        if (angle <= KEYROOM_AIM_CONE_RAD && angle < aimedAngle) { aimedAngle = angle; aimed = i; }
      });
      return aimed;
    }
  }
  return best;
}

/**
 * How near the hand that holds the lit torch comes to a key room wall torch's flame point to light it in a session,
 * in three dimensions. No press: the wall torch catches when touched (kit/02-SUBJECT.md, Lighting fires). The same
 * number as the gallery's wall torches use; it has no key in `config/showcase.json`.
 */
export const KEYROOM_WALL_TORCH_TOUCH_M = 0.85;

/**
 * A session: the hand that holds the lit torch touches a key room wall torch and it catches, with no press.
 * `handWorldPos` is that hand in the world. Returns what was lit, or null.
 */
export function tryTouchLightKeyRoomTorch(
  sim: WalkSimulation,
  handWorldPos: Vec3,
  touchRadiusM = KEYROOM_WALL_TORCH_TOUCH_M,
): { action: string; detail: string } | null {
  const s = sim.state;
  const torch = s.tools.inventory.torch;
  if (!torch.lit || (torch.location !== 'main_hand' && torch.location !== 'other_hand')) return null;
  if (keyRoomSide(s.walker.z) !== 1) return null;
  let best = -1, bestDist = touchRadiusM;
  KEYROOM_TORCHES.forEach((spec, i) => {
    if (s.mechanisms.keyRoomWallTorchesLit[i]) return;
    const d = Math.hypot(handWorldPos[0] - spec.flamePos[0], handWorldPos[1] - spec.flamePos[1], handWorldPos[2] - spec.flamePos[2]);
    if (d <= bestDist) { bestDist = d; best = i; }
  });
  if (best < 0) return null;
  s.mechanisms.keyRoomWallTorchesLit[best] = true;
  s.events.push({ tick: s.tick, type: 'mechanism', detail: `key room wall torch lit: ${KEYROOM_TORCHES[best].id}` });
  return { action: 'light_keyroom_torch', detail: `Lit key room wall torch (${KEYROOM_TORCHES[best].label})` };
}

/** Steps `ticks` whole ticks of the live walk from one input. Returns the ticks stepped. */
/**
 * Order 422: near-ledge chasm brink soft stop wherever stepping north across `BRIDGE_SHAFT.maxZ` would drop into the
 * shaft (the whole ledge before the bridge is level, and the oil-basin/chain wings even after it lowers). Catches a
 * first-time player running in from Hall of Pillars or nudging forward near the edge after lighting the oil basin,
 * holding them 12 cm short of the shaft for ~0.47 s (28 ticks) before a deliberate sustained push steps off into the
 * shaft.
 */
export const BRIDGE_NEAR_BRINK_SOFT_STOP_Z = -55.88;
export const BRIDGE_BRINK_SOFT_STOP_TICKS = 28;

const bridgeBrinkHoldTicks = new WeakMap<WalkSimulation, number>();

export function resetBridgeBrinkSoftStop(sim: WalkSimulation): void {
  bridgeBrinkHoldTicks.set(sim, 0);
}

export function stepLiveTicks(
  sim: WalkSimulation,
  colliders: readonly BoxCollider[],
  n: LiveNumbers,
  input: LiveMoveInput,
  ticks = 1,
  afterEachLiveTick?: () => void,
): number {
  const s = sim.state;
  const dt = 1 / n.tickHz;
  const turnRate = (n.smoothDegreesPerSecond * Math.PI) / 180;
  const steps = Math.max(0, Math.floor(ticks));
  const frameX = s.walker.x, frameZ = s.walker.z, frameSetbacks = s.danger.setBackCount;

  if (input.yawDelta) s.walker.yaw += input.yawDelta;
  if (input.pitchDelta) s.walker.pitch = Math.max(-1.35, Math.min(1.35, s.walker.pitch + input.pitchDelta));
  // Look and tracked head shifts can arrive between ticks. Preserve their immediate camera/collision effects.
  if (input.headShift && (input.headShift[0] !== 0 || input.headShift[1] !== 0)) {
    moveTo(sim, colliders, n, frameX + input.headShift[0], frameZ + input.headShift[1]);
  }
  for (let i = 0; i < steps; i++) {
    tidyPressWords(s, n.doorSealReachM); // words of a blocked press go when the walker has the thing or has left the place
    tryFirePendingDesktopMaskLift(sim, n.eyeHeightM);
    if (
      s.tools.doorSealMessages.some((msg) => msg.text === GEARS_LIFT_WAIT_TEXT) &&
      (s.mechanisms.keyRoomDoorDropProgress <= 0 ||
        s.tools.inventory.prybar.location !== 'gear_recess' ||
        s.areaId !== '6' ||
        Math.hypot(-1.9 - s.walker.x, -68.8 - s.walker.z) > 2.5)
    ) {
      s.tools.doorSealMessages = s.tools.doorSealMessages.filter((msg) => msg.text !== GEARS_LIFT_WAIT_TEXT);
    }
    const x0 = i === 0 ? frameX : s.walker.x, z0 = i === 0 ? frameZ : s.walker.z;
    const setbacks = i === 0 ? frameSetbacks : s.danger.setBackCount;
    if (input.turn !== 0) s.walker.yaw -= input.turn * turnRate * dt;
    const steering = input.forward !== 0 || input.right !== 0;
    if (steering && s.danger.setBackCount === setbacks) {
      const len = Math.hypot(input.forward, input.right);
      const scale = len > 1 ? 1 / len : 1;
      const f = input.forward * scale;
      const r = input.right * scale;
      // Narrow rail-less blade bridge deck (way in only): steady crossing pace so a first-time player
      // holding Run still hits the same fair 1.895 s safe blade window (escape stays full runSpeedMps).
      const onInwardBridgeDeck =
        !s.mechanisms.escapeActive &&
        s.mechanisms.bridgeSwingProgress >= 1 &&
        s.walker.z <= -55.8 &&
        s.walker.z >= -63.6;
      const speed = input.run && !onInwardBridgeDeck ? n.runSpeedMps : n.walkSpeedMps;
      const sinY = Math.sin(s.walker.yaw);
      const cosY = Math.cos(s.walker.yaw);
      const dx = (-sinY * f + cosY * r) * speed * dt;
      const dz = (-cosY * f - sinY * r) * speed * dt;
      const nextX = s.walker.x + dx;
      let nextZ = s.walker.z + dz;
      const atUnreadyNearBrink =
        !s.mechanisms.escapeActive &&
        s.walker.z >= BRIDGE_SHAFT.maxZ + 0.02 &&
        fallsIntoBridgeShaft(nextX, BRIDGE_SHAFT.maxZ - 0.05, s.mechanisms.bridgeSwingProgress, 0);
      if (atUnreadyNearBrink && dz < 0 && nextZ < BRIDGE_NEAR_BRINK_SOFT_STOP_Z) {
        const held = (bridgeBrinkHoldTicks.get(sim) ?? 0) + 1;
        bridgeBrinkHoldTicks.set(sim, held);
        if (held <= BRIDGE_BRINK_SOFT_STOP_TICKS) {
          nextZ = Math.max(nextZ, BRIDGE_NEAR_BRINK_SOFT_STOP_Z);
        }
      } else if (!atUnreadyNearBrink || s.walker.z > BRIDGE_NEAR_BRINK_SOFT_STOP_Z + 0.05 || dz >= 0) {
        bridgeBrinkHoldTicks.set(sim, 0);
      }
      moveTo(sim, colliders, n, nextX, nextZ);
    } else if (!steering && s.danger.setBackCount === setbacks) {
      bridgeBrinkHoldTicks.set(sim, 0);
      bladeReachesStandingWalker(sim, colliders, n);
    }
    // A return to a checkpoint is not a stride, even if it carries the player toward daylight.
    if (s.danger.setBackCount !== setbacks) {
      bridgeBrinkHoldTicks.set(sim, 0);
      sim.stepOneTick();
    } else {
      sim.stepOneTick({ resolved: true, dx: s.walker.x - x0, dz: s.walker.z - z0, running: steering && input.run });
    }
    syncDoorSealWords(sim, n, x0, z0);
    // The loose map goes with the hand that holds it (kit/09 item 11: no message, not needed to finish).
    carryCampMap(s.tools, s.mechanisms, s.walker, n.eyeHeightM, colliders, {
      bridgeSwingProgress: s.mechanisms.bridgeSwingProgress,
      segmentsBroken: s.mechanisms.escapeActive ? s.mechanisms.escapeBridgeSegmentsBroken : 0,
    });
    afterEachLiveTick?.();
    const m = s.mechanisms;
    if (s.areaId === '7' && !m.escapeActive) {
      if (m.scorpionDefeated) {
        if (!s.visitedStates.includes('gallery_scorpion_defeated')) {
          sim.recordTargetState('gallery_scorpion_defeated');
        }
      } else if (m.scorpionEmerged) {
        if (s.stateId !== 'gallery_scorpion_fight') {
          sim.recordTargetState('gallery_scorpion_fight');
        }
      } else if (s.walker.z <= -72.0 && s.stateId !== 'gallery_approaching') {
        sim.recordTargetState('gallery_approaching');
      }
    }
    if (s.areaId === '8' && !m.escapeActive && !m.burialOilLit && s.stateId !== 'burial_entry') {
      sim.recordTargetState('burial_entry');
    }
    if (s.danger.setBackCount === setbacks && isScorpionStrikingWalker(s)) {
      sim.performAction({ kind: 'action', action: 'take_scorpion_hit' });
      s.areaId = areaIdAtPosition(s.walker.x, s.walker.z);
    }
    syncScorpionTorchCue(s);
    syncScorpionCollider(
      colliders,
      m.scorpionEmerged,
      m.scorpionDefeated,
      m.escapeActive,
      m.scorpionPosition,
    );
    // The state id follows the walker through the state table (whole-walk row G2). Not on the tick of a set-back:
    // that tick's id is the set-back's own return state (`triggerSetBack`), and the follower goes on from the next.
    if (s.danger.setBackCount === setbacks) followLiveStates(sim);
  }
  return steps;
}

/** Order 232: short reminder shown in desktop, controllers, and tracked hands if the player heads into the canyon or reaches the tomb door with an unlit torch. */
export const UNLIT_TORCH_CANYON_REMINDER_TEXT = 'Light your torch at the camp oil lamp.';
/** Z threshold in Area 1 (south of Dig Camp ~52-55, heading toward the canyon mouth at z = 28.553) where the unlit-torch reminder begins. */
export const UNLIT_TORCH_CANYON_REMINDER_Z = 36;

/** Order 336: short clue shown in desktop, controllers, and tracked hands at the closed Tomb Front door when the player has not brought the sun disc. */
export const FRONT_DOOR_MISSING_DISC_TEXT = 'The sun disc is at Dig Camp.';

/** Plain-language Gallery Scorpion cue (no key names: works for desktop, controllers, and tracked hands). */
export const SCORPION_TORCH_CUE_TEXT = 'Hold your lit torch in hand to drive it back; strike with the pry bar.';

/** Plain-language Blade Bridge near-ledge cue (no key names: works for desktop, controllers, and tracked hands). */
export const BRIDGE_CROSSING_CUE_TEXT = 'Wait for the gap, then walk across.';
/** Plain-language Blade Bridge cue while the span swings down over the shaft (Order 422). */
export const BRIDGE_LOWERING_CUE_TEXT = 'Bridge lowering — wait.';

/**
 * Plain-language auto-return cue for each tool when it returns from `'unreachable'` after `messages.returnSeconds`,
 * matching each tool's real `returnsTo` carry spot in `state-table.json` (no key names: desktop/controller/hand safe).
 */
export const TOOL_RETURN_CUE_TEXT: Record<ToolId, string> = {
  torch: 'Your torch is back in your hand.',
  prybar: 'Your pry bar is back on your belt.',
  disc: 'Your sun disc is back in your satchel.',
  key: 'The key is back in your satchel.',
  mask: 'The mask is back in your hand.',
  brush: 'Your brush is back on your belt.',
};

export function toolReturnCueText(id: ToolId): string {
  return TOOL_RETURN_CUE_TEXT[id];
}

/** True when the lit torch is actively held in either hand (the condition in `isScorpionWardedByTorch`). */
export function hasLitTorchInHand(state: FullWalkState): boolean {
  const torch = state.tools.inventory.torch;
  return torch.lit && (torch.location === 'main_hand' || torch.location === 'other_hand');
}

/**
 * Tracks the Gallery Scorpion torch/pry-bar cue lifecycle:
 * - fires once per approach when the scorpion emerges without a lit torch in hand;
 * - fires at the gallery_entry restart point after a strike set-back (via `resetScorpionAfterSetBack`);
 * - clears when the lit torch is held in hand, when the scorpion is defeated, or during Escape.
 */
export function syncScorpionTorchCue(state: FullWalkState): void {
  const m = state.mechanisms;
  if (m.escapeActive || m.scorpionDefeated || hasLitTorchInHand(state) || state.areaId !== '7') {
    m.scorpionApproachCueActive = false;
    m.scorpionSetBackCueActive = false;
    return;
  }
  if (m.scorpionSetBackCueActive && state.walker.z < -74.5) {
    m.scorpionSetBackCueActive = false;
  }
  if (m.scorpionEmerged && !m.scorpionApproachCueShown) {
    m.scorpionApproachCueShown = true;
    m.scorpionApproachCueActive = true;
    m.scorpionSetBackCueActive = false;
  }
}

/** The walker's torch is lit and with him (in a hand or where it rides), not left in an iron holder. */
function rampWalkerHasFlame(state: FullWalkState): boolean {
  const torch = state.tools.inventory.torch;
  return torch.lit && isToolWithWalker(torch, false) && state.tools.torchHolderId === null;
}

/**
 * The two reaches as built, for a caller that hands `liveInteractionPrompts` no numbers (the tests that ask it for
 * other prompts). The page always hands over the config's own (src/core/engine.ts), and so do the live step, the
 * press and the let-go, through `liveNumbers(config)`. src/walk/live-reach-keys.test.ts holds these two equal to
 * walk.reach in `config/showcase.json`, so they cannot drift apart unseen.
 */
export const LIVE_REACH_AS_BUILT: LiveReach = { doorSealReachM: 3.0, ironHolderDesktopReachM: 1.8 };

/**
 * The iron holder nearest the walker within the desktop reach, or undefined. Desktop keys: `reachM` is how near the
 * walker stands to a holder, on the floor plan, for the let-go press to stand the torch in it
 * (`config/showcase.json`, walk.reach.ironHolderDesktopM).
 */
function ironHolderInDesktopReach(x: number, z: number, reachM: number): (typeof IRON_TORCH_HOLDERS)[number] | undefined {
  let best: (typeof IRON_TORCH_HOLDERS)[number] | undefined;
  let bestD = reachM;
  for (const h of IRON_TORCH_HOLDERS) {
    const d = Math.hypot(h.position[0] - x, h.position[2] - z);
    if (d < bestD) { bestD = d; best = h; }
  }
  return best;
}

/**
 * The door seal of the tomb front on the floor plan (x, z). How near the walker stands to have reached it is
 * `config/showcase.json`, walk.reach.doorSealM.
 */
const DOOR_SEAL_AT: readonly [number, number] = [0, 1.1];

/**
 * The way-forward words at the shut door seal (src/walk/STATE-TABLE.md, Pick-up messages): shown when the walker
 * reaches the seal, with no press needed, and cleared when he leaves it. Hand play only: this runs once per live
 * tick, with the walker's place at the start of the tick (`fromX`, `fromZ`).
 *
 * The rule for `tools.doorSealMessages`, which other presses' words share:
 * - seal shut and the walker within its reach: the list is the gate's own words for this tick (it may be empty);
 * - seal shut and the walker stepped out of its reach this tick: the gate's kinds (`leftBehind`,
 *   `dropped_far_once`) are taken out, once; words of any other kind stay;
 * - everywhere else, the door open, or the escape: the list is not touched.
 */
function syncDoorSealWords(sim: WalkSimulation, n: LiveNumbers, fromX: number, fromZ: number): void {
  const s = sim.state;
  const m = s.mechanisms;
  const w = s.walker;
  if (m.doorSunDiscTurned || m.escapeActive) return;
  const inReach = (x: number, z: number) => Math.hypot(DOOR_SEAL_AT[0] - x, DOOR_SEAL_AT[1] - z) < n.doorSealReachM;
  if (inReach(w.x, w.z)) {
    evaluateDoorSealGate(s.tools, m.doorSealBrushed, [w.x, w.y, w.z], n.eyeHeightM, isBrightArea(s.areaId));
  } else if (inReach(fromX, fromZ)) {
    s.tools.doorSealMessages = s.tools.doorSealMessages.filter(
      (msg) => msg.kind !== 'leftBehind' && msg.kind !== 'dropped_far_once',
    );
  }
}

function isBrightArea(areaId: string): boolean {
  return areaId === '1' || areaId === '2';
}

export interface LiveInteractOptions {
  /**
   * Returns true when every `escape` deferred asset is loaded and ready. When false, attempting
   * `lift_mask` waits visibly instead of entering `escape_burial_start` with missing escape assets.
   */
  canStartEscape?: () => boolean;
  /** Optional hook invoked when `lift_mask` is held waiting for `escape` assets (e.g. to ensure load). */
  onEscapeBlocked?: () => void;
  /**
   * Returns true once `camp_open_crate.glb` has settled (Ruling 505m(2)). While false, pressing the
   * take key does nothing for tools still at `camp_crate`.
   */
  canTakeCampCrateTools?: () => boolean;
  /**
   * 494sn: returns true only once the given tool's made model is drawn (no take before draw).
   * While false for a tool id, desktop key, controller squeeze, and tracked-hand pinch cannot take it.
   */
  canTakeTool?: (id: ToolId) => boolean;
}

/**
 * A press that picks up or uses: the nearest thing in reach is taken, or the torch is lit at the camp's lamp,
 * or the door seal is tried. With a hand, reach is measured from the hand and the thing goes to that hand.
 */
export function interactLive(
  sim: WalkSimulation,
  n: LiveNumbers,
  by?: LiveHand,
  opts?: LiveInteractOptions,
): { action: string; detail: string } {
  // A blocked press shows the kit's words for the missing thing (src/walk/press-words.ts), keys and hands alike.
  return showBlockedPressWords(sim.state, n.eyeHeightM, pressLive(sim, n, by, opts), by);
}

/** Ruling 538st (494tz): true when a headset hand lies inside an active world action's 3D touch radius (world beats belt). */
function handInWorldActionTouchRadius(s: FullWalkState, by: LiveHand): boolean {
  const m = s.mechanisms;
  const at = by.at;
  const pos: Vec3 = [s.walker.x, s.walker.y, s.walker.z];
  if (campCrateContestDistance(m, s.tools.inventory, s.walker, by) <= HAND_REACH_M) return true;
  if (campLampPressLights(s.tools, s.walker, by.hand) && dist3d(at, [24.36, -0.35, 52.154]) <= CAMP_LAMP_TOUCH_M) return true;
  if (!m.doorSunDiscTurned && dist3d(at, DOOR_SEAL_SOCKET_POS) <= DOOR_SEAL_TOUCH_M) return true;
  if (pos.every((v, axis) => v >= chestRoom.min[axis] && v <= chestRoom.max[axis])) {
    const rt = treasuryPropRuntime(s);
    if ((!m.treasuryChestOpened || !m.treasuryJewelTaken) && treasuryChestTouchDistanceM(at) <= TREASURY_CHEST_HAND_REACH_M) return true;
    if (!m.treasuryWallBrushed && dist3d(at, [Math.max(6.25, Math.min(10.95, at[0])), -2.2, -42.195]) <= TREASURY_CHEST_HAND_REACH_M) return true;
    if (TREASURY_AMPHORAE.some((j) => !rt.brokenJarIds.has(j.id) && dist3d(at, [j.centre[0], j.centre[1] + 0.1, j.centre[2]]) <= TREASURY_PROP_HAND_REACH_M)) return true;
    if ((rt.potState !== 'broken' && dist3d(at, TREASURY_POT_INTERACT_POS) <= TREASURY_PROP_HAND_REACH_M) || dist3d(at, TREASURY_COINS_INTERACT_POS) <= TREASURY_PROP_HAND_REACH_M) return true;
  }
  if (s.areaId === RAMP_AREA_ID && !m.escapeActive) {
    if (rampWalkerHasFlame(s) && ((!m.rampBrazierLit && dist3d(at, RAMP_BRAZIER.firePoint) <= CAMP_LAMP_TOUCH_M) || RAMP_WALL_TORCHES.some((t, i) => !m.rampWallTorchesLit[i] && dist3d(at, t.firePoint) <= KEYROOM_WALL_TORCH_TOUCH_M))) return true;
    if (!m.dartStonePressed && isToolWithWalker(s.tools.inventory.prybar, false) && !isOnRampTrapStone(pos[0], pos[2]) && distToBox3d(RAMP_TRAP_STONE.centre, RAMP_TRAP_STONE.size, at) <= CAMP_CRATE_BAR_TOUCH_M) return true;
  }
  if (s.areaId === '4' && m.pillarsOilLit && !m.sunBeamHitsSeal && PILLARS_MIRRORS.some((mr, i) => !m.mirrorsAligned[i] && (distToBox3d(mr.centre, mr.size, at) <= HAND_REACH_M || dist3d(at, mr.centre) <= 0.7))) return true;
  if (s.areaId === '5' && !m.bridgeChainPulled && (distToBox3d(BRIDGE_SOLIDS.pullChain.centre, BRIDGE_SOLIDS.pullChain.size, at) <= (by.useOnly ? 0.95 : BRIDGE_CHAIN_HAND_REACH_M) || (by.useOnly && Math.hypot(1.8 - pos[0], -55.4 - pos[2]) <= 1.4))) return true;
  if (s.areaId === '6' && ((hasHeldLitTorch(s) && KEYROOM_TORCHES.some((t, i) => !m.keyRoomWallTorchesLit[i] && dist3d(at, t.flamePos) <= KEYROOM_WALL_TORCH_TOUCH_M)) || (m.keyRoomTrapActive && !m.keyRoomGearsJammed && ((by.useOnly && handMatchesAction(s, by.hand, 'jam_gears') && Math.hypot(-1.9 - pos[0], -68.8 - pos[2]) < 2.2) || (s.tools.inventory.prybar.location === (by.hand === 'main' ? 'main_hand' : 'other_hand') && (dist3d(at, KEYROOM_GEAR_RECESS.largeGearCenter) <= KEYROOM_GEAR_RECESS.largeGearDiameter * 0.5 + CAMP_CRATE_BAR_TOUCH_M + 0.15 || dist3d(at, KEYROOM_GEAR_RECESS.smallGearCenter) <= KEYROOM_GEAR_RECESS.smallGearDiameter * 0.5 + CAMP_CRATE_BAR_TOUCH_M + 0.15)))) || (m.keyRoomGearsJammed && m.keyRoomDoorsLockedOpen && s.tools.inventory.prybar.location === 'gear_recess' && dist3d(at, s.tools.positions.prybar) <= KEYROOM_PRYBAR_PULL_HAND_REACH_M))) return true;
  if (
    s.areaId === '7' &&
    ((hasCarriedLitTorch(s) && GALLERY_TORCHES.some((t, i) => !m.galleryTorchesLit[i] && isWithinGalleryTorchTouch(at, t))) ||
      (m.scorpionEmerged &&
        !m.scorpionDefeated &&
        !m.escapeActive &&
        (s.tools.inventory.prybar.location === 'main_hand' || s.tools.inventory.prybar.location === 'other_hand') &&
        Math.hypot(m.scorpionPosition[0] - pos[0], m.scorpionPosition[2] - pos[2]) <= 3.5))
  ) {
    return true;
  }
  return s.areaId === '8' && m.burialOilLit && ((!m.sarcophagusUnlocked && dist3d(at, BURIAL_SARCOPHAGUS.lockCentre) <= SARCOPHAGUS_LOCK_TOUCH_M) || (m.sarcophagusUnlocked && m.sarcophagusLidOpenProgress === 0 && distToBox3d(BURIAL_SARCOPHAGUS.boxCentre, BURIAL_SARCOPHAGUS.boxSize, at) <= HAND_REACH_M));
}

/** The press itself, as `interactLive` answers it. */
function pressLive(
  sim: WalkSimulation,
  n: LiveNumbers,
  by?: LiveHand,
  opts?: LiveInteractOptions,
): { action: string; detail: string } {
  const s = sim.state;
  const pos: Vec3 = [s.walker.x, s.walker.y, s.walker.z];
  const isBright = isBrightArea(s.areaId);

  // 0. Area 6 (Key Room): on desktop, use the shared target picker (Order 420 F07) so what the
  //    prompt names ("E: Take the tomb key" vs "E: Light wall torch" vs gears) is always what E does.
  //    In headset sessions, hand proximity pickup runs first and wall torch lights after.
  const lightKeyRoomWallTorch = (): { action: string; detail: string } | null => {
    const wallTorch = keyRoomWallTorchInReach(s, Boolean(by));
    if (wallTorch < 0) return null;
    s.mechanisms.keyRoomWallTorchesLit[wallTorch] = true;
    s.events.push({ tick: s.tick, type: 'mechanism', detail: `key room wall torch lit: ${KEYROOM_TORCHES[wallTorch].id}` });
    return { action: 'light_keyroom_torch', detail: `Lit key room wall torch (${KEYROOM_TORCHES[wallTorch].label})` };
  };
  if (!by && s.areaId === '6') {
    const krTarget = pickKeyRoomDesktopTarget(s, n.eyeHeightM, KEYROOM_TAKE_PRYBAR_DESKTOP_TEXT);
    if (krTarget?.kind === 'keyroom_wall_torch' && krTarget.index !== undefined) {
      s.mechanisms.keyRoomWallTorchesLit[krTarget.index] = true;
      s.events.push({
        tick: s.tick,
        type: 'mechanism',
        detail: `key room wall torch lit: ${KEYROOM_TORCHES[krTarget.index].id}`,
      });
      return {
        action: 'light_keyroom_torch',
        detail: `Lit key room wall torch (${KEYROOM_TORCHES[krTarget.index].label})`,
      };
    }
    if (
      krTarget?.kind === 'keyroom_key' &&
      (!opts?.canTakeTool || s.tools.inventory.key.everPickedUp || opts.canTakeTool('key'))
    ) {
      sim.performAction({ kind: 'action', action: 'take_key', targetStateId: 'keyroom_trap_active' });
      s.tools.doorSealMessages = [];
      stepToolSystem(s.tools, 0, pos, n.eyeHeightM, isBright);
      return { action: 'take_key', detail: 'Took tomb key — room trap triggered' };
    }
  }

  // 0b. Unlit oil lighting with a hand-held lit torch (Ruling 538rh / 494qy, 538ri 2f, 538rj item 5 / 494rl):
  //     Only a lit torch held in a hand may light oil; when held in reach of an unlit oil trough or basin,
  //     an empty-hand pinch lights the oil instead of pulling a belt tool.
  if (by && hasHeldLitTorch(s)) {
    const m = s.mechanisms;
    const dist2d = (tx: number, tz: number) => Math.hypot(tx - pos[0], tz - pos[2]);
    if (
      !m.pillarsOilLit &&
      (withinPillarsTroughReach(pos[0], pos[2]) || distanceToPillarsOilTrough(by.at) <= PILLARS_TROUGH_TOUCH_M)
    ) {
      sim.performAction({ kind: 'action', action: 'light_pillars_oil', targetStateId: 'pillars_lit' });
      return { action: 'light_pillars_oil', detail: 'Lit Hall of Pillars oil troughs' };
    }
    if (
      s.areaId === '5' &&
      !m.bridgeOilBasinLit &&
      s.tools.inventory.torch.location === (by.hand === 'main' ? 'main_hand' : 'other_hand') &&
      isWithinBridgeOilBasinTouch(by.at)
    ) {
      sim.performAction({ kind: 'action', action: 'light_bridge_oil', targetStateId: 'bridge_lit' });
      return { action: 'light_bridge_oil', detail: 'Lit blade bridge oil basin' };
    }
    const atBurialEntrance = s.areaId === '8' || (s.areaId === '7' && Math.abs(pos[0]) <= 1.25 && pos[2] <= -102.5);
    if (
      atBurialEntrance &&
      !m.burialOilLit &&
      (dist2d(-0.25, -105.375) < 3.2 || distanceToBurialOilTrough(by.at) <= BURIAL_OIL_TOUCH_M)
    ) {
      if (!s.visitedStates.includes('burial_entry')) {
        sim.recordTargetState('burial_entry');
      }
      sim.performAction({ kind: 'action', action: 'light_burial_oil', targetStateId: 'burial_lit' });
      return { action: 'light_burial_oil', detail: 'Lit burial chamber oil channel' };
    }
  }

  const showGearsLiftWait = (): { action: string; detail: string } => {
    const bp = s.tools.positions.prybar;
    s.tools.doorSealMessages = [{
      thing: 'prybar',
      kind: 'take',
      text: GEARS_LIFT_WAIT_TEXT,
      worldPosition: [bp[0] + 0.55, pos[1] + n.eyeHeightM - 0.25, bp[2]],
      atReadingDistance: true,
      strongShadow: true,
      style: MESSAGE_VISUAL_STYLE,
      walkerDistanceM: 0.9,
      opacity: 1,
    }];
    return { action: 'pull_prybar_wait', detail: 'Slabs still lifting — wait before taking pry bar' };
  };

  // Ruling 538sf / 538sq: at the wedged pry bar, wait while slabs lift; once fully up, a fresh empty-hand grip pulls it free (M35 once).
  if (by && !by.useOnly && s.mechanisms.keyRoomGearsJammed && s.mechanisms.keyRoomDoorsLockedOpen && s.tools.inventory.prybar.location === 'gear_recess') {
    const slotLoc = by.hand === 'main' ? 'main_hand' : 'other_hand';
    const bp = s.tools.positions.prybar;
    if (!ALL_TOOL_IDS.some((id) => s.tools.inventory[id].location === slotLoc) && Math.hypot(bp[0] - by.at[0], bp[1] - by.at[1], bp[2] - by.at[2]) <= KEYROOM_PRYBAR_PULL_HAND_REACH_M) {
      if (s.mechanisms.keyRoomDoorDropProgress > 0) return showGearsLiftWait();
      sim.performAction({ kind: 'action', action: 'pull_prybar_from_gears', hand: by.hand });
      s.tools.doorSealMessages = [];
      stepToolSystem(s.tools, 0, pos, n.eyeHeightM, isBright, by?.headHeightM);
      return { action: 'pull_prybar_from_gears', detail: 'Pulled pry bar free of gears' };
    }
  }

  // 1. Nearest pickable tool: within 3.2 m of the walker, or within a hand's reach of the hand
  if (!by || !by.useOnly) {
    let bestId: ToolId | null = null;
    let bestDist = by ? HAND_REACH_M : DESKTOP_PICKUP_REACH_M;
    const beltCandidates: BeltCandidate[] = [];
    for (const id of ALL_TOOL_IDS) {
      const t = s.tools.inventory[id];
      if (t.location === 'camp_crate' && opts?.canTakeCampCrateTools && !opts.canTakeCampCrateTools()) {
        continue;
      }
      if (opts?.canTakeTool && !t.everPickedUp && !opts.canTakeTool(id)) {
        continue;
      }
      const lying = t.location === 'camp_crate' || t.location === 'ground' || t.location === 'pedestal' || t.location === 'sarcophagus';
      // A hand also takes a thing back from where it rides: the belt, the satchel, an iron holder.
      const riding = Boolean(by) && (t.location === 'rides_at' || t.location === 'door_seal_holder');
      // Desktop keys: the torch standing in an iron holder is taken back like a thing lying in reach. At the shut
      // door seal the press is the seal's, so the torch in the stake beside it stays put until the door is open.
      // Order 421 (F08): in the Key Room with the pry bar wedged in the gears (after jamming), E in gear reach
      // belongs to pulling the pry bar free so Q/E never loops with the Key Room iron torch holder.
      const atShutSeal =
        !s.mechanisms.doorSunDiscTurned &&
        Math.hypot(DOOR_SEAL_AT[0] - pos[0], DOOR_SEAL_AT[1] - pos[2]) < n.doorSealReachM;
      const atKeyRoomJammedPrybar =
        s.areaId === '6' &&
        s.mechanisms.keyRoomGearsJammed &&
        s.mechanisms.keyRoomDoorsLockedOpen &&
        s.tools.inventory.prybar.location === 'gear_recess' &&
        Math.hypot(-1.9 - pos[0], -68.8 - pos[2]) < 3.5;
      const standing =
        !by &&
        id === 'torch' &&
        (t.location === 'door_seal_holder' || (t.location === 'rides_at' && s.tools.torchHolderId !== null)) &&
        !(t.location === 'door_seal_holder' && atShutSeal) &&
        !atKeyRoomJammedPrybar;
      if (!lying && !riding && !standing) continue;
      // The key is taken from inside the key room only (kit/02-SUBJECT.md line 307: taking it drops both slabs shut).
      // From the far ledge it is within 3.2 m of the set-back point: taken there, the slabs shut the walker out.
      if (id === 'key' && t.location === 'pedestal' && keyRoomSide(pos[2]) !== 1) continue;
      const rawTp = s.tools.positions[id];
      const isBelt = riding && t.location === 'rides_at' && !(id === 'torch' && s.tools.torchHolderId);
      // Ruling 538uw (494xq): the riding place is as high as the hand's head has it (0.9 m with the head at 1.6 m, lower under that).
      const rideM = rideHeightM(by?.headHeightM);
      // Ruling 538vw: taken from the walker, not from the record, which may itself stand at an earlier head's height.
      const tp = isBelt ? ridingToolWorldPosition(s.walker, id, [rawTp[0], s.walker.y + rideM, rawTp[2]], rideM) : rawTp;
      // Ruling 538rj 4b (494rl): golden mask inside the open sarcophagus uses Burial's pure
      // burialMaskHandReach (1.10 m) and beats waist belt pickups when reaching toward the sarcophagus.
      // Order 384: a dropped golden mask on dry ground during escape uses DROPPED_MASK_HAND_REACH_M (1.25 m)
      // so a standing or seated headset player can pick it back up without kneeling to the floor.
      if (by && id === 'mask') {
        const maskReach = burialMaskHandReach(by.at, tp, s.mechanisms.sarcophagusLidOpenProgress, t.location);
        if (maskReach.inReach) {
          bestId = 'mask';
          bestDist = 0;
          continue;
        }
        if (t.location === 'ground' && Math.hypot(tp[0] - by.at[0], tp[1] - by.at[1], tp[2] - by.at[2]) <= DROPPED_MASK_HAND_REACH_M) {
          bestId = 'mask';
          bestDist = 0;
          continue;
        }
      }
      const d = by
        ? Math.hypot(tp[0] - by.at[0], tp[1] - by.at[1], tp[2] - by.at[2])
        : Math.hypot(tp[0] - pos[0], tp[2] - pos[2]);
      if (isBelt) {
        if (d < HAND_REACH_M) {
          beltCandidates.push({ id, distanceM: d });
        }
      } else if (d < bestDist) { bestDist = d; bestId = id; }
    }
    const beltId = pickBeltToolForTask(s, beltCandidates);
    // The loose map on the camp table (or where it was let go) is taken like a tool when it is the nearest thing.
    // An unlit torch in hand at the lamp is lit first: that press is needed, the map is not.
    const torchWaitsAtLamp = !by && campLampPressLights(s.tools, s.walker);
    // Crate tools hidden until their crate's model settles (Ruling 505m) or their own made model is drawn (494sn) still stand in the map's way.
    const anyCrateToolUndrawn = Boolean(
      opts?.canTakeTool &&
      ALL_TOOL_IDS.some((id) => s.tools.inventory[id].location === 'camp_crate' && !opts.canTakeTool!(id)),
    );
    const mapRivalM = Math.min(bestId ? bestDist : Number.POSITIVE_INFINITY,
      campCrateContestDistance(s.mechanisms, s.tools.inventory, s.walker, by), // a shut crate the pry bar could open now
      (opts?.canTakeCampCrateTools && !opts.canTakeCampCrateTools()) || anyCrateToolUndrawn
        ? campHiddenCrateToolM(s.tools, s.walker, by)
        : Number.POSITIVE_INFINITY);
    if (!torchWaitsAtLamp && campMapWinsPress(s.mechanisms, s.walker, mapRivalM, by) &&
        takeCampMap(s.tools, s.mechanisms, s.walker, n.eyeHeightM, by)) {
      stepToolSystem(s.tools, 0, pos, n.eyeHeightM, isBright, by?.headHeightM);
      return { action: 'pickup_map', detail: 'Picked up map' };
    }
    if (!torchWaitsAtLamp && bestId) {
      if (bestId === 'key' && s.tools.inventory.key.location === 'pedestal') {
        sim.performAction({ kind: 'action', action: 'take_key', targetStateId: 'keyroom_trap_active', hand: by?.hand });
        s.tools.doorSealMessages = [];
        stepToolSystem(s.tools, 0, pos, n.eyeHeightM, isBright, by?.headHeightM);
        return { action: 'take_key', detail: 'Took tomb key — room trap triggered' };
      }
      if (bestId === 'mask' && s.tools.inventory.mask.location === 'sarcophagus' && !s.mechanisms.maskLifted) {
        if (s.mechanisms.sarcophagusLidOpenProgress < 0.85) {
          // Lid is still shut; fall through to sarcophagus unlock / lid push below.
        } else if (opts?.canStartEscape && !opts.canStartEscape()) {
          opts.onEscapeBlocked?.();
          s.tools.doorSealMessages = [{
            thing: 'mask',
            kind: 'take',
            text: 'Escape route settling — hold a moment',
            worldPosition: [pos[0], pos[1] + n.eyeHeightM - 0.35, pos[2] - 0.9],
            atReadingDistance: true,
            strongShadow: true,
            style: MESSAGE_VISUAL_STYLE,
            walkerDistanceM: 0.9,
            opacity: 1,
          }];
          rememberPendingMaskLift(sim, by, opts, 'hand');
          return { action: 'lift_mask_waiting', detail: 'Waiting for escape assets before starting collapse' };
        } else {
          clearPendingMaskLift(sim);
          sim.performAction({ kind: 'action', action: 'lift_mask', targetStateId: 'escape_burial_start', hand: by?.hand });
          s.tools.doorSealMessages = [];
          stepToolSystem(s.tools, 0, pos, n.eyeHeightM, isBright, by?.headHeightM);
          return { action: 'lift_mask', detail: 'Lifted golden burial mask — escape begins' };
        }
      } else {
        const wasInHolder = bestId === 'torch' && (s.tools.torchHolderId !== null || s.tools.inventory.torch.location === 'door_seal_holder');
        const wasCrateDiscOnDesktop = !by && bestId === 'disc' && s.tools.inventory.disc.location === 'camp_crate';
        if (by && wasInHolder) takeTorchFromHolder(s.tools, by.hand);
        else if (wasCrateDiscOnDesktop) holsterTool(s.tools, 'disc');
        else pickUpTool(s.tools, bestId, by ? by.hand : undefined);
        s.tools.doorSealMessages = [];
        stepToolSystem(s.tools, 0, pos, n.eyeHeightM, isBright, by?.headHeightM);
        return { action: 'pickup', detail: `Picked up ${bestId}` };
      }
    } else if (beltId && by && !handInWorldActionTouchRadius(s, by)) {
      pickUpTool(s.tools, beltId, by.hand);
      s.tools.doorSealMessages = [];
      stepToolSystem(s.tools, 0, pos, n.eyeHeightM, isBright, by?.headHeightM);
      return { action: 'pickup', detail: `Picked up ${beltId}` };
    }
  }

  if (by) {
    // Order 425: when this hand holds the pry bar and is in reach of active Key Room gears,
    // route to jam_gears instead of lighting a nearby wall torch with the pry-bar hand.
    const prybarHandAtActiveGears =
      s.areaId === '6' &&
      s.mechanisms.keyRoomTrapActive &&
      !s.mechanisms.keyRoomGearsJammed &&
      handMatchesAction(s, by.hand, 'jam_gears') &&
      by.useOnly &&
      (Math.hypot(-1.9 - pos[0], -68.8 - pos[2]) < 2.2 || dist3d(by.at, [-2.4, -2.0, -68.9]) <= 1.2);
    if (!prybarHandAtActiveGears) {
      const lit = lightKeyRoomWallTorch();
      if (lit) return lit;
    }
  }

  // 2. Light torch at camp map-table oil lamp
  if (campLampPressLights(s.tools, s.walker, by?.hand)) {
    lightWalkerTorch(s.tools);
    return { action: 'light_torch', detail: 'Lit torch at camp oil lamp' };
  }

  // 2b. A shut camp crate in reach: levered open with the pry bar, or answered as blocked without it
  const cratePress = pressCampCrate(s.mechanisms, s.tools.inventory, s.walker, by);
  if (cratePress) return cratePress;

  // 3. Door seal check at tomb front (Area 2)
  //    Once the disc is turned it is locked in the slab (SP15) and the seal takes no further press.
  const doorDist = Math.hypot(DOOR_SEAL_AT[0] - pos[0], DOOR_SEAL_AT[1] - pos[2]);
  if (doorDist < n.doorSealReachM && !s.mechanisms.doorSunDiscTurned) {
    if (!s.mechanisms.doorSealBrushed) {
      const bLoc = s.tools.inventory.brush.location;
      if (bLoc === 'main_hand' || bLoc === 'other_hand' || bLoc === 'rides_at') {
        s.mechanisms.doorSealBrushed = true;
      }
    }
    const check = evaluateDoorSealGate(s.tools, s.mechanisms.doorSealBrushed, pos, n.eyeHeightM, false);
    s.lastDoorSealCheck = check;
    if (check.allowed) {
      s.mechanisms.doorSunDiscFitted = true;
      s.mechanisms.doorSunDiscTurned = true;
      // SP15: the disc locks into the socket and goes down with the slab; it is no longer the walker's to carry.
      embedSunDiscInDoorSlab(s.tools);
    }
    return {
      action: check.allowed ? 'door_open' : 'door_blocked',
      detail: check.allowed ? 'Sun disc turned in door seal' : `Missing: ${check.missingTools.join(', ')}`,
    };
  }

  // 4. Optional Area 4a treasury hero chest (SP8): first nearby press pries open with prybar (jewel stays visible on cloth);
  //    a subsequent deliberate nearby press takes the gold scorpion jewel. A visitor may leave it and exit freely.
  const chestDist = by
    ? treasuryChestTouchDistanceM(by.at)
    : Math.hypot(
        TREASURY_CHEST_INTERACT_POS[0] - pos[0],
        TREASURY_CHEST_INTERACT_POS[1] - (pos[1] + RIDE_HEIGHT_M),
        TREASURY_CHEST_INTERACT_POS[2] - pos[2],
      );
  const chestReach = by ? TREASURY_CHEST_HAND_REACH_M : TREASURY_CHEST_DESKTOP_REACH_M;
  // The hero chest backs onto a solid wall. Proximity on its own would also
  // let a press from outside the room (or a tracked hand through that wall) act.
  const insideChestRoom = pos.every((v, axis) => v >= chestRoom.min[axis] && v <= chestRoom.max[axis]);
  if (insideChestRoom && chestDist <= chestReach) {
    const m = s.mechanisms;
    if (!m.treasuryChestOpened) {
      const req = checkTransitionTools('treasury_entry', 'pry_treasury_chest', s.tools.inventory, false);
      if (!req.allowed) {
        return {
          action: 'treasury_chest_blocked',
          detail: `Missing: ${req.missingTools.join(', ')}`,
        };
      }
      m.treasuryChestOpened = true;
      m.treasurySmallCreaturesScattered = true;
      s.tools.doorSealMessages = [];
      return { action: 'pry_treasury_chest', detail: 'Pried open treasury chest' };
    }
    if (!m.treasuryJewelTaken && (!by || !by.useOnly)) {
      m.treasuryJewelTaken = true;
      return { action: 'take_treasury_jewel', detail: 'Took gold scorpion jewel' };
    }
  }

  // 4b. Area 4a (Treasury) carved & painted relief wall (SP8): brush clears dust veil when inside the room.
  if (insideChestRoom && !s.mechanisms.treasuryWallBrushed) {
    const wallX = Math.max(6.25, Math.min(10.95, by ? by.at[0] : pos[0]));
    const wallY = -2.2;
    const wallZ = -42.195;
    const wallDist = by
      ? Math.hypot(wallX - by.at[0], wallY - by.at[1], wallZ - by.at[2])
      : Math.hypot(wallX - pos[0], wallZ - pos[2]);
    const wallReach = by ? TREASURY_CHEST_HAND_REACH_M : 1.8;
    if (wallDist <= wallReach) {
      const req = checkTransitionTools('treasury_chest_opened', 'brush_treasury_wall', s.tools.inventory, false);
      if (!req.allowed) {
        return {
          action: 'treasury_wall_blocked',
          detail: `Missing: ${req.missingTools.join(', ')}`,
        };
      }
      s.mechanisms.treasuryWallBrushed = true;
      s.tools.doorSealMessages = [];
      return { action: 'brush_treasury_wall', detail: 'Brushed dust off treasury relief wall' };
    }
  }

  // 4b2. Area 4a (Treasury) interactive big storage jars, clay pot, and coins (Ruling 538rf 494qu).
  if (insideChestRoom) {
    const propHit = interactTreasuryProps(s, pos, by);
    if (propHit) return propHit;
  }

  const m = s.mechanisms;
  const dist2d = (tx: number, tz: number) => Math.hypot(tx - pos[0], tz - pos[2]);

  // 4c. Area 3 (Entry Ramp), shared target picker (Ruling 538ly + Order 420 F04):
  //     exact same target as liveInteractionPrompts (desktop requires target in view).
  if (s.areaId === RAMP_AREA_ID && !m.escapeActive) {
    let hit: { kind: 'ramp_brazier' | 'ramp_wall_torch' | 'ramp_trap_stone'; index?: number } | null = null;
    if (!by) {
      const picked = pickRampTarget(s, false);
      if (picked) hit = { kind: picked.kind as 'ramp_brazier' | 'ramp_wall_torch' | 'ramp_trap_stone', index: picked.index };
    } else {
      const hasFlame = rampWalkerHasFlame(s);
      const handWantsFlame = handMatchesAction(s, by.hand, 'light_ramp_brazier');
      const handWantsPrybar = handMatchesAction(s, by.hand, 'press_dart_stone_prybar');
      let best: { kind: 'ramp_brazier' | 'ramp_wall_torch' | 'ramp_trap_stone'; index?: number; d: number; matchesHand: boolean } | null = null;
      const offer = (kind: 'ramp_brazier' | 'ramp_wall_torch' | 'ramp_trap_stone', index: number | undefined, d: number, reach: number) => {
        if (d > reach) return;
        const matchesHand = kind === 'ramp_trap_stone' ? handWantsPrybar : handWantsFlame;
        if (!best || (matchesHand && !best.matchesHand) || (matchesHand === best.matchesHand && d < best.d)) {
          best = { kind, index, d, matchesHand };
        }
      };
      if (hasFlame && !m.rampBrazierLit) {
        offer('ramp_brazier', 0, dist2d(RAMP_BRAZIER.centre[0], RAMP_BRAZIER.centre[2]), RAMP_FIRE_LIGHT_REACH_M);
      }
      if (hasFlame) {
        RAMP_WALL_TORCHES.forEach((t, i) => {
          if (!m.rampWallTorchesLit[i]) offer('ramp_wall_torch', i, dist2d(t.centre[0], t.centre[2]), RAMP_FIRE_LIGHT_REACH_M);
        });
      }
      if (!m.dartStonePressed && isToolWithWalker(s.tools.inventory.prybar, false) && !isOnRampTrapStone(pos[0], pos[2])) {
        offer('ramp_trap_stone', 0, dist2d(RAMP_TRAP_STONE.centre[0], RAMP_TRAP_STONE.centre[2]), RAMP_TRAP_PRYBAR_REACH_M);
      }
      hit = best;
    }
    if (hit?.kind === 'ramp_brazier') {
      sim.performAction({ kind: 'action', action: 'light_ramp_brazier', targetStateId: 'ramp_brazier_lit' });
      return { action: 'light_ramp_brazier', detail: 'Lit the ramp brazier' };
    }
    if (hit?.kind === 'ramp_wall_torch' && hit.index !== undefined) {
      m.rampWallTorchesLit[hit.index] = true;
      const lit = m.rampWallTorchesLit.filter(Boolean).length;
      return { action: 'light_ramp_wall_torch', detail: `Lit ramp wall torch ${hit.index + 1} (${lit} of 3 lit)` };
    }
    if (hit?.kind === 'ramp_trap_stone') {
      sim.performAction({ kind: 'action', action: 'press_dart_stone_prybar' });
      return { action: 'press_dart_stone_prybar', detail: 'Pressed the raised stone with the pry bar — darts spent' };
    }
  }

  // 5a. Hall of Pillars oil troughs: by distance from the trough point alone (Ruling 538mm), so they light from
  // the entrance stand point just outside the doorway (Area 3) as well as from inside the hall.
  if (
    !m.pillarsOilLit &&
    hasHeldLitTorch(s) &&
    (withinPillarsTroughReach(pos[0], pos[2]) || (by != null && distanceToPillarsOilTrough(by.at) <= PILLARS_TROUGH_TOUCH_M))
  ) {
    sim.performAction({ kind: 'action', action: 'light_pillars_oil', targetStateId: 'pillars_lit' });
    return { action: 'light_pillars_oil', detail: 'Lit Hall of Pillars oil troughs' };
  }

  // 5. Area 4 (Hall of Pillars): 4 mirrors & far door
  if (s.areaId === '4') {
    // Walk state table, area 4: the troughs are lit first (`pillars_lit`), then the four mirrors are turned.
    if (m.pillarsOilLit && !m.sunBeamHitsSeal) {
      // One press turns one mirror: the nearest one not yet turned, within reach of the walker.
      // The beam reaches the seal (and the far door opens) only when the fourth is turned.
      let nearest = -1;
      let nearestD = PILLARS_MIRROR_REACH_M;
      PILLARS_MIRRORS.forEach((mirror, i) => {
        const d = dist2d(mirror.centre[0], mirror.centre[2]);
        if (!m.mirrorsAligned[i] && d <= nearestD) {
          nearest = i;
          nearestD = d;
        }
      });
      if (nearest >= 0) {
        const turned = m.mirrorsAligned.filter(Boolean).length + 1;
        if (turned < PILLARS_MIRRORS.length) {
          m.mirrorsAligned[nearest] = true;
          return { action: 'align_mirror', detail: `Turned mirror ${turned} of ${PILLARS_MIRRORS.length}` };
        }
        sim.performAction({ kind: 'action', action: 'align_four_mirrors', targetStateId: 'pillars_mirrors_aligned' });
        return { action: 'align_four_mirrors', detail: 'Turned the last mirror: the sun beam opens the far door' };
      }
    }
  }

  if (s.areaId === '5') {
    if (!by) {
      const bridgeTarget = pickBridgeDesktopTarget(s);
      if (bridgeTarget?.kind === 'bridge_chain') {
        resetBridgeBrinkSoftStop(sim);
        sim.performAction({ kind: 'action', action: 'pull_bridge_chain', targetStateId: 'bridge_extended' });
        return { action: 'pull_bridge_chain', detail: 'Pulled blade bridge chain' };
      }
      if (bridgeTarget?.kind === 'bridge_oil') {
        resetBridgeBrinkSoftStop(sim);
        sim.performAction({ kind: 'action', action: 'light_bridge_oil', targetStateId: 'bridge_lit' });
        return { action: 'light_bridge_oil', detail: 'Lit blade bridge oil basin' };
      }
    } else if (
      !m.bridgeChainPulled &&
      (distToBox3d(BRIDGE_SOLIDS.pullChain.centre, BRIDGE_SOLIDS.pullChain.size, by.at) <= (by.useOnly ? 0.95 : BRIDGE_CHAIN_HAND_REACH_M) ||
        (by.useOnly && dist2d(1.8, -55.4) <= 1.4))
    ) {
      sim.performAction({ kind: 'action', action: 'pull_bridge_chain', targetStateId: 'bridge_extended' });
      return { action: 'pull_bridge_chain', detail: 'Pulled blade bridge chain' };
    }
  }

  // 7. Area 6 (Key Room): jam gears with pry bar, or pull wedged pry bar free once slabs are fully up (Ruling 538sf; Order 396 controller trigger)
  if (
    s.areaId === '6' &&
    m.keyRoomTrapActive &&
    !m.keyRoomGearsJammed &&
    (!by
      ? dist2d(-1.9, -68.8) < 3.5
      : by.useOnly &&
        handMatchesAction(s, by.hand, 'jam_gears') &&
        (dist2d(-1.9, -68.8) < 2.2 || dist3d(by.at, [-2.4, -2.0, -68.9]) <= 1.2))
  ) {
    const ok = sim.performAction({ kind: 'action', action: 'jam_gears', targetStateId: 'keyroom_unlocked' });
    return ok
      ? { action: 'jam_gears', detail: 'Jammed key room gears with pry bar' }
      : { action: 'jam_gears_blocked', detail: 'Missing: prybar' };
  }
  if (!by && s.areaId === '6' && m.keyRoomGearsJammed && m.keyRoomDoorsLockedOpen && s.tools.inventory.prybar.location === 'gear_recess' && dist2d(-1.9, -68.8) < 3.5) {
    if (m.keyRoomDoorDropProgress > 0) return showGearsLiftWait();
    sim.performAction({ kind: 'action', action: 'pull_prybar_from_gears', hand: 'main' });
    s.tools.doorSealMessages = [];
    stepToolSystem(s.tools, 0, pos, n.eyeHeightM, isBright);
    return { action: 'pull_prybar_from_gears', detail: 'Pulled pry bar free of gears' };
  }

  // 8. Area 7 (Gallery): shared target picker on desktop (Order 420 + SP18 + Ruling 538tg + Order 291/303)
  if (s.areaId === '7' && !by) {
    const gTarget = pickGalleryDesktopTarget(s, n.eyeHeightM, SCORPION_DESKTOP_STRIKE_TEXT);
    if (gTarget?.kind === 'gallery_wall_torch' && gTarget.index !== undefined) {
      const t = GALLERY_TORCHES[gTarget.index];
      sim.performAction({ kind: 'action', action: 'light_gallery_torches', torchIndices: [t.index] });
      return {
        action: 'light_gallery_torch',
        detail: `Lit gallery wall torch (${t.side} pillar ${t.pillarNumber})`,
      };
    }
    if (gTarget?.kind === 'gallery_scorpion') {
      const ok = sim.performAction({ kind: 'action', action: 'strike_scorpion' });
      if (!ok) return { action: 'strike_scorpion_blocked', detail: 'Missing: prybar' };
      if (m.scorpionDefeated) {
        sim.performAction({ kind: 'action', action: 'transition_state', targetStateId: 'gallery_scorpion_defeated' });
      }
      return {
        action: 'strike_scorpion',
        detail: m.scorpionDefeated
          ? 'Defeated giant scorpion'
          : `Struck giant scorpion (${m.scorpionHitsTaken}/${m.scorpionHitsRequired})`,
      };
    }
  } else if (s.areaId === '7' && by) {
    if (m.scorpionEmerged && !m.scorpionDefeated && !m.escapeActive && dist2d(m.scorpionPosition[0], m.scorpionPosition[2]) < 4.2) {
      const scorpionDist = dist2d(m.scorpionPosition[0], m.scorpionPosition[2]);
      const nearTorch = hasCarriedLitTorch(s)
        ? findNearestUnlitGalleryTorch(pos[0], pos[2], m.galleryTorchesLit, 3.2)
        : null;
      const torchCloser = nearTorch !== null && Math.hypot(pos[0] - nearTorch.x, pos[2] - nearTorch.z) < scorpionDist;
      const prybarLoc = s.tools.inventory.prybar.location;
      const hasPrybar = prybarLoc === 'main_hand' || prybarLoc === 'other_hand' || prybarLoc === 'rides_at';
      const holdingPrybarInThisHand = handMatchesAction(s, by.hand, 'strike_scorpion');
      const holdingLitTorchInThisHand = handMatchesAction(s, by.hand, 'light_gallery_torch');
      if (!nearTorch || holdingPrybarInThisHand || (!holdingLitTorchInThisHand && hasPrybar && !torchCloser)) {
        const ok = sim.performAction({ kind: 'action', action: 'strike_scorpion' });
        if (!ok) return { action: 'strike_scorpion_blocked', detail: 'Missing: prybar' };
        if (m.scorpionDefeated) {
          sim.performAction({ kind: 'action', action: 'transition_state', targetStateId: 'gallery_scorpion_defeated' });
        }
        return {
          action: 'strike_scorpion',
          detail: m.scorpionDefeated
            ? 'Defeated giant scorpion'
            : `Struck giant scorpion (${m.scorpionHitsTaken}/${m.scorpionHitsRequired})`,
        };
      }
    }
    if (hasCarriedLitTorch(s)) {
      const nearest = findNearestUnlitGalleryTorch(pos[0], pos[2], m.galleryTorchesLit, GALLERY_TORCH_REACH_M);
      if (nearest) {
        sim.performAction({ kind: 'action', action: 'light_gallery_torches', torchIndices: [nearest.index] });
        return {
          action: 'light_gallery_torch',
          detail: `Lit gallery wall torch (${nearest.side} pillar ${nearest.pillarNumber})`,
        };
      }
    }
  }

  // 9. Area 8 (Burial Chamber): oil channel (also reachable from the doorway entrance in Area 7), sarcophagus unlock, lid slide, mask lift
  const atBurialEntrance = s.areaId === '8' || (s.areaId === '7' && Math.abs(pos[0]) <= 1.25 && pos[2] <= -102.5);
  if (
    atBurialEntrance &&
    !m.burialOilLit &&
    hasHeldLitTorch(s) &&
    (isNearBurialOilChannel(pos[0], pos[2]) || (by != null && distanceToBurialOilTrough(by.at) <= BURIAL_OIL_TOUCH_M))
  ) {
    if (!s.visitedStates.includes('burial_entry')) {
      sim.recordTargetState('burial_entry');
    }
    sim.performAction({ kind: 'action', action: 'light_burial_oil', targetStateId: 'burial_lit' });
    return { action: 'light_burial_oil', detail: 'Lit burial chamber oil channel' };
  }
  if (s.areaId === '8' && m.burialOilLit) {
    const nearSarcophagus = isNearBurialSarcophagus(pos[0], pos[2], m.sarcophagusUnlocked);
    if (nearSarcophagus) {
      if (!m.sarcophagusUnlocked) {
        const ok = sim.performAction({ kind: 'action', action: 'unlock_sarcophagus', targetStateId: 'burial_unlocked' });
        return ok
          ? { action: 'unlock_sarcophagus', detail: 'Unlocked sarcophagus with tomb key' }
          : { action: 'unlock_sarcophagus_blocked', detail: 'Missing: key' };
      }
      if (m.sarcophagusLidOpenProgress === 0) {
        sim.performAction({ kind: 'action', action: 'push_sarcophagus_lid', targetStateId: 'burial_lid_open' });
        return { action: 'push_sarcophagus_lid', detail: 'Pushed open sarcophagus lid' };
      }
      if (m.sarcophagusLidOpenProgress < 0.85) {
        return { action: 'sarcophagus_lid_sliding', detail: 'Sarcophagus lid is still sliding open' };
      }
      if (m.sarcophagusLidOpenProgress >= 0.85 && !m.maskLifted) {
        // Ruling 538rw: on controllers, trigger lifts the mask only when the head or pressing controller points at the mask.
        if (by?.handKind === 'controller' && by.useOnly && !pointsAtBurialMask(s, by)) {
          return { action: 'none', detail: 'Nothing within reach' };
        }
        if (opts?.canStartEscape && !opts.canStartEscape()) {
          opts.onEscapeBlocked?.();
          s.tools.doorSealMessages = [{
            thing: 'mask',
            kind: 'take',
            text: 'Escape route settling — hold a moment',
            worldPosition: [pos[0], pos[1] + n.eyeHeightM - 0.35, pos[2] - 0.9],
            atReadingDistance: true,
            strongShadow: true,
            style: MESSAGE_VISUAL_STYLE,
            walkerDistanceM: 0.9,
            opacity: 1,
          }];
          rememberPendingMaskLift(sim, by, opts, 'walker');
          return { action: 'lift_mask_waiting', detail: 'Waiting for escape assets before starting collapse' };
        }
        clearPendingMaskLift(sim);
        sim.performAction({ kind: 'action', action: 'lift_mask', targetStateId: 'escape_burial_start', hand: by?.hand });
        s.tools.doorSealMessages = [];
        stepToolSystem(s.tools, 0, pos, n.eyeHeightM, isBright, by?.headHeightM);
        return { action: 'lift_mask', detail: 'Lifted golden burial mask — escape begins' };
      }
    }
  }

  return { action: 'none', detail: 'Nothing within reach' };
}

const BURIAL_OIL_TROUGHS_2D = [
  BURIAL_FIRE_TROUGHS.leftShort,
  BURIAL_FIRE_TROUGHS.rightShort,
  BURIAL_FIRE_TROUGHS.backChannel,
] as const;

/**
 * Shared Burial Chamber oil-channel reach (Order 379):
 * covers the doorway oil spot (-0.25, -105.375) and every flanking/back oil trough
 * (leftShort, rightShort, backChannel) within 2.4 m horizontally so a visitor carrying
 * a lit torch who walks down to the sarcophagus or around the back oil channel still
 * sees `E: Light oil channel` and can light it with E.
 */
function isNearBurialOilChannel(x: number, z: number): boolean {
  if (Math.hypot(-0.25 - x, -105.375 - z) < 3.8) return true;
  for (const t of BURIAL_OIL_TROUGHS_2D) {
    const dx = Math.max(0, Math.abs(x - t.centre[0]) - t.size[0] * 0.5);
    const dz = Math.max(0, Math.abs(z - t.centre[2]) - t.size[2] * 0.5);
    if (Math.hypot(dx, dz) <= 2.4) return true;
  }
  return false;
}

/**
 * Shared Burial Chamber sarcophagus reach (Order 292 + Order 379):
 * used by both `interactLive` and `liveInteractionPrompts` so the on-screen line
 * and the action key (E / controller trigger) never disagree on either side of the dais.
 */
function isNearBurialSarcophagus(x: number, z: number, sarcophagusUnlocked: boolean): boolean {
  return (
    Math.hypot(0 - x, -109.6 - z) < 3.8 ||
    Math.hypot(-1.312 - x, -110.5 - z) < 3.5 ||
    Math.hypot(1.312 - x, -110.5 - z) < 3.5 ||
    (!sarcophagusUnlocked && Math.hypot(0 - x, -108.5 - z) <= 3.5)
  );
}

const SARCOPHAGUS_NEEDS_KEY_TEXT = 'Locked. You need the tomb key from the Key Room';

/**
 * Tracked-hands hint for the Entry Ramp pressure stone (Ruling 538rx):
 * stone stays at 2.00 m for desktop E, controller trigger, and empty-hand pinch,
 * and 0.46 m for held-bar touch. Tells a tracked-hands player to belt the pry bar and pinch.
 */
export const RAMP_STONE_HAND_HINT_TEXT = 'Belt pry bar and pinch to press stone.';

/** Scorpion-in-reach prompts for desktop, VR controllers, and tracked hands (Order 235 + Order 291). */
export const SCORPION_DESKTOP_STRIKE_TEXT = 'E: Strike scorpion with pry bar';
export const SCORPION_DESKTOP_TORCH_SWITCH_TEXT = 'Torch wards it — switch to pry bar (E)';
export const SCORPION_DESKTOP_OTHER_SWITCH_TEXT = 'Switch to pry bar to strike scorpion (E)';
export const SCORPION_DESKTOP_EMPTY_SWITCH_TEXT = 'Get pry bar to strike scorpion (E)';
/** Order 291: honest location-aware prompts when the pry bar is not on the player, plus middle-range lead-in. */
export const SCORPION_PRYBAR_IN_GEARS_TEXT = 'Your pry bar is in the Key Room gears. Go back and take it; the doors stay open.';
export const SCORPION_PRYBAR_DROPPED_TEXT = 'You dropped your pry bar. Go back and pick it up.';
export const SCORPION_PRYBAR_IN_CAMP_TEXT = 'Your pry bar is back in the camp crate. Go back and take it.';
export const SCORPION_APPROACH_STRIKE_TEXT = 'Move closer and strike with the pry bar';
export const KEYROOM_LEAVE_PRYBAR_REMINDER_TEXT = 'Take your pry bar with you';

export const SCORPION_CONTROLLER_STRIKE_TEXT = 'Strike scorpion with pry bar (trigger or swing)';
export const SCORPION_CONTROLLER_BELT_TEXT = 'Squeeze belt for pry bar to strike scorpion';
export const SCORPION_CONTROLLER_TORCH_SWITCH_TEXT = 'Torch wards it — squeeze to take pry bar';
export const SCORPION_CONTROLLER_GET_PRYBAR_TEXT = 'Squeeze to take pry bar to strike scorpion';

export const SCORPION_HAND_STRIKE_TEXT = 'Strike scorpion with pry bar (pinch or swing)';
export const SCORPION_HAND_BELT_TEXT = 'Pinch belt for pry bar to strike scorpion';
export const SCORPION_HAND_TORCH_SWITCH_TEXT = 'Torch wards it — pinch to take pry bar';
export const SCORPION_HAND_GET_PRYBAR_TEXT = 'Pinch to take pry bar to strike scorpion';

const SCORPION_CONTROLLER_TO_HAND: Readonly<Record<string, string>> = {
  [SCORPION_CONTROLLER_STRIKE_TEXT]: SCORPION_HAND_STRIKE_TEXT,
  [SCORPION_CONTROLLER_BELT_TEXT]: SCORPION_HAND_BELT_TEXT,
  [SCORPION_CONTROLLER_TORCH_SWITCH_TEXT]: SCORPION_HAND_TORCH_SWITCH_TEXT,
  [SCORPION_CONTROLLER_GET_PRYBAR_TEXT]: SCORPION_HAND_GET_PRYBAR_TEXT,
};

/**
 * Rewrites live interaction prompts that have a tracked-hands-specific hint (Ruling 538rx, Order 235),
 * leaving desktop, controller, and all other interaction prompts untouched.
 */
/** Post-jam Key Room pry bar prompts: doors stay permanently locked open, and the player needs the bar for the Gallery scorpion ahead. */
export const KEYROOM_TAKE_PRYBAR_DESKTOP_TEXT = 'E: Take pry bar — doors stay open';
export const KEYROOM_TAKE_PRYBAR_CONTROLLER_TEXT = 'Squeeze to take pry bar — doors stay open';
export const KEYROOM_TAKE_PRYBAR_HAND_TEXT = 'Pinch to take pry bar — doors stay open';

export const FRONT_DOOR_SEAL_CONTROLLER_TEXT = 'Pull trigger or touch sun disc to door seal.';
export const FRONT_DOOR_SEAL_HAND_TEXT = 'Touch sun disc to door seal.';
export const RAMP_BRAZIER_CONTROLLER_TEXT = 'Pull trigger or touch torch to brazier.';
export const RAMP_BRAZIER_HAND_TEXT = 'Touch torch to brazier.';
export const PILLARS_OIL_TROUGH_CONTROLLER_TEXT = 'Pull trigger or touch torch to oil trough.';
export const PILLARS_OIL_TROUGH_HAND_TEXT = 'Touch torch to oil trough.';
export const BRIDGE_OIL_BASIN_TOUCH_TEXT = 'Touch torch to oil basin.';
export const KEYROOM_GEARS_CONTROLLER_TEXT = 'Pull trigger or touch pry bar to gears.';
export const KEYROOM_GEARS_HAND_TEXT = 'Touch pry bar to gears.';
export const WALL_TORCH_CONTROLLER_TEXT = 'Pull trigger or touch torch to wall torch.';
export const WALL_TORCH_HAND_TEXT = 'Touch torch to wall torch.';

export function formatSessionInteractionPrompt(
  msg: WorldMessagePlacement,
  inSession: boolean,
  inputKind: 'controller' | 'hand' = 'controller',
): WorldMessagePlacement {
  if (!inSession || msg.kind !== 'take') return msg;
  if (msg.thing === 'disc' && msg.text === 'Fit sun disc in door') {
    return {
      ...msg,
      text: inputKind === 'hand' ? FRONT_DOOR_SEAL_HAND_TEXT : FRONT_DOOR_SEAL_CONTROLLER_TEXT,
    };
  }
  if (msg.thing === 'torch' && msg.text === 'Light brazier') {
    return {
      ...msg,
      text: inputKind === 'hand' ? RAMP_BRAZIER_HAND_TEXT : RAMP_BRAZIER_CONTROLLER_TEXT,
    };
  }
  if (msg.thing === 'torch' && msg.text === 'Light oil trough') {
    return {
      ...msg,
      text: inputKind === 'hand' ? PILLARS_OIL_TROUGH_HAND_TEXT : PILLARS_OIL_TROUGH_CONTROLLER_TEXT,
    };
  }
  if (msg.thing === 'torch' && msg.text === 'Light oil basin') {
    return {
      ...msg,
      text: BRIDGE_OIL_BASIN_TOUCH_TEXT,
    };
  }
  if (msg.thing === 'torch' && msg.text === 'Light wall torch' && inputKind === 'controller') {
    return {
      ...msg,
      text: WALL_TORCH_CONTROLLER_TEXT,
    };
  }
  if (msg.thing === 'prybar') {
    if (msg.text === 'Jam gears with pry bar') {
      return {
        ...msg,
        text: inputKind === 'hand' ? KEYROOM_GEARS_HAND_TEXT : KEYROOM_GEARS_CONTROLLER_TEXT,
      };
    }
    if (inputKind === 'hand' && msg.text === 'Press stone with pry bar') {
      return { ...msg, text: RAMP_STONE_HAND_HINT_TEXT };
    }
    const handScorpion = SCORPION_CONTROLLER_TO_HAND[msg.text];
    if (handScorpion) {
      return inputKind === 'hand' ? { ...msg, text: handScorpion } : msg;
    }
  }
  const text = msg.text;
  if (/^(squeeze|pinch|pull trigger|trigger|swing|touch|belt|hold)\b/i.test(text)) {
    if (inputKind === 'hand' && /^squeeze\b/i.test(text)) {
      return { ...msg, text: text.replace(/^squeeze\b/i, 'Pinch') };
    }
    if (inputKind === 'controller' && /^pinch\b/i.test(text)) {
      return { ...msg, text: text.replace(/^pinch\b/i, 'Squeeze') };
    }
    return msg;
  }
  const verb = inputKind === 'hand' ? 'Pinch' : 'Squeeze';
  const body = text.charAt(0).toLowerCase() + text.slice(1);
  return { ...msg, text: `${verb} to ${body}` };
}

/**
 * World-space prompts for live actions, in the style of the camp pickups. The desktop names its key; a session names no control.
 * `reach` is the config's walk.reach, as `liveNumbers(config)` gives it; the page always hands it over.
 */
/** Order 322: passive Hall of Pillars mirror-count hint when 1..3 of 4 mirrors are turned and no unturned mirror is in reach. */
/** Hint shown when reaching a Hall of Pillars bronze mirror before lighting the entrance oil troughs (Order 410). */
export const PILLARS_UNLIT_MIRROR_HINT_TEXT = 'Light the oil troughs first.';

export function pillarsMirrorHintText(turned: number, total = PILLARS_MIRRORS.length): string | null {
  if (turned < 1 || turned >= total) return null;
  const remaining = total - turned;
  const tail =
    remaining === 1
      ? 'One is still dark.'
      : remaining === 2
        ? 'Two are still dark.'
        : remaining === 3
          ? 'Three are still dark.'
          : `${remaining} are still dark.`;
  return `Mirrors turned: ${turned} of ${total}. ${tail}`;
}

export function liveInteractionPrompts(
  state: FullWalkState,
  eyeHeightM: number,
  inSession = false,
  reach: LiveReach = LIVE_REACH_AS_BUILT,
): WorldMessagePlacement[] {
  const out: WorldMessagePlacement[] = [];
  const w = state.walker;
  const m = state.mechanisms;
  const strongShadow = !isBrightArea(state.areaId);
  let desktopSlot = 0;
  const addDesktopCentered = (
    thing: ToolId,
    text: string,
    walkerDistanceM = 0.4,
    kind: WorldMessagePlacement['kind'] = 'take',
  ) => {
    const fx = -Math.sin(w.yaw);
    const fz = -Math.cos(w.yaw);
    const y = w.y + eyeHeightM - 0.04 - desktopSlot * 0.16;
    const d = Math.min(1.25, clearReadDistanceM(w.x, y, w.z, fx, fz));
    desktopSlot += 1;
    out.push({
      thing,
      kind,
      text,
      worldPosition: [w.x + fx * d, y, w.z + fz * d],
      atReadingDistance: true,
      strongShadow,
      style: MESSAGE_VISUAL_STYLE,
      walkerDistanceM,
      opacity: 1,
    });
  };
  const add = (
    thing: ToolId,
    text: string,
    x: number,
    y: number,
    z: number,
    maxDist = 3.5,
    kind: WorldMessagePlacement['kind'] = 'take',
  ) => {
    const d = Math.hypot(x - w.x, z - w.z);
    if (d <= maxDist) {
      out.push({
        thing,
        kind,
        text: inSession ? text.replace(/^[A-Z]: /, '') : text,
        worldPosition: [x, Math.max(y, w.y + eyeHeightM - 0.35), z],
        atReadingDistance: true,
        strongShadow,
        style: MESSAGE_VISUAL_STYLE,
        walkerDistanceM: d,
        opacity: 1,
      });
    }
  };

  if (!inSession && state.areaId === '1' && !m.escapeActive) {
    if (campLampPressLights(state.tools, w)) {
      addDesktopCentered('torch', 'E: Light torch at lantern');
    } else {
      let bestTool: ToolId | null = null;
      let bestToolDist = 3.2;
      for (const id of ALL_TOOL_IDS) {
        const loc = state.tools.inventory[id].location;
        if (loc !== 'camp_crate' && loc !== 'ground') continue;
        const tp = state.tools.positions[id];
        const d = Math.hypot(tp[0] - w.x, tp[2] - w.z);
        if (d < bestToolDist) {
          bestToolDist = d;
          bestTool = id;
        }
      }
      const crateDist = campCrateContestDistance(m, state.tools.inventory, w);
      const mapRivalM = Math.min(bestTool ? bestToolDist : Number.POSITIVE_INFINITY, crateDist);
      if (campMapWinsPress(m, w, mapRivalM)) {
        addDesktopCentered('prybar', 'E: Take camp map');
      } else if (bestTool === 'torch') {
        addDesktopCentered('torch', 'E: Take torch');
      } else if (bestTool === 'prybar') {
        addDesktopCentered('prybar', 'E: Take pry bar');
      } else if (bestTool === 'disc') {
        addDesktopCentered(
          'disc',
          state.tools.inventory.disc.location === 'camp_crate'
            ? 'E: Take sun disc (to satchel)'
            : 'E: Take sun disc',
        );
      } else if (crateDist < Number.POSITIVE_INFINITY) {
        addDesktopCentered('prybar', 'E: Pry open supply crate');
      }
    }
  }
  if (!inSession && !m.escapeActive && isCampMapHeld(m)) {
    addDesktopCentered('prybar', campMapDropsOnTable(m, w) ? 'Q: Lay map on table' : 'Q: Drop camp map', 1.4);
  }
  const atClosedFrontDoor =
    !m.doorSunDiscTurned &&
    m.tombDoorOpenProgress <= 0 &&
    !m.escapeActive &&
    Math.hypot(DOOR_SEAL_AT[0] - w.x, DOOR_SEAL_AT[1] - w.z) < reach.doorSealReachM;
  const frontDoorMissingDisc =
    atClosedFrontDoor && !isToolWithWalker(state.tools.inventory.disc, true);
  if (frontDoorMissingDisc) {
    const fx = -Math.sin(w.yaw);
    const fz = -Math.cos(w.yaw);
    const y = w.y + eyeHeightM - 0.15;
    const d = Math.min(1.35, clearReadDistanceM(w.x, y, w.z, fx, fz));
    out.push({
      thing: 'disc',
      kind: 'leftBehind',
      text: FRONT_DOOR_MISSING_DISC_TEXT,
      worldPosition: [w.x + fx * d, y, w.z + fz * d],
      atReadingDistance: true,
      strongShadow,
      style: MESSAGE_VISUAL_STYLE,
      walkerDistanceM: d,
      opacity: 1,
    });
  }
  if (
    !frontDoorMissingDisc &&
    !m.escapeActive &&
    !state.tools.inventory.torch.lit &&
    isToolWithWalker(state.tools.inventory.torch, true) &&
    ((state.areaId === '1' && w.z <= UNLIT_TORCH_CANYON_REMINDER_Z) ||
      state.areaId === '2' ||
      state.areaId === '3' ||
      state.areaId === '4')
  ) {
    const fx = -Math.sin(w.yaw);
    const fz = -Math.cos(w.yaw);
    const y = w.y + eyeHeightM - 0.15;
    const d = Math.min(1.35, clearReadDistanceM(w.x, y, w.z, fx, fz));
    out.push({
      thing: 'torch',
      kind: 'leftBehind',
      text: UNLIT_TORCH_CANYON_REMINDER_TEXT,
      worldPosition: [w.x + fx * d, y, w.z + fz * d],
      atReadingDistance: true,
      strongShadow,
      style: MESSAGE_VISUAL_STYLE,
      walkerDistanceM: d,
      opacity: 1,
    });
  }
  if (
    !inSession &&
    atClosedFrontDoor &&
    state.tools.inventory.disc.location !== 'camp_crate'
  ) {
    addDesktopCentered('disc', 'E: Fit sun disc in door');
  }

  if (state.areaId === RAMP_AREA_ID && !m.escapeActive) {
    if (!inSession) {
      // Order 420 (F04): desktop uses the exact same shared target picker as interactLive,
      // so off-screen props (e.g. ramp brazier behind/off-screen) never prompt.
      const rampTarget = pickRampTarget(state, false);
      if (rampTarget) {
        addDesktopCentered(rampTarget.thing, rampTarget.promptText);
      }
    } else {
      const near = (x: number, z: number, reach: number) => Math.hypot(x - w.x, z - w.z) <= reach;
      if (rampWalkerHasFlame(state)) {
        const [bx, , bz] = RAMP_BRAZIER.centre;
        if (!m.rampBrazierLit && near(bx, bz, RAMP_FIRE_LIGHT_REACH_M)) {
          add('torch', 'E: Light brazier', bx, RAMP_BRAZIER.firePoint[1], bz);
        }
        RAMP_WALL_TORCHES.forEach((t, i) => {
          if (!m.rampWallTorchesLit[i] && near(t.centre[0], t.centre[2], RAMP_FIRE_LIGHT_REACH_M)) {
            add('torch', 'E: Light wall torch', t.centre[0], t.firePoint[1], t.centre[2]);
          }
        });
      }
      const [sx, sy, sz] = RAMP_TRAP_STONE.centre;
      if (
        !m.dartStonePressed &&
        isToolWithWalker(state.tools.inventory.prybar, false) &&
        !isOnRampTrapStone(w.x, w.z) &&
        near(sx, sz, RAMP_TRAP_PRYBAR_REACH_M)
      ) {
        add('prybar', 'E: Press stone with pry bar', sx, sy, sz);
      }
    }
  }
  // The same rule as the action in interactLive (Ruling 538mm + Order 275 + Order 293): the prompt and the E key
  // never disagree. Desktop centers the prompt in front of the view so it shows from every spot and view where E
  // lights the oil; headset keeps its world-space trough prompt.
  if (!m.pillarsOilLit && withinPillarsTroughReach(w.x, w.z)) {
    if (hasHeldLitTorch(state)) {
      if (!inSession) {
        addDesktopCentered('torch', 'E: Light oil trough');
      } else {
        const pt = nearestPillarsTroughPoint(w.x, w.z);
        add('torch', 'E: Light oil trough', pt.x, -2.5, pt.z);
      }
    } else if (!inSession) {
      if (!state.tools.inventory.torch.lit) {
        const alreadyReminded =
          !m.escapeActive &&
          isToolWithWalker(state.tools.inventory.torch, true) &&
          (state.areaId === '3' || state.areaId === '4');
        if (!alreadyReminded) {
          addDesktopCentered('torch', 'Need a lit torch in hand to light oil');
        }
      } else {
        addDesktopCentered('torch', 'Hold lit torch in hand to light oil');
      }
    } else if (state.tools.inventory.torch.lit) {
      const pt = nearestPillarsTroughPoint(w.x, w.z);
      add('torch', 'Hold lit torch in hand to light oil', pt.x, -2.5, pt.z);
    }
  }
  // Order 421 (F08): after jamming the Key Room gears, put 'E: Take pry bar — doors stay open' first
  // and keep the Key Room iron torch holder ('Q: Stand torch in holder' / 'E: Take torch') from masking it
  // or looping Q/E while the pry bar is still wedged in the gears.
  const atKeyRoomJammedPrybar =
    state.areaId === '6' &&
    m.keyRoomGearsJammed &&
    m.keyRoomDoorsLockedOpen &&
    state.tools.inventory.prybar.location === 'gear_recess' &&
    Math.hypot(-1.9 - w.x, -68.8 - w.z) < 3.5;
  let emittedDesktopKeyRoomTakePrybar = false;
  if (!inSession && atKeyRoomJammedPrybar && m.keyRoomDoorDropProgress <= 0) {
    addDesktopCentered('prybar', KEYROOM_TAKE_PRYBAR_DESKTOP_TEXT, 0.25);
    emittedDesktopKeyRoomTakePrybar = true;
  }

  // Desktop keys and the iron torch holders: standing the torch (let-go key) and taking it back (use key).
  // Not in a headset session: there the hands do both at arm's length, and no control is named (Ruling 538lz).
  if (!inSession && !atKeyRoomJammedPrybar) {
    const torch = state.tools.inventory.torch;
    if (torch.location === 'main_hand' || torch.location === 'other_hand') {
      const h = ironHolderInDesktopReach(w.x, w.z, reach.ironHolderDesktopReachM);
      if (h && !m.escapeActive) {
        addDesktopCentered('torch', 'Q: Stand torch in holder');
      }
    } else if (torch.location === 'door_seal_holder' || (torch.location === 'rides_at' && state.tools.torchHolderId !== null)) {
      const tp = state.tools.positions.torch;
      const atShutSeal =
        !m.doorSunDiscTurned && Math.hypot(DOOR_SEAL_AT[0] - w.x, DOOR_SEAL_AT[1] - w.z) < reach.doorSealReachM;
      if (!(torch.location === 'door_seal_holder' && atShutSeal) && Math.hypot(tp[0] - w.x, tp[2] - w.z) < 3.2) {
        addDesktopCentered('torch', 'E: Take torch');
      }
    }
  }

  if (state.areaId === '4') {
    if (!m.pillarsOilLit && !m.escapeActive && out.length === 0) {
      let nearestMirror: (typeof PILLARS_MIRRORS)[number] | null = null;
      let nearestDist = PILLARS_MIRROR_REACH_M;
      for (const mirror of PILLARS_MIRRORS) {
        const d = Math.hypot(mirror.centre[0] - w.x, mirror.centre[2] - w.z);
        if (d <= nearestDist) {
          nearestDist = d;
          nearestMirror = mirror;
        }
      }
      if (nearestMirror) {
        addDesktopCentered('torch', PILLARS_UNLIT_MIRROR_HINT_TEXT, 0.4, 'leftBehind');
      }
    } else if (m.pillarsOilLit && !m.sunBeamHitsSeal) {
      let hasMirrorInReach = false;
      if (!inSession) {
        hasMirrorInReach = PILLARS_MIRRORS.some((mirror, i) => {
          const [mx, , mz] = mirror.centre;
          return !m.mirrorsAligned[i] && Math.hypot(mx - w.x, mz - w.z) <= PILLARS_MIRROR_REACH_M;
        });
        if (hasMirrorInReach) addDesktopCentered('disc', 'E: Turn mirror');
      } else {
        PILLARS_MIRRORS.forEach((mirror, i) => {
          const [mx, , mz] = mirror.centre;
          if (!m.mirrorsAligned[i] && Math.hypot(mx - w.x, mz - w.z) <= PILLARS_MIRROR_REACH_M) {
            hasMirrorInReach = true;
            add('disc', 'E: Turn mirror', mx, -2.0, mz, PILLARS_MIRROR_REACH_M);
          }
        });
      }
      if (!hasMirrorInReach && out.length === 0 && !m.escapeActive) {
        const turned = m.mirrorsAligned.filter(Boolean).length;
        const hint = pillarsMirrorHintText(turned, PILLARS_MIRRORS.length);
        if (hint) {
          addDesktopCentered('disc', hint, 0.4, 'leftBehind');
        }
      }
    }
  } else if (state.areaId === '4a') {
    const chestDist3d = Math.hypot(
      TREASURY_CHEST_INTERACT_POS[0] - w.x,
      TREASURY_CHEST_INTERACT_POS[1] - (w.y + RIDE_HEIGHT_M),
      TREASURY_CHEST_INTERACT_POS[2] - w.z,
    );
    const heroChestActive = !m.treasuryChestOpened || !m.treasuryJewelTaken;
    if (chestDist3d <= TREASURY_CHEST_DESKTOP_REACH_M) {
      if (!inSession) {
        if (!m.treasuryChestOpened) {
          addDesktopCentered('prybar', 'E: Pry open chest');
        } else if (!m.treasuryJewelTaken) {
          addDesktopCentered('prybar', 'E: Take gold scorpion jewel');
        }
      } else if (!m.treasuryChestOpened) {
        add(
          'prybar',
          'E: Pry open chest',
          TREASURY_CHEST_INTERACT_POS[0] - 0.25,
          Math.max(-2.15, w.y + eyeHeightM - 0.18),
          TREASURY_CHEST_INTERACT_POS[2],
          TREASURY_CHEST_DESKTOP_REACH_M,
        );
      }
    }
    if (!m.treasuryWallBrushed) {
      const wallX = Math.max(6.25, Math.min(10.95, w.x));
      if (!inSession) {
        if (Math.hypot(wallX - w.x, -42.195 - w.z) <= 1.8) {
          addDesktopCentered('brush', 'E: Brush carved wall');
        }
      } else {
        add('brush', 'E: Brush carved wall', wallX, -2.2, -42.195);
      }
    }
    if (!heroChestActive || chestDist3d > TREASURY_CHEST_DESKTOP_REACH_M) {
      treasuryPropPrompts(state, add);
    }
  } else if (state.areaId === '5') {
    if (!inSession) {
      const bridgeTarget = pickBridgeDesktopTarget(state);
      const basinDist = Math.hypot(-1.75 - w.x, -55.2 - w.z);
      const chainDist = Math.hypot(1.8 - w.x, -55.4 - w.z);
      const canLightBasin = !m.bridgeOilBasinLit && hasHeldLitTorch(state) && basinDist < 3.5;
      const canPullChain = !m.bridgeChainPulled && chainDist < 3.5;
      if (bridgeTarget) {
        addDesktopCentered(bridgeTarget.thing, bridgeTarget.promptText);
        if (bridgeTarget.kind === 'bridge_chain' && canLightBasin) {
          addDesktopCentered('torch', 'E: Light oil basin');
        } else if (bridgeTarget.kind === 'bridge_oil' && canPullChain) {
          addDesktopCentered('prybar', 'E: Pull bridge chain');
        }
      }
    } else {
      if (!m.bridgeOilBasinLit && state.tools.inventory.torch.lit) {
        if (state.tools.inventory.torch.location === 'rides_at') {
          add('torch', 'Hold lit torch in hand to light oil', -1.75, -2.5, -55.2);
        } else {
          add('torch', 'E: Light oil basin', -1.75, -2.5, -55.2);
        }
      }
      if (!m.bridgeChainPulled) add('prybar', 'E: Pull bridge chain', 1.8, -2.0, -55.4);
    }
    const onNearLedgeFacingBridge =
      !m.escapeActive &&
      (m.bridgeSwingProgress >= 1 || m.bridgeChainPulled) &&
      w.z >= -56.4 &&
      w.z <= -54.0 &&
      Math.abs(w.x) <= 2.2 &&
      (m.bridgeOilBasinLit || !state.tools.inventory.torch.lit || Math.hypot(-1.75 - w.x, -55.2 - w.z) > 1.6);
    if (onNearLedgeFacingBridge) {
      const fx = -Math.sin(w.yaw);
      const fz = -Math.cos(w.yaw);
      const y = w.y + eyeHeightM - 0.04;
      const d = Math.min(1.35, clearReadDistanceM(w.x, y, w.z, fx, fz));
      out.push({
        thing: 'prybar',
        kind: 'leftBehind',
        text: m.bridgeSwingProgress >= 1 ? BRIDGE_CROSSING_CUE_TEXT : BRIDGE_LOWERING_CUE_TEXT,
        worldPosition: [w.x + fx * d, y, w.z + fz * d],
        atReadingDistance: true,
        strongShadow,
        style: MESSAGE_VISUAL_STYLE,
        walkerDistanceM: d,
        opacity: 1,
      });
    }
  } else if (state.areaId === '6') {
    const keyRoomLeavePrybarReminder =
      m.keyRoomGearsJammed &&
      m.keyRoomDoorsLockedOpen &&
      m.keyRoomDoorDropProgress <= 0 &&
      state.tools.inventory.prybar.location === 'gear_recess';
    const keyRoomGearDist = Math.hypot(-1.9 - w.x, -68.8 - w.z);
    if (!inSession) {
      // Order 420 (F07) + Order 421 (F08): desktop uses the shared target picker as interactLive,
      // without duplicating the F08 jammed pry bar prompt already emitted at prompts[0].
      if (!emittedDesktopKeyRoomTakePrybar) {
        const krTarget = pickKeyRoomDesktopTarget(state, eyeHeightM, KEYROOM_TAKE_PRYBAR_DESKTOP_TEXT);
        if (krTarget) {
          addDesktopCentered(krTarget.thing, krTarget.promptText, 0.25);
        } else if (m.keyRoomTrapActive && !m.keyRoomGearsJammed) {
          const beforeLen = out.length;
          add('prybar', 'E: Jam gears with pry bar', -2.45, -1.95, -68.8, 6.5);
          if (out.length > beforeLen) out[out.length - 1].maxDisplayDistanceM = 6.5;
        }
      }
    } else {
      if (m.keyRoomTrapActive && !m.keyRoomGearsJammed) {
        const beforeLen = out.length;
        add('prybar', 'E: Jam gears with pry bar', -2.45, -1.95, -68.8, 6.5);
        if (out.length > beforeLen) out[out.length - 1].maxDisplayDistanceM = 6.5;
      }
      if (keyRoomLeavePrybarReminder && keyRoomGearDist <= 3.5) {
        add('prybar', KEYROOM_TAKE_PRYBAR_CONTROLLER_TEXT, -2.45, -1.95, -68.8);
      }
      const wallTorch = !m.escapeActive ? keyRoomWallTorchInReach(state, inSession) : -1;
      if (wallTorch >= 0) {
        const flame = KEYROOM_TORCHES[wallTorch].flamePos;
        add('torch', 'E: Light wall torch', flame[0], Math.min(flame[1], w.y + eyeHeightM + 0.05), flame[2]);
      }
    }
    // Order 291 + Order 330: short reminder when leaving the Key Room with the pry bar still in the gears,
    // shown only when no active action prompt is usable at this spot (desktop, controllers, and tracked hands).
    if (keyRoomLeavePrybarReminder && out.length === 0 && (!inSession ? keyRoomGearDist >= 3.5 : keyRoomGearDist > 3.5) && w.z <= -70.0) {
      const fx = -Math.sin(w.yaw);
      const fz = -Math.cos(w.yaw);
      const y = w.y + eyeHeightM - 0.04;
      const d = Math.min(1.25, clearReadDistanceM(w.x, y, w.z, fx, fz));
      out.push({
        thing: 'prybar',
        kind: 'leftBehind',
        text: KEYROOM_LEAVE_PRYBAR_REMINDER_TEXT,
        worldPosition: [w.x + fx * d, y, w.z + fz * d],
        atReadingDistance: true,
        strongShadow,
        style: MESSAGE_VISUAL_STYLE,
        walkerDistanceM: d,
        opacity: 1,
      });
    }
  } else if (state.areaId === '7') {
    const showScorpionCue =
      !m.escapeActive &&
      !m.scorpionDefeated &&
      !hasLitTorchInHand(state) &&
      (m.scorpionSetBackCueActive === true ||
        m.scorpionApproachCueActive === true ||
        (m.scorpionEmerged && !m.scorpionApproachCueShown));
    if (showScorpionCue) {
      const fx = -Math.sin(w.yaw);
      const fz = -Math.cos(w.yaw);
      const y = w.y + eyeHeightM - 0.04;
      const d = Math.min(1.25, clearReadDistanceM(w.x, y, w.z, fx, fz));
      out.push({
        thing: 'torch',
        kind: 'leftBehind',
        text: SCORPION_TORCH_CUE_TEXT,
        worldPosition: [w.x + fx * d, y, w.z + fz * d],
        atReadingDistance: true,
        strongShadow,
        style: MESSAGE_VISUAL_STYLE,
        walkerDistanceM: d,
        opacity: 1,
      });
    }
    if (m.scorpionEmerged && !m.scorpionDefeated && !m.escapeActive) {
      const distToScorpion = Math.hypot(m.scorpionPosition[0] - w.x, m.scorpionPosition[2] - w.z);
      const prybarLoc = state.tools.inventory.prybar.location;
      const prybarInHand = prybarLoc === 'main_hand' || prybarLoc === 'other_hand';
      const prybarOnBelt = prybarLoc === 'rides_at';
      const prybarCarried = prybarInHand || prybarOnBelt;
      const emitScorpionNote = (text: string) => {
        const fx = -Math.sin(w.yaw);
        const fz = -Math.cos(w.yaw);
        const y = w.y + eyeHeightM - 0.04 - (!inSession ? desktopSlot * 0.16 : 0);
        const d = Math.min(1.25, clearReadDistanceM(w.x, y, w.z, fx, fz));
        if (!inSession) desktopSlot += 1;
        out.push({
          thing: 'prybar',
          kind: 'leftBehind',
          text,
          worldPosition: [w.x + fx * d, y, w.z + fz * d],
          atReadingDistance: true,
          strongShadow,
          style: MESSAGE_VISUAL_STYLE,
          walkerDistanceM: d,
          opacity: 1,
        });
      };

      if (!prybarCarried) {
        // Order 291 A: pry bar is not on the player — never show "switch to pry bar (E)" / squeeze / pinch;
        // state where the pry bar is and what to do (desktop, controller, and tracked hands).
        if (distToScorpion < SCORPION_APPROACH_PROMPT_REACH_M) {
          const missingText =
            prybarLoc === 'gear_recess'
              ? SCORPION_PRYBAR_IN_GEARS_TEXT
              : prybarLoc === 'ground'
                ? SCORPION_PRYBAR_DROPPED_TEXT
                : SCORPION_PRYBAR_IN_CAMP_TEXT;
          emitScorpionNote(missingText);
        }
      } else if (!inSession) {
        // Order 420 + Order 291 B: desktop strike vs wall-torch line uses the exact same shared target picker
        // as interactLive so prompt and E never disagree.
        const gTarget = pickGalleryDesktopTarget(state, eyeHeightM, SCORPION_DESKTOP_STRIKE_TEXT);
        if (gTarget?.kind === 'gallery_scorpion') {
          addDesktopCentered('prybar', gTarget.promptText);
        } else if (
          gTarget?.kind !== 'gallery_wall_torch' &&
          distToScorpion >= DESKTOP_SCORPION_STRIKE_REACH_M &&
          distToScorpion < SCORPION_APPROACH_PROMPT_REACH_M
        ) {
          emitScorpionNote(SCORPION_APPROACH_STRIKE_TEXT);
        }
      } else if (distToScorpion <= 3.5) {
        const text = prybarInHand ? SCORPION_CONTROLLER_STRIKE_TEXT : SCORPION_CONTROLLER_BELT_TEXT;
        const fx = -Math.sin(w.yaw);
        const fz = -Math.cos(w.yaw);
        const y = w.y + eyeHeightM - 0.04;
        const d = Math.min(1.25, clearReadDistanceM(w.x, y, w.z, fx, fz));
        out.push({
          thing: 'prybar',
          kind: 'take',
          text,
          worldPosition: [w.x + fx * d, y, w.z + fz * d],
          atReadingDistance: true,
          strongShadow,
          style: MESSAGE_VISUAL_STYLE,
          walkerDistanceM: d,
          opacity: 1,
        });
      } else if (distToScorpion < SCORPION_APPROACH_PROMPT_REACH_M) {
        emitScorpionNote(SCORPION_APPROACH_STRIKE_TEXT);
      }
    } else if (!m.burialOilLit && Math.abs(w.x) <= 1.25 && w.z <= -102.5) {
      const doorwayOilZ = Math.min(-105.375, w.z - 1.25);
      if (hasHeldLitTorch(state)) {
        add('torch', 'E: Light oil channel', 0, -2.0, doorwayOilZ, 4.0);
      } else if (
        state.tools.inventory.torch.lit &&
        state.tools.inventory.torch.location === 'rides_at' &&
        state.tools.torchHolderId === null
      ) {
        if (inSession) {
          add('torch', 'Squeeze belt for torch to light oil channel', 0, -2.0, doorwayOilZ, 4.0);
        } else {
          addDesktopCentered('torch', 'Hold your lit torch to light the oil channel', 0.4, 'leftBehind');
        }
      }
    }
    if (!inSession) {
      // Order 420: desktop Gallery wall-torch vs scorpion prompt uses the exact same shared target picker
      // as interactLive, with GALLERY_TORCH_REACH_M = 4.2 so all 16 wall torches prompt from the centre aisle.
      const gTarget = pickGalleryDesktopTarget(state, eyeHeightM, SCORPION_DESKTOP_STRIKE_TEXT);
      if (gTarget?.kind === 'gallery_wall_torch') {
        addDesktopCentered('torch', gTarget.promptText);
      }
    } else if (hasCarriedLitTorch(state)) {
      const nearest = findNearestUnlitGalleryTorch(w.x, w.z, m.galleryTorchesLit, GALLERY_TORCH_REACH_M);
      const scorpionActive = m.scorpionEmerged && !m.scorpionDefeated && !m.escapeActive;
      const prybarLoc = state.tools.inventory.prybar.location;
      const prybarCarried = prybarLoc === 'main_hand' || prybarLoc === 'other_hand' || prybarLoc === 'rides_at';
      const suppressWallTorchForStrike =
        scorpionActive &&
        prybarCarried &&
        nearest !== null &&
        Math.hypot(m.scorpionPosition[0] - w.x, m.scorpionPosition[2] - w.z) <= 3.5 &&
        Math.hypot(w.x - nearest.x, w.z - nearest.z) >=
          Math.hypot(m.scorpionPosition[0] - w.x, m.scorpionPosition[2] - w.z);
      if (!m.escapeActive && nearest && !suppressWallTorchForStrike) {
        add('torch', 'E: Light wall torch', nearest.x, Math.min(nearest.firePoint[1], w.y + eyeHeightM + 0.05), nearest.z);
      }
    }
    // Order 330: the pry-bar reminder never replaces an active line for an action that works right now
    // (such as lighting an unlit wall torch). Show it only when nothing else at this spot is usable.
    if (
      out.length === 0 &&
      state.tools.inventory.prybar.location === 'gear_recess' &&
      !m.scorpionDefeated &&
      !m.escapeActive &&
      w.z >= -76.0
    ) {
      const fx = -Math.sin(w.yaw);
      const fz = -Math.cos(w.yaw);
      const y = w.y + eyeHeightM - 0.04;
      const d = Math.min(1.25, clearReadDistanceM(w.x, y, w.z, fx, fz));
      out.push({
        thing: 'prybar',
        kind: 'leftBehind',
        text: KEYROOM_LEAVE_PRYBAR_REMINDER_TEXT,
        worldPosition: [w.x + fx * d, y, w.z + fz * d],
        atReadingDistance: true,
        strongShadow,
        style: MESSAGE_VISUAL_STYLE,
        walkerDistanceM: d,
        opacity: 1,
      });
    }
  } else if (state.areaId === '8' || state.areaId === '9') {
    const atDaisFront = Math.abs(w.x) <= 0.9 && w.z > -109.5;
    const sidePromptX = w.x > 0.9 ? 0.35 : -0.35;
    const frontPromptZ = Math.min(BURIAL_SARCOPHAGUS.lockCentre[2], w.z - 1.25);
    if (!m.burialOilLit) {
      if (state.areaId === '8') {
        const emitBurialNote = (text: string, kind: WorldMessagePlacement['kind'] = 'leftBehind') => {
          if (!inSession) {
            addDesktopCentered('torch', text, 0.4, kind);
            return;
          }
          const fx = -Math.sin(w.yaw);
          const fz = -Math.cos(w.yaw);
          const y = w.y + eyeHeightM - 0.04;
          const d = Math.min(1.25, clearReadDistanceM(w.x, y, w.z, fx, fz));
          out.push({
            thing: 'torch',
            kind,
            text,
            worldPosition: [w.x + fx * d, y, w.z + fz * d],
            atReadingDistance: true,
            strongShadow,
            style: MESSAGE_VISUAL_STYLE,
            walkerDistanceM: d,
            opacity: 1,
          });
        };
        if (hasHeldLitTorch(state)) {
          if (isNearBurialOilChannel(w.x, w.z)) {
            if (!inSession) {
              addDesktopCentered('torch', 'E: Light oil channel');
            } else {
              // Order 404: keep the oil-channel prompt centered >= 1.25 m ahead across the entire doorway-to-dais walk
              // (previously pinned at z = -105.375 for z >= -106.5, putting it 55 deg off-view at z=-105.2 and 158 deg behind at z=-106).
              const oilPromptZ = w.z < -106.5 ? frontPromptZ : Math.min(-105.375, w.z - 1.25);
              add('torch', 'E: Light oil channel', 0, -2.0, oilPromptZ, 4.0);
            }
          } else {
            emitBurialNote('Light the oil channel by the doorway first');
          }
        } else if (
          state.tools.inventory.torch.lit &&
          state.tools.inventory.torch.location === 'rides_at' &&
          state.tools.torchHolderId === null
        ) {
          if (inSession) {
            emitBurialNote('Squeeze belt for torch to light oil channel', 'take');
          } else {
            emitBurialNote('Hold your lit torch to light the oil channel');
          }
        } else if (state.tools.inventory.torch.lit && state.tools.torchHolderId !== null) {
          emitBurialNote('Take your lit torch to light the chamber');
        } else {
          emitBurialNote('Bring a lit torch to light the chamber');
        }
      }
    } else if (!inSession) {
      if (isNearBurialSarcophagus(w.x, w.z, m.sarcophagusUnlocked)) {
        if (!m.sarcophagusUnlocked) {
          if (isToolWithWalker(state.tools.inventory.key, false)) {
            addDesktopCentered('key', 'E: Unlock sarcophagus');
          } else {
            addDesktopCentered('key', SARCOPHAGUS_NEEDS_KEY_TEXT, 0.4, 'leftBehind');
          }
        } else if (m.sarcophagusLidOpenProgress === 0) {
          addDesktopCentered('prybar', 'E: Push sarcophagus lid');
        } else if (m.sarcophagusLidOpenProgress >= 0.85 && state.tools.inventory.mask.location === 'sarcophagus') {
          addDesktopCentered('mask', 'E: Lift golden mask');
        }
      }
    } else if (!m.sarcophagusUnlocked) {
      if (isToolWithWalker(state.tools.inventory.key, false)) {
        add('key', 'E: Unlock sarcophagus', 0, -2.0, frontPromptZ);
      } else {
        add('key', SARCOPHAGUS_NEEDS_KEY_TEXT, 0, -2.0, frontPromptZ, 3.5, 'leftBehind');
      }
    } else if (m.sarcophagusLidOpenProgress === 0) {
      if (atDaisFront) {
        add('prybar', 'E: Push sarcophagus lid', 0, -2.0, Math.min(-110.0, w.z - 1.25));
      } else {
        add('prybar', 'E: Push sarcophagus lid', sidePromptX, -2.0, -110.25);
      }
    } else if (m.sarcophagusLidOpenProgress >= 0.85 && state.tools.inventory.mask.location === 'sarcophagus') {
      if (atDaisFront) {
        add('mask', 'E: Lift golden mask', 0, -2.0, Math.min(-110.15, w.z - 1.25));
      } else {
        add('mask', 'E: Lift golden mask', sidePromptX, -2.0, -111.0);
      }
    }
  }

  // Order 384: if an escaping player reaches the canyon approach / mouth without the golden mask in hand,
  // tell them why the escape has not ended instead of leaving them at a silent dead end.
  const escapeMaskLoc = state.tools.inventory.mask.location;
  const escapeMaskInHand = escapeMaskLoc === 'main_hand' || escapeMaskLoc === 'other_hand';
  if (
    m.escapeActive &&
    state.stateId !== 'escape_canyon_mouth' &&
    w.z >= ESCAPE_CANYON_MISSING_MASK_Z_MIN &&
    !escapeMaskInHand
  ) {
    const fx = -Math.sin(w.yaw);
    const fz = -Math.cos(w.yaw);
    const y = w.y + eyeHeightM - 0.15;
    const d = clearReadDistanceM(w.x, y, w.z, fx, fz);
    out.push({
      thing: 'mask',
      kind: 'leftBehind',
      text: escapeMaskLoc === 'unreachable' ? ESCAPE_CANYON_RETURNING_MASK_TEXT : ESCAPE_CANYON_MISSING_MASK_TEXT,
      worldPosition: [w.x + fx * d, y, w.z + fz * d],
      atReadingDistance: true,
      strongShadow: true,
      style: MESSAGE_VISUAL_STYLE,
      walkerDistanceM: d,
      opacity: 1,
    });
  }

  // One-time auto-return world cue when an unreachable tool returns to its carry spot (belt, satchel, or hand).
  // Never shown during Escape if it would cover an escape prompt or any active world message.
  const suppressReturnForEscape =
    m.escapeActive &&
    (out.length > 0 || state.tools.activeMessages.length > 0 || state.tools.doorSealMessages.length > 0);
  if (!suppressReturnForEscape) {
    const fx = -Math.sin(w.yaw);
    const fz = -Math.cos(w.yaw);
    const baseY = w.y + eyeHeightM - (out.length > 0 ? 0.3 : 0.15);
    let shown = 0;
    for (const id of ALL_TOOL_IDS) {
      const tool = state.tools.inventory[id];
      if ((tool.returnedCueRemainingS ?? 0) > 0 && tool.location === tool.returnedCueLocation) {
        const y = baseY - shown * 0.18;
        const d = clearReadDistanceM(w.x, y, w.z, fx, fz);
        out.push({
          thing: id,
          kind: 'leftBehind',
          text: TOOL_RETURN_CUE_TEXT[id],
          worldPosition: [w.x + fx * d, y, w.z + fz * d],
          atReadingDistance: true,
          strongShadow,
          style: MESSAGE_VISUAL_STYLE,
          walkerDistanceM: d,
          opacity: 1,
        });
        shown += 1;
      }
    }
  }
  return out;
}

/**
 * In a headset session, controller trigger (`useOnly: true`) cannot start pickups; only controller squeeze (`grab`)
 * or a tracked hand's pinch can. Rewrites pickup messages (`take`, `dropped_above`, `dropped_far_once`) to name
 * `Squeeze` for controllers or `Pinch` for tracked hands (Ruling 538ps), while leaving desktop prompts and
 * non-pickup reminders (`leftBehind`, escape-wait notices) unchanged.
 */
export function formatSessionPickupMessage(
  msg: WorldMessagePlacement,
  inSession: boolean,
  inputKind: 'controller' | 'hand' = 'controller',
): WorldMessagePlacement {
  if (!inSession) return msg;
  if (msg.kind === 'leftBehind') return msg;
  if (msg.thing === 'disc' && msg.text === FRONT_DOOR_SEAL_CONTROLLER_TEXT) {
    return inputKind === 'hand' ? { ...msg, text: FRONT_DOOR_SEAL_HAND_TEXT } : msg;
  }
  const text = msg.text;
  const verb = inputKind === 'hand' ? 'Pinch' : 'Squeeze';
  if (/^(squeeze|pinch)\b/i.test(text)) {
    if (inputKind === 'hand' && /^squeeze\b/i.test(text)) {
      return { ...msg, text: text.replace(/^squeeze\b/i, 'Pinch') };
    }
    if (inputKind === 'controller' && /^pinch\b/i.test(text)) {
      return { ...msg, text: text.replace(/^pinch\b/i, 'Squeeze') };
    }
    return msg;
  }
  if (/^(Take|Pick up)\s+/i.test(text)) {
    const body = text.charAt(0).toLowerCase() + text.slice(1);
    return { ...msg, text: `${verb} to ${body}` };
  }
  return msg;
}

/**
 * Headset-only pickup prompts for `useOnly`-blocked world pickups that have no start message in `state-table.json`:
 * the gold scorpion jewel in Area 4a (once the chest is pried open) and the tomb key on the Area 6 pedestal.
 */
export function sessionPickupPrompts(
  state: FullWalkState,
  eyeHeightM: number,
  inSession: boolean,
): WorldMessagePlacement[] {
  if (!inSession) return [];
  const out: WorldMessagePlacement[] = [];
  const w = state.walker;
  const m = state.mechanisms;
  const strongShadow = !isBrightArea(state.areaId);
  const add = (thing: ToolId, text: string, x: number, y: number, z: number) => {
    const d = Math.hypot(x - w.x, z - w.z);
    if (d <= 3.5) {
      out.push({
        thing,
        kind: 'take',
        text,
        worldPosition: [x, Math.max(y, w.y + eyeHeightM - 0.35), z],
        atReadingDistance: true,
        strongShadow,
        style: MESSAGE_VISUAL_STYLE,
        walkerDistanceM: d,
        opacity: 1,
      });
    }
  };

  if (
    !m.doorSunDiscTurned &&
    m.tombDoorOpenProgress <= 0 &&
    !m.escapeActive &&
    Math.hypot(DOOR_SEAL_AT[0] - w.x, DOOR_SEAL_AT[1] - w.z) < LIVE_REACH_AS_BUILT.doorSealReachM &&
    isToolWithWalker(state.tools.inventory.disc, true)
  ) {
    add(
      'disc',
      FRONT_DOOR_SEAL_CONTROLLER_TEXT,
      DOOR_SEAL_SOCKET_POS[0],
      Math.max(DOOR_SEAL_SOCKET_POS[1] + 0.35, w.y + eyeHeightM - 0.15),
      DOOR_SEAL_SOCKET_POS[2] + 0.45,
    );
  } else if (state.areaId === TREASURY_AREA_ID && m.treasuryChestOpened && !m.treasuryJewelTaken) {
    add(
      'prybar',
      'Squeeze to take the gold scorpion jewel.',
      TREASURY_CHEST_INTERACT_POS[0] - 0.25,
      Math.max(TREASURY_CHEST_INTERACT_POS[1] + 0.55, w.y + eyeHeightM - 0.18),
      TREASURY_CHEST_INTERACT_POS[2],
    );
  } else if (state.areaId === '6' && keyRoomSide(w.z) === 1 && state.tools.inventory.key.location === 'pedestal') {
    const kp = state.tools.positions.key;
    add('key', 'Squeeze to take the tomb key.', kp[0], kp[1] + 0.35, kp[2]);
  }
  return out;
}

const GEARS_LIFT_WAIT_TEXT = 'Slabs lifting — wait a moment';

/** Exact one-time prompt shown on first tracked-hand play (Ruling 538qd). */
export const HAND_TURN_PROMPT_TEXT = 'Pinch thumb to middle finger to turn.';

/** Places the one-time tracked-hands turning prompt 1.6 m ahead of the walker's eye. */
export function handTurnPrompt(
  state: FullWalkState,
  eyeHeightM: number,
): WorldMessagePlacement {
  const w = state.walker;
  const d = 1.6;
  const x = w.x - Math.sin(w.yaw) * d;
  const z = w.z - Math.cos(w.yaw) * d;
  return {
    thing: 'torch',
    kind: 'take',
    text: HAND_TURN_PROMPT_TEXT,
    worldPosition: [x, w.y + eyeHeightM - 0.12, z],
    atReadingDistance: true,
    strongShadow: !isBrightArea(state.areaId),
    style: MESSAGE_VISUAL_STYLE,
    walkerDistanceM: d,
    opacity: 1,
  };
}

/** One-time prompt shown at Dig Camp when the first belt-storable tool is held in a headset session. */
export const HAND_BELT_PROMPT_TEXT = 'Bring hand to waist and release to belt tool.';

/** Seconds the Entry Ramp dart-trap set-back hint holds at full opacity before fading out. */
export const RAMP_DART_HINT_HOLD_SECONDS = 4;
/** Seconds the Entry Ramp dart-trap set-back hint fades evenly from 1 to 0. */
export const RAMP_DART_HINT_FADE_SECONDS = 1.5;

export const RAMP_DART_SETBACK_HINT_DESKTOP =
  'A pressure stone fired the darts. Step around the raised stone, or press E with the pry bar.';
export const RAMP_DART_SETBACK_HINT_CONTROLLER =
  'A pressure stone fired the darts. Steer around the raised stone, or press trigger with the pry bar.';
export const RAMP_DART_SETBACK_HINT_HAND =
  'A pressure stone fired the darts. Walk around the raised stone, or belt the pry bar and pinch.';

/** Opacity (1 -> 0) for the Entry Ramp dart-trap set-back hint `elapsedS` seconds after `sb_ramp_dart`. */
export function rampDartSetBackHintOpacity(elapsedS: number): number {
  if (elapsedS < 0) return 0;
  if (elapsedS <= RAMP_DART_HINT_HOLD_SECONDS) return 1;
  return Math.max(0, 1 - (elapsedS - RAMP_DART_HINT_HOLD_SECONDS) / RAMP_DART_HINT_FADE_SECONDS);
}

/**
 * Floating world-space hint shown right after the Entry Ramp dart pressure stone sets the player
 * back to the top of the ramp (`sb_ramp_dart`), in each input mode's own wording, fading by itself.
 */
export function rampDartSetBackHintPrompts(
  state: FullWalkState,
  eyeHeightM: number,
  inSession = false,
  inputKind: 'controller' | 'hand' = 'controller',
): WorldMessagePlacement[] {
  const m = state.mechanisms;
  if (state.areaId !== RAMP_AREA_ID || m.escapeActive) return [];
  if (m.dartStonePressed && m.rampTrapRearmAtS === null) return [];
  const sb = state.danger.lastSetBack;
  if (!sb || sb.id !== 'sb_ramp_dart') return [];
  const elapsedS = (state.tick - sb.tick) / (state.tickHz || 60);
  const opacity = rampDartSetBackHintOpacity(elapsedS);
  if (opacity <= 0) return [];
  const w = state.walker;
  const fx = -Math.sin(w.yaw);
  const fz = -Math.cos(w.yaw);
  const y = w.y + eyeHeightM - 0.12;
  const d = Math.min(1.6, clearReadDistanceM(w.x, y, w.z, fx, fz));
  const text = !inSession
    ? RAMP_DART_SETBACK_HINT_DESKTOP
    : inputKind === 'hand'
      ? RAMP_DART_SETBACK_HINT_HAND
      : RAMP_DART_SETBACK_HINT_CONTROLLER;
  return [{
    thing: 'prybar',
    kind: 'dropped_far_once',
    text,
    worldPosition: [w.x + fx * d, y, w.z + fz * d],
    atReadingDistance: true,
    strongShadow: true,
    style: MESSAGE_VISUAL_STYLE,
    walkerDistanceM: d,
    opacity,
  }];
}

/** True when a tool that can ride on the walker's belt/satchel is currently held in either hand. */
export function hasHeldBeltTool(state: FullWalkState): boolean {
  const inv = state.tools.inventory;
  return ALL_TOOL_IDS.some((id) => {
    if (!canRideOnWalker(id)) return false;
    const loc = inv[id].location;
    return loc === 'main_hand' || loc === 'other_hand';
  });
}

/** Places the one-time Dig Camp belting prompt 1.6 m ahead of the walker's eye. */
export function handBeltPrompt(
  state: FullWalkState,
  eyeHeightM: number,
): WorldMessagePlacement {
  const w = state.walker;
  const d = 1.6;
  const x = w.x - Math.sin(w.yaw) * d;
  const z = w.z - Math.cos(w.yaw) * d;
  return {
    thing: 'prybar',
    kind: 'take',
    text: HAND_BELT_PROMPT_TEXT,
    worldPosition: [x, w.y + eyeHeightM - 0.12, z],
    atReadingDistance: true,
    strongShadow: !isBrightArea(state.areaId),
    style: MESSAGE_VISUAL_STYLE,
    walkerDistanceM: d,
    opacity: 1,
  };
}

/**
 * Lets go of a held thing. The desktop's press drops it 0.75 m ahead. A hand lets go where the hand is:
 * at the thing's riding place it rides there, at an iron holder the torch stands there, inside a solid
 * (behind a wall or a slab, in a shut crate) it is out of reach, and anywhere else it lies on the floor under the hand.
 */
/**
 * Ruling 538mq: a thing let go never comes to rest inside the camp's two cans. Their volume as they are drawn: the
 * layout's own box, turned the way the model is drawn (src/world/camp/spec.ts `CAMP_METAL_CANS`, turnYDeg 35).
 * Ruling 538my: that turn is the collider entry's own now (`drawnYaw` in src/scenes/colliders.ts); it is read from
 * there. Ruling 538ne: the entry stops the walker again (an obstacle), so it is found by its name, whatever its
 * category. Empty where the list has no such cans.
 */
const isCampCans = (c: BoxCollider): boolean => c.areaId === '1' && c.kind === 'prop' && c.name === 'Metal cans (2)';
const isGiantScorpion = (c: BoxCollider): boolean => c.areaId === '7' && /^Giant scorpion$/i.test(c.name);
function drawnCampCans(colliders: readonly BoxCollider[]): BoxCollider[] {
  return colliders.filter(isCampCans).map((c) => ({ ...c, category: 'obstacle' as const }));
}
/**
 * How far a thing let go rests from the cans' turned box at the least (Ruling 538my). The upright box round the
 * drawn cans reaches 0.176 m beyond the turned box at its farthest corner: at 0.18 m a thing rests in neither.
 */
const CANS_CLEAR_M = 0.18;
/** The ring round the cans' middle tried when a solid stands where the thing would be pushed to: clear of the turned box's far corner (0.335 m) by CANS_CLEAR_M and a little more. */
const CANS_RING_M = 0.56;

/**
 * Where a thing let go at [x, z] comes to rest on the ground: there, or, if that is within the cans' drawn box (or
 * nearer to it than CANS_CLEAR_M), the nearest ground beside them: pushed straight out of the box, or, if a solid
 * stands there (the crate stack), the nearest free point of a ring CANS_RING_M round the cans' middle.
 */
function restClearOfCans(x: number, z: number, y: number, n: LiveNumbers, colliders: readonly BoxCollider[]): [number, number] {
  const cans = drawnCampCans(colliders);
  if (cans.length === 0) return [x, z];
  const out = resolveHorizontalCollision(x, y, z, CANS_CLEAR_M, n.eyeHeightM, cans);
  if (out.collidedWith.length === 0) return [x, z];
  const free = (px: number, pz: number): boolean =>
    resolveHorizontalCollision(px, y, pz, 0.001, n.eyeHeightM, colliders).collidedWith.length === 0 &&
    resolveHorizontalCollision(px, y, pz, CANS_CLEAR_M - 0.001, n.eyeHeightM, cans).collidedWith.length === 0;
  if (free(out.x, out.z)) return [out.x, out.z];
  let best: [number, number] = [out.x, out.z];
  let bestD = Infinity;
  for (let k = 0; k < 72; k++) {
    const px = cans[0].centre[0] + CANS_RING_M * Math.sin((k * Math.PI) / 36);
    const pz = cans[0].centre[2] + CANS_RING_M * Math.cos((k * Math.PI) / 36);
    const d = Math.hypot(px - x, pz - z);
    if (d < bestD && free(px, pz)) { bestD = d; best = [px, pz]; }
  }
  return best;
}

export function dropHeldLive(
  sim: WalkSimulation,
  colliders: readonly BoxCollider[],
  n: LiveNumbers,
  by?: LiveHand,
): { action: string; detail: string } {
  const s = sim.state;
  const inv = s.tools.inventory;
  const walkerPos: Vec3 = [s.walker.x, s.walker.y, s.walker.z];
  // Desktop keys: with the torch in a hand and an iron holder in reach, the let-go press stands the torch in it.
  const deskHolder =
    !by && (inv.torch.location === 'main_hand' || inv.torch.location === 'other_hand')
      ? ironHolderInDesktopReach(s.walker.x, s.walker.z, n.ironHolderDesktopReachM)
      : undefined;
  const held = by
    ? ALL_TOOL_IDS.find((id) => inv[id].location === (by.hand === 'main' ? 'main_hand' : 'other_hand'))
    : deskHolder
      ? 'torch'
      : ALL_TOOL_IDS.find((id) => inv[id].location === 'main_hand') ??
        ALL_TOOL_IDS.find((id) => inv[id].location === 'other_hand');
  const mapDrop = deskHolder
    ? null
    : dropCampMap(s.mechanisms, s.walker, colliders, {
        bridgeSwingProgress: s.mechanisms.bridgeSwingProgress,
        segmentsBroken: s.mechanisms.escapeActive ? s.mechanisms.escapeBridgeSegmentsBroken : 0,
      }, by);
  if (mapDrop) return mapDrop;
  if (!held) return { action: 'none', detail: 'No tool held' };

  let result = { action: 'drop', detail: `Dropped ${held}` };
  const mech = s.mechanisms;
  const overShaft = (x: number, z: number): boolean =>
    fallsIntoBridgeShaft(x, z, mech.bridgeSwingProgress, mech.escapeActive ? mech.escapeBridgeSegmentsBroken : 0);
  const maskAt = BURIAL_MASK.centre;
  const onSarcophagusStone =
    held === 'mask' && (s.areaId === '8' || s.areaId === '9') && s.mechanisms.sarcophagusLidOpenProgress >= 0.85 &&
    (by
      ? burialMaskHandReach(by.at, maskAt, s.mechanisms.sarcophagusLidOpenProgress, 'sarcophagus').inReach
      : Math.hypot(maskAt[0] - s.walker.x, maskAt[2] - s.walker.z) <= BURIAL_SARCOPHAGUS.boxSize[2] * 0.5 + 1.0);
  if (onSarcophagusStone) {
    s.tools.inventory.mask.location = 'sarcophagus';
    s.tools.inventory.mask.droppedElapsedS = 0; s.tools.inventory.mask.unreachableElapsedS = 0;
    s.tools.positions.mask = [maskAt[0], maskAt[1], maskAt[2]];
    result = { action: 'set_down_mask', detail: 'Set golden mask down on sarcophagus stone' };
  } else if (deskHolder) {
    placeTorchInHolder(s.tools, deskHolder.id);
    result = { action: 'place_in_holder', detail: `Set torch in ${deskHolder.id}` };
  } else if (!by) {
    // 0.75 m ahead, or 0.1 m short of the first solid on the way there (a shut door, a wall, a crate): the thing
    // never lands inside a solid or behind one. The walker's own collision test, point by point from his feet
    // outward, with a body 1 mm wide: such a point touches a solid only when it is in it.
    // A walker set down in a solid himself (no live step puts him there) gets the plain 0.75 m, as before.
    // Ruling 538mq: the camp's cans, as they are drawn, are a solid on the way too: the thing lands 0.1 m
    // short of them. A walker who stands on them himself (none can since Ruling 538ne) is not stopped by them;
    // the thing then rests beside them.
    // Ruling 538my: "them" is the cans' turned box with CANS_CLEAR_M round it, so that the thing stops on the line,
    // short of that margin, and is not pushed on past 0.75 m from him.
    let ahead = 0.75;
    const cans = drawnCampCans(colliders);
    let onCans = false;
    for (let i = 0; i <= 75; i++) {
      const px = s.walker.x - Math.sin(s.walker.yaw) * i * 0.01;
      const pz = s.walker.z - Math.cos(s.walker.yaw) * i * 0.01;
      const inCans = cans.length > 0 && resolveHorizontalCollision(px, s.walker.y, pz, CANS_CLEAR_M, n.eyeHeightM, cans).collidedWith.length > 0;
      if (i === 0) onCans = inCans;
      if (resolveHorizontalCollision(px, s.walker.y, pz, 0.001, n.eyeHeightM, colliders).collidedWith.length > 0 || (inCans && !onCans)) {
        if (i > 0) ahead = Math.max(0, (i - 1) * 0.01 - 0.1);
        break;
      }
      if (!inCans) onCans = false;
    }
    let [dropX, dropZ] = restClearOfCans(
      s.walker.x - Math.sin(s.walker.yaw) * ahead, s.walker.z - Math.cos(s.walker.yaw) * ahead, s.walker.y, n, colliders);
    // He stands on the cans or beside them and the whole line lies over them: the nearest clear ground to him instead.
    if (Math.hypot(dropX - s.walker.x, dropZ - s.walker.z) > 0.75 + 1e-9) {
      [dropX, dropZ] = restClearOfCans(s.walker.x, s.walker.z, s.walker.y, n, colliders);
    }
    if (overShaft(dropX, dropZ)) {
      markToolUnreachable(s.tools, held, [dropX, BRIDGE_SHAFT.floorY + 0.08, dropZ]);
      result = { action: 'drop_unreachable', detail: `Dropped ${held} out of reach (down the shaft under the blade bridge)` };
    } else {
      const dropY = floorHeightAt(dropX, dropZ) + 0.08;
      dropTool(s.tools, held, [dropX, dropY, dropZ]);
    }
  } else {
    const at = by.at;
    const holder = held === 'torch'
      ? IRON_TORCH_HOLDERS.find((h) => Math.hypot(h.position[0] - at[0], h.position[1] - at[1], h.position[2] - at[2]) < HAND_REACH_M)
      : undefined;
    const rideM = rideHeightM(by.headHeightM); // Ruling 538uw (494xq)
    const rideSlot = ridingToolWorldPosition(s.walker, held, [s.walker.x, s.walker.y + rideM, s.walker.z], rideM);
    const atRide =
      Math.hypot(s.walker.x - at[0], s.walker.y + rideM - at[1], s.walker.z - at[2]) < HAND_REACH_M ||
      Math.hypot(rideSlot[0] - at[0], rideSlot[1] - at[1], rideSlot[2] - at[2]) < HAND_REACH_M;
    const bodyRadius = n.bodyWidthM * 0.5;
    // Is the hand inside a solid at the hand's own height (a wall, a slab, a shut crate)? The walker's own
    // collision test, in a band no taller than the hand: a point inside a solid is pushed further than the body's radius.
    // The camp's cans (Ruling 538mq, kept by Ruling 538ne) and the Area 7 giant scorpion fight blocker (494sm)
    // are left out of this unreachable test: a hand opened over them is not out of reach; the thing rests on the
    // gallery floor 0.1 m short of the blocker on the walker's side instead.
    const stand = resolveHorizontalCollision(
      at[0],
      at[1] - 0.15,
      at[2],
      bodyRadius,
      0.15,
      colliders.filter((c) => !isCampCans(c) && !isGiantScorpion(c)),
    );
    const pushed = Math.hypot(stand.x - at[0], stand.z - at[2]);
    if (holder) {
      placeTorchInHolder(s.tools, holder.id);
      result = { action: 'place_in_holder', detail: `Set torch in ${holder.id}` };
    } else if (atRide && holsterTool(s.tools, held)) {
      result = { action: 'holster', detail: `${held} rides on the walker` };
    } else if (overShaft(at[0], at[2])) {
      // kit/02-SUBJECT.md line 344, `messages.unreachable`: "down the shaft under the blade bridge".
      markToolUnreachable(s.tools, held, [at[0], BRIDGE_SHAFT.floorY + 0.08, at[2]]);
      result = { action: 'drop_unreachable', detail: `Dropped ${held} out of reach (down the shaft under the blade bridge)` };
    } else if (pushed > bodyRadius) {
      markToolUnreachable(s.tools, held, [at[0], at[1], at[2]]);
      result = { action: 'drop_unreachable', detail: `Dropped ${held} out of reach (inside ${stand.collidedWith.join(', ') || 'a solid'})` };
    } else {
      // Ruling 538og item 3: the hand may be above a low solid (a rock, a crate): the floor under the hand is then
      // inside it. The thing comes to rest on the floor at the walker's side of that solid instead, 0.1 m short of
      // it (the desktop let-go's 0.1 m), found point by point from his feet outward to the hand with the walker's
      // own collision test: a body 1 mm wide in a band no taller than the resting height. Open floor under the
      // hand: as before. The camp's cans are left out of this test, as above: they are Ruling 538mq's, just below.
      const solids = colliders.filter((c) => !isCampCans(c));
      const restsInSolid = (x: number, z: number): boolean =>
        resolveHorizontalCollision(x, floorHeightAt(x, z) + 0.08 - 0.15, z, 0.001, 0.15, solids).collidedWith.length > 0;
      let underX = at[0];
      let underZ = at[2];
      const span = Math.hypot(at[0] - s.walker.x, at[2] - s.walker.z);
      if (span > 0 && restsInSolid(underX, underZ)) {
        const ux = (at[0] - s.walker.x) / span;
        const uz = (at[2] - s.walker.z) / span;
        for (let i = 0; i <= Math.ceil(span / 0.01); i++) {
          const d = Math.min(span, i * 0.01);
          if (restsInSolid(s.walker.x + ux * d, s.walker.z + uz * d)) {
            // A walker set down in a solid himself (no live step puts him there) gets the place under the hand, as before.
            if (i > 0) {
              const out = Math.max(0, (i - 1) * 0.01 - 0.1);
              underX = s.walker.x + ux * out;
              underZ = s.walker.z + uz * out;
            }
            break;
          }
        }
      }
      // Ruling 538mq: a hand opened over the camp's cans; the thing rests on the ground beside them.
      const [restX, restZ] = restClearOfCans(underX, underZ, floorHeightAt(underX, underZ), n, colliders);
      if (overShaft(restX, restZ)) {
        markToolUnreachable(s.tools, held, [restX, BRIDGE_SHAFT.floorY + 0.08, restZ]);
        result = { action: 'drop_unreachable', detail: `Dropped ${held} out of reach (down the shaft under the blade bridge)` };
      } else {
        dropTool(s.tools, held, [restX, floorHeightAt(restX, restZ) + 0.08, restZ]);
      }
    }
  }
  stepToolSystem(s.tools, 0, walkerPos, n.eyeHeightM, isBrightArea(s.areaId), by?.headHeightM);
  return result;
}

/**
 * Desktop key (`K`) action for the tomb key in the satchel:
 * - If the key is riding in the satchel (`rides_at`), takes it into hand; when already beside the locked
 *   sarcophagus in Burial Chamber (Area 8), also unlocks the sarcophagus in one press.
 * - If the key is already held in either hand, unlocks the sarcophagus when beside it in Area 8,
 *   otherwise returns the key to the satchel (`rides_at`).
 */
export function toggleSatchelKeyLive(
  sim: WalkSimulation,
  n: LiveNumbers,
): { action: string; detail: string } {
  const s = sim.state;
  const pos: Vec3 = [s.walker.x, s.walker.y, s.walker.z];
  const isBright = isBrightArea(s.areaId);
  const key = s.tools.inventory.key;
  const dist2d = (tx: number, tz: number): number => Math.hypot(tx - pos[0], tz - pos[2]);
  const nearLockedSarcophagus =
    s.areaId === '8' &&
    !s.mechanisms.sarcophagusUnlocked &&
    (dist2d(0, -109.6) < 3.8 || dist2d(-1.312, -110.5) < 3.5);

  if (key.location === 'rides_at') {
    pickUpTool(s.tools, 'key');
    s.tools.doorSealMessages = [];
    if (nearLockedSarcophagus) {
      sim.performAction({ kind: 'action', action: 'unlock_sarcophagus', targetStateId: 'burial_unlocked' });
      stepToolSystem(s.tools, 0, pos, n.eyeHeightM, isBright);
      return { action: 'unlock_sarcophagus', detail: 'Took tomb key from satchel and unlocked sarcophagus' };
    }
    stepToolSystem(s.tools, 0, pos, n.eyeHeightM, isBright);
    return { action: 'take_key_from_satchel', detail: 'Took tomb key from satchel' };
  }

  if (key.location === 'main_hand' || key.location === 'other_hand') {
    if (nearLockedSarcophagus) {
      sim.performAction({ kind: 'action', action: 'unlock_sarcophagus', targetStateId: 'burial_unlocked' });
      s.tools.doorSealMessages = [];
      stepToolSystem(s.tools, 0, pos, n.eyeHeightM, isBright);
      return { action: 'unlock_sarcophagus', detail: 'Unlocked sarcophagus with tomb key' };
    }
    holsterTool(s.tools, 'key');
    stepToolSystem(s.tools, 0, pos, n.eyeHeightM, isBright);
    return { action: 'holster_key', detail: 'Returned tomb key to satchel' };
  }

  return { action: 'none', detail: 'Tomb key is not in satchel' };
}

/** World rest centre of the Area 2 tomb door bronze sun-disc seal socket (src/world/front/geometry.ts). */
export const DOOR_SEAL_SOCKET_POS: Vec3 = [0, 0.9, 0.32];
/** 3D touch radius from a hand holding the sun disc (or brush) to the Area 2 door seal socket. */
export const DOOR_SEAL_TOUCH_M = 0.65;
/** 3D touch radius from a hand holding the tomb key to the Area 8 sarcophagus lock. */
export const SARCOPHAGUS_LOCK_TOUCH_M = 0.45;
/** Dwell (in ticks) required for a held tool touching its valid target to trigger: 0 (immediate, matching campTouchUse.ts). */
export const HELD_TOOL_TOUCH_DWELL_TICKS = 0;

export interface HeldToolTouchUse {
  readonly hand: HandSlot;
  readonly at: Vec3;
  readonly action: string;
  readonly detail: string;
}

function dist3d(a: readonly [number, number, number], b: readonly [number, number, number]): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

function distToBox3d(
  centre: readonly [number, number, number],
  size: readonly [number, number, number],
  p: readonly [number, number, number],
): number {
  const dx = Math.max(0, Math.abs(p[0] - centre[0]) - size[0] * 0.5);
  const dy = Math.max(0, Math.abs(p[1] - centre[1]) - size[1] * 0.5);
  const dz = Math.max(0, Math.abs(p[2] - centre[2]) - size[2] * 0.5);
  return Math.hypot(dx, dy, dz);
}

/**
 * Ruling 538rb: unified held-tool touch uses across Areas 2–8, using the same 0-tick immediate
 * touch rule and tool-length 3D radii as campTouchUses (src/world/camp/campTouchUse.ts).
 * A hand holding the required tool triggers the valid target on touch without a new pinch-close;
 * a wrong tool or an unlit torch does nothing.
 */
export function heldToolTouchUses(
  sim: WalkSimulation,
  n: LiveNumbers,
  handAt: (hand: HandSlot) => Vec3 | null,
): HeldToolTouchUse[] {
  const uses: HeldToolTouchUse[] = [];
  const s = sim.state;
  const m = s.mechanisms;
  const inv = s.tools.inventory;
  const pos: Vec3 = [s.walker.x, s.walker.y, s.walker.z];
  const slotOf = (loc: string): HandSlot | null =>
    loc === 'main_hand' ? 'main' : loc === 'other_hand' ? 'other' : null;

  // 1. Area 2 (Tomb Front) door seal: sun disc (or brush) touching the socket
  if (!m.doorSunDiscTurned && Math.hypot(DOOR_SEAL_AT[0] - pos[0], DOOR_SEAL_AT[1] - pos[2]) < n.doorSealReachM) {
    const brushHand = slotOf(inv.brush.location);
    if (brushHand && !m.doorSealBrushed) {
      const at = handAt(brushHand);
      if (at && dist3d(at, DOOR_SEAL_SOCKET_POS) <= DOOR_SEAL_TOUCH_M) {
        m.doorSealBrushed = true;
        uses.push({ hand: brushHand, at, action: 'brush_door_seal', detail: 'Brushed dust off door seal' });
      }
    }
    const discHand = slotOf(inv.disc.location);
    if (discHand) {
      const at = handAt(discHand);
      if (at && dist3d(at, DOOR_SEAL_SOCKET_POS) <= DOOR_SEAL_TOUCH_M) {
        if (!m.doorSealBrushed) {
          const bLoc = inv.brush.location;
          if (bLoc === 'main_hand' || bLoc === 'other_hand' || bLoc === 'rides_at') {
            m.doorSealBrushed = true;
          }
        }
        const check = evaluateDoorSealGate(s.tools, m.doorSealBrushed, pos, n.eyeHeightM, false);
        s.lastDoorSealCheck = check;
        if (check.allowed) {
          m.doorSunDiscFitted = true;
          m.doorSunDiscTurned = true;
          embedSunDiscInDoorSlab(s.tools);
          uses.push({ hand: discHand, at, action: 'door_open', detail: 'Sun disc turned in door seal' });
        }
      }
    }
  }

  // Held lit torch touches (Areas 3, 4, 5, 8)
  const torchHand = inv.torch.lit ? slotOf(inv.torch.location) : null;
  const torchAt = torchHand ? handAt(torchHand) : null;
  if (torchHand && torchAt) {
    // 2a & 2b. Area 3 (Entry Ramp): brazier and 3 wall torches
    if (s.areaId === RAMP_AREA_ID && !m.escapeActive) {
      if (!m.rampBrazierLit && dist3d(torchAt, RAMP_BRAZIER.firePoint) <= CAMP_LAMP_TOUCH_M) {
        sim.performAction({ kind: 'action', action: 'light_ramp_brazier', targetStateId: 'ramp_brazier_lit' });
        uses.push({ hand: torchHand, at: torchAt, action: 'light_ramp_brazier', detail: 'Lit the ramp brazier' });
      } else {
        let best = -1;
        let bestD = KEYROOM_WALL_TORCH_TOUCH_M;
        RAMP_WALL_TORCHES.forEach((t, i) => {
          if (m.rampWallTorchesLit[i]) return;
          const d = dist3d(torchAt, t.firePoint);
          if (d <= bestD) { bestD = d; best = i; }
        });
        if (best >= 0) {
          m.rampWallTorchesLit[best] = true;
          const lit = m.rampWallTorchesLit.filter(Boolean).length;
          uses.push({ hand: torchHand, at: torchAt, action: 'light_ramp_wall_torch', detail: `Lit ramp wall torch ${best + 1} (${lit} of 3 lit)` });
        }
      }
    }
    // 3 & 7a. Area 4 (Hall of Pillars) and Area 8 (Burial Chamber) oil troughs are handled in stepSessionFrame
    // by the pure world helpers tryTouchLightPillarsOil (494qx) and tryTouchLightBurialOil (494rd).
    // 5. Area 5 (Blade Bridge): oil basin (Ruling 538rl item 4: lip [-2.3, -3.1, -55.2], 3D reach <= 0.65 m)
    if (s.areaId === '5' && !m.bridgeOilBasinLit) {
      if (isWithinBridgeOilBasinTouch(torchAt)) {
        sim.performAction({ kind: 'action', action: 'light_bridge_oil', targetStateId: 'bridge_lit' });
        uses.push({ hand: torchHand, at: torchAt, action: 'light_bridge_oil', detail: 'Lit blade bridge oil basin' });
      }
    }
  }

  // Held pry bar touches (Areas 3, 4a, 6)
  const barHand = slotOf(inv.prybar.location);
  const barAt = barHand ? handAt(barHand) : null;
  if (barHand && barAt) {
    // 2c. Area 3 (Entry Ramp): dart trap raised stone
    if (
      s.areaId === RAMP_AREA_ID &&
      !m.escapeActive &&
      !m.dartStonePressed &&
      !isOnRampTrapStone(pos[0], pos[2]) &&
      distToBox3d(RAMP_TRAP_STONE.centre, RAMP_TRAP_STONE.size, barAt) <= CAMP_CRATE_BAR_TOUCH_M
    ) {
      sim.performAction({ kind: 'action', action: 'press_dart_stone_prybar' });
      uses.push({ hand: barHand, at: barAt, action: 'press_dart_stone_prybar', detail: 'Pressed the raised stone with the pry bar — darts spent' });
    }
    // 4a. Area 4a (Treasury): hero chest (walker must be inside room)
    const insideChestRoom = pos.every((v, axis) => v >= chestRoom.min[axis] && v <= chestRoom.max[axis]);
    if (
      insideChestRoom &&
      !m.treasuryChestOpened &&
      treasuryChestTouchDistanceM(barAt) <= CAMP_CRATE_BAR_TOUCH_M
    ) {
      m.treasuryChestOpened = true;
      m.treasurySmallCreaturesScattered = true;
      uses.push({ hand: barHand, at: barAt, action: 'pry_treasury_chest', detail: 'Pried open treasury chest' });
    }
    // 4a. Area 4a (Treasury): intact clay pot struck with held pry bar (Job 494ut tracked-hands P10 parity)
    const treasuryRt = treasuryPropRuntime(s);
    if (
      insideChestRoom &&
      treasuryRt.potState === 'intact' &&
      dist3d(barAt, TREASURY_POT_INTERACT_POS) <= TREASURY_PROP_HAND_REACH_M
    ) {
      treasuryRt.potState = 'broken';
      s.events.push({ tick: s.tick, type: 'mechanism', cue: 'P10', detail: 'treasury_pot_prybar_break' });
      s.events.push({ tick: s.tick, type: 'mechanism', cue: 'P11', detail: 'treasury_shards_scatter' });
      uses.push({ hand: barHand, at: barAt, action: 'break_treasury_pot_prybar', detail: 'Broke treasury clay pot with pry bar' });
    }
    // 6. Area 6 (Key Room): ceiling trap gears (include +0.15 m prybar-tip allowance so poking the recessed small or large gear feels natural in hands-only VR)
    if (s.areaId === '6' && m.keyRoomTrapActive && !m.keyRoomGearsJammed) {
      const nearLarge = dist3d(barAt, KEYROOM_GEAR_RECESS.largeGearCenter) <= KEYROOM_GEAR_RECESS.largeGearDiameter * 0.5 + CAMP_CRATE_BAR_TOUCH_M + 0.15;
      const nearSmall = dist3d(barAt, KEYROOM_GEAR_RECESS.smallGearCenter) <= KEYROOM_GEAR_RECESS.smallGearDiameter * 0.5 + CAMP_CRATE_BAR_TOUCH_M + 0.15;
      if (nearLarge || nearSmall) {
        const ok = sim.performAction({ kind: 'action', action: 'jam_gears', targetStateId: 'keyroom_unlocked' });
        if (ok) {
          uses.push({ hand: barHand, at: barAt, action: 'jam_gears', detail: 'Jammed key room gears with pry bar' });
        }
      }
    }
  }

  // Held brush touch (Area 4a Treasury relief wall)
  const brushHand = slotOf(inv.brush.location);
  const brushAt = brushHand ? handAt(brushHand) : null;
  if (brushHand && brushAt && !m.treasuryWallBrushed) {
    const insideChestRoom = pos.every((v, axis) => v >= chestRoom.min[axis] && v <= chestRoom.max[axis]);
    if (insideChestRoom) {
      const wallX = Math.max(6.25, Math.min(10.95, brushAt[0]));
      if (dist3d(brushAt, [wallX, -2.2, -42.195]) <= TREASURY_CHEST_HAND_REACH_M) {
        m.treasuryWallBrushed = true;
        uses.push({ hand: brushHand, at: brushAt, action: 'brush_treasury_wall', detail: 'Brushed dust off treasury relief wall' });
      }
    }
  }

  // Held tomb key touch (Area 8 Burial Chamber sarcophagus lock)
  const keyHand = slotOf(inv.key.location);
  const keyAt = keyHand ? handAt(keyHand) : null;
  if (keyHand && keyAt && s.areaId === '8' && m.burialOilLit && !m.sarcophagusUnlocked) {
    if (dist3d(keyAt, BURIAL_SARCOPHAGUS.lockCentre) <= SARCOPHAGUS_LOCK_TOUCH_M) {
      const ok = sim.performAction({ kind: 'action', action: 'unlock_sarcophagus', targetStateId: 'burial_unlocked' });
      if (ok) {
        uses.push({ hand: keyHand, at: keyAt, action: 'unlock_sarcophagus', detail: 'Unlocked sarcophagus with tomb key' });
      }
    }
  }

  return uses;
}

/**
 * Ruling 538rh / 494rb: game-wide wrong-tool words when a hand holding the wrong tool touches a tool-gated target,
 * in the pattern "Pick up the key." / "Pick up the pry bar.".
 */
export function wrongToolTouchUses(
  sim: WalkSimulation,
  n: LiveNumbers,
  handAt: (hand: HandSlot) => Vec3 | null,
): void {
  const s = sim.state;
  const m = s.mechanisms;
  const inv = s.tools.inventory;
  const pos: Vec3 = [s.walker.x, s.walker.y, s.walker.z];
  const heldIn = (slot: HandSlot): ToolId | null => {
    const loc = slot === 'main' ? 'main_hand' : 'other_hand';
    return ALL_TOOL_IDS.find((id) => inv[id].location === loc) ?? null;
  };
  const inAnyHand = (id: ToolId): boolean =>
    inv[id].location === 'main_hand' || inv[id].location === 'other_hand';

  for (const slot of ['main', 'other'] as const) {
    const held = heldIn(slot);
    if (!held) continue;
    const at = handAt(slot);
    if (!at) continue;

    // Area 2 (Tomb Front) door seal: needs brush before brushed, then sun disc before fitted
    if (!m.doorSunDiscTurned && Math.hypot(DOOR_SEAL_AT[0] - pos[0], DOOR_SEAL_AT[1] - pos[2]) < n.doorSealReachM) {
      if (dist3d(at, DOOR_SEAL_SOCKET_POS) <= DOOR_SEAL_TOUCH_M) {
        if (!m.doorSealBrushed && held !== 'brush' && !inAnyHand('brush')) {
          showWrongToolWords(s, n.eyeHeightM, 'brush', { at });
          return;
        }
        if (m.doorSealBrushed && !m.doorSunDiscFitted && held !== 'disc' && !inAnyHand('disc')) {
          showWrongToolWords(s, n.eyeHeightM, 'disc', { at });
          return;
        }
      }
    }

    // Area 3 (Entry Ramp): brazier & wall torches need lit torch; dart stone needs pry bar
    if (s.areaId === RAMP_AREA_ID && !m.escapeActive) {
      if (
        !m.dartStonePressed &&
        held !== 'prybar' &&
        !inAnyHand('prybar') &&
        distToBox3d(RAMP_TRAP_STONE.centre, RAMP_TRAP_STONE.size, at) <= CAMP_CRATE_BAR_TOUCH_M
      ) {
        showWrongToolWords(s, n.eyeHeightM, 'prybar', { at });
        return;
      }
      const needTorch =
        (!m.rampBrazierLit && dist3d(at, RAMP_BRAZIER.firePoint) <= CAMP_LAMP_TOUCH_M) ||
        RAMP_WALL_TORCHES.some((t, i) => !m.rampWallTorchesLit[i] && dist3d(at, t.firePoint) <= KEYROOM_WALL_TORCH_TOUCH_M);
      if (needTorch && !(held === 'torch' && inv.torch.lit) && !(inAnyHand('torch') && inv.torch.lit)) {
        showWrongToolWords(s, n.eyeHeightM, 'torch', { at });
        return;
      }
    }

    // Area 4 (Hall of Pillars): oil troughs need lit torch
    if (!m.pillarsOilLit && (s.areaId === '4' || withinPillarsTroughReach(pos[0], pos[2]))) {
      if (
        PILLARS_OIL_TROUGHS.some((t) => distToBox3d(t.centre, t.size, at) <= CAMP_LAMP_TOUCH_M) &&
        !(held === 'torch' && inv.torch.lit) &&
        !(inAnyHand('torch') && inv.torch.lit)
      ) {
        showWrongToolWords(s, n.eyeHeightM, 'torch', { at });
        return;
      }
    }

    // Area 4a (Treasury): hero chest needs pry bar; relief wall needs brush
    const insideChestRoom = pos.every((v, axis) => v >= chestRoom.min[axis] && v <= chestRoom.max[axis]);
    if (insideChestRoom) {
      if (
        !m.treasuryChestOpened &&
        held !== 'prybar' &&
        !inAnyHand('prybar') &&
        treasuryChestTouchDistanceM(at) <= CAMP_CRATE_BAR_TOUCH_M
      ) {
        showWrongToolWords(s, n.eyeHeightM, 'prybar', { at });
        return;
      }
      const wallX = Math.max(6.25, Math.min(10.95, at[0]));
      if (
        !m.treasuryWallBrushed &&
        held !== 'brush' &&
        !inAnyHand('brush') &&
        dist3d(at, [wallX, -2.2, -42.195]) <= TREASURY_CHEST_HAND_REACH_M
      ) {
        showWrongToolWords(s, n.eyeHeightM, 'brush', { at });
        return;
      }
    }

    // Area 5 (Blade Bridge): oil basin needs lit torch
    if (
      s.areaId === '5' &&
      !m.bridgeOilBasinLit &&
      distToBox3d(BRIDGE_SOLIDS.oilBasin.centre, BRIDGE_SOLIDS.oilBasin.size, at) <= CAMP_LAMP_TOUCH_M &&
      !(held === 'torch' && inv.torch.lit) &&
      !(inAnyHand('torch') && inv.torch.lit)
    ) {
      showWrongToolWords(s, n.eyeHeightM, 'torch', { at });
      return;
    }

    // Area 6 (Key Room): gears need pry bar; wall torches need lit torch
    if (s.areaId === '6') {
      if (m.keyRoomTrapActive && !m.keyRoomGearsJammed && held !== 'prybar' && !inAnyHand('prybar')) {
        const nearLarge = dist3d(at, KEYROOM_GEAR_RECESS.largeGearCenter) <= KEYROOM_GEAR_RECESS.largeGearDiameter * 0.5 + CAMP_CRATE_BAR_TOUCH_M + 0.15;
        const nearSmall = dist3d(at, KEYROOM_GEAR_RECESS.smallGearCenter) <= KEYROOM_GEAR_RECESS.smallGearDiameter * 0.5 + CAMP_CRATE_BAR_TOUCH_M + 0.15;
        if (nearLarge || nearSmall) {
          showWrongToolWords(s, n.eyeHeightM, 'prybar', { at });
          return;
        }
      }
      if (
        KEYROOM_TORCHES.some((t, i) => !m.keyRoomWallTorchesLit[i] && dist3d(at, t.flamePos) <= KEYROOM_WALL_TORCH_TOUCH_M) &&
        !(held === 'torch' && inv.torch.lit) &&
        !(inAnyHand('torch') && inv.torch.lit)
      ) {
        showWrongToolWords(s, n.eyeHeightM, 'torch', { at });
        return;
      }
    }

    // Area 8 (Burial Chamber): oil channel needs lit torch; sarcophagus lock needs key
    const atBurialEntrance = s.areaId === '8' || (s.areaId === '7' && Math.abs(pos[0]) <= 1.25 && pos[2] <= -102.5);
    if (atBurialEntrance && !m.burialOilLit) {
      const troughs = [BURIAL_FIRE_TROUGHS.leftShort, BURIAL_FIRE_TROUGHS.rightShort, BURIAL_FIRE_TROUGHS.backChannel];
      if (
        troughs.some((t) => distToBox3d(t.centre, t.size, at) <= CAMP_LAMP_TOUCH_M) &&
        !(held === 'torch' && inv.torch.lit) &&
        !(inAnyHand('torch') && inv.torch.lit)
      ) {
        showWrongToolWords(s, n.eyeHeightM, 'torch', { at });
        return;
      }
    }
    if (
      s.areaId === '8' &&
      m.burialOilLit &&
      !m.sarcophagusUnlocked &&
      held !== 'key' &&
      !inAnyHand('key') &&
      dist3d(at, BURIAL_SARCOPHAGUS.lockCentre) <= SARCOPHAGUS_LOCK_TOUCH_M
    ) {
      showWrongToolWords(s, n.eyeHeightM, 'key', { at });
      return;
    }
  }
}
