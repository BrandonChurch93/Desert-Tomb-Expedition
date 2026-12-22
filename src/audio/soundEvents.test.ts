import { describe, expect, it } from 'vitest';
import showcaseConfig from '../../config/showcase.json';
import { WalkSimulation } from '../walk/simulation';
import { SOUND_PACK_INDEX, hasPackCue } from './packs';
import { SoundEventRouter, footstepCueForState } from './soundEvents';

function makeSim() {
  return new WalkSimulation(showcaseConfig.seed);
}

describe('Ruling 538nx: existing Dec 2–3 sound packs & event routing (0 credits)', () => {
  it('audio/packs.json holds all 70 existing Dec 2–3 cues in multi-sound packs under 6,000,000 B', () => {
    expect(SOUND_PACK_INDEX.cueCount).toBe(70);
    expect(SOUND_PACK_INDEX.totalBytes).toBeLessThan(6_000_000);
    expect(Object.keys(SOUND_PACK_INDEX.packs).length).toBeGreaterThanOrEqual(2);
    for (const pack of Object.values(SOUND_PACK_INDEX.packs)) {
      // kit/12-SOUND.md §10: no single-sound packs
      expect(pack.cueCount).toBeGreaterThanOrEqual(2);
      expect(pack.bytes).toBeGreaterThan(0);
    }
    expect(hasPackCue('U01')).toBe(false);
    expect(hasPackCue('U02')).toBe(false);
    expect(hasPackCue('A07')).toBe(true);
    expect(hasPackCue('C07')).toBe(true);
    expect(hasPackCue('P09')).toBe(true);
  });

  it('plays footsteps once per stepLengthM on each surface and stays silent when idle', () => {
    const router = new SoundEventRouter({ seed: showcaseConfig.seed });
    const sim = makeSim();
    let prev = sim.snapshot();
    router.step(null, prev);

    // Standing still emits zero footsteps
    const idleRes = router.step(prev, sim.snapshot());
    expect(idleRes.plays.filter((p) => p.reason === 'footstep')).toHaveLength(0);

    // Walk 0.75 m on camp wooden boards (x=22, z=53) -> F03 once
    sim.state.walker.x = 22.0;
    sim.state.walker.z = 53.0;
    prev = sim.snapshot();
    sim.state.walker.z = 52.25;
    const step1 = router.step(prev, sim.snapshot());
    expect(step1.plays.filter((p) => p.reason === 'footstep').map((p) => p.cue)).toEqual(['F03']);

    // Same frame repeated -> zero footsteps (plays once, not twice)
    const repeat = router.step(sim.snapshot(), sim.snapshot());
    expect(repeat.plays.filter((p) => p.reason === 'footstep')).toHaveLength(0);

    // Verify surface routing across areas
    sim.state.areaId = '1'; sim.state.walker.x = 12; sim.state.walker.z = 45;
    expect(footstepCueForState(sim.state)).toBe('F01');
    sim.state.areaId = '2';
    expect(footstepCueForState(sim.state)).toBe('F02');
    sim.state.areaId = '4';
    expect(footstepCueForState(sim.state)).toBe('F04');
    sim.state.areaId = '5';
    expect(footstepCueForState(sim.state)).toBe('F06');
    sim.state.areaId = '8';
    expect(footstepCueForState(sim.state)).toBe('F07');
    sim.state.areaId = '3'; sim.state.mechanisms.escapeActive = true;
    expect(footstepCueForState(sim.state)).toBe('F10');
  });

  it('plays each tool, pick-up, fire, and mechanism event exactly once at the right transition', () => {
    const router = new SoundEventRouter({ seed: showcaseConfig.seed });
    const sim = makeSim();
    let prev = sim.snapshot();
    router.step(null, prev);

    const expectOnce = (mutate: () => void, expectedCue: string) => {
      prev = sim.snapshot();
      mutate();
      const next = sim.snapshot();
      const hit = router.step(prev, next);
      expect(hit.plays.map((p) => p.cue)).toContain(expectedCue);
      // Stepping again with no further transition must NOT replay the one-shot cue
      const after = router.step(next, next);
      expect(after.plays.map((p) => p.cue)).not.toContain(expectedCue);
    };

    expectOnce(() => { sim.state.tools.inventory.torch.lit = true; }, 'H15');
    expectOnce(() => { sim.state.tools.inventory.torch.location = 'door_seal_holder'; }, 'H19');
    expectOnce(() => { sim.state.tools.inventory.disc.location = 'rides_at'; }, 'P04');
    expectOnce(() => { sim.state.mechanisms.campMapLocation = 'main_hand'; }, 'P01');
    expectOnce(() => { sim.state.mechanisms.doorSunDiscFitted = true; }, 'M01');
    expectOnce(() => { sim.state.mechanisms.tombDoorOpenProgress = 0.2; }, 'M04');
    expectOnce(() => { sim.state.mechanisms.tombDoorOpenProgress = 1.0; }, 'M06');
    expectOnce(() => { sim.state.mechanisms.rampBrazierLit = true; }, 'H18');
    expectOnce(() => { sim.state.mechanisms.rampWallTorchesLit[0] = true; }, 'H17');
    expectOnce(() => { sim.state.mechanisms.dartsFired = true; }, 'M09');
    expectOnce(() => { sim.state.mechanisms.pillarsOilLit = true; }, 'M28');
    expectOnce(() => { sim.state.mechanisms.treasuryChestOpened = true; }, 'H08');
    expectOnce(() => { sim.state.mechanisms.treasuryJewelTaken = true; }, 'P17');
    expectOnce(() => { sim.state.mechanisms.treasuryWallBrushed = true; }, 'H26');
    expectOnce(() => { sim.state.mechanisms.bridgeChainPulled = true; }, 'M15');
    expectOnce(() => { sim.state.mechanisms.keyRoomDoorsDropped = true; }, 'M22');
    expectOnce(() => { sim.state.mechanisms.keyRoomGearsJammed = true; }, 'H07');
    expectOnce(() => { sim.state.mechanisms.scorpionEmerged = true; }, 'C09');
    expectOnce(() => { sim.state.mechanisms.scorpionTailRaised = true; }, 'C07');
    expectOnce(() => { sim.state.mechanisms.scorpionHitsTaken = 1; }, 'H05');
    expectOnce(() => { sim.state.mechanisms.scorpionDefeated = true; }, 'C12');
    expectOnce(() => { sim.state.mechanisms.sarcophagusLidOpenProgress = 0.1; }, 'M32');
    expectOnce(() => { sim.state.mechanisms.maskLifted = true; }, 'P25');
    expectOnce(() => { sim.state.mechanisms.escapeActive = true; }, 'E02');
    expectOnce(() => { sim.state.mechanisms.escapeKingsToppled = 1; }, 'E05');
    expectOnce(() => { sim.state.mechanisms.escapePillarsFallen = 1; }, 'E10');
    expectOnce(() => { sim.state.mechanisms.escapeTombFrontCollapseProgress = 0.2; }, 'E13');
  });

  it('plays set-back cues (U03/U04) and return cue (U06) once, and never plays U01/U02 for messages', () => {
    const router = new SoundEventRouter({ seed: showcaseConfig.seed });
    const sim = makeSim();
    let prev = sim.snapshot();
    router.step(null, prev);

    // Dart set-back -> U03
    sim.state.danger.setBackCount = 1;
    sim.state.danger.flashRemainingSeconds = 0.5;
    sim.state.danger.lastSetBack = {
      id: 'dart',
      cause: 'a dart',
      unit: 'ramp',
      cue: 'U03',
      returnCue: 'U06',
      fromStateId: 'ramp_descent',
      returnStateId: 'ramp_entry',
      setBackPosition: [0, 0, -1],
      tick: 10,
    };
    const r1 = router.step(prev, sim.snapshot());
    expect(r1.plays.map((p) => p.cue)).toEqual(['U03']);

    // Return when flash ends -> U06 once
    prev = sim.snapshot();
    sim.state.danger.flashRemainingSeconds = 0;
    const r2 = router.step(prev, sim.snapshot());
    expect(r2.plays.map((p) => p.cue)).toEqual(['U06']);

    // Pick-up message appearing emits ZERO sound (messages.sound === 'none')
    prev = sim.snapshot();
    sim.state.tools.activeMessages.push({
      id: 'msg1',
      text: 'Pry bar',
      worldPosition: [0, 1.5, 0],
      remainingSeconds: 3,
      fixedToScreen: false,
      sound: 'none',
    } as never);
    const r3 = router.step(prev, sim.snapshot());
    expect(r3.plays).toHaveLength(0);
  });

  it('activates area beds and moving mechanism loops only while active', () => {
    const router = new SoundEventRouter({ seed: showcaseConfig.seed });
    const sim = makeSim();
    sim.state.areaId = '2';
    sim.state.tools.inventory.torch.lit = true;
    sim.state.tools.inventory.torch.location = 'main_hand';
    sim.state.mechanisms.tombDoorOpenProgress = 0.5;
    const r1 = router.step(null, sim.snapshot());
    const cues1 = r1.loops.map((l) => l.cue);
    expect(cues1).toContain('A04');
    expect(cues1).toContain('A07');
    expect(cues1).toContain('M05');

    // When door finishes opening and walker leaves front, A04 and M05 stop
    const prev = sim.snapshot();
    sim.state.areaId = '4';
    sim.state.mechanisms.tombDoorOpenProgress = 1.0;
    const r2 = router.step(prev, sim.snapshot());
    const cues2 = r2.loops.map((l) => l.cue);
    expect(cues2).not.toContain('A04');
    expect(cues2).not.toContain('M05');
    expect(cues2).toContain('A07');
  });
});
