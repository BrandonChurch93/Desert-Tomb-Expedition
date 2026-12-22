import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { buildLayoutColliders } from '../scenes/colliders';
import { WalkSimulation } from './simulation';
import { liveNumbers } from './live-step';
import {
  newSessionRigState,
  sessionNumbers,
  stepSessionFrame,
  type SessionHandSample,
  type SessionSample,
} from './session-input';

const ROOT = resolve(import.meta.dirname, '../..');
const config = JSON.parse(readFileSync(resolve(ROOT, 'config/showcase.json'), 'utf8'));
const live = liveNumbers(config);
const sn = sessionNumbers(config);
const colliders = buildLayoutColliders();

function yawQuat(yaw: number): readonly [number, number, number, number] {
  return [0, Math.sin(yaw * 0.5), 0, Math.cos(yaw * 0.5)];
}

/** Rotate local offset (right = +X, forward = -Z) by head yaw into floor space. */
function handInHeadFrame(yaw: number, localX: number, localY: number, localZ: number): [number, number, number] {
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  // Three.js Y-up right-handed yaw: +yaw turns left (CCW from above).
  // x' = x*cos(yaw) + z*sin(yaw), z' = -x*sin(yaw) + z*cos(yaw)
  return [localX * c + localZ * s, localY, -localX * s + localZ * c];
}

function makeHand(pos: [number, number, number]): SessionHandSample {
  return {
    kind: 'hand',
    position: pos,
    quaternion: [0, 0, 0, 1],
    squeeze: 0,
    pinch: 0,
    stick: [0, 0],
    stickPressed: false,
  };
}

function runBodyTurn(turnTicks: number): { distOut: number; distBack: number } {
  const sim = new WalkSimulation(42);
  sim.state.walker.x = 0;
  sim.state.walker.y = -3.5;
  sim.state.walker.z = -40;
  sim.state.walker.yaw = 0;
  sim.state.areaId = '4';
  const st = newSessionRigState();

  const stepAtYaw = (yaw: number) => {
    const sample: SessionSample = {
      head: { position: [0, 1.6, 0], quaternion: yawQuat(yaw) },
      left: makeHand(handInHeadFrame(yaw, -0.2, 1.0, -0.15)),
      right: makeHand(handInHeadFrame(yaw, 0.2, 1.0, -0.15)),
    };
    stepSessionFrame(sim, colliders, live, sn, st, sample, 1);
  };

  // Stand 2 ticks
  for (let i = 0; i < 2; i++) stepAtYaw(0);
  const x0 = sim.state.walker.x;
  const z0 = sim.state.walker.z;

  // Turn head + body 90 degrees over turnTicks, then 24 ticks still
  for (let i = 1; i <= turnTicks; i++) {
    stepAtYaw((Math.PI * 0.5 * i) / turnTicks);
  }
  for (let i = 0; i < 24; i++) stepAtYaw(Math.PI * 0.5);
  const x1 = sim.state.walker.x;
  const z1 = sim.state.walker.z;
  const distOut = Math.hypot(x1 - x0, z1 - z0);

  // Turn back 90 degrees over turnTicks, then 24 ticks still
  for (let i = 1; i <= turnTicks; i++) {
    stepAtYaw(Math.PI * 0.5 * (1 - i / turnTicks));
  }
  for (let i = 0; i < 24; i++) stepAtYaw(0);
  const x2 = sim.state.walker.x;
  const z2 = sim.state.walker.z;
  const distBack = Math.hypot(x2 - x1, z2 - z1);

  return { distOut, distBack };
}

describe('494ri (Ruling 538ri 2a): body turn must not walk', () => {
  it('turning the body 90 degrees in 60 ticks (1.0 s) and back moves 0.000 m', () => {
    const { distOut, distBack } = runBodyTurn(60);
    expect(distOut).toBeCloseTo(0, 6);
    expect(distBack).toBeCloseTo(0, 6);
  });

  it('turning the body 90 degrees in 30 ticks (0.5 s) and back moves 0.000 m', () => {
    const { distOut, distBack } = runBodyTurn(30);
    expect(distOut).toBeCloseTo(0, 6);
    expect(distBack).toBeCloseTo(0, 6);
  });

  it('turning the head alone 90 degrees in 30 ticks with hands still in floor space moves 0.000 m', () => {
    const sim = new WalkSimulation(42);
    sim.state.walker.x = 0;
    sim.state.walker.y = -3.5;
    sim.state.walker.z = -40;
    sim.state.walker.yaw = 0;
    sim.state.areaId = '4';
    const st = newSessionRigState();
    const x0 = sim.state.walker.x;
    const z0 = sim.state.walker.z;

    for (let i = 0; i <= 30; i++) {
      const yaw = (Math.PI * 0.5 * i) / 30;
      const sample: SessionSample = {
        head: { position: [0, 1.6, 0], quaternion: yawQuat(yaw) },
        left: makeHand([-0.2, 1.0, -0.15]),
        right: makeHand([0.2, 1.0, -0.15]),
      };
      stepSessionFrame(sim, colliders, live, sn, st, sample, 1);
    }
    expect(Math.hypot(sim.state.walker.x - x0, sim.state.walker.z - z0)).toBeCloseTo(0, 6);
  });

  it('a true arm swing (hands opposite along a steady gaze) still walks forward cleanly', () => {
    const sim = new WalkSimulation(42);
    sim.state.walker.x = 0;
    sim.state.walker.y = -3.5;
    sim.state.walker.z = -40;
    sim.state.walker.yaw = 0;
    sim.state.areaId = '4';
    const st = newSessionRigState();
    const z0 = sim.state.walker.z;

    for (let t = 0; t < 60; t++) {
      const phase = (t / 60) * Math.PI * 4; // 2 Hz swing
      const swing = 0.22 * Math.sin(phase);
      const sample: SessionSample = {
        head: { position: [0, 1.6, 0], quaternion: yawQuat(0) },
        left: makeHand([-0.25, 1.0, -0.25 - swing]),
        right: makeHand([0.25, 1.0, -0.25 + swing]),
      };
      stepSessionFrame(sim, colliders, live, sn, st, sample, 1);
    }
    const moved = z0 - sim.state.walker.z;
    expect(moved).toBeGreaterThan(0.5);
  });
});
