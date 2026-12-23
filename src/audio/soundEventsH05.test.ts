import { describe, expect, it } from 'vitest';
import showcaseConfig from '../../config/showcase.json';
import { WalkSimulation } from '../walk/simulation';
import { SoundEventRouter } from './soundEvents';

describe('Ruling 538ro: H05 prybar_stone_strike routing (after 494ru)', () => {
  it('routes H05 on prybar_stone_strike WalkEvent at ev.position', () => {
    const router = new SoundEventRouter({ seed: showcaseConfig.seed });
    const sim = new WalkSimulation(showcaseConfig.seed);
    const prev = sim.snapshot();
    router.step(null, prev);
    (sim.state.events as unknown as Array<Record<string, unknown>>).push({
      tick: sim.state.tick,
      type: 'prybar_stone_strike',
      cue: 'H05',
      detail: 'pry bar struck stone (ramp dart-trap stone)',
      position: [1.5, -1.2, -8.4],
    });
    const res = router.step(prev, sim.snapshot());
    const h05 = res.plays.find((p) => p.cue === 'H05');
    expect(h05).toBeDefined();
    expect(h05?.position).toEqual([1.5, -1.2, -8.4]);
  });
});
