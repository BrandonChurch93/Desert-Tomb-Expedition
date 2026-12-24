import { describe, expect, it } from 'vitest';
import showcaseConfig from '../../config/showcase.json';
import { WalkSimulation } from '../walk/simulation';
import { SoundEventRouter } from './soundEvents';

function makeSim() {
  return new WalkSimulation(showcaseConfig.seed);
}

describe('Order 495ap Item 3: event tests for the 16 previously untested wired cues', () => {
  it('fires E02, E05, E06 on escape milestones', () => {
    const router = new SoundEventRouter({ seed: showcaseConfig.seed });
    const sim = makeSim();
    let prev = sim.snapshot();
    router.step(null, prev);

    sim.state.mechanisms.escapeActive = true;
    const rStart = router.step(prev, sim.snapshot());
    expect(rStart.plays.some((p) => p.cue === 'E02' && p.reason === 'escape_start')).toBe(true);
    prev = sim.snapshot();

    sim.state.mechanisms.escapeKingsToppled = 1;
    const rKing = router.step(prev, sim.snapshot());
    expect(rKing.plays.some((p) => p.cue === 'E05' && p.reason === 'escape_king_block_break')).toBe(true);
    prev = sim.snapshot();

    sim.state.mechanisms.escapeTombFrontCollapseProgress = 0.25;
    const rCollapse = router.step(prev, sim.snapshot());
    expect(rCollapse.plays.some((p) => p.cue === 'E06' && p.reason === 'escape_ceiling_slab')).toBe(true);
  });

  it('fires H07, H11, M10, M13, M21, M29 on mechanism & tool transitions', () => {
    const router = new SoundEventRouter({ seed: showcaseConfig.seed });
    const sim = makeSim();
    let prev = sim.snapshot();
    router.step(null, prev);

    sim.state.mechanisms.dartsFired = true;
    expect(router.step(prev, sim.snapshot()).plays.some((p) => p.cue === 'M10' && p.reason === 'darts_hit_wall')).toBe(true);
    prev = sim.snapshot();

    sim.state.mechanisms.pillarsFarDoorOpenProgress = 0.2;
    expect(router.step(prev, sim.snapshot()).plays.some((p) => p.cue === 'M13' && p.reason === 'pillars_door_crack')).toBe(true);
    prev = sim.snapshot();

    sim.state.mechanisms.treasuryChestOpened = true;
    expect(router.step(prev, sim.snapshot()).plays.some((p) => p.cue === 'H11' && p.reason === 'treasury_chest_opened')).toBe(true);
    prev = sim.snapshot();

    sim.state.mechanisms.keyTaken = true;
    expect(router.step(prev, sim.snapshot()).plays.some((p) => p.cue === 'M21' && p.reason === 'pedestal_sinks')).toBe(true);
    prev = sim.snapshot();

    sim.state.mechanisms.keyRoomGearsJammed = true;
    expect(router.step(prev, sim.snapshot()).plays.some((p) => p.cue === 'H07' && p.reason === 'keyroom_gears_bronze_hit')).toBe(true);
    prev = sim.snapshot();

    sim.state.mechanisms.sarcophagusUnlocked = true;
    expect(router.step(prev, sim.snapshot()).plays.some((p) => p.cue === 'M29' && p.reason === 'key_into_lock')).toBe(true);
  });

  it('emits M18 blade-bridge loop in Area 5 while blades remain intact, and stops once all blades fall', () => {
    const router = new SoundEventRouter({ seed: showcaseConfig.seed });
    const sim = makeSim();
    sim.state.areaId = '5';
    sim.state.walker.z = -59.5;
    sim.state.mechanisms.bladeFallen = [false, false, false, false];
    const active = router.step(null, sim.snapshot());
    expect(active.loops.some((l) => l.cue === 'M18' && l.id === 'mech_bridge_blades')).toBe(true);

    const prev = sim.snapshot();
    sim.state.mechanisms.bladeFallen = [true, true, true, true];
    const fallen = router.step(prev, sim.snapshot());
    expect(fallen.loops.some((l) => l.cue === 'M18')).toBe(false);
  });

  it('fires seeded ambient life cues L01, L05, L06, L08, L09, L10 deterministically by area and fire state', () => {
    const collectLife = (areaId: string, z: number, withFire: boolean, ticks: number) => {
      const router = new SoundEventRouter({ seed: showcaseConfig.seed });
      const sim = makeSim();
      sim.state.areaId = areaId;
      sim.state.walker.z = z;
      sim.state.tools.inventory.torch.lit = withFire;
      let prev = sim.snapshot();
      router.step(null, prev);
      const seen = new Set<string>();
      for (let i = 1; i <= ticks; i++) {
        sim.state.elapsedSeconds = i * 25;
        const res = router.step(prev, sim.snapshot());
        for (const p of res.plays) {
          if (p.reason === 'ambient_life') seen.add(p.cue);
        }
        prev = sim.snapshot();
      }
      return seen;
    };

    const fireLife = collectLife('4', -35, true, 30);
    expect(fireLife.has('L08')).toBe(true);

    const canyonLife = collectLife('2', 18, false, 60);
    expect(canyonLife.has('L06')).toBe(true);
    expect(canyonLife.has('L01')).toBe(true);
    expect(canyonLife.has('L05')).toBe(true);

    const interiorLife = collectLife('4', -35, false, 40);
    expect(interiorLife.has('L09')).toBe(true);
    expect(interiorLife.has('L10')).toBe(true);
  });
});
