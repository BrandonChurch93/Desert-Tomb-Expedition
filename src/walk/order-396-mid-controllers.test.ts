import { describe, it, expect } from 'vitest';
import showcaseConfig from '../../config/showcase.json';
import { WalkSimulation } from './simulation';
import { wrapFloatingMessageLines } from '../hands/tools';
import {
  formatSessionInteractionPrompt,
  interactLive,
  liveInteractionPrompts,
  liveNumbers,
  KEYROOM_GEARS_CONTROLLER_TEXT,
  KEYROOM_GEARS_HAND_TEXT,
  WALL_TORCH_CONTROLLER_TEXT,
} from './live-step';

const nums = liveNumbers(showcaseConfig);

describe('Order 396: Blade Bridge, Key Room, and Gallery controller usability & prompts', () => {
  it('Key Room gears: controller trigger in front of the gears jams them (held or belted pry bar) and prompts match', () => {
    const sim = new WalkSimulation(showcaseConfig.seed);
    const s = sim.state;
    s.areaId = '6';
    s.walker.x = -1.34;
    s.walker.y = -3.5;
    s.walker.z = -68.62;
    s.walker.eyeY = -3.5 + nums.eyeHeightM;
    s.mechanisms.keyTaken = true;
    s.mechanisms.keyRoomTrapActive = true;
    s.mechanisms.keyRoomGearsJammed = false;
    s.tools.inventory.prybar.location = 'main_hand';
    s.tools.inventory.prybar.everPickedUp = true;

    const controllerPrompts = liveInteractionPrompts(s, nums.eyeHeightM, true, nums).map((m) =>
      formatSessionInteractionPrompt(m, true, 'controller').text,
    );
    const handPrompts = liveInteractionPrompts(s, nums.eyeHeightM, true, nums).map((m) =>
      formatSessionInteractionPrompt(m, true, 'hand').text,
    );
    expect(controllerPrompts).toContain(KEYROOM_GEARS_CONTROLLER_TEXT);
    expect(handPrompts).toContain(KEYROOM_GEARS_HAND_TEXT);

    // Controller trigger from normal standing position in front of the recess jams the gears
    const res = interactLive(sim, nums, {
      hand: 'main',
      at: [-1.88, -2.02, -68.85],
      useOnly: true,
    });
    expect(res.action).toBe('jam_gears');
    expect(s.mechanisms.keyRoomGearsJammed).toBe(true);
    expect(s.mechanisms.keyRoomDoorsLockedOpen).toBe(true);
    expect(s.tools.inventory.prybar.location).toBe('gear_recess');
  });

  it('Blade Bridge pull chain: controller trigger works while standing beside the chain without stretching into the wall', () => {
    const sim = new WalkSimulation(showcaseConfig.seed);
    const s = sim.state;
    s.areaId = '5';
    s.walker.x = 1.07;
    s.walker.y = -3.5;
    s.walker.z = -55.18;
    s.walker.eyeY = -3.5 + nums.eyeHeightM;
    s.mechanisms.bridgeOilBasinLit = true;
    s.mechanisms.bridgeChainPulled = false;

    const res = interactLive(sim, nums, {
      hand: 'main',
      at: [1.09, -2.62, -55.22],
      useOnly: true,
    });
    expect(res.action).toBe('pull_bridge_chain');
    expect(s.mechanisms.bridgeChainPulled).toBe(true);
  });

  it('Wall torches in Key Room and Gallery: headset prompts tell controller players to pull trigger or touch (not squeeze)', () => {
    const sim = new WalkSimulation(showcaseConfig.seed);
    const s = sim.state;
    s.areaId = '7';
    s.walker.x = -2.17;
    s.walker.y = -3.5;
    s.walker.z = -76.3;
    s.walker.eyeY = -3.5 + nums.eyeHeightM;
    s.tools.inventory.torch.location = 'other_hand';
    s.tools.inventory.torch.lit = true;

    const controllerPrompts = liveInteractionPrompts(s, nums.eyeHeightM, true, nums).map((m) =>
      formatSessionInteractionPrompt(m, true, 'controller').text,
    );
    const handPrompts = liveInteractionPrompts(s, nums.eyeHeightM, true, nums).map((m) =>
      formatSessionInteractionPrompt(m, true, 'hand').text,
    );
    expect(controllerPrompts).toContain(WALL_TORCH_CONTROLLER_TEXT);
    expect(handPrompts).toContain('Pinch to light wall torch');
  });

  it('Order 409: long headset prompts wrap cleanly into two balanced lines so neither eye clips the text', () => {
    for (const line of [KEYROOM_GEARS_CONTROLLER_TEXT, WALL_TORCH_CONTROLLER_TEXT]) {
      const wrapped = wrapFloatingMessageLines(line);
      expect(wrapped.length).toBe(2);
      for (const part of wrapped) {
        expect(part.length).toBeLessThanOrEqual(25);
      }
    }
  });
});
