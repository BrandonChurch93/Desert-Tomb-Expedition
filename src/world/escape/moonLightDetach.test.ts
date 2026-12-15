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
});
