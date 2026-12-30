import { describe, it, expect } from 'vitest';
import {
  formatSessionInteractionPrompt,
  PILLARS_OIL_TROUGH_CONTROLLER_TEXT,
  PILLARS_OIL_TROUGH_HAND_TEXT,
  BRIDGE_OIL_BASIN_TOUCH_TEXT,
} from './live-step';
type PromptMsg = Parameters<typeof formatSessionInteractionPrompt>[0];

function torchPrompt(text: string): PromptMsg {
  return {
    thing: 'torch',
    kind: 'take',
    text,
    worldPosition: [0, -2.5, -30],
    atReadingDistance: true,
    strongShadow: true,
    style: {} as unknown as PromptMsg['style'],
    walkerDistanceM: 1.2,
    opacity: 1,
  };
}

describe('Order 391: Hall of Pillars oil trough & Blade Bridge oil basin headset prompts', () => {
  it('rewrites Hall of Pillars oil trough prompt to touch for tracked hands and trigger-or-touch for controllers', () => {
    const raw = torchPrompt('Light oil trough');
    expect(formatSessionInteractionPrompt(raw, true, 'hand').text).toBe(PILLARS_OIL_TROUGH_HAND_TEXT);
    expect(formatSessionInteractionPrompt(raw, true, 'controller').text).toBe(PILLARS_OIL_TROUGH_CONTROLLER_TEXT);
    expect(formatSessionInteractionPrompt(torchPrompt('E: Light oil trough'), false, 'hand').text).toBe(
      'E: Light oil trough',
    );
  });

  it('rewrites Blade Bridge oil basin prompt to touch for both tracked hands and controllers', () => {
    const raw = torchPrompt('Light oil basin');
    expect(formatSessionInteractionPrompt(raw, true, 'hand').text).toBe(BRIDGE_OIL_BASIN_TOUCH_TEXT);
    expect(formatSessionInteractionPrompt(raw, true, 'controller').text).toBe(BRIDGE_OIL_BASIN_TOUCH_TEXT);
    expect(formatSessionInteractionPrompt(torchPrompt('E: Light oil basin'), false, 'controller').text).toBe(
      'E: Light oil basin',
    );
  });
});
