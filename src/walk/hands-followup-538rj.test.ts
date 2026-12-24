import { describe, expect, it } from 'vitest';
import showcaseConfig from '../../config/showcase.json';
import { buildLayoutColliders } from '../scenes/colliders';
import { WalkSimulation } from './simulation';
import { HAND_REACH_M, interactLive, liveNumbers } from './live-step';
import { newSessionRigState, sessionNumbers, stepSessionFrame, type SessionHandSample } from './session-input';
import { BURIAL_MASK_HAND_REACH_M } from '../world/burial/maskGrabReach';
import { KEYROOM_GEAR_RECESS } from '../world/keyroom/spec';

const live = liveNumbers(showcaseConfig);
const sn = sessionNumbers(showcaseConfig);
const colliders = buildLayoutColliders();

function makeHand(position: [number, number, number], pinch = 0): SessionHandSample {
  return {
    kind: 'hand',
    position,
    quaternion: [0, 0, 0, 1],
    squeeze: 0,
    pinch,
    stick: [0, 0],
    stickPressed: false,
  };
}

function makeOpenBurialSim(): WalkSimulation {
  const sim = new WalkSimulation(showcaseConfig.seed);
  const s = sim.state;
  const m = s.mechanisms;
  s.areaId = '8';
  s.walker.x = -1.312;
  s.walker.y = -3.0;
  s.walker.z = -111.0;
  s.walker.yaw = -Math.PI / 2;
  m.burialOilLit = true;
  m.sarcophagusUnlocked = true;
  m.sarcophagusLidOpenProgress = 1.0;
  s.tools.inventory.torch.location = 'rides_at';
  s.tools.inventory.torch.lit = true;
  s.tools.torchHolderId = 'holder_sarcophagus';
  s.tools.inventory.prybar.location = 'rides_at';
  s.tools.inventory.brush.location = 'rides_at';
  s.tools.inventory.disc.location = 'rides_at';
  s.tools.inventory.key.location = 'rides_at';
  return sim;
}

describe('Ruling 538rj / 494rl: gear-jam bolster, Burial mask reach, and hand-only oil lighting', () => {
  it('4a: opening the hand after a Key Room gear-jam pinch returns the pry bar to the belt (rides_at) instead of dropping it', () => {
    const sim = new WalkSimulation(showcaseConfig.seed);
    const s = sim.state;
    s.areaId = '6';
    // Ruling 538tw (job 494wb): the walker stands 0.70 m from the large gear so the held pry bar can touch it
    // (the belt is outside the gears' touch radius there, so the pinch at the belt draws the bar).
    s.walker.x = -2.2;
    s.walker.y = -3.5;
    s.walker.z = -68.8;
    s.walker.yaw = Math.PI / 2;
    s.mechanisms.keyRoomTrapActive = true;
    s.mechanisms.keyRoomGearsJammed = false;
    s.tools.inventory.prybar.location = 'rides_at';

    const st = newSessionRigState();
    const head = { position: [0, 1.6, 0] as [number, number, number], quaternion: [0, 0, 0, 1] as const };
    // Prime one open tick, then (Ruling 538tw: a pinch at range no longer jams) close the pinch at the belt to draw
    // the pry bar, carry the pinched hand onto the large gear to jam the gears, then open the pinch
    stepSessionFrame(sim, colliders, live, sn, st, {
      head,
      left: makeHand([-0.2, 1.1, -0.35], 0),
      right: makeHand([0.2, 1.1, -0.35], 0),
    }, 1);

    stepSessionFrame(sim, colliders, live, sn, st, {
      head,
      left: makeHand([-0.2, 1.1, -0.35], 0),
      right: makeHand([0, 0.9, 0], 1),
    }, 1);
    expect(s.tools.inventory.prybar.location).toBe('main_hand');
    expect(s.mechanisms.keyRoomGearsJammed).toBe(false);
    const gear = KEYROOM_GEAR_RECESS.largeGearCenter;
    const gearLocal: [number, number, number] = [-(gear[2] - s.walker.z), gear[1] - s.walker.y, gear[0] - s.walker.x];
    const jamOut = stepSessionFrame(sim, colliders, live, sn, st, {
      head,
      left: makeHand([-0.2, 1.1, -0.35], 0),
      right: makeHand(gearLocal, 1),
    }, 1);
    expect(s.mechanisms.keyRoomGearsJammed).toBe(true);
    expect(jamOut.actions.some((a) => a.action === 'jam_gears')).toBe(true);

    const openOut = stepSessionFrame(sim, colliders, live, sn, st, {
      head,
      left: makeHand([-0.2, 1.1, -0.35], 0),
      right: makeHand([0.2, 1.1, -0.35], 0),
    }, Math.ceil(3.1 * 60));
    expect(openOut.actions.some((a) => a.action === 'drop')).toBe(false);
    expect(s.tools.inventory.prybar.location).toBe('gear_recess');
    const bp = s.tools.positions.prybar;
    const barLocal: [number, number, number] = [-(bp[2] - s.walker.z), bp[1] - s.walker.y, bp[0] - s.walker.x];
    const pullOut = stepSessionFrame(sim, colliders, live, sn, st, { head, left: makeHand([-0.2, 1.1, -0.35], 0), right: makeHand(barLocal, 1) }, 1);
    expect(pullOut.actions.some((a) => a.action === 'pull_prybar_from_gears')).toBe(true);
    expect(s.tools.inventory.prybar.location).toBe('main_hand');
    const stowOut = stepSessionFrame(sim, colliders, live, sn, st, { head, left: makeHand([-0.2, 1.1, -0.35], 0), right: makeHand([0.25, 0.9, 0], 0) }, 1);
    expect(stowOut.actions.some((a) => a.action === 'holster')).toBe(true);
    expect(s.tools.inventory.prybar.location).toBe('rides_at');
    expect(s.tools.inventory.prybar.location).not.toBe('ground');
  });

  it('4b: from the standing spot beside the open sarcophagus, 0.45 m forward reach (0.93 m) and 0.30 m waist-forward squeeze (1.07 m) take the mask instead of a belt tool', () => {
    expect(HAND_REACH_M).toBe(0.35);
    expect(BURIAL_MASK_HAND_REACH_M).toBeCloseTo(1.1, 6);

    // 0.45 m forward reach (0.93 m from mask centre)
    const sim1 = makeOpenBurialSim();
    const res1 = interactLive(sim1, live, { hand: 'main', at: [-0.86, -2.18, -111.0], useOnly: false });
    expect(res1.action).toBe('lift_mask');
    expect(sim1.state.mechanisms.maskLifted).toBe(true);

    // 0.30 m forward squeeze near waist (1.07 m from mask centre) with belt tools riding at waist
    const sim2 = makeOpenBurialSim();
    const res2 = interactLive(sim2, live, { hand: 'main', at: [-1.01, -2.18, -111.0], useOnly: false });
    expect(res2.action).toBe('lift_mask');
    expect(sim2.state.mechanisms.maskLifted).toBe(true);
    expect(sim2.state.tools.inventory.prybar.location).toBe('rides_at');
    expect(sim2.state.tools.inventory.brush.location).toBe('rides_at');
  });

  it('4b: with the sarcophagus lid shut or the mask already taken, the belt tool still wins', () => {
    // Lid shut: hand near waist belt takes belt tool, not mask
    const simShut = makeOpenBurialSim();
    simShut.state.mechanisms.sarcophagusLidOpenProgress = 0;
    const resShut = interactLive(simShut, live, { hand: 'main', at: [-1.15, -2.05, -110.85], useOnly: false });
    expect(resShut.action).not.toBe('lift_mask');
    expect(simShut.state.mechanisms.maskLifted).toBe(false);
    expect(resShut.action).toBe('pickup');

    // Mask already taken: hand near waist belt takes belt tool
    const simTaken = makeOpenBurialSim();
    simTaken.state.tools.inventory.mask.location = 'other_hand';
    simTaken.state.mechanisms.maskLifted = true;
    const resTaken = interactLive(simTaken, live, { hand: 'main', at: [-1.15, -2.05, -110.85], useOnly: false });
    expect(resTaken.action).not.toBe('lift_mask');
    expect(resTaken.action).toBe('pickup');
  });

  it('5: a lit torch riding at the waist or standing in a holder cannot light Pillars, Bridge, or Burial oil; only a hand-held lit torch may light', () => {
    // Waist-riding lit torch (rides_at, torchHolderId = null)
    const makeWaistTorchSim = (areaId: '4' | '5' | '8', x: number, y: number, z: number) => {
      const sim = new WalkSimulation(showcaseConfig.seed);
      sim.state.areaId = areaId;
      sim.state.walker.x = x;
      sim.state.walker.y = y;
      sim.state.walker.z = z;
      sim.state.tools.inventory.torch.lit = true;
      sim.state.tools.inventory.torch.location = 'rides_at';
      sim.state.tools.torchHolderId = null;
      return sim;
    };

    // Hall of Pillars (waist torch): desktop press, useOnly trigger, and outstretched empty-hand pinch all stay unlit
    const pWaist = makeWaistTorchSim('4', 0, -3.5, -31.0);
    interactLive(pWaist, live);
    interactLive(pWaist, live, { hand: 'main', at: [0, -2.5, -31.0], useOnly: true });
    interactLive(pWaist, live, { hand: 'main', at: [0, -2.5, -31.9], useOnly: false });
    expect(pWaist.state.mechanisms.pillarsOilLit).toBe(false);

    // Blade Bridge (waist torch): desktop press, useOnly trigger, and outstretched empty-hand pinch all stay unlit
    const bWaist = makeWaistTorchSim('5', -1.5, -3.5, -55.2);
    interactLive(bWaist, live);
    interactLive(bWaist, live, { hand: 'main', at: [-1.5, -2.5, -55.2], useOnly: true });
    interactLive(bWaist, live, { hand: 'main', at: [-2.2, -2.5, -55.2], useOnly: false });
    expect(bWaist.state.mechanisms.bridgeOilBasinLit).toBe(false);

    // Burial Chamber (waist torch): desktop press, useOnly trigger, and outstretched empty-hand pinch all stay unlit
    const uWaist = makeWaistTorchSim('8', -0.25, -3.5, -105.5);
    interactLive(uWaist, live);
    interactLive(uWaist, live, { hand: 'main', at: [-0.25, -2.5, -105.5], useOnly: true });
    interactLive(uWaist, live, { hand: 'main', at: [-0.25, -2.5, -106.4], useOnly: false });
    expect(uWaist.state.mechanisms.burialOilLit).toBe(false);

    // Holder-standing lit torch (Pillars & Bridge): press stays unlit
    const pHolder = makeWaistTorchSim('4', 0, -3.5, -31.0);
    pHolder.state.tools.torchHolderId = 'holder_pillars_entry';
    interactLive(pHolder, live);
    expect(pHolder.state.mechanisms.pillarsOilLit).toBe(false);

    const bHolder = makeWaistTorchSim('5', -1.5, -3.5, -55.2);
    bHolder.state.tools.torchHolderId = 'holder_bridge_entry';
    interactLive(bHolder, live);
    expect(bHolder.state.mechanisms.bridgeOilBasinLit).toBe(false);

    // Hand-held lit torch (main_hand): lights Pillars, Bridge, and Burial cleanly
    const pHand = makeWaistTorchSim('4', 0, -3.5, -31.0);
    pHand.state.tools.inventory.torch.location = 'main_hand';
    interactLive(pHand, live, { hand: 'main', at: [0, -2.5, -31.0], useOnly: false });
    expect(pHand.state.mechanisms.pillarsOilLit).toBe(true);

    const bHand = makeWaistTorchSim('5', -1.5, -3.5, -55.2);
    bHand.state.tools.inventory.torch.location = 'main_hand';
    // Job 494yd: held lit torch itself must be within reach of the Bridge oil basin.
    interactLive(bHand, live, { hand: 'main', at: [-2.1, -3.1, -55.2], useOnly: false });
    expect(bHand.state.mechanisms.bridgeOilBasinLit).toBe(true);

    const uHand = makeWaistTorchSim('8', -0.25, -3.5, -105.5);
    uHand.state.tools.inventory.torch.location = 'main_hand';
    interactLive(uHand, live, { hand: 'main', at: [-0.25, -2.5, -105.5], useOnly: false });
    expect(uHand.state.mechanisms.burialOilLit).toBe(true);
  });
});
