import { describe, expect, it } from 'vitest';
import showcaseConfig from '../../config/showcase.json';
import { WalkSimulation } from '../walk/simulation';
import { SoundEventRouter } from './soundEvents';

describe('Ruling 538ro: Area 4a Treasury 7 pot & coin cue routing (after 494rw)', () => {
  it('routes P07, P09, P10, P11, P12, P17, P18 from WalkEvent details', () => {
    const router = new SoundEventRouter({ seed: showcaseConfig.seed });
    const sim = new WalkSimulation(showcaseConfig.seed);
    const prev = sim.snapshot();
    router.step(null, prev);
    const pairs: Array<[string, string]> = [
      ['treasury_pot_pickup', 'P07'],
      ['treasury_pot_smash', 'P09'],
      ['treasury_pot_prybar_break', 'P10'],
      ['treasury_shards_scatter', 'P11'],
      ['treasury_jar_break', 'P12'],
      ['treasury_coins_drop', 'P17'],
      ['treasury_coin_single_drop', 'P18'],
    ];
    for (const [detail, cue] of pairs) {
      sim.state.events.push({ tick: sim.state.tick, type: 'tool', cue, detail });
    }
    const res = router.step(prev, sim.snapshot());
    expect(res.plays.map((p) => p.cue)).toEqual(['P07', 'P09', 'P10', 'P11', 'P12', 'P17', 'P18']);
  });
});
