import { describe, expect, it } from 'vitest';
import { WalkSimulation } from './simulation';
import {
  FRONT_DOOR_MISSING_DISC_TEXT,
  formatSessionInteractionPrompt,
  liveInteractionPrompts,
  UNLIT_TORCH_CANYON_REMINDER_TEXT,
  UNLIT_TORCH_CANYON_REMINDER_Z,
} from './live-step';
import {
  CAMP_LAMP_CONTROLLER_WORDS,
  CAMP_LAMP_TOUCH_WORDS,
  campLampTouchWords,
  isCampLampTouchWords,
} from '../world/camp/campLampTouchWords';

describe('Order 232: camp lamp prompts and unlit-torch canyon/door reminder across all 3 modes', () => {
  it('shows mode-specific camp lamp prompts near the oil lamp with an unlit held torch, and clears once lit', () => {
    const sim = new WalkSimulation();
    const s = sim.state;
    s.areaId = '1';
    s.walker.x = 24.36;
    s.walker.z = 53.0;
    s.tools.inventory.torch.location = 'main_hand';
    s.tools.inventory.torch.lit = false;

    // Desktop
    const desk = liveInteractionPrompts(s, 1.65, false).find((p) => p.text === 'E: Light torch at lantern');
    expect(desk).toBeDefined();

    // Controllers
    const ctrl = campLampTouchWords(s, 'controller');
    expect(ctrl?.text).toBe(CAMP_LAMP_CONTROLLER_WORDS);
    expect(isCampLampTouchWords(ctrl!)).toBe(true);

    // Tracked hands
    const hand = campLampTouchWords(s, 'hand');
    expect(hand?.text).toBe(CAMP_LAMP_TOUCH_WORDS);
    expect(isCampLampTouchWords(hand!)).toBe(true);

    // Lit torch clears all three immediately
    s.tools.inventory.torch.lit = true;
    expect(liveInteractionPrompts(s, 1.65, false).some((p) => p.text === 'E: Light torch at lantern')).toBe(false);
    expect(campLampTouchWords(s, 'controller')).toBeNull();
    expect(campLampTouchWords(s, 'hand')).toBeNull();
  });

  it('shows one short reminder in desktop, controllers, and tracked hands when heading into the canyon or reaching the tomb door with an unlit torch', () => {
    const spots: Array<{ label: string; areaId: string; x: number; z: number; expectShown: boolean; carryDisc?: boolean }> = [
      { label: 'inside Dig Camp near crate', areaId: '1', x: 22.9, z: 54.0, expectShown: false },
      { label: 'open sand past z threshold toward canyon', areaId: '1', x: 10.0, z: UNLIT_TORCH_CANYON_REMINDER_Z, expectShown: true },
      { label: 'slot canyon entry (Area 2)', areaId: '2', x: 4.5, z: 27.5, expectShown: true },
      { label: 'tomb door seal (Area 2)', areaId: '2', x: 0.0, z: 2.5, expectShown: true, carryDisc: true },
      { label: 'Entry Ramp (Area 3)', areaId: '3', x: 0.0, z: -10.0, expectShown: true },
      { label: 'Hall of Pillars (Area 4)', areaId: '4', x: 0.0, z: -30.0, expectShown: true },
    ];

    for (const spot of spots) {
      for (const torchLoc of ['main_hand', 'rides_at'] as const) {
        const sim = new WalkSimulation();
        const s = sim.state;
        s.areaId = spot.areaId;
        s.walker.x = spot.x;
        s.walker.z = spot.z;
        s.tools.inventory.torch.location = torchLoc;
        s.tools.inventory.torch.lit = false;
        if (spot.carryDisc) s.tools.inventory.disc.location = 'rides_at';

        const desk = liveInteractionPrompts(s, 1.65, false);
        const ctrl = liveInteractionPrompts(s, 1.65, true).map((m) => formatSessionInteractionPrompt(m, true, 'controller'));
        const hand = liveInteractionPrompts(s, 1.65, true).map((m) => formatSessionInteractionPrompt(m, true, 'hand'));

        for (const [mode, list] of [['desktop', desk], ['controller', ctrl], ['hand', hand]] as const) {
          const hit = list.find((p) => p.text === UNLIT_TORCH_CANYON_REMINDER_TEXT);
          expect(Boolean(hit), `${spot.label} (${torchLoc}, ${mode})`).toBe(spot.expectShown);
          if (hit) {
            expect(hit.kind).toBe('leftBehind');
          }
        }
      }
    }
  });

  it('suppresses the unlit-torch canyon reminder when the torch is lit, left at the camp crate, or during Escape', () => {
    const sim = new WalkSimulation();
    const s = sim.state;
    s.areaId = '2';
    s.walker.x = 0;
    s.walker.z = 2.5;

    // Left at camp_crate
    s.tools.inventory.torch.location = 'camp_crate';
    s.tools.inventory.torch.lit = false;
    expect(liveInteractionPrompts(s, 1.65, false).some((p) => p.text === UNLIT_TORCH_CANYON_REMINDER_TEXT)).toBe(false);

    // Lit torch carried
    s.tools.inventory.torch.location = 'main_hand';
    s.tools.inventory.torch.lit = true;
    expect(liveInteractionPrompts(s, 1.65, false).some((p) => p.text === UNLIT_TORCH_CANYON_REMINDER_TEXT)).toBe(false);

    // Escape active
    s.tools.inventory.torch.lit = false;
    s.mechanisms.escapeActive = true;
    expect(liveInteractionPrompts(s, 1.65, false).some((p) => p.text === UNLIT_TORCH_CANYON_REMINDER_TEXT)).toBe(false);
  });

  it('lets the missing sun-disc line win over the unlit-torch reminder at the closed Tomb Front seal when the disc is still at Dig Camp', () => {
    const sim = new WalkSimulation();
    const s = sim.state;
    s.areaId = '2';
    s.walker.x = 0.0;
    s.walker.z = 2.5;
    s.tools.inventory.torch.location = 'main_hand';
    s.tools.inventory.torch.lit = false;
    s.tools.inventory.disc.location = 'camp_crate';

    const desk = liveInteractionPrompts(s, 1.65, false);
    const ctrl = liveInteractionPrompts(s, 1.65, true).map((m) => formatSessionInteractionPrompt(m, true, 'controller'));
    const hand = liveInteractionPrompts(s, 1.65, true).map((m) => formatSessionInteractionPrompt(m, true, 'hand'));

    for (const [mode, list] of [['desktop', desk], ['controller', ctrl], ['hand', hand]] as const) {
      expect(list.some((p) => p.text === FRONT_DOOR_MISSING_DISC_TEXT), `disc line shown (${mode})`).toBe(true);
      expect(list.some((p) => p.text === UNLIT_TORCH_CANYON_REMINDER_TEXT), `unlit-torch line suppressed (${mode})`).toBe(false);
    }
  });
});
