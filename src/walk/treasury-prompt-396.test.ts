import { describe, it, expect } from 'vitest';
import showcaseConfig from '../../config/showcase.json';
import { WalkSimulation } from './simulation';
import {
  interactLive,
  liveInteractionPrompts,
  liveNumbers,
  sessionPickupPrompts,
  TREASURY_CHEST_INTERACT_POS,
} from './live-step';
import { holsterTool, pickUpTool } from '../hands/tools';

const LIVE = liveNumbers(showcaseConfig);

describe('Order 396: Treasury hero chest & jewel prompt visibility (controllers + desktop)', () => {
  it('suppresses decorative prop prompts when standing directly at the unopened hero chest or untaken jewel', () => {
    const sim = new WalkSimulation(42);
    const s = sim.state;
    s.areaId = '4a';
    s.walker.x = 9.9;
    s.walker.y = -3.5;
    s.walker.z = -39.96;
    s.walker.yaw = -Math.PI / 2;

    const closedVr = liveInteractionPrompts(s, LIVE.eyeHeightM, true);
    expect(closedVr.map((m) => m.text)).toContain('Pry open chest');
    expect(closedVr.map((m) => m.text)).not.toContain('Pick up clay pot');
    const chestMsg = closedVr.find((m) => m.text === 'Pry open chest')!;
    expect(chestMsg.worldPosition[1]).toBeGreaterThanOrEqual(-2.15);

    s.mechanisms.treasuryChestOpened = true;
    const openVr = liveInteractionPrompts(s, LIVE.eyeHeightM, true);
    expect(openVr.map((m) => m.text)).not.toContain('Pick up clay pot');
    const jewelMsg = sessionPickupPrompts(s, LIVE.eyeHeightM, true)[0];
    expect(jewelMsg.text).toBe('Squeeze to take the gold scorpion jewel.');
    expect(jewelMsg.worldPosition[0]).toBeCloseTo(TREASURY_CHEST_INTERACT_POS[0] - 0.25, 2);
    expect(jewelMsg.worldPosition[1]).toBeGreaterThanOrEqual(-2.1);
  });

  it('centers desktop Treasury chest, jewel, and carved-wall prompts in front of the walker', () => {
    const sim = new WalkSimulation(42);
    const s = sim.state;
    s.areaId = '4a';
    s.walker.x = 10.1;
    s.walker.y = -3.5;
    s.walker.z = -38.5;
    s.walker.yaw = -Math.PI / 2;

    const closedDesk = liveInteractionPrompts(s, LIVE.eyeHeightM, false).find((m) => m.text === 'E: Pry open chest');
    expect(closedDesk).toBeDefined();
    expect(closedDesk!.worldPosition[1]).toBeCloseTo(s.walker.y + LIVE.eyeHeightM - 0.04, 2);

    s.mechanisms.treasuryChestOpened = true;
    const jewelDesk = liveInteractionPrompts(s, LIVE.eyeHeightM, false).find(
      (m) => m.text === 'E: Take gold scorpion jewel',
    );
    expect(jewelDesk).toBeDefined();
    expect(jewelDesk!.worldPosition[1]).toBeCloseTo(s.walker.y + LIVE.eyeHeightM - 0.04, 2);
  });

  it('clears stale wrong-tool doorSealMessages when prying open the Treasury chest so the jewel prompt shows immediately', () => {
    const sim = new WalkSimulation(42);
    const s = sim.state;
    pickUpTool(s.tools, 'prybar', 'main');
    holsterTool(s.tools, 'prybar');
    s.areaId = '4a';
    s.walker.x = 9.9;
    s.walker.y = -3.5;
    s.walker.z = -39.96;
    s.tools.doorSealMessages = [
      {
        thing: 'prybar',
        kind: 'leftBehind',
        text: 'Pick up the pry bar.',
        worldPosition: [10.5, -2.1, -39.96],
        atReadingDistance: true,
        strongShadow: true,
        style: {} as unknown as (typeof s.tools.doorSealMessages)[number]['style'],
        walkerDistanceM: 0.9,
        opacity: 1,
      },
    ];
    const r = interactLive(sim, LIVE, { hand: 'other', at: [...TREASURY_CHEST_INTERACT_POS], useOnly: true });
    expect(r.action).toBe('pry_treasury_chest');
    expect(s.tools.doorSealMessages).toEqual([]);
  });
});
