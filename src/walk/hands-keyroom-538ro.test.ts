// Key Room (king2) findings on 494rm (04736912):
// 1. After jamming the Key Room gears by touching them with the held pry bar (no pinch),
//    opening the tracked hand 0.93 m from the belt must holster the pry bar to the belt
//    (`holster`, `rides_at`), not drop it on the ground.
// 2. While the pry bar rides on the walker's belt (`rides_at`) at the active Key Room gears,
//    reaching an empty hand near the gears must NOT push wrong-tool "pick up the pry bar" words
//    onto doorSealMessages (replacing "Jam gears with pry bar" or lingering after the jam).
import { describe, it, expect } from 'vitest';
import showcaseConfig from '../../config/showcase.json';
import { WalkSimulation } from './simulation';
import { liveNumbers } from './live-step';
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

function makeHand(pos: [number, number, number], pinch = 0): SessionHandSample {
  return {
    kind: 'hand',
    position: pos,
    quaternion: [0, 0, 0, 1],
    squeeze: 0,
    pinch,
    stick: [0, 0],
    stickPressed: false,
  };
}

function makeController(pos: [number, number, number], squeeze = 0): SessionHandSample {
  return {
    kind: 'controller',
    position: pos,
    quaternion: [0, 0, 0, 1],
    squeeze,
    pinch: 0,
    stick: [0, 0],
    stickPressed: false,
  };
}

function makeSample(
  headPos: [number, number, number],
  left: SessionHandSample,
  right: SessionHandSample,
): SessionSample {
  return { head: { position: headPos, quaternion: [0, 0, 0, 1] }, left, right };
}

describe('Key Room tracked-hands findings on 494rm (touch-jam holster & belt wrong-tool words)', () => {
  it('1. opening a tracked hand 0.93 m from the belt after a held-prybar gear-touch jam holsters to belt', () => {
    const colliders = buildLayoutColliders();
    const live = liveNumbers(showcaseConfig);
    const sn = sessionNumbers(showcaseConfig);
    const sim = new WalkSimulation(showcaseConfig.seed);
    const st = newSessionRigState();

    sim.state.areaId = '6';
    sim.state.mechanisms.keyRoomTrapActive = false;
    sim.state.mechanisms.keyRoomGearsJammed = false;
    // Stand near the gears; right hand starts closed holding the pry bar away from the gears
    sim.state.walker.x = -1.9;
    sim.state.walker.y = -3.5;
    sim.state.walker.z = -68.8;
    sim.state.walker.yaw = 0;
    sim.state.tools.inventory.key.location = 'rides_at';
    pickUpTool(sim.state.tools, 'prybar', 'main');

    const gearLocal: [number, number, number] = [
      KEYROOM_GEAR_RECESS.largeGearCenter[0] - sim.state.walker.x,
      KEYROOM_GEAR_RECESS.largeGearCenter[1] - sim.state.walker.y,
      KEYROOM_GEAR_RECESS.largeGearCenter[2] - sim.state.walker.z,
    ];

    // Frame 1: establish closed pinch on right hand away from gears (no pinch edge on Frame 2)
    stepSessionFrame(
      sim, colliders, live, sn, st,
      makeSample([0, 1.6, 0], makeHand([-0.25, 1.0, -0.2], 0), makeHand([0.2, 1.1, -0.2], 1)),
      1,
    );
    pickUpTool(sim.state.tools, 'prybar', 'main');
    sim.state.mechanisms.keyRoomTrapActive = true;
    expect(sim.state.mechanisms.keyRoomGearsJammed).toBe(false);

    // Frame 2: touch gears with held pry bar (still pinched, no new pinch edge -> touch-jam)
    const jamOut = stepSessionFrame(
      sim, colliders, live, sn, st,
      makeSample([0, 1.6, 0], makeHand([-0.25, 1.0, -0.2], 0), makeHand(gearLocal, 1)),
      1,
    );
    expect(jamOut.actions.some((a) => a.action === 'jam_gears')).toBe(true);
    expect(sim.state.mechanisms.keyRoomGearsJammed).toBe(true);

    // Frame 3: open right hand 0.93 m from belt (well outside HAND_REACH_M = 0.70 m)
    const relOut = stepSessionFrame(
      sim, colliders, live, sn, st,
      makeSample([0, 1.6, 0], makeHand([-0.25, 1.0, -0.2], 0), makeHand([0.0, 1.83, 0.0], 0)),
      1,
    );
    expect(relOut.actions.some((a) => a.action === 'holster')).toBe(true);
    expect(sim.state.tools.inventory.prybar.location).toBe('rides_at');
  });

  it('1b. Ruling 538ru (494sr): releasing a controller squeeze 0.93 m from the belt after a held-prybar gear-touch jam holsters to belt', () => {
    const colliders = buildLayoutColliders();
    const live = liveNumbers(showcaseConfig);
    const sn = sessionNumbers(showcaseConfig);
    const sim = new WalkSimulation(showcaseConfig.seed);
    const st = newSessionRigState();

    sim.state.areaId = '6';
    sim.state.mechanisms.keyRoomTrapActive = false;
    sim.state.mechanisms.keyRoomGearsJammed = false;
    sim.state.walker.x = -1.9;
    sim.state.walker.y = -3.5;
    sim.state.walker.z = -68.8;
    sim.state.walker.yaw = 0;
    sim.state.tools.inventory.key.location = 'rides_at';
    pickUpTool(sim.state.tools, 'prybar', 'main');

    const gearLocal: [number, number, number] = [
      KEYROOM_GEAR_RECESS.largeGearCenter[0] - sim.state.walker.x,
      KEYROOM_GEAR_RECESS.largeGearCenter[1] - sim.state.walker.y,
      KEYROOM_GEAR_RECESS.largeGearCenter[2] - sim.state.walker.z,
    ];

    // Frame 1: establish held squeeze on right controller away from gears (no squeeze edge on Frame 2)
    stepSessionFrame(
      sim, colliders, live, sn, st,
      makeSample([0, 1.6, 0], makeController([-0.25, 1.0, -0.2], 0), makeController([0.2, 1.1, -0.2], 1)),
      1,
    );
    pickUpTool(sim.state.tools, 'prybar', 'main');
    sim.state.mechanisms.keyRoomTrapActive = true;
    expect(sim.state.mechanisms.keyRoomGearsJammed).toBe(false);

    // Frame 2: touch gears with held pry bar (still squeezed -> touch-jam)
    const jamOut = stepSessionFrame(
      sim, colliders, live, sn, st,
      makeSample([0, 1.6, 0], makeController([-0.25, 1.0, -0.2], 0), makeController(gearLocal, 1)),
      1,
    );
    expect(jamOut.actions.some((a) => a.action === 'jam_gears')).toBe(true);
    expect(sim.state.mechanisms.keyRoomGearsJammed).toBe(true);

    // Frame 3: release right controller squeeze 0.93 m from belt (well outside HAND_REACH_M = 0.70 m)
    const relOut = stepSessionFrame(
      sim, colliders, live, sn, st,
      makeSample([0, 1.6, 0], makeController([-0.25, 1.0, -0.2], 0), makeController([0.0, 1.83, 0.0], 0)),
      1,
    );
    expect(relOut.actions.some((a) => a.action === 'holster')).toBe(true);
    expect(sim.state.tools.inventory.prybar.location).toBe('rides_at');
    expect(sim.state.tools.doorSealMessages.filter((m) => m.thing === 'prybar')).toHaveLength(0);
  });

  it('2. clears wrong-tool "pick up the pry bar" words immediately on the pinch-jam frame so none linger with the bar in hand', () => {
    const colliders = buildLayoutColliders();
    const live = liveNumbers(showcaseConfig);
    const sn = sessionNumbers(showcaseConfig);
    const sim = new WalkSimulation(showcaseConfig.seed);
    const st = newSessionRigState();

    sim.state.areaId = '6';
    sim.state.mechanisms.keyRoomTrapActive = true;
    sim.state.mechanisms.keyRoomGearsJammed = false;
    sim.state.walker.x = -1.9;
    sim.state.walker.y = -3.5;
    sim.state.walker.z = -68.8;
    sim.state.walker.yaw = 0;
    sim.state.tools.inventory.key.location = 'rides_at';
    pickUpTool(sim.state.tools, 'prybar', 'main');
    holsterTool(sim.state.tools, 'prybar');
    pickUpTool(sim.state.tools, 'torch', 'other');
    sim.state.tools.inventory.torch.lit = true;
    expect(sim.state.tools.inventory.prybar.location).toBe('rides_at');

    const gearLocal: [number, number, number] = [
      KEYROOM_GEAR_RECESS.largeGearCenter[0] - sim.state.walker.x,
      KEYROOM_GEAR_RECESS.largeGearCenter[1] - sim.state.walker.y,
      KEYROOM_GEAR_RECESS.largeGearCenter[2] - sim.state.walker.z,
    ];

    // Frame 1: left hand holds lit torch near gears (emits wrong-tool prybar words per 494rb(c))
    stepSessionFrame(
      sim, colliders, live, sn, st,
      makeSample([0, 1.6, 0], makeHand(gearLocal, 0), makeHand([0.25, 1.0, -0.2], 0)),
      1,
    );
    expect(sim.state.tools.doorSealMessages.some((m) => m.thing === 'prybar')).toBe(true);

    // Frame 2: right hand pinches at the gears (away from belt) to jam gears while left hand still holds torch near gears
    const jamOut = stepSessionFrame(
      sim, colliders, live, sn, st,
      makeSample([0, 1.6, 0], makeHand(gearLocal, 0), makeHand(gearLocal, 1)),
      1,
    );
    expect(jamOut.actions.some((a) => a.action === 'jam_gears')).toBe(true);
    expect(sim.state.mechanisms.keyRoomGearsJammed).toBe(true);
    expect(sim.state.tools.inventory.prybar.location).toBe('main_hand');
    // Immediately after the jam, ZERO stale prybar take messages remain
    expect(sim.state.tools.doorSealMessages.filter((m) => m.thing === 'prybar')).toHaveLength(0);
  });
});
