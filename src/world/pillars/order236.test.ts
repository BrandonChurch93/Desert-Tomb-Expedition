import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { WalkSimulation } from '../../walk/simulation';
import {
  interactLive,
  liveInteractionPrompts,
  LIVE_REACH_AS_BUILT,
  liveNumbers,
} from '../../walk/live-step';
import { PILLARS_MIRRORS, pillarsMirrorAlignedYaw } from './spec';
import { buildPillarsUnit } from './index';

const showcaseConfig = JSON.parse(
  readFileSync(new URL('../../../config/showcase.json', import.meta.url), 'utf8'),
);

describe('Order 236: Hall of Pillars aisle mirror reach and turned vs unturned cue', () => {
  it('shows Turn mirror prompt from the center aisle (x = 0) on both desktop and headset for all 4 mirrors', () => {
    const sim = new WalkSimulation();
    const s = sim.state;
    s.areaId = '4';
    s.walker.y = -3.5;
    s.walker.yaw = 0;
    s.mechanisms.pillarsOilLit = true;
    s.mechanisms.pillarsOilFireProgress = 1;

    for (let i = 0; i < PILLARS_MIRRORS.length; i += 1) {
      s.mechanisms.mirrorsAligned = [true, true, true, true];
      s.mechanisms.mirrorsAligned[i] = false;
      const m = PILLARS_MIRRORS[i];
      // Standing in the center aisle (x = 0), 1.5 m before the mirror in z (~2.5 m horizontal distance)
      s.walker.x = 0;
      s.walker.z = m.centre[2] + 1.5;

      const desktop = liveInteractionPrompts(s, 1.65, false, LIVE_REACH_AS_BUILT);
      expect(desktop.some((p) => p.text === 'E: Turn mirror')).toBe(true);

      const headset = liveInteractionPrompts(s, 1.65, true, LIVE_REACH_AS_BUILT);
      expect(headset.some((p) => p.text === 'Turn mirror')).toBe(true);
    }

    // Outside reach at doorway (z = -28.0, > 4.7 m from nearest mirror at [2.0, -32.337])
    s.mechanisms.mirrorsAligned = [false, false, false, false];
    s.walker.x = 0;
    s.walker.z = -28.0;
    expect(liveInteractionPrompts(s, 1.65, false, LIVE_REACH_AS_BUILT).some((p) => p.text === 'E: Turn mirror')).toBe(false);
    expect(liveInteractionPrompts(s, 1.65, true, LIVE_REACH_AS_BUILT).some((p) => p.text === 'Turn mirror')).toBe(false);
  });

  it('allows turning each mirror from the center aisle (x = 0) with desktop E interact', () => {
    const sim = new WalkSimulation();
    const s = sim.state;
    const nums = liveNumbers(showcaseConfig);
    s.areaId = '4';
    s.walker.y = -3.5;
    s.walker.yaw = 0;
    s.mechanisms.pillarsOilLit = true;
    s.mechanisms.pillarsOilFireProgress = 1;
    s.mechanisms.mirrorsAligned = [false, false, false, false];

    for (let i = 0; i < PILLARS_MIRRORS.length; i += 1) {
      s.walker.x = 0;
      s.walker.z = PILLARS_MIRRORS[i].centre[2] + 1.0;
      expect(interactLive(sim, nums).action).toBe(i === 3 ? 'align_four_mirrors' : 'align_mirror');
      expect(s.mechanisms.mirrorsAligned[i]).toBe(true);
    }
  });

  it('tracks per-mirror turned state in mirrorAlignedUniform when setMirrorAngle is called', () => {
    const unit = buildPillarsUnit();
    expect(unit.getMirrorsAlignedMask()).toEqual([0, 0, 0, 0]);

    unit.setMirrorAngle(0, pillarsMirrorAlignedYaw(0));
    unit.setMirrorAngle(2, pillarsMirrorAlignedYaw(2));
    expect(unit.getMirrorsAlignedMask()).toEqual([1, 0, 1, 0]);

    unit.setMirrorAngle(0, 0);
    unit.setMirrorAngle(1, pillarsMirrorAlignedYaw(1));
    expect(unit.getMirrorsAlignedMask()).toEqual([0, 1, 1, 0]);

    unit.dispose();
  });
});
