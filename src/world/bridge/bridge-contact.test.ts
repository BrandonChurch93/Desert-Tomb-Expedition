import { describe, expect, it } from 'vitest';
import { BlockoutScene } from '../../scenes/blockout.js';
import showcaseConfig from '../../../config/showcase.json';
import { buildBridgeUnit, BRIDGE_BLADES } from './index';
import {
  bridgeBladeIndexForCollider,
  bridgeBladeWorldCentre,
  buildLayoutColliders,
  hitBridgeBladeIndex,
  syncBridgeBladeColliders,
} from '../../scenes/colliders';
import { WalkSimulation } from '../../walk/simulation';
import { liveNumbers, stepLiveTicks, type LiveMoveInput } from '../../walk/live-step';

const STILL: LiveMoveInput = { forward: 0, right: 0, turn: 0, run: false };
const LIVE = liveNumbers(showcaseConfig);

/** Create a deterministic WalkSimulation initialized on Area 5 with bridge deployed and fires lit. */
function makeBridgeSim(x: number, z: number, yaw = 0): WalkSimulation {
  const sim = new WalkSimulation();
  const s = sim.state;
  s.areaId = '5';
  s.stateId = 'bridge_crossing';
  s.walker.x = x;
  s.walker.y = -3.5;
  s.walker.z = z;
  s.walker.eyeY = -3.5 + LIVE.eyeHeightM;
  s.walker.yaw = yaw;
  s.mechanisms.bridgeOilBasinLit = true;
  s.mechanisms.bridgeFarBowlsLit = true;
  s.mechanisms.bridgeChainPulled = true;
  s.mechanisms.bridgeSwingProgress = 1;
  return sim;
}

/** Find the first tick >= startTick where blade `idx` satisfies the predicate on its world X centre. */
function findTickForBlade(idx: number, predicate: (bx: number) => boolean, startTick = 0, maxSearch = 1200): number {
  const spec = BRIDGE_BLADES[idx];
  for (let tick = startTick; tick <= startTick + maxSearch; tick++) {
    const t = tick / LIVE.tickHz;
    const angle = spec.maxAngleRad * Math.sin(t * spec.angularFreqRadPerSec + spec.phaseOffsetRad);
    const [bx] = bridgeBladeWorldCentre(idx, angle);
    if (predicate(bx)) return tick;
  }
  throw new Error(`No tick found for blade ${idx}`);
}

/** Set sim.state.tick and advance one tick so mechanisms.bladeAnglesRad matches `targetTick`. */
function syncSimToTick(sim: WalkSimulation, targetTick: number): void {
  sim.state.tick = Math.max(0, targetTick - 1);
  sim.stepOneTick();
}

describe('Bridge R10: pendulum blade visual-physical agreement, contact vs clearance, and both travel directions', () => {
  it('keeps mechanisms.bladeAnglesRad, bridgeBladeWorldCentre, and BoxColliders bit-for-bit aligned with rendered BridgeUnit blades', () => {
    const bridge = buildBridgeUnit({ seed: 1, tier: 'rough' });
    const sim = makeBridgeSim(0, -55.0);
    const colliders = buildLayoutColliders();

    for (const tick of [0, 17, 60, 143, 300, 612]) {
      if (tick > 0) syncSimToTick(sim, tick);
      const t = sim.state.tick / LIVE.tickHz;
      bridge.update(t);
      syncBridgeBladeColliders(colliders, sim.state.mechanisms.bladeAnglesRad, sim.state.mechanisms.bladeFallen);

      for (let i = 0; i < BRIDGE_BLADES.length; i++) {
        const renderedAngle = bridge.blades[i].getAngleRad();
        expect(sim.state.mechanisms.bladeAnglesRad[i]).toBeCloseTo(renderedAngle, 10);

        const renderedCentre = bridge.blades[i].getWorldBladeCentre();
        const [bx, by, bz] = bridgeBladeWorldCentre(i, sim.state.mechanisms.bladeAnglesRad[i]);
        expect(bx).toBeCloseTo(renderedCentre.x, 10);
        expect(by).toBeCloseTo(renderedCentre.y, 10);
        expect(bz).toBeCloseTo(renderedCentre.z, 10);
        expect(Math.abs(bx)).toBeLessThanOrEqual(BRIDGE_BLADES[i].maxLateralSwing + 1e-6);

        const col = colliders.find((c) => bridgeBladeIndexForCollider(c) === i)!;
        expect(col.active).toBe(true);
        expect(col.centre[0]).toBeCloseTo(bx, 10);
        expect(col.centre[1]).toBeCloseTo(by, 10);
        expect(col.centre[2]).toBeCloseTo(bz, 10);
        expect(col.tiltZRad).toBeCloseTo(renderedAngle, 10);
      }
    }

    bridge.dispose();
  });

  it('triggers sb_bridge_blade on contact and allows clean passage on clearance for all four blades (0..3)', () => {
    const colliders = buildLayoutColliders();

    for (let i = 0; i < BRIDGE_BLADES.length; i++) {
      const bz = BRIDGE_BLADES[i].z;

      // 1. Contact case: blade centred (|bx| < 0.15 m); walking forward (-z) into blade triggers sb_bridge_blade
      const hitTick = findTickForBlade(i, (bx) => Math.abs(bx) < 0.15, 10);
      const hitSim = makeBridgeSim(0, bz + 0.30, 0);
      syncSimToTick(hitSim, hitTick);
      for (let t = 0; t < 12 && hitSim.state.danger.setBackCount === 0; t++) {
        stepLiveTicks(hitSim, colliders, LIVE, { ...STILL, forward: 1 }, 1);
      }
      expect(hitSim.state.danger.setBackCount).toBe(1);
      expect(hitSim.state.danger.lastSetBack?.id).toBe('sb_bridge_blade');
      expect([hitSim.state.walker.x, hitSim.state.walker.y, hitSim.state.walker.z]).toEqual([0, -3.5, -55.0]);
      // Bridge stays deployed and fires remain lit after blade setback
      expect(hitSim.state.mechanisms.bridgeSwingProgress).toBe(1);
      expect(hitSim.state.mechanisms.bridgeOilBasinLit).toBe(true);
      expect(hitSim.state.mechanisms.bridgeFarBowlsLit).toBe(true);

      // 2. Standing still on the blade Z-plane while it swings across centre also triggers sb_bridge_blade
      const standTick = findTickForBlade(i, (bx) => Math.abs(bx) > 1.5, 10);
      const standSim = makeBridgeSim(0, bz, 0);
      syncSimToTick(standSim, standTick);
      expect(standSim.state.danger.setBackCount).toBe(0);
      stepLiveTicks(standSim, colliders, LIVE, STILL, 180);
      expect(standSim.state.danger.setBackCount).toBe(1);
      expect(standSim.state.danger.lastSetBack?.id).toBe('sb_bridge_blade');

      // 3. Clearance case: blade near extreme (|bx| > 1.55 m); walking forward (-z) clears blade cleanly
      const clearTick = findTickForBlade(i, (bx) => Math.abs(bx) > 1.55, 10);
      const clearSim = makeBridgeSim(0, bz + 0.32, 0);
      syncSimToTick(clearSim, clearTick);
      stepLiveTicks(clearSim, colliders, LIVE, { ...STILL, forward: 1 }, 28);
      expect(clearSim.state.danger.setBackCount).toBe(0);
      expect(clearSim.state.walker.z).toBeLessThan(bz - 0.25);
    }
  });

  it('supports timed crossing with ordinary movement input in BOTH directions (-z entering and +z returning) and rejects untimed return', () => {
    const colliders = buildLayoutColliders();

    const crossBridgeTimed = (sim: WalkSimulation, targetZ: number, yaw: number): number => {
      sim.state.walker.yaw = yaw;
      const goingNeg = targetZ < sim.state.walker.z;
      let ticks = 0;
      while (ticks < 1800) {
        const z = sim.state.walker.z;
        if (goingNeg ? z <= targetZ : z >= targetZ) break;
        // Look at the next blade ahead within 0.60 m; pause if it is close to blocking, else step forward
        const nextBlade = BRIDGE_BLADES.find((b) =>
          goingNeg ? b.z < z + 0.22 && b.z > z - 0.60 : b.z > z - 0.22 && b.z < z + 0.60,
        );
        let safeToStep = true;
        if (nextBlade) {
          const idx = nextBlade.index;
          // Require blade to be well clear (|bx| > 1.15 m) now and 0.25 s ahead
          const tNow = sim.state.tick / LIVE.tickHz;
          const tSoon = (sim.state.tick + 15) / LIVE.tickHz;
          const bxNow = Math.sin(nextBlade.maxAngleRad * Math.sin(tNow * nextBlade.angularFreqRadPerSec + nextBlade.phaseOffsetRad)) * nextBlade.chainLength;
          const bxSoon = Math.sin(nextBlade.maxAngleRad * Math.sin(tSoon * nextBlade.angularFreqRadPerSec + nextBlade.phaseOffsetRad)) * nextBlade.chainLength;
          // If already inside the blade's Z band, keep moving through; otherwise wait until clear
          const insideBand = Math.abs(z - nextBlade.z) < 0.24;
          if (!insideBand && (Math.abs(bxNow) < 1.15 || Math.abs(bxSoon) < 1.05)) {
            safeToStep = false;
          }
          // Sanity check: live bladeAnglesRad agrees with tNow
          expect(sim.state.mechanisms.bladeAnglesRad[idx]).toBeCloseTo(
            nextBlade.maxAngleRad * Math.sin(tNow * nextBlade.angularFreqRadPerSec + nextBlade.phaseOffsetRad),
            6,
          );
        }
        stepLiveTicks(sim, colliders, LIVE, { ...STILL, forward: safeToStep ? 1 : 0 }, 1);
        ticks++;
      }
      return ticks;
    };

    // Direction 1: Enter (-z) from near ledge (-55.2) across all 4 blades to far ledge (-64.0)
    const sim = makeBridgeSim(0, -55.2, 0);
    const enterTicks = crossBridgeTimed(sim, -64.0, 0);
    expect(enterTicks).toBeLessThan(1800);
    expect(sim.state.walker.z).toBeLessThanOrEqual(-64.0);
    expect(sim.state.danger.setBackCount).toBe(0);

    // Direction 2: Return (+z) from far ledge (-64.0) across all 4 blades back to near ledge (-55.2)
    const returnTicks = crossBridgeTimed(sim, -55.2, Math.PI);
    expect(returnTicks).toBeLessThan(1800);
    expect(sim.state.walker.z).toBeGreaterThanOrEqual(-55.2);
    expect(sim.state.danger.setBackCount).toBe(0);

    // Untimed return (+z) straight into centred blade 4 triggers sb_bridge_blade
    const badReturnTick = findTickForBlade(3, (bx) => Math.abs(bx) < 0.15, 10);
    const badReturnSim = makeBridgeSim(0, BRIDGE_BLADES[3].z - 0.30, Math.PI);
    syncSimToTick(badReturnSim, badReturnTick);
    stepLiveTicks(badReturnSim, colliders, LIVE, { ...STILL, forward: 1 }, 12);
    expect(badReturnSim.state.danger.setBackCount).toBe(1);
    expect(badReturnSim.state.danger.lastSetBack?.id).toBe('sb_bridge_blade');
  });

  it('disables fallen blades in the escape and keeps shaft falls intact', () => {
    const colliders = buildLayoutColliders();

    // Fallen blades during escape: colliders inactive, hitBridgeBladeIndex returns -1
    const escapeSim = makeBridgeSim(0, -64.0, Math.PI);
    escapeSim.state.mechanisms.escapeActive = true;
    escapeSim.state.mechanisms.bladeFallen = [true, true, true, true];
    syncBridgeBladeColliders(colliders, escapeSim.state.mechanisms.bladeAnglesRad, escapeSim.state.mechanisms.bladeFallen);
    for (let i = 0; i < 4; i++) {
      const col = colliders.find((c) => bridgeBladeIndexForCollider(c) === i)!;
      expect(col.active).toBe(false);
      expect(
        hitBridgeBladeIndex(0, -3.5, BRIDGE_BLADES[i].z, LIVE.bodyWidthM * 0.5, LIVE.eyeHeightM, [0, 0, 0, 0], [true, true, true, true]),
      ).toBe(-1);
    }

    // Shaft fall off the side of the deployed bridge still triggers sb_bridge_fall
    const fallSim = makeBridgeSim(0, -59.65, 0);
    for (let t = 0; t < 40 && fallSim.state.danger.setBackCount === 0; t++) {
      stepLiveTicks(fallSim, colliders, LIVE, { ...STILL, right: 1 }, 1);
    }
    expect(fallSim.state.danger.setBackCount).toBe(1);
    expect(fallSim.state.danger.lastSetBack?.id).toBe('sb_bridge_fall');
    expect([fallSim.state.walker.x, fallSim.state.walker.y, fallSim.state.walker.z]).toEqual([0, -3.5, -55.0]);
  });

  it('syncFromMechanisms keeps rendered BridgeUnit blade angles and colliders locked to sim state without blockout.step', () => {
    const blockout = new BlockoutScene(1);
    const sim = makeBridgeSim(0, -55.2, 0);
    for (const tick of [0, 37, 113, 251, 15048]) {
      syncSimToTick(sim, tick);
      blockout.syncFromMechanisms(sim.state.mechanisms);
      for (let i = 0; i < 4; i++) {
        const expectedAngle = sim.state.mechanisms.bladeAnglesRad[i];
        const blade = blockout.bridgeUnit.blades[i];
        expect(blade.getAngleRad()).toBeCloseTo(expectedAngle, 12);
        expect(blade.pivotGroup.rotation.z).toBeCloseTo(expectedAngle, 12);
        const col = blockout.colliders.find((c) => bridgeBladeIndexForCollider(c) === i)!;
        expect(col.active).toBe(true);
        expect(col.centre[0]).toBeCloseTo(Math.sin(expectedAngle) * BRIDGE_BLADES[i].chainLength, 6);
      }
    }
    blockout.dispose();
  });
});
