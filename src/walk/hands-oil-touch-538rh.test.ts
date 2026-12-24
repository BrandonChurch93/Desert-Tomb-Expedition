import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { buildLayoutColliders } from '../scenes/colliders';
import { WalkSimulation } from './simulation';
import { liveNumbers, ridingToolWorldPosition } from './live-step';
import {
  newSessionRigState,
  sessionNumbers,
  stepSessionFrame,
  type SessionHandSample,
  type SessionSample,
} from './session-input';
import { PILLARS_OIL_TROUGHS } from '../world/pillars/spec';
import { BURIAL_FIRE_TROUGHS } from '../world/burial/spec';
import { KEYROOM_GEAR_RECESS, KEYROOM_TORCHES } from '../world/keyroom/spec';
import { BRIDGE_SOLIDS } from '../world/bridge/spec';
import { GALLERY_TORCHES } from '../world/gallery/spec';

const ROOT = resolve(import.meta.dirname, '../..');
const config = JSON.parse(readFileSync(resolve(ROOT, 'config/showcase.json'), 'utf8'));
const live = liveNumbers(config);
const sn = sessionNumbers(config);
const colliders = buildLayoutColliders();

const ID_QUAT: readonly [number, number, number, number] = [0, 0, 0, 1];

function makeHand(
  pos: readonly [number, number, number],
  pinch = 0,
): SessionHandSample {
  return {
    kind: 'hand',
    position: [pos[0], pos[1], pos[2]],
    quaternion: ID_QUAT,
    squeeze: 0,
    pinch,
    stick: [0, 0],
    stickPressed: false,
  };
}

function makeSample(
  headPos: readonly [number, number, number],
  left: SessionHandSample | null,
  right: SessionHandSample | null,
): SessionSample {
  return {
    head: { position: [headPos[0], headPos[1], headPos[2]], quaternion: ID_QUAT },
    left,
    right,
  };
}

function placeWalker(sim: WalkSimulation, x: number, y: number, z: number, areaId: string, yaw = 0): void {
  sim.state.walker.x = x;
  sim.state.walker.y = y;
  sim.state.walker.z = z;
  sim.state.walker.yaw = yaw;
  sim.state.areaId = areaId;
}

describe('494qy: lighting oil by carried torch touch & empty-hand pinch over belt pickup', () => {
  it('Area 4 Pillars: each hand in turn holding lit torch lights oil troughs by touch alone while reaching low beside belt brush', () => {
    const trough = PILLARS_OIL_TROUGHS[0]; // left trough at x=-2.55, y=[-3.5,-2.8], z=[-52,-29]
    for (const torchSlot of ['main_hand', 'other_hand'] as const) {
      const sim = new WalkSimulation();
      placeWalker(sim, -2.10, -3.5, -35.0, '4', 0);
      sim.state.tools.inventory.torch.location = torchSlot;
      sim.state.tools.inventory.torch.lit = true;
      sim.state.tools.inventory.brush.location = 'rides_at';
      sim.state.mechanisms.pillarsOilLit = false;

      const st = newSessionRigState();
      const head: readonly [number, number, number] = [0, 1.65, 0];
      // Hand reaches low beside the belt (floor + 0.88 m) within PILLARS_TROUGH_TOUCH_M (0.65 m) of trough
      const touchLocal: readonly [number, number, number] = [
        trough.centre[0] + 0.35 - sim.state.walker.x,
        0.88,
        -35.0 - sim.state.walker.z,
      ];
      const idleLocal: readonly [number, number, number] = [0.35, 1.25, -0.25];
      const left = torchSlot === 'other_hand' ? makeHand(touchLocal, 1) : makeHand(idleLocal, 0);
      const right = torchSlot === 'main_hand' ? makeHand(touchLocal, 1) : makeHand(idleLocal, 0);
      st.closed.main = torchSlot === 'main_hand';
      st.closed.other = torchSlot === 'other_hand';

      const res = stepSessionFrame(sim, colliders, live, sn, st, makeSample(head, left, right), 1);

      expect(sim.state.mechanisms.pillarsOilLit).toBe(true);
      expect(res.actions.some((a) => a.action === 'light_pillars_oil')).toBe(true);
      expect(sim.state.tools.inventory.brush.location).toBe('rides_at');
    }
  });

  it('Area 8 Burial: each hand in turn holding lit torch lights oil channel via tryTouchLightBurialOil (0.85 m reach) while reaching low beside belt brush', () => {
    const trough = BURIAL_FIRE_TROUGHS.leftShort; // x=-0.812, y=[-3.5,-3.125], z=[-107.5,-105.5]
    for (const torchSlot of ['main_hand', 'other_hand'] as const) {
      const sim = new WalkSimulation();
      placeWalker(sim, -0.25, -3.5, -106.5, '8', 0);
      sim.state.tools.inventory.torch.location = torchSlot;
      sim.state.tools.inventory.torch.lit = true;
      sim.state.tools.inventory.brush.location = 'rides_at';
      sim.state.mechanisms.burialOilLit = false;

      const st = newSessionRigState();
      const head: readonly [number, number, number] = [0, 1.65, 0];
      // Hand at floor + 1.10 m, 0.725 m above trough top (0.375 m) — > 0.65 m old radius, <= 0.85 m BURIAL_OIL_TOUCH_M!
      const touchLocal: readonly [number, number, number] = [
        trough.centre[0] - sim.state.walker.x,
        1.10,
        trough.centre[2] - sim.state.walker.z,
      ];
      const idleLocal: readonly [number, number, number] = [0.35, 1.25, -0.25];
      const left = torchSlot === 'other_hand' ? makeHand(touchLocal, 1) : makeHand(idleLocal, 0);
      const right = torchSlot === 'main_hand' ? makeHand(touchLocal, 1) : makeHand(idleLocal, 0);
      st.closed.main = torchSlot === 'main_hand';
      st.closed.other = torchSlot === 'other_hand';

      const res = stepSessionFrame(sim, colliders, live, sn, st, makeSample(head, left, right), 1);

      expect(sim.state.mechanisms.burialOilLit).toBe(true);
      expect(res.actions.some((a) => a.action === 'light_burial_oil')).toBe(true);
      expect(sim.state.tools.inventory.brush.location).toBe('rides_at');
    }
  });

  it('Area 8 Burial: empty-hand pinch at floor + 1.0 m over the trough lights the oil and leaves the brush on the belt (each hand in turn)', () => {
    for (const emptyHand of ['main', 'other'] as const) {
      const sim = new WalkSimulation();
      placeWalker(sim, -0.25, -3.5, -106.0, '8', 0);
      const torchSlot = emptyHand === 'main' ? 'other_hand' : 'main_hand';
      sim.state.tools.inventory.torch.location = torchSlot;
      sim.state.tools.inventory.torch.lit = true;
      sim.state.tools.inventory.brush.location = 'rides_at';
      sim.state.mechanisms.burialOilLit = false;

      const st = newSessionRigState();
      const head: readonly [number, number, number] = [0, 1.65, 0];
      // Brush rides at walker waist [walker.x, walker.y + 0.90, walker.z].
      // Empty hand pinches at floor + 1.00 m over the trough, 0.20 m from the belt brush (< HAND_REACH_M 0.35 m)!
      const pinchLocal: readonly [number, number, number] = [0.10, 1.00, -0.15];
      // Keep torch hand well away from trough so touch doesn't fire first — this tests the empty-hand pinch!
      const torchHighLocal: readonly [number, number, number] = [0.65, 1.60, 0.25];
      const left = emptyHand === 'other' ? makeHand(pinchLocal, 1) : makeHand(torchHighLocal, 1);
      const right = emptyHand === 'main' ? makeHand(pinchLocal, 1) : makeHand(torchHighLocal, 1);
      st.closed.main = emptyHand !== 'main';
      st.closed.other = emptyHand !== 'other';

      const res = stepSessionFrame(sim, colliders, live, sn, st, makeSample(head, left, right), 1);

      expect(sim.state.mechanisms.burialOilLit).toBe(true);
      expect(res.actions.some((a) => a.action === 'light_burial_oil')).toBe(true);
      expect(sim.state.tools.inventory.brush.location).toBe('rides_at');
    }
  });

  it('Area 4 Pillars: empty-hand pinch at floor + 1.0 m over the trough lights the oil and leaves the brush on the belt (each hand in turn)', () => {
    for (const emptyHand of ['main', 'other'] as const) {
      const sim = new WalkSimulation();
      placeWalker(sim, -2.0, -3.5, -29.0, '4', 0);
      const torchSlot = emptyHand === 'main' ? 'other_hand' : 'main_hand';
      sim.state.tools.inventory.torch.location = torchSlot;
      sim.state.tools.inventory.torch.lit = true;
      sim.state.tools.inventory.brush.location = 'rides_at';
      sim.state.mechanisms.pillarsOilLit = false;

      const st = newSessionRigState();
      const head: readonly [number, number, number] = [0, 1.65, 0];
      const pinchLocal: readonly [number, number, number] = [0.10, 1.00, -0.15];
      // Keep torch hand high and away from troughs so this tests the empty-hand pinch!
      const torchHighLocal: readonly [number, number, number] = [0.75, 1.65, 0.20];
      const left = emptyHand === 'other' ? makeHand(pinchLocal, 1) : makeHand(torchHighLocal, 1);
      const right = emptyHand === 'main' ? makeHand(pinchLocal, 1) : makeHand(torchHighLocal, 1);
      st.closed.main = emptyHand !== 'main';
      st.closed.other = emptyHand !== 'other';

      const res = stepSessionFrame(sim, colliders, live, sn, st, makeSample(head, left, right), 1);

      expect(sim.state.mechanisms.pillarsOilLit).toBe(true);
      expect(res.actions.some((a) => a.action === 'light_pillars_oil')).toBe(true);
      expect(sim.state.tools.inventory.brush.location).toBe('rides_at');
    }
  });

  it('deliberate belt pickup with no world action in reach still picks up the brush from the belt', () => {
    const sim = new WalkSimulation();
    placeWalker(sim, 0, -3.5, -40.0, '4', 0);
    sim.state.mechanisms.pillarsOilLit = true;
    sim.state.tools.inventory.brush.location = 'rides_at';
    sim.state.tools.inventory.torch.location = 'other_hand';
    sim.state.tools.inventory.torch.lit = true;

    const st = newSessionRigState();
    const head: readonly [number, number, number] = [0, 1.65, 0];
    const pinchLocal: readonly [number, number, number] = [0.08, 0.90, -0.08];
    st.closed.other = true;
    const res = stepSessionFrame(
      sim,
      colliders,
      live,
      sn,
      st,
      makeSample(head, makeHand([-0.35, 1.35, -0.25], 1), makeHand(pinchLocal, 1)),
      1,
    );

    expect(sim.state.tools.inventory.brush.location).toBe('main_hand');
    expect(res.actions.some((a) => a.action === 'pickup')).toBe(true);
  });

  it('Areas 1, 6 and 7 touch-light hooks remain unchanged', () => {
    // Area 6 Key Room wall torch touch
    const sim6 = new WalkSimulation();
    const krTorch = KEYROOM_TORCHES[0];
    placeWalker(sim6, krTorch.flamePos[0] + 0.3, -3.5, krTorch.flamePos[2], '6', 0);
    sim6.state.tools.inventory.torch.location = 'main_hand';
    sim6.state.tools.inventory.torch.lit = true;
    const st6 = newSessionRigState();
    st6.closed.main = true;
    const localKr: readonly [number, number, number] = [
      krTorch.flamePos[0] - sim6.state.walker.x,
      krTorch.flamePos[1] - sim6.state.walker.y,
      krTorch.flamePos[2] - sim6.state.walker.z,
    ];
    stepSessionFrame(sim6, colliders, live, sn, st6, makeSample([0, 1.65, 0], makeHand([-0.4, 1.2, -0.3], 0), makeHand(localKr, 1)), 1);
    expect(sim6.state.mechanisms.keyRoomWallTorchesLit[0]).toBe(true);

    // Area 7 Gallery wall torch touch
    const sim7 = new WalkSimulation();
    const gTorch = GALLERY_TORCHES[0];
    placeWalker(sim7, gTorch.firePoint[0] + 0.3, -3.5, gTorch.firePoint[2], '7', 0);
    sim7.state.tools.inventory.torch.location = 'other_hand';
    sim7.state.tools.inventory.torch.lit = true;
    const st7 = newSessionRigState();
    st7.closed.other = true;
    const localG: readonly [number, number, number] = [
      gTorch.firePoint[0] - sim7.state.walker.x,
      gTorch.firePoint[1] - sim7.state.walker.y,
      gTorch.firePoint[2] - sim7.state.walker.z,
    ];
    stepSessionFrame(sim7, colliders, live, sn, st7, makeSample([0, 1.65, 0], makeHand(localG, 1), makeHand([0.4, 1.2, -0.3], 0)), 1);
    expect(sim7.state.mechanisms.galleryTorchesLit[0]).toBe(true);
  });

  it('Ruling 538ri 2e: held pry bar touching Key Room gears jams them; empty-hand pinch no longer jams them (Ruling 538tw)', () => {
    // 1. Held pry bar touch
    const simTouch = new WalkSimulation();
    placeWalker(simTouch, KEYROOM_GEAR_RECESS.largeGearCenter[0] + 0.45, -3.5, KEYROOM_GEAR_RECESS.largeGearCenter[2], '6', 0);
    simTouch.state.mechanisms.keyRoomTrapActive = true;
    simTouch.state.mechanisms.keyRoomGearsJammed = false;
    simTouch.state.tools.inventory.prybar.location = 'main_hand';
    const st1 = newSessionRigState();
    st1.closed.main = true;
    const localGears: readonly [number, number, number] = [
      KEYROOM_GEAR_RECESS.largeGearCenter[0] - simTouch.state.walker.x,
      KEYROOM_GEAR_RECESS.largeGearCenter[1] - simTouch.state.walker.y,
      KEYROOM_GEAR_RECESS.largeGearCenter[2] - simTouch.state.walker.z,
    ];
    const r1 = stepSessionFrame(simTouch, colliders, live, sn, st1, makeSample([0, 1.65, 0], makeHand([-0.4, 1.2, -0.3], 0), makeHand(localGears, 1)), 1);
    expect(simTouch.state.mechanisms.keyRoomGearsJammed).toBe(true);
    expect(r1.actions.some((a) => a.action === 'jam_gears')).toBe(true);

    // 2. Ruling 538tw (job 494wb) overturns this half of 538ri 2e: an empty-hand pinch with the pry bar on the belt
    // (hand away from belt) no longer jams the gears; the bar stays on the belt.
    const simPinch = new WalkSimulation();
    placeWalker(simPinch, KEYROOM_GEAR_RECESS.largeGearCenter[0] + 0.45, -3.5, KEYROOM_GEAR_RECESS.largeGearCenter[2], '6', 0);
    simPinch.state.mechanisms.keyRoomTrapActive = true;
    simPinch.state.mechanisms.keyRoomGearsJammed = false;
    simPinch.state.tools.inventory.prybar.location = 'rides_at';
    const st2 = newSessionRigState();
    const r2 = stepSessionFrame(simPinch, colliders, live, sn, st2, makeSample([0, 1.65, 0], makeHand([-0.4, 1.2, -0.3], 0), makeHand([0.25, 1.35, -0.35], 1)), 1);
    expect(simPinch.state.mechanisms.keyRoomGearsJammed).toBe(false);
    expect(r2.actions.some((a) => a.action === 'jam_gears')).toBe(false);
    expect(simPinch.state.tools.inventory.prybar.location).toBe('rides_at');
  });

  it('Ruling 538ri 2f: held lit torch touching Bridge oil basin lights it; empty right-hand pinch no longer lights it (Job 494yd)', () => {
    const basin = BRIDGE_SOLIDS.oilBasin;
    // 1. Held lit torch touch
    const simTouch = new WalkSimulation();
    placeWalker(simTouch, basin.centre[0] - 0.35, -3.5, basin.centre[2] + 0.35, '5', 0);
    simTouch.state.mechanisms.bridgeOilBasinLit = false;
    simTouch.state.tools.inventory.torch.location = 'other_hand';
    simTouch.state.tools.inventory.torch.lit = true;
    const st1 = newSessionRigState();
    st1.closed.other = true;
    const localBasin: readonly [number, number, number] = [
      basin.centre[0] - simTouch.state.walker.x,
      basin.centre[1] - simTouch.state.walker.y + 0.25,
      basin.centre[2] - simTouch.state.walker.z,
    ];
    const r1 = stepSessionFrame(simTouch, colliders, live, sn, st1, makeSample([0, 1.65, 0], makeHand(localBasin, 1), makeHand([0.4, 1.2, -0.3], 0)), 1);
    expect(simTouch.state.mechanisms.bridgeOilBasinLit).toBe(true);
    expect(r1.actions.some((a) => a.action === 'light_bridge_oil')).toBe(true);

    // 2. Job 494yd: in headset, the lit torch itself must be at the basin; an empty right-hand pinch with the lit torch
    // held away in the left hand no longer lights the basin.
    const simPinch = new WalkSimulation();
    placeWalker(simPinch, basin.centre[0] - 0.35, -3.5, basin.centre[2] + 0.35, '5', 0);
    simPinch.state.mechanisms.bridgeOilBasinLit = false;
    simPinch.state.tools.inventory.torch.location = 'other_hand';
    simPinch.state.tools.inventory.torch.lit = true;
    simPinch.state.tools.inventory.brush.location = 'rides_at';
    const st2 = newSessionRigState();
    st2.closed.other = true;
    const r2 = stepSessionFrame(simPinch, colliders, live, sn, st2, makeSample([0, 1.65, 0], makeHand([-0.6, 1.6, 0.2], 1), makeHand([0.1, 1.0, -0.15], 1)), 1);
    expect(simPinch.state.mechanisms.bridgeOilBasinLit).toBe(false);
    expect(r2.actions.some((a) => a.action === 'light_bridge_oil')).toBe(false);
    expect(simPinch.state.tools.inventory.brush.location).toBe('main_hand');
  });
});
