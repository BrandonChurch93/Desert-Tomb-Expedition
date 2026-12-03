import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import showcaseConfig from '../../config/showcase.json';
import {
  GALLERY_FLOOR_Y,
  SCORPION_FIGHT_FLOOR_POS,
  SCORPION_REST_FLOOR_POS,
  ScorpionRig,
  WALKER_BODY_RADIUS_M,
  WALKER_FIGHT_POS,
  type ScorpionAction,
  type ScorpionTickTelemetry,
} from './scorpion';

function runFullActionSequence(seed: number): {
  frames: ScorpionTickTelemetry[];
  strike0Tip: [number, number, number];
  strike1Tip: [number, number, number];
  maxClawSpreadM: number;
  maxStingerHeightM: number;
  postEmergePos: [number, number, number];
  postBackAwayZ: number;
} {
  const rig = new ScorpionRig(seed);
  const frames: ScorpionTickTelemetry[] = [];

  const stepTicks = (n: number) => {
    for (let i = 0; i < n; i++) {
      frames.push(rig.step());
    }
  };

  // 1. Rest in dark end bay (1.0 s = 60 ticks)
  rig.setAction({ action: 'rest' });
  stepTicks(60);

  // 2. Emerge & walk down gallery aisle to fight position (5.0 s = 300 ticks)
  rig.setAction({ action: 'emerge', targetXZ: [SCORPION_FIGHT_FLOOR_POS[0], SCORPION_FIGHT_FLOOR_POS[2]] });
  stepTicks(300);
  const postEmergePos = rig.getStateSummary().position;

  // 3. Hiss / threat display (1.5 s = 90 ticks)
  rig.setAction({ action: 'hiss' });
  stepTicks(90);

  // 4. Tail lift telegraph (0.75 s = 45 ticks)
  rig.setAction({ action: 'tail_lift' });
  stepTicks(45);

  // 5a. First strike (variant 0: overhead snap, 1.0 s = 60 ticks)
  rig.setAction({ action: 'strike', strikeVariant: 0 });
  let strike0Tip: [number, number, number] = [0, 0, 0];
  for (let i = 0; i < 60; i++) {
    const f = rig.step();
    frames.push(f);
    if (i === 29) strike0Tip = [...f.stingerWorld];
  }

  // 5b. Second strike (variant 1: angled sweeping strike, 1.0 s = 60 ticks)
  rig.setAction({ action: 'strike', strikeVariant: 1 });
  let strike1Tip: [number, number, number] = [0, 0, 0];
  for (let i = 0; i < 60; i++) {
    const f = rig.step();
    frames.push(f);
    if (i === 29) strike1Tip = [...f.stingerWorld];
  }

  // 6. Back away / recoil from torch fire (1.8 s = 108 ticks)
  rig.setAction({ action: 'back_away' });
  stepTicks(108);
  const postBackAwayZ = rig.getStateSummary().position[2];

  // 7. Walk back to fight range (1.5 s = 90 ticks)
  rig.setAction({ action: 'walk', targetXZ: [SCORPION_FIGHT_FLOOR_POS[0], SCORPION_FIGHT_FLOOR_POS[2]] });
  stepTicks(90);

  // 8. Flinch on pry-bar hit (0.8 s = 48 ticks)
  rig.setAction({ action: 'flinch' });
  stepTicks(48);

  // 9. Fall after final hit (1.8 s = 108 ticks)
  rig.setAction({ action: 'fall' });
  stepTicks(108);

  let maxClawSpreadM = 0;
  let maxStingerHeightM = 0;
  for (const f of frames) {
    if (f.clawSpreadM > maxClawSpreadM) maxClawSpreadM = f.clawSpreadM;
    if (f.stingerHeightAboveFloorM > maxStingerHeightM) maxStingerHeightM = f.stingerHeightAboveFloorM;
  }

  rig.dispose();
  return {
    frames,
    strike0Tip,
    strike1Tip,
    maxClawSpreadM,
    maxStingerHeightM,
    postEmergePos,
    postBackAwayZ,
  };
}

describe('grey stand-in giant scorpion rig (Phase 2, step 5)', () => {
  it('flags root and every mesh with userData.standin = true and builds all articulated parts', () => {
    const rig = new ScorpionRig(showcaseConfig.seed);
    expect(rig.root.userData.standin).toBe(true);

    const meshNames: string[] = [];
    rig.root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        expect(obj.userData.standin).toBe(true);
        meshNames.push(obj.name);
      }
    });

    expect(meshNames).toContain('scorpion_prosoma');
    expect(meshNames).toContain('scorpion_mesosoma_0');
    expect(meshNames).toContain('scorpion_mesosoma_3');
    expect(meshNames).toContain('scorpion_tail_mesh_0');
    expect(meshNames).toContain('scorpion_tail_mesh_5');
    expect(meshNames).toContain('scorpion_stinger');
    expect(meshNames).toContain('scorpion_claw_palm_mesh_L');
    expect(meshNames).toContain('scorpion_claw_palm_mesh_R');

    // All 8 articulated legs (L0..L3, R0..R3)
    for (const side of ['L', 'R']) {
      for (let i = 0; i < 4; i++) {
        expect(meshNames).toContain(`scorpion_leg_${side}${i}_femur_mesh`);
        expect(meshNames).toContain(`scorpion_leg_${side}${i}_tibia_mesh`);
      }
    }

    // Rests in dark end bay on gallery floor y = -3.5
    const startState = rig.getStateSummary();
    expect(startState.position[0]).toBeCloseTo(SCORPION_REST_FLOOR_POS[0], 4);
    expect(startState.position[1]).toBeCloseTo(GALLERY_FLOOR_Y, 4);
    expect(startState.position[2]).toBeCloseTo(SCORPION_REST_FLOOR_POS[2], 4);

    rig.dispose();
  });

  it('supports every action, walks to striking reach without entering walker space, and passes all creature checks at every tick', () => {
    const res = runFullActionSequence(showcaseConfig.seed);
    const { frames, strike0Tip, strike1Tip, maxClawSpreadM, maxStingerHeightM, postEmergePos, postBackAwayZ } = res;

    // Covered all required actions
    const seenActions = new Set<ScorpionAction>(frames.map((f) => f.action));
    for (const expected of [
      'rest',
      'emerge',
      'walk',
      'hiss',
      'tail_lift',
      'strike',
      'back_away',
      'flinch',
      'fall',
    ] as const) {
      expect(seenActions.has(expected)).toBe(true);
    }

    // Emerged from dark end bay to fight position within striking reach of walker [0, -3.5, -96.0]
    expect(Math.hypot(postEmergePos[0] - SCORPION_FIGHT_FLOOR_POS[0], postEmergePos[2] - SCORPION_FIGHT_FLOOR_POS[2])).toBeLessThan(0.15);

    // Backed away from fire along -z
    expect(postBackAwayZ).toBeLessThan(postEmergePos[2] - 1.2);

    // Claws spread wide in hiss/display and tail lifts high
    expect(maxClawSpreadM).toBeGreaterThan(5.0);
    expect(maxStingerHeightM).toBeGreaterThan(2.4);

    // Second strike is not a copy of the first
    const strikeDiff = Math.hypot(
      strike0Tip[0] - strike1Tip[0],
      strike0Tip[1] - strike1Tip[1],
      strike0Tip[2] - strike1Tip[2],
    );
    expect(strikeDiff).toBeGreaterThan(0.15);

    // Per-tick deterministic creature checks (kit/03-METHOD.md):
    // 1. Stance-phase foot world XZ drift <= 0.005 m per tick (and <= 0.001 m)
    // 2. Leg IK error <= 0.01 m (and <= 0.001 m)
    // 3. No joint past its limit
    // 4. No part penetrates gallery floor y = -3.5
    // 5. Never enters walker's space at [0, -3.5, -96.0]
    let maxStanceSlideM = 0;
    let maxIkErrorM = 0;
    let maxJointPastLimitDeg = 0;
    let maxFloorPenetrationM = 0;
    let minDistToWalkerM = Infinity;

    for (let t = 0; t < frames.length; t++) {
      const f = frames[t];
      if (f.distanceToWalkerM < minDistToWalkerM) minDistToWalkerM = f.distanceToWalkerM;
      if (f.floorPenetrationM > maxFloorPenetrationM) maxFloorPenetrationM = f.floorPenetrationM;

      for (let i = 0; i < f.legs.length; i++) {
        const leg = f.legs[i];
        if (leg.ikErrorM > maxIkErrorM) maxIkErrorM = leg.ikErrorM;
        if (leg.jointPastLimitDeg > maxJointPastLimitDeg) maxJointPastLimitDeg = leg.jointPastLimitDeg;

        // If foot was in stance on both tick t-1 and tick t, measure XZ drift
        if (t > 0 && leg.stance && frames[t - 1].legs[i].stance) {
          const prev = frames[t - 1].legs[i].actualFootWorld;
          const curr = leg.actualFootWorld;
          const slideXZ = Math.hypot(curr[0] - prev[0], curr[2] - prev[2]);
          if (slideXZ > maxStanceSlideM) maxStanceSlideM = slideXZ;
        }

        // Planted stance foot must sit on gallery floor y = -3.5
        if (leg.stance) {
          expect(Math.abs(leg.actualFootWorld[1] - GALLERY_FLOOR_Y)).toBeLessThanOrEqual(0.001);
        }
      }
    }

    expect(maxStanceSlideM).toBeLessThanOrEqual(0.005);
    expect(maxStanceSlideM).toBeLessThanOrEqual(showcaseConfig.method.creatureChecks.footSlideMaxMm / 1000);
    expect(maxIkErrorM).toBeLessThanOrEqual(0.01);
    expect(maxIkErrorM).toBeLessThanOrEqual(showcaseConfig.method.creatureChecks.legReachMissMaxMm / 1000);
    expect(maxJointPastLimitDeg).toBe(0);
    expect(maxFloorPenetrationM).toBeLessThanOrEqual(
      showcaseConfig.method.creatureChecks.throughFloorOrBodyMaxMm / 1000,
    );
    // Body center never enters walker's space (walker body radius + scorpion front extent)
    expect(minDistToWalkerM).toBeGreaterThan(WALKER_BODY_RADIUS_M + 1.5);
    expect(WALKER_FIGHT_POS[1]).toBe(GALLERY_FLOOR_Y);
  });

  it('is bit-identical when stepping two fresh rigs to the same tick with the same seed', () => {
    const a = runFullActionSequence(showcaseConfig.seed);
    const b = runFullActionSequence(showcaseConfig.seed);

    expect(a.frames.length).toBe(b.frames.length);
    for (let t = 0; t < a.frames.length; t++) {
      const fa = a.frames[t];
      const fb = b.frames[t];
      expect(Object.is(fa.bodyYawRad, fb.bodyYawRad)).toBe(true);
      expect(Object.is(fa.clawSpreadM, fb.clawSpreadM)).toBe(true);
      for (let k = 0; k < 3; k++) {
        expect(Object.is(fa.bodyWorld[k], fb.bodyWorld[k])).toBe(true);
        expect(Object.is(fa.stingerWorld[k], fb.stingerWorld[k])).toBe(true);
      }
      for (let i = 0; i < fa.legs.length; i++) {
        const la = fa.legs[i];
        const lb = fb.legs[i];
        expect(Object.is(la.coxaYawRad, lb.coxaYawRad)).toBe(true);
        expect(Object.is(la.femurPitchRad, lb.femurPitchRad)).toBe(true);
        expect(Object.is(la.kneePitchRad, lb.kneePitchRad)).toBe(true);
        for (let k = 0; k < 3; k++) {
          expect(Object.is(la.actualFootWorld[k], lb.actualFootWorld[k])).toBe(true);
        }
      }
    }
  });
});
