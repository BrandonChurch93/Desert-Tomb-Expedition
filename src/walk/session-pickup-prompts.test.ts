import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import showcaseConfig from '../../config/showcase.json';
import { MESSAGE_VISUAL_STYLE, type WorldMessagePlacement } from '../hands/tools';
import {
  HAND_BELT_PROMPT_TEXT,
  HAND_TURN_PROMPT_TEXT,
  TREASURY_CHEST_INTERACT_POS,
  formatSessionPickupMessage,
  handBeltPrompt,
  handTurnPrompt,
  hasHeldBeltTool,
  interactLive,
  liveNumbers,
  sessionPickupPrompts,
} from './live-step';
import { WalkSimulation } from './simulation';
import { WALK_STATE_TABLE } from './state-table';

const nums = liveNumbers(showcaseConfig);

function fakeMsg(
  thing: WorldMessagePlacement['thing'],
  kind: WorldMessagePlacement['kind'],
  text: string,
): WorldMessagePlacement {
  return {
    thing,
    kind,
    text,
    worldPosition: [0, 1.5, 0],
    atReadingDistance: false,
    strongShadow: false,
    style: MESSAGE_VISUAL_STYLE,
  };
}

describe('headset pickup prompts name squeeze (useOnly blocks controller trigger)', () => {
  it('rewrites every state-table take and dropped pickup prompt to name squeeze in a headset session', () => {
    const toolEntries = [
      ...WALK_STATE_TABLE.globalMessages.items,
      ...WALK_STATE_TABLE.globalMessages.neededLater,
    ];
    expect(toolEntries.length).toBe(6);

    for (const meta of toolEntries) {
      const thing = meta.thing;
      if (meta.take) {
        const desktop = formatSessionPickupMessage(fakeMsg(thing, 'take', meta.take), false);
        expect(desktop.text).toBe(meta.take);

        const headset = formatSessionPickupMessage(fakeMsg(thing, 'take', meta.take), true);
        expect(headset.text).toMatch(/^Squeeze to take /);

        const trackedHand = formatSessionPickupMessage(fakeMsg(thing, 'take', meta.take), true, 'hand');
        expect(trackedHand.text).toMatch(/^Pinch to take /);
      }
      if (meta.dropped) {
        const desktop = formatSessionPickupMessage(fakeMsg(thing, 'dropped_above', meta.dropped), false);
        expect(desktop.text).toBe(meta.dropped);

        const headset = formatSessionPickupMessage(fakeMsg(thing, 'dropped_above', meta.dropped), true);
        expect(headset.text).toMatch(/^Squeeze to pick up /);

        const trackedHand = formatSessionPickupMessage(fakeMsg(thing, 'dropped_above', meta.dropped), true, 'hand');
        expect(trackedHand.text).toMatch(/^Pinch to pick up /);
      }
      if (meta.leftBehind) {
        const reminder = formatSessionPickupMessage(fakeMsg(thing, 'leftBehind', meta.leftBehind), true);
        expect(reminder.text).toBe(meta.leftBehind);
        const handReminder = formatSessionPickupMessage(fakeMsg(thing, 'leftBehind', meta.leftBehind), true, 'hand');
        expect(handReminder.text).toBe(meta.leftBehind);
      }
    }
  });

  it('shows a squeeze prompt for the Area 4a gold scorpion jewel and verifies trigger cannot take it', () => {
    const sim = new WalkSimulation();
    const s = sim.state;
    s.areaId = '4a';
    s.walker.x = 9.0;
    s.walker.y = -3.5;
    s.walker.z = -40.162;
    s.mechanisms.treasuryChestOpened = true;
    s.mechanisms.treasuryJewelTaken = false;

    expect(sessionPickupPrompts(s, nums.eyeHeightM, false)).toEqual([]);
    const prompts = sessionPickupPrompts(s, nums.eyeHeightM, true);
    expect(prompts.map((p) => p.text)).toEqual(['Squeeze to take the gold scorpion jewel.']);

    const at: [number, number, number] = [...TREASURY_CHEST_INTERACT_POS];
    const trig = interactLive(sim, nums, { hand: 'main', at, useOnly: true });
    expect(trig.action).not.toBe('take_treasury_jewel');
    expect(s.mechanisms.treasuryJewelTaken).toBe(false);

    const sq = interactLive(sim, nums, { hand: 'main', at });
    expect(sq.action).toBe('take_treasury_jewel');
    expect(s.mechanisms.treasuryJewelTaken).toBe(true);
    expect(sessionPickupPrompts(s, nums.eyeHeightM, true)).toEqual([]);
  });

  it('shows a squeeze prompt for the Area 6 tomb key on the pedestal and verifies trigger cannot take it', () => {
    const sim = new WalkSimulation();
    const s = sim.state;
    const kp: [number, number, number] = [...s.tools.positions.key];
    s.areaId = '6';
    s.walker.x = kp[0];
    s.walker.y = -3.5;
    s.walker.z = kp[2] + 0.5;

    expect(sessionPickupPrompts(s, nums.eyeHeightM, false)).toEqual([]);
    const prompts = sessionPickupPrompts(s, nums.eyeHeightM, true);
    expect(prompts.map((p) => p.text)).toEqual(['Squeeze to take the tomb key.']);

    const trig = interactLive(sim, nums, { hand: 'main', at: kp, useOnly: true });
    expect(trig.action).not.toBe('take_key');
    expect(s.tools.inventory.key.location).toBe('pedestal');

    const sq = interactLive(sim, nums, { hand: 'main', at: kp });
    expect(sq.action).toBe('take_key');
    expect(s.tools.inventory.key.location).not.toBe('pedestal');
    expect(sessionPickupPrompts(s, nums.eyeHeightM, true)).toEqual([]);
  });

  it('wires formatSessionPickupMessage and sessionPickupPrompts in Engine.syncBlockoutVisuals', () => {
    const engineSrc = readFileSync('src/core/engine.ts', 'utf8');
    expect(engineSrc).toContain('formatSessionPickupMessage(msg, this.inSession, this.sessionInputKind)');
    expect(engineSrc).toContain('sessionPickupPrompts(s, this.config.walk.eyeHeightM, this.inSession)');
  });

  it('rewrites squeeze prompts to pinch for tracked hands (Ruling 538ps)', () => {
    const jewel = formatSessionPickupMessage(fakeMsg('prybar', 'take', 'Squeeze to take the gold scorpion jewel.'), true, 'hand');
    expect(jewel.text).toBe('Pinch to take the gold scorpion jewel.');
    const key = formatSessionPickupMessage(fakeMsg('key', 'take', 'Squeeze to take the tomb key.'), true, 'hand');
    expect(key.text).toBe('Pinch to take the tomb key.');
  });

  it('builds the one-time tracked-hand turn prompt and wires it in Engine (Ruling 538qd)', () => {
    const sim = new WalkSimulation();
    expect(HAND_TURN_PROMPT_TEXT).toBe('Pinch thumb to middle finger to turn.');
    const prompt = handTurnPrompt(sim.state, nums.eyeHeightM);
    expect(prompt.text).toBe('Pinch thumb to middle finger to turn.');
    expect(prompt.atReadingDistance).toBe(true);

    const engineSrc = readFileSync('src/core/engine.ts', 'utf8');
    expect(engineSrc).toContain('handTurnPromptShown');
    expect(engineSrc).toContain('handTurnPromptRemainingTicks');
    expect(engineSrc).toContain('handTurnPrompt(s, this.config.walk.eyeHeightM)');
    expect(engineSrc).toContain('this.sessionState.handTurn.didTurn');
  });

  it('builds the one-time Dig Camp belting prompt when a belt-storable tool is held and wires it in Engine', () => {
    const sim = new WalkSimulation();
    expect(HAND_BELT_PROMPT_TEXT).toBe('Bring hand to waist and release to belt tool.');
    expect(hasHeldBeltTool(sim.state)).toBe(false);

    // Torch alone does not trigger the belt prompt because the torch cannot ride on the belt
    sim.state.tools.inventory.torch.location = 'other_hand';
    expect(hasHeldBeltTool(sim.state)).toBe(false);

    // Holding a belt-storable tool (e.g. prybar) triggers it
    sim.state.tools.inventory.prybar.location = 'main_hand';
    expect(hasHeldBeltTool(sim.state)).toBe(true);

    const prompt = handBeltPrompt(sim.state, nums.eyeHeightM);
    expect(prompt.text).toBe(HAND_BELT_PROMPT_TEXT);
    expect(prompt.atReadingDistance).toBe(true);

    const engineSrc = readFileSync('src/core/engine.ts', 'utf8');
    expect(engineSrc).toContain('handBeltPromptShown');
    expect(engineSrc).toContain('handBeltPromptRemainingTicks');
    expect(engineSrc).toContain('handBeltPrompt(s, this.config.walk.eyeHeightM)');
    expect(engineSrc).toContain('hasHeldBeltTool(this.walkSim.state)');
  });
});
