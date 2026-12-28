import { describe, expect, it } from 'vitest';
import { PerspectiveCamera } from 'three';
import showcaseConfig from '../../config/showcase.json';
import { WalkSimulation } from '../walk/simulation';
import { hasPackCue } from './packs';
import { SoundEngine } from './soundEngine';
import { SoundEventRouter } from './soundEvents';

const SILENT_26 = [
  'A12',
  'L02', 'L03', 'L04', 'L07', 'L11', 'L12', 'L13',
  'F08', 'F11',
  'H27', 'H28', 'H29', 'H30',
  'P03', 'P05', 'P06', 'P08', 'P13', 'P14', 'P15', 'P20', 'P21', 'P22', 'P23', 'P28',
] as const;

function makeSim() {
  return new WalkSimulation(showcaseConfig.seed);
}

describe('Order 495ap Item 1 + Stop 2: 26 formerly-silent cues are now packed and fire (U01/U02 stay silent)', () => {
  it('all 26 cues and H25 are now packed in audio/packs.json while U01/U02 stay silent by intent', () => {
    for (const id of [...SILENT_26, 'H25']) {
      expect(hasPackCue(id), `${id} should be in audio/packs.json after Stop 2`).toBe(true);
    }
    for (const id of ['U01', 'U02']) {
      expect(hasPackCue(id), `${id} should stay silent and absent from audio/packs.json`).toBe(false);
    }
  });

  it('wires and logs every one of the 26 cues as packed (silent: false) when onlyPackCues is false', () => {
    const router = new SoundEventRouter({ seed: showcaseConfig.seed, onlyPackCues: false });
    const sim = makeSim();
    const fired = new Set<string>();

    const record = (res: ReturnType<SoundEventRouter['step']>) => {
      for (const p of res.plays) {
        if (!p.silent) fired.add(p.cue);
      }
      for (const l of res.loops) {
        if (!l.silent) fired.add(l.cue);
      }
    };

    let prev = sim.snapshot();
    record(router.step(null, prev));

    // A12: Pillars tall hall loop in Area 4
    sim.state.areaId = '4';
    sim.state.walker.z = -38;
    record(router.step(prev, sim.snapshot()));
    prev = sim.snapshot();

    // F11: clothes and kit on step; P08, P13, P14, P15, P20, P21, P22, P23 via Treasury WalkEvents; F08 after pot smash
    sim.state.areaId = '4a';
    sim.state.walker.x = -8;
    sim.state.walker.z = -38;
    prev = sim.snapshot();
    for (const detail of [
      'treasury_pot_smash',
      'treasury_pot_set_down',
      'treasury_pot_roll',
      'treasury_pot_sand_land',
      'treasury_jar_lid_lift',
      'treasury_gold_cup_pickup',
      'treasury_gold_drop_stone',
      'treasury_hand_heap',
      'treasury_pile_slides',
      'sun_disc_knock',
    ]) {
      sim.state.events.push({ tick: sim.state.tick, type: 'tool', detail });
    }
    record(router.step(prev, sim.snapshot()));
    prev = sim.snapshot();

    // Walk 0.8 m in Area 4a after shards -> F08 + F11
    sim.state.walker.x = -7.1;
    record(router.step(prev, sim.snapshot()));
    prev = sim.snapshot();

    // H27 + H28: treasury painted wall brushed + swept sand runs away
    sim.state.mechanisms.treasuryWallBrushed = true;
    record(router.step(prev, sim.snapshot()));
    prev = sim.snapshot();

    // H29: brush from belt to hand, then back to belt; H30: brush dropped on stone
    sim.state.tools.inventory.brush.location = 'rides_at';
    prev = sim.snapshot();
    sim.state.tools.inventory.brush.location = 'main_hand';
    record(router.step(prev, sim.snapshot()));
    prev = sim.snapshot();
    sim.state.tools.inventory.brush.location = 'ground';
    record(router.step(prev, sim.snapshot()));
    prev = sim.snapshot();

    // P03: packing straw on crate open; P05: sun disc knocks on door fit
    sim.state.mechanisms.campClosedCratesOpened += 1;
    sim.state.mechanisms.doorSunDiscFitted = true;
    record(router.step(prev, sim.snapshot()));
    prev = sim.snapshot();

    // P06: bronze disc dropped on stone (Area 4)
    sim.state.areaId = '4';
    sim.state.tools.inventory.disc.location = 'main_hand';
    prev = sim.snapshot();
    sim.state.tools.inventory.disc.location = 'ground';
    record(router.step(prev, sim.snapshot()));
    prev = sim.snapshot();

    // P28: metal dropped on sand (Area 1)
    sim.state.areaId = '1';
    sim.state.walker.z = 53;
    sim.state.tools.inventory.disc.location = 'main_hand';
    prev = sim.snapshot();
    sim.state.tools.inventory.disc.location = 'ground';
    record(router.step(prev, sim.snapshot()));
    prev = sim.snapshot();

    // L02, L03, L04, L07 in camp (Area 1)
    sim.state.areaId = '1';
    sim.state.walker.z = 53;
    sim.state.tools.inventory.torch.lit = false;
    prev = sim.snapshot();
    for (let i = 1; i <= 80; i++) {
      sim.state.elapsedSeconds += 25;
      record(router.step(prev, sim.snapshot()));
      prev = sim.snapshot();
    }

    // L13 outside night ending
    sim.state.stateId = 'escape_canyon_mouth';
    sim.state.areaId = '9';
    sim.state.walker.z = 20;
    prev = sim.snapshot();
    for (let i = 1; i <= 40; i++) {
      sim.state.elapsedSeconds += 25;
      record(router.step(prev, sim.snapshot()));
      prev = sim.snapshot();
    }

    // L11, L12 inside tomb (Area 4)
    sim.state.stateId = 'pillars_hall';
    sim.state.areaId = '4';
    sim.state.walker.z = -38;
    prev = sim.snapshot();
    for (let i = 1; i <= 60; i++) {
      sim.state.elapsedSeconds += 25;
      record(router.step(prev, sim.snapshot()));
      prev = sim.snapshot();
    }

    for (const id of SILENT_26) {
      expect(fired.has(id), `expected packed Stop-2 cue ${id} to fire`).toBe(true);
    }

    const log = router.getEventLog();
    for (const id of SILENT_26) {
      const entry = log.find((e) => e.cue === id);
      expect(entry, `expected ${id} in event log`).toBeDefined();
      expect(entry?.silent).toBe(false);
    }

    // U01, U02 (silent by design) and un-wired H25 must NEVER emit or log
    for (const forbidden of ['U01', 'U02', 'H25']) {
      expect(fired.has(forbidden)).toBe(false);
      expect(log.some((e) => e.cue === forbidden)).toBe(false);
    }
  });

  it('SoundEngine logs packed Stop-2 events without playing audio when disabled', () => {
    const engine = new SoundEngine({ seed: showcaseConfig.seed, enabled: false });
    const sim = makeSim();
    const cam = new PerspectiveCamera();

    sim.state.areaId = '4';
    sim.state.walker.z = -38;
    const prev = sim.snapshot();
    engine.step(null, prev, cam);

    sim.state.mechanisms.treasuryWallBrushed = true;
    engine.step(prev, sim.snapshot(), cam);

    const log = engine.getEventLog();
    expect(log.some((e) => e.cue === 'A12' && !e.silent)).toBe(true);
    expect(log.some((e) => e.cue === 'H27' && !e.silent)).toBe(true);
    expect(log.some((e) => e.cue === 'H28' && !e.silent)).toBe(true);
    expect(engine.status().playedCount).toBe(0);
    expect(engine.status().activeLoops).toEqual([]);
    engine.dispose();
  });
});
