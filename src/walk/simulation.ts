// Full headless deterministic walk simulation across the entire route from Area 1 (dig camp)
// to Area 9 (stars outside), complementing src/walk/state.ts without altering any existing API.
// Covers all areas (1..9 including 4a treasury), all mechanisms from the Phase 1 state table,
// all 12 set-back obstacles from config/showcase.json danger.causes, and all tool/message rules.
// Zero wall clock, zero Math.random, zero drawing required.

import {
  WALK_STATE_TABLE,
  allSetBacks,
  checkTransitionTools,
  stateNodeMap,
  type HandSlot,
  type ToolId,
  type Vec3,
  type WalkSetBack,
  type WalkStateNode,
} from './state-table';
import { KEYROOM_GEAR_RECESS } from '../world/keyroom/spec';
import { RAMP_AREA_ID, RAMP_SMALL_CREATURE_LIGHT } from '../world/ramp/spec';
import {
  createToolSystemState,
  cloneToolSystemState,
  dropTool,
  embedSunDiscInDoorSlab,
  evaluateDoorSealGate,
  holsterTool,
  lightWalkerTorch,
  markToolUnreachable,
  pickUpTool,
  placeTorchInHolder,
  restoreToolsAfterSetBack,
  stepToolSystem,
  takeTorchFromHolder,
  type DoorSealCheck,
  type ToolSystemState,
  type WorldMessagePlacement,
  ALL_TOOL_IDS,
} from '../hands/tools';
import {
  CEILING_SPIKE_REST_HEIGHT_M,
  ESCAPE_BRIDGE_STALL_FALL_S,
  ESCAPE_CEILING_CHUNKS,
  createInitialMechanismState,
  cloneMechanismState,
  findFallingPieceWalkerHits,
  resetEscapeRoomAfterSetBack,
  resetKeyRoomAfterCeilingSetBack,
  resetScorpionAfterSetBack,
  stepMechanisms,
  type EscapeRoomId,
  type MechanismState,
  escapeRoomAtZ,
} from '../scenes/mechanisms';
import { carriedTorchLight, stepSmallScorpions } from '../world/smallLife/scatter';
import { areaIdAtPosition, floorHeightAt, KEY_ROOM_SLABS, keyRoomSide, keyRoomSlabDropProgress, keyRoomSlabStopsWalker } from '../scenes/colliders';
import { ESCAPE_DOORWAY_HEAP } from '../world/escape/spec';

// Scripted steps still own their position and heading. Live controls report a displacement
// that the collider has already applied; it must not move the walker or turn their head again.
type TickMovement =
  | { resolved?: false; dx: number; dz: number; running: boolean; speedScale: number; movingTowardExit: boolean }
  | { resolved: true; dx: number; dz: number; running: boolean };
const LIVE_MOTION_EPS_M = 1e-8;

export interface WalkEvent {
  tick: number;
  type: 'state' | 'mechanism' | 'tool' | 'setback' | 'gate_blocked' | 'gate_opened' | 'prybar_stone_strike';
  cue?: string;
  detail: string;
  position?: Vec3;
}

export interface SetBackRecord {
  id: string;
  cause: string;
  unit: string;
  cue: string;
  returnCue: string;
  fromStateId: string;
  returnStateId: string;
  setBackPosition: Vec3;
  tick: number;
}

export interface FullWalkState {
  tick: number;
  seed: number;
  tickHz: number;
  elapsedSeconds: number;
  stateId: string;
  areaId: string;
  unit: string;
  visitedAreas: string[];
  visitedStates: string[];
  walker: {
    x: number;
    y: number;
    z: number;
    yaw: number;
    pitch: number;
    eyeY: number;
    moving: boolean;
    running: boolean;
    speedScale: number;
    movingTowardExit: boolean;
    /** Count of tracked-hands arm-swing steps taken (Ruling 538rh / 494ra); drives per-step audio feedback. */
    handSwingSteps?: number;
  };
  tools: ToolSystemState;
  mechanisms: MechanismState;
  danger: {
    healthBar: false;
    gameOver: false;
    flashRemainingSeconds: number;
    lastSetBack: SetBackRecord | null;
    setBackCount: number;
    fallingPieceHits: Array<{ tick: number; pieceId: string; walkerPos: Vec3 }>;
  };
  lastDoorSealCheck: (DoorSealCheck & { worldMessages: WorldMessagePlacement[] }) | null;
  events: WalkEvent[];
}

export type WalkActionKind =
  | 'read_map'
  | 'take_tool'
  | 'drop_tool'
  | 'holster_tool'
  | 'mark_unreachable'
  | 'place_torch_holder'
  | 'take_torch_holder'
  | 'light_torch'
  | 'brush_door_seal'
  | 'fit_and_turn_sun_disc'
  | 'light_ramp_brazier'
  | 'press_dart_stone_prybar'
  | 'step_on_dart_stone'
  | 'light_ramp_torches'
  | 'light_pillars_oil'
  | 'align_four_mirrors'
  | 'pry_treasury_chest'
  | 'take_treasury_jewel'
  | 'brush_treasury_wall'
  | 'light_bridge_oil'
  | 'pull_bridge_chain'
  | 'collide_blade'
  | 'fall_from_bridge'
  | 'light_keyroom_torches'
  | 'take_key'
  | 'jam_gears'
  | 'pull_prybar_from_gears'
  | 'light_gallery_torches'
  | 'strike_scorpion'
  | 'take_scorpion_hit'
  | 'light_burial_oil'
  | 'unlock_sarcophagus'
  | 'push_sarcophagus_lid'
  | 'lift_mask'
  | 'transition_state';

export interface WalkScriptCommand {
  kind: 'move_to' | 'wait' | 'action' | 'stall_in_escape' | 'turn_back_in_escape';
  /** Target position for move_to */
  to?: Vec3;
  run?: boolean;
  speedScale?: number;
  /** Duration in seconds for wait / stall_in_escape / turn_back_in_escape */
  seconds?: number;
  /** Optional target stateId to record when move_to finishes or action runs */
  targetStateId?: string;
  /** Action details */
  action?: WalkActionKind;
  toolId?: ToolId;
  hand?: HandSlot;
  holderId?: string;
  dropPos?: Vec3;
  /** Optional override for gallery torch indices */
  torchIndices?: number[];
}

export interface WalkRunSummary {
  startStateId: string;
  endStateId: string;
  finished: boolean;
  totalTicks: number;
  durationSeconds: number;
  durationMinutes: number;
  visitedAreas: string[];
  setBacks: SetBackRecord[];
}

const STATE_NODES = stateNodeMap(WALK_STATE_TABLE);
const SETBACKS_BY_ID = new Map<string, WalkSetBack>(
  allSetBacks(WALK_STATE_TABLE).map((sb) => [sb.id, sb]),
);

const ESCAPE_ROOM_SETBACK_ID: Record<Exclude<EscapeRoomId, 'outside'>, string> = {
  burial: 'sb_escape_burial',
  gallery: 'sb_escape_gallery',
  keyroom: 'sb_escape_keyroom',
  bridge: 'sb_escape_bridge_sand',
  pillars: 'sb_escape_pillars',
  ramp: 'sb_escape_ramp',
};

/** Only resolves an already established strike; it does not aim, schedule or advance time. */
export function resolveScorpionStrike(s: FullWalkState): 'blocked' | 'inactive' | 'hit' | 'defeated' {
  const required = checkTransitionTools('gallery_scorpion_fight', 'defeat_scorpion', s.tools.inventory, false);
  if (!required.allowed) {
    s.events.push({tick: s.tick, type: 'gate_blocked', detail: `strike_scorpion blocked: missing [${required.missingTools.join(', ')}]`});
    return 'blocked';
  }
  const m = s.mechanisms;
  if (!m.scorpionEmerged || m.scorpionDefeated) return 'inactive';
  m.scorpionHitsTaken += 1;
  m.scorpionDefeated = m.scorpionHitsTaken >= m.scorpionHitsRequired;
  if (!m.scorpionDefeated) {
    m.scorpionStrikeCooldownS = Math.max(m.scorpionStrikeCooldownS, 1.1);
  }
  return m.scorpionDefeated ? 'defeated' : 'hit';
}

/** The fallen tomb front is solid from this much of its fall on (the same number the heap's collider is switched on by). */
export const TOMB_FRONT_HEAP_SOLID_FROM = 0.85;

/**
 * Whole-walk row G6: does a thing on the ground at (x, z) lie where a walker out in the court cannot get to it,
 * now that the tomb front has fallen? Either under the heap of boulders where the door was (its box on the floor
 * plan, world/layout.json area 9) or in the tomb behind it. A thing beside the heap, out in the court, can be had.
 */
export function thingIsBehindFallenFront(
  escapeActive: boolean,
  collapseProgress: number,
  x: number,
  z: number,
  walkerZ: number,
): boolean {
  if (!escapeActive || collapseProgress < TOMB_FRONT_HEAP_SOLID_FROM) return false;
  const [cx, , cz] = ESCAPE_DOORWAY_HEAP.centre;
  const [sx, , sz] = ESCAPE_DOORWAY_HEAP.size;
  const heapMinZ = cz - sz / 2;
  const heapMaxZ = cz + sz / 2;
  if (walkerZ <= heapMaxZ) return false; // the front never shuts the walker in; were he inside, the thing is with him
  if (z < heapMinZ) return true; // in the tomb, behind the heap
  return z <= heapMaxZ && Math.abs(x - cx) <= sx / 2; // under the heap itself
}

export class WalkSimulation {
  state: FullWalkState;
  private readonly tickHz: number;
  private readonly dt: number;
  private readonly walkSpeedMps: number;
  private readonly runSpeedMps: number;
  private readonly eyeHeightM: number;
  private readonly bodyRadiusM: number;
  private readonly flashSeconds: number;
  onTick?: (state: FullWalkState) => void;

  constructor(seed = 1922, tickHz = 60) {
    this.tickHz = tickHz;
    this.dt = 1 / this.tickHz;
    this.walkSpeedMps = WALK_STATE_TABLE.timing.walkSpeedMps;
    this.runSpeedMps = WALK_STATE_TABLE.timing.runSpeedMps;
    this.eyeHeightM = WALK_STATE_TABLE.timing.eyeHeightM;
    this.bodyRadiusM = 0.2; // walk.bodyWidthM (0.4 m) / 2
    this.flashSeconds = WALK_STATE_TABLE.timing.flashSeconds;

    const startNode = STATE_NODES.get(WALK_STATE_TABLE.startStateId)!;
    const [sx, sy, sz] = startNode.position;

    this.state = {
      tick: 0,
      seed,
      tickHz: this.tickHz,
      elapsedSeconds: 0,
      stateId: startNode.id,
      areaId: startNode.areaId,
      unit: startNode.unit,
      visitedAreas: [startNode.areaId],
      visitedStates: [startNode.id],
      walker: {
        x: sx,
        y: sy,
        z: sz,
        yaw: 0,
        pitch: 0,
        eyeY: sy + this.eyeHeightM,
        moving: false,
        running: false,
        speedScale: 1,
        movingTowardExit: false,
      },
      tools: createToolSystemState(),
      mechanisms: createInitialMechanismState(seed),
      danger: {
        healthBar: false,
        gameOver: false,
        flashRemainingSeconds: 0,
        lastSetBack: null,
        setBackCount: 0,
        fallingPieceHits: [],
      },
      lastDoorSealCheck: null,
      events: [],
    };

    // Populate initial start messages at tick 0
    stepToolSystem(this.state.tools, 0, [sx, sy, sz], this.eyeHeightM, true);
  }

  /** Record a scripted leg's target state node when a move_to command completes. */
  recordTargetState(targetStateId?: string, areaId?: string): void {
    if (!targetStateId) return;
    const node = STATE_NODES.get(targetStateId);
    if (node) this.recordAreaAndState(node, areaId);
  }

  private recordAreaAndState(node: WalkStateNode, areaId = node.areaId): void {
    this.state.stateId = node.id;
    this.state.areaId = areaId;
    this.state.unit = node.unit;
    if (!this.state.visitedAreas.includes(areaId)) {
      this.state.visitedAreas.push(areaId);
    }
    if (this.state.visitedStates[this.state.visitedStates.length - 1] !== node.id) {
      this.state.visitedStates.push(node.id);
    }
    this.state.events.push({
      tick: this.state.tick,
      type: 'state',
      detail: `${node.id} (area ${areaId}: ${node.unit})`,
    });
  }

  private isWalkerOnEscapeBridgeSpan(): boolean {
    if (!this.state.mechanisms.escapeActive) return false;
    const z = this.state.walker.z;
    return z > -63.5 && z < -56.0;
  }

  /**
   * Two of the known places a thing on the ground cannot be reached (kit/02-SUBJECT.md lines 344 and 345;
   * `messages.unreachable`): behind a dropped slab, and under the sand of the escape whatever the depth. Such a
   * thing is marked out of reach here, before the tools' step: it gets no dropped words, words already showing for
   * it go at once (the tools' step lists none for it), and it comes back at its `returnsTo` after
   * `messages.returnSeconds`, with no message.
   */
  private markThingsOutOfReach(): void {
    const s = this.state;
    const m = s.mechanisms;
    const slabDown = KEY_ROOM_SLABS.some((slab) => keyRoomSlabStopsWalker(slab, keyRoomSlabDropProgress(slab, m), this.eyeHeightM));
    if (!slabDown && !m.escapeActive) return;
    const walkerSide = keyRoomSide(s.walker.z);
    for (const id of ALL_TOOL_IDS) {
      if (s.tools.inventory[id].location !== 'ground') continue;
      const [x, y, z] = s.tools.positions[id];
      // Behind a dropped slab: the thing lies on the other side of a slab that stops the walker, or inside the slab.
      if (slabDown) {
        const side = keyRoomSide(z);
        const between = KEY_ROOM_SLABS.some((slab) =>
          keyRoomSlabStopsWalker(slab, keyRoomSlabDropProgress(slab, m), this.eyeHeightM) &&
          (side === -1 || (slab.z - z) * (slab.z - s.walker.z) < 0));
        if (between && (side === -1 || side !== walkerSide)) {
          markToolUnreachable(s.tools, id);
          continue;
        }
      }
      // Under the rising sand of the escape, whatever the depth (line 345).
      if (m.escapeActive) {
        const room = escapeRoomAtZ(z);
        if (room !== 'outside' && y < floorHeightAt(x, z) + m.escapeSandLevelM[room]) {
          markToolUnreachable(s.tools, id);
          continue;
        }
      }
      // Inside after the tomb front falls: under the heap of boulders where the door was, or in the tomb behind it,
      // with the walker out in the court (whole-walk row G6).
      if (thingIsBehindFallenFront(m.escapeActive, m.escapeTombFrontCollapseProgress, x, z, s.walker.z)) {
        markToolUnreachable(s.tools, id);
      }
    }
  }

  /** Step one deterministic fixed tick. Returns true if a set-back triggered on this tick. */
  stepOneTick(moveStep?: TickMovement): boolean {
    const s = this.state;
    const m = s.mechanisms;

    // Advance flash timer
    if (s.danger.flashRemainingSeconds > 0) {
      s.danger.flashRemainingSeconds = Math.max(0, s.danger.flashRemainingSeconds - this.dt);
    }

    // Apply movement
    if (moveStep?.resolved === true) {
      const moving = Math.hypot(moveStep.dx, moveStep.dz) > LIVE_MOTION_EPS_M;
      s.walker.moving = moving;
      s.walker.running = moving && moveStep.running;
      s.walker.speedScale = 1;
      s.walker.movingTowardExit = moveStep.dz > LIVE_MOTION_EPS_M;
    } else if (moveStep && (moveStep.dx !== 0 || moveStep.dz !== 0)) {
      s.walker.x += moveStep.dx;
      s.walker.z += moveStep.dz;
      s.walker.y = floorHeightAt(s.walker.x, s.walker.z);
      s.walker.eyeY = s.walker.y + this.eyeHeightM;
      s.walker.yaw = Math.atan2(-moveStep.dx, -moveStep.dz);
      s.walker.moving = true;
      s.walker.running = moveStep.running;
      s.walker.speedScale = moveStep.speedScale;
      s.walker.movingTowardExit = moveStep.movingTowardExit;
    } else {
      s.walker.moving = false;
      s.walker.running = false;
      s.walker.movingTowardExit = false;
    }

    s.tick += 1;
    s.elapsedSeconds = s.tick / this.tickHz;

    const walkerPos: Vec3 = [s.walker.x, s.walker.y, s.walker.z];
    const onBridgeSpan = this.isWalkerOnEscapeBridgeSpan();

    // Advance mechanisms
    stepMechanisms(m, this.dt, s.elapsedSeconds, walkerPos, s.walker.movingTowardExit, onBridgeSpan);

    // Area 4a (Treasury): small scorpions and scarabs scatter when the walker brings torchlight into the room.
    if (s.areaId === '4a' && !m.treasurySmallCreaturesScattered && s.tools.inventory.torch.lit) {
      m.treasurySmallCreaturesScattered = true;
    }

    // Area 6 (Key Room): its small scorpions scatter when the walker carries a lit torch into the room.
    if (!m.keyRoomSmallCreaturesScattered && keyRoomSide(s.walker.z) === 1) {
      const torch = s.tools.inventory.torch;
      if (torch.lit && (torch.location === 'main_hand' || torch.location === 'other_hand')) {
        m.keyRoomSmallCreaturesScattered = true;
        m.keyRoomSmallCreaturesScatteredAtS = s.elapsedSeconds;
      }
    }

    // Area 3 (Entry Ramp): after a foot fired the darts, the trap is ready again once its wait has run
    // (state table, sb_ramp_dart). The stone comes up, and the darts are gone from the far wall.
    if (m.rampTrapRearmAtS !== null && s.elapsedSeconds >= m.rampTrapRearmAtS) {
      m.dartStonePressed = false;
      m.dartsFired = false;
      m.rampDartsFiredAtS = null;
      m.rampTrapRearmAtS = null;
    }

    // Area 3 (Entry Ramp): its own small scorpions run when a lit torch's light reaches them, wherever the torch is.
    if (s.areaId === RAMP_AREA_ID && !m.rampSmallCreaturesScattered && s.tools.inventory.torch.lit) {
      const torchAt = s.tools.positions.torch;
      const [lx, lz] = RAMP_SMALL_CREATURE_LIGHT.centre;
      if (Math.hypot(torchAt[0] - lx, torchAt[2] - lz) <= RAMP_SMALL_CREATURE_LIGHT.reachM) {
        m.rampSmallCreaturesScattered = true;
      }
    }

    // Areas 4 and 5 (Hall of Pillars, Blade Bridge): small scorpions run from the walker's burning torch.
    stepSmallScorpions(m, carriedTorchLight(s.tools.inventory.torch, s.areaId, s.walker.x, s.walker.z));

    // Area 7 (Gallery of Kings): small scorpions scatter away from the aisle when torchlight reaches the hall.
    if (
      s.areaId === '7' &&
      !m.gallerySmallScorpionsScattered &&
      (s.tools.inventory.torch.lit || m.galleryTorchesLit.some(Boolean))
    ) {
      m.gallerySmallScorpionsScattered = true;
    }

    // Area 8 (Burial Chamber): Point 17 scarabs scatter when torchlight or oil firelight reaches the chamber.
    if (!m.burialSmallCreaturesScattered) {
      const torch = s.tools.inventory.torch;
      const torchHeld = torch.location === 'main_hand' || torch.location === 'other_hand';
      const torchNearBurial =
        torch.lit &&
        ((s.areaId === '8' && torchHeld) ||
          (s.areaId === '7' && torchHeld && Math.abs(s.walker.x) <= 1.25 && s.walker.z <= -103.5) ||
          s.tools.positions.torch[2] <= -104.5);
      if (m.burialOilLit || torchNearBurial) {
        m.burialSmallCreaturesScattered = true;
        m.burialSmallCreaturesScatteredAtS = s.elapsedSeconds;
      }
    }
    // Route nodes describe the logical escape (area 9). Actual live room tracking,
    // including on retreat, stays with the collision-resolved walker in rooms 7/8.
    if (moveStep?.resolved && s.walker.movingTowardExit && m.escapeActive &&
        s.areaId === '8' && !s.visitedStates.includes('escape_burial_run')) {
      const node = STATE_NODES.get('escape_burial_run')!;
      const previousZ = s.walker.z - moveStep.dz;
      if (previousZ < node.position[2] && s.walker.z >= node.position[2]) {
        this.recordAreaAndState(node, s.areaId);
      }
    }
    if (moveStep?.resolved && s.walker.movingTowardExit && m.escapeActive &&
        m.escapeFurthestRoom === 'gallery' && s.areaId === '7') {
      const previousZ = s.walker.z - moveStep.dz;
      for (const id of ['escape_gallery_start', 'escape_gallery_run']) {
        const node = STATE_NODES.get(id)!;
        if (previousZ < node.position[2] && s.walker.z >= node.position[2] &&
            !s.visitedStates.includes(id)) {
          this.recordAreaAndState(node, s.areaId);
        }
      }
    }

    // Advance tool timers & floating messages
    const isBrightOutside = s.areaId === '1' || s.areaId === '2';
    this.markThingsOutOfReach();
    stepToolSystem(s.tools, this.dt, walkerPos, this.eyeHeightM, isBrightOutside);

    // Check continuous danger triggers:
    // 1. Key room spiked ceiling reaches walker's eyes (spike tips start at 2.4 m above floor)
    if (m.keyRoomTrapActive && !m.keyRoomGearsJammed) {
      const spikeHeightAboveFloor = CEILING_SPIKE_REST_HEIGHT_M - m.keyRoomCeilingDropM;
      if (spikeHeightAboveFloor <= this.eyeHeightM) {
        this.triggerSetBack('sb_keyroom_ceiling');
        return true;
      }
    }

    // 2. Escape falling-piece vs walker-cylinder clearance check (r = walk.bodyWidthM / 2 = 0.2 m)
    if (m.escapeActive) {
      const pieceHits = findFallingPieceWalkerHits(
        [s.walker.x, s.walker.y, s.walker.z],
        this.bodyRadiusM,
        m,
      );
      for (const pieceId of pieceHits) {
        s.danger.fallingPieceHits.push({
          tick: s.tick,
          pieceId,
          walkerPos: [s.walker.x, s.walker.y, s.walker.z],
        });
      }
      if (pieceHits.some((id) => id.startsWith('column_'))) {
        const sbId =
          m.escapeFurthestRoom !== 'outside'
            ? ESCAPE_ROOM_SETBACK_ID[m.escapeFurthestRoom]
            : 'sb_escape_pillars';
        this.triggerSetBack(sbId);
        return true;
      }
      const hitChunkId = pieceHits.find((id) => id.startsWith('chunk_'));
      if (hitChunkId) {
        const chunkSpec = ESCAPE_CEILING_CHUNKS.find((c) => c.id === hitChunkId);
        const sbRoom =
          m.escapeFurthestRoom !== 'outside'
            ? m.escapeFurthestRoom
            : (chunkSpec?.room ?? 'ramp');
        this.triggerSetBack(ESCAPE_ROOM_SETBACK_ID[sbRoom]);
        return true;
      }
    }

    // 3. Escape bridge span breaking away under walker who stops or turns back,
    //    or walker stepping off near ledge into shaft after span has broken away.
    if (
      m.escapeActive &&
      onBridgeSpan &&
      (m.escapeBridgeStallS >= ESCAPE_BRIDGE_STALL_FALL_S || m.escapeBridgeSegmentsBroken >= 5)
    ) {
      const sbId =
        m.escapeFurthestRoom === 'bridge'
          ? 'sb_escape_bridge_fall'
          : m.escapeFurthestRoom !== 'outside'
            ? ESCAPE_ROOM_SETBACK_ID[m.escapeFurthestRoom]
            : 'sb_escape_bridge_fall';
      this.triggerSetBack(sbId);
      return true;
    }

    // 4. Escape rising sand reaches walker's eyes in the room where the walker stands.
    //    Sand of a room behind escapeFurthestRoom does not catch a walker standing at or beyond
    //    their set-back point; if they turn back past that point, it catches them and sets them
    //    back to escapeFurthestRoom's point (kit/02-SUBJECT.md, How danger works).
    const walkerRoom = escapeRoomAtZ(s.walker.z);
    if (
      m.escapeActive &&
      m.escapeFurthestRoom !== 'outside' &&
      walkerRoom !== 'outside' &&
      !onBridgeSpan
    ) {
      if (m.escapeSandLevelM[walkerRoom] >= this.eyeHeightM) {
        this.triggerSetBack(ESCAPE_ROOM_SETBACK_ID[m.escapeFurthestRoom]);
        return true;
      }
    }

    this.onTick?.(s);
    return false;
  }

  /** Trigger a configured set-back by its ID in src/walk/state-table.json. */
  triggerSetBack(setBackId: string): SetBackRecord {
    const sb = SETBACKS_BY_ID.get(setBackId);
    if (!sb) throw new Error(`Unknown set-back id: ${setBackId}`);
    const returnNode = STATE_NODES.get(sb.returnStateId);
    if (!returnNode) throw new Error(`Unknown return state id: ${sb.returnStateId}`);

    const s = this.state;
    const m = s.mechanisms;
    const [rx, ry, rz] = sb.setBackPosition;

    // 1. Flash screen for danger.flashSeconds
    s.danger.flashRemainingSeconds = sb.flashSeconds;

    // 2. Move walker to exact configured set-back position
    s.walker.x = rx;
    s.walker.y = ry;
    s.walker.z = rz;
    s.walker.eyeY = ry + this.eyeHeightM;
    if (setBackId.startsWith('sb_escape_')) {
      // Order 206: every escape set-back returns the walker facing the way out (+z).
      s.walker.yaw = Math.PI;
      s.walker.pitch = 0;
    }
    s.walker.moving = false;
    s.walker.running = false;
    s.walker.movingTowardExit = false;

    // 3. Reset obstacle per kit/02-SUBJECT.md, How danger works
    const prybarWedged = s.tools.inventory.prybar.location === 'gear_recess';
    if (setBackId === 'sb_keyroom_ceiling') {
      resetKeyRoomAfterCeilingSetBack(m);
      restoreToolsAfterSetBack(s.tools, { inEscape: false, keyRoomReset: true, walkerPos: [rx, ry, rz] });
    } else if (setBackId === 'sb_gallery_scorpion') {
      resetScorpionAfterSetBack(m);
      restoreToolsAfterSetBack(s.tools, { inEscape: false, walkerPos: [rx, ry, rz] });
    } else if (m.escapeActive && m.escapeFurthestRoom !== 'outside') {
      resetEscapeRoomAfterSetBack(m, m.escapeFurthestRoom);
      restoreToolsAfterSetBack(s.tools, { inEscape: true, walkerPos: [rx, ry, rz] });
    } else {
      restoreToolsAfterSetBack(s.tools, { inEscape: false, walkerPos: [rx, ry, rz] });
    }
    if (prybarWedged && setBackId !== 'sb_keyroom_ceiling') {
      s.tools.inventory.prybar.location = 'gear_recess';
      s.tools.positions.prybar = [KEYROOM_GEAR_RECESS.largeGearCenter[0] + 0.14, KEYROOM_GEAR_RECESS.largeGearCenter[1] - 0.04, KEYROOM_GEAR_RECESS.largeGearCenter[2]];
    }

    this.recordAreaAndState(returnNode);

    const record: SetBackRecord = {
      id: sb.id,
      cause: sb.cause,
      unit: sb.unit,
      cue: sb.cue,
      returnCue: sb.returnCue,
      fromStateId: sb.fromStateId,
      returnStateId: sb.returnStateId,
      setBackPosition: [rx, ry, rz],
      tick: s.tick,
    };
    s.danger.lastSetBack = record;
    s.danger.setBackCount += 1;
    s.events.push({
      tick: s.tick,
      type: 'setback',
      cue: sb.cue,
      detail: `${sb.id}: ${sb.cause} -> ${sb.returnStateId} @ [${rx}, ${ry}, ${rz}] (returnCue ${sb.returnCue})`,
    });

    return record;
  }

  /** Walk or run deterministically to target position `to`. Stops early if a set-back fires. */
  moveTo(
    to: Vec3,
    opts: { run?: boolean; speedScale?: number; targetStateId?: string } = {},
  ): { reached: boolean; setBackTriggered: boolean } {
    const run = Boolean(opts.run);
    const speedScale = opts.speedScale ?? 1;
    const baseSpeed = (run ? this.runSpeedMps : this.walkSpeedMps) * speedScale;
    const stepDist = baseSpeed * this.dt;

    const maxTicks = 60 * 60 * 5; // 5 min safety cap per single leg
    for (let i = 0; i < maxTicks; i++) {
      const dx = to[0] - this.state.walker.x;
      const dz = to[2] - this.state.walker.z;
      const dist = Math.hypot(dx, dz);
      if (dist <= stepDist) {
        const towardExit = dz > 0 || (Math.abs(dz) < 1e-6 && this.state.mechanisms.escapeActive);
        const sb = this.stepOneTick({
          dx,
          dz,
          running: run,
          speedScale,
          movingTowardExit: towardExit,
        });
        if (sb) return { reached: false, setBackTriggered: true };
        // Snap exact Y to target if provided on floor
        this.state.walker.x = to[0];
        this.state.walker.y = to[1];
        this.state.walker.z = to[2];
        this.state.walker.eyeY = to[1] + this.eyeHeightM;
        if (opts.targetStateId) {
          const node = STATE_NODES.get(opts.targetStateId);
          if (node) this.recordAreaAndState(node);
        }
        return { reached: true, setBackTriggered: false };
      }
      const nx = (dx / dist) * stepDist;
      const nz = (dz / dist) * stepDist;
      const sb = this.stepOneTick({
        dx: nx,
        dz: nz,
        running: run,
        speedScale,
        movingTowardExit: nz > 0,
      });
      if (sb) return { reached: false, setBackTriggered: true };
    }
    return { reached: false, setBackTriggered: false };
  }

  /** Wait in place for `seconds` deterministic ticks. Stops early if a set-back fires. */
  waitSeconds(seconds: number): { setBackTriggered: boolean } {
    const ticks = Math.max(1, Math.round(seconds * this.tickHz));
    for (let i = 0; i < ticks; i++) {
      if (this.stepOneTick()) return { setBackTriggered: true };
    }
    return { setBackTriggered: false };
  }

  /** Execute a single scripted action at the current position. */
  performAction(cmd: WalkScriptCommand): boolean {
    const s = this.state;
    const m = s.mechanisms;
    const pos: Vec3 = [s.walker.x, s.walker.y, s.walker.z];

    switch (cmd.action) {
      case 'read_map':
        m.campMapRead = true;
        break;
      case 'take_tool':
        if (cmd.toolId) pickUpTool(s.tools, cmd.toolId);
        break;
      case 'drop_tool':
        if (cmd.toolId) dropTool(s.tools, cmd.toolId, cmd.dropPos ?? pos);
        break;
      case 'holster_tool':
        if (cmd.toolId) holsterTool(s.tools, cmd.toolId);
        break;
      case 'mark_unreachable':
        if (cmd.toolId) markToolUnreachable(s.tools, cmd.toolId, cmd.dropPos);
        break;
      case 'place_torch_holder':
        if (cmd.holderId) placeTorchInHolder(s.tools, cmd.holderId);
        break;
      case 'take_torch_holder':
        takeTorchFromHolder(s.tools);
        break;
      case 'light_torch':
        lightWalkerTorch(s.tools);
        break;
      case 'brush_door_seal': {
        const req = checkTransitionTools('front_door_seal', 'brush_door_seal', s.tools.inventory, true);
        if (req.allowed) {
          m.doorSealBrushed = true;
        } else {
          // Brush missing -> evaluate gate so dropped brush message is produced
          s.lastDoorSealCheck = evaluateDoorSealGate(s.tools, false, pos, this.eyeHeightM, true);
          s.events.push({
            tick: s.tick,
            type: 'gate_blocked',
            detail: `brush_door_seal blocked: missing [${req.missingTools.join(', ')}]`,
          });
          return false;
        }
        break;
      }
      case 'fit_and_turn_sun_disc': {
        const check = evaluateDoorSealGate(s.tools, m.doorSealBrushed, pos, this.eyeHeightM, true);
        s.lastDoorSealCheck = check;
        if (!check.allowed) {
          s.events.push({
            tick: s.tick,
            type: 'gate_blocked',
            detail: `door seal blocked: missing [${check.missingTools.join(', ')}]`,
          });
          return false;
        }
        m.doorSunDiscFitted = true;
        m.doorSunDiscTurned = true;
        embedSunDiscInDoorSlab(s.tools);
        s.events.push({ tick: s.tick, type: 'gate_opened', detail: 'sun disc turned in door seal' });
        break;
      }
      case 'light_ramp_brazier':
        m.rampBrazierLit = true;
        break;
      case 'press_dart_stone_prybar':
        m.dartStonePressed = true;
        m.dartsFired = true;
        m.rampDartsFiredAtS = s.elapsedSeconds;
        m.rampTrapRearmAtS = null;
        s.events.push({
          tick: s.tick,
          type: 'prybar_stone_strike',
          cue: 'H05',
          detail: 'pry bar struck stone (ramp dart-trap stone)',
          position: [s.walker.x, s.walker.y, s.walker.z],
        });
        break;
      case 'step_on_dart_stone':
        m.dartStonePressed = true;
        m.dartsFired = true;
        m.rampDartsFiredAtS = s.elapsedSeconds;
        this.triggerSetBack('sb_ramp_dart');
        return true;
      case 'light_ramp_torches':
        m.rampWallTorchesLit = [true, true, true];
        break;
      case 'light_pillars_oil':
        m.pillarsOilLit = true;
        break;
      case 'align_four_mirrors':
        m.mirrorsAligned = [true, true, true, true];
        m.sunBeamHitsSeal = true;
        break;
      case 'pry_treasury_chest': {
        const req = checkTransitionTools('treasury_entry', 'pry_treasury_chest', s.tools.inventory, false);
        if (!req.allowed) {
          s.events.push({
            tick: s.tick,
            type: 'gate_blocked',
            detail: `pry_treasury_chest blocked: missing [${req.missingTools.join(', ')}]`,
          });
          return false;
        }
        m.treasuryChestOpened = true;
        m.treasurySmallCreaturesScattered = true;
        break;
      }
      case 'take_treasury_jewel': {
        if (!m.treasuryChestOpened || m.treasuryJewelTaken) {
          return false;
        }
        m.treasuryJewelTaken = true;
        break;
      }
      case 'brush_treasury_wall': {
        const req = checkTransitionTools(
          'treasury_chest_opened',
          'brush_treasury_wall',
          s.tools.inventory,
          false,
        );
        if (!req.allowed) {
          s.events.push({
            tick: s.tick,
            type: 'gate_blocked',
            detail: `brush_treasury_wall blocked: missing [${req.missingTools.join(', ')}]`,
          });
          return false;
        }
        m.treasuryWallBrushed = true;
        break;
      }
      case 'light_bridge_oil':
        // The far bowls light when the gutter fire reaches them (stepMechanisms, 4 s).
        m.bridgeOilBasinLit = true;
        break;
      case 'pull_bridge_chain':
        m.bridgeChainPulled = true;
        break;
      case 'collide_blade':
        this.triggerSetBack('sb_bridge_blade');
        return true;
      case 'fall_from_bridge':
        this.triggerSetBack('sb_bridge_fall');
        return true;
      case 'light_keyroom_torches':
        m.keyRoomWallTorchesLit = [true, true];
        break;
      case 'take_key': {
        m.keyTaken = true;
        m.keyRoomTrapActive = true;
        m.keyRoomDoorsDropped = true;
        const takeHand = cmd.hand ?? (s.tools.inventory.torch.location === 'main_hand' ? 'other' : 'main');
        pickUpTool(s.tools, 'key', takeHand);
        holsterTool(s.tools, 'key'); // Rides in canvas satchel on left hip
        break;
      }
      case 'jam_gears': {
        const req = checkTransitionTools(
          'keyroom_trap_active',
          'jam_gears_with_prybar',
          s.tools.inventory,
          false,
        );
        if (!req.allowed) {
          s.events.push({
            tick: s.tick,
            type: 'gate_blocked',
            detail: `jam_gears blocked: missing [${req.missingTools.join(', ')}]`,
          });
          return false;
        }
        m.keyRoomGearsJammed = true;
        m.keyRoomTrapActive = false;
        m.keyRoomDoorsLockedOpen = true;
        // Ruling 538sf: pry bar stays wedged in the bronze gears until slabs finish lifting and walker pulls it free.
        s.tools.inventory.prybar.location = 'gear_recess';
        s.tools.inventory.prybar.droppedElapsedS = 0;
        s.tools.inventory.prybar.unreachableElapsedS = 0;
        s.tools.inventory.prybar.farReminderShown = false;
        s.tools.positions.prybar = [KEYROOM_GEAR_RECESS.largeGearCenter[0] + 0.14, KEYROOM_GEAR_RECESS.largeGearCenter[1] - 0.04, KEYROOM_GEAR_RECESS.largeGearCenter[2]];
        break;
      }
      case 'pull_prybar_from_gears': {
        if (!m.keyRoomGearsJammed || !m.keyRoomDoorsLockedOpen || m.keyRoomDoorDropProgress > 0 || s.tools.inventory.prybar.location !== 'gear_recess') {
          return false;
        }
        m.keyRoomGearsJammed = false;
        pickUpTool(s.tools, 'prybar', cmd.hand ?? 'main');
        break;
      }
      case 'light_gallery_torches': {
        const indices = cmd.torchIndices ?? [0, 9, 2, 11, 4, 13];
        for (const idx of indices) {
          if (idx >= 0 && idx < m.galleryTorchesLit.length) {
            m.galleryTorchesLit[idx] = true;
          }
        }
        break;
      }
      case 'strike_scorpion': {
        if (resolveScorpionStrike(s) === 'blocked') return false;
        break;
      }
      case 'take_scorpion_hit':
        this.triggerSetBack('sb_gallery_scorpion');
        return true;
      case 'light_burial_oil':
        m.burialOilLit = true;
        break;
      case 'unlock_sarcophagus': {
        const req = checkTransitionTools('burial_lit', 'unlock_sarcophagus', s.tools.inventory, false);
        if (!req.allowed) {
          s.events.push({
            tick: s.tick,
            type: 'gate_blocked',
            detail: `unlock_sarcophagus blocked: missing [${req.missingTools.join(', ')}]`,
          });
          return false;
        }
        m.sarcophagusUnlocked = true;
        break;
      }
      case 'push_sarcophagus_lid':
        m.sarcophagusLidOpenProgress = 0.01;
        break;
      case 'lift_mask':
        m.maskLifted = true;
        m.escapeActive = true;
        m.escapeFurthestRoom = 'burial';
        m.escapeRoomEntrySandM.burial = 0;
        holsterTool(s.tools, 'prybar');
        pickUpTool(s.tools, 'mask', cmd.hand ?? 'main');
        break;
      case 'transition_state':
        break;
      default:
        break;
    }

    if (cmd.targetStateId) {
      const node = STATE_NODES.get(cmd.targetStateId);
      if (node) this.recordAreaAndState(node);
    }
    this.stepOneTick();
    return true;
  }

  /** Run a full list of scripted commands deterministically. */
  runScript(commands: readonly WalkScriptCommand[]): WalkRunSummary {
    const startStateId = this.state.stateId;
    const setBacksBefore = this.state.danger.setBackCount;
    const recordedSetBacks: SetBackRecord[] = [];

    for (const cmd of commands) {
      const before = this.state.danger.setBackCount;
      if (cmd.kind === 'move_to' && cmd.to) {
        this.moveTo(cmd.to, {
          run: cmd.run,
          speedScale: cmd.speedScale,
          targetStateId: cmd.targetStateId,
        });
      } else if (cmd.kind === 'wait') {
        this.waitSeconds(cmd.seconds ?? 1);
      } else if (cmd.kind === 'stall_in_escape') {
        this.waitSeconds(cmd.seconds ?? 25);
      } else if (cmd.kind === 'turn_back_in_escape') {
        // Walk backwards (-z) for given duration until caught by rising sand or breaking bridge
        const backTarget: Vec3 = [
          this.state.walker.x,
          this.state.walker.y,
          this.state.walker.z - 25,
        ];
        const ticks = Math.max(1, Math.round((cmd.seconds ?? 25) * this.tickHz));
        const stepDist = this.walkSpeedMps * this.dt;
        for (let t = 0; t < ticks; t++) {
          const sb = this.stepOneTick({
            dx: 0,
            dz: -stepDist,
            running: false,
            speedScale: 1,
            movingTowardExit: false,
          });
          if (sb) break;
          if (this.state.walker.z <= backTarget[2]) {
            const sb2 = this.stepOneTick();
            if (sb2) break;
          }
        }
      } else if (cmd.kind === 'action') {
        this.performAction(cmd);
      }
      if (this.state.danger.setBackCount > before && this.state.danger.lastSetBack) {
        recordedSetBacks.push(this.state.danger.lastSetBack);
      }
    }

    // Also include any setBacks triggered before if none added
    void setBacksBefore;

    return {
      startStateId,
      endStateId: this.state.stateId,
      finished: this.state.stateId === WALK_STATE_TABLE.endStateId,
      totalTicks: this.state.tick,
      durationSeconds: this.state.elapsedSeconds,
      durationMinutes: this.state.elapsedSeconds / 60,
      visitedAreas: [...this.state.visitedAreas],
      setBacks: recordedSetBacks,
    };
  }

  snapshot(): FullWalkState {
    return {
      ...this.state,
      visitedAreas: [...this.state.visitedAreas],
      visitedStates: [...this.state.visitedStates],
      walker: { ...this.state.walker },
      tools: cloneToolSystemState(this.state.tools),
      mechanisms: cloneMechanismState(this.state.mechanisms),
      danger: {
        ...this.state.danger,
        lastSetBack: this.state.danger.lastSetBack ? { ...this.state.danger.lastSetBack } : null,
      },
      events: this.state.events.map((e) => ({ ...e })),
    };
  }
}

/**
 * Build a complete scripted input sequence from Area 1 (dig camp) to Area 9 (stars outside).
 * Follows the exact path points and stop durations from world/layout.json.
 */
export function buildFullRouteScript(options: {
  includeTreasury?: boolean;
  escapeRun?: boolean;
  escapeSpeedScale?: number;
} = {}): WalkScriptCommand[] {
  const includeTreasury = options.includeTreasury ?? true;
  const escapeRun = options.escapeRun ?? true;
  const escapeSpeedScale = options.escapeSpeedScale ?? 1;

  const cmds: WalkScriptCommand[] = [
    // Area 1: Dig camp
    { kind: 'move_to', to: [24.303, -1.2, 53.293], targetStateId: 'camp_map_read' },
    { kind: 'action', action: 'read_map' },
    { kind: 'wait', seconds: 8 },
    { kind: 'move_to', to: [22.987, -1.2, 54.946] },
    { kind: 'action', action: 'take_tool', toolId: 'torch' },
    { kind: 'wait', seconds: 3 },
    { kind: 'action', action: 'take_tool', toolId: 'prybar' },
    { kind: 'wait', seconds: 3 },
    { kind: 'action', action: 'take_tool', toolId: 'disc' },
    { kind: 'action', action: 'holster_tool', toolId: 'disc', targetStateId: 'camp_tools_taken' },
    { kind: 'wait', seconds: 3 },
    { kind: 'move_to', to: [24.795, -1.2, 52.949] },
    { kind: 'action', action: 'light_torch', targetStateId: 'camp_torch_lit' },
    { kind: 'wait', seconds: 4 },

    // Area 2: Canyon and tomb front
    { kind: 'move_to', to: [4.589, -1.2, 28.553], targetStateId: 'front_canyon_entry' },
    { kind: 'move_to', to: [0, -1.2, 22] },
    { kind: 'move_to', to: [0, -1.2, 10] },
    { kind: 'move_to', to: [0, -1.2, 7] },
    { kind: 'move_to', to: [0, -0.1, 1.1], targetStateId: 'front_door_seal' },
    { kind: 'action', action: 'place_torch_holder', holderId: 'holder_door_seal' },
    { kind: 'action', action: 'holster_tool', toolId: 'prybar' },
    { kind: 'action', action: 'brush_door_seal', targetStateId: 'front_seal_cleared' },
    { kind: 'wait', seconds: 6 },
    { kind: 'action', action: 'fit_and_turn_sun_disc', targetStateId: 'front_door_open' },
    { kind: 'wait', seconds: 13 }, // 5 s turn + 8 s slab grinds down
    { kind: 'action', action: 'take_torch_holder' },
    { kind: 'action', action: 'take_tool', toolId: 'prybar' },

    // Area 3: Entry ramp
    { kind: 'move_to', to: [0, 0, 0], targetStateId: 'ramp_top' },
    { kind: 'move_to', to: [1, -0.62, -4.961] },
    { kind: 'action', action: 'light_ramp_brazier', targetStateId: 'ramp_brazier_lit' },
    { kind: 'wait', seconds: 4 },
    { kind: 'move_to', to: [0.45, -0.819, -6.549], targetStateId: 'ramp_dart_trap' },
    { kind: 'action', action: 'press_dart_stone_prybar' },
    { kind: 'wait', seconds: 6 },
    { kind: 'move_to', to: [-0.9, -0.974, -7.789], targetStateId: 'ramp_past_trap' },
    { kind: 'move_to', to: [-1.5, -1.861, -14.884] },
    { kind: 'wait', seconds: 2 },
    { kind: 'move_to', to: [1.5, -2.481, -19.846] },
    { kind: 'wait', seconds: 2 },
    { kind: 'action', action: 'light_ramp_torches' },

    // Area 4: Hall of pillars
    { kind: 'move_to', to: [0, -3.5, -28], targetStateId: 'pillars_entry' },
    { kind: 'move_to', to: [-1.9, -3.5, -29.6] },
    { kind: 'action', action: 'light_pillars_oil', targetStateId: 'pillars_lit' },
    { kind: 'wait', seconds: 10 },
  ];

  if (includeTreasury) {
    cmds.push(
      { kind: 'move_to', to: [0, -3.5, -39.75] },
      { kind: 'move_to', to: [2.55, -3.5, -39.75] },
      { kind: 'move_to', to: [5.3, -3.5, -39.75], targetStateId: 'treasury_entry' },
      { kind: 'move_to', to: [10, -3.5, -40.162] },
      { kind: 'action', action: 'pry_treasury_chest', targetStateId: 'treasury_chest_opened' },
      { kind: 'wait', seconds: 5 },
      { kind: 'action', action: 'take_treasury_jewel' },
      { kind: 'wait', seconds: 6 - 1 / 60 },
      { kind: 'move_to', to: [7.6, -3.5, -41.45] },
      { kind: 'action', action: 'brush_treasury_wall', targetStateId: 'treasury_wall_cleared' },
      { kind: 'wait', seconds: 6 },
      { kind: 'move_to', to: [5.3, -3.5, -39.75] },
      { kind: 'move_to', to: [0, -3.5, -39.75], targetStateId: 'pillars_lit' },
    );
  }

  cmds.push(
    // Align 4 mirrors and open far door
    { kind: 'move_to', to: [1.4, -3.5, -32.037] },
    { kind: 'wait', seconds: 5 },
    { kind: 'move_to', to: [-1.267, -3.5, -37.696] },
    { kind: 'wait', seconds: 5 },
    { kind: 'move_to', to: [1.4, -3.5, -38.082] },
    { kind: 'wait', seconds: 5 },
    { kind: 'move_to', to: [0, -3.5, -51.5] },
    { kind: 'action', action: 'align_four_mirrors', targetStateId: 'pillars_mirrors_aligned' },
    { kind: 'wait', seconds: 3 },

    // Area 5: Blade bridge
    { kind: 'move_to', to: [0, -3.5, -53] },
    { kind: 'move_to', to: [0, -3.5, -55], targetStateId: 'bridge_near_ledge' },
    { kind: 'move_to', to: [-1.75, -3.5, -55.2] },
    { kind: 'action', action: 'light_bridge_oil', targetStateId: 'bridge_lit' },
    { kind: 'wait', seconds: 7 },
    { kind: 'move_to', to: [1.8, -3.5, -55.4] },
    { kind: 'action', action: 'pull_bridge_chain' },
    { kind: 'wait', seconds: 11 },
    { kind: 'move_to', to: [0, -3.5, -56], targetStateId: 'bridge_extended' },
    { kind: 'move_to', to: [0, -3.5, -59], targetStateId: 'bridge_crossing' },
    { kind: 'wait', seconds: 2 },
    { kind: 'move_to', to: [0, -3.5, -63.5], targetStateId: 'bridge_far_ledge' },

    // Area 6: Key room
    { kind: 'move_to', to: [0, -3.5, -65], targetStateId: 'keyroom_entry' },
    { kind: 'move_to', to: [0, -3.5, -66] },
    { kind: 'action', action: 'light_keyroom_torches' },
    { kind: 'move_to', to: [-0.5, -3.5, -67.2] },
    { kind: 'action', action: 'take_key', targetStateId: 'keyroom_trap_active' },
    { kind: 'wait', seconds: 3 },
    { kind: 'move_to', to: [-1.9, -3.5, -68.8] },
    { kind: 'action', action: 'jam_gears' },
    { kind: 'wait', seconds: 5 },
    { kind: 'action', action: 'pull_prybar_from_gears' },
    { kind: 'move_to', to: [0, -3.5, -69.5], targetStateId: 'keyroom_unlocked' },
    { kind: 'wait', seconds: 3 },

    // Area 7: Gallery of kings & giant scorpion
    { kind: 'move_to', to: [0, -3.5, -70.2], targetStateId: 'gallery_entry' },
    { kind: 'move_to', to: [-2.6, -3.5, -77.35] },
    { kind: 'wait', seconds: 2 },
    { kind: 'move_to', to: [2.6, -3.5, -80.85] },
    { kind: 'wait', seconds: 2 },
    { kind: 'move_to', to: [-2.6, -3.5, -84.35] },
    { kind: 'wait', seconds: 2 },
    { kind: 'move_to', to: [2.6, -3.5, -87.85] },
    { kind: 'wait', seconds: 2 },
    { kind: 'move_to', to: [-2.6, -3.5, -91.35], targetStateId: 'gallery_approaching' },
    { kind: 'action', action: 'light_gallery_torches', torchIndices: [0, 9, 2, 11, 4, 13] },
    { kind: 'move_to', to: [0, -3.5, -96], targetStateId: 'gallery_scorpion_fight' },
    // Strike 4 times (handles both seeded 3-hit and 4-hit scorpion fights)
    { kind: 'action', action: 'strike_scorpion' },
    { kind: 'wait', seconds: 2 },
    { kind: 'action', action: 'strike_scorpion' },
    { kind: 'wait', seconds: 2 },
    { kind: 'action', action: 'strike_scorpion' },
    { kind: 'wait', seconds: 2 },
    { kind: 'action', action: 'strike_scorpion', targetStateId: 'gallery_scorpion_defeated' },
    { kind: 'move_to', to: [0, -3.5, -103.5] },
    { kind: 'action', action: 'light_gallery_torches', torchIndices: [6, 15] },

    // Area 8: Burial chamber
    { kind: 'move_to', to: [0, -3.5, -104.5], targetStateId: 'burial_entry' },
    { kind: 'move_to', to: [-0.25, -3.5, -105.375] },
    { kind: 'action', action: 'light_burial_oil', targetStateId: 'burial_lit' },
    { kind: 'wait', seconds: 8 },
    { kind: 'move_to', to: [0, -3.5, -107.375] },
    { kind: 'move_to', to: [0, -3, -108.438] },
    { kind: 'action', action: 'unlock_sarcophagus', targetStateId: 'burial_unlocked' },
    { kind: 'wait', seconds: 4 },
    { kind: 'move_to', to: [-1.312, -3, -110.25] },
    { kind: 'action', action: 'place_torch_holder', holderId: 'holder_sarcophagus' },
    { kind: 'action', action: 'holster_tool', toolId: 'prybar' },
    { kind: 'action', action: 'push_sarcophagus_lid', targetStateId: 'burial_lid_open' },
    { kind: 'wait', seconds: 6 },
    { kind: 'move_to', to: [-1.312, -3, -111.125] },
    { kind: 'action', action: 'lift_mask', targetStateId: 'escape_burial_start' },
    { kind: 'wait', seconds: 1 },

    // Area 9: The escape (mask in hand, run back out to canyon mouth)
    { kind: 'move_to', to: [0, -3.5, -107.375], run: escapeRun, speedScale: escapeSpeedScale, targetStateId: 'escape_burial_run' },
    { kind: 'move_to', to: [0, -3.5, -104.5], run: escapeRun, speedScale: escapeSpeedScale, targetStateId: 'escape_gallery_start' },
    // Bypass fallen king ([0.677, -3.15, -101.137]) on left, then toppling king ([-2.35, -3.15, -97.222]) on right
    { kind: 'move_to', to: [-1.6, -3.5, -102.5], run: escapeRun, speedScale: escapeSpeedScale },
    { kind: 'move_to', to: [-1.6, -3.5, -99.5], run: escapeRun, speedScale: escapeSpeedScale },
    { kind: 'move_to', to: [-0.3, -3.5, -96], run: escapeRun, speedScale: escapeSpeedScale, targetStateId: 'escape_gallery_run' },
    { kind: 'move_to', to: [0, -3.5, -70], run: escapeRun, speedScale: escapeSpeedScale, targetStateId: 'escape_keyroom_start' },
    { kind: 'move_to', to: [0, -3.5, -68], run: escapeRun, speedScale: escapeSpeedScale, targetStateId: 'escape_keyroom_run' },
    { kind: 'move_to', to: [0, -3.5, -65], run: escapeRun, speedScale: escapeSpeedScale, targetStateId: 'escape_bridge_start' },
    { kind: 'move_to', to: [0, -3.5, -64], run: escapeRun, speedScale: escapeSpeedScale, targetStateId: 'escape_bridge_ledge_run' },
    { kind: 'move_to', to: [0, -3.5, -59.5], run: escapeRun, speedScale: escapeSpeedScale, targetStateId: 'escape_bridge_span_run' },
    { kind: 'move_to', to: [0, -3.5, -53], run: escapeRun, speedScale: escapeSpeedScale, targetStateId: 'escape_pillars_start' },
    { kind: 'move_to', to: [0, -3.5, -40], run: escapeRun, speedScale: escapeSpeedScale, targetStateId: 'escape_pillars_run' },
    { kind: 'move_to', to: [0, -3.5, -28], run: escapeRun, speedScale: escapeSpeedScale, targetStateId: 'escape_ramp_start' },
    { kind: 'move_to', to: [0, -1.75, -14], run: escapeRun, speedScale: escapeSpeedScale, targetStateId: 'escape_ramp_run' },
    { kind: 'move_to', to: [0, 0, 0], run: escapeRun, speedScale: escapeSpeedScale },
    { kind: 'move_to', to: [0.043, -1.2, 16.882], run: escapeRun, speedScale: escapeSpeedScale, targetStateId: 'escape_tomb_front' },
    { kind: 'move_to', to: [0, -1.2, 22], run: escapeRun, speedScale: escapeSpeedScale },
    { kind: 'move_to', to: [4.589, -1.2, 28.553], run: false, speedScale: escapeSpeedScale, targetStateId: 'escape_canyon_mouth' },
  );

  return cmds;
}

/**
 * Build a scripted input sequence that walks up to a specific obstacle and deliberately
 * triggers its set-back, for every one of the 12 causes in config/showcase.json danger.causes.
 */
export function buildObstacleSetBackScript(setBackId: string): WalkScriptCommand[] {
  const full = buildFullRouteScript({ includeTreasury: false, escapeRun: true });

  const sliceUntilState = (stateId: string): WalkScriptCommand[] => {
    const idx = full.findIndex((c) => c.targetStateId === stateId);
    if (idx < 0) throw new Error(`State ${stateId} not found in full route script`);
    return full.slice(0, idx + 1);
  };

  switch (setBackId) {
    case 'sb_ramp_dart':
      return [
        ...sliceUntilState('ramp_dart_trap'),
        { kind: 'action', action: 'step_on_dart_stone' },
      ];
    case 'sb_bridge_blade':
      return [
        ...sliceUntilState('bridge_crossing'),
        { kind: 'action', action: 'collide_blade' },
      ];
    case 'sb_bridge_fall':
      return [
        ...sliceUntilState('bridge_crossing'),
        { kind: 'action', action: 'fall_from_bridge' },
      ];
    case 'sb_keyroom_ceiling':
      return [
        ...sliceUntilState('keyroom_trap_active'),
        // Wait 40 s without jamming gears so the spiked ceiling reaches walker's eye height (~35-38 s at CEILING_DROP_SPEED_MPS)
        { kind: 'wait', seconds: 40 },
      ];
    case 'sb_gallery_scorpion':
      return [
        ...sliceUntilState('gallery_scorpion_fight'),
        { kind: 'action', action: 'take_scorpion_hit' },
      ];
    case 'sb_escape_burial':
      return [
        ...sliceUntilState('escape_burial_run'),
        { kind: 'stall_in_escape', seconds: 25 },
      ];
    case 'sb_escape_gallery':
      return [
        ...sliceUntilState('escape_gallery_run'),
        { kind: 'stall_in_escape', seconds: 25 },
      ];
    case 'sb_escape_keyroom':
      return [
        ...sliceUntilState('escape_keyroom_run'),
        { kind: 'stall_in_escape', seconds: 25 },
      ];
    case 'sb_escape_bridge_sand':
      return [
        ...sliceUntilState('escape_bridge_ledge_run'),
        { kind: 'stall_in_escape', seconds: 25 },
      ];
    case 'sb_escape_bridge_fall':
      return [
        ...sliceUntilState('escape_bridge_span_run'),
        { kind: 'stall_in_escape', seconds: 5 },
      ];
    case 'sb_escape_pillars':
      return [
        ...sliceUntilState('escape_pillars_run'),
        { kind: 'stall_in_escape', seconds: 25 },
      ];
    case 'sb_escape_ramp':
      return [
        ...sliceUntilState('escape_ramp_run'),
        { kind: 'stall_in_escape', seconds: 25 },
      ];
    default:
      throw new Error(`No obstacle set-back script for id: ${setBackId}`);
  }
}

export interface EscapeStep2CaseReport {
  id: string;
  group: 'room_walker' | 'bridge_span' | 'doorway' | 'near_ledge_shaft' | 'outside' | 'slow_rule';
  room: string;
  behavior: string;
  passed: boolean;
  setBackId: string | null;
  expectedSetBackId: string | null;
  endStateId: string;
  walkerPos: Vec3;
  expectedPos: Vec3 | null;
  fallingPieceHits: number;
  catchSeconds: number | null;
  detail: string;
}

export interface EscapeStep2SuiteReport {
  seed: number;
  allPassed: boolean;
  totalCases: number;
  passedCases: number;
  cases: EscapeStep2CaseReport[];
}

function approxPos(a: Vec3, b: Vec3, eps = 1e-3): boolean {
  return Math.abs(a[0] - b[0]) <= eps && Math.abs(a[1] - b[1]) <= eps && Math.abs(a[2] - b[2]) <= eps;
}

/**
 * Runs the complete Phase 4, step 2 escape test suite (kit/08-BUILD-ORDER.md, Phase 4, step 2;
 * kit/07-QUALITY-BAR.md, Machine checks):
 *   - 6 escape rooms x 3 scripted walkers (stops, turns back, moves toward way out at 0.25x walkSpeedMps)
 *   - Bridge span x 2 scripted walkers (stops on span, turns back on span -> falls with stone)
 *   - 5 doorways between escape rooms (pass next room's point, turn back into room behind, stop -> caught, set back to passed point)
 *   - 1 near-ledge turn-back fall after passing hall of pillars' point (set back to hall's point)
 *   - 1 outside-doorway stop check (never caught outside; tomb front never shuts walker in)
 *   - 1 extra-slow moving walker (0.10x walkSpeedMps) proving the quarter test number does not weaken the rule
 */
export function runEscapeStep2Suite(seed = 1922): EscapeStep2SuiteReport {
  const fullRun = buildFullRouteScript({ includeTreasury: false, escapeRun: true });
  const sliceUntil = (stateId: string): WalkScriptCommand[] => {
    const idx = fullRun.findIndex((c) => c.targetStateId === stateId);
    if (idx < 0) throw new Error(`State ${stateId} not found in full route script`);
    return fullRun.slice(0, idx + 1);
  };

  const cases: EscapeStep2CaseReport[] = [];

  const roomSpecs: Array<{
    room: Exclude<EscapeRoomId, 'outside'>;
    runStateId: string;
    expectedSbId: string;
    expectedReturnState: string;
    expectedPos: Vec3;
  }> = [
    { room: 'burial', runStateId: 'escape_burial_run', expectedSbId: 'sb_escape_burial', expectedReturnState: 'escape_burial_start', expectedPos: [-1.312, -3, -111.125] },
    { room: 'gallery', runStateId: 'escape_gallery_run', expectedSbId: 'sb_escape_gallery', expectedReturnState: 'escape_gallery_start', expectedPos: [0, -3.5, -104.5] },
    { room: 'keyroom', runStateId: 'escape_keyroom_run', expectedSbId: 'sb_escape_keyroom', expectedReturnState: 'escape_keyroom_start', expectedPos: [0, -3.5, -70] },
    { room: 'bridge', runStateId: 'escape_bridge_ledge_run', expectedSbId: 'sb_escape_bridge_sand', expectedReturnState: 'escape_bridge_start', expectedPos: [0, -3.5, -65] },
    { room: 'pillars', runStateId: 'escape_pillars_run', expectedSbId: 'sb_escape_pillars', expectedReturnState: 'escape_pillars_start', expectedPos: [0, -3.5, -53] },
    { room: 'ramp', runStateId: 'escape_ramp_run', expectedSbId: 'sb_escape_ramp', expectedReturnState: 'escape_ramp_start', expectedPos: [0, -3.5, -28] },
  ];

  // 1. Six rooms x 3 scripted walkers = 18 lists
  for (const spec of roomSpecs) {
    // 1a. Stops in room
    {
      const sim = new WalkSimulation(seed);
      const prefix = sliceUntil(spec.runStateId);
      sim.runScript(prefix);
      const entrySand = sim.state.mechanisms.escapeRoomEntrySandM[spec.room];
      const tickBefore = sim.state.tick;
      sim.runScript([{ kind: 'stall_in_escape', seconds: 30 }]);
      const sb = sim.state.danger.lastSetBack;
      const pos: Vec3 = [sim.state.walker.x, sim.state.walker.y, sim.state.walker.z];
      const resetOk =
        Math.abs(sim.state.mechanisms.escapeSandLevelM[spec.room] - entrySand) <= 1e-4 &&
        (spec.room !== 'bridge' ||
          (sim.state.mechanisms.escapeBridgeSegmentsBroken === 0 &&
            sim.state.mechanisms.bladeFallen.every((b) => !b))) &&
        (spec.room !== 'gallery' || sim.state.mechanisms.escapeKingsToppled === 0) &&
        (spec.room !== 'pillars' || sim.state.mechanisms.escapePillarsFallen === 0);
      const maskOk = sim.state.tools.inventory.mask.location === 'main_hand';
      const passed = Boolean(
        sb &&
          sb.id === spec.expectedSbId &&
          sim.state.stateId === spec.expectedReturnState &&
          approxPos(pos, spec.expectedPos) &&
          resetOk &&
          maskOk &&
          sim.state.danger.fallingPieceHits.length === 0,
      );
      cases.push({
        id: `room_${spec.room}_stop`,
        group: 'room_walker',
        room: spec.room,
        behavior: 'stops in room',
        passed,
        setBackId: sb?.id ?? null,
        expectedSetBackId: spec.expectedSbId,
        endStateId: sim.state.stateId,
        walkerPos: pos,
        expectedPos: spec.expectedPos,
        fallingPieceHits: sim.state.danger.fallingPieceHits.length,
        catchSeconds: sb ? Number(((sb.tick - tickBefore) / sim.state.tickHz).toFixed(2)) : null,
        detail: passed
          ? `Caught after ${((sb!.tick - tickBefore) / sim.state.tickHz).toFixed(2)} s, reset ${spec.room} sand to ${entrySand.toFixed(3)} m`
          : `Failed: sb=${sb?.id ?? 'none'} state=${sim.state.stateId} resetOk=${resetOk} maskOk=${maskOk} hits=${sim.state.danger.fallingPieceHits.length}`,
      });
    }

    // 1b. Turns back in room
    {
      const sim = new WalkSimulation(seed);
      const prefix = sliceUntil(spec.runStateId);
      sim.runScript(prefix);
      const entrySand = sim.state.mechanisms.escapeRoomEntrySandM[spec.room];
      const tickBefore = sim.state.tick;
      sim.runScript([{ kind: 'turn_back_in_escape', seconds: 30 }]);
      const sb = sim.state.danger.lastSetBack;
      const pos: Vec3 = [sim.state.walker.x, sim.state.walker.y, sim.state.walker.z];
      const resetOk = Math.abs(sim.state.mechanisms.escapeSandLevelM[spec.room] - entrySand) <= 1e-4;
      const maskOk = sim.state.tools.inventory.mask.location === 'main_hand';
      const passed = Boolean(
        sb &&
          sb.id === spec.expectedSbId &&
          sim.state.stateId === spec.expectedReturnState &&
          approxPos(pos, spec.expectedPos) &&
          resetOk &&
          maskOk,
      );
      cases.push({
        id: `room_${spec.room}_turn_back`,
        group: 'room_walker',
        room: spec.room,
        behavior: 'turns back in room',
        passed,
        setBackId: sb?.id ?? null,
        expectedSetBackId: spec.expectedSbId,
        endStateId: sim.state.stateId,
        walkerPos: pos,
        expectedPos: spec.expectedPos,
        fallingPieceHits: sim.state.danger.fallingPieceHits.length,
        catchSeconds: sb ? Number(((sb.tick - tickBefore) / sim.state.tickHz).toFixed(2)) : null,
        detail: passed
          ? `Caught after ${((sb!.tick - tickBefore) / sim.state.tickHz).toFixed(2)} s, set back to ${spec.room} point`
          : `Failed: sb=${sb?.id ?? 'none'} state=${sim.state.stateId} resetOk=${resetOk} maskOk=${maskOk}`,
      });
    }

    // 1c. Keeps moving toward way out at 0.25x walk.walkSpeedMps from this room to canyon mouth
    {
      const sim = new WalkSimulation(seed);
      const slowRoute = buildFullRouteScript({ includeTreasury: false, escapeRun: false, escapeSpeedScale: 0.25 });
      const roomIdx = slowRoute.findIndex((c) => c.targetStateId === spec.runStateId);
      const fastPrefix = sliceUntil(spec.runStateId);
      // Fast until entering this room, then 0.25x walkSpeedMps through this room and all the way out
      sim.runScript([...fastPrefix, ...slowRoute.slice(roomIdx + 1)]);
      const pos: Vec3 = [sim.state.walker.x, sim.state.walker.y, sim.state.walker.z];
      const passed = Boolean(
        sim.state.stateId === 'escape_canyon_mouth' &&
          sim.state.danger.setBackCount === 0 &&
          sim.state.danger.fallingPieceHits.length === 0 &&
          sim.state.mechanisms.escapeTombFrontCollapseProgress === 1,
      );
      cases.push({
        id: `room_${spec.room}_quarter_speed`,
        group: 'room_walker',
        room: spec.room,
        behavior: 'moves toward way out at 0.25x walk.walkSpeedMps',
        passed,
        setBackId: sim.state.danger.lastSetBack?.id ?? null,
        expectedSetBackId: null,
        endStateId: sim.state.stateId,
        walkerPos: pos,
        expectedPos: [4.589, -1.2, 28.553],
        fallingPieceHits: sim.state.danger.fallingPieceHits.length,
        catchSeconds: null,
        detail: passed
          ? `Reached escape_canyon_mouth with 0 catches, 0 falling-piece hits, tomb front collapsed behind (${sim.state.mechanisms.escapeTombFrontCollapseProgress.toFixed(2)})`
          : `Failed: state=${sim.state.stateId} setBacks=${sim.state.danger.setBackCount} hits=${sim.state.danger.fallingPieceHits.length} front=${sim.state.mechanisms.escapeTombFrontCollapseProgress}`,
      });
    }
  }

  // 2. Bridge span: stops & turns back -> falls with stone -> set back to far ledge [0, -3.5, -65] with bridge whole & blades hanging
  for (const mode of ['stop', 'turn_back'] as const) {
    const sim = new WalkSimulation(seed);
    sim.runScript(sliceUntil('escape_bridge_span_run'));
    const tickBefore = sim.state.tick;
    if (mode === 'stop') {
      sim.runScript([{ kind: 'stall_in_escape', seconds: 5 }]);
    } else {
      // Turn back slowly along the span (-z) so stone breaks under walker on the span
      sim.runScript([{ kind: 'move_to', to: [0, -3.5, -63.0], run: false, speedScale: 0.4 }]);
    }
    const sb = sim.state.danger.lastSetBack;
    const pos: Vec3 = [sim.state.walker.x, sim.state.walker.y, sim.state.walker.z];
    const bridgeRestored =
      sim.state.mechanisms.escapeBridgeSegmentsBroken === 0 &&
      sim.state.mechanisms.bladeFallen.every((b) => !b);
    const passed = Boolean(
      sb &&
        sb.id === 'sb_escape_bridge_fall' &&
        sb.cue === 'U05' &&
        sim.state.stateId === 'escape_bridge_start' &&
        approxPos(pos, [0, -3.5, -65]) &&
        bridgeRestored &&
        sim.state.tools.inventory.mask.location === 'main_hand',
    );
    cases.push({
      id: `bridge_span_${mode}`,
      group: 'bridge_span',
      room: 'bridge',
      behavior: mode === 'stop' ? 'stops on bridge span' : 'turns back on bridge span',
      passed,
      setBackId: sb?.id ?? null,
      expectedSetBackId: 'sb_escape_bridge_fall',
      endStateId: sim.state.stateId,
      walkerPos: pos,
      expectedPos: [0, -3.5, -65],
      fallingPieceHits: sim.state.danger.fallingPieceHits.length,
      catchSeconds: sb ? Number(((sb.tick - tickBefore) / sim.state.tickHz).toFixed(2)) : null,
      detail: passed
        ? `Fell with stone after ${((sb!.tick - tickBefore) / sim.state.tickHz).toFixed(2)} s, bridge whole & 4 blades hanging`
        : `Failed: sb=${sb?.id ?? 'none'} state=${sim.state.stateId} bridgeRestored=${bridgeRestored}`,
    });
  }

  // 3. Five doorways between escape rooms: pass next room's point, turn back into room behind, stop
  const doorwaySpecs: Array<{
    name: string;
    passedRoom: Exclude<EscapeRoomId, 'outside'>;
    behindRoom: Exclude<EscapeRoomId, 'outside'>;
    passedStateId: string;
    behindPoint: Vec3;
    expectedSbId: string;
    expectedReturnState: string;
    expectedPos: Vec3;
  }> = [
    {
      name: 'burial_to_gallery',
      passedRoom: 'gallery',
      behindRoom: 'burial',
      passedStateId: 'escape_gallery_start',
      behindPoint: [0, -3.5, -106.5],
      expectedSbId: 'sb_escape_gallery',
      expectedReturnState: 'escape_gallery_start',
      expectedPos: [0, -3.5, -104.5],
    },
    {
      name: 'gallery_to_keyroom',
      passedRoom: 'keyroom',
      behindRoom: 'gallery',
      passedStateId: 'escape_keyroom_start',
      behindPoint: [0, -3.5, -72.0],
      expectedSbId: 'sb_escape_keyroom',
      expectedReturnState: 'escape_keyroom_start',
      expectedPos: [0, -3.5, -70],
    },
    {
      name: 'keyroom_to_bridge',
      passedRoom: 'bridge',
      behindRoom: 'keyroom',
      passedStateId: 'escape_bridge_start',
      behindPoint: [0, -3.5, -67.0],
      expectedSbId: 'sb_escape_bridge_sand',
      expectedReturnState: 'escape_bridge_start',
      expectedPos: [0, -3.5, -65],
    },
    {
      name: 'bridge_to_pillars',
      passedRoom: 'pillars',
      behindRoom: 'bridge',
      passedStateId: 'escape_pillars_start',
      behindPoint: [0, -3.5, -54.5], // near ledge of bridge room
      expectedSbId: 'sb_escape_pillars',
      expectedReturnState: 'escape_pillars_start',
      expectedPos: [0, -3.5, -53],
    },
    {
      name: 'pillars_to_ramp',
      passedRoom: 'ramp',
      behindRoom: 'pillars',
      passedStateId: 'escape_ramp_start',
      behindPoint: [0, -3.5, -30.0],
      expectedSbId: 'sb_escape_ramp',
      expectedReturnState: 'escape_ramp_start',
      expectedPos: [0, -3.5, -28],
    },
  ];

  for (const dw of doorwaySpecs) {
    const sim = new WalkSimulation(seed);
    sim.runScript(sliceUntil(dw.passedStateId));
    const entrySand = sim.state.mechanisms.escapeRoomEntrySandM[dw.passedRoom];
    const tickBefore = sim.state.tick;
    sim.runScript([
      { kind: 'move_to', to: dw.behindPoint, run: false },
      { kind: 'stall_in_escape', seconds: 30 },
    ]);
    const sb = sim.state.danger.lastSetBack;
    const pos: Vec3 = [sim.state.walker.x, sim.state.walker.y, sim.state.walker.z];
    const passedRoomReset =
      Math.abs(sim.state.mechanisms.escapeSandLevelM[dw.passedRoom] - entrySand) <= 1e-4;
    const behindRoomPreserved = sim.state.mechanisms.escapeSandLevelM[dw.behindRoom] >= 1.65;
    const passed = Boolean(
      sb &&
        sb.id === dw.expectedSbId &&
        sim.state.stateId === dw.expectedReturnState &&
        approxPos(pos, dw.expectedPos) &&
        passedRoomReset &&
        behindRoomPreserved &&
        sim.state.tools.inventory.mask.location === 'main_hand',
    );
    cases.push({
      id: `doorway_${dw.name}`,
      group: 'doorway',
      room: `${dw.behindRoom}->${dw.passedRoom}`,
      behavior: `pass ${dw.passedRoom} point, turn back into ${dw.behindRoom} and stop`,
      passed,
      setBackId: sb?.id ?? null,
      expectedSetBackId: dw.expectedSbId,
      endStateId: sim.state.stateId,
      walkerPos: pos,
      expectedPos: dw.expectedPos,
      fallingPieceHits: sim.state.danger.fallingPieceHits.length,
      catchSeconds: sb ? Number(((sb.tick - tickBefore) / sim.state.tickHz).toFixed(2)) : null,
      detail: passed
        ? `Caught in ${dw.behindRoom} -> set back to ${dw.passedRoom} [${dw.expectedPos.join(', ')}]; ${dw.passedRoom} reset, ${dw.behindRoom} sand stayed ${sim.state.mechanisms.escapeSandLevelM[dw.behindRoom].toFixed(2)} m`
        : `Failed: sb=${sb?.id ?? 'none'} state=${sim.state.stateId} passedRoomReset=${passedRoomReset} behindRoomPreserved=${behindRoomPreserved}`,
    });
  }

  // 4. Near-ledge turn-back fall after passing hall of pillars' point (kit/07-QUALITY-BAR.md line 52)
  {
    const sim = new WalkSimulation(seed);
    sim.runScript(sliceUntil('escape_pillars_start'));
    const tickBefore = sim.state.tick;
    sim.runScript([{ kind: 'move_to', to: [0, -3.5, -57.0], run: false }]);
    const sb = sim.state.danger.lastSetBack;
    const pos: Vec3 = [sim.state.walker.x, sim.state.walker.y, sim.state.walker.z];
    const passed = Boolean(
      sb &&
        sb.id === 'sb_escape_pillars' &&
        sim.state.stateId === 'escape_pillars_start' &&
        approxPos(pos, [0, -3.5, -53]) &&
        sim.state.mechanisms.escapeBridgeSegmentsBroken === 5 &&
        sim.state.tools.inventory.mask.location === 'main_hand',
    );
    cases.push({
      id: 'near_ledge_after_pillars_shaft_fall',
      group: 'near_ledge_shaft',
      room: 'pillars',
      behavior: 'passes hall point, turns back and steps off near ledge where span was',
      passed,
      setBackId: sb?.id ?? null,
      expectedSetBackId: 'sb_escape_pillars',
      endStateId: sim.state.stateId,
      walkerPos: pos,
      expectedPos: [0, -3.5, -53],
      fallingPieceHits: sim.state.danger.fallingPieceHits.length,
      catchSeconds: sb ? Number(((sb.tick - tickBefore) / sim.state.tickHz).toFixed(2)) : null,
      detail: passed
        ? `Fell off near ledge -> set back to hall point [0, -3.5, -53], bridge behind stayed broken (${sim.state.mechanisms.escapeBridgeSegmentsBroken} segments)`
        : `Failed: sb=${sb?.id ?? 'none'} state=${sim.state.stateId} pos=[${pos.join(', ')}]`,
    });
  }

  // 5. Outside doorway: stops in canyon court for 30 s -> never caught, tomb front collapsed behind
  {
    const sim = new WalkSimulation(seed);
    sim.runScript([...sliceUntil('escape_tomb_front'), { kind: 'stall_in_escape', seconds: 30 }]);
    const pos: Vec3 = [sim.state.walker.x, sim.state.walker.y, sim.state.walker.z];
    const passed = Boolean(
      sim.state.danger.setBackCount === 0 &&
        sim.state.mechanisms.escapeFurthestRoom === 'outside' &&
        sim.state.mechanisms.escapeTombFrontCollapseProgress === 1,
    );
    cases.push({
      id: 'outside_doorway_never_caught',
      group: 'outside',
      room: 'outside',
      behavior: 'stops outside tomb doorway for 30 s',
      passed,
      setBackId: sim.state.danger.lastSetBack?.id ?? null,
      expectedSetBackId: null,
      endStateId: sim.state.stateId,
      walkerPos: pos,
      expectedPos: null,
      fallingPieceHits: sim.state.danger.fallingPieceHits.length,
      catchSeconds: null,
      detail: passed
        ? 'Never caught outside tomb doorway; tomb front collapsed behind (1.00)'
        : `Failed: setBacks=${sim.state.danger.setBackCount} furthest=${sim.state.mechanisms.escapeFurthestRoom} front=${sim.state.mechanisms.escapeTombFrontCollapseProgress}`,
    });
  }

  // 6. Extra-slow moving walker (0.10x walkSpeedMps) proving quarter speed does not weaken the rule
  {
    const sim = new WalkSimulation(seed);
    const summary = sim.runScript(
      buildFullRouteScript({ includeTreasury: false, escapeRun: false, escapeSpeedScale: 0.1 }),
    );
    const pos: Vec3 = [sim.state.walker.x, sim.state.walker.y, sim.state.walker.z];
    const passed = Boolean(
      summary.finished &&
        summary.endStateId === 'escape_canyon_mouth' &&
        sim.state.danger.setBackCount === 0 &&
        sim.state.danger.fallingPieceHits.length === 0 &&
        sim.state.mechanisms.escapeTombFrontCollapseProgress === 1,
    );
    cases.push({
      id: 'escape_tenth_speed_never_caught',
      group: 'slow_rule',
      room: 'all',
      behavior: 'moves toward way out at 0.10x walk.walkSpeedMps (0.13 m/s)',
      passed,
      setBackId: sim.state.danger.lastSetBack?.id ?? null,
      expectedSetBackId: null,
      endStateId: sim.state.stateId,
      walkerPos: pos,
      expectedPos: [4.589, -1.2, 28.553],
      fallingPieceHits: sim.state.danger.fallingPieceHits.length,
      catchSeconds: null,
      detail: passed
        ? `Finished escape at 0.10x walkSpeedMps with 0 catches and 0 falling-piece hits`
        : `Failed: state=${sim.state.stateId} setBacks=${sim.state.danger.setBackCount} hits=${sim.state.danger.fallingPieceHits.length}`,
    });
  }

  const passedCases = cases.filter((c) => c.passed).length;
  return {
    seed,
    allPassed: passedCases === cases.length,
    totalCases: cases.length,
    passedCases,
    cases,
  };
}

export interface EscapeTakeSnapshot {
  tick: number;
  x: number;
  y: number;
  z: number;
  eyeY: number;
  yaw: number;
  areaId: string;
  mechanisms: MechanismState;
}

/**
 * Records every tick of the deterministic escape sequence (from mask lifted in burial chamber
 * through canyon mouth) for same-seed frame determinism and stress benchmarking on ?scene=blockout.
 */
export function recordEscapeWalkTake(seed = 1922, tickHz = 60): EscapeTakeSnapshot[] {
  const sim = new WalkSimulation(seed, tickHz);
  const snapshots: EscapeTakeSnapshot[] = [];
  sim.onTick = (s) => {
    if (!s.mechanisms.escapeActive) return;
    snapshots.push({
      tick: s.tick,
      x: s.walker.x,
      y: s.walker.y,
      z: s.walker.z,
      eyeY: s.walker.eyeY,
      yaw: s.walker.yaw,
      areaId: s.areaId,
      mechanisms: cloneMechanismState(s.mechanisms),
    });
  };
  sim.runScript(buildFullRouteScript({ includeTreasury: false, escapeRun: true }));
  return snapshots;
}

export { allSetBacks, WALK_STATE_TABLE };
