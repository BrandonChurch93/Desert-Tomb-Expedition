import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { WalkSimulation } from './simulation';
import { liveInteractionPrompts, liveNumbers } from './live-step';
import {
  newSessionRigState,
  sessionNumbers,
  stepSessionFrame,
  type SessionHandSample,
  type SessionSample,
} from './session-input';
import { buildLayoutColliders } from '../scenes/colliders';
import { PILLARS_MIRRORS } from '../world/pillars/spec';
import type { Vec3 } from '../hands/tools';

const showcaseConfig = JSON.parse(
  readFileSync(new URL('../../config/showcase.json', import.meta.url), 'utf8'),
);
const liveNums = liveNumbers(showcaseConfig);
const sessNums = sessionNumbers(showcaseConfig);

function yawQuat(yaw: number): [number, number, number, number] {
  return [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)];
}

function worldToLocal(
  sim: WalkSimulation,
  st: ReturnType<typeof newSessionRigState>,
  world: Vec3,
): Vec3 {
  const w = sim.state.walker;
  const yaw = st.started ? st.rigYaw : w.yaw;
  const hx = st.started ? st.headX : 0;
  const hz = st.started ? st.headZ : 0;
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  const rigX = w.x - (hx * c + hz * s);
  const rigZ = w.z - (-hx * s + hz * c);
  const dx = world[0] - rigX;
  const dz = world[2] - rigZ;
  return [dx * c - dz * s, world[1] - w.y, dx * s + dz * c];
}

function makeSample(
  yaw: number,
  left: Partial<SessionHandSample> | null = null,
  right: Partial<SessionHandSample> | null = null,
): SessionSample {
  const defHand = (side: 'left' | 'right', p: Partial<SessionHandSample> | null): SessionHandSample | null =>
    p === null
      ? null
      : {
          kind: p.kind ?? 'controller',
          position: p.position ?? [side === 'left' ? -0.2 : 0.2, 1.1, -0.3],
          quaternion: p.quaternion ?? [0, 0, 0, 1],
          stick: p.stick ?? [0, 0],
          stickPressed: p.stickPressed ?? false,
          squeeze: p.squeeze ?? 0,
          pinch: p.pinch ?? 0,
        };
  return {
    head: { position: [0, 1.6, 0], quaternion: yawQuat(yaw) },
    left: defHand('left', left ?? {}),
    right: defHand('right', right ?? {}),
  };
}

/** Walks via controller left stick along ordinary headset-session frames (no teleportation). */
function walkToInSession(
  sim: WalkSimulation,
  colliders: ReturnType<typeof buildLayoutColliders>,
  st: ReturnType<typeof newSessionRigState>,
  target: [number, number],
  opts: { stop?: number; run?: boolean; holdLeft?: boolean; holdRight?: boolean; mode?: 'controller' | 'hand'; maxSteps?: number } = {},
): number {
  const stop = opts.stop ?? 0.2;
  const run = opts.run ?? true;
  const maxSteps = opts.maxSteps ?? 400;
  let totalTicks = 0;
  for (let i = 0; i < maxSteps; i++) {
    const w = sim.state.walker;
    const dx = target[0] - w.x;
    const dz = target[1] - w.z;
    const d = Math.hypot(dx, dz);
    if (d <= stop) break;
    const desiredYaw = Math.atan2(-dx, -dz);
    const localHeadYaw = st.started ? desiredYaw - st.rigYaw : 0;
    const speedPerTick = (run ? liveNums.runSpeedMps : liveNums.walkSpeedMps) / liveNums.tickHz;
    const ticks = Math.max(1, Math.min(4, Math.ceil((d - stop) / speedPerTick)));
    const left: Partial<SessionHandSample> = {
      kind: 'controller',
      stick: [0, -1],
      stickPressed: run,
      squeeze: opts.holdLeft ? 1 : 0,
    };
    const right: Partial<SessionHandSample> = {
      kind: 'controller',
      squeeze: opts.holdRight ? 1 : 0,
    };
    stepSessionFrame(sim, colliders, liveNums, sessNums, st, makeSample(localHeadYaw, left, right), ticks);
    totalTicks += ticks;
  }
  return totalTicks;
}

describe('headset session parity on merged head (Ruling 538mi rows 1-3)', () => {
  it('Row 1: ordinary-play headset walk out of Dig Camp past Tomb Front door seal into interior rooms', () => {
    const sim = new WalkSimulation(showcaseConfig.seed);
    const colliders = buildLayoutColliders();
    const st = newSessionRigState();

    // Start session at Dig Camp
    stepSessionFrame(sim, colliders, liveNums, sessNums, st, makeSample(0), 1);
    expect(sim.state.areaId).toBe('1');

    // Walk to open camp crate and grab prybar, disc, torch via controller squeeze
    walkToInSession(sim, colliders, st, [22.65, 54.1], { stop: 0.25, run: true });

    const grabAndHolster = (tool: 'prybar' | 'disc') => {
      const tp = sim.state.tools.positions[tool];
      const local = worldToLocal(sim, st, tp);
      const yaw = sim.state.walker.yaw - st.rigYaw;
      const g = stepSessionFrame(sim, colliders, liveNums, sessNums, st, makeSample(yaw, {}, { position: local, squeeze: 1 }), 1);
      expect(g.actions.some((a) => a.action === 'pickup')).toBe(true);
      expect(sim.state.tools.inventory[tool].location).toBe('main_hand');
      const ride = worldToLocal(sim, st, [sim.state.walker.x, sim.state.walker.y + 0.9, sim.state.walker.z]);
      const h = stepSessionFrame(sim, colliders, liveNums, sessNums, st, makeSample(yaw, {}, { position: ride, squeeze: 0 }), 1);
      expect(h.actions.some((a) => a.action === 'holster')).toBe(true);
      expect(sim.state.tools.inventory[tool].location).toBe('rides_at');
    };

    grabAndHolster('prybar');
    grabAndHolster('disc');

    // Grab torch in left (other) hand and keep squeezed
    {
      const yaw = sim.state.walker.yaw - st.rigYaw;
      const local = worldToLocal(sim, st, sim.state.tools.positions.torch);
      const g = stepSessionFrame(sim, colliders, liveNums, sessNums, st, makeSample(yaw, { position: local, squeeze: 1 }, {}), 1);
      expect(g.actions.some((a) => a.action === 'pickup')).toBe(true);
      expect(sim.state.tools.inventory.torch.location).toBe('other_hand');
    }

    // Walk to camp oil lamp (map table) and light torch with left controller trigger
    walkToInSession(sim, colliders, st, [24.8, 53.0], { stop: 0.25, run: true, holdLeft: true });
    {
      const yaw = sim.state.walker.yaw - st.rigYaw;
      const lampLocal = worldToLocal(sim, st, [25.6, -0.35, 52.8]);
      const lit = stepSessionFrame(
        sim,
        colliders,
        liveNums,
        sessNums,
        st,
        makeSample(yaw, { position: lampLocal, squeeze: 1, pinch: 1 }, {}),
        1,
      );
      expect(lit.actions.some((a) => a.action === 'light_torch')).toBe(true);
      expect(sim.state.tools.inventory.torch.lit).toBe(true);
      // Release trigger
      stepSessionFrame(sim, colliders, liveNums, sessNums, st, makeSample(yaw, { position: lampLocal, squeeze: 1, pinch: 0 }, {}), 1);
    }

    // Walk out of Dig Camp around the camp crates/table to Tomb Front door seal (unobstructed route)
    const campToDoor: Array<[number, number]> = [
      [24.3, 53.3],
      [23.5, 50.5],
      [4.589, 28.553],
      [0, 22.0],
      [0, 10.0],
      [0, 7.0],
      [0.25, 1.3],
    ];
    for (const wp of campToDoor) {
      walkToInSession(sim, colliders, st, wp, { stop: 0.3, run: true, holdLeft: true });
    }
    expect(sim.state.areaId).toBe('2');
    expect(Math.hypot(sim.state.walker.x - 0.25, sim.state.walker.z - 1.3)).toBeLessThan(0.5);

    // Open Tomb Front door seal using tracked-hand pinch (controller -> tracked hand parity)
    {
      const yaw = Math.atan2(-(0 - sim.state.walker.x), -(0.32 - sim.state.walker.z)) - st.rigYaw;
      const sealLocal = worldToLocal(sim, st, [0, 0.9, 0.5]);
      const open = stepSessionFrame(
        sim,
        colliders,
        liveNums,
        sessNums,
        st,
        makeSample(yaw, { kind: 'hand', pinch: 1 }, { kind: 'hand', position: sealLocal, pinch: 1 }),
        1,
      );
      expect(open.actions.some((a) => a.action === 'door_open')).toBe(true);
      expect(sim.state.mechanisms.doorSealBrushed).toBe(true);
      expect(sim.state.mechanisms.doorSunDiscTurned).toBe(true);
      // Release right pinch and wait for door slab to drop completely
      stepSessionFrame(sim, colliders, liveNums, sessNums, st, makeSample(yaw, { kind: 'hand', pinch: 1 }, { kind: 'hand', position: sealLocal, pinch: 0 }), 1);
      for (let i = 0; i < 490; i++) {
        stepSessionFrame(sim, colliders, liveNums, sessNums, st, makeSample(yaw, { kind: 'controller', squeeze: 1 }, { kind: 'controller' }), 1);
      }
      expect(sim.state.mechanisms.tombDoorOpenProgress).toBeGreaterThanOrEqual(0.99);
      // Mirror BlockoutScene.syncFromMechanisms door-slab collider deactivation when slab >= 0.85 lowered
      for (const c of colliders) {
        if (c.areaId === '2' && (/^Door slab with the socket ring/i.test(c.name) || /^Socket ring on the door slab/i.test(c.name))) {
          c.active = sim.state.mechanisms.tombDoorOpenProgress < 0.85;
        }
      }
    }

    // Walk PAST the lowered Tomb Front door seal down Area 3 Entry Ramp (passing left of the dart-trap stone) into Area 4 Hall of Pillars!
    walkToInSession(sim, colliders, st, [-0.9, -6.5], { stop: 0.4, run: true, holdLeft: true });
    walkToInSession(sim, colliders, st, [-0.9, -9.2], { stop: 0.4, run: true, holdLeft: true });
    walkToInSession(sim, colliders, st, [0, -10.5], { stop: 0.4, run: true, holdLeft: true });
    expect(sim.state.areaId).toBe('3');
    walkToInSession(sim, colliders, st, [0, -29.0], { stop: 0.4, run: true, holdLeft: true });
    expect(sim.state.areaId).toBe('4');
    expect(sim.state.walker.z).toBeLessThan(-28.0);
  });

  it('Row 2 & Row 3: headset controller + tracked-hand parity across interior room mechanisms and prompts', () => {
    const sim = new WalkSimulation(showcaseConfig.seed);
    const colliders = buildLayoutColliders();
    const st = newSessionRigState();
    const s = sim.state;

    // Equip tools as carried/riding after leaving Dig Camp
    s.tools.inventory.torch.location = 'other_hand';
    s.tools.inventory.torch.lit = true;
    s.tools.inventory.prybar.location = 'rides_at';
    s.tools.inventory.brush.location = 'rides_at';
    s.tools.inventory.disc.location = 'door_slab_embedded';

    // Start session in Area 4 well clear of oil trough and mirrors with left hand closed on torch
    s.areaId = '4';
    s.walker.x = 0; s.walker.y = -3.5; s.walker.z = -45.0; s.walker.yaw = 0;
    stepSessionFrame(sim, colliders, liveNums, sessNums, st, makeSample(0, { kind: 'controller', squeeze: 1 }, { kind: 'controller' }), 1);

    // Desktop E: prompts must stay hidden inside a headset session
    expect(liveInteractionPrompts(s, liveNums.eyeHeightM, true)).toEqual([]);

    // Area 4: light oil trough via controller trigger (useOnly)
    s.walker.x = -1.9; s.walker.z = -29.6;
    const oilLocal = worldToLocal(sim, st, [-1.9, -2.5, -29.6]);
    const oilRes = stepSessionFrame(sim, colliders, liveNums, sessNums, st, makeSample(0, { kind: 'controller', position: oilLocal, squeeze: 1, pinch: 1 }, {}), 1);
    expect(oilRes.actions.map((a) => a.action)).toContain('light_pillars_oil');
    expect(s.mechanisms.pillarsOilLit).toBe(true);
    stepSessionFrame(sim, colliders, liveNums, sessNums, st, makeSample(0, { kind: 'controller', position: oilLocal, squeeze: 1, pinch: 0 }, {}), 1);

    // Area 4: align all 4 mirrors alternating controller trigger and tracked-hand pinch
    PILLARS_MIRRORS.forEach((mirror, i) => {
      if (s.mechanisms.sunBeamHitsSeal) return;
      const [mx, , mz] = mirror.centre;
      const standX = mx > 0 ? mx - 0.6 : mx + 0.6;
      s.walker.x = standX; s.walker.z = mz + 0.6;
      const mLocal = worldToLocal(sim, st, [mx, -2.0, mz]);
      const useTrackedHand = i % 2 === 1;
      const rightHand: Partial<SessionHandSample> = useTrackedHand
        ? { kind: 'hand', position: mLocal, pinch: 1 }
        : { kind: 'controller', position: mLocal, pinch: 1 };
      const leftHand: Partial<SessionHandSample> = useTrackedHand
        ? { kind: 'hand', pinch: 1 }
        : { kind: 'controller', squeeze: 1 };
      const res = stepSessionFrame(sim, colliders, liveNums, sessNums, st, makeSample(0, leftHand, rightHand), 1);
      expect(res.actions.some((a) => a.action === 'align_mirror' || a.action === 'align_four_mirrors')).toBe(true);
      // Release right input
      stepSessionFrame(
        sim,
        colliders,
        liveNums,
        sessNums,
        st,
        makeSample(0, leftHand, useTrackedHand ? { kind: 'hand', position: mLocal, pinch: 0 } : { kind: 'controller', position: mLocal, pinch: 0 }),
        1,
      );
    });
    expect(s.mechanisms.sunBeamHitsSeal).toBe(true);

    // Area 5: Bridge oil basin (lit torch controller at basin) + bridge chain (tracked-hand pinch at chain) — Job 494yd
    s.areaId = '5'; s.walker.x = -1.75; s.walker.z = -55.2;
    const basinLocal = worldToLocal(sim, st, [-2.3, -3.1, -55.2]);
    const bOil = stepSessionFrame(sim, colliders, liveNums, sessNums, st, makeSample(0, { kind: 'controller', position: basinLocal, squeeze: 1, pinch: 1 }, {}), 1);
    expect(bOil.actions.some((a) => a.action === 'light_bridge_oil')).toBe(true);
    stepSessionFrame(sim, colliders, liveNums, sessNums, st, makeSample(0, { kind: 'controller', squeeze: 1, pinch: 0 }, {}), 1);

    s.walker.x = 1.8; s.walker.z = -55.6;
    const chainLocal = worldToLocal(sim, st, [2.2, -2.0, -55.6]);
    const chainRes = stepSessionFrame(sim, colliders, liveNums, sessNums, st, makeSample(0, { kind: 'hand', pinch: 1 }, { kind: 'hand', position: chainLocal, pinch: 1 }), 1);
    expect(chainRes.actions.some((a) => a.action === 'pull_bridge_chain')).toBe(true);
    stepSessionFrame(sim, colliders, liveNums, sessNums, st, makeSample(0, { kind: 'hand', pinch: 1 }, { kind: 'hand', position: chainLocal, pinch: 0 }), 1);

    // Area 6: Key Room — grab tomb key from pedestal by tracked-hand pinch (from inside the room), then jam gears
    s.areaId = '6'; s.walker.x = 0; s.walker.z = -69.5;
    const keyLocal = worldToLocal(sim, st, s.tools.positions.key);
    const keyRes = stepSessionFrame(sim, colliders, liveNums, sessNums, st, makeSample(0, { kind: 'hand', pinch: 1 }, { kind: 'hand', position: keyLocal, pinch: 1 }), 1);
    expect(keyRes.actions.some((a) => a.action === 'take_key')).toBe(true);
    expect(s.mechanisms.keyRoomTrapActive).toBe(true);
    expect(s.tools.inventory.key.location === 'rides_at' || s.tools.inventory.key.location === 'main_hand').toBe(true);
    // Release right pinch at waist (holsters if held, no-op if already riding in satchel)
    const rideLocal = worldToLocal(sim, st, [s.walker.x, s.walker.y + 0.9, s.walker.z]);
    stepSessionFrame(sim, colliders, liveNums, sessNums, st, makeSample(0, { kind: 'hand', pinch: 1 }, { kind: 'hand', position: rideLocal, pinch: 0 }), 1);
    expect(s.tools.inventory.key.location).toBe('rides_at');

    // Jam gears: Ruling 538tw (job 494wb) — a controller trigger at range no longer jams them. The right controller
    // squeezes at the belt (draws the pry bar) and carries it onto the gears.
    s.walker.x = -2.2; s.walker.z = -68.8;
    const drawLocal = worldToLocal(sim, st, [s.walker.x, s.walker.y + 0.9, s.walker.z]);
    stepSessionFrame(sim, colliders, liveNums, sessNums, st, makeSample(0, { kind: 'controller', squeeze: 1 }, { kind: 'controller', position: drawLocal, squeeze: 0 }), 1);
    stepSessionFrame(sim, colliders, liveNums, sessNums, st, makeSample(0, { kind: 'controller', squeeze: 1 }, { kind: 'controller', position: drawLocal, squeeze: 1 }), 1);
    expect(s.tools.inventory.prybar.location).toBe('main_hand');
    expect(s.mechanisms.keyRoomGearsJammed).toBe(false);
    const gearLocal = worldToLocal(sim, st, [-2.4, -2.0, -69.0]);
    const jam = stepSessionFrame(sim, colliders, liveNums, sessNums, st, makeSample(0, { kind: 'controller', squeeze: 1 }, { kind: 'controller', position: gearLocal, squeeze: 1 }), 1);
    expect(jam.actions.some((a) => a.action === 'jam_gears')).toBe(true);
    expect(s.mechanisms.keyRoomGearsJammed).toBe(true);
    stepSessionFrame(sim, colliders, liveNums, sessNums, st, makeSample(0, { kind: 'controller', squeeze: 1 }, { kind: 'controller', position: gearLocal, pinch: 0 }), Math.ceil(3.1 * 60));
    const barLocal = worldToLocal(sim, st, s.tools.positions.prybar);
    const pull = stepSessionFrame(sim, colliders, liveNums, sessNums, st, makeSample(0, { kind: 'controller', squeeze: 1 }, { kind: 'controller', position: barLocal, squeeze: 1 }), 1);
    expect(pull.actions.some((a) => a.action === 'pull_prybar_from_gears')).toBe(true);
    stepSessionFrame(sim, colliders, liveNums, sessNums, st, makeSample(0, { kind: 'controller', squeeze: 1 }, { kind: 'controller', position: [0.25, 0.9, 0], squeeze: 0 }), 1);

    // Area 7: Gallery — strike scorpion via controller trigger
    s.areaId = '7'; s.walker.x = 0; s.walker.z = -84.0;
    s.mechanisms.scorpionEmerged = true;
    s.mechanisms.scorpionPosition = [0, -3.5, -85.5];
    const scorpLocal = worldToLocal(sim, st, [0, -2.5, -85.5]);
    const strike = stepSessionFrame(sim, colliders, liveNums, sessNums, st, makeSample(0, { kind: 'controller', squeeze: 1 }, { kind: 'controller', position: scorpLocal, pinch: 1 }), 1);
    expect(strike.actions.some((a) => a.action === 'strike_scorpion')).toBe(true);
    stepSessionFrame(sim, colliders, liveNums, sessNums, st, makeSample(0, { kind: 'controller', squeeze: 1 }, { kind: 'controller', position: scorpLocal, pinch: 0 }), 1);

    // Area 8: Burial — light oil, unlock sarcophagus, push lid, lift golden mask
    s.areaId = '8'; s.walker.x = -0.25; s.walker.y = -3.5; s.walker.z = -105.4;
    const burOil = stepSessionFrame(sim, colliders, liveNums, sessNums, st, makeSample(0, { kind: 'controller', squeeze: 1, pinch: 1 }, {}), 1);
    expect(burOil.actions.some((a) => a.action === 'light_burial_oil')).toBe(true);
    stepSessionFrame(sim, colliders, liveNums, sessNums, st, makeSample(0, { kind: 'controller', squeeze: 1, pinch: 0 }, {}), 1);

    s.walker.x = 0; s.walker.y = -3.0; s.walker.z = -108.5;
    const unlLocal = worldToLocal(sim, st, [0, -2.0, -109.2]);
    const unl = stepSessionFrame(sim, colliders, liveNums, sessNums, st, makeSample(0, { kind: 'controller', squeeze: 1 }, { kind: 'controller', position: unlLocal, pinch: 1 }), 1);
    expect(unl.actions.some((a) => a.action === 'unlock_sarcophagus')).toBe(true);
    expect(s.mechanisms.sarcophagusUnlocked).toBe(true);
    stepSessionFrame(sim, colliders, liveNums, sessNums, st, makeSample(0, { kind: 'controller', squeeze: 1 }, { kind: 'controller', position: unlLocal, pinch: 0 }), 1);

    s.walker.x = -1.3; s.walker.z = -110.0;
    const lidLocal = worldToLocal(sim, st, [-1.312, -1.7, -110.6]);
    const lid = stepSessionFrame(sim, colliders, liveNums, sessNums, st, makeSample(0, { kind: 'hand', pinch: 1 }, { kind: 'hand', position: lidLocal, pinch: 1 }), 1);
    expect(lid.actions.some((a) => a.action === 'push_sarcophagus_lid')).toBe(true);
    stepSessionFrame(sim, colliders, liveNums, sessNums, st, makeSample(0, { kind: 'hand', pinch: 1 }, { kind: 'hand', position: lidLocal, pinch: 0 }), 1);
    for (let i = 0; i < 420; i++) sim.stepOneTick();
    expect(s.mechanisms.sarcophagusLidOpenProgress).toBeGreaterThanOrEqual(0.99);

    const maskLocal = worldToLocal(sim, st, s.tools.positions.mask);
    const lift = stepSessionFrame(sim, colliders, liveNums, sessNums, st, makeSample(0, { kind: 'hand', pinch: 1 }, { kind: 'hand', position: maskLocal, pinch: 1 }), 1);
    expect(lift.actions.some((a) => a.action === 'lift_mask')).toBe(true);
    expect(s.mechanisms.escapeActive).toBe(true);
    expect(s.tools.inventory.mask.location).toBe('main_hand');
  });
});
