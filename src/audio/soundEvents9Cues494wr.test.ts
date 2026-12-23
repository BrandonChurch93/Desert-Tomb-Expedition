import { describe, expect, it } from 'vitest';
import showcaseConfig from '../../config/showcase.json';
import { stepMechanisms } from '../scenes/mechanisms';
import { WalkSimulation, type FullWalkState } from '../walk/simulation';
import { SOUND_PACK_INDEX, hasPackCue } from './packs';
import { SoundEventRouter } from './soundEvents';

function cloneState(s: FullWalkState): FullWalkState {
  return structuredClone(s);
}

describe('Ruling 538uf / Job 494wr: 9 new SFX cues packed and wired (M07, M34, E15, E16, E12, M19, M20, C06, C13)', () => {
  const NINE = ['M07', 'M34', 'E15', 'E16', 'E12', 'M19', 'M20', 'C06', 'C13'] as const;

  it('packs all 9 cues in their area packs under the 6,000,000 B total cap', () => {
    expect(SOUND_PACK_INDEX.cueCount).toBe(147);
    expect(SOUND_PACK_INDEX.totalBytes).toBeLessThan(6_000_000);
    for (const id of NINE) {
      expect(hasPackCue(id)).toBe(true);
      const expectedPack = id.startsWith('M') ? 'pack_mechanisms' : 'pack_creatures_escape';
      expect(SOUND_PACK_INDEX.cues[id].pack).toBe(expectedPack);
    }
  });

  it('routes M07, M34, E15, E16, E12, M19, M20, C06, and C13 on their game triggers', () => {
    const sim = new WalkSimulation(showcaseConfig.seed);
    const router = new SoundEventRouter({ onlyPackCues: true });
    let prev = cloneState(sim.state);
    router.step(null, prev);

    const stepMutate = (fn: (s: FullWalkState) => void): string[] => {
      const next = cloneState(prev);
      next.tick += 1;
      next.elapsedSeconds += 1 / 60;
      fn(next);
      const res = router.step(prev, next);
      prev = next;
      return res.plays.map((p) => p.cue);
    };

    // M07: Tomb breathes out when tomb door finishes opening
    expect(stepMutate((s) => { s.mechanisms.tombDoorOpenProgress = 1.0; })).toContain('M07');

    // M20: Grit falls into shaft when bridge locks
    expect(stepMutate((s) => { s.areaId = '5'; s.mechanisms.bridgeSwingProgress = 1.0; })).toContain('M20');

    // M19: Blade chains groan at top of swing (velocity reversal at |angle| >= 0.18, within BLADE_MAX_ANGLE_RAD ~ 0.2371)
    stepMutate((s) => { s.areaId = '5'; s.mechanisms.bladeAnglesRad = [0.20, 0, 0, 0]; });
    stepMutate((s) => { s.areaId = '5'; s.mechanisms.bladeAnglesRad = [0.23, 0, 0, 0]; });
    expect(stepMutate((s) => { s.areaId = '5'; s.mechanisms.bladeAnglesRad = [0.21, 0, 0, 0]; })).toContain('M19');

    // C06: Scorpion at rest (stationary in Area 7, unwarded, after emerging)
    stepMutate((s) => {
      s.areaId = '7';
      s.mechanisms.scorpionEmerged = true;
      s.mechanisms.scorpionDefeated = false;
      s.mechanisms.scorpionPosition = [0, -3.5, -96];
    });
    expect(stepMutate(() => {})).toContain('C06');

    // C13: Last twitches when scorpion is defeated
    expect(stepMutate((s) => { s.mechanisms.scorpionDefeated = true; })).toContain('C13');

    // M34: Old air and dust lift out of the sarcophagus when lid opens
    expect(stepMutate((s) => { s.areaId = '8'; s.mechanisms.sarcophagusLidOpenProgress = 0.1; })).toContain('M34');

    // E12: Small debris patters down on escape start and falling pillars/kings
    expect(stepMutate((s) => { s.mechanisms.escapeActive = true; })).toContain('E12');

    // E15 & E16: Last pebbles & sand settles to stillness when tomb front collapse finishes
    const endCollapse = stepMutate((s) => { s.mechanisms.escapeTombFrontCollapseProgress = 1.0; });
    expect(endCollapse).toContain('E15');
    expect(endCollapse).toContain('E16');
  });

  it('Ruling 538uj: M19 fires once per real Area 5 blade swing peak and never fires at rest', () => {
    const sim = new WalkSimulation(showcaseConfig.seed);
    // Position in Area 5 with bridge locked so real stepMechanisms blade oscillation runs
    sim.state.areaId = '5';
    sim.state.mechanisms.bridgeChainPulled = true;
    sim.state.mechanisms.bridgeSwingProgress = 1.0;

    const router = new SoundEventRouter({ onlyPackCues: true });
    let prev = cloneState(sim.state);
    router.step(null, prev);

    // Step 10 seconds (600 ticks) of real blade motion
    let m19Count = 0;
    let framesAboveThreshold = 0;
    let lastM19Tick = -999;
    for (let i = 0; i < 600; i++) {
      sim.state.tick += 1;
      sim.state.elapsedSeconds += 1 / 60;
      stepMechanisms(sim.state.mechanisms, 1 / 60, sim.state.elapsedSeconds, [0, -3.5, -55], false, true);
      sim.state.areaId = '5';
      const next = cloneState(sim.state);
      if (Math.abs(next.mechanisms.bladeAnglesRad[0]) >= 0.18) framesAboveThreshold++;
      const res = router.step(prev, next);
      for (const p of res.plays) {
        if (p.cue === 'M19') {
          // Never fire on back-to-back frames above the threshold
          expect(next.tick - lastM19Tick).toBeGreaterThan(60);
          lastM19Tick = next.tick;
          m19Count++;
        }
      }
      prev = next;
    }

    expect(framesAboveThreshold).toBeGreaterThan(20);
    expect(m19Count).toBeGreaterThanOrEqual(1);
    expect(m19Count).toBeLessThanOrEqual(3); // 4 s cooldown over 10 s

    // At rest: stationary blade held at 0.22 rad (above 0.18) and at 0 rad must never fire M19
    const restRouter = new SoundEventRouter({ onlyPackCues: true });
    let restPrev = cloneState(sim.state);
    restPrev.areaId = '5';
    restPrev.mechanisms.bridgeSwingProgress = 1.0;
    restPrev.mechanisms.bladeAnglesRad = [0.22, 0, 0, 0];
    restRouter.step(null, restPrev);
    for (let i = 0; i < 300; i++) {
      const restNext = cloneState(restPrev);
      restNext.tick += 1;
      restNext.elapsedSeconds += 1 / 60;
      restNext.mechanisms.bladeAnglesRad = i < 150 ? [0.22, 0, 0, 0] : [0, 0, 0, 0];
      const res = restRouter.step(restPrev, restNext);
      expect(res.plays.map((p) => p.cue)).not.toContain('M19');
      restPrev = restNext;
    }
  });
});
