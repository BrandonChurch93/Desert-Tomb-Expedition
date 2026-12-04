import { describe, expect, it } from 'vitest';
import { TAKE_LINE_REACH_M, takeLineTheSceneDraws, takeWordsNearestOnTheGroundPlan } from './take-line.mjs';

// The numbers measured at the open crate in the headset emulator (iwer, not a headset) on the merge of main at 04f8fb4,
// tick 83: the walker, the three things in the crate and the place of each thing's take words.
const walker = { x: 23.789, y: -1.2, z: 54.677 };
const tools = {
  torch: { position: [22.399, -0.935, 54.394] },
  prybar: { position: [22.0, -0.955, 54.454] },
  disc: { position: [22.304, -0.945, 54.061] },
};
const messages = [
  { thing: 'torch', kind: 'take', text: 'Take the torch.', worldPosition: [22.079, -0.215, 54.194] },
  { thing: 'prybar', kind: 'take', text: 'Take the pry bar.', worldPosition: [22.0, -0.235, 54.454] },
  { thing: 'disc', kind: 'take', text: 'Take the sun disc.', worldPosition: [22.624, -0.225, 54.261] },
];

describe('which line of take words the scene draws, as the emulator\'s runs pick it', () => {
  it('picks the nearest thing in three dimensions, as the scene does, and not the nearest words on the ground plan', () => {
    const picked = takeLineTheSceneDraws(messages, tools, walker);
    expect(picked.message.thing).toBe('torch');
    expect(picked.distanceM).toBeCloseTo(1.443, 3);
    // The rule the rooms run had before the mend picks another thing here: that was the failed check of follow-up 14.
    expect(takeWordsNearestOnTheGroundPlan(messages, walker).thing).toBe('disc');
  });
  it('picks none beyond the scene\'s reach, and the reach is the scene\'s 2.5 m', () => {
    expect(TAKE_LINE_REACH_M).toBe(2.5);
    expect(takeLineTheSceneDraws(messages, tools, { x: 26.0, y: -1.2, z: 54.677 })).toBeNull();
    expect(takeLineTheSceneDraws(messages, tools, walker, 1.4)).toBeNull();
    expect(takeLineTheSceneDraws(messages, tools, walker, 1.45).message.thing).toBe('torch');
  });
  it('picks no take line while a message of another kind stands, as the scene draws that one', () => {
    const withDropped = [...messages, { thing: 'brush', kind: 'dropped_above', text: 'Pick up your brush.', worldPosition: [23, -0.5, 54] }];
    expect(takeLineTheSceneDraws(withDropped, tools, walker)).toBeNull();
  });
  it('keeps the first of two things at one distance, as the scene\'s strict comparison does', () => {
    const two = [messages[2], messages[0]];
    const same = { torch: { position: [22.399, -0.935, 54.394] }, disc: { position: [22.399, -0.935, 54.394] } };
    expect(takeLineTheSceneDraws(two, same, walker).message.thing).toBe('disc');
  });
});
