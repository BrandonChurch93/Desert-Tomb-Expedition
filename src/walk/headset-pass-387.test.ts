import { describe, expect, it } from 'vitest';
import { WalkSimulation } from './simulation';
import {
  DOOR_SEAL_SOCKET_POS,
  DOOR_SEAL_TOUCH_M,
  FRONT_DOOR_SEAL_CONTROLLER_TEXT,
  FRONT_DOOR_SEAL_HAND_TEXT,
  RAMP_BRAZIER_CONTROLLER_TEXT,
  RAMP_BRAZIER_HAND_TEXT,
  formatSessionInteractionPrompt,
  formatSessionPickupMessage,
  heldToolTouchUses,
  liveInteractionPrompts,
  liveNumbers,
  sessionPickupPrompts,
} from './live-step';
import config from '../../config/showcase.json';
import { RAMP_AREA_ID, RAMP_BRAZIER } from '../world/ramp/spec';

const live = liveNumbers(config);

describe('Order 387: software-headset first-visitor pass (Camp -> Tomb Front -> Entry Ramp)', () => {
  it('shows honest controller and tracked-hand prompts at the closed Tomb Front door when carrying the sun disc', () => {
    const sim = new WalkSimulation();
    const s = sim.state;
    s.areaId = '2';
    s.walker.x = 0;
    s.walker.y = -0.32;
    s.walker.z = 1.85;
    s.walker.yaw = 0;
    s.tools.inventory.disc.location = 'rides_at';
    s.tools.inventory.disc.everPickedUp = true;
    s.tools.inventory.torch.location = 'main_hand';
    s.tools.inventory.torch.lit = true;

    const raw = sessionPickupPrompts(s, 1.65, true);
    const door = raw.find((p) => p.thing === 'disc');
    expect(door).toBeDefined();
    // Placed in front of the stone door slab (z > 0.32) at readable height
    expect(door!.worldPosition[2]).toBeGreaterThan(DOOR_SEAL_SOCKET_POS[2] + 0.3);

    const ctrl = formatSessionPickupMessage(door!, true, 'controller').text;
    const hand = formatSessionPickupMessage(door!, true, 'hand').text;
    expect(ctrl).toBe(FRONT_DOOR_SEAL_CONTROLLER_TEXT);
    expect(hand).toBe(FRONT_DOOR_SEAL_HAND_TEXT);
  });

  it('opens the Tomb Front door when touching the sun disc from natural standing reach (0.55 m from socket)', () => {
    const sim = new WalkSimulation();
    const s = sim.state;
    s.areaId = '2';
    s.walker.x = 0;
    s.walker.y = -0.25;
    s.walker.z = 1.4;
    s.walker.yaw = 0;
    s.tools.inventory.disc.location = 'other_hand';
    s.tools.inventory.disc.everPickedUp = true;
    s.tools.inventory.torch.location = 'main_hand';
    s.tools.inventory.torch.lit = true;
    s.tools.inventory.prybar.location = 'rides_at';
    s.tools.inventory.prybar.everPickedUp = true;
    s.tools.inventory.brush.location = 'rides_at';
    s.tools.inventory.brush.everPickedUp = true;

    expect(DOOR_SEAL_TOUCH_M).toBeGreaterThanOrEqual(0.65);
    const handAt: [number, number, number] = [0, 0.9, DOOR_SEAL_SOCKET_POS[2] + 0.55];
    const uses = heldToolTouchUses(sim, live, (slot) => (slot === 'other' ? handAt : null));
    expect(uses.some((u) => u.action === 'door_open')).toBe(true);
    expect(s.mechanisms.doorSunDiscTurned).toBe(true);
  });

  it('uses trigger/touch wording for Entry Ramp brazier in headset instead of squeeze/pinch grip wording', () => {
    const sim = new WalkSimulation();
    const s = sim.state;
    s.areaId = RAMP_AREA_ID;
    s.walker.x = RAMP_BRAZIER.centre[0] - 0.8;
    s.walker.y = -0.69;
    s.walker.z = RAMP_BRAZIER.centre[2];
    s.walker.yaw = -Math.PI / 2;
    s.tools.inventory.torch.location = 'main_hand';
    s.tools.inventory.torch.lit = true;

    const raw = liveInteractionPrompts(s, 1.65, true);
    const brazier = raw.find((p) => p.thing === 'torch' && p.text === 'Light brazier');
    expect(brazier).toBeDefined();

    expect(formatSessionInteractionPrompt(brazier!, true, 'controller').text).toBe(RAMP_BRAZIER_CONTROLLER_TEXT);
    expect(formatSessionInteractionPrompt(brazier!, true, 'hand').text).toBe(RAMP_BRAZIER_HAND_TEXT);
  });
});
