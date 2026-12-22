// Ruling 538rb: tracked-hands held-tool touch uses from Area 2 (Tomb Front) to Area 8 (Burial Chamber).
// A held tool touching its valid target counts as a use without a new pinch-close event, by the same
// 0-tick immediate touch rule and tool-length 3D radii as campTouchUse.ts.
// Every target has both a passing test and a negative test (wrong tool or unlit torch does nothing).
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'fs';
import { resolve } from 'path';
import { buildLayoutColliders } from '../scenes/colliders';
import { WalkSimulation } from './simulation';
import { liveNumbers, TREASURY_CHEST_INTERACT_POS } from './live-step';
import {
  newSessionRigState,
  sessionNumbers,
  stepSessionFrame,
  type SessionSample,
  type SessionHandSample,
} from './session-input';
import { RAMP_BRAZIER, RAMP_TRAP_STONE, RAMP_WALL_TORCHES } from '../world/ramp/spec';
import { PILLARS_OIL_TROUGHS } from '../world/pillars/spec';
import { BRIDGE_SOLIDS } from '../world/bridge/spec';
import { KEYROOM_GEAR_RECESS } from '../world/keyroom/spec';
import { BURIAL_FIRE_TROUGHS, BURIAL_SARCOPHAGUS } from '../world/burial/spec';

const config = JSON.parse(readFileSync(resolve(process.cwd(), 'config/showcase.json'), 'utf8'));
const colliders = buildLayoutColliders();
const live = liveNumbers(config);
const numbers = sessionNumbers(config);
const EYE = live.eyeHeightM;
const ID_QUAT: readonly [number, number, number, number] = [0, 0, 0, 1];

function hand(position: readonly [number, number, number]): SessionHandSample {
  return {
    kind: 'hand',
    position: [position[0], position[1], position[2]],
    quaternion: ID_QUAT,
    squeeze: 0,
    pinch: 1, // already pinched holding a tool — no new pinch-close edge
    stick: [0, 0],
    stickPressed: false,
  };
}

function sample(
  leftPos: readonly [number, number, number],
  rightPos: readonly [number, number, number],
): SessionSample {
  return {
    head: { position: [0, EYE, 0], quaternion: ID_QUAT },
    left: hand(leftPos),
    right: hand(rightPos),
  };
}

/** Converts a desired world point into local session coordinates for a walker facing -Z (yaw = 0). */
function localFor(
  sim: WalkSimulation,
  world: readonly [number, number, number],
): readonly [number, number, number] {
  return [
    world[0] - sim.state.walker.x,
    world[1] - sim.state.walker.y,
    world[2] - sim.state.walker.z,
  ];
}

function setupRig(sim: WalkSimulation, areaId: string, x: number, y: number, z: number) {
  const st = newSessionRigState();
  sim.state.areaId = areaId as any;
  sim.state.walker.x = x;
  sim.state.walker.y = y;
  sim.state.walker.z = z;
  sim.state.walker.yaw = 0;
  st.closed.main = true;
  st.closed.other = true;
  return st;
}

describe('Ruling 538rb: tracked-hands held-tool touch uses (Areas 2 to 8)', () => {
  // 1. Area 2: Tomb Front door seal
  it('Area 2 door seal: opens when tracked hand holding sun disc touches socket without releasing pinch', () => {
    const sim = new WalkSimulation();
    const st = setupRig(sim, '2', 0, 0, 1.05);
    const inv = sim.state.tools.inventory;
    inv.torch.location = 'other_hand';
    inv.torch.lit = true;
    inv.prybar.location = 'rides_at';
    inv.brush.location = 'rides_at';
    inv.disc.location = 'main_hand';

    const res = stepSessionFrame(
      sim, colliders, live, numbers, st,
      sample([-0.25, 1.0, -0.2], localFor(sim, [0, 0.9, 0.32])),
      1,
    );
    expect(sim.state.mechanisms.doorSunDiscTurned).toBe(true);
    expect(sim.state.mechanisms.doorSunDiscFitted).toBe(true);
    expect(res.actions.some((a) => a.action === 'door_open' && a.hand === 'main')).toBe(true);
  });

  it('Area 2 door seal (negative): touching socket with wrong tool (pry bar) does nothing', () => {
    const sim = new WalkSimulation();
    const st = setupRig(sim, '2', 0, 0, 1.05);
    const inv = sim.state.tools.inventory;
    inv.torch.location = 'other_hand';
    inv.torch.lit = true;
    inv.prybar.location = 'main_hand';
    inv.brush.location = 'rides_at';
    inv.disc.location = 'rides_at';

    const res = stepSessionFrame(
      sim, colliders, live, numbers, st,
      sample([-0.25, 1.0, -0.2], localFor(sim, [0, 0.9, 0.32])),
      1,
    );
    expect(sim.state.mechanisms.doorSunDiscTurned).toBe(false);
    expect(res.actions.some((a) => a.action === 'door_open')).toBe(false);
  });

  // 2a. Area 3: Entry Ramp brazier
  it('Area 3 ramp brazier: lights when tracked hand holding lit torch touches brazier', () => {
    const sim = new WalkSimulation();
    const st = setupRig(sim, '3', 0.8, -0.675, -5.4);
    sim.state.tools.inventory.torch.location = 'other_hand';
    sim.state.tools.inventory.torch.lit = true;

    const res = stepSessionFrame(
      sim, colliders, live, numbers, st,
      sample(localFor(sim, RAMP_BRAZIER.firePoint), [0.25, 1.0, -0.2]),
      1,
    );
    expect(sim.state.mechanisms.rampBrazierLit).toBe(true);
    expect(res.actions.some((a) => a.action === 'light_ramp_brazier' && a.hand === 'other')).toBe(true);
  });

  it('Area 3 ramp brazier (negative): unlit torch or pry bar touching brazier does nothing', () => {
    const sim = new WalkSimulation();
    const st = setupRig(sim, '3', 0.8, -0.675, -5.4);
    sim.state.tools.inventory.torch.location = 'other_hand';
    sim.state.tools.inventory.torch.lit = false;
    sim.state.tools.inventory.prybar.location = 'main_hand';

    const res = stepSessionFrame(
      sim, colliders, live, numbers, st,
      sample(localFor(sim, RAMP_BRAZIER.firePoint), localFor(sim, RAMP_BRAZIER.firePoint)),
      1,
    );
    expect(sim.state.mechanisms.rampBrazierLit).toBe(false);
    expect(res.actions.some((a) => a.action === 'light_ramp_brazier')).toBe(false);
  });

  // 2b. Area 3: Entry Ramp 3 wall torches
  it('Area 3 ramp wall torches: all three light when tracked hand holding lit torch touches each sconce', () => {
    const sim = new WalkSimulation();
    const st = setupRig(sim, '3', -1.2, -1.9, -15.2);
    sim.state.tools.inventory.torch.location = 'other_hand';
    sim.state.tools.inventory.torch.lit = true;

    for (let i = 0; i < RAMP_WALL_TORCHES.length; i++) {
      const t = RAMP_WALL_TORCHES[i];
      sim.state.walker.x = t.side === 'left' ? -1.2 : 1.2;
      sim.state.walker.y = t.firePoint[1] - 2.0;
      sim.state.walker.z = t.firePoint[2];
      const res = stepSessionFrame(
        sim, colliders, live, numbers, st,
        sample(localFor(sim, t.firePoint), [0.25, 1.0, -0.2]),
        1,
      );
      expect(sim.state.mechanisms.rampWallTorchesLit[i]).toBe(true);
      expect(res.actions.some((a) => a.action === 'light_ramp_wall_torch' && a.hand === 'other')).toBe(true);
    }
  });

  it('Area 3 ramp wall torches (negative): unlit torch touching wall sconce does nothing', () => {
    const sim = new WalkSimulation();
    const t = RAMP_WALL_TORCHES[0];
    const st = setupRig(sim, '3', -1.2, t.firePoint[1] - 2.0, t.firePoint[2]);
    sim.state.tools.inventory.torch.location = 'other_hand';
    sim.state.tools.inventory.torch.lit = false;

    const res = stepSessionFrame(
      sim, colliders, live, numbers, st,
      sample(localFor(sim, t.firePoint), [0.25, 1.0, -0.2]),
      1,
    );
    expect(sim.state.mechanisms.rampWallTorchesLit[0]).toBe(false);
    expect(res.actions.some((a) => a.action === 'light_ramp_wall_torch')).toBe(false);
  });

  // 2c. Area 3: Entry Ramp dart trap stone
  it('Area 3 dart trap stone: presses when tracked hand holding pry bar touches stone from beside it', () => {
    const sim = new WalkSimulation();
    const st = setupRig(sim, '3', -0.8, -0.975, -7.8);
    sim.state.tools.inventory.prybar.location = 'main_hand';

    const res = stepSessionFrame(
      sim, colliders, live, numbers, st,
      sample([-0.25, 1.0, -0.2], localFor(sim, RAMP_TRAP_STONE.centre)),
      1,
    );
    expect(sim.state.mechanisms.dartStonePressed).toBe(true);
    expect(res.actions.some((a) => a.action === 'press_dart_stone_prybar' && a.hand === 'main')).toBe(true);
  });

  it('Area 3 dart trap stone (negative): wrong tool (lit torch) touching stone does nothing', () => {
    const sim = new WalkSimulation();
    const st = setupRig(sim, '3', -0.8, -0.975, -7.8);
    sim.state.tools.inventory.torch.location = 'main_hand';
    sim.state.tools.inventory.torch.lit = true;
    sim.state.tools.inventory.prybar.location = 'rides_at';

    const res = stepSessionFrame(
      sim, colliders, live, numbers, st,
      sample([-0.25, 1.0, -0.2], localFor(sim, RAMP_TRAP_STONE.centre)),
      1,
    );
    expect(sim.state.mechanisms.dartStonePressed).toBe(false);
    expect(res.actions.some((a) => a.action === 'press_dart_stone_prybar')).toBe(false);
  });

  // 3. Area 4: Hall of Pillars oil troughs
  it('Area 4 Hall of Pillars oil troughs: lights when tracked hand holding lit torch touches trough', () => {
    const sim = new WalkSimulation();
    const trough = PILLARS_OIL_TROUGHS[0];
    const st = setupRig(sim, '4', -1.8, -3.5, -29.6);
    sim.state.tools.inventory.torch.location = 'other_hand';
    sim.state.tools.inventory.torch.lit = true;

    const touchPt: readonly [number, number, number] = [trough.centre[0], trough.centre[1] + 0.35, -29.6];
    const res = stepSessionFrame(
      sim, colliders, live, numbers, st,
      sample(localFor(sim, touchPt), [0.25, 1.0, -0.2]),
      1,
    );
    expect(sim.state.mechanisms.pillarsOilLit).toBe(true);
    expect(res.actions.some((a) => a.action === 'light_pillars_oil' && a.hand === 'other')).toBe(true);
  });

  it('Area 4 Hall of Pillars oil troughs (negative): unlit torch or pry bar touching trough does nothing', () => {
    const sim = new WalkSimulation();
    const trough = PILLARS_OIL_TROUGHS[0];
    const st = setupRig(sim, '4', -1.8, -3.5, -29.6);
    sim.state.tools.inventory.torch.location = 'other_hand';
    sim.state.tools.inventory.torch.lit = false;
    sim.state.tools.inventory.prybar.location = 'main_hand';

    const touchPt: readonly [number, number, number] = [trough.centre[0], trough.centre[1] + 0.35, -29.6];
    const res = stepSessionFrame(
      sim, colliders, live, numbers, st,
      sample(localFor(sim, touchPt), localFor(sim, touchPt)),
      1,
    );
    expect(sim.state.mechanisms.pillarsOilLit).toBe(false);
    expect(res.actions.some((a) => a.action === 'light_pillars_oil')).toBe(false);
  });

  // 4a. Area 4a: Treasury chest
  it('Area 4a Treasury chest: pries open when tracked hand holding pry bar touches hero chest from inside room', () => {
    const sim = new WalkSimulation();
    const st = setupRig(
      sim, '4a',
      TREASURY_CHEST_INTERACT_POS[0] - 0.7,
      -3.5,
      TREASURY_CHEST_INTERACT_POS[2],
    );
    sim.state.tools.inventory.prybar.location = 'main_hand';

    const res = stepSessionFrame(
      sim, colliders, live, numbers, st,
      sample([-0.25, 1.0, -0.2], localFor(sim, TREASURY_CHEST_INTERACT_POS)),
      1,
    );
    expect(sim.state.mechanisms.treasuryChestOpened).toBe(true);
    expect(res.actions.some((a) => a.action === 'pry_treasury_chest' && a.hand === 'main')).toBe(true);
  });

  it('Area 4a Treasury chest (negative): wrong tool (brush) touching hero chest does nothing', () => {
    const sim = new WalkSimulation();
    const st = setupRig(
      sim, '4a',
      TREASURY_CHEST_INTERACT_POS[0] - 0.7,
      -3.5,
      TREASURY_CHEST_INTERACT_POS[2],
    );
    sim.state.tools.inventory.brush.location = 'main_hand';
    sim.state.tools.inventory.prybar.location = 'rides_at';

    const res = stepSessionFrame(
      sim, colliders, live, numbers, st,
      sample([-0.25, 1.0, -0.2], localFor(sim, TREASURY_CHEST_INTERACT_POS)),
      1,
    );
    expect(sim.state.mechanisms.treasuryChestOpened).toBe(false);
    expect(res.actions.some((a) => a.action === 'pry_treasury_chest')).toBe(false);
  });

  // 4b. Area 4a: Treasury relief wall
  it('Area 4a Treasury relief wall: brushes clear when tracked hand holding brush touches relief wall', () => {
    const sim = new WalkSimulation();
    const st = setupRig(sim, '4a', 8.5, -3.5, -41.4);
    sim.state.tools.inventory.brush.location = 'main_hand';

    const res = stepSessionFrame(
      sim, colliders, live, numbers, st,
      sample([-0.25, 1.0, -0.2], localFor(sim, [8.5, -2.2, -42.195])),
      1,
    );
    expect(sim.state.mechanisms.treasuryWallBrushed).toBe(true);
    expect(res.actions.some((a) => a.action === 'brush_treasury_wall' && a.hand === 'main')).toBe(true);
  });

  it('Area 4a Treasury relief wall (negative): wrong tool (pry bar) touching relief wall does nothing', () => {
    const sim = new WalkSimulation();
    const st = setupRig(sim, '4a', 8.5, -3.5, -41.4);
    sim.state.tools.inventory.prybar.location = 'main_hand';
    sim.state.tools.inventory.brush.location = 'rides_at';

    const res = stepSessionFrame(
      sim, colliders, live, numbers, st,
      sample([-0.25, 1.0, -0.2], localFor(sim, [8.5, -2.2, -42.195])),
      1,
    );
    expect(sim.state.mechanisms.treasuryWallBrushed).toBe(false);
    expect(res.actions.some((a) => a.action === 'brush_treasury_wall')).toBe(false);
  });

  // 5. Area 5: Blade Bridge oil basin
  it('Area 5 Blade Bridge oil basin: lights when tracked hand holding lit torch touches oil basin', () => {
    const sim = new WalkSimulation();
    const st = setupRig(sim, '5', -1.5, -3.5, -55.2);
    sim.state.tools.inventory.torch.location = 'other_hand';
    sim.state.tools.inventory.torch.lit = true;

    const res = stepSessionFrame(
      sim, colliders, live, numbers, st,
      sample(localFor(sim, BRIDGE_SOLIDS.oilBasin.centre), [0.25, 1.0, -0.2]),
      1,
    );
    expect(sim.state.mechanisms.bridgeOilBasinLit).toBe(true);
    expect(res.actions.some((a) => a.action === 'light_bridge_oil' && a.hand === 'other')).toBe(true);
  });

  it('Area 5 Blade Bridge oil basin (negative): unlit torch or pry bar touching oil basin does nothing', () => {
    const sim = new WalkSimulation();
    const st = setupRig(sim, '5', -1.5, -3.5, -55.2);
    sim.state.tools.inventory.torch.location = 'other_hand';
    sim.state.tools.inventory.torch.lit = false;
    sim.state.tools.inventory.prybar.location = 'main_hand';

    const res = stepSessionFrame(
      sim, colliders, live, numbers, st,
      sample(localFor(sim, BRIDGE_SOLIDS.oilBasin.centre), localFor(sim, BRIDGE_SOLIDS.oilBasin.centre)),
      1,
    );
    expect(sim.state.mechanisms.bridgeOilBasinLit).toBe(false);
    expect(res.actions.some((a) => a.action === 'light_bridge_oil')).toBe(false);
  });

  // 6. Area 6: Key Room gears
  it('Area 6 Key Room gears: jams when tracked hand holding pry bar touches gears while trap is active', () => {
    const sim = new WalkSimulation();
    const st = setupRig(sim, '6', -2.0, -3.5, -69.0);
    sim.state.mechanisms.keyRoomTrapActive = true;
    sim.state.tools.inventory.prybar.location = 'main_hand';

    const res = stepSessionFrame(
      sim, colliders, live, numbers, st,
      sample([-0.25, 1.0, -0.2], localFor(sim, KEYROOM_GEAR_RECESS.largeGearCenter)),
      1,
    );
    expect(sim.state.mechanisms.keyRoomGearsJammed).toBe(true);
    expect(res.actions.some((a) => a.action === 'jam_gears' && a.hand === 'main')).toBe(true);
  });

  it('Area 6 Key Room gears (negative): wrong tool (lit torch) touching gears does nothing', () => {
    const sim = new WalkSimulation();
    const st = setupRig(sim, '6', -2.0, -3.5, -69.0);
    sim.state.mechanisms.keyRoomTrapActive = true;
    sim.state.tools.inventory.torch.location = 'main_hand';
    sim.state.tools.inventory.torch.lit = true;
    sim.state.tools.inventory.prybar.location = 'rides_at';

    const res = stepSessionFrame(
      sim, colliders, live, numbers, st,
      sample([-0.25, 1.0, -0.2], localFor(sim, KEYROOM_GEAR_RECESS.largeGearCenter)),
      1,
    );
    expect(sim.state.mechanisms.keyRoomGearsJammed).toBe(false);
    expect(res.actions.some((a) => a.action === 'jam_gears')).toBe(false);
  });

  // 7a. Area 8: Burial Chamber oil channel
  it('Area 8 Burial oil channel: lights when tracked hand holding lit torch touches front trough', () => {
    const sim = new WalkSimulation();
    const st = setupRig(sim, '8', -0.25, -3.5, -105.6);
    sim.state.tools.inventory.torch.location = 'other_hand';
    sim.state.tools.inventory.torch.lit = true;

    const res = stepSessionFrame(
      sim, colliders, live, numbers, st,
      sample(localFor(sim, BURIAL_FIRE_TROUGHS.leftShort.centre), [0.25, 1.0, -0.2]),
      1,
    );
    expect(sim.state.mechanisms.burialOilLit).toBe(true);
    expect(res.actions.some((a) => a.action === 'light_burial_oil' && a.hand === 'other')).toBe(true);
  });

  it('Area 8 Burial oil channel (negative): unlit torch or key touching oil channel does nothing', () => {
    const sim = new WalkSimulation();
    const st = setupRig(sim, '8', -0.25, -3.5, -105.6);
    sim.state.tools.inventory.torch.location = 'other_hand';
    sim.state.tools.inventory.torch.lit = false;
    sim.state.tools.inventory.key.location = 'main_hand';

    const res = stepSessionFrame(
      sim, colliders, live, numbers, st,
      sample(localFor(sim, BURIAL_FIRE_TROUGHS.leftShort.centre), localFor(sim, BURIAL_FIRE_TROUGHS.leftShort.centre)),
      1,
    );
    expect(sim.state.mechanisms.burialOilLit).toBe(false);
    expect(res.actions.some((a) => a.action === 'light_burial_oil')).toBe(false);
  });

  // 7b. Area 8: Burial Chamber sarcophagus lock
  it('Area 8 Burial sarcophagus lock: unlocks when tracked hand holding tomb key touches lock', () => {
    const sim = new WalkSimulation();
    const st = setupRig(sim, '8', 0, -3.0, -108.1);
    sim.state.mechanisms.burialOilLit = true;
    sim.state.tools.inventory.key.location = 'main_hand';

    const res = stepSessionFrame(
      sim, colliders, live, numbers, st,
      sample([-0.25, 1.0, -0.2], localFor(sim, BURIAL_SARCOPHAGUS.lockCentre)),
      1,
    );
    expect(sim.state.mechanisms.sarcophagusUnlocked).toBe(true);
    expect(res.actions.some((a) => a.action === 'unlock_sarcophagus' && a.hand === 'main')).toBe(true);
  });

  it('Area 8 Burial sarcophagus lock (negative): wrong tool (pry bar) touching lock does nothing', () => {
    const sim = new WalkSimulation();
    const st = setupRig(sim, '8', 0, -3.0, -108.1);
    sim.state.mechanisms.burialOilLit = true;
    sim.state.tools.inventory.prybar.location = 'main_hand';
    sim.state.tools.inventory.key.location = 'rides_at';

    const res = stepSessionFrame(
      sim, colliders, live, numbers, st,
      sample([-0.25, 1.0, -0.2], localFor(sim, BURIAL_SARCOPHAGUS.lockCentre)),
      1,
    );
    expect(sim.state.mechanisms.sarcophagusUnlocked).toBe(false);
    expect(res.actions.some((a) => a.action === 'unlock_sarcophagus')).toBe(false);
  });
});
