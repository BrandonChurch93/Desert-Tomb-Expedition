// Tests for src/hands/tools.ts: tool slots, iron holders, dropped/far/unreachable timers,
// door-seal gate, and floating world-space message styling per config/showcase.json messages.look.

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  IRON_TORCH_HOLDERS,
  MESSAGE_VISUAL_STYLE,
  PRIMARY_TOOL_IDS,
  createFloatingWordSprite,
  createToolSystemState,
  dropTool,
  evaluateDoorSealGate,
  holsterTool,
  lightWalkerTorch,
  markToolUnreachable,
  pickUpTool,
  placeTorchInHolder,
  stepToolSystem,
} from './tools';

const showcaseConfig = JSON.parse(
  readFileSync(new URL('../../config/showcase.json', import.meta.url), 'utf8'),
);

describe('src/hands/tools.ts', () => {
  it('defines the four primary tools and places iron holders in every inside room plus door seal and sarcophagus', () => {
    expect(PRIMARY_TOOL_IDS).toEqual(['torch', 'prybar', 'disc', 'brush']);
    const coveredAreas = new Set(IRON_TORCH_HOLDERS.map((h) => h.areaId));
    for (const areaId of ['2', '3', '4', '4a', '5', '6', '7', '8']) {
      expect(coveredAreas.has(areaId)).toBe(true);
    }
    expect(IRON_TORCH_HOLDERS.some((h) => h.isDoorSealHolder)).toBe(true);
  });

  it('styles floating world-space messages per messages.look with NO panel/box/card and zero sound', () => {
    expect(MESSAGE_VISUAL_STYLE.look).toBe(showcaseConfig.messages.look);
    expect(MESSAGE_VISUAL_STYLE.hasPanel).toBe(false);
    expect(MESSAGE_VISUAL_STYLE.hasBox).toBe(false);
    expect(MESSAGE_VISUAL_STYLE.hasCard).toBe(false);
    expect(MESSAGE_VISUAL_STYLE.fixedToScreen).toBe(false);
    expect(MESSAGE_VISUAL_STYLE.sound).toBe('none');
    expect(MESSAGE_VISUAL_STYLE.readDistanceM).toBe(showcaseConfig.messages.readDistanceM);

    const sys = createToolSystemState();
    const msgs = stepToolSystem(sys, 0, [25.556, -1.2, 55.011], 1.65, true);
    expect(msgs.map((m) => m.text)).toEqual([
      'Take the torch.',
      'Take the pry bar.',
      'Take the sun disc.',
    ]);
    // Every start message floats at a distinct non-overlapping world position
    const posStrings = new Set(msgs.map((m) => m.worldPosition.map((v) => v.toFixed(2)).join(',')));
    expect(posStrings.size).toBe(3);

    const sprite = createFloatingWordSprite(msgs[0]);
    expect(sprite.userData.fixedToScreen).toBe(false);
    expect(sprite.userData.hasPanel).toBe(false);
    expect(sprite.userData.sound).toBe('none');
  });

  it('enforces dropped timer (dropSeconds), far-drop distance (dropFarM), and unreachable return timer (returnSeconds)', () => {
    const sys = createToolSystemState();
    pickUpTool(sys, 'torch', 'other');
    lightWalkerTorch(sys);
    pickUpTool(sys, 'prybar', 'main');
    pickUpTool(sys, 'disc');
    holsterTool(sys, 'disc');

    // Drop prybar 1.5 m away
    dropTool(sys, 'prybar', [1.5, 0, 0]);
    expect(stepToolSystem(sys, 2.9, [0, 0, 0])).toEqual([]);
    const atDrop = stepToolSystem(sys, 0.2, [0, 0, 0]);
    expect(atDrop).toHaveLength(1);
    expect(atDrop[0].text).toBe('Pick up your pry bar.');
    expect(atDrop[0].kind).toBe('dropped_above');

    // Walk past dropFarM (4 m): shows once at reading distance, then fades
    const far = stepToolSystem(sys, 0.5, [6.0, 0, 0]);
    expect(far).toHaveLength(1);
    expect(far[0].kind).toBe('dropped_far_once');
    expect(far[0].atReadingDistance).toBe(true);
    expect(stepToolSystem(sys, 0.5, [6.0, 0, 0])).toEqual([]);

    // Unreachable tool: clears words immediately and returns after returnSeconds (8 s) with no message
    markToolUnreachable(sys, 'prybar', [0, -14, -59]);
    expect(stepToolSystem(sys, 4.0, [0, -3.5, -55])).toEqual([]);
    expect(sys.inventory.prybar.location).toBe('unreachable');
    expect(stepToolSystem(sys, 4.1, [0, -3.5, -55])).toEqual([]);
    expect(sys.inventory.prybar.location).toBe('rides_at');
  });

  it('counts the torch standing in the door-seal iron holder as with the walker at the door seal', () => {
    const sys = createToolSystemState();
    pickUpTool(sys, 'torch', 'other');
    lightWalkerTorch(sys);
    pickUpTool(sys, 'prybar', 'main');
    holsterTool(sys, 'prybar');
    pickUpTool(sys, 'disc', 'main');
    placeTorchInHolder(sys, 'holder_door_seal');

    const check = evaluateDoorSealGate(sys, true, [0, -0.1, 1.1]);
    expect(check.allowed).toBe(true);
    expect(check.missingTools).toEqual([]);
    expect(check.worldMessages).toEqual([]);
  });
});
