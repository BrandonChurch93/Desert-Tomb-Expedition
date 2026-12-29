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

function makeGalleryEscapeSim(xStart: number, zStart = -104.5, yaw = Math.PI) {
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
  m.escapeFurthestRoom = 'gallery';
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

function makeControllerSample(stickY = -1, run = true): SessionSample {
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

function makeTrackedHandSwingSample(frame: number): SessionSample {
  // Opposite-phase arm swing straight forward/back (no lateral sweep) drives forward walk/run in tracked hands.
  const phase = Math.sin(frame * 0.55) * 0.24;
  return {
    head: { position: [0, 1.65, 0], quaternion: [0, 0, 0, 1] },
    left: {
      kind: 'hand',
      position: [-0.22, 1.12, -0.25 + phase],
      quaternion: [0, 0, 0, 1],
      stick: [0, 0],
      stickPressed: false,
      squeeze: 0,
      pinch: 0,
    },
    right: {
      kind: 'hand',
      position: [0.22, 1.12, -0.25 - phase],
      quaternion: [0, 0, 0, 1],
      stick: [0, 0],
      stickPressed: false,
      squeeze: 0,
      pinch: 0,
    },
  };
}

describe('Order 233: Gallery of Kings straight centre-aisle escape run deflects and slides past with no dead stop', () => {
  it('desktop straight run (no sidestep) clears the entire Gallery (-104.5 -> -70.0) across centre lanes with 0 dead stops and 0 set-backs', () => {
    const lanes = [-0.8, -0.5, -0.25, 0.0, 0.25, 0.5, 0.8];
    for (const x0 of lanes) {
      const { sim, colliders, live } = makeGalleryEscapeSim(x0, -104.5, Math.PI);
      let stallTicks = 0;
      let maxStallTicks = 0;
      for (let t = 0; t < 1600 && sim.state.walker.z < -70.0; t++) {
        const px = sim.state.walker.x;
        const pz = sim.state.walker.z;
        stepLiveTicks(sim, colliders, live, { forward: 1, right: 0, turn: 0, run: true }, 1);
        const moved = Math.hypot(sim.state.walker.x - px, sim.state.walker.z - pz);
        if (moved < 0.005) {
          stallTicks++;
          if (stallTicks > maxStallTicks) maxStallTicks = stallTicks;
        } else {
          stallTicks = 0;
        }
      }
      expect(sim.state.danger.setBackCount, `lane x0=${x0}: no set-back`).toBe(0);
      expect(maxStallTicks, `lane x0=${x0}: no dead stop`).toBeLessThan(10);
      expect(sim.state.walker.z, `lane x0=${x0}: reached Key Room doorway`).toBeGreaterThanOrEqual(-70.0);
    }
  });

  it('headset controllers straight centre-aisle run clears the entire Gallery (-104.5 -> -70.0) with 0 dead stops and 0 set-backs', () => {
    const { sim, colliders, live, sess } = makeGalleryEscapeSim(0.0, -104.5, Math.PI);
    const rig = newSessionRigState();
    const sample = makeControllerSample(-1, true);
    let stallFrames = 0;
    let maxStallFrames = 0;
    for (let f = 0; f < 450 && sim.state.walker.z < -70.0; f++) {
      const px = sim.state.walker.x;
      const pz = sim.state.walker.z;
      stepSessionFrame(sim, colliders, live, sess, rig, sample, 4);
      const moved = Math.hypot(sim.state.walker.x - px, sim.state.walker.z - pz);
      if (moved < 0.01) {
        stallFrames++;
        if (stallFrames > maxStallFrames) maxStallFrames = stallFrames;
      } else {
        stallFrames = 0;
      }
    }
    expect(sim.state.danger.setBackCount).toBe(0);
    expect(maxStallFrames).toBeLessThan(5);
    expect(sim.state.walker.z).toBeGreaterThanOrEqual(-70.0);
  });

  it('headset tracked hands straight centre-aisle run clears the entire Gallery (-104.5 -> -70.0) with 0 dead stops and 0 set-backs', () => {
    const { sim, colliders, live, sess } = makeGalleryEscapeSim(0.0, -104.5, Math.PI);
    const rig = newSessionRigState();
    let stallFrames = 0;
    let maxStallFrames = 0;
    for (let f = 0; f < 700 && sim.state.walker.z < -70.0; f++) {
      const px = sim.state.walker.x;
      const pz = sim.state.walker.z;
      stepSessionFrame(sim, colliders, live, sess, rig, makeTrackedHandSwingSample(f), 4);
      const moved = Math.hypot(sim.state.walker.x - px, sim.state.walker.z - pz);
      if (f > 5 && moved < 0.01) {
        stallFrames++;
        if (stallFrames > maxStallFrames) maxStallFrames = stallFrames;
      } else {
        stallFrames = 0;
      }
    }
    expect(sim.state.danger.setBackCount).toBe(0);
    expect(maxStallFrames).toBeLessThan(5);
    expect(sim.state.walker.z).toBeGreaterThanOrEqual(-70.0);
  });

  it('Order 206 doorway set-back still returns to the Burial doorway facing +z and a straight run from there clears the Gallery', () => {
    const { sim, colliders, live } = makeGalleryEscapeSim(0.0, -90.0, 0);
    for (let t = 0; t < 1600 && sim.state.danger.setBackCount === 0; t++) {
      stepLiveTicks(sim, colliders, live, { forward: 0, right: 0, turn: 0, run: false }, 1);
    }
    expect(sim.state.danger.setBackCount).toBe(1);
    expect(sim.state.danger.lastSetBack?.id).toBe('sb_escape_gallery');
    expect(sim.state.walker.x).toBeCloseTo(0, 3);
    expect(sim.state.walker.z).toBeCloseTo(-104.5, 3);
    expect(sim.state.walker.yaw).toBeCloseTo(Math.PI, 4);

    // Immediately run straight forward from the set-back doorway with zero sidestepping.
    for (let t = 0; t < 1600 && sim.state.walker.z < -70.0; t++) {
      stepLiveTicks(sim, colliders, live, { forward: 1, right: 0, turn: 0, run: true }, 1);
    }
    expect(sim.state.danger.setBackCount).toBe(1);
    expect(sim.state.walker.z).toBeGreaterThanOrEqual(-70.0);
  });
});
