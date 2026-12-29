import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { buildLayoutColliders } from '../../scenes/colliders';
import { WalkSimulation } from '../../walk/simulation';
import { liveNumbers, stepLiveTicks } from '../../walk/live-step';
import {
  newSessionRigState,
  sessionNumbers,
  stepSessionFrame,
  type SessionSample,
} from '../../walk/session-input';

const showcaseConfig = JSON.parse(
  readFileSync(new URL('../../../config/showcase.json', import.meta.url), 'utf8'),
);

function makeEscapeSim(zStart: number, xStart: number, room: 'burial' | 'gallery' | 'keyroom' | 'bridge' | 'pillars' | 'ramp', yaw = Math.PI) {
  const cfg = showcaseConfig;
  const sim = new WalkSimulation(cfg);
  const colliders = buildLayoutColliders();
  for (const c of colliders) {
    if (c.escapeOnly) c.active = true;
  }
  const s = sim.state;
  const m = s.mechanisms;
  m.tombDoorOpenProgress = 1;
  m.bridgeSwingProgress = 1;
  m.keyRoomDoorsLockedOpen = true;
  m.scorpionDefeated = true;
  m.maskLifted = true;
  m.escapeActive = true;
  m.escapeFurthestRoom = room;
  m.escapeKingsToppled = 2;
  m.escapePillarsFallen = 3;
  s.tools.inventory.mask.location = 'main_hand';
  s.walker.x = xStart;
  s.walker.y = -3.5;
  s.walker.z = zStart;
  s.walker.eyeY = -3.5 + cfg.walk.eyeHeightM;
  s.walker.yaw = yaw;
  s.walker.pitch = 0;
  return { cfg, sim, colliders, live: liveNumbers(cfg), sess: sessionNumbers(cfg) };
}

function makeHeadSample(stickY = 0, run = false): SessionSample {
  return {
    head: { position: [0, 1.65, 0], quaternion: [0, 0, 0, 1] },
    left: {
      kind: 'controller',
      position: [-0.2, 1.2, -0.2],
      quaternion: [0, 0, 0, 1],
      stick: [0, stickY],
      stickPressed: run,
      squeeze: 0,
      pinch: 0,
    },
    right: {
      kind: 'controller',
      position: [0.2, 1.2, -0.2],
      quaternion: [0, 0, 0, 1],
      stick: [0, 0],
      stickPressed: false,
      squeeze: 0,
      pinch: 0,
    },
  };
}

describe('Order 206: rounded escape obstacle sliding + doorway set-backs facing the way out', () => {
  it('slides cleanly past Gallery fallen king, toppling king, sand mounds 1 & 2, and Hall of Pillars fallen column on straight-forward desktop run', () => {
    const cases = [
      { label: 'Gallery fallen king (west shoulder)', room: 'gallery' as const, x: -0.8, z: -103.0, expectZ: -99.5 },
      { label: 'Gallery toppling king (east shoulder)', room: 'gallery' as const, x: -0.85, z: -98.5, expectZ: -96.0 },
      { label: 'Gallery sand mound 1 (east shoulder)', room: 'gallery' as const, x: -1.1, z: -96.5, expectZ: -93.5 },
      { label: 'Gallery sand mound 2 (center walk line x=0)', room: 'gallery' as const, x: 0.0, z: -91.5, expectZ: -88.5 },
      { label: 'Hall of Pillars fallen column 1 (east shoulder)', room: 'pillars' as const, x: -1.65, z: -44.0, expectZ: -37.0 },
    ];
    for (const c of cases) {
      const { sim, colliders, live } = makeEscapeSim(c.z, c.x, c.room, Math.PI);
      stepLiveTicks(sim, colliders, live, { forward: 1, right: 0, turn: 0, run: true }, 180);
      expect(sim.state.danger.setBackCount, `${c.label}: no set-back`).toBe(0);
      expect(sim.state.walker.z, `${c.label}: slid past obstacle`).toBeGreaterThan(c.expectZ);
    }
  });

  it('slides cleanly past Gallery sand mound 2 in WebXR controller session run', () => {
    const { sim, colliders, live, sess } = makeEscapeSim(-91.5, 0.0, 'gallery', Math.PI);
    const rig = newSessionRigState();
    const sample = makeHeadSample(-1, true);
    for (let f = 0; f < 45; f++) {
      stepSessionFrame(sim, colliders, live, sess, rig, sample, 4);
    }
    expect(sim.state.danger.setBackCount).toBe(0);
    expect(sim.state.walker.z).toBeGreaterThan(-88.5);
  });

  it('returns to the last crossed doorway facing the way out (+z, yaw=PI) on desktop and WebXR across every escape doorway', () => {
    const doorways: Array<{
      room: 'burial' | 'gallery' | 'keyroom' | 'bridge' | 'pillars' | 'ramp';
      stallZ: number;
      expectedId: string;
      expectedPos: readonly [number, number, number];
    }> = [
      { room: 'burial', stallZ: -108.0, expectedId: 'sb_escape_burial', expectedPos: [-1.312, -3.0, -111.125] },
      { room: 'gallery', stallZ: -88.0, expectedId: 'sb_escape_gallery', expectedPos: [0, -3.5, -104.5] },
      { room: 'keyroom', stallZ: -67.5, expectedId: 'sb_escape_keyroom', expectedPos: [0, -3.5, -70.0] },
      { room: 'bridge', stallZ: -64.3, expectedId: 'sb_escape_bridge_sand', expectedPos: [0, -3.5, -65.0] },
      { room: 'pillars', stallZ: -45.0, expectedId: 'sb_escape_pillars', expectedPos: [0, -3.5, -53.0] },
      { room: 'ramp', stallZ: -14.0, expectedId: 'sb_escape_ramp', expectedPos: [0, -3.5, -28.0] },
    ];

    for (const d of doorways) {
      // Desktop: player turned backward (yaw = 0, facing -Z) when caught by rising sand
      const desk = makeEscapeSim(d.stallZ, 0.0, d.room, 0);
      desk.sim.state.walker.pitch = -0.35;
      for (let t = 0; t < 1600 && desk.sim.state.danger.setBackCount === 0; t++) {
        stepLiveTicks(desk.sim, desk.colliders, desk.live, { forward: 0, right: 0, turn: 0, run: false }, 1);
      }
      expect(desk.sim.state.danger.setBackCount, `${d.room} desktop set-back fired`).toBe(1);
      expect(desk.sim.state.danger.lastSetBack?.id).toBe(d.expectedId);
      expect([desk.sim.state.walker.x, desk.sim.state.walker.y, desk.sim.state.walker.z]).toEqual(d.expectedPos);
      expect(desk.sim.state.walker.yaw, `${d.room} desktop yaw faces +z`).toBeCloseTo(Math.PI, 6);
      expect(desk.sim.state.walker.pitch, `${d.room} desktop pitch levelled`).toBeCloseTo(0, 6);

      // WebXR headset session: player turned sideways (yaw = PI/2) when caught by rising sand
      const xr = makeEscapeSim(d.stallZ, 0.0, d.room, Math.PI / 2);
      const rig = newSessionRigState();
      const idle = makeHeadSample(0, false);
      for (let f = 0; f < 400 && xr.sim.state.danger.setBackCount === 0; f++) {
        stepSessionFrame(xr.sim, xr.colliders, xr.live, xr.sess, rig, idle, 4);
      }
      expect(xr.sim.state.danger.setBackCount, `${d.room} XR set-back fired`).toBe(1);
      expect(xr.sim.state.danger.lastSetBack?.id).toBe(d.expectedId);
      expect([xr.sim.state.walker.x, xr.sim.state.walker.y, xr.sim.state.walker.z]).toEqual(d.expectedPos);
      expect(xr.sim.state.walker.yaw, `${d.room} XR walker yaw faces +z`).toBeCloseTo(Math.PI, 6);
      expect(rig.rigYaw, `${d.room} XR rigYaw re-aligned to +z`).toBeCloseTo(Math.PI, 6);
      // Next XR frame must stay facing +z (not snap back to PI/2)
      stepSessionFrame(xr.sim, xr.colliders, xr.live, xr.sess, rig, idle, 4);
      expect(xr.sim.state.walker.yaw, `${d.room} XR stays facing +z after next frame`).toBeCloseTo(Math.PI, 6);
    }
  });
});
