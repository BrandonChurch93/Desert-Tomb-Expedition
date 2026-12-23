import { describe, expect, it } from 'vitest';
import showcaseConfig from '../../config/showcase.json';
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

    // M19: Blade chains groan at top of swing (velocity reversal at |angle| >= 0.35)
    stepMutate((s) => { s.areaId = '5'; s.mechanisms.bladeAnglesRad = [0.40, 0, 0, 0]; });
    stepMutate((s) => { s.areaId = '5'; s.mechanisms.bladeAnglesRad = [0.45, 0, 0, 0]; });
    expect(stepMutate((s) => { s.areaId = '5'; s.mechanisms.bladeAnglesRad = [0.42, 0, 0, 0]; })).toContain('M19');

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
});
