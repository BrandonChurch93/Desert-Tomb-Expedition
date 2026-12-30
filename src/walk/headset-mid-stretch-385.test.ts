import { describe, expect, it } from 'vitest';
import config from '../../config/showcase.json';
import { buildLayoutColliders } from '../scenes/colliders';
import { PILLARS_MIRRORS } from '../world/pillars/spec';
import { BRIDGE_SOLIDS } from '../world/bridge/spec';
import { WalkSimulation } from './simulation';
import {
  interactLive,
  LIVE_REACH_AS_BUILT,
  liveInteractionPrompts,
  liveNumbers,
} from './live-step';
import {
  newSessionRigState,
  sessionNumbers,
  stepSessionFrame,
  type SessionHandSample,
  type SessionSample,
} from './session-input';

const LIVE = liveNumbers(config);
const SESSION = sessionNumbers(config);
const COLLIDERS = buildLayoutColliders();

function makeHand(
  kind: 'controller' | 'hand',
  p: readonly [number, number, number],
  opts: { trigger?: number; squeeze?: number; pinch?: number } = {},
): SessionHandSample {
  return {
    kind,
    position: [p[0], p[1], p[2]],
    quaternion: [0, 0, 0, 1],
    stick: [0, 0],
    stickPressed: false,
    squeeze: opts.squeeze ?? 0,
    pinch: opts.pinch ?? opts.trigger ?? 0,
  };
}

describe('Order 385: headset (hands-only and controllers) reach & prompts from ramp bottom to gallery entry', () => {
  it('Area 4 (Hall of Pillars): reaching the bronze mirror head at chest height turns the mirror instead of drawing a belt tool', () => {
    const mirror = PILLARS_MIRRORS[0];
    const sim = new WalkSimulation(config.seed, config.clock.tickHz);
    const s = sim.state;
    s.areaId = '4';
    s.walker.x = mirror.centre[0] - 0.55;
    s.walker.y = -3.5;
    s.walker.z = mirror.centre[2];
    s.walker.eyeY = -3.5 + config.walk.eyeHeightM;
    s.walker.yaw = 0;
    s.mechanisms.pillarsOilLit = true;
    // Put prybar on belt right at walker waist, empty main hand reaching to mirror head (y = -2.05)
    s.tools.inventory.torch.location = 'other_hand';
    s.tools.inventory.torch.lit = true;
    s.tools.inventory.prybar.location = 'rides_at';
    s.tools.positions.prybar = [s.walker.x, s.walker.y + 1.0, s.walker.z];

    // Hand at mirror head height (y = -2.05, 0.35 m west of mirror centre -> > 0.70 m from knee-level centre y = -2.70)
    const handAtMirrorHead: [number, number, number] = [mirror.centre[0] - 0.35, -2.05, mirror.centre[2]];
    const res = interactLive(sim, LIVE, { hand: 'main', at: handAtMirrorHead });
    expect(res.action).toBe('align_mirror');
    expect(s.mechanisms.mirrorsAligned[0]).toBe(true);
    expect(s.tools.inventory.prybar.location).toBe('rides_at');
  });

  it('Area 4 & Area 5: headset prompts tell player to hold lit torch in hand when torch is lit on belt', () => {
    // Area 4 Hall of Pillars
    const sim4 = new WalkSimulation(config.seed, config.clock.tickHz);
    sim4.state.areaId = '4';
    sim4.state.walker.x = -1.5;
    sim4.state.walker.y = -3.5;
    sim4.state.walker.z = -30.0;
    sim4.state.tools.inventory.torch.lit = true;
    sim4.state.tools.inventory.torch.location = 'rides_at';
    const p4Belt = liveInteractionPrompts(sim4.state, 1.6, true, LIVE_REACH_AS_BUILT);
    expect(p4Belt.some((m) => m.text === 'Hold lit torch in hand to light oil')).toBe(true);

    // Area 5 Blade Bridge
    const sim5 = new WalkSimulation(config.seed, config.clock.tickHz);
    sim5.state.areaId = '5';
    sim5.state.walker.x = -1.5;
    sim5.state.walker.y = -3.5;
    sim5.state.walker.z = -55.2;
    sim5.state.tools.inventory.torch.lit = true;
    sim5.state.tools.inventory.torch.location = 'rides_at';
    const p5Belt = liveInteractionPrompts(sim5.state, 1.6, true, LIVE_REACH_AS_BUILT);
    expect(p5Belt.some((m) => m.text === 'Hold lit torch in hand to light oil')).toBe(true);
    expect(p5Belt.some((m) => m.text === 'Light oil basin')).toBe(false);

    sim5.state.tools.inventory.torch.location = 'other_hand';
    const p5Held = liveInteractionPrompts(sim5.state, 1.6, true, LIVE_REACH_AS_BUILT);
    expect(p5Held.some((m) => m.text === 'Light oil basin')).toBe(true);
  });

  for (const kind of ['controller', 'hand'] as const) {
    it(`Area 5 (${kind}): standing player holding lit torch at waist height lights Blade Bridge oil basin without crouching`, () => {
      const sim = new WalkSimulation(config.seed, config.clock.tickHz);
      sim.state.areaId = '5';
      sim.state.stateId = 'bridge_near_ledge';
      sim.state.walker.x = -1.75;
      sim.state.walker.y = -3.5;
      sim.state.walker.z = -55.2;
      sim.state.walker.eyeY = -3.5 + config.walk.eyeHeightM;
      sim.state.walker.yaw = 0;
      sim.state.tools.inventory.torch.location = 'other_hand';
      sim.state.tools.inventory.torch.everPickedUp = true;
      sim.state.tools.inventory.torch.lit = true;

      const st = newSessionRigState();
      st.closed.other = true;
      // Left hand over basin at standing waist height (floor + 1.10 m -> world y = -2.40, 0.70 m above basin top -3.10)
      const localBasinWaist: readonly [number, number, number] = [
        BRIDGE_SOLIDS.oilBasin.centre[0] - sim.state.walker.x,
        1.1,
        BRIDGE_SOLIDS.oilBasin.centre[2] - sim.state.walker.z,
      ];
      const sample: SessionSample = {
        head: { position: [0, 1.6, 0], quaternion: [0, 0, 0, 1] },
        left: makeHand(kind, localBasinWaist, kind === 'hand' ? { pinch: 1 } : { squeeze: 1 }),
        right: makeHand(kind, [0.3, 1.1, -0.25]),
      };
      const out = stepSessionFrame(sim, COLLIDERS, LIVE, SESSION, st, sample, 1);
      expect(sim.state.mechanisms.bridgeOilBasinLit).toBe(true);
      expect(out.actions.some((a) => a.action === 'light_bridge_oil')).toBe(true);
    });

    it(`Area 6 (${kind}): gripping the protruding handle of the wedged pry bar pulls it free without reaching past the wall face`, () => {
      const sim = new WalkSimulation(config.seed, config.clock.tickHz);
      sim.state.areaId = '6';
      sim.state.walker.x = -1.95;
      sim.state.walker.y = -3.5;
      sim.state.walker.z = -68.8;
      sim.state.walker.eyeY = -3.5 + config.walk.eyeHeightM;
      sim.state.walker.yaw = 0;
      sim.state.tools.inventory.torch.location = 'other_hand';
      sim.state.tools.inventory.torch.lit = true;
      sim.state.tools.inventory.prybar.location = 'main_hand';
      sim.state.tools.inventory.key.location = 'rides_at';
      sim.state.mechanisms.keyRoomTrapActive = true;
      expect(sim.performAction({ kind: 'action', action: 'jam_gears', targetStateId: 'keyroom_unlocked' })).toBe(true);
      sim.state.mechanisms.keyRoomDoorDropProgress = 0;

      const st = newSessionRigState();
      st.closed.other = true;
      // Right hand grabs protruding pry-bar handle at x = -2.35 (room side of wall face -2.60), z = -69.0
      const handleLocal: readonly [number, number, number] = [
        -2.35 - sim.state.walker.x,
        -2.06 - sim.state.walker.y,
        -69.0 - sim.state.walker.z,
      ];
      // Idle frame first so fresh grip transition registers
      stepSessionFrame(
        sim,
        COLLIDERS,
        LIVE,
        SESSION,
        st,
        {
          head: { position: [0, 1.6, 0], quaternion: [0, 0, 0, 1] },
          left: makeHand(kind, [-0.25, 1.1, -0.25], kind === 'hand' ? { pinch: 1 } : { squeeze: 1 }),
          right: makeHand(kind, handleLocal),
        },
        1,
      );
      const out = stepSessionFrame(
        sim,
        COLLIDERS,
        LIVE,
        SESSION,
        st,
        {
          head: { position: [0, 1.6, 0], quaternion: [0, 0, 0, 1] },
          left: makeHand(kind, [-0.25, 1.1, -0.25], kind === 'hand' ? { pinch: 1 } : { squeeze: 1 }),
          right: makeHand(kind, handleLocal, kind === 'hand' ? { pinch: 1 } : { squeeze: 1 }),
        },
        1,
      );
      expect(out.actions.some((a) => a.action === 'pull_prybar_from_gears')).toBe(true);
      expect(sim.state.tools.inventory.prybar.location).toBe('main_hand');
    });
  }
});
