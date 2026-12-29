import { describe, expect, it } from 'vitest';
import { WalkSimulation } from './simulation';
import {
  formatSessionInteractionPrompt,
  liveInteractionPrompts,
  TOOL_RETURN_CUE_TEXT,
} from './live-step';
import { TOOL_RETURN_CUE_HOLD_SECONDS, WALK_STATE_TABLE } from './state-table';
import { markToolUnreachable, MESSAGE_VISUAL_STYLE } from '../hands/tools';

const RETURN_TICKS = Math.round(WALK_STATE_TABLE.timing.returnSeconds * 60);
const HOLD_TICKS = Math.round(TOOL_RETURN_CUE_HOLD_SECONDS * 60);

describe('Tool auto-return world cue', () => {
  it('shows the belt return cue when prybar returns from behind a closed Key Room slab, clears when taken, and names no keys in a headset session', () => {
    const sim = new WalkSimulation();
    const s = sim.state;
    s.areaId = '6';
    s.walker.x = -1.2;
    s.walker.y = -3.5;
    s.walker.z = -68.8;
    s.walker.yaw = 0;
    s.mechanisms.keyRoomTrapActive = true;
    s.mechanisms.keyRoomDoorDropProgress = 1;
    s.tools.inventory.prybar.everPickedUp = true;
    s.tools.inventory.prybar.location = 'ground';
    // Pry bar dropped on the far side of the closed slab
    s.tools.positions.prybar = [0, -3.5, -62.0];

    // Step until unreachable and just before returnSeconds
    sim.stepOneTick();
    expect(s.tools.inventory.prybar.location).toBe('unreachable');
    expect(liveInteractionPrompts(s, 1.6, false).some((p) => p.text === TOOL_RETURN_CUE_TEXT.prybar)).toBe(false);

    for (let i = 0; i < RETURN_TICKS + 1; i++) sim.stepOneTick();
    expect(s.tools.inventory.prybar.location).toBe('rides_at');

    const desktop = liveInteractionPrompts(s, 1.6, false);
    const ctrl = liveInteractionPrompts(s, 1.6, true).map((m) => formatSessionInteractionPrompt(m, true, 'controller'));
    const hand = liveInteractionPrompts(s, 1.6, true).map((m) => formatSessionInteractionPrompt(m, true, 'hand'));

    expect(desktop.some((p) => p.text === 'Your pry bar is back on your belt.')).toBe(true);
    expect(ctrl.some((p) => p.text === 'Your pry bar is back on your belt.')).toBe(true);
    expect(hand.some((p) => p.text === 'Your pry bar is back on your belt.')).toBe(true);
    for (const p of [...ctrl, ...hand]) {
      expect(p.text).not.toMatch(/\b[EQKR]\s*:/);
    }

    // Taking the pry bar into hand clears the cue immediately
    s.tools.inventory.prybar.location = 'main_hand';
    expect(liveInteractionPrompts(s, 1.6, false).some((p) => p.text === TOOL_RETURN_CUE_TEXT.prybar)).toBe(false);
    sim.stepOneTick();
    expect(s.tools.inventory.prybar.returnedCueRemainingS).toBe(0);
  });

  it('uses each tool real carry spot (belt, satchel, or hand) and shows at most once per return', () => {
    const expected: Record<keyof typeof TOOL_RETURN_CUE_TEXT, string> = {
      torch: 'Your torch is back in your hand.',
      prybar: 'Your pry bar is back on your belt.',
      disc: 'Your sun disc is back in your satchel.',
      key: 'The key is back in your satchel.',
      mask: 'The mask is back in your hand.',
      brush: 'Your brush is back on your belt.',
    };

    for (const [id, text] of Object.entries(expected) as Array<[keyof typeof TOOL_RETURN_CUE_TEXT, string]>) {
      const sim = new WalkSimulation();
      const s = sim.state;
      s.areaId = '4';
      s.walker.x = 0;
      s.walker.y = -3.5;
      s.walker.z = -30;
      s.tools.inventory[id].everPickedUp = true;
      markToolUnreachable(s.tools, id);

      for (let i = 0; i < RETURN_TICKS + 1; i++) sim.stepOneTick();
      expect(liveInteractionPrompts(s, 1.6, true).some((p) => p.text === text)).toBe(true);

      // Expires after TOOL_RETURN_CUE_HOLD_SECONDS (at most once per return)
      for (let i = 0; i < HOLD_TICKS + 2; i++) sim.stepOneTick();
      expect(liveInteractionPrompts(s, 1.6, true).some((p) => p.text === text)).toBe(false);
    }
  });

  it('never shows during Escape when an escape prompt or active message is present', () => {
    const sim = new WalkSimulation();
    const s = sim.state;
    s.areaId = '7';
    s.walker.x = 0;
    s.walker.y = -3.5;
    s.walker.z = -85;
    s.mechanisms.escapeActive = true;
    s.tools.inventory.torch.everPickedUp = true;
    markToolUnreachable(s.tools, 'torch');

    for (let i = 0; i < RETURN_TICKS + 1; i++) sim.stepOneTick();
    expect(s.tools.inventory.torch.returnedCueRemainingS).toBeGreaterThan(0);

    // With another active world message during Escape, the return cue must not cover it
    s.tools.activeMessages.push({
      thing: 'mask',
      kind: 'dropped_far_once',
      text: 'Pick up the mask.',
      worldPosition: [0, -2, -87],
      atReadingDistance: true,
      strongShadow: true,
      style: MESSAGE_VISUAL_STYLE,
      walkerDistanceM: 1.5,
      opacity: 1,
    });
    expect(liveInteractionPrompts(s, 1.6, true).some((p) => p.text === TOOL_RETURN_CUE_TEXT.torch)).toBe(false);
  });
});
