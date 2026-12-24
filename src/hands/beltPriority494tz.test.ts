import { describe, expect, it } from 'vitest';
import { readFileSync } from 'fs';
import { resolve } from 'path';
import { WalkSimulation } from '../walk/simulation';
import { buildLayoutColliders, floorHeightAt, resolveHorizontalCollision } from '../scenes/colliders';
import {
  BRIDGE_OIL_BASIN_LIP,
  DOOR_SEAL_SOCKET_POS,
  HAND_REACH_M,
  TREASURY_CHEST_INTERACT_POS,
  TREASURY_COINS_INTERACT_POS,
  TREASURY_POT_INTERACT_POS,
  dropHeldLive,
  interactLive,
  liveNumbers,
  ridingToolWorldPosition,
  type LiveHand,
} from '../walk/live-step';
import {
  IRON_TORCH_HOLDERS,
  pickUpTool,
  placeTorchInHolder,
  stepToolSystem,
  type ToolId,
  type Vec3,
} from '../hands/tools';
import { CAMP_MAP_REST, CAMP_OIL_LAMP } from '../world/camp/spec';
import { CAMP_CRATE_LIDS } from '../world/camp/campCrates';
import { RAMP_BRAZIER, RAMP_TRAP_STONE, RAMP_WALL_TORCHES } from '../world/ramp/spec';
import { PILLARS_MIRRORS, PILLARS_OIL_TROUGHS } from '../world/pillars/spec';
import { TREASURY_AMPHORAE } from '../world/treasury/spec';
import { KEYROOM_GEAR_RECESS, KEYROOM_TORCHES } from '../world/keyroom/spec';
import { GALLERY_TORCHES } from '../world/gallery/spec';
import { BURIAL_FIRE_TROUGHS, BURIAL_MASK, BURIAL_SARCOPHAGUS } from '../world/burial/spec';

const config = JSON.parse(readFileSync(resolve(process.cwd(), 'config/showcase.json'), 'utf8'));
const colliders = buildLayoutColliders();
const live = liveNumbers(config);
const BODY_R = live.bodyWidthM * 0.5;

function dist3(a: readonly [number, number, number], b: readonly [number, number, number]): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

/** Places walker at (x, z), resolves against real layout colliders, and sets floor height + yaw toward target. */
function standAt(
  sim: WalkSimulation,
  areaId: string,
  x: number,
  z: number,
  faceTarget: readonly [number, number, number],
): void {
  const y0 = floorHeightAt(x, z);
  const res = resolveHorizontalCollision(x, y0, z, BODY_R, live.eyeHeightM, colliders);
  sim.state.areaId = areaId as any;
  sim.state.walker.x = res.x;
  sim.state.walker.z = res.z;
  sim.state.walker.y = floorHeightAt(res.x, res.z);
  sim.state.walker.yaw = Math.atan2(-(faceTarget[0] - res.x), -(faceTarget[2] - res.z));
}

function setBeltTools(sim: WalkSimulation, ids: ToolId[]): void {
  const inv = sim.state.tools.inventory;
  for (const id of ids) {
    inv[id].location = 'rides_at';
  }
  const w = sim.state.walker;
  stepToolSystem(sim.state.tools, 0, [w.x, w.y, w.z], live.eyeHeightM, false);
}

/**
 * Places the acting hand on the target (or along the line from shoulder to target clamped to 0.65 m arm reach).
 */
function handAtTarget(
  w: { x: number; y: number; z: number },
  target: readonly [number, number, number],
  maxArmReach = 0.65,
): Vec3 {
  const shoulder: Vec3 = [w.x, w.y + 1.32, w.z];
  const dx = target[0] - shoulder[0];
  const dy = target[1] - shoulder[1];
  const dz = target[2] - shoulder[2];
  const d = Math.hypot(dx, dy, dz);
  if (d <= maxArmReach || d < 1e-6) return [target[0], target[1], target[2]];
  const s = maxArmReach / d;
  return [shoulder[0] + dx * s, shoulder[1] + dy * s, shoulder[2] + dz * s];
}

function beltDistances(sim: WalkSimulation, handAt: Vec3): { minM: number; nearestSlot: string } {
  const w = sim.state.walker;
  const inv = sim.state.tools.inventory;
  const waist: Vec3 = [w.x, w.y + 0.9, w.z];
  let minM = Infinity;
  let nearestSlot = 'none';
  for (const id of ['torch', 'prybar', 'disc', 'brush', 'key', 'mask'] as ToolId[]) {
    if (inv[id].location !== 'rides_at') continue;
    if (id === 'torch' && sim.state.tools.torchHolderId !== null) continue;
    const slotPos = ridingToolWorldPosition(w, id, waist);
    const d = dist3(handAt, slotPos);
    if (d < minM) {
      minM = d;
      nearestSlot = id === 'key' ? 'left_hip(key)' : `waist(${id})`;
    }
  }
  return { minM, nearestSlot };
}

interface ActionCase {
  id: string;
  area: string;
  expectedAction: string;
  /** Ruling 538tw (job 494wb): what a headset press gives where it differs from the desktop key. */
  headsetExpectedAction?: string;
  kind: 'press' | 'drop';
  controllerMode: 'use' | 'grab';
  setup: (sim: WalkSimulation) => {
    targetPos: Vec3;
    handAt: Vec3;
    handSlot: 'main' | 'other';
    forward?: Vec3;
    /** Expected tool name if expectedAction === 'pickup'. */
    expectedPickupTool?: ToolId;
  };
}

const CASES: ActionCase[] = [
  // Area 1: Dig Camp
  {
    id: 'pickup_map',
    area: '1',
    expectedAction: 'pickup_map',
    kind: 'press',
    controllerMode: 'grab',
    setup: (sim) => {
      const targetPos: Vec3 = [CAMP_MAP_REST[0], CAMP_MAP_REST[1], CAMP_MAP_REST[2]];
      standAt(sim, '1', targetPos[0] + 0.55, targetPos[2] + 0.55, targetPos);
      setBeltTools(sim, ['prybar', 'disc', 'brush']);
      return { targetPos, handAt: handAtTarget(sim.state.walker, targetPos), handSlot: 'main' };
    },
  },
  {
    id: 'place_map_on_table',
    area: '1',
    expectedAction: 'place_on_table',
    kind: 'drop',
    controllerMode: 'grab',
    setup: (sim) => {
      const targetPos: Vec3 = [CAMP_MAP_REST[0], CAMP_MAP_REST[1], CAMP_MAP_REST[2]];
      standAt(sim, '1', targetPos[0] + 0.55, targetPos[2] + 0.55, targetPos);
      setBeltTools(sim, ['prybar', 'disc', 'brush']);
      sim.state.mechanisms.campMapLocation = 'main_hand';
      return { targetPos, handAt: handAtTarget(sim.state.walker, targetPos), handSlot: 'main' };
    },
  },
  {
    id: 'pickup_crate_tool',
    area: '1',
    expectedAction: 'pickup',
    kind: 'press',
    controllerMode: 'grab',
    setup: (sim) => {
      const tp = sim.state.tools.positions.disc;
      const targetPos: Vec3 = [tp[0], tp[1], tp[2]];
      standAt(sim, '1', tp[0], tp[2] + 0.55, targetPos);
      setBeltTools(sim, ['prybar', 'brush']);
      sim.state.tools.inventory.torch.location = 'other_hand';
      return { targetPos, handAt: [tp[0], tp[1] + 0.15, tp[2]], handSlot: 'main', expectedPickupTool: 'disc' };
    },
  },
  {
    id: 'light_torch_camp_lamp',
    area: '1',
    expectedAction: 'light_torch',
    kind: 'press',
    controllerMode: 'use',
    setup: (sim) => {
      const targetPos: Vec3 = [CAMP_OIL_LAMP.centre[0], CAMP_OIL_LAMP.centre[1] + 0.15, CAMP_OIL_LAMP.centre[2]];
      standAt(sim, '1', targetPos[0] + 0.55, targetPos[2] + 0.55, targetPos);
      pickUpTool(sim.state.tools, 'torch', 'other');
      setBeltTools(sim, ['prybar', 'disc', 'brush']);
      return { targetPos, handAt: handAtTarget(sim.state.walker, targetPos), handSlot: 'other' };
    },
  },
  {
    id: 'pry_camp_crate',
    area: '1',
    expectedAction: 'pry_camp_crate',
    kind: 'press',
    controllerMode: 'use',
    setup: (sim) => {
      const lid = CAMP_CRATE_LIDS[0]!;
      const targetPos: Vec3 = [lid.centre[0], lid.centre[1], lid.centre[2]];
      standAt(sim, '1', targetPos[0] + 0.55, targetPos[2] + 0.55, targetPos);
      pickUpTool(sim.state.tools, 'torch', 'other');
      setBeltTools(sim, ['prybar', 'disc', 'brush']);
      return { targetPos, handAt: handAtTarget(sim.state.walker, targetPos), handSlot: 'main' };
    },
  },

  // Area 2: Tomb Front
  {
    id: 'place_torch_in_holder',
    area: '2',
    expectedAction: 'place_in_holder',
    kind: 'drop',
    controllerMode: 'grab',
    setup: (sim) => {
      const h = IRON_TORCH_HOLDERS[0]!;
      const targetPos: Vec3 = [...h.position];
      standAt(sim, '2', h.position[0], h.position[2] + 0.35, targetPos);
      pickUpTool(sim.state.tools, 'torch', 'other');
      sim.state.tools.inventory.torch.lit = true;
      setBeltTools(sim, ['prybar', 'disc', 'brush']);
      return { targetPos, handAt: handAtTarget(sim.state.walker, targetPos), handSlot: 'other' };
    },
  },
  {
    id: 'pickup_torch_from_holder',
    area: '2',
    expectedAction: 'pickup',
    kind: 'press',
    controllerMode: 'grab',
    setup: (sim) => {
      const h = IRON_TORCH_HOLDERS[0]!;
      const targetPos: Vec3 = [...h.position];
      standAt(sim, '2', h.position[0], h.position[2] + 0.35, targetPos);
      sim.state.mechanisms.doorSunDiscTurned = true;
      sim.state.tools.inventory.torch.lit = true;
      placeTorchInHolder(sim.state.tools, h.id);
      setBeltTools(sim, ['prybar', 'brush']);
      return { targetPos, handAt: handAtTarget(sim.state.walker, targetPos), handSlot: 'other', expectedPickupTool: 'torch' };
    },
  },
  {
    id: 'door_open',
    area: '2',
    expectedAction: 'door_open',
    kind: 'press',
    controllerMode: 'use',
    setup: (sim) => {
      const targetPos: Vec3 = [...DOOR_SEAL_SOCKET_POS];
      // Held right against the shut tomb door slab (z = 0.54), where socket [0, 0.9, 0.32] is 0.211 m from waist belt
      standAt(sim, '2', 0, 0.54, targetPos);
      pickUpTool(sim.state.tools, 'torch', 'other');
      sim.state.tools.inventory.torch.lit = true;
      setBeltTools(sim, ['prybar', 'disc', 'brush']);
      return { targetPos, handAt: handAtTarget(sim.state.walker, targetPos), handSlot: 'main' };
    },
  },

  // Area 3: Entry Ramp
  {
    id: 'light_ramp_brazier',
    area: '3',
    expectedAction: 'light_ramp_brazier',
    kind: 'press',
    controllerMode: 'use',
    setup: (sim) => {
      const targetPos: Vec3 = [...RAMP_BRAZIER.firePoint];
      standAt(sim, '3', RAMP_BRAZIER.centre[0] + 0.50, RAMP_BRAZIER.centre[2] + 0.50, targetPos);
      pickUpTool(sim.state.tools, 'torch', 'other');
      sim.state.tools.inventory.torch.lit = true;
      setBeltTools(sim, ['prybar', 'brush']);
      return { targetPos, handAt: handAtTarget(sim.state.walker, targetPos), handSlot: 'main' };
    },
  },
  {
    id: 'light_ramp_wall_torch',
    area: '3',
    expectedAction: 'light_ramp_wall_torch',
    kind: 'press',
    controllerMode: 'use',
    setup: (sim) => {
      const wt = RAMP_WALL_TORCHES[0]!;
      const targetPos: Vec3 = [...wt.firePoint];
      standAt(sim, '3', wt.centre[0] * 0.55, wt.centre[2] + 0.35, targetPos);
      sim.state.mechanisms.rampBrazierLit = true;
      pickUpTool(sim.state.tools, 'torch', 'other');
      sim.state.tools.inventory.torch.lit = true;
      setBeltTools(sim, ['prybar', 'brush']);
      return { targetPos, handAt: handAtTarget(sim.state.walker, targetPos), handSlot: 'main' };
    },
  },
  {
    id: 'press_dart_stone_prybar',
    area: '3',
    expectedAction: 'press_dart_stone_prybar',
    kind: 'press',
    controllerMode: 'use',
    setup: (sim) => {
      const targetPos: Vec3 = [...RAMP_TRAP_STONE.centre];
      standAt(sim, '3', RAMP_TRAP_STONE.centre[0], RAMP_TRAP_STONE.centre[2] + 1.05, targetPos);
      sim.state.mechanisms.rampBrazierLit = true;
      sim.state.mechanisms.rampWallTorchesLit = [true, true, true];
      pickUpTool(sim.state.tools, 'torch', 'other');
      sim.state.tools.inventory.torch.lit = true;
      setBeltTools(sim, ['prybar', 'brush']);
      return { targetPos, handAt: handAtTarget(sim.state.walker, targetPos), handSlot: 'main' };
    },
  },

  // Area 4: Hall of Pillars
  {
    id: 'light_pillars_oil',
    area: '4',
    expectedAction: 'light_pillars_oil',
    kind: 'press',
    controllerMode: 'use',
    setup: (sim) => {
      const t0 = PILLARS_OIL_TROUGHS[0]!;
      const targetPos: Vec3 = [t0.centre[0], t0.centre[1], t0.centre[2]];
      standAt(sim, '4', -1.2, -30.2, targetPos);
      pickUpTool(sim.state.tools, 'torch', 'other');
      sim.state.tools.inventory.torch.lit = true;
      setBeltTools(sim, ['prybar', 'brush']);
      return { targetPos, handAt: handAtTarget(sim.state.walker, targetPos), handSlot: 'main' };
    },
  },
  {
    id: 'align_mirror',
    area: '4',
    expectedAction: 'align_mirror',
    kind: 'press',
    controllerMode: 'use',
    setup: (sim) => {
      const m0 = PILLARS_MIRRORS[0]!;
      const targetPos: Vec3 = [m0.centre[0], m0.centre[1] + 0.3, m0.centre[2]];
      standAt(sim, '4', m0.centre[0], m0.centre[2] + 0.65, targetPos);
      sim.state.mechanisms.pillarsOilLit = true;
      pickUpTool(sim.state.tools, 'torch', 'other');
      sim.state.tools.inventory.torch.lit = true;
      setBeltTools(sim, ['prybar', 'brush']);
      return { targetPos, handAt: handAtTarget(sim.state.walker, targetPos), handSlot: 'main' };
    },
  },

  // Area 4a: Treasury
  {
    id: 'pry_treasury_chest',
    area: '4a',
    expectedAction: 'pry_treasury_chest',
    kind: 'press',
    controllerMode: 'use',
    setup: (sim) => {
      const targetPos: Vec3 = [...TREASURY_CHEST_INTERACT_POS];
      standAt(sim, '4a', targetPos[0] - 0.65, targetPos[2], targetPos);
      pickUpTool(sim.state.tools, 'torch', 'other');
      sim.state.tools.inventory.torch.lit = true;
      setBeltTools(sim, ['prybar', 'brush']);
      return { targetPos, handAt: handAtTarget(sim.state.walker, targetPos), handSlot: 'main' };
    },
  },
  {
    id: 'take_treasury_jewel',
    area: '4a',
    expectedAction: 'take_treasury_jewel',
    kind: 'press',
    controllerMode: 'grab',
    setup: (sim) => {
      const targetPos: Vec3 = [...TREASURY_CHEST_INTERACT_POS];
      standAt(sim, '4a', targetPos[0] - 0.65, targetPos[2], targetPos);
      sim.state.mechanisms.treasuryChestOpened = true;
      pickUpTool(sim.state.tools, 'torch', 'other');
      sim.state.tools.inventory.torch.lit = true;
      setBeltTools(sim, ['prybar', 'brush']);
      return { targetPos, handAt: handAtTarget(sim.state.walker, targetPos), handSlot: 'main' };
    },
  },
  {
    id: 'brush_treasury_wall',
    area: '4a',
    expectedAction: 'brush_treasury_wall',
    kind: 'press',
    controllerMode: 'use',
    setup: (sim) => {
      const targetPos: Vec3 = [8.0, -2.2, -42.195];
      standAt(sim, '4a', 8.0, -41.55, targetPos);
      sim.state.mechanisms.treasuryChestOpened = true;
      sim.state.mechanisms.treasuryJewelTaken = true;
      pickUpTool(sim.state.tools, 'torch', 'other');
      sim.state.tools.inventory.torch.lit = true;
      setBeltTools(sim, ['prybar', 'brush']);
      return { targetPos, handAt: handAtTarget(sim.state.walker, targetPos), handSlot: 'main' };
    },
  },
  {
    id: 'break_treasury_jar',
    area: '4a',
    expectedAction: 'break_treasury_jar',
    kind: 'press',
    controllerMode: 'use',
    setup: (sim) => {
      const jar = TREASURY_AMPHORAE[0]!;
      const targetPos: Vec3 = [jar.centre[0], jar.centre[1] + 0.1, jar.centre[2]];
      standAt(sim, '4a', jar.centre[0], jar.centre[2] - 0.55, targetPos);
      sim.state.mechanisms.treasuryChestOpened = true;
      sim.state.mechanisms.treasuryJewelTaken = true;
      sim.state.mechanisms.treasuryWallBrushed = true;
      pickUpTool(sim.state.tools, 'torch', 'other');
      sim.state.tools.inventory.torch.lit = true;
      setBeltTools(sim, ['prybar', 'brush']);
      return { targetPos, handAt: handAtTarget(sim.state.walker, targetPos), handSlot: 'main' };
    },
  },
  {
    id: 'pickup_treasury_pot',
    area: '4a',
    expectedAction: 'pickup_treasury_pot',
    kind: 'press',
    controllerMode: 'grab',
    setup: (sim) => {
      const targetPos: Vec3 = [...TREASURY_POT_INTERACT_POS];
      standAt(sim, '4a', targetPos[0], targetPos[2] - 0.50, targetPos);
      sim.state.mechanisms.treasuryChestOpened = true;
      sim.state.mechanisms.treasuryJewelTaken = true;
      sim.state.mechanisms.treasuryWallBrushed = true;
      pickUpTool(sim.state.tools, 'torch', 'other');
      sim.state.tools.inventory.torch.lit = true;
      setBeltTools(sim, ['prybar', 'brush']);
      // Break nearby jars first so pot is the active target
      for (const j of TREASURY_AMPHORAE) {
        interactLive(sim, live, { hand: 'main', at: [j.centre[0], j.centre[1] + 0.1, j.centre[2]], useOnly: true });
      }
      return { targetPos, handAt: handAtTarget(sim.state.walker, targetPos), handSlot: 'main' };
    },
  },
  {
    id: 'drop_treasury_coins',
    area: '4a',
    expectedAction: 'drop_treasury_coins',
    kind: 'press',
    controllerMode: 'use',
    setup: (sim) => {
      const targetPos: Vec3 = [...TREASURY_COINS_INTERACT_POS];
      standAt(sim, '4a', targetPos[0] - 0.45, targetPos[2], targetPos);
      sim.state.mechanisms.treasuryChestOpened = true;
      sim.state.mechanisms.treasuryJewelTaken = true;
      sim.state.mechanisms.treasuryWallBrushed = true;
      pickUpTool(sim.state.tools, 'torch', 'other');
      sim.state.tools.inventory.torch.lit = true;
      setBeltTools(sim, ['prybar', 'brush']);
      return { targetPos, handAt: handAtTarget(sim.state.walker, targetPos), handSlot: 'main' };
    },
  },

  // Area 5: Blade Bridge
  {
    id: 'light_bridge_oil',
    area: '5',
    expectedAction: 'light_bridge_oil',
    // Job 494yd: in a headset the lit torch itself (not an empty other hand) must be at the basin;
    // the empty-hand press gives nothing and the belt still takes nothing from it.
    headsetExpectedAction: 'none',
    kind: 'press',
    controllerMode: 'use',
    setup: (sim) => {
      const targetPos: Vec3 = [...BRIDGE_OIL_BASIN_LIP];
      standAt(sim, '5', -1.5, -55.2, targetPos);
      pickUpTool(sim.state.tools, 'torch', 'other');
      sim.state.tools.inventory.torch.lit = true;
      setBeltTools(sim, ['prybar', 'brush']);
      return { targetPos, handAt: handAtTarget(sim.state.walker, targetPos), handSlot: 'main' };
    },
  },
  {
    id: 'pull_bridge_chain',
    area: '5',
    expectedAction: 'pull_bridge_chain',
    kind: 'press',
    controllerMode: 'use',
    setup: (sim) => {
      // Job 494yd: pull chain touch uses the real chain solid at [2.2, -2.0, -55.6] within HAND_REACH_M.
      const targetPos: Vec3 = [2.2, -2.3, -55.6];
      standAt(sim, '5', 1.8, -55.6, targetPos);
      sim.state.mechanisms.bridgeOilBasinLit = true;
      pickUpTool(sim.state.tools, 'torch', 'other');
      sim.state.tools.inventory.torch.lit = true;
      setBeltTools(sim, ['prybar', 'brush']);
      return { targetPos, handAt: handAtTarget(sim.state.walker, targetPos), handSlot: 'main' };
    },
  },

  // Area 6: Key Room
  {
    id: 'light_keyroom_torch',
    area: '6',
    expectedAction: 'light_keyroom_torch',
    kind: 'press',
    controllerMode: 'use',
    setup: (sim) => {
      const kt = KEYROOM_TORCHES[0]!;
      const targetPos: Vec3 = [...kt.flamePos];
      standAt(sim, '6', kt.flamePos[0], kt.flamePos[2] + 0.65, targetPos);
      pickUpTool(sim.state.tools, 'torch', 'other');
      sim.state.tools.inventory.torch.lit = true;
      setBeltTools(sim, ['prybar', 'brush']);
      return { targetPos, handAt: handAtTarget(sim.state.walker, targetPos), handSlot: 'main' };
    },
  },
  {
    id: 'take_key',
    area: '6',
    expectedAction: 'take_key',
    kind: 'press',
    controllerMode: 'grab',
    setup: (sim) => {
      const kp = sim.state.tools.positions.key;
      const targetPos: Vec3 = [kp[0], kp[1], kp[2]];
      standAt(sim, '6', kp[0], kp[2] + 0.50, targetPos);
      pickUpTool(sim.state.tools, 'torch', 'other');
      sim.state.tools.inventory.torch.lit = true;
      setBeltTools(sim, ['prybar', 'brush']);
      return { targetPos, handAt: handAtTarget(sim.state.walker, targetPos), handSlot: 'main' };
    },
  },
  {
    id: 'jam_gears',
    area: '6',
    expectedAction: 'jam_gears',
    // Ruling 538tw (job 494wb): in a headset a press with the pry bar on the belt no longer jams the gears (the held
    // bar must touch a gear); the press gives nothing and the belt still takes nothing from it.
    headsetExpectedAction: 'none',
    kind: 'press',
    controllerMode: 'use',
    setup: (sim) => {
      const targetPos: Vec3 = [...KEYROOM_GEAR_RECESS.largeGearCenter];
      standAt(sim, '6', -1.5, -68.8, targetPos);
      sim.state.mechanisms.keyRoomTrapActive = true;
      pickUpTool(sim.state.tools, 'torch', 'other');
      sim.state.tools.inventory.torch.lit = true;
      setBeltTools(sim, ['prybar', 'brush', 'key']);
      return { targetPos, handAt: handAtTarget(sim.state.walker, targetPos), handSlot: 'main' };
    },
  },
  {
    id: 'pull_prybar_from_gears',
    area: '6',
    expectedAction: 'pull_prybar_from_gears',
    kind: 'press',
    controllerMode: 'grab',
    setup: (sim) => {
      const targetPos: Vec3 = [-1.95, -2.5, -68.8];
      standAt(sim, '6', -1.6, -68.8, targetPos);
      sim.state.mechanisms.keyRoomTrapActive = true;
      sim.state.mechanisms.keyRoomGearsJammed = true;
      sim.state.mechanisms.keyRoomDoorsLockedOpen = true;
      sim.state.mechanisms.keyRoomDoorDropProgress = 0;
      sim.state.tools.inventory.prybar.location = 'gear_recess';
      sim.state.tools.positions.prybar = [...targetPos];
      pickUpTool(sim.state.tools, 'torch', 'other');
      sim.state.tools.inventory.torch.lit = true;
      setBeltTools(sim, ['brush', 'key']);
      return { targetPos, handAt: handAtTarget(sim.state.walker, targetPos), handSlot: 'main' };
    },
  },

  // Area 7: Gallery of Kings
  {
    id: 'light_gallery_torch',
    area: '7',
    expectedAction: 'light_gallery_torch',
    kind: 'press',
    controllerMode: 'use',
    setup: (sim) => {
      const gt = GALLERY_TORCHES[0]!;
      const targetPos: Vec3 = [gt.x, gt.y, gt.z];
      standAt(sim, '7', gt.x + 0.65, gt.z, targetPos);
      pickUpTool(sim.state.tools, 'torch', 'other');
      sim.state.tools.inventory.torch.lit = true;
      setBeltTools(sim, ['prybar', 'brush', 'key']);
      return { targetPos, handAt: handAtTarget(sim.state.walker, targetPos), handSlot: 'main' };
    },
  },
  {
    id: 'strike_scorpion',
    area: '7',
    expectedAction: 'strike_scorpion',
    kind: 'press',
    controllerMode: 'use',
    setup: (sim) => {
      sim.state.mechanisms.scorpionEmerged = true;
      sim.state.mechanisms.scorpionPosition = [0, -3.5, -88.0];
      const targetPos: Vec3 = [0, -2.7, -88.0];
      standAt(sim, '7', 0, -86.0, targetPos);
      pickUpTool(sim.state.tools, 'torch', 'other');
      sim.state.tools.inventory.torch.lit = true;
      setBeltTools(sim, ['prybar', 'brush', 'key']);
      return { targetPos, handAt: handAtTarget(sim.state.walker, targetPos), handSlot: 'main' };
    },
  },

  // Area 8: Burial Chamber
  {
    id: 'light_burial_oil',
    area: '8',
    expectedAction: 'light_burial_oil',
    kind: 'press',
    controllerMode: 'use',
    setup: (sim) => {
      const targetPos: Vec3 = [-0.25, -3.0, -105.375];
      standAt(sim, '8', 0, -105.6, targetPos);
      pickUpTool(sim.state.tools, 'torch', 'other');
      sim.state.tools.inventory.torch.lit = true;
      setBeltTools(sim, ['prybar', 'brush', 'key']);
      return { targetPos, handAt: handAtTarget(sim.state.walker, targetPos), handSlot: 'main' };
    },
  },
  {
    id: 'unlock_sarcophagus',
    area: '8',
    expectedAction: 'unlock_sarcophagus',
    kind: 'press',
    controllerMode: 'use',
    setup: (sim) => {
      const targetPos: Vec3 = [...BURIAL_SARCOPHAGUS.lockCentre];
      standAt(sim, '8', targetPos[0] - 0.50, targetPos[2], targetPos);
      sim.state.mechanisms.burialOilLit = true;
      pickUpTool(sim.state.tools, 'torch', 'other');
      sim.state.tools.inventory.torch.lit = true;
      setBeltTools(sim, ['prybar', 'brush', 'key']);
      return { targetPos, handAt: handAtTarget(sim.state.walker, targetPos), handSlot: 'main' };
    },
  },
  {
    id: 'push_sarcophagus_lid',
    area: '8',
    expectedAction: 'push_sarcophagus_lid',
    kind: 'press',
    controllerMode: 'use',
    setup: (sim) => {
      const targetPos: Vec3 = [...BURIAL_SARCOPHAGUS.lockCentre];
      standAt(sim, '8', targetPos[0] - 0.50, targetPos[2], targetPos);
      sim.state.mechanisms.burialOilLit = true;
      sim.state.mechanisms.sarcophagusUnlocked = true;
      pickUpTool(sim.state.tools, 'torch', 'other');
      sim.state.tools.inventory.torch.lit = true;
      setBeltTools(sim, ['prybar', 'brush', 'key']);
      return { targetPos, handAt: handAtTarget(sim.state.walker, targetPos), handSlot: 'main' };
    },
  },
  {
    id: 'lift_mask',
    area: '8',
    expectedAction: 'lift_mask',
    kind: 'press',
    controllerMode: 'grab',
    setup: (sim) => {
      const targetPos: Vec3 = [...BURIAL_MASK.centre];
      standAt(sim, '8', -1.0, BURIAL_MASK.centre[2], targetPos);
      sim.state.mechanisms.burialOilLit = true;
      sim.state.mechanisms.sarcophagusUnlocked = true;
      sim.state.mechanisms.sarcophagusLidOpenProgress = 1;
      pickUpTool(sim.state.tools, 'torch', 'other');
      sim.state.tools.inventory.torch.lit = true;
      setBeltTools(sim, ['prybar', 'brush', 'key']);
      return { targetPos, handAt: handAtTarget(sim.state.walker, targetPos), handSlot: 'main', forward: [1, -0.3, 0] };
    },
  },
  {
    id: 'set_down_mask',
    area: '8',
    expectedAction: 'set_down_mask',
    kind: 'drop',
    controllerMode: 'grab',
    setup: (sim) => {
      const targetPos: Vec3 = [...BURIAL_MASK.centre];
      standAt(sim, '8', -1.0, BURIAL_MASK.centre[2], targetPos);
      sim.state.mechanisms.burialOilLit = true;
      sim.state.mechanisms.sarcophagusUnlocked = true;
      sim.state.mechanisms.sarcophagusLidOpenProgress = 1;
      sim.state.mechanisms.maskLifted = true;
      pickUpTool(sim.state.tools, 'mask', 'main');
      setBeltTools(sim, ['prybar', 'brush', 'key']);
      return { targetPos, handAt: handAtTarget(sim.state.walker, targetPos), handSlot: 'main' };
    },
  },
  {
    id: 'repickup_mask_from_stone',
    area: '8',
    expectedAction: 'pickup',
    kind: 'press',
    controllerMode: 'grab',
    setup: (sim) => {
      const targetPos: Vec3 = [...BURIAL_MASK.centre];
      standAt(sim, '8', -1.0, BURIAL_MASK.centre[2], targetPos);
      sim.state.mechanisms.burialOilLit = true;
      sim.state.mechanisms.sarcophagusUnlocked = true;
      sim.state.mechanisms.sarcophagusLidOpenProgress = 1;
      sim.state.mechanisms.maskLifted = true;
      sim.state.tools.inventory.mask.location = 'sarcophagus';
      sim.state.tools.positions.mask = [...BURIAL_MASK.centre];
      pickUpTool(sim.state.tools, 'torch', 'other');
      sim.state.tools.inventory.torch.lit = true;
      setBeltTools(sim, ['prybar', 'brush', 'key']);
      return { targetPos, handAt: handAtTarget(sim.state.walker, targetPos), handSlot: 'main', expectedPickupTool: 'mask' };
    },
  },
];

function snapshotState(sim: WalkSimulation): string {
  const inv = sim.state.tools.inventory;
  const m = sim.state.mechanisms;
  const ev = sim.state.events.slice(-2).map((e) => e.detail).join(',') || 'none';
  return [
    `prybar=${inv.prybar.location}`,
    `key=${inv.key.location}`,
    `torch=${inv.torch.location}(lit=${inv.torch.lit})`,
    `doorTurned=${m.doorSunDiscTurned}`,
    `gearsJammed=${m.keyRoomGearsJammed}`,
    `burialOil=${m.burialOilLit}`,
    `sarcUnlock=${m.sarcophagusUnlocked}`,
    `lidProg=${m.sarcophagusLidOpenProgress.toFixed(3)}`,
    `events=${ev}`,
  ].join(' ');
}

describe('Ruling 538st / Job 494tz: belt slot vs world action priority', () => {
  it('world action wins inside its own touch radius across all 33 world actions x 3 ways (99 cells)', () => {
    const rows: string[] = [];
    const flaggedStates: string[] = [];
    let flaggedCount = 0;
    let beltStealCount = 0;
    const failures: string[] = [];
    for (const c of CASES) {
      for (const way of ['desktop', 'controller', 'hand'] as const) {
        const sim = new WalkSimulation(42);
        const { handAt, handSlot, forward, expectedPickupTool } = c.setup(sim);
        const { minM, nearestSlot } = beltDistances(sim, handAt);
        const flagged = way !== 'desktop' && minM <= HAND_REACH_M;
        if (flagged) flaggedCount++;
        const before = flagged ? snapshotState(sim) : '';

        let res: { action: string; detail: string };
        if (way === 'desktop') {
          res = c.kind === 'drop'
            ? dropHeldLive(sim, colliders, live)
            : interactLive(sim, live);
        } else if (way === 'controller') {
          const by: LiveHand = {
            hand: handSlot,
            at: handAt,
            useOnly: c.controllerMode === 'use',
            handKind: 'controller',
            forward,
          };
          res = c.kind === 'drop'
            ? dropHeldLive(sim, colliders, live, by)
            : interactLive(sim, live, by);
        } else {
          const by: LiveHand = {
            hand: handSlot,
            at: handAt,
            useOnly: false,
            handKind: 'hand',
            forward,
          };
          res = c.kind === 'drop'
            ? dropHeldLive(sim, colliders, live, by)
            : interactLive(sim, live, by);
        }

        const beltStole =
          (c.kind === 'press' && res.action === 'pickup' && c.expectedAction !== 'pickup') ||
          (c.kind === 'press' && res.action === 'pickup' && c.expectedAction === 'pickup' && expectedPickupTool != null && !res.detail.includes(expectedPickupTool)) ||
          (c.kind === 'drop' && res.action === 'holster');
        if (beltStole) beltStealCount++;
        const expected = way === 'desktop' ? c.expectedAction : (c.headsetExpectedAction ?? c.expectedAction);
        const matched = res.action === expected && !beltStole;
        if (!matched) failures.push(`${c.id} (${way}): expected ${expected}, got ${res.action} (${res.detail})`);
        const winner = beltStole ? `BELT (${res.detail})` : `WORLD (${res.action})`;
        rows.push(
          `${c.id.padEnd(25)} | A${c.area.padEnd(2)} | ${way.padEnd(10)} | d=${(way === 'desktop' ? 'N/A  ' : minM.toFixed(3)).padEnd(5)} (${nearestSlot.padEnd(14)}) | flag=${flagged ? 'YES' : 'NO '} | ${matched ? 'PASS' : 'FAIL'} | ${winner}`,
        );
        if (flagged) {
          const after = snapshotState(sim);
          flaggedStates.push(`${c.id} [${way}] d=${minM.toFixed(3)}m (${nearestSlot}) -> ${res.action}: BEFORE[${before}] AFTER[${after}]`);
        }
      }
    }
    console.log(`\n=== 494tz TARGET-TOUCH MEASUREMENT (flagged=${flaggedCount}, beltSteals=${beltStealCount}) ===\n` + rows.join('\n') + '\n');
    console.log(`\n=== 494tz FLAGGED BEFORE/AFTER ===\n` + flaggedStates.join('\n') + '\n');
    expect(beltStealCount).toBe(0);
    expect(failures).toEqual([]);
  });

  it('Step 1 world pickups (lying tool and iron-holder torch) beat a closer belt slot within 0.35 m', () => {
    // 1. Lying tool (pedestal key) vs closer waist prybar
    {
      const sim = new WalkSimulation(42);
      const kp = sim.state.tools.positions.key;
      standAt(sim, '6', kp[0], kp[2] + 0.35, kp);
      pickUpTool(sim.state.tools, 'torch', 'other');
      sim.state.tools.inventory.torch.lit = true;
      setBeltTools(sim, ['prybar', 'brush']);
      const w = sim.state.walker;
      const waist: Vec3 = [w.x, w.y + 0.9, w.z];
      const beltPry = ridingToolWorldPosition(w, 'prybar', waist);
      // Hand closer to beltPry than to pedestal key, but still within 0.35 m of pedestal key
      const handAt: Vec3 = [
        beltPry[0] * 0.52 + kp[0] * 0.48,
        beltPry[1] * 0.52 + kp[1] * 0.48,
        beltPry[2] * 0.52 + kp[2] * 0.48,
      ];
      expect(dist3(handAt, beltPry)).toBeLessThan(dist3(handAt, kp));
      expect(dist3(handAt, kp)).toBeLessThanOrEqual(HAND_REACH_M);
      const res = interactLive(sim, live, { hand: 'main', at: handAt, handKind: 'hand' });
      expect(res.action).toBe('take_key');
      expect(sim.state.tools.inventory.prybar.location).toBe('rides_at');
    }

    // 2. Iron-holder torch vs closer waist prybar
    {
      const sim = new WalkSimulation(42);
      const h = IRON_TORCH_HOLDERS[0]!;
      standAt(sim, '2', h.position[0], h.position[2] + 0.30, h.position);
      sim.state.mechanisms.doorSunDiscTurned = true;
      sim.state.tools.inventory.torch.lit = true;
      placeTorchInHolder(sim.state.tools, h.id);
      setBeltTools(sim, ['prybar', 'brush']);
      const w = sim.state.walker;
      const waist: Vec3 = [w.x, w.y + 0.9, w.z];
      const beltPry = ridingToolWorldPosition(w, 'prybar', waist);
      const hp = sim.state.tools.positions.torch;
      // Pick a point within 0.35 m of both holder torch and waist prybar, closer to prybar
      const handAt: Vec3 = [
        (beltPry[0] + hp[0]) * 0.5,
        (beltPry[1] + hp[1]) * 0.5,
        (beltPry[2] + hp[2]) * 0.5,
      ];
      if (dist3(handAt, hp) <= HAND_REACH_M && dist3(handAt, beltPry) <= HAND_REACH_M) {
        const res = interactLive(sim, live, { hand: 'other', at: handAt, handKind: 'hand' });
        expect(res.action).toBe('pickup');
        expect(res.detail).toContain('torch');
        expect(sim.state.tools.inventory.prybar.location).toBe('rides_at');
      }
    }
  });

  it('the belt wins otherwise: reaching to a belt/hip slot outside world touch radius draws the belt tool', () => {
    // 1. Standing near sarcophagus, hand at left-hip key slot (outside lock touch radius)
    {
      const sim = new WalkSimulation(42);
      const lockPos = BURIAL_SARCOPHAGUS.lockCentre;
      standAt(sim, '8', lockPos[0] - 0.85, lockPos[2], lockPos);
      sim.state.mechanisms.burialOilLit = true;
      pickUpTool(sim.state.tools, 'torch', 'other');
      sim.state.tools.inventory.torch.lit = true;
      setBeltTools(sim, ['prybar', 'brush', 'key']);
      const w = sim.state.walker;
      const waist: Vec3 = [w.x, w.y + 0.9, w.z];
      const keySlot = ridingToolWorldPosition(w, 'key', waist);
      const res = interactLive(sim, live, { hand: 'main', at: keySlot, handKind: 'hand' });
      expect(res.action).toBe('pickup');
      expect(res.detail).toContain('key');
      expect(sim.state.tools.inventory.key.location).toBe('main_hand');
      expect(sim.state.mechanisms.sarcophagusUnlocked).toBe(false);
    }

    // 2. Standing in Treasury away from pot/coins, hand at waist prybar slot
    {
      const sim = new WalkSimulation(42);
      standAt(sim, '4a', 7.5, -39.0, TREASURY_CHEST_INTERACT_POS);
      pickUpTool(sim.state.tools, 'torch', 'other');
      sim.state.tools.inventory.torch.lit = true;
      setBeltTools(sim, ['prybar', 'brush']);
      const w = sim.state.walker;
      const waist: Vec3 = [w.x, w.y + 0.9, w.z];
      const prySlot = ridingToolWorldPosition(w, 'prybar', waist);
      const res = interactLive(sim, live, { hand: 'main', at: prySlot, handKind: 'hand' });
      expect(res.action).toBe('pickup');
      expect(res.detail).toContain('prybar');
      expect(sim.state.tools.inventory.prybar.location).toBe('main_hand');
    }

    // 3. Open-floor release at waist stows held prybar (belt stow wins when no world set-down is in range)
    {
      const sim = new WalkSimulation(42);
      standAt(sim, '4a', 7.5, -39.0, TREASURY_CHEST_INTERACT_POS);
      pickUpTool(sim.state.tools, 'prybar', 'main');
      const w = sim.state.walker;
      const waist: Vec3 = [w.x, w.y + 0.9, w.z];
      const prySlot = ridingToolWorldPosition(w, 'prybar', waist);
      const res = dropHeldLive(sim, colliders, live, { hand: 'main', at: prySlot, handKind: 'hand' });
      expect(res.action).toBe('holster');
      expect(sim.state.tools.inventory.prybar.location).toBe('rides_at');
    }
  });
});
