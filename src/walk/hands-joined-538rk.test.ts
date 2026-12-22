import { describe, expect, it } from 'vitest';
import showcaseConfig from '../../config/showcase.json';
import { buildLayoutColliders } from '../scenes/colliders';
import { WalkSimulation } from './simulation';
import { interactLive, liveNumbers } from './live-step';
import {
  newSessionRigState,
  sessionNumbers,
  stepSessionFrame,
  type Quat,
  type SessionHandSample,
  type SessionSample,
} from './session-input';

const live = liveNumbers(showcaseConfig);
const sn = sessionNumbers(showcaseConfig);
const colliders = buildLayoutColliders();

function yawQuat(yawRad: number): Quat {
  return [0, Math.sin(yawRad * 0.5), 0, Math.cos(yawRad * 0.5)];
}

function rotateHeadLocal(yawRad: number, localX: number, y: number, localZ: number): [number, number, number] {
  const c = Math.cos(yawRad);
  const s = Math.sin(yawRad);
  return [localX * c + localZ * s, y, -localX * s + localZ * c];
}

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

function runDigCampBodyTurn(direction: 1 | -1, turnTicks: number): number {
  const sim = new WalkSimulation(showcaseConfig.seed);
  sim.state.areaId = '1';
  sim.state.walker.x = 23.2;
  sim.state.walker.y = -1.2;
  sim.state.walker.z = 50.7;
  sim.state.walker.yaw = 0;

  const st = newSessionRigState();
  const frameAt = (yaw: number): SessionSample => ({
    head: { position: [0, 1.6, 0], quaternion: yawQuat(yaw) },
    // Dig Camp pose (Ruling 538rk 3c): hands 0.25 m to the side of the head, 0.85 m up, going round with the body
    left: makeHand(rotateHeadLocal(yaw, -0.25, 0.85, 0)),
    right: makeHand(rotateHeadLocal(yaw, 0.25, 0.85, 0)),
  });

  // Stand still 1 second (60 ticks) first
  for (let i = 0; i < 60; i++) {
    stepSessionFrame(sim, colliders, live, sn, st, frameAt(0), 1);
  }
  const x0 = sim.state.walker.x;
  const z0 = sim.state.walker.z;

  // Turn 90 degrees left (+1) or right (-1) in turnTicks ticks
  for (let i = 1; i <= turnTicks; i++) {
    const yaw = (direction * Math.PI * 0.5 * i) / turnTicks;
    stepSessionFrame(sim, colliders, live, sn, st, frameAt(yaw), 1);
  }
  // Hold still 24 ticks after the turn
  const finalYaw = direction * Math.PI * 0.5;
  for (let i = 0; i < 24; i++) {
    stepSessionFrame(sim, colliders, live, sn, st, frameAt(finalYaw), 1);
  }
  return Math.hypot(sim.state.walker.x - x0, sim.state.walker.z - z0);
}

describe('Ruling 538rk / 494rm: joined Hands stack (494ra + 494rb + 494qy + 494ri + 494rl)', () => {
  it('3c: Dig Camp body-turn pose (hands 0.25 m side, 0.85 m up) moves 0.000 m on 90-deg turns in 0.5 s and 1.0 s, left and right', () => {
    const left05 = runDigCampBodyTurn(1, 30);
    const right05 = runDigCampBodyTurn(-1, 30);
    const left10 = runDigCampBodyTurn(1, 60);
    const right10 = runDigCampBodyTurn(-1, 60);
    console.log(
      `DIGCAMP_BODY_TURN_494RM left0.5s=${left05.toFixed(3)}m right0.5s=${right05.toFixed(3)}m left1.0s=${left10.toFixed(3)}m right1.0s=${right10.toFixed(3)}m`,
    );
    expect(left05).toBeLessThanOrEqual(0.02);
    expect(right05).toBeLessThanOrEqual(0.02);
    expect(left10).toBeLessThanOrEqual(0.02);
    expect(right10).toBeLessThanOrEqual(0.02);
    expect(left05).toBeCloseTo(0, 6);
    expect(right05).toBeCloseTo(0, 6);
    expect(left10).toBeCloseTo(0, 6);
    expect(right10).toBeCloseTo(0, 6);
  });

  it('3a: 494ra back/side sweeps, step cue, and closed tomb door head-step stop still hold after merge', () => {
    // Closed tomb door holds a 1.5 m room-scale head step
    const doorSim = new WalkSimulation(showcaseConfig.seed);
    doorSim.state.areaId = '2';
    doorSim.state.walker.x = 0;
    doorSim.state.walker.y = -0.195;
    doorSim.state.walker.z = 1.138;
    doorSim.state.walker.yaw = 0;
    doorSim.state.mechanisms.tombDoorOpenProgress = 0;
    const doorSt = newSessionRigState();
    stepSessionFrame(doorSim, colliders, live, sn, doorSt, {
      head: { position: [0, 1.6, 0], quaternion: [0, 0, 0, 1] },
      left: makeHand([-0.25, 0.85, 0]),
      right: makeHand([0.25, 0.85, 0]),
    }, 1);
    for (let i = 1; i <= 30; i++) {
      const hz = (-1.5 * i) / 30;
      stepSessionFrame(doorSim, colliders, live, sn, doorSt, {
        head: { position: [0, 1.6, hz], quaternion: [0, 0, 0, 1] },
        left: makeHand([-0.25, 0.85, hz]),
        right: makeHand([0.25, 0.85, hz]),
      }, 1);
    }
    expect(doorSim.state.walker.z).toBeGreaterThanOrEqual(0.5);

    // Back sweep moves backward (+z when facing -z) and emits a step cue
    const sweepSim = new WalkSimulation(showcaseConfig.seed);
    sweepSim.state.areaId = '4';
    sweepSim.state.walker.x = 0;
    sweepSim.state.walker.y = -3.5;
    sweepSim.state.walker.z = -40;
    sweepSim.state.walker.yaw = 0;
    const sweepSt = newSessionRigState();
    const z0 = sweepSim.state.walker.z;
    const eventsBefore = sweepSim.state.events.length;
    for (let i = 0; i <= 20; i++) {
      const zOff = -0.3 + i * 0.02; // both hands sweeping backward (+z) at 1.2 m/s
      stepSessionFrame(sweepSim, colliders, live, sn, sweepSt, {
        head: { position: [0, 1.6, 0], quaternion: [0, 0, 0, 1] },
        left: makeHand([-0.25, 1.0, zOff]),
        right: makeHand([0.25, 1.0, zOff]),
      }, 1);
    }
    expect(sweepSim.state.walker.z).toBeGreaterThan(z0 + 0.05);
    expect(sweepSim.state.events.length).toBeGreaterThan(eventsBefore);
  });

  it('3b: 494qy oil touch-light & 494rl Burial mask reach and hand-only oil lighting still hold together', () => {
    // Waist-riding lit torch cannot light Pillars oil
    const waistSim = new WalkSimulation(showcaseConfig.seed);
    waistSim.state.areaId = '4';
    waistSim.state.walker.x = 0;
    waistSim.state.walker.y = -3.5;
    waistSim.state.walker.z = -31.0;
    waistSim.state.tools.inventory.torch.lit = true;
    waistSim.state.tools.inventory.torch.location = 'rides_at';
    waistSim.state.tools.torchHolderId = null;
    interactLive(waistSim, live, { hand: 'main', at: [0, -2.5, -31.0], useOnly: false });
    expect(waistSim.state.mechanisms.pillarsOilLit).toBe(false);

    // Burial open sarcophagus 0.30 m waist-forward squeeze takes mask, not belt tool
    const maskSim = new WalkSimulation(showcaseConfig.seed);
    maskSim.state.areaId = '8';
    maskSim.state.walker.x = -1.312;
    maskSim.state.walker.y = -3.0;
    maskSim.state.walker.z = -111.0;
    maskSim.state.walker.yaw = -Math.PI / 2;
    maskSim.state.mechanisms.burialOilLit = true;
    maskSim.state.mechanisms.sarcophagusUnlocked = true;
    maskSim.state.mechanisms.sarcophagusLidOpenProgress = 1.0;
    maskSim.state.tools.inventory.prybar.location = 'rides_at';
    maskSim.state.tools.inventory.brush.location = 'rides_at';
    const res = interactLive(maskSim, live, { hand: 'main', at: [-1.01, -2.18, -111.0], useOnly: false });
    expect(res.action).toBe('lift_mask');
    expect(maskSim.state.mechanisms.maskLifted).toBe(true);
  });
});
