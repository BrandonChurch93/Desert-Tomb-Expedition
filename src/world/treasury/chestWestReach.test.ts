import { describe, expect, it } from 'vitest';
import config from '../../../config/showcase.json';
import { buildLayoutColliders } from '../../scenes/colliders';
import { pickUpTool } from '../../hands/tools';
import { WalkSimulation } from '../../walk/simulation';
import {
  heldToolTouchUses,
  interactLive,
  liveNumbers,
  stepLiveTicks,
  TREASURY_CHEST_HAND_REACH_M,
  TREASURY_CHEST_INTERACT_POS,
  wrongToolTouchUses,
} from '../../walk/live-step';
import { TREASURY_AREA_ID, treasuryChestTouchDistanceM } from './spec';

const LIVE = liveNumbers(config);
const COLLIDERS = buildLayoutColliders();

describe('Area 4a hero chest west reach and blocked prompt (Rulings 538rf, 538rh, 538rj, 494qv)', () => {
  it('walking straight east from the Treasury door stops at the west stand spot (~x=9.049) against chest_lower_left', () => {
    const sim = new WalkSimulation();
    const s = sim.state;
    s.areaId = TREASURY_AREA_ID;
    s.walker.x = 5.8;
    s.walker.y = -3.5;
    s.walker.z = -39.962;
    s.walker.yaw = -Math.PI / 2;
    stepLiveTicks(sim, COLLIDERS, LIVE, { forward: 1, right: 0, turn: 0, run: false }, 200);
    expect(s.walker.x).toBeGreaterThan(8.95);
    expect(s.walker.x).toBeLessThan(9.10);
  });

  it('from the west stand spot (x=9.049, arm 0.882 m -> hand.x=9.931) reduces distance from 0.919 m to 0.329 m without raising game-wide reach', () => {
    expect(TREASURY_CHEST_HAND_REACH_M).toBe(0.6);
    expect(TREASURY_CHEST_INTERACT_POS[0]).toBe(10.85);
    const handAt: [number, number, number] = [9.931, -2.6, -39.962];
    const oldDist = Math.hypot(
      TREASURY_CHEST_INTERACT_POS[0] - handAt[0],
      TREASURY_CHEST_INTERACT_POS[1] - handAt[1],
      TREASURY_CHEST_INTERACT_POS[2] - handAt[2],
    );
    expect(oldDist).toBeCloseTo(0.919, 3);
    expect(treasuryChestTouchDistanceM(handAt)).toBeCloseTo(0.329, 3);
  });

  it('from the west stand spot without pry bar shows one "Pick up the pry bar." prompt on controllers and tracked hands (neither doubled nor contradicted) with no new sound cue', () => {
    for (const useOnly of [true, false]) {
      const sim = new WalkSimulation();
      const s = sim.state;
      s.areaId = TREASURY_AREA_ID;
      s.walker.x = 9.049;
      s.walker.y = -3.5;
      s.walker.z = -39.962;
      s.walker.yaw = -Math.PI / 2;
      const handAt: [number, number, number] = [9.931, -2.6, -39.962];
      const eventsBefore = s.events.length;

      const res = interactLive(sim, LIVE, { hand: 'main', at: handAt, useOnly });
      expect(res).toEqual({ action: 'treasury_chest_blocked', detail: 'Missing: prybar' });
      expect(s.mechanisms.treasuryChestOpened).toBe(false);
      // Also run 494rb wrongToolTouchUses with brush held -> still exactly one prompt, not doubled
      pickUpTool(s.tools, 'brush', 'main');
      wrongToolTouchUses(sim, LIVE, (slot) => (slot === 'main' ? handAt : null));
      const prompts = s.tools.doorSealMessages.filter((m) => m.thing === 'prybar');
      expect(prompts.map((p) => p.text)).toEqual(['Pick up the pry bar.']);
      expect(s.events.length).toBe(eventsBefore);
    }
  });

  it('from the west stand spot with pry bar opens the hero chest via held-tool touch (494qr) and press on controllers and tracked hands', () => {
    // 1. Tracked-hand held-prybar touch (494qr) from west stand spot
    {
      const sim = new WalkSimulation();
      const s = sim.state;
      s.areaId = TREASURY_AREA_ID;
      s.walker.x = 9.049;
      s.walker.y = -3.5;
      s.walker.z = -39.962;
      pickUpTool(s.tools, 'prybar', 'main');
      const uses = heldToolTouchUses(sim, LIVE, (slot) => (slot === 'main' ? [9.931, -2.6, -39.962] : null));
      expect(uses.map((u) => u.action)).toEqual(['pry_treasury_chest']);
      expect(s.mechanisms.treasuryChestOpened).toBe(true);
    }
    // 2. Controller trigger & tracked-hand pinch from west stand spot
    for (const useOnly of [true, false]) {
      const sim = new WalkSimulation();
      const s = sim.state;
      s.areaId = TREASURY_AREA_ID;
      s.walker.x = 9.049;
      s.walker.y = -3.5;
      s.walker.z = -39.962;
      pickUpTool(s.tools, 'prybar', 'main');
      const res = interactLive(sim, LIVE, { hand: 'main', at: [9.931, -2.6, -39.962], useOnly });
      expect(res).toEqual({ action: 'pry_treasury_chest', detail: 'Pried open treasury chest' });
      expect(s.mechanisms.treasuryChestOpened).toBe(true);
    }
  });

  it('rejects a hand that is still too far away (x=9.65)', () => {
    const sim = new WalkSimulation();
    const s = sim.state;
    s.areaId = TREASURY_AREA_ID;
    s.walker.x = 9.049;
    s.walker.y = -3.5;
    s.walker.z = -39.962;
    pickUpTool(s.tools, 'prybar', 'main');
    expect(interactLive(sim, LIVE, { hand: 'main', at: [9.65, -2.6, -39.962], useOnly: false }).action).toBe('none');
    expect(heldToolTouchUses(sim, LIVE, (slot) => (slot === 'main' ? [9.65, -2.6, -39.962] : null))).toEqual([]);
    expect(s.mechanisms.treasuryChestOpened).toBe(false);
  });
});
