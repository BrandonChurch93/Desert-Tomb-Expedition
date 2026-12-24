// Key Room (king2) findings on 494rm (04736912), updated for Rulings 538sf & 538sg (494tj):
// 1. After jamming the Key Room gears by touching them with the held pry bar (no pinch),
//    the pry bar stays wedged in `'gear_recess'` until the slabs are fully up (`keyRoomDoorDropProgress === 0`);
//    after the fresh-grip pull, the bar is in the pulling hand (`'main_hand'`) and can be stowed at the belt (`'rides_at'`).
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

    // Frame 3: open right hand 0.93 m from belt -> bar stays wedged in gear_recess (Ruling 538sf supersedes 538ru belt-on-release)
    const relOut = stepSessionFrame(
      sim, colliders, live, sn, st,
      makeSample([0, 1.6, 0], makeHand([-0.25, 1.0, -0.2], 0), makeHand([0.0, 1.83, 0.0], 0)),
      1,
    );
    expect(relOut.actions.some((a) => a.action === 'drop')).toBe(false);
    expect(sim.state.tools.inventory.prybar.location).toBe('gear_recess');
    // Frame 4: once slabs are fully up, fresh pinch at gears pulls the wedged bar into main_hand
    stepSessionFrame(sim, colliders, live, sn, st, makeSample([0, 1.6, 0], makeHand([-0.25, 1.0, -0.2], 0), makeHand([0.0, 1.83, 0.0], 0)), Math.ceil(3.1 * 60));
    const pullOut = stepSessionFrame(
      sim, colliders, live, sn, st,
      makeSample([0, 1.6, 0], makeHand([-0.25, 1.0, -0.2], 0), makeHand(gearLocal, 1)),
      1,
    );
    expect(pullOut.actions.some((a) => a.action === 'pull_prybar_from_gears')).toBe(true);
    expect(sim.state.tools.inventory.prybar.location).toBe('main_hand');
    // Frame 5: release at right-hip belt stows the pulled bar to rides_at
    const stowOut = stepSessionFrame(
      sim, colliders, live, sn, st,
      makeSample([0, 1.6, 0], makeHand([-0.25, 1.0, -0.2], 0), makeHand([0.25, 0.9, 0.0], 0)),
      1,
    );
    expect(stowOut.actions.some((a) => a.action === 'holster')).toBe(true);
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

    // Frame 3: release right controller squeeze 0.93 m from belt -> bar stays wedged in gear_recess (Ruling 538sf supersedes 538ru)
    const relOut = stepSessionFrame(
      sim, colliders, live, sn, st,
      makeSample([0, 1.6, 0], makeController([-0.25, 1.0, -0.2], 0), makeController([0.0, 1.83, 0.0], 0)),
      1,
    );
    expect(relOut.actions.some((a) => a.action === 'drop')).toBe(false);
    expect(sim.state.tools.inventory.prybar.location).toBe('gear_recess');
    expect(sim.state.tools.doorSealMessages.filter((m) => m.thing === 'prybar')).toHaveLength(0);
    // Frame 4: once slabs are fully up, fresh squeeze at gears pulls the wedged bar into main_hand
    stepSessionFrame(sim, colliders, live, sn, st, makeSample([0, 1.6, 0], makeController([-0.25, 1.0, -0.2], 0), makeController([0.0, 1.83, 0.0], 0)), Math.ceil(3.1 * 60));
    const pullOut = stepSessionFrame(
      sim, colliders, live, sn, st,
      makeSample([0, 1.6, 0], makeController([-0.25, 1.0, -0.2], 0), makeController(gearLocal, 1)),
      1,
    );
    expect(pullOut.actions.some((a) => a.action === 'pull_prybar_from_gears')).toBe(true);
    expect(sim.state.tools.inventory.prybar.location).toBe('main_hand');
    // Frame 5: release at right-hip belt stows the pulled bar to rides_at
    const stowOut = stepSessionFrame(
      sim, colliders, live, sn, st,
      makeSample([0, 1.6, 0], makeController([-0.25, 1.0, -0.2], 0), makeController([0.25, 0.9, 0.0], 0)),
      1,
    );
    expect(stowOut.actions.some((a) => a.action === 'holster')).toBe(true);
    expect(sim.state.tools.inventory.prybar.location).toBe('rides_at');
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

    // Ruling 538tw (job 494wb): a pinch of the empty hand at the gears no longer jams them. The right hand first
    // pinches at the belt and draws the pry bar.
    stepSessionFrame(
      sim, colliders, live, sn, st,
      makeSample([0, 1.6, 0], makeHand(gearLocal, 0), makeHand([0, 0.9, 0], 1)),
      1,
    );
    expect(sim.state.tools.inventory.prybar.location).toBe('main_hand');
    expect(sim.state.mechanisms.keyRoomGearsJammed).toBe(false);

    // Frame 2: the pinched right hand carries the pry bar onto the gears to jam them while left hand still holds torch near gears
    const jamOut = stepSessionFrame(
      sim, colliders, live, sn, st,
      makeSample([0, 1.6, 0], makeHand(gearLocal, 0), makeHand(gearLocal, 1)),
      1,
    );
    expect(jamOut.actions.some((a) => a.action === 'jam_gears')).toBe(true);
    expect(sim.state.mechanisms.keyRoomGearsJammed).toBe(true);
    expect(sim.state.tools.inventory.prybar.location).toBe('gear_recess');
    // Immediately after the jam, ZERO stale prybar take messages remain
    expect(sim.state.tools.doorSealMessages.filter((m) => m.thing === 'prybar')).toHaveLength(0);
  });
});
