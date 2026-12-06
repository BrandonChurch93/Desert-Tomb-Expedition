import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { WalkSimulation } from './simulation';
import { liveNumbers, stepLiveTicks } from './live-step';
import { buildLayoutColliders } from '../scenes/colliders';
import config from '../../config/showcase.json';

describe('Burial R3 slice 2 — film-only burial gaze & untouched human camera control', () => {
  it('keeps human yaw and pitch 100% untouched in live mode beside the open sarcophagus in Area 8', () => {
    const sim = new WalkSimulation(config.seed);
    const colliders = buildLayoutColliders();
    const nums = liveNumbers(config);

    // Place walker at the exact burial lid-open spot inside Area 8 with lid 100% open and mask resting
    sim.state.areaId = '8';
    sim.state.walker.x = -1.312;
    sim.state.walker.y = -3.0;
    sim.state.walker.z = -110.25;
    sim.state.walker.yaw = 0.25;
    sim.state.walker.pitch = -0.1;
    sim.state.mechanisms.sarcophagusUnlocked = true;
    sim.state.mechanisms.sarcophagusLidOpenProgress = 1.0;
    sim.state.mechanisms.maskLifted = false;

    const startYaw = sim.state.walker.yaw;
    const startPitch = sim.state.walker.pitch;

    // Step 120 live ticks (2 seconds) with zero mouse/key input -> human head must not turn
    stepLiveTicks(
      sim,
      colliders,
      nums,
      { forward: 0, right: 0, turn: 0, run: false, yawDelta: 0, pitchDelta: 0 },
      120,
    );
    expect(sim.state.walker.yaw).toBe(startYaw);
    expect(sim.state.walker.pitch).toBe(startPitch);

    // Apply explicit human look input -> exact human control preserved
    stepLiveTicks(
      sim,
      colliders,
      nums,
      { forward: 0, right: 0, turn: 0, run: false, yawDelta: 0.15, pitchDelta: -0.08 },
      1,
    );
    expect(sim.state.walker.yaw).toBeCloseTo(startYaw + 0.15, 6);
    expect(sim.state.walker.pitch).toBeCloseTo(startPitch - 0.08, 6);

    // Deliberate look-away from the open sarcophagus (+1.8 rad yaw, +0.35 rad pitch) and hold 3s -> zero pull-back
    const beforeLookAwayYaw = sim.state.walker.yaw;
    const beforeLookAwayPitch = sim.state.walker.pitch;
    stepLiveTicks(
      sim,
      colliders,
      nums,
      { forward: 0, right: 0, turn: 0, run: false, yawDelta: 1.8, pitchDelta: 0.35 },
      1,
    );
    const lookedAwayYaw = sim.state.walker.yaw;
    const lookedAwayPitch = sim.state.walker.pitch;
    expect(lookedAwayYaw).toBeCloseTo(beforeLookAwayYaw + 1.8, 6);
    expect(lookedAwayPitch).toBeCloseTo(beforeLookAwayPitch + 0.35, 6);

    stepLiveTicks(
      sim,
      colliders,
      nums,
      { forward: 0, right: 0, turn: 0, run: false, yawDelta: 0, pitchDelta: 0 },
      180,
    );
    expect(sim.state.walker.yaw).toBe(lookedAwayYaw);
    expect(sim.state.walker.pitch).toBe(lookedAwayPitch);
  });

  it('isolates applyAutopilotBurialGaze strictly to stepBlockoutAutopilot and never stepBlockoutLive', () => {
    const engineSrc = readFileSync(resolve('src/core/engine.ts'), 'utf8');
    const liveBlockStart = engineSrc.indexOf('stepBlockoutLive(');
    const autopilotBlockStart = engineSrc.indexOf('stepBlockoutAutopilot(');
    expect(liveBlockStart).toBeGreaterThan(0);
    expect(autopilotBlockStart).toBeGreaterThan(liveBlockStart);

    const liveBlock = engineSrc.slice(liveBlockStart, autopilotBlockStart);
    expect(liveBlock).not.toContain('applyAutopilotBurialGaze');

    const autopilotBlock = engineSrc.slice(autopilotBlockStart, autopilotBlockStart + 3500);
    expect(autopilotBlock).toContain('applyAutopilotBurialGaze');
  });
});
