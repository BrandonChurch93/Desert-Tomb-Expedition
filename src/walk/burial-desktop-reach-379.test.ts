import { describe, expect, it } from 'vitest';
import config from '../../config/showcase.json';
import { WalkSimulation } from './simulation';
import {
  interactLive,
  LIVE_REACH_AS_BUILT,
  liveInteractionPrompts,
  liveNumbers,
} from './live-step';

const LIVE = liveNumbers(config);

function makeBurialSim(x: number, z: number, oilLit: boolean) {
  const sim = new WalkSimulation(42, 60);
  const s = sim.state;
  s.areaId = '8';
  s.walker.x = x;
  s.walker.z = z;
  s.walker.y = -3.5;
  s.walker.eyeY = -1.9;
  s.walker.yaw = 0;
  s.tools.inventory.torch.location = 'other_hand';
  s.tools.inventory.torch.lit = true;
  s.tools.inventory.prybar.location = 'main_hand';
  s.tools.inventory.key.location = 'rides_at';
  s.mechanisms.burialOilLit = oilLit;
  return sim;
}

describe('Order 379: Burial Chamber desktop oil-channel and east-side sarcophagus reach', () => {
  it('shows E: Light oil channel and lights oil when standing in front of sarcophagus or at the back oil channel', () => {
    for (const [x, z] of [
      [0.0, -109.5],
      [0.0, -112.25],
      [2.5, -112.0],
    ] as const) {
      const sim = makeBurialSim(x, z, false);
      const prompts = liveInteractionPrompts(sim.state, 1.6, false, LIVE_REACH_AS_BUILT);
      expect(prompts.some((p) => p.text === 'E: Light oil channel')).toBe(true);
      const res = interactLive(sim, LIVE);
      expect(res.action).toBe('light_burial_oil');
      expect(sim.state.mechanisms.burialOilLit).toBe(true);
    }
  });

  it('supports unlocking, pushing lid, and lifting golden mask from the east (+X) side of the sarcophagus', () => {
    const sim = makeBurialSim(2.4, -112.0, true);
    const p1 = liveInteractionPrompts(sim.state, 1.6, false, LIVE_REACH_AS_BUILT);
    expect(p1.some((p) => p.text === 'E: Unlock sarcophagus')).toBe(true);
    expect(interactLive(sim, LIVE).action).toBe('unlock_sarcophagus');
    expect(sim.state.mechanisms.sarcophagusUnlocked).toBe(true);

    const p2 = liveInteractionPrompts(sim.state, 1.6, false, LIVE_REACH_AS_BUILT);
    expect(p2.some((p) => p.text === 'E: Push sarcophagus lid')).toBe(true);
    expect(interactLive(sim, LIVE).action).toBe('push_sarcophagus_lid');

    sim.state.mechanisms.sarcophagusLidOpenProgress = 1.0;
    const p3 = liveInteractionPrompts(sim.state, 1.6, false, LIVE_REACH_AS_BUILT);
    expect(p3.some((p) => p.text === 'E: Lift golden mask')).toBe(true);
    expect(interactLive(sim, LIVE).action).toBe('lift_mask');
    expect(sim.state.mechanisms.escapeActive).toBe(true);
  });
});
