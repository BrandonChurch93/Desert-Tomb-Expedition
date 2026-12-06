// The live tick of the walk (kit/05-ARCHITECTURE.md, The state): one code path for the desktop's keys and mouse
// and for what a headset session tracks. The engine calls these; a node test can call them with no page.
// No wall clock and no chance: the state changes from the inputs alone.
import { areaIdAtPosition, BRIDGE_SHAFT, fallsIntoBridgeShaft, floorHeightAt, LAYOUT_AREAS, resolveHorizontalCollision, type BoxCollider } from '../scenes/colliders';
import { TREASURY_AREA_ID, TREASURY_CHESTS } from '../world/treasury/spec';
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

function moveTo(sim: WalkSimulation, colliders: readonly BoxCollider[], n: LiveNumbers, x: number, z: number): void {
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
    return;
  }
  w.x = res.x;
  w.z = res.z;
  w.y = floorHeightAt(res.x, res.z);
  w.eyeY = w.y + n.eyeHeightM;
  sim.state.areaId = areaIdAtPosition(w.x, w.z);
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

  if (input.yawDelta) s.walker.yaw += input.yawDelta;
  if (input.pitchDelta) s.walker.pitch = Math.max(-1.35, Math.min(1.35, s.walker.pitch + input.pitchDelta));
  if (input.headShift && (input.headShift[0] !== 0 || input.headShift[1] !== 0)) {
    moveTo(sim, colliders, n, s.walker.x + input.headShift[0], s.walker.z + input.headShift[1]);
  }

  const steps = Math.max(0, Math.floor(ticks));
  for (let i = 0; i < steps; i++) {
    if (input.turn !== 0) s.walker.yaw -= input.turn * turnRate * dt;
    let moved = false;
    if (input.forward !== 0 || input.right !== 0) {
      const len = Math.hypot(input.forward, input.right) || 1;
      const f = input.forward / len;
      const r = input.right / len;
      const speed = input.run ? n.runSpeedMps : n.walkSpeedMps;
      const sinY = Math.sin(s.walker.yaw);
      const cosY = Math.cos(s.walker.yaw);
      const dx = (-sinY * f + cosY * r) * speed * dt;
      const dz = (-cosY * f - sinY * r) * speed * dt;
      moveTo(sim, colliders, n, s.walker.x + dx, s.walker.z + dz);
      moved = true;
    }
    sim.stepOneTick();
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
export function interactLive(sim: WalkSimulation, n: LiveNumbers, by?: LiveHand): { action: string; detail: string } {
  const s = sim.state;
  const pos: Vec3 = [s.walker.x, s.walker.y, s.walker.z];
  const isBright = isBrightArea(s.areaId);

  // 1. Nearest pickable tool: within 3.2 m of the walker, or within a hand's reach of the hand
  if (!by || !by.useOnly) {
    let bestId: ToolId | null = null;
    let bestDist = by ? HAND_REACH_M : 3.2;
    for (const id of ALL_TOOL_IDS) {
      const t = s.tools.inventory[id];
      const lying =
        t.location === 'camp_crate' ||
        t.location === 'ground' ||
        t.location === 'pedestal' ||
        (t.location === 'sarcophagus' && id !== 'mask');
      // A hand also takes a thing back from where it rides: the belt, the satchel, an iron holder.
      const riding = Boolean(by) && (t.location === 'rides_at' || t.location === 'door_seal_holder');
      if (!lying && !riding) continue;
      const tp = s.tools.positions[id];
      const d = by
        ? Math.hypot(tp[0] - by.at[0], tp[1] - by.at[1], tp[2] - by.at[2])
        : Math.hypot(tp[0] - pos[0], tp[2] - pos[2]);
      if (d < bestDist) { bestDist = d; bestId = id; }
    }
    if (bestId) {
      const wasInHolder = bestId === 'torch' && (s.tools.torchHolderId !== null || s.tools.inventory.torch.location === 'door_seal_holder');
      if (by && wasInHolder) takeTorchFromHolder(s.tools, by.hand);
      else pickUpTool(s.tools, bestId, by ? by.hand : undefined);
      if (bestId === 'key' && !by) holsterTool(s.tools, 'key');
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

  // 4b. Area 4 Hall of Pillars: align bronze mirrors to open the far door leaves
  if (s.areaId === '4' && !s.mechanisms.sunBeamHitsSeal) {
    s.mechanisms.mirrorsAligned = [true, true, true, true];
    s.mechanisms.sunBeamHitsSeal = true;
    s.stateId = 'pillars_door_open';
    return { action: 'align_four_mirrors', detail: 'Aligned mirrors — sun beam hits far door seal' };
  }

  // 4c. Area 5 Blade Bridge: pull bridge chain on the near ledge to swing the stone bridge into place
  if ((s.areaId === '5' || (s.areaId === '4' && pos[2] <= -52.5)) && !s.mechanisms.bridgeChainPulled) {
    s.mechanisms.bridgeChainPulled = true;
    s.mechanisms.bridgeNearBowlsLit = true;
    s.mechanisms.bridgeFarBowlsLit = true;
    s.stateId = 'bridge_extended';
    return { action: 'pull_bridge_chain', detail: 'Pulled bridge chain — stone bridge swinging into place' };
  }

  // 4d. Area 7 Gallery of Kings: light gallery torches & strike giant scorpion with prybar
  if (s.areaId === '7') {
    const m = s.mechanisms;
    if (s.tools.inventory.torch.lit && m.galleryTorchesLit.some((v) => !v)) {
      for (const idx of [0, 9, 2, 11, 4, 13, 6, 15]) {
        if (idx < m.galleryTorchesLit.length) m.galleryTorchesLit[idx] = true;
      }
    }
    if (!m.scorpionDefeated && pos[2] <= -88.0) {
      const req = checkTransitionTools('gallery_scorpion_fight', 'defeat_scorpion', s.tools.inventory, false);
      if (!req.allowed) {
        return { action: 'strike_scorpion_blocked', detail: `Missing: ${req.missingTools.join(', ')}` };
      }
      m.scorpionEmerged = true;
      m.scorpionHitsTaken += 1;
      if (m.scorpionHitsTaken >= m.scorpionHitsRequired) {
        m.scorpionDefeated = true;
        s.stateId = 'gallery_scorpion_defeated';
        return { action: 'defeat_scorpion', detail: 'Defeated giant scorpion in Gallery of Kings' };
      }
      return { action: 'strike_scorpion', detail: `Struck giant scorpion (${m.scorpionHitsTaken}/${m.scorpionHitsRequired})` };
    }
  }

  // 5. Area 8 burial chamber puzzle and escape state (oil channel -> unlock with key -> push lid -> lift mask / escape)
  if (s.areaId === '8') {
    const m = s.mechanisms;
    const reach = by ? HAND_REACH_M + 1.2 : 3.0;
    if (!m.burialOilLit) {
      if (!s.tools.inventory.torch.lit) {
        return { action: 'light_burial_oil_blocked', detail: 'Torch must be lit to ignite the burial oil channel' };
      }
      m.burialOilLit = true;
      s.stateId = 'burial_lit';
      return { action: 'light_burial_oil', detail: 'Lit burial oil channel and fire troughs' };
    }
    const lockDist = Math.hypot(0 - pos[0], -108.85 - pos[2]);
    if (!m.sarcophagusUnlocked && lockDist <= reach) {
      const req = checkTransitionTools('burial_lit', 'unlock_sarcophagus', s.tools.inventory, false);
      if (!req.allowed) {
        return { action: 'unlock_sarcophagus_blocked', detail: `Missing: ${req.missingTools.join(', ')}` };
      }
      m.sarcophagusUnlocked = true;
      s.stateId = 'burial_unlocked';
      return { action: 'unlock_sarcophagus', detail: 'Unlocked sarcophagus with bronze key' };
    }
    const sarcDist = Math.hypot(0 - pos[0], -110.25 - pos[2]);
    if (m.sarcophagusUnlocked && m.sarcophagusLidOpenProgress === 0 && sarcDist <= reach) {
      m.sarcophagusLidOpenProgress = 0.01;
      s.stateId = 'burial_lid_open';
      return { action: 'push_sarcophagus_lid', detail: 'Pushed granite sarcophagus lid open' };
    }
    const maskDist = Math.hypot(0 - pos[0], -111.188 - pos[2]);
    if (m.sarcophagusLidOpenProgress >= 0.85 && !m.maskLifted && maskDist <= reach) {
      m.maskLifted = true;
      m.escapeActive = true;
      m.escapeFurthestRoom = 'burial';
      m.escapeRoomEntrySandM.burial = 0;
      s.stateId = 'escape_burial_start';
      holsterTool(s.tools, 'prybar');
      pickUpTool(s.tools, 'mask', by ? by.hand : 'main');
      stepToolSystem(s.tools, 0, pos, n.eyeHeightM, isBright);
      return { action: 'lift_mask', detail: 'Lifted gold burial mask and started escape' };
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
