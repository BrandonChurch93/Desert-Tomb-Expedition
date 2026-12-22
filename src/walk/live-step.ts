// The live tick of the walk (kit/05-ARCHITECTURE.md, The state): one code path for the desktop's keys and mouse
// and for what a headset session tracks. The engine calls these; a node test can call them with no page.
// No wall clock and no chance: the state changes from the inputs alone.
import { areaIdAtPosition, BRIDGE_SHAFT, fallsIntoBridgeShaft, floorHeightAt, hitBridgeBlade, LAYOUT_AREAS, resolveHorizontalCollision, syncBridgeBladeColliders, type BoxCollider } from '../scenes/colliders';
import { GALLERY_TORCHES, type GalleryTorchSpec } from '../world/gallery/spec';
import { TREASURY_AREA_ID, TREASURY_CHESTS } from '../world/treasury/spec';
import { campHiddenCrateToolM, campMapWinsPress, carryCampMap, dropCampMap, takeCampMap } from '../world/camp/campMap';
import { campCrateContestDistance, pressCampCrate } from '../world/camp/campCrates';
import { showBlockedPressWords, tidyPressWords } from './press-words';
import {
  ALL_TOOL_IDS,
  IRON_TORCH_HOLDERS,
  MESSAGE_VISUAL_STYLE,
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
  type WorldMessagePlacement,
} from '../hands/tools';
import { checkTransitionTools, type HandSlot } from './state-table';
import type { FullWalkState, WalkSimulation } from './simulation';
import { followLiveStates } from './live-states';

/** Horizontal reach for lighting a Gallery wall torch by desktop E/click (pillars sit at x = ±3.4). */
export const GALLERY_TORCH_REACH_M = 3.2;
/** 3D touch radius from a hand holding a lit torch to a Gallery wall torch's fire point (SP18). */
export const GALLERY_TORCH_TOUCH_RADIUS_M = 0.85;

function hasCarriedLitTorch(state: FullWalkState): boolean {
  const torch = state.tools.inventory.torch;
  return torch.lit && (torch.location === 'main_hand' || torch.location === 'other_hand' || torch.location === 'rides_at');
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
  let bestDist = touchRadiusM;
  for (const t of GALLERY_TORCHES) {
    if (m.galleryTorchesLit[t.index]) continue;
    const d = Math.hypot(
      handWorldPos[0] - t.firePoint[0],
      handWorldPos[1] - t.firePoint[1],
      handWorldPos[2] - t.firePoint[2],
    );
    if (d <= bestDist) {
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
  const m = sim.state.mechanisms;
  syncBridgeBladeColliders(colliders, m.bladeAnglesRad, m.bladeFallen);
  if (!m.escapeActive && hitBridgeBlade(x, w.y, z, n.bodyWidthM * 0.5, n.eyeHeightM, colliders)) {
    sim.triggerSetBack('sb_bridge_blade');
    sim.state.areaId = areaIdAtPosition(w.x, w.z);
    return;
  }
  const res = resolveHorizontalCollision(x, w.y, z, n.bodyWidthM * 0.5, n.eyeHeightM, colliders);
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
  const maskLoc = sim.state.tools.inventory.mask.location;
  const maskInHand = maskLoc === 'main_hand' || maskLoc === 'other_hand';
  if (m.escapeActive && maskInHand && w.z >= 28.5 && sim.state.stateId !== 'escape_canyon_mouth') {
    sim.performAction({ kind: 'action', action: 'transition_state', targetStateId: 'escape_canyon_mouth' });
  }
}

/** Steps `ticks` whole ticks of the live walk from one input. Returns the ticks stepped. */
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
    tidyPressWords(s); // words of a blocked press go when the walker has the thing or has left the place
    const x0 = i === 0 ? frameX : s.walker.x, z0 = i === 0 ? frameZ : s.walker.z;
    const setbacks = i === 0 ? frameSetbacks : s.danger.setBackCount;
    if (input.turn !== 0) s.walker.yaw -= input.turn * turnRate * dt;
    const steering = input.forward !== 0 || input.right !== 0;
    if (steering && s.danger.setBackCount === setbacks) {
      const len = Math.hypot(input.forward, input.right) || 1;
      const f = input.forward / len;
      const r = input.right / len;
      const speed = input.run ? n.runSpeedMps : n.walkSpeedMps;
      const sinY = Math.sin(s.walker.yaw);
      const cosY = Math.cos(s.walker.yaw);
      const dx = (-sinY * f + cosY * r) * speed * dt;
      const dz = (-cosY * f - sinY * r) * speed * dt;
      moveTo(sim, colliders, n, s.walker.x + dx, s.walker.z + dz);
    }
    // A return to a checkpoint is not a stride, even if it carries the player toward daylight.
    if (s.danger.setBackCount !== setbacks) sim.stepOneTick();
    else sim.stepOneTick({ resolved: true, dx: s.walker.x - x0, dz: s.walker.z - z0, running: steering && input.run });
    // The loose map goes with the hand that holds it (kit/09 item 11: no message, not needed to finish).
    carryCampMap(s.tools, s.mechanisms, s.walker, n.eyeHeightM, colliders, {
      bridgeSwingProgress: s.mechanisms.bridgeSwingProgress,
      segmentsBroken: s.mechanisms.escapeActive ? s.mechanisms.escapeBridgeSegmentsBroken : 0,
    });
    afterEachLiveTick?.();
    followLiveStates(sim); // the state id follows the walker through the state table (whole-walk row G2)
  }
  return steps;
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

  // 1. Nearest pickable tool: within 3.2 m of the walker, or within a hand's reach of the hand
  if (!by || !by.useOnly) {
    let bestId: ToolId | null = null;
    let bestDist = by ? HAND_REACH_M : 3.2;
    for (const id of ALL_TOOL_IDS) {
      const t = s.tools.inventory[id];
      if (t.location === 'camp_crate' && opts?.canTakeCampCrateTools && !opts.canTakeCampCrateTools()) {
        continue;
      }
      const lying = t.location === 'camp_crate' || t.location === 'ground' || t.location === 'pedestal' || t.location === 'sarcophagus';
      // A hand also takes a thing back from where it rides: the belt, the satchel, an iron holder.
      const riding = Boolean(by) && (t.location === 'rides_at' || t.location === 'door_seal_holder');
      if (!lying && !riding) continue;
      const tp = s.tools.positions[id];
      const d = by
        ? Math.hypot(tp[0] - by.at[0], tp[1] - by.at[1], tp[2] - by.at[2])
        : Math.hypot(tp[0] - pos[0], tp[2] - pos[2]);
      if (d < bestDist) { bestDist = d; bestId = id; }
    }
    // The loose map on the camp table (or where it was let go) is taken like a tool when it is the nearest thing.
    // An unlit torch in hand at the lamp is lit first: that press is needed, the map is not.
    const torchWaitsAtLamp = !by && !s.tools.inventory.torch.lit &&
      (s.tools.inventory.torch.location === 'main_hand' || s.tools.inventory.torch.location === 'other_hand') &&
      Math.hypot(24.36 - pos[0], 52.154 - pos[2]) < 3.0;
    // Crate tools hidden until their crate's model settles (Ruling 505m) still stand in the map's way.
    const mapRivalM = Math.min(bestId ? bestDist : Number.POSITIVE_INFINITY,
      campCrateContestDistance(s.mechanisms, s.tools.inventory, s.walker, by), // a shut crate the pry bar could open now
      opts?.canTakeCampCrateTools && !opts.canTakeCampCrateTools() ? campHiddenCrateToolM(s.tools, s.walker, by) : Number.POSITIVE_INFINITY);
    if (!torchWaitsAtLamp && campMapWinsPress(s.mechanisms, s.walker, mapRivalM, by) &&
        takeCampMap(s.tools, s.mechanisms, s.walker, n.eyeHeightM, by)) {
      stepToolSystem(s.tools, 0, pos, n.eyeHeightM, isBright);
      return { action: 'pickup_map', detail: 'Picked up map' };
    }
    if (bestId) {
      if (bestId === 'key' && s.tools.inventory.key.location === 'pedestal') {
        sim.performAction({ kind: 'action', action: 'take_key', targetStateId: 'keyroom_trap_active' });
        s.tools.doorSealMessages = [];
        stepToolSystem(s.tools, 0, pos, n.eyeHeightM, isBright);
        return { action: 'take_key', detail: 'Took tomb key — room trap triggered' };
      }
      if (bestId === 'mask' && s.tools.inventory.mask.location === 'sarcophagus') {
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
          return { action: 'lift_mask_waiting', detail: 'Waiting for escape assets before starting collapse' };
        } else {
          sim.performAction({ kind: 'action', action: 'lift_mask', targetStateId: 'escape_burial_start' });
          s.tools.doorSealMessages = [];
          stepToolSystem(s.tools, 0, pos, n.eyeHeightM, isBright);
          return { action: 'lift_mask', detail: 'Lifted golden burial mask — escape begins' };
        }
      } else {
        const wasInHolder = bestId === 'torch' && (s.tools.torchHolderId !== null || s.tools.inventory.torch.location === 'door_seal_holder');
        if (by && wasInHolder) takeTorchFromHolder(s.tools, by.hand);
        else pickUpTool(s.tools, bestId, by ? by.hand : undefined);
        s.tools.doorSealMessages = [];
        stepToolSystem(s.tools, 0, pos, n.eyeHeightM, isBright);
        return { action: 'pickup', detail: `Picked up ${bestId}` };
      }
    }
  }

  // 2. Light torch at camp map-table oil lamp
  const lampDist = Math.hypot(24.36 - pos[0], 52.154 - pos[2]);
  const torchLoc = s.tools.inventory.torch.location;
  if (lampDist < 3.0 && !s.tools.inventory.torch.lit && (torchLoc === 'main_hand' || torchLoc === 'other_hand')) {
    lightWalkerTorch(s.tools);
    return { action: 'light_torch', detail: 'Lit torch at camp oil lamp' };
  }

  // 2b. A shut camp crate in reach: levered open with the pry bar, or answered as blocked without it
  const cratePress = pressCampCrate(s.mechanisms, s.tools.inventory, s.walker, by);
  if (cratePress) return cratePress;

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

  // 4b. Area 4a (Treasury) carved & painted relief wall (SP8): brush clears dust veil when inside the room.
  if (insideChestRoom && !s.mechanisms.treasuryWallBrushed) {
    const wallX = Math.max(6.25, Math.min(10.95, by ? by.at[0] : pos[0]));
    const wallY = -2.2;
    const wallZ = -42.195;
    const wallDist = by
      ? Math.hypot(wallX - by.at[0], wallY - by.at[1], wallZ - by.at[2])
      : Math.hypot(wallX - pos[0], wallZ - pos[2]);
    if (wallDist <= chestReach) {
      const req = checkTransitionTools('treasury_chest_opened', 'brush_treasury_wall', s.tools.inventory, false);
      if (!req.allowed) {
        return {
          action: 'treasury_wall_blocked',
          detail: `Missing: ${req.missingTools.join(', ')}`,
        };
      }
      s.mechanisms.treasuryWallBrushed = true;
      return { action: 'brush_treasury_wall', detail: 'Brushed dust off treasury relief wall' };
    }
  }

  const m = s.mechanisms;
  const dist2d = (tx: number, tz: number) => Math.hypot(tx - pos[0], tz - pos[2]);

  // 5. Area 4 (Hall of Pillars): oil troughs, 4 mirrors & far door
  if (s.areaId === '4') {
    if (!m.pillarsOilLit && s.tools.inventory.torch.lit && dist2d(-1.9, -29.6) < 3.5) {
      sim.performAction({ kind: 'action', action: 'light_pillars_oil', targetStateId: 'pillars_lit' });
      return { action: 'light_pillars_oil', detail: 'Lit Hall of Pillars oil troughs' };
    }
    if (!m.sunBeamHitsSeal) {
      const mirrorCoords: ReadonlyArray<readonly [number, number]> = [
        [1.4, -32.037],
        [-1.267, -37.696],
        [1.4, -38.082],
        [0, -51.5],
      ];
      const nearFarDoor = dist2d(0, -52.2) < 3.5;
      const nearMirrorIdx = mirrorCoords.findIndex(([mx, mz]) => dist2d(mx, mz) < 3.5);
      if (nearFarDoor || nearMirrorIdx >= 0) {
        if (nearMirrorIdx >= 0 && nearMirrorIdx < 3 && !m.mirrorsAligned[nearMirrorIdx]) {
          m.mirrorsAligned[nearMirrorIdx] = true;
          if (!m.mirrorsAligned.every(Boolean)) {
            return { action: 'align_mirror', detail: `Aligned mirror ${nearMirrorIdx + 1} of 4` };
          }
        }
        sim.performAction({ kind: 'action', action: 'align_four_mirrors', targetStateId: 'pillars_mirrors_aligned' });
        return { action: 'align_four_mirrors', detail: 'Aligned mirrors — sun beam opens far door' };
      }
    }
  }

  // 6. Area 5 (Blade Bridge): oil basin & pull chain
  if (s.areaId === '5') {
    if (!m.bridgeOilBasinLit && s.tools.inventory.torch.lit && dist2d(-1.75, -55.2) < 3.5) {
      sim.performAction({ kind: 'action', action: 'light_bridge_oil', targetStateId: 'bridge_lit' });
      return { action: 'light_bridge_oil', detail: 'Lit blade bridge oil basin' };
    }
    if (!m.bridgeChainPulled && dist2d(1.8, -55.4) < 3.5) {
      sim.performAction({ kind: 'action', action: 'pull_bridge_chain', targetStateId: 'bridge_extended' });
      return { action: 'pull_bridge_chain', detail: 'Pulled blade bridge chain' };
    }
  }

  // 7. Area 6 (Key Room): jam gears with pry bar
  if (s.areaId === '6' && m.keyRoomTrapActive && !m.keyRoomGearsJammed && dist2d(-1.9, -68.8) < 3.5) {
    const ok = sim.performAction({ kind: 'action', action: 'jam_gears', targetStateId: 'keyroom_unlocked' });
    return ok
      ? { action: 'jam_gears', detail: 'Jammed key room gears with pry bar' }
      : { action: 'jam_gears_blocked', detail: 'Missing: prybar' };
  }

  // 8. Area 7 (Gallery): pry-bar hits on giant scorpion and wall torches (SP18)
  if (s.areaId === '7' && m.scorpionEmerged && !m.scorpionDefeated && !m.escapeActive) {
    const scorpionDist = dist2d(m.scorpionPosition[0], m.scorpionPosition[2]);
    if (scorpionDist < 4.2) {
      const torchReach = by ? 2.2 : GALLERY_TORCH_REACH_M;
      const nearTorch = hasCarriedLitTorch(s)
        ? findNearestUnlitGalleryTorch(pos[0], pos[2], m.galleryTorchesLit, torchReach)
        : null;
      const torchCloser = nearTorch !== null && Math.hypot(pos[0] - nearTorch.x, pos[2] - nearTorch.z) < scorpionDist;
      const prybarLoc = s.tools.inventory.prybar.location;
      const hasPrybar = prybarLoc === 'main_hand' || prybarLoc === 'other_hand' || prybarLoc === 'rides_at';
      if (!nearTorch || (hasPrybar && !torchCloser)) {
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
  }
  if (s.areaId === '7' && hasCarriedLitTorch(s)) {
    const reach = by ? 2.2 : GALLERY_TORCH_REACH_M;
    const nearest = findNearestUnlitGalleryTorch(pos[0], pos[2], m.galleryTorchesLit, reach);
    if (nearest) {
      sim.performAction({ kind: 'action', action: 'light_gallery_torches', torchIndices: [nearest.index] });
      return {
        action: 'light_gallery_torch',
        detail: `Lit gallery wall torch (${nearest.side} pillar ${nearest.pillarNumber})`,
      };
    }
  }

  // 9. Area 8 (Burial Chamber): oil channel, sarcophagus unlock, lid slide, mask lift
  if (s.areaId === '8') {
    if (!m.burialOilLit && s.tools.inventory.torch.lit && dist2d(-0.25, -105.375) < 3.2) {
      sim.performAction({ kind: 'action', action: 'light_burial_oil', targetStateId: 'burial_lit' });
      return { action: 'light_burial_oil', detail: 'Lit burial chamber oil channel' };
    }
    const nearSarcophagus = dist2d(0, -109.6) < 3.8 || dist2d(-1.312, -110.5) < 3.5;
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
          return { action: 'lift_mask_waiting', detail: 'Waiting for escape assets before starting collapse' };
        }
        sim.performAction({ kind: 'action', action: 'lift_mask', targetStateId: 'escape_burial_start' });
        s.tools.doorSealMessages = [];
        stepToolSystem(s.tools, 0, pos, n.eyeHeightM, isBright);
        return { action: 'lift_mask', detail: 'Lifted golden burial mask — escape begins' };
      }
    }
  }

  return { action: 'none', detail: 'Nothing within reach' };
}

/** World-space prompts for live E actions in the same style as the camp pickups. */
export function liveInteractionPrompts(state: FullWalkState, eyeHeightM: number, inSession = false): WorldMessagePlacement[] {
  if (inSession) return [];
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

  if (state.areaId === '4') {
    if (!m.pillarsOilLit && state.tools.inventory.torch.lit) add('torch', 'E: Light oil trough', -1.9, -2.5, -29.6);
    if (!m.sunBeamHitsSeal) {
      const coords: ReadonlyArray<readonly [number, number]> = [
        [1.4, -32.037],
        [-1.267, -37.696],
        [1.4, -38.082],
        [0, -51.5],
      ];
      coords.forEach(([mx, mz], i) => {
        if (!m.mirrorsAligned[i]) add('disc', i < 3 ? 'E: Align mirror' : 'E: Align sun beam', mx, -2.0, mz);
      });
    }
  } else if (state.areaId === '4a') {
    if (!m.treasuryChestOpened) {
      add('prybar', 'E: Pry open chest', TREASURY_CHEST_INTERACT_POS[0], -2.5, TREASURY_CHEST_INTERACT_POS[2]);
    } else if (!m.treasuryJewelTaken) {
      add('prybar', 'E: Take gold scorpion jewel', TREASURY_CHEST_INTERACT_POS[0], -2.5, TREASURY_CHEST_INTERACT_POS[2]);
    }
    if (!m.treasuryWallBrushed) {
      const wallX = Math.max(6.25, Math.min(10.95, w.x));
      add('brush', 'E: Brush carved wall', wallX, -2.2, -42.195);
    }
  } else if (state.areaId === '5') {
    if (!m.bridgeOilBasinLit && state.tools.inventory.torch.lit) add('torch', 'E: Light oil basin', -1.75, -2.5, -55.2);
    if (!m.bridgeChainPulled) add('prybar', 'E: Pull bridge chain', 1.8, -2.0, -55.4);
  } else if (state.areaId === '6') {
    if (m.keyRoomTrapActive && !m.keyRoomGearsJammed) add('prybar', 'E: Jam gears with pry bar', -1.9, -2.0, -68.8);
  } else if (state.areaId === '7') {
    if (m.scorpionEmerged && !m.scorpionDefeated && !m.escapeActive) {
      add('prybar', 'E: Strike scorpion', m.scorpionPosition[0], -2.0, m.scorpionPosition[2]);
    }
    if (hasCarriedLitTorch(state)) {
      const nearest = findNearestUnlitGalleryTorch(w.x, w.z, m.galleryTorchesLit, GALLERY_TORCH_REACH_M);
      if (nearest) add('torch', 'E: Light wall torch', nearest.x, nearest.firePoint[1], nearest.z);
    }
  } else if (state.areaId === '8') {
    if (!m.burialOilLit && state.tools.inventory.torch.lit) add('torch', 'E: Light oil channel', -0.25, -2.5, -105.375);
    if (!m.sarcophagusUnlocked) add('key', 'E: Unlock sarcophagus', 0, -2.0, -108.5);
    else if (m.sarcophagusLidOpenProgress === 0) add('prybar', 'E: Push sarcophagus lid', -1.312, -2.0, -110.25);
    else if (m.sarcophagusLidOpenProgress >= 0.85 && !m.maskLifted) add('mask', 'E: Lift golden mask', -1.312, -2.0, -111.0);
  }
  return out;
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
  const held = by
    ? ALL_TOOL_IDS.find((id) => inv[id].location === (by.hand === 'main' ? 'main_hand' : 'other_hand'))
    : ALL_TOOL_IDS.find((id) => inv[id].location === 'main_hand') ??
      ALL_TOOL_IDS.find((id) => inv[id].location === 'other_hand');
  const mapDrop = dropCampMap(s.mechanisms, s.walker, colliders, {
    bridgeSwingProgress: s.mechanisms.bridgeSwingProgress,
    segmentsBroken: s.mechanisms.escapeActive ? s.mechanisms.escapeBridgeSegmentsBroken : 0,
  }, by);
  if (mapDrop) return mapDrop;
  if (!held) return { action: 'none', detail: 'No tool held' };

  let result = { action: 'drop', detail: `Dropped ${held}` };
  const mech = s.mechanisms;
  const overShaft = (x: number, z: number): boolean =>
    fallsIntoBridgeShaft(x, z, mech.bridgeSwingProgress, mech.escapeActive ? mech.escapeBridgeSegmentsBroken : 0);
  if (!by) {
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
    const atRide = Math.hypot(s.walker.x - at[0], s.walker.y + RIDE_HEIGHT_M - at[1], s.walker.z - at[2]) < HAND_REACH_M;
    const bodyRadius = n.bodyWidthM * 0.5;
    // Is the hand inside a solid at the hand's own height (a wall, a slab, a shut crate)? The walker's own
    // collision test, in a band no taller than the hand: a point inside a solid is pushed further than the body's radius.
    // The camp's cans are left out of this test (Ruling 538mq, kept by Ruling 538ne): a hand opened in them or
    // over them is not out of reach; the thing rests on the ground beside them, below.
    const stand = resolveHorizontalCollision(at[0], at[1] - 0.15, at[2], bodyRadius, 0.15, colliders.filter((c) => !isCampCans(c)));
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
      // Ruling 538mq: a hand opened over the camp's cans; the thing rests on the ground beside them.
      const [restX, restZ] = restClearOfCans(at[0], at[2], floorHeightAt(at[0], at[2]), n, colliders);
      dropTool(s.tools, held, [restX, floorHeightAt(restX, restZ) + 0.08, restZ]);
    }
  }
  stepToolSystem(s.tools, 0, walkerPos, n.eyeHeightM, isBrightArea(s.areaId));
  return result;
}
