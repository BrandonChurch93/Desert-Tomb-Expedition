// Ruling 538rh / 538rm (Ruling B) — 494rb + 494rm: carrying with tracked hands.
// (a) Items whose ridesAt names no place on the walker (torch :815, mask :860) go to 'ground' when a tracked hand opens.
// (b) Items whose ridesAt names a place on the walker (prybar :824, disc :833, brush :842, key :851) holster to 'rides_at'.
// (c) Wrong-tool words game-wide, in the pattern "Pick up the key." / "Pick up the pry bar.".
import { describe, it, expect } from 'vitest';
import showcaseConfig from '../../config/showcase.json';
import { WalkSimulation } from './simulation';
import {
  DOOR_SEAL_SOCKET_POS,
  TREASURY_CHEST_INTERACT_POS,
  dropHeldLive,
  liveNumbers,
} from './live-step';
import {
  newSessionRigState,
  sessionNumbers,
  stepSessionFrame,
  type SessionHandSample,
  type SessionSample,
} from './session-input';
import { buildLayoutColliders } from '../scenes/colliders';
import { holsterTool, pickUpTool } from '../hands/tools';
import { KEYROOM_GEAR_RECESS } from '../world/keyroom/spec';
import { RAMP_BRAZIER, RAMP_TRAP_STONE } from '../world/ramp/spec';

function makeHand(pos: [number, number, number], pinch = 0, squeeze = 0, kind: 'hand' | 'controller' = 'hand'): SessionHandSample {
  return {
    kind,
    position: pos,
    quaternion: [0, 0, 0, 1],
    squeeze,
    pinch,
    stick: [0, 0],
    stickPressed: false,
  };
}

function makeSample(
  headPos: [number, number, number],
  left: SessionHandSample,
  right: SessionHandSample,
): SessionSample {
  return {
    head: { position: headPos, quaternion: [0, 0, 0, 1] },
    left,
    right,
  };
}

describe('494rb / 538rm (Ruling B): mask (ridesAt none, :860) goes to ground when a tracked hand opens', () => {
  it('drops the gold burial mask to the ground when a tracked hand opens over open floor', () => {
    const sim = new WalkSimulation(42);
    const colliders = buildLayoutColliders();
    const live = liveNumbers(showcaseConfig);
    const sn = sessionNumbers(showcaseConfig);
    const st = newSessionRigState();

    sim.state.walker.x = 20;
    sim.state.walker.y = 0;
    sim.state.walker.z = 58;
    sim.state.areaId = '1';
    pickUpTool(sim.state.tools, 'mask', 'main');
    expect(sim.state.tools.inventory.mask.location).toBe('main_hand');

    const head: [number, number, number] = [0, 1.6, 0];
    // Frame 1: tracked right (main) hand closed (pinch = 1)
    stepSessionFrame(
      sim, colliders, live, sn, st,
      makeSample(head, makeHand([-0.25, 1.0, -0.25], 0), makeHand([0.25, 1.0, -0.25], 1)),
      1,
    );
    // Frame 2: tracked right (main) hand opens (pinch = 0)
    const out = stepSessionFrame(
      sim, colliders, live, sn, st,
      makeSample(head, makeHand([-0.25, 1.0, -0.25], 0), makeHand([0.25, 1.0, -0.25], 0)),
      1,
    );

    expect(sim.state.tools.inventory.mask.location).toBe('ground');
    expect(out.actions.some((a) => a.action === 'drop')).toBe(true);
  });

  it('still allows desktop Q drop (no headset hand) to drop the mask on the ground', () => {
    const sim = new WalkSimulation(42);
    const colliders = buildLayoutColliders();
    const live = liveNumbers(showcaseConfig);

    sim.state.walker.x = 20;
    sim.state.walker.z = 58;
    sim.state.areaId = '1';
    pickUpTool(sim.state.tools, 'mask', 'main');
    dropHeldLive(sim, colliders, live);
    expect(sim.state.tools.inventory.mask.location).toBe('ground');
  });
});

describe('494rb / 538rm (Ruling B): torch (:815) goes to ground away from holders; belt/satchel items (:824,:833,:842,:851) holster', () => {
  it('drops the lit torch to the ground when a tracked hand opens away from any iron holder, and lets the hand pick it back up', () => {
    const sim = new WalkSimulation(42);
    const colliders = buildLayoutColliders();
    const live = liveNumbers(showcaseConfig);
    const sn = sessionNumbers(showcaseConfig);
    const st = newSessionRigState();

    // Open camp sand, far from any iron wall holder
    sim.state.walker.x = 20;
    sim.state.walker.y = 0;
    sim.state.walker.z = 58;
    sim.state.walker.yaw = 0;
    sim.state.areaId = '1';
    pickUpTool(sim.state.tools, 'torch', 'other');
    sim.state.tools.inventory.torch.lit = true;

    const head: [number, number, number] = [0, 1.6, 0];
    // Frame 1: left (other) tracked hand holds torch closed
    stepSessionFrame(
      sim, colliders, live, sn, st,
      makeSample(head, makeHand([-0.25, 1.1, -0.30], 1), makeHand([0.25, 1.0, -0.25], 0)),
      1,
    );
    // Frame 2: left (other) tracked hand opens away from any holder -> torch goes to ground
    stepSessionFrame(
      sim, colliders, live, sn, st,
      makeSample(head, makeHand([-0.45, 1.1, -0.45], 0), makeHand([0.25, 1.0, -0.25], 0)),
      1,
    );

    expect(sim.state.tools.inventory.torch.location).toBe('ground');
    expect(sim.state.tools.torchHolderId).toBeNull();
    expect(sim.state.tools.inventory.torch.lit).toBe(true);

    // Pick torch back up from where it rests on the ground with the left tracked hand
    const tp = sim.state.tools.positions.torch;
    const localGround: [number, number, number] = [
      tp[0] - sim.state.walker.x,
      tp[1] - sim.state.walker.y,
      tp[2] - sim.state.walker.z,
    ];
    stepSessionFrame(
      sim, colliders, live, sn, st,
      makeSample(head, makeHand(localGround, 1), makeHand([0.25, 1.0, -0.25], 0)),
      1,
    );
    expect(sim.state.tools.inventory.torch.location).toBe('other_hand');
    expect(sim.state.tools.inventory.torch.lit).toBe(true);
  });

  it('holsters prybar, disc, brush, and key to rides_at when let go at the waist/hip with tracked hands', () => {
    const colliders = buildLayoutColliders();
    const live = liveNumbers(showcaseConfig);
    const sn = sessionNumbers(showcaseConfig);
    for (const id of ['prybar', 'disc', 'brush', 'key'] as const) {
      const sim = new WalkSimulation(42);
      const st = newSessionRigState();
      sim.state.walker.x = 20;
      sim.state.walker.y = 0;
      sim.state.walker.z = 58;
      sim.state.areaId = '1';
      pickUpTool(sim.state.tools, id, 'main');
      const head: [number, number, number] = [0, 1.6, 0];
      stepSessionFrame(
        sim, colliders, live, sn, st,
        makeSample(head, makeHand([-0.25, 1.0, -0.25], 0), makeHand([0.05, 1.0, -0.05], 1)),
        1,
      );
      stepSessionFrame(
        sim, colliders, live, sn, st,
        makeSample(head, makeHand([-0.25, 1.0, -0.25], 0), makeHand([0.05, 1.0, -0.05], 0)),
        1,
      );
      expect(sim.state.tools.inventory[id].location).toBe('rides_at');
    }
  });
});

describe('494rb (c): wrong-tool words game-wide in the pattern "Pick up the key." / "Pick up the pry bar."', () => {
  it('shows "Pick up the key." when touching the Area 8 sarcophagus lock with the pry bar while the key rides in the satchel', () => {
    const sim = new WalkSimulation(42);
    const colliders = buildLayoutColliders();
    const live = liveNumbers(showcaseConfig);
    const sn = sessionNumbers(showcaseConfig);
    const st = newSessionRigState();

    sim.state.walker.x = 0;
    sim.state.walker.y = -3.0;
    sim.state.walker.z = -108.4;
    sim.state.areaId = '8';
    sim.state.mechanisms.burialOilLit = true;
    pickUpTool(sim.state.tools, 'prybar', 'main');
    pickUpTool(sim.state.tools, 'key', 'other');
    holsterTool(sim.state.tools, 'key'); // key is riding in satchel, NOT in hand

    const head: [number, number, number] = [0, 1.6, 0];
    // Frame 1: main hand already holding prybar away from lock; Frame 2: touch sarcophagus lock at [0, -2.55, -109.1]
    stepSessionFrame(
      sim, colliders, live, sn, st,
      makeSample(head, makeHand([-0.25, 1.0, -0.20], 0), makeHand([0.25, 1.0, -0.20], 1)),
      1,
    );
    stepSessionFrame(
      sim, colliders, live, sn, st,
      makeSample(head, makeHand([-0.25, 1.0, -0.20], 0), makeHand([0, 0.45, -0.70], 1)),
      1,
    );

    const texts = sim.state.tools.doorSealMessages.map((m) => m.text);
    expect(texts).toContain('Pick up the key.');
    expect(sim.state.mechanisms.sarcophagusUnlocked).toBe(false);
  });

  it('shows "Pick up the pry bar." when touching Area 6 Key Room gears with the torch while the pry bar rides on the belt', () => {
    const sim = new WalkSimulation(42);
    const colliders = buildLayoutColliders();
    const live = liveNumbers(showcaseConfig);
    const sn = sessionNumbers(showcaseConfig);
    const st = newSessionRigState();

    sim.state.walker.x = KEYROOM_GEAR_RECESS.largeGearCenter[0] + 0.5;
    sim.state.walker.y = -3.5;
    sim.state.walker.z = KEYROOM_GEAR_RECESS.largeGearCenter[2];
    sim.state.areaId = '6';
    sim.state.mechanisms.keyRoomTrapActive = true;
    pickUpTool(sim.state.tools, 'prybar', 'main');
    holsterTool(sim.state.tools, 'prybar');
    pickUpTool(sim.state.tools, 'torch', 'other');
    sim.state.tools.inventory.torch.lit = true;

    const head: [number, number, number] = [0, 1.6, 0];
    const localGears: [number, number, number] = [
      KEYROOM_GEAR_RECESS.largeGearCenter[0] - sim.state.walker.x,
      KEYROOM_GEAR_RECESS.largeGearCenter[1] - sim.state.walker.y,
      KEYROOM_GEAR_RECESS.largeGearCenter[2] - sim.state.walker.z,
    ];
    st.closed.other = true;
    stepSessionFrame(
      sim, colliders, live, sn, st,
      makeSample(head, makeHand(localGears, 1), makeHand([0.45, 1.35, -0.45], 0)),
      1,
    );

    expect(sim.state.tools.doorSealMessages.map((m) => m.text)).toContain('Pick up the pry bar.');
    expect(sim.state.mechanisms.keyRoomGearsJammed).toBe(false);
  });

  it('shows "Pick up the pry bar." when touching Area 3 raised dart stone or Area 4a treasury chest with the torch', () => {
    const sim = new WalkSimulation(42);
    const colliders = buildLayoutColliders();
    const live = liveNumbers(showcaseConfig);
    const sn = sessionNumbers(showcaseConfig);
    const st = newSessionRigState();

    // Area 3 raised dart stone
    sim.state.walker.x = RAMP_TRAP_STONE.centre[0];
    sim.state.walker.y = RAMP_TRAP_STONE.centre[1];
    sim.state.walker.z = RAMP_TRAP_STONE.centre[2] + 0.6;
    sim.state.areaId = '3';
    pickUpTool(sim.state.tools, 'torch', 'other');
    sim.state.tools.inventory.torch.lit = true;
    pickUpTool(sim.state.tools, 'prybar', 'main');
    holsterTool(sim.state.tools, 'prybar');

    const head: [number, number, number] = [0, 1.6, 0];
    stepSessionFrame(
      sim, colliders, live, sn, st,
      makeSample(
        head,
        makeHand([0, 0.15, -0.6], 1),
        makeHand([0.25, 1.0, -0.20], 0),
      ),
      1,
    );
    expect(sim.state.tools.doorSealMessages.map((m) => m.text)).toContain('Pick up the pry bar.');

    // Area 4a Treasury hero chest
    sim.state.tools.doorSealMessages = [];
    sim.state.walker.x = TREASURY_CHEST_INTERACT_POS[0] + 0.5;
    sim.state.walker.y = -3.5;
    sim.state.walker.z = TREASURY_CHEST_INTERACT_POS[2];
    sim.state.areaId = '4a';
    const localChest: [number, number, number] = [
      TREASURY_CHEST_INTERACT_POS[0] - sim.state.walker.x,
      TREASURY_CHEST_INTERACT_POS[1] - sim.state.walker.y,
      TREASURY_CHEST_INTERACT_POS[2] - sim.state.walker.z,
    ];
    stepSessionFrame(
      sim, colliders, live, sn, st,
      makeSample(head, makeHand(localChest, 1), makeHand([0.25, 1.0, -0.20], 0)),
      1,
    );
    expect(sim.state.tools.doorSealMessages.map((m) => m.text)).toContain('Pick up the pry bar.');
  });

  it('shows "Pick up the torch." when touching an unlit fire target (Area 3 ramp brazier) with the pry bar', () => {
    const sim = new WalkSimulation(42);
    const colliders = buildLayoutColliders();
    const live = liveNumbers(showcaseConfig);
    const sn = sessionNumbers(showcaseConfig);
    const st = newSessionRigState();

    sim.state.walker.x = RAMP_BRAZIER.firePoint[0];
    sim.state.walker.y = RAMP_BRAZIER.firePoint[1] - 0.8;
    sim.state.walker.z = RAMP_BRAZIER.firePoint[2] + 0.5;
    sim.state.areaId = '3';
    pickUpTool(sim.state.tools, 'prybar', 'main');

    const head: [number, number, number] = [0, 1.6, 0];
    const localBrazier: [number, number, number] = [
      RAMP_BRAZIER.firePoint[0] - sim.state.walker.x,
      RAMP_BRAZIER.firePoint[1] - sim.state.walker.y,
      RAMP_BRAZIER.firePoint[2] - sim.state.walker.z,
    ];
    stepSessionFrame(
      sim, colliders, live, sn, st,
      makeSample(head, makeHand([-0.25, 1.0, -0.20], 0), makeHand(localBrazier, 1)),
      1,
    );
    expect(sim.state.tools.doorSealMessages.map((m) => m.text)).toContain('Pick up the torch.');
  });

  it('shows "Pick up the brush." when touching the dusty Area 2 tomb door seal with the pry bar', () => {
    const sim = new WalkSimulation(42);
    const colliders = buildLayoutColliders();
    const live = liveNumbers(showcaseConfig);
    const sn = sessionNumbers(showcaseConfig);
    const st = newSessionRigState();

    sim.state.walker.x = 0;
    sim.state.walker.y = 0;
    sim.state.walker.z = 0.9;
    sim.state.areaId = '2';
    pickUpTool(sim.state.tools, 'prybar', 'main');

    const head: [number, number, number] = [0, 1.6, 0];
    const localSeal: [number, number, number] = [
      DOOR_SEAL_SOCKET_POS[0] - sim.state.walker.x,
      DOOR_SEAL_SOCKET_POS[1] - sim.state.walker.y,
      DOOR_SEAL_SOCKET_POS[2] - sim.state.walker.z,
    ];
    st.closed.main = true;
    stepSessionFrame(
      sim, colliders, live, sn, st,
      makeSample(head, makeHand([-0.45, 1.35, -0.45], 0), makeHand(localSeal, 1)),
      1,
    );
    expect(sim.state.tools.doorSealMessages.map((m) => m.text)).toContain('Pick up the brush.');
  });

  it('Ruling 538ri 2c: opening the tracked hand after a gear-jam pinch returns the pry bar to the belt instead of dropping it', () => {
    const sim = new WalkSimulation(42);
    const colliders = buildLayoutColliders();
    const live = liveNumbers(showcaseConfig);
    const sn = sessionNumbers(showcaseConfig);
    sim.state.walker.x = KEYROOM_GEAR_RECESS.largeGearCenter[0] + 0.45;
    sim.state.walker.y = -3.5;
    sim.state.walker.z = KEYROOM_GEAR_RECESS.largeGearCenter[2];
    sim.state.walker.yaw = 0;
    sim.state.areaId = '6';
    sim.state.mechanisms.keyRoomTrapActive = true;
    sim.state.mechanisms.keyRoomGearsJammed = false;
    // Ruling 538tw (job 494wb): a pinch at range no longer jams; the pry bar is held in the pinched right hand.
    sim.state.tools.inventory.prybar.location = 'main_hand';
    sim.state.tools.inventory.torch.location = 'other_hand';
    sim.state.tools.inventory.torch.lit = true;

    const st = newSessionRigState();
    st.closed.other = true;
    st.closed.main = true;
    const head: [number, number, number] = [0, 1.65, 0];
    // 1. The pinched right hand carries the held pry bar onto the large gear (0.45 m from the walker) -> jams gears
    const pinchAt: [number, number, number] = [-0.45, KEYROOM_GEAR_RECESS.largeGearCenter[1] - sim.state.walker.y, 0];
    const r1 = stepSessionFrame(
      sim, colliders, live, sn, st,
      makeSample(head, makeHand([-0.40, 1.30, -0.30], 1), makeHand(pinchAt, 1)),
      1,
    );
    expect(sim.state.mechanisms.keyRoomGearsJammed).toBe(true);
    expect(r1.actions.some((a) => a.action === 'jam_gears')).toBe(true);

    // 2. Open right hand after the jam pinch -> pry bar stays wedged in gear_recess (no drop) until slabs lift and fresh pinch pulls it free (Ruling 538sf)
    const r2 = stepSessionFrame(
      sim, colliders, live, sn, st,
      makeSample(head, makeHand([-0.40, 1.30, -0.30], 1), makeHand(pinchAt, 0)),
      1,
    );
    expect(sim.state.tools.inventory.prybar.location).toBe('gear_recess');
    expect(r2.actions.some((a) => a.action === 'drop')).toBe(false);
    stepSessionFrame(sim, colliders, live, sn, st, makeSample(head, makeHand([-0.40, 1.30, -0.30], 1), makeHand(pinchAt, 0)), Math.ceil(3.1 * 60));
    const bp = sim.state.tools.positions.prybar;
    const barLocal: [number, number, number] = [bp[0] - sim.state.walker.x, bp[1] - sim.state.walker.y, bp[2] - sim.state.walker.z];
    const r3 = stepSessionFrame(
      sim, colliders, live, sn, st,
      makeSample(head, makeHand([-0.40, 1.30, -0.30], 1), makeHand(barLocal, 1)),
      1,
    );
    expect(r3.actions.some((a) => a.action === 'pull_prybar_from_gears')).toBe(true);
    expect(sim.state.tools.inventory.prybar.location).toBe('main_hand');
  });
});
