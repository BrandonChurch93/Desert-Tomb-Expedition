import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { FixedClock } from '../core/clock';
import { WalkSimulation } from './simulation';
import {
  BRIDGE_CROSSING_CUE_TEXT,
  liveInteractionPrompts,
  liveNumbers,
  stepLiveTicks,
} from './live-step';
import { buildLayoutColliders } from '../scenes/colliders';

const config = JSON.parse(readFileSync('./config/showcase.json', 'utf8'));
const live = liveNumbers(config);
const BLADE_PERIOD_S = (2 * Math.PI) / 1.4; // 4.48799 s
const BLADE_Z = [-57.4, -58.9, -60.4, -61.9];
const BLADE_HALF_X = 0.75;
const BLADE_HALF_Z = 0.15;
const BODY_RADIUS = live.bodyWidthM * 0.5;

function makeBridgeSim(startPhaseS: number, escape = false): WalkSimulation {
  const sim = new WalkSimulation();
  const m = sim.state.mechanisms;
  sim.state.areaId = '5';
  m.bridgeChainPulled = true;
  m.bridgeSwingProgress = 1;
  m.bridgeOilBasinLit = true;
  m.bridgeFarBowlsLit = true;
  if (escape) {
    m.escapeActive = true;
    m.escapeFurthestRoom = 'bridge';
    m.bladeFallen = [false, false, false, false];
    sim.state.walker.x = 0;
    sim.state.walker.y = -3.5;
    sim.state.walker.z = -65.0;
    sim.state.walker.yaw = Math.PI;
  } else {
    sim.state.walker.x = 0;
    sim.state.walker.y = -3.5;
    sim.state.walker.z = -55.0;
    sim.state.walker.yaw = 0;
  }
  const waitTicks = Math.round(startPhaseS * config.clock.tickHz);
  for (let i = 0; i < waitTicks; i++) sim.stepOneTick();
  return sim;
}

describe('Order 213: Blade Bridge first-timer fairness (walk & run across 20, 30, 72 fps + near-ledge cue)', () => {
  it('gives both walk and run the same fair safe window across 20, 30, and 72 fps while preserving danger', () => {
    const phases = 90;
    const rows: Array<{
      fps: number;
      walkSafe: number;
      walkWindowS: number;
      runSafe: number;
      runWindowS: number;
      tunnels: number;
      staleHits: number;
    }> = [];

    for (const fps of [20, 30, 72]) {
      const frameMs = 1000 / fps;
      let walkSafe = 0;
      let runSafe = 0;
      let tunnels = 0;
      let staleHits = 0;

      for (const run of [false, true]) {
        for (let p = 0; p < phases; p++) {
          const startPhaseS = (p / phases) * BLADE_PERIOD_S;
          const sim = makeBridgeSim(startPhaseS, false);
          const colliders = buildLayoutColliders();
          const clock = new FixedClock(config.clock);
          clock.followRealTime(0);
          let frame = 0;
          let tMs = 0;
          let reached = false;

          while (tMs < 15000) {
            frame++;
            tMs = frame * frameMs;
            const ticks = clock.followRealTime(tMs);
            if (ticks <= 0) continue;

            let prevZ = sim.state.walker.z;
            let sbBefore = sim.state.danger.setBackCount;
            stepLiveTicks(sim, colliders, live, { forward: 1, right: 0, turn: 0, run }, ticks, () => {
              const curZ = sim.state.walker.z;
              const sbNow = sim.state.danger.setBackCount;
              if (sbNow > sbBefore) {
                const sb = sim.state.danger.lastSetBack!;
                expect(sb.setBackPosition).toEqual([0, -3.5, -55]);
                const angles = sim.state.mechanisms.bladeAnglesRad;
                const stride = live.walkSpeedMps / config.clock.tickHz;
                const hitZ = prevZ - stride;
                const anyNear = BLADE_Z.some((bz, bi) => {
                  const bx = Math.sin(angles[bi]!) * 7.45;
                  return (
                    Math.abs(bx) <= BLADE_HALF_X + BODY_RADIUS + 0.05 &&
                    Math.abs(bz - hitZ) <= BLADE_HALF_Z + BODY_RADIUS + 0.05
                  );
                });
                if (!anyNear) staleHits++;
                sbBefore = sbNow;
              } else {
                for (const bz of BLADE_Z) {
                  if (prevZ > bz + BLADE_HALF_Z + BODY_RADIUS && curZ < bz - BLADE_HALF_Z - BODY_RADIUS) {
                    tunnels++;
                  }
                }
              }
              prevZ = curZ;
            });

            if (sim.state.danger.setBackCount > 0) break;
            if (sim.state.walker.z <= -63.8) {
              reached = true;
              break;
            }
          }
          if (reached) {
            if (run) runSafe++;
            else walkSafe++;
          }
        }
      }

      rows.push({
        fps,
        walkSafe,
        walkWindowS: Number(((walkSafe / phases) * BLADE_PERIOD_S).toFixed(3)),
        runSafe,
        runWindowS: Number(((runSafe / phases) * BLADE_PERIOD_S).toFixed(3)),
        tunnels,
        staleHits,
      });
    }

    console.log('ORDER_213_TABLE:', JSON.stringify(rows));
    for (const r of rows) {
      expect(r.walkSafe).toBe(38);
      expect(r.runSafe).toBe(38);
      expect(r.tunnels).toBe(0);
      expect(r.staleHits).toBe(0);
    }
  });

  it('keeps escape bridge sprinting at full runSpeedMps', () => {
    const sim = makeBridgeSim(0, true);
    const colliders = buildLayoutColliders();
    sim.state.walker.z = -60.0;
    const z0 = sim.state.walker.z;
    stepLiveTicks(sim, colliders, live, { forward: 1, right: 0, turn: 0, run: true }, 10);
    expect(sim.state.walker.z - z0).toBeCloseTo((live.runSpeedMps * 10) / config.clock.tickHz, 3);
  });

  it('shows plain-language near-ledge crossing cue on desktop and headset once bridge is extended, and hides it mid-span or in escape', () => {
    const sim = makeBridgeSim(0, false);
    const desktopPrompts = liveInteractionPrompts(sim.state, live.eyeHeightM, false);
    const sessionPrompts = liveInteractionPrompts(sim.state, live.eyeHeightM, true);
    expect(desktopPrompts.some((p) => p.text === BRIDGE_CROSSING_CUE_TEXT)).toBe(true);
    expect(sessionPrompts.some((p) => p.text === BRIDGE_CROSSING_CUE_TEXT)).toBe(true);
    expect(BRIDGE_CROSSING_CUE_TEXT).not.toMatch(/\b[EQK]\s*:/);

    // Mid-span: cue clears
    sim.state.walker.z = -59.0;
    expect(liveInteractionPrompts(sim.state, live.eyeHeightM, false).some((p) => p.text === BRIDGE_CROSSING_CUE_TEXT)).toBe(false);

    // Escape: cue does not appear
    const esc = makeBridgeSim(0, true);
    esc.state.walker.z = -55.0;
    expect(liveInteractionPrompts(esc.state, live.eyeHeightM, false).some((p) => p.text === BRIDGE_CROSSING_CUE_TEXT)).toBe(false);
  });
});
