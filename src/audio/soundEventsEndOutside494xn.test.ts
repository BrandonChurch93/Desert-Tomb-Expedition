import { describe, expect, it } from 'vitest';
import { WalkSimulation } from '../walk/simulation';
import { SoundEventRouter, footstepCueForState } from './soundEvents';

function makeEndState(z: number, areaId: '9' | '2') {
  const sim = new WalkSimulation();
  const s = sim.snapshot();
  s.stateId = 'escape_canyon_mouth';
  s.areaId = areaId;
  s.walker.x = 4.589;
  s.walker.y = -1.2;
  s.walker.z = z;
  s.mechanisms.escapeActive = true;
  s.tools.inventory.mask.location = 'main_hand';
  s.tools.inventory.torch.location = 'other_hand';
  s.tools.inventory.torch.lit = true;
  return s;
}

describe('494xn: stepping back under z 28.553 after escape_canyon_mouth keeps outside cues', () => {
  it('changes no loop cue and no footstep cue when stepping back from z 29.0 (area 9) to z 28.0 (area 2) in escape_canyon_mouth', () => {
    const router = new SoundEventRouter();
    const atEnd = makeEndState(29.0, '9');
    const resAtEnd = router.step(null, atEnd);
    const loopsAtEnd = resAtEnd.loops.map((l) => l.cue).sort();

    const steppedBack = makeEndState(28.0, '2');
    steppedBack.tick = atEnd.tick + 1;
    steppedBack.elapsedSeconds = atEnd.elapsedSeconds + 1 / 60;
    const resBack = router.step(atEnd, steppedBack);
    const loopsBack = resBack.loops.map((l) => l.cue).sort();

    expect(loopsBack).toEqual(loopsAtEnd);
    expect(loopsBack).toContain('A22');
    expect(loopsBack).not.toContain('A03');
    expect(loopsBack).not.toContain('A04');
    expect(loopsBack).not.toContain('A06');
    expect(loopsBack).not.toContain('A18');
    expect(footstepCueForState(steppedBack)).toBe(footstepCueForState(atEnd));
    expect(footstepCueForState(steppedBack)).toBe('F01');
  });

  it('preserves Area 2 canyon cues (A03, A04, F02) before the end of the game', () => {
    const router = new SoundEventRouter();
    const sim = new WalkSimulation();
    const s = sim.snapshot();
    s.stateId = 'front_canyon_entry';
    s.areaId = '2';
    s.walker.x = 4.589;
    s.walker.y = -1.2;
    s.walker.z = 28.0;
    s.mechanisms.escapeActive = false;

    const res = router.step(null, s);
    const loops = new Set(res.loops.map((l) => l.cue));
    expect(loops.has('A03')).toBe(true);
    expect(loops.has('A04')).toBe(true);
    expect(loops.has('A22')).toBe(false);
    expect(footstepCueForState(s)).toBe('F02');
  });
});
