// Job 494tk (Ruling 538rs): Blade Bridge oil-basin tracked-hand reach from a real walk-in.
// Walks a fresh WalkSimulation from Camp (Area 1) through Areas 2-4 into Area 5 (no seeded Area 5 patch),
// then proves in tracked-hands mode (kind: 'hand'):
//   (a) lights at 0.60 m from the oil basin solid surface (generous reach <= 0.65 m from lip or solid surface)
//       and reaches gutter fire 1.0 + far bowls lit by 4.5 s;
//   (b) does not light at 0.80 m from the oil basin solid surface;
//   (c) never lights while walking the deck centre line (x = 0) with a lit torch in either hand
//       (left/other_hand or right/main_hand), in both directions (near->far and far->near).
import { describe, it, expect } from 'vitest';
import showcaseConfig from '../../config/showcase.json';
import { WalkSimulation, buildFullRouteScript } from './simulation';
import {
  liveNumbers,
  BRIDGE_OIL_BASIN_LIP,
  BRIDGE_OIL_BASIN_TOUCH_M,
} from './live-step';
import {
  newSessionRigState,
  sessionNumbers,
  stepSessionFrame,
  type SessionHandSample,
  type SessionSample,
} from './session-input';
import { buildLayoutColliders } from '../scenes/colliders';
import { BRIDGE_SOLIDS } from '../world/bridge/spec';

const live = liveNumbers(showcaseConfig);
const sn = sessionNumbers(showcaseConfig);
const qYaw = (yaw: number): [number, number, number, number] => [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)];

function makeTrackedHand(pos: [number, number, number], pinch = 0): SessionHandSample {
  return {
    kind: 'hand',
    position: pos,
    quaternion: [0, 0, 0, 1],
    squeeze: 0,
    pinch,
    stick: [0, 0],
    stickPressed: false,
  };
}

function distToBox3d(
  centre: readonly [number, number, number],
  size: readonly [number, number, number],
  p: readonly [number, number, number],
): number {
  const dx = Math.max(0, Math.abs(p[0] - centre[0]) - size[0] * 0.5);
  const dy = Math.max(0, Math.abs(p[1] - centre[1]) - size[1] * 0.5);
  const dz = Math.max(0, Math.abs(p[2] - centre[2]) - size[2] * 0.5);
  return Math.hypot(dx, dy, dz);
}

/**
 * Real walk-in from Camp (Area 1) -> Area 2 -> Area 3 -> Area 4 -> open far door -> Area 5 near ledge.
 * Zero Area 5 state patching: picks up and lights the torch in Camp, solves the expedition route through
 * `pillars_mirrors_aligned`, waits for the far door to open, then walks into Area 5 with tracked hands.
 */
function walkIntoBridgeNearLedge(seed = showcaseConfig.seed) {
  const sim = new WalkSimulation(seed);
  const colliders = buildLayoutColliders();
  const full = buildFullRouteScript({ includeTreasury: false });
  const stopIdx = full.findIndex(
    (c) => c.kind === 'move_to' && c.targetStateId === 'bridge_near_ledge',
  );
  if (stopIdx < 0) throw new Error('bridge_near_ledge not found in walk script');
  sim.runScript(full.slice(0, stopIdx + 1));

  const st = newSessionRigState();
  const headQ = qYaw(0);
  // Settle tracked-hand rig at the near ledge (1 tick)
  stepSessionFrame(
    sim,
    colliders,
    live,
    sn,
    st,
    {
      head: { position: [0, 1.6, 0], quaternion: headQ },
      left: makeTrackedHand([-0.25, 1.0, -0.15]),
      right: makeTrackedHand([0.25, 1.0, -0.15]),
    },
    1,
  );

  expect(sim.state.areaId).toBe('5');
  expect(sim.state.walker.z).toBeLessThanOrEqual(-55.0);
  expect(sim.state.tools.inventory.torch.lit).toBe(true);
  expect(sim.state.tools.inventory.torch.location).toBe('other_hand');
  expect(sim.state.mechanisms.bridgeOilBasinLit).toBe(false);
  return { sim, colliders, st };
}

/** Local rig coordinates for a world point [wx, wy, wz] given walker [x, y, z] and yaw = 0. */
function localAtYaw0(sim: WalkSimulation, worldPos: readonly [number, number, number]): [number, number, number] {
  return [
    worldPos[0] - sim.state.walker.x,
    worldPos[1] - sim.state.walker.y,
    worldPos[2] - sim.state.walker.z,
  ];
}

describe('Job 494tk (Ruling 538rs): Blade Bridge oil-basin tracked-hand reach from real walk-in', () => {
  const basin = BRIDGE_SOLIDS.oilBasin;
  const eastFaceX = basin.centre[0] + basin.size[0] * 0.5; // -2.05
  const topY = basin.centre[1] + basin.size[1] * 0.5; // -3.10
  const basinZ = basin.centre[2]; // -55.20

  it('(a) lights at 0.60 m from the basin solid surface (real walk-in) and lights far bowls by 4.5 s', () => {
    const { sim, colliders, st } = walkIntoBridgeNearLedge();

    // Walk sideways (west) by tracked-hand arm swing toward the basin to within natural arm reach of -1.45
    const westQ = qYaw(Math.PI / 2);
    let phase = 0;
    for (let i = 0; i < 300 && sim.state.walker.x > -1.35; i++) {
      phase += (2 * Math.PI * 1.8) / 60;
      const d = Math.sin(phase) * 0.16;
      stepSessionFrame(
        sim,
        colliders,
        live,
        sn,
        st,
        {
          head: { position: [0, 1.6, 0], quaternion: westQ },
          left: makeTrackedHand([-0.15 - d, 1.0, 0.25]),
          right: makeTrackedHand([-0.15 + d, 1.0, -0.25]),
        },
        1,
      );
    }
    expect(sim.state.mechanisms.bridgeOilBasinLit).toBe(false);

    // Hold left tracked hand (other_hand, lit torch) at exactly 0.60 m east of the basin solid surface
    const target060: [number, number, number] = [eastFaceX + 0.6, topY, basinZ];
    const surfDist = distToBox3d(basin.centre, basin.size, target060);
    const lipDist = Math.hypot(
      target060[0] - BRIDGE_OIL_BASIN_LIP[0],
      target060[1] - BRIDGE_OIL_BASIN_LIP[1],
      target060[2] - BRIDGE_OIL_BASIN_LIP[2],
    );
    expect(surfDist).toBeCloseTo(0.6, 4);
    expect(lipDist).toBeGreaterThan(BRIDGE_OIL_BASIN_TOUCH_M); // 0.85 m from lip, proves solid-surface reach

    const out = stepSessionFrame(
      sim,
      colliders,
      live,
      sn,
      st,
      {
        head: { position: [0, 1.6, 0], quaternion: qYaw(0) },
        left: makeTrackedHand(localAtYaw0(sim, target060), 0),
        right: makeTrackedHand([0.25, 1.0, -0.15], 0),
      },
      1,
    );
    expect(out.actions.some((a) => a.action === 'light_bridge_oil')).toBe(true);
    expect(sim.state.mechanisms.bridgeOilBasinLit).toBe(true);
    expect(sim.state.stateId).toBe('bridge_lit');

    // Gutter fire reaches 1.0 and far bowls light within 4.5 s (270 ticks @ 60 Hz)
    for (let i = 0; i < 270; i++) sim.stepOneTick();
    expect(sim.state.mechanisms.bridgeGutterFireProgress).toBeGreaterThanOrEqual(1);
    expect(sim.state.mechanisms.bridgeFarBowlsLit).toBe(true);
    console.log(
      `494TK_A_060M | surfDistM=${surfDist.toFixed(3)} lipDistM=${lipDist.toFixed(3)} lit=${sim.state.mechanisms.bridgeOilBasinLit} farBowls=${sim.state.mechanisms.bridgeFarBowlsLit}`,
    );
  });

  it('(b) does NOT light at 0.80 m from the basin solid surface (real walk-in)', () => {
    const { sim, colliders, st } = walkIntoBridgeNearLedge();

    const target080: [number, number, number] = [eastFaceX + 0.8, topY, basinZ];
    const surfDist = distToBox3d(basin.centre, basin.size, target080);
    expect(surfDist).toBeCloseTo(0.8, 4);

    // Walk toward x = -1.10 so -1.25 is comfortably inside arm reach, then hold lit torch at 0.80 m from surface for 0.5 s
    const westQ = qYaw(Math.PI / 2);
    let phase = 0;
    for (let i = 0; i < 240 && sim.state.walker.x > -1.1; i++) {
      phase += (2 * Math.PI * 1.8) / 60;
      const d = Math.sin(phase) * 0.16;
      stepSessionFrame(
        sim,
        colliders,
        live,
        sn,
        st,
        {
          head: { position: [0, 1.6, 0], quaternion: westQ },
          left: makeTrackedHand([-0.15 - d, 1.0, 0.25]),
          right: makeTrackedHand([-0.15 + d, 1.0, -0.25]),
        },
        1,
      );
    }

    for (let i = 0; i < 30; i++) {
      stepSessionFrame(
        sim,
        colliders,
        live,
        sn,
        st,
        {
          head: { position: [0, 1.6, 0], quaternion: qYaw(0) },
          left: makeTrackedHand(localAtYaw0(sim, target080), 0),
          right: makeTrackedHand([0.25, 1.0, -0.15], 0),
        },
        1,
      );
    }
    expect(sim.state.mechanisms.bridgeOilBasinLit).toBe(false);
    console.log(`494TK_B_080M | surfDistM=${surfDist.toFixed(3)} lit=${sim.state.mechanisms.bridgeOilBasinLit}`);
  });

  it('(c) never lights while walking the deck centre line (x = 0) with a lit torch in either hand, in both directions', () => {
    const BLADE_Z = [-57.4, -58.9, -60.4, -61.9];
    const CHAIN_LEN_M = 7.45;
    const runs: Array<Record<string, unknown>> = [];

    for (const torchSlot of ['other_hand', 'main_hand'] as const) {
      const { sim, colliders, st } = walkIntoBridgeNearLedge();

      // Pull the bridge chain by walking east past 3.5 m from the basin (x >= 1.85) and pinching (leaving the oil basin unlit)
      const eastQ = qYaw(-Math.PI / 2);
      let phase = 0;
      for (let i = 0; i < 360 && sim.state.walker.x < 1.85; i++) {
        phase += (2 * Math.PI * 1.8) / 60;
        const d = Math.sin(phase) * 0.16;
        stepSessionFrame(
          sim,
          colliders,
          live,
          sn,
          st,
          {
            head: { position: [0, 1.6, 0], quaternion: eastQ },
            left: makeTrackedHand([0.15 - d, 1.0, -0.25]),
            right: makeTrackedHand([0.15 + d, 1.0, 0.25]),
          },
          1,
        );
      }
      const chain = BRIDGE_SOLIDS.pullChain.centre;
      const chainLocal: [number, number, number] = [
        chain[0] - sim.state.walker.x,
        chain[1] - sim.state.walker.y,
        chain[2] - sim.state.walker.z,
      ];
      stepSessionFrame(
        sim,
        colliders,
        live,
        sn,
        st,
        {
          head: { position: [0, 1.6, 0], quaternion: eastQ },
          left: makeTrackedHand([0.15, 1.15, -0.25], 0),
          right: makeTrackedHand(chainLocal, 1),
        },
        1,
      );
      expect(sim.state.mechanisms.bridgeChainPulled).toBe(true);
      expect(sim.state.mechanisms.bridgeOilBasinLit).toBe(false);

      // Wait 6.1 s for the bridge to swing into place and walk back to centre line x = 0
      for (let i = 0; i < 366; i++) {
        stepSessionFrame(
          sim,
          colliders,
          live,
          sn,
          st,
          {
            head: { position: [0, 1.6, 0], quaternion: qYaw(0) },
            left: makeTrackedHand([-0.25, 1.0, -0.15], 0),
            right: makeTrackedHand([0.25, 1.0, -0.15], 0),
          },
          1,
        );
      }
      expect(sim.state.mechanisms.bridgeSwingProgress).toBe(1);

      const westQ = qYaw(Math.PI / 2);
      for (let i = 0; i < 240 && sim.state.walker.x > 0.02; i++) {
        phase += (2 * Math.PI * 1.8) / 60;
        const d = Math.sin(phase) * 0.16;
        stepSessionFrame(
          sim,
          colliders,
          live,
          sn,
          st,
          {
            head: { position: [0, 1.6, 0], quaternion: westQ },
            left: makeTrackedHand([-0.15 - d, 1.0, 0.25]),
            right: makeTrackedHand([-0.15 + d, 1.0, -0.25]),
          },
          1,
        );
      }
      // If testing main_hand, swap torch to right hand (prybar to rides_at)
      if (torchSlot === 'main_hand') {
        sim.state.tools.inventory.prybar.location = 'rides_at';
        sim.state.tools.inventory.torch.location = 'main_hand';
        sim.state.tools.inventory.torch.lastHand = 'main';
      }

      for (const direction of ['near_to_far', 'far_to_near'] as const) {
        const forward = direction === 'near_to_far';
        const yaw = forward ? 0 : Math.PI;
        const headQ = qYaw(yaw);
        const targetZ = forward ? -63.95 : -54.5;
        const order = forward ? [0, 1, 2, 3] : [3, 2, 1, 0];
        let bladeCursor = 0;
        let minTorchSurfDistM = Infinity;
        const prevX: Record<number, number | null> = { 0: null, 1: null, 2: null, 3: null };

        for (let tick = 0; tick < 3600; tick++) {
          const z = sim.state.walker.z;
          if ((forward && z <= targetZ) || (!forward && z >= targetZ)) break;
          let move = true;
          if (bladeCursor < 4) {
            const bi = order[bladeCursor]!;
            const bz = BLADE_Z[bi]!;
            const distBefore = forward ? z - bz : bz - z;
            if (distBefore < -0.5) {
              bladeCursor += 1;
            } else if (distBefore <= 0.55 && distBefore > 0.15) {
              const bx = Math.sin(sim.state.mechanisms.bladeAnglesRad[bi]!) * CHAIN_LEN_M;
              const p = prevX[bi];
              const goingOut = p !== null && Math.abs(bx) > Math.abs(p);
              prevX[bi] = bx;
              move = Math.abs(bx) > 1.0 && goingOut;
            }
          }
          let lPos: [number, number, number] = [-0.25, 1.0, -0.15];
          let rPos: [number, number, number] = [0.25, 1.0, -0.15];
          if (move) {
            phase += (2 * Math.PI * 1.8) / 60;
            const d = Math.sin(phase) * 0.16;
            const sgn = forward ? 1 : -1;
            lPos = [-0.25, 1.0, -0.15 - sgn * d];
            rPos = [0.25, 1.0, -0.15 + sgn * d];
          }
          const sample: SessionSample = {
            head: { position: [0, 1.6, 0], quaternion: headQ },
            left: makeTrackedHand(lPos),
            right: makeTrackedHand(rPos),
          };
          stepSessionFrame(sim, colliders, live, sn, st, sample, 1);

          const handLocal = torchSlot === 'other_hand' ? lPos : rPos;
          const handWorld: [number, number, number] = [
            sim.state.walker.x + handLocal[0],
            sim.state.walker.y + handLocal[1],
            sim.state.walker.z + handLocal[2],
          ];
          const surfD = distToBox3d(basin.centre, basin.size, handWorld);
          if (surfD < minTorchSurfDistM) minTorchSurfDistM = surfD;
        }

        expect(forward ? sim.state.walker.z <= targetZ : sim.state.walker.z >= targetZ).toBe(true);
        expect(sim.state.mechanisms.bridgeOilBasinLit).toBe(false);
        expect(minTorchSurfDistM).toBeGreaterThan(1.5);
        runs.push({
          torchSlot,
          direction,
          minTorchSurfDistM: Number(minTorchSurfDistM.toFixed(3)),
          lit: sim.state.mechanisms.bridgeOilBasinLit,
          finalZ: Number(sim.state.walker.z.toFixed(2)),
        });
      }
    }
    console.log(`494TK_C_CENTRELINE | ${JSON.stringify(runs)}`);
  });
});
