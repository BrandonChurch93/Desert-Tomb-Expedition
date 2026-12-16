import { describe, expect, it } from 'vitest';
import { buildEscapeUnit } from './index';

describe('escape moonLight deep-interior detach (Ruling 513h f0468)', () => {
  it('detaches moonLight from the scene graph during deepInteriorEscape while preserving visible contract, and reattaches at progress >= 0.60', () => {
    const unit = buildEscapeUnit({ seed: 1, tier: 'rough' });

    unit.setActive(false);
    unit.setEscapeProgress(0);
    expect(unit.moonLight.visible).toBe(false);
    expect(unit.moonLight.parent).toBeNull();

    // Flipping active=true at escape_burial_start (progress=0..0.55) keeps moonLight detached
    // so NUM_DIR_LIGHTS stays constant and avoids recompiling 91+ interior tomb shaders.
    unit.setActive(true);
    unit.setEscapeProgress(0.05);
    expect(unit.moonLight.visible).toBe(true);
    expect(unit.moonLight.parent).toBeNull();

    unit.setEscapeProgress(0.55);
    expect(unit.moonLight.parent).toBeNull();

    // Once exiting the tomb (progress >= 0.60), moonLight reattaches for twilight/night exterior lighting.
    unit.setEscapeProgress(0.65);
    expect(unit.moonLight.parent).toBe(unit.group);
    expect(unit.moonLight.visible).toBe(true);

    unit.dispose();
  });

  it('confines night moonLight intensity to outdoors so zero cool blue bleeds into Treasury or other closed rooms at progress >= 0.60 (Ruling 538ch)', () => {
    const unit = buildEscapeUnit({ seed: 1, tier: 'rough' });
    unit.setActive(true);
    unit.setEscapeProgress(0.85);

    const closedRooms: Array<[string, readonly [number, number, number]]> = [
      ['Burial', [0, -1.85, -110]],
      ['Gallery', [0, -1.85, -90]],
      ['Key Room', [0, -1.85, -67.5]],
      ['Bridge', [0, -1.85, -60]],
      ['Hall of Pillars', [0, -1.85, -40]],
      ['Treasury', [8.6, -2.05, -39.75]],
      ['Entry Ramp', [0, -1.19, -20]],
    ];
    for (const [label, pos] of closedRooms) {
      unit.setEyePosition(pos);
      expect(unit.moonLight.intensity, `${label} should receive 0 moonLight`).toBe(0);
    }

    // Outdoors at Tomb Front receives full night moonlight
    unit.setEyePosition([0, 0.45, 9.5]);
    expect(unit.moonLight.intensity).toBeGreaterThan(0.5);

    unit.dispose();
  });
});
