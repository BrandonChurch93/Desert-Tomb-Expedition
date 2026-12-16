import { describe, expect, it } from 'vitest';
import {
  buildPillarsUnit,
  isPillarsFarDoorWaitingForNextSection,
  PILLARS_FAR_DOOR_HOLD_Z,
} from './index';

describe('pillars far-door waiting flag for Bridge hold cue (Ruling 538eu part A)', () => {
  it('exports the z = -52.8 hold coordinate and pure waiting helper', () => {
    expect(PILLARS_FAR_DOOR_HOLD_Z).toBe(-52.8);
    expect(isPillarsFarDoorWaitingForNextSection(0, false)).toBe(false);
    expect(isPillarsFarDoorWaitingForNextSection(0, true)).toBe(false);
    expect(isPillarsFarDoorWaitingForNextSection(0.5, false)).toBe(true);
    expect(isPillarsFarDoorWaitingForNextSection(1, false)).toBe(true);
    expect(isPillarsFarDoorWaitingForNextSection(1, true)).toBe(false);
  });

  it('tracks waiting state on PillarsUnitResult and clears it when the leaves open', () => {
    const unit = buildPillarsUnit({ seed: 1, tier: 'rough', blenderAssets: false });
    try {
      expect(unit.isFarDoorWaitingForNextSection()).toBe(false);
      unit.setFarDoorWaitingForNextSection(true);
      expect(unit.isFarDoorWaitingForNextSection()).toBe(true);

      // Keeping leaves shut while next section loads preserves waiting flag
      unit.setFarDoorOpen(0);
      expect(unit.isFarDoorWaitingForNextSection()).toBe(true);

      // Opening leaves (>= 0.85) automatically clears the waiting flag
      unit.setFarDoorOpen(1);
      expect(unit.isFarDoorWaitingForNextSection()).toBe(false);
    } finally {
      unit.dispose();
    }
  });
});
