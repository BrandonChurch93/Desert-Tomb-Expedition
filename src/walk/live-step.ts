// The live tick of the walk (kit/05-ARCHITECTURE.md, The state): one code path for the desktop's keys and mouse
// and for what a headset session tracks. The engine calls these; a node test can call them with no page.
// No wall clock and no chance: the state changes from the inputs alone.
import {
  areaIdAtPosition,
  BRIDGE_SHAFT,
  buildLayoutColliders,
  fallsIntoBridgeShaft,
  findSegmentObstructionXZ,
  floorHeightAt,
  hitBridgeBladeIndex,
  LAYOUT_AREAS,
  resolveHorizontalCollision,
  syncBridgeBladeColliders,
  type BoxCollider,
} from '../scenes/colliders';
import { TREASURY_AREA_ID, TREASURY_CHESTS } from '../world/treasury/spec';
import { PILLARS_BOUNDS, PILLARS_MIRRORS } from '../world/pillars/spec';
import { areAllMirrorsAligned, SCORPION_PLAYER_STRIKE_COOLDOWN_S } from '../scenes/mechanisms';
import { BRIDGE_BOUNDS, BRIDGE_SOLIDS } from '../world/bridge/spec';
import { KEYROOM_BOUNDS, KEYROOM_GEAR_RECESS } from '../world/keyroom/spec';
import { GALLERY_BOUNDS, GALLERY_TORCHES } from '../world/gallery/spec';
import {
  ALL_TOOL_IDS,
  IRON_TORCH_HOLDERS,
  dropTool,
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
} from '../hands/tools';
import { checkTransitionTools, type HandSlot } from './state-table';
import type { WalkSimulation } from './simulation';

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
}

export function liveNumbers(config: any): LiveNumbers {
  return {
    tickHz: config.clock.tickHz,
    bodyWidthM: config.walk.bodyWidthM,
    eyeHeightM: config.walk.eyeHeightM,
    walkSpeedMps: config.walk.walkSpeedMps,
    runSpeedMps: config.walk.runSpeedMps,
    smoothDegreesPerSecond: config.walk.turn.smoothDegreesPerSecond,
  };
}

/** A hand that grips, uses or lets go, and where it is in the world. Without it, the desktop's press. */
export interface LiveHand {
  hand: HandSlot;
  at: Vec3;
  /** True: the press is a use alone and picks nothing up (a controller's trigger). */
  useOnly?: boolean;
}

/**
 * How near a tracked hand must be to a thing, its riding place or an iron holder to take it or set it there.
 * It has no key in `config/showcase.json`: the builder's number, as the desktop's 3.2 m below is.
 */
export const HAND_REACH_M = 0.35;
/** Where the things that ride on the walker ride, above the floor under him (src/hands/tools.ts, syncCarriedPositions). */
const RIDE_HEIGHT_M = 0.9;
const heroChest = TREASURY_CHESTS.find((chest) => chest.isHeroOpenable)!;
const chestRoom = LAYOUT_AREAS.find((area) => area.id === TREASURY_AREA_ID)!.bounds;
/** Aim at the rim of the same chest the renderer builds, in world space. */
export const TREASURY_CHEST_INTERACT_POS: Vec3 = [
  heroChest.centre[0], heroChest.centre[1] + heroChest.size[1] / 2, heroChest.centre[2],
];
/** Reach from the walker's carry height for a desktop press. */
export const TREASURY_CHEST_DESKTOP_REACH_M = 1.8;
/** Maximum 3D reach from a tracked hand to the hero chest rim/jewel centre (0.25 m half-depth + 0.35 m HAND_REACH_M). */
export const TREASURY_CHEST_HAND_REACH_M = 0.6;
/** Reach from the walker's carry height to a bronze mirror stand in Area 4 (Hall of Pillars). */
export const PILLARS_MIRROR_DESKTOP_REACH_M = 1.8;
/** Maximum 3D reach from a tracked hand to a bronze mirror stand (0.30 m half-width + 0.35 m HAND_REACH_M). */
export const PILLARS_MIRROR_HAND_REACH_M = 0.65;
/** Reach from the walker's position on the Area 5 near ledge to the oil basin. */
export const BRIDGE_OIL_BASIN_DESKTOP_REACH_M = 1.8;
/** Maximum 3D reach from a tracked hand holding the torch to the Area 5 oil basin (0.25 m radius + 0.40 m reach). */
export const BRIDGE_OIL_BASIN_HAND_REACH_M = 0.65;
/** Reach from the walker's position on the Area 5 near ledge to the bridge pull chain. */
export const BRIDGE_PULL_CHAIN_DESKTOP_REACH_M = 1.8;
/** Maximum 3D reach from a tracked hand to the Area 5 pull chain vertical span. */
export const BRIDGE_PULL_CHAIN_HAND_REACH_M = 0.6;
/** Reach from the walker's position inside Area 6 (Key Room) to the left-wall bronze gear recess. */
export const KEYROOM_GEARS_DESKTOP_REACH_M = 1.5;
/** Maximum 3D reach from a tracked hand to the Area 6 left-wall bronze gear recess. */
export const KEYROOM_GEARS_HAND_REACH_M = 0.65;
/** Horizontal reach from the walker inside Area 7 (Gallery of Kings) to a wall torch sconce. */
export const GALLERY_TORCH_DESKTOP_REACH_M = 1.6;
/** Maximum 3D reach from a tracked hand to an Area 7 wall torch fire point. */
export const GALLERY_TORCH_HAND_REACH_M = 0.65;
/** Minimum cos(angle) between desktop walker facing direction and vector to an Area 7 wall torch (~60 deg cone). */
export const GALLERY_TORCH_MIN_FACING_COS = 0.5;
/** Permitted horizontal reach from desktop walker to strike the emerged Area 7 scorpion with the pry bar (authored fight pos is 2.8 m). */
export const SCORPION_STRIKE_DESKTOP_REACH_M = 3.2;
/** Maximum 3D reach from a tracked hand to strike the emerged Area 7 scorpion. */
export const SCORPION_STRIKE_HAND_REACH_M = 1.2;
/** Minimum cos(angle) between desktop walker facing direction and vector to the emerged scorpion (~60 deg cone). */
export const SCORPION_STRIKE_MIN_FACING_COS = 0.5;
/** Horizontal danger radius around the emerged undefeated scorpion (walker ignoring creature triggers sb_gallery_scorpion). */
export const SCORPION_DANGER_RADIUS_M = 2.0;
/** Gallery z threshold past which a walker attempting to bypass the undefeated scorpion triggers sb_gallery_scorpion. */
export const SCORPION_BYPASS_Z = -98.0;

const SCORPION_LOS_EXCLUDE = new Set(['Giant scorpion']);
let cachedDefaultLayoutColliders: readonly BoxCollider[] | null = null;
function defaultLayoutColliders(): readonly BoxCollider[] {
  if (!cachedDefaultLayoutColliders) cachedDefaultLayoutColliders = buildLayoutColliders();
  return cachedDefaultLayoutColliders;
}

function checkGalleryScorpionStrike(sim: WalkSimulation): boolean {
  const m = sim.state.mechanisms;
  if (m.escapeActive || !m.scorpionEmerged || m.scorpionDefeated) return false;
  const w = sim.state.walker;
  const insideGallery =
    w.x >= GALLERY_BOUNDS.min[0] &&
    w.x <= GALLERY_BOUNDS.max[0] &&
    w.z >= GALLERY_BOUNDS.min[2] &&
    w.z <= GALLERY_BOUNDS.max[2];
  if (!insideGallery) return false;
  const distXZ = Math.hypot(w.x - m.scorpionPosition[0], w.z - m.scorpionPosition[2]);
  if (distXZ <= SCORPION_DANGER_RADIUS_M || w.z <= SCORPION_BYPASS_Z) {
    sim.triggerSetBack('sb_gallery_scorpion');
    sim.state.areaId = areaIdAtPosition(w.x, w.z);
    return true;
  }
  return false;
}

function checkBridgeBladeStrike(sim: WalkSimulation, n: LiveNumbers): boolean {
  const m = sim.state.mechanisms;
  if (m.escapeActive) return false;
  const w = sim.state.walker;
  const hitIdx = hitBridgeBladeIndex(
    w.x,
    w.y,
    w.z,
    n.bodyWidthM * 0.5,
    n.eyeHeightM,
    m.bladeAnglesRad,
    m.bladeFallen,
  );
  if (hitIdx < 0) return false;
  sim.triggerSetBack('sb_bridge_blade');
  sim.state.areaId = areaIdAtPosition(w.x, w.z);
  return true;
}

function moveTo(sim: WalkSimulation, colliders: readonly BoxCollider[], n: LiveNumbers, x: number, z: number): boolean {
  const w = sim.state.walker;
  const res = resolveHorizontalCollision(x, w.y, z, n.bodyWidthM * 0.5, n.eyeHeightM, colliders);
  // The shaft under the blade bridge (world/layout.json, area 5, "Shaft"): a walker who steps off a ledge's edge or
  // off the bridge's side has fallen, and is set back to the start of the bridge (kit/02-SUBJECT.md line 292:
  // "A blade, or a fall from the bridge | The near ledge, at the start of the bridge: [0, -3.5, -55.0]").
  const m = sim.state.mechanisms;
  if (fallsIntoBridgeShaft(res.x, res.z, m.bridgeSwingProgress, m.escapeActive ? m.escapeBridgeSegmentsBroken : 0)) {
    const escapeSb =
      m.escapeFurthestRoom === 'bridge' || m.escapeFurthestRoom === 'outside'
        ? 'sb_escape_bridge_fall'
        : `sb_escape_${m.escapeFurthestRoom}`;
    sim.triggerSetBack(m.escapeActive ? escapeSb : 'sb_bridge_fall');
    sim.state.areaId = areaIdAtPosition(w.x, w.z);
    return true;
  }
  w.x = res.x;
  w.z = res.z;
  w.y = floorHeightAt(res.x, res.z);
  w.eyeY = w.y + n.eyeHeightM;
  sim.state.areaId = areaIdAtPosition(w.x, w.z);
  if (checkBridgeBladeStrike(sim, n)) return true;
  return checkGalleryScorpionStrike(sim);
}

/** Steps `ticks` whole ticks of the live walk from one input. Returns the ticks stepped. */
export function stepLiveTicks(
  sim: WalkSimulation,
  colliders: readonly BoxCollider[],
  n: LiveNumbers,
  input: LiveMoveInput,
  ticks = 1,
): number {
  const s = sim.state;
  const dt = 1 / n.tickHz;
  const turnRate = (n.smoothDegreesPerSecond * Math.PI) / 180;

  syncBridgeBladeColliders(colliders, s.mechanisms.bladeAnglesRad, s.mechanisms.bladeFallen);

  if (input.yawDelta) s.walker.yaw += input.yawDelta;
  if (input.pitchDelta) s.walker.pitch = Math.max(-1.35, Math.min(1.35, s.walker.pitch + input.pitchDelta));
  if (input.headShift && (input.headShift[0] !== 0 || input.headShift[1] !== 0)) {
    moveTo(sim, colliders, n, s.walker.x + input.headShift[0], s.walker.z + input.headShift[1]);
  }

  const steps = Math.max(0, Math.floor(ticks));
  for (let i = 0; i < steps; i++) {
    if (input.turn !== 0) s.walker.yaw -= input.turn * turnRate * dt;
    let moved = false;
    let setBack = false;
    if (input.forward !== 0 || input.right !== 0) {
      const len = Math.hypot(input.forward, input.right) || 1;
      const f = input.forward / len;
      const r = input.right / len;
      const speed = input.run ? n.runSpeedMps : n.walkSpeedMps;
      const sinY = Math.sin(s.walker.yaw);
      const cosY = Math.cos(s.walker.yaw);
      const dx = (-sinY * f + cosY * r) * speed * dt;
      const dz = (-cosY * f - sinY * r) * speed * dt;
      setBack = moveTo(sim, colliders, n, s.walker.x + dx, s.walker.z + dz);
      moved = !setBack;
    }
    sim.stepOneTick();
    syncBridgeBladeColliders(colliders, s.mechanisms.bladeAnglesRad, s.mechanisms.bladeFallen);
    if (!setBack && checkBridgeBladeStrike(sim, n)) {
      moved = false;
    }
    s.walker.moving = moved;
    s.walker.running = moved && input.run;
  }
  return steps;
}

function isBrightArea(areaId: string): boolean {
  return areaId === '1' || areaId === '2';
}

/**
 * A press that picks up or uses: the nearest thing in reach is taken, or the torch is lit at the camp's lamp,
 * or the door seal is tried. With a hand, reach is measured from the hand and the thing goes to that hand.
 */
export function interactLive(
  sim: WalkSimulation,
  n: LiveNumbers,
  by?: LiveHand,
  colliders?: readonly BoxCollider[],
): { action: string; detail: string } {
  const s = sim.state;
  const pos: Vec3 = [s.walker.x, s.walker.y, s.walker.z];
  const isBright = isBrightArea(s.areaId);

  const insideKeyRoom = pos.every((v, axis) => v >= KEYROOM_BOUNDS.min[axis] && v <= KEYROOM_BOUNDS.max[axis]);

  // 1. Nearest pickable tool: within 3.2 m of the walker, or within a hand's reach of the hand
  if (!by || !by.useOnly) {
    let bestId: ToolId | null = null;
    let bestDist = by ? HAND_REACH_M : 3.2;
    for (const id of ALL_TOOL_IDS) {
      const t = s.tools.inventory[id];
      const lying = t.location === 'camp_crate' || t.location === 'ground' || t.location === 'pedestal' || t.location === 'sarcophagus';
      // A hand also takes a thing back from where it rides: the belt, the satchel, an iron holder.
      const riding = Boolean(by) && (t.location === 'rides_at' || t.location === 'door_seal_holder');
      if (!lying && !riding) continue;
      // Do not allow snatching the Area 6 pedestal key from outside Area 6 (e.g. Area 5 far ledge).
      if (id === 'key' && t.location === 'pedestal' && !insideKeyRoom) continue;
      const tp = s.tools.positions[id];
      const d = by
        ? Math.hypot(tp[0] - by.at[0], tp[1] - by.at[1], tp[2] - by.at[2])
        : Math.hypot(tp[0] - pos[0], tp[2] - pos[2]);
      if (d < bestDist) { bestDist = d; bestId = id; }
    }
    if (bestId) {
      const wasInHolder = bestId === 'torch' && (s.tools.torchHolderId !== null || s.tools.inventory.torch.location === 'door_seal_holder');
      const wasKeyOnPedestal = bestId === 'key' && s.tools.inventory.key.location === 'pedestal';
      if (by && wasInHolder) takeTorchFromHolder(s.tools, by.hand);
      else pickUpTool(s.tools, bestId, by ? by.hand : undefined);
      if (wasKeyOnPedestal) {
        if (!by) holsterTool(s.tools, 'key');
        s.mechanisms.keyTaken = true;
        s.mechanisms.keyRoomTrapActive = true;
        s.mechanisms.keyRoomDoorsDropped = true;
        s.stateId = 'keyroom_trap_active';
      }
      s.tools.doorSealMessages = [];
      stepToolSystem(s.tools, 0, pos, n.eyeHeightM, isBright);
      return { action: 'pickup', detail: `Picked up ${bestId}` };
    }
  }

  // 2. Light torch at camp map-table oil lamp
  const lampDist = Math.hypot(24.36 - pos[0], 52.154 - pos[2]);
  const torchLoc = s.tools.inventory.torch.location;
  if (lampDist < 3.0 && !s.tools.inventory.torch.lit && (torchLoc === 'main_hand' || torchLoc === 'other_hand')) {
    lightWalkerTorch(s.tools);
    return { action: 'light_torch', detail: 'Lit torch at camp oil lamp' };
  }

  // 3. Door seal check at tomb front (Area 2)
  const doorDist = Math.hypot(0 - pos[0], 1.1 - pos[2]);
  if (doorDist < 3.0) {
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
    }
    return {
      action: check.allowed ? 'door_open' : 'door_blocked',
      detail: check.allowed ? 'Sun disc turned in door seal' : `Missing: ${check.missingTools.join(', ')}`,
    };
  }

  // 4. Optional Area 4a treasury hero chest (SP8): first nearby press pries open with prybar (jewel stays visible on cloth);
  //    a subsequent deliberate nearby press takes the gold scorpion jewel. A visitor may leave it and exit freely.
  const chestDist = by
    ? Math.hypot(
        TREASURY_CHEST_INTERACT_POS[0] - by.at[0],
        TREASURY_CHEST_INTERACT_POS[1] - by.at[1],
        TREASURY_CHEST_INTERACT_POS[2] - by.at[2],
      )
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
      return { action: 'pry_treasury_chest', detail: 'Pried open treasury chest' };
    }
    if (!m.treasuryJewelTaken && (!by || !by.useOnly)) {
      m.treasuryJewelTaken = true;
      return { action: 'take_treasury_jewel', detail: 'Took gold scorpion jewel' };
    }
  }

  // 4b. Area 4 Hall of Pillars: align the 4 bronze mirrors in canonical optical order (0 -> 1 -> 2 -> 3) within reach.
  //     Requires standing inside Area 4 bounds (never through a wall) and within mirror reach; sets sunBeamHitsSeal
  //     only once all 4 mirrors are aligned, letting stepMechanisms() slide the far door open over 3.0 s.
  const insidePillarsRoom = pos.every((v, axis) => v >= PILLARS_BOUNDS.min[axis] && v <= PILLARS_BOUNDS.max[axis]);
  if (insidePillarsRoom && !s.mechanisms.sunBeamHitsSeal) {
    const m = s.mechanisms;
    const nextIdx = m.mirrorsAligned.findIndex((aligned) => !aligned);
    if (nextIdx >= 0 && nextIdx < PILLARS_MIRRORS.length) {
      const mirror = PILLARS_MIRRORS[nextIdx];
      const mirrorDist = by
        ? Math.hypot(
            mirror.centre[0] - by.at[0],
            mirror.centre[1] - by.at[1],
            mirror.centre[2] - by.at[2],
          )
        : Math.hypot(
            mirror.centre[0] - pos[0],
            mirror.centre[2] - pos[2],
          );
      const mirrorReach = by ? PILLARS_MIRROR_HAND_REACH_M : PILLARS_MIRROR_DESKTOP_REACH_M;
      if (mirrorDist <= mirrorReach) {
        m.mirrorsAligned[nextIdx] = true;
        if (areAllMirrorsAligned(m)) {
          m.sunBeamHitsSeal = true;
          s.stateId = 'pillars_mirrors_aligned';
          return {
            action: 'align_mirror',
            detail: `Aligned mirror ${nextIdx + 1}/4 (${mirror.id}) — sun beam hits far door seal`,
          };
        }
        return {
          action: 'align_mirror',
          detail: `Aligned mirror ${nextIdx + 1}/4 (${mirror.id})`,
        };
      }
    }
  }

  // 5. Area 5 Blade Bridge near ledge:
  //    - Oil basin [-2.3, -3.3, -55.2]: requires standing inside Area 5 bounds, within reach, and holding a lit torch.
  //    - Pull chain [2.2, -2.0, -55.6]: requires standing inside Area 5 bounds and within reach; swings bridge over 6.0 s.
  const insideBridgeRoom = pos.every((v, axis) => v >= BRIDGE_BOUNDS.min[axis] && v <= BRIDGE_BOUNDS.max[axis]);
  if (insideBridgeRoom) {
    const m = s.mechanisms;

    if (!m.bridgeOilBasinLit) {
      const basin = BRIDGE_SOLIDS.oilBasin.centre;
      const basinDist = by
        ? Math.hypot(basin[0] - by.at[0], basin[1] - by.at[1], basin[2] - by.at[2])
        : Math.hypot(basin[0] - pos[0], basin[2] - pos[2]);
      const basinReach = by ? BRIDGE_OIL_BASIN_HAND_REACH_M : BRIDGE_OIL_BASIN_DESKTOP_REACH_M;
      if (basinDist <= basinReach) {
        const expectedHandSlot = by ? (by.hand === 'main' ? 'main_hand' : 'other_hand') : null;
        const holdingLitTorch =
          s.tools.inventory.torch.lit &&
          (expectedHandSlot
            ? torchLoc === expectedHandSlot
            : torchLoc === 'main_hand' || torchLoc === 'other_hand');
        if (!holdingLitTorch) {
          return {
            action: 'bridge_oil_blocked',
            detail: 'Requires a lit torch in hand to light the bridge oil basin',
          };
        }
        m.bridgeOilBasinLit = true;
        m.bridgeFarBowlsLit = true;
        if (!m.bridgeChainPulled) s.stateId = 'bridge_lit';
        return {
          action: 'light_bridge_oil',
          detail: 'Lit bridge oil basin — fire runs along the left wall to the far bowls',
        };
      }
    }

    if (!m.bridgeChainPulled) {
      const chain = BRIDGE_SOLIDS.pullChain;
      const chainHalfH = chain.size[1] * 0.5;
      const chainDist = by
        ? Math.hypot(
            chain.centre[0] - by.at[0],
            Math.max(chain.centre[1] - chainHalfH, Math.min(chain.centre[1] + chainHalfH, by.at[1])) - by.at[1],
            chain.centre[2] - by.at[2],
          )
        : Math.hypot(chain.centre[0] - pos[0], chain.centre[2] - pos[2]);
      const chainReach = by ? BRIDGE_PULL_CHAIN_HAND_REACH_M : BRIDGE_PULL_CHAIN_DESKTOP_REACH_M;
      if (chainDist <= chainReach) {
        m.bridgeChainPulled = true;
        s.stateId = 'bridge_extended';
        return {
          action: 'pull_bridge_chain',
          detail: 'Pulled bridge chain — stone bridge swinging into place',
        };
      }
    }
  }

  // 6. Area 6 Key Room: jam the left-wall bronze gears with the prybar while the spiked ceiling trap is active.
  //    Stops the ceiling where it is and reopens both entry and far door slabs over 3.0 s (SP16).
  if (insideKeyRoom && s.mechanisms.keyRoomTrapActive && !s.mechanisms.keyRoomGearsJammed) {
    const gearFace: Vec3 = [
      KEYROOM_GEAR_RECESS.innerWallX,
      (KEYROOM_GEAR_RECESS.sillY + KEYROOM_GEAR_RECESS.topY) * 0.5,
      KEYROOM_GEAR_RECESS.chainZ,
    ];
    const gearDist = by
      ? Math.hypot(gearFace[0] - by.at[0], gearFace[1] - by.at[1], gearFace[2] - by.at[2])
      : Math.hypot(gearFace[0] - pos[0], gearFace[2] - pos[2]);
    const gearReach = by ? KEYROOM_GEARS_HAND_REACH_M : KEYROOM_GEARS_DESKTOP_REACH_M;
    if (gearDist <= gearReach) {
      const req = checkTransitionTools('keyroom_trap_active', 'jam_gears_with_prybar', s.tools.inventory, false);
      if (!req.allowed) {
        return {
          action: 'jam_gears_blocked',
          detail: `Missing: ${req.missingTools.join(', ')}`,
        };
      }
      s.mechanisms.keyRoomGearsJammed = true;
      s.mechanisms.keyRoomTrapActive = false;
      s.mechanisms.keyRoomDoorsLockedOpen = true;
      s.stateId = 'keyroom_unlocked';
      return {
        action: 'jam_gears',
        detail: 'Jammed bronze gears with pry bar — ceiling stopped and both door slabs reopening',
      };
    }
  }

  // 7. Area 7 Gallery of Kings: light a previously dark wall torch sconce (pillars 2..9 left/right, SP18).
  //    Requires standing inside GALLERY_BOUNDS, within reach, facing the sconce on desktop (or tracked hand
  //    within 3D reach of firePoint), and holding a lit torch.
  const insideGallery = pos.every((v, axis) => v >= GALLERY_BOUNDS.min[axis] && v <= GALLERY_BOUNDS.max[axis]);
  if (insideGallery) {
    const m = s.mechanisms;
    const reach = by ? GALLERY_TORCH_HAND_REACH_M : GALLERY_TORCH_DESKTOP_REACH_M;
    const fwdX = -Math.sin(s.walker.yaw);
    const fwdZ = -Math.cos(s.walker.yaw);
    let bestTorch: (typeof GALLERY_TORCHES)[number] | null = null;
    let bestTorchDist = reach;

    for (const t of GALLERY_TORCHES) {
      if (m.galleryTorchesLit[t.index]) continue;
      if (by) {
        const d = Math.hypot(
          t.firePoint[0] - by.at[0],
          t.firePoint[1] - by.at[1],
          t.firePoint[2] - by.at[2],
        );
        if (d <= bestTorchDist) {
          bestTorchDist = d;
          bestTorch = t;
        }
      } else {
        const dx = t.x - pos[0];
        const dz = t.z - pos[2];
        const d = Math.hypot(dx, dz);
        if (d > bestTorchDist) continue;
        const facingCos = d > 1e-6 ? (fwdX * dx + fwdZ * dz) / d : 1;
        if (facingCos < GALLERY_TORCH_MIN_FACING_COS) continue;
        bestTorchDist = d;
        bestTorch = t;
      }
    }

    if (bestTorch) {
      const expectedHandSlot = by ? (by.hand === 'main' ? 'main_hand' : 'other_hand') : null;
      const holdingLitTorch =
        s.tools.inventory.torch.lit &&
        (expectedHandSlot
          ? torchLoc === expectedHandSlot
          : torchLoc === 'main_hand' || torchLoc === 'other_hand');
      if (!holdingLitTorch) {
        return {
          action: 'gallery_torch_blocked',
          detail: `Requires a lit torch in hand to light gallery torch (${bestTorch.side} pillar ${bestTorch.pillarNumber})`,
        };
      }
      m.galleryTorchesLit[bestTorch.index] = true;
      if (s.stateId === 'keyroom_unlocked' || s.stateId === 'gallery_entry') {
        s.stateId = 'gallery_approaching';
      }
      return {
        action: 'light_gallery_torch',
        detail: `Lit gallery wall torch (${bestTorch.side} pillar ${bestTorch.pillarNumber}, index ${bestTorch.index})`,
      };
    }

    // 8. Area 7 Giant Scorpion encounter: strike emerged undefeated scorpion with carried pry bar at permitted range.
    //    Requires the animated rig body (`m.scorpionPosition`, synced from ScorpionRig) to have begun emerging
    //    (`scorpionEmergeTicks > 0`), be physically within reach, unobstructed by any plinth/pillar/wall collider,
    //    in front of the player, and outside the swing recovery cooldown.
    if (m.scorpionEmerged && !m.scorpionDefeated && m.scorpionEmergeTicks > 0) {
      const sp = m.scorpionPosition;
      let inStrikeRange = false;
      if (by) {
        const d3 = Math.hypot(sp[0] - by.at[0], sp[1] - by.at[1], sp[2] - by.at[2]);
        inStrikeRange = d3 <= SCORPION_STRIKE_HAND_REACH_M;
      } else {
        const dx = sp[0] - pos[0];
        const dz = sp[2] - pos[2];
        const d2 = Math.hypot(dx, dz);
        const facingCos = d2 > 1e-6 ? (fwdX * dx + fwdZ * dz) / d2 : 1;
        inStrikeRange = d2 <= SCORPION_STRIKE_DESKTOP_REACH_M && facingCos >= SCORPION_STRIKE_MIN_FACING_COS;
      }
      if (inStrikeRange) {
        const activeColliders = colliders ?? defaultLayoutColliders();
        const originX = by ? by.at[0] : pos[0];
        const originZ = by ? by.at[2] : pos[2];
        const blockedBy = findSegmentObstructionXZ(
          originX,
          originZ,
          sp[0],
          sp[2],
          pos[1] + 0.1,
          pos[1] + n.eyeHeightM,
          activeColliders,
          SCORPION_LOS_EXCLUDE,
        );
        if (!blockedBy) {
          const req = checkTransitionTools('gallery_scorpion_fight', 'defeat_scorpion', s.tools.inventory, false);
          if (!req.allowed) {
            return {
              action: 'strike_scorpion_blocked',
              detail: `Missing: ${req.missingTools.join(', ')}`,
            };
          }
          if (m.scorpionPlayerStrikeCooldownS > 0) {
            return {
              action: 'strike_scorpion_cooldown',
              detail: 'Pry bar swing recovering',
            };
          }
          m.scorpionPlayerStrikeCooldownS = SCORPION_PLAYER_STRIKE_COOLDOWN_S;
          m.scorpionHitsTaken += 1;
          if (m.scorpionHitsTaken >= m.scorpionHitsRequired) {
            m.scorpionDefeated = true;
            s.stateId = 'gallery_scorpion_defeated';
            return {
              action: 'defeat_scorpion',
              detail: `Scorpion defeated after ${m.scorpionHitsTaken}/${m.scorpionHitsRequired} pry bar hits`,
            };
          }
          s.stateId = 'gallery_scorpion_fight';
          return {
            action: 'strike_scorpion',
            detail: `Struck scorpion with pry bar (${m.scorpionHitsTaken}/${m.scorpionHitsRequired})`,
          };
        }
      }
    }
  }

  return { action: 'none', detail: 'Nothing within reach' };
}

/**
 * Lets go of a held thing. The desktop's press drops it 0.75 m ahead. A hand lets go where the hand is:
 * at the thing's riding place it rides there, at an iron holder the torch stands there, inside a solid
 * (behind a wall or a slab, in a shut crate) it is out of reach, and anywhere else it lies on the floor under the hand.
 */
export function dropHeldLive(
  sim: WalkSimulation,
  colliders: readonly BoxCollider[],
  n: LiveNumbers,
  by?: LiveHand,
): { action: string; detail: string } {
  const s = sim.state;
  const inv = s.tools.inventory;
  const walkerPos: Vec3 = [s.walker.x, s.walker.y, s.walker.z];
  const held = by
    ? ALL_TOOL_IDS.find((id) => inv[id].location === (by.hand === 'main' ? 'main_hand' : 'other_hand'))
    : ALL_TOOL_IDS.find((id) => inv[id].location === 'main_hand') ??
      ALL_TOOL_IDS.find((id) => inv[id].location === 'other_hand');
  if (!held) return { action: 'none', detail: 'No tool held' };

  let result = { action: 'drop', detail: `Dropped ${held}` };
  const mech = s.mechanisms;
  const overShaft = (x: number, z: number): boolean =>
    fallsIntoBridgeShaft(x, z, mech.bridgeSwingProgress, mech.escapeActive ? mech.escapeBridgeSegmentsBroken : 0);
  if (!by) {
    const dropX = s.walker.x - Math.sin(s.walker.yaw) * 0.75;
    const dropZ = s.walker.z - Math.cos(s.walker.yaw) * 0.75;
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
    const atRide = Math.hypot(s.walker.x - at[0], s.walker.y + RIDE_HEIGHT_M - at[1], s.walker.z - at[2]) < HAND_REACH_M;
    const bodyRadius = n.bodyWidthM * 0.5;
    // Is the hand inside a solid at the hand's own height (a wall, a slab, a shut crate)? The walker's own
    // collision test, in a band no taller than the hand: a point inside a solid is pushed further than the body's radius.
    const stand = resolveHorizontalCollision(at[0], at[1] - 0.15, at[2], bodyRadius, 0.15, colliders);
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
      dropTool(s.tools, held, [at[0], floorHeightAt(at[0], at[2]) + 0.08, at[2]]);
    }
  }
  stepToolSystem(s.tools, 0, walkerPos, n.eyeHeightM, isBrightArea(s.areaId));
  return result;
}
