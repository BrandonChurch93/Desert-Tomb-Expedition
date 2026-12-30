import { describe, it, expect } from 'vitest';
import showcaseConfig from '../../config/showcase.json';
import { buildLayoutColliders, type BoxCollider } from '../scenes/colliders';
import { pickUpTool } from '../hands/tools';
import { WalkSimulation } from './simulation';
import {
  dropHeldLive,
  interactLive,
  liveInteractionPrompts,
  liveNumbers,
} from './live-step';

const LIVE = liveNumbers(showcaseConfig);
const COLLIDERS = buildLayoutColliders() as BoxCollider[];

describe('Order 403 (F01): Camp E prompt matches E action, sun disc goes to satchel, Q prompt for held camp map', () => {
  it('whenever desktop shows "E: Pry open supply crate", pressing E opens the crate (never picks up the camp map)', () => {
    // Sweep a grid covering the overlap zone between the map table [23.97, 52.56] and right-edge closed crate [25.18, 52.32]
    let sawMapPrompt = 0;
    let sawCratePrompt = 0;
    for (let x = 23.0; x <= 26.2; x += 0.3) {
      for (let z = 51.0; z <= 54.0; z += 0.3) {
        const sim = new WalkSimulation(42);
        const s = sim.state;
        s.areaId = '1';
        // Take all 3 crate tools so torch/prybar/disc are with walker, prybar in main hand, torch lit
        pickUpTool(s.tools, 'torch', 'other');
        s.tools.inventory.torch.lit = true;
        s.tools.inventory.disc.location = 'rides_at';
        s.tools.inventory.disc.everPickedUp = true;
        pickUpTool(s.tools, 'prybar', 'main');
        s.walker.x = x;
        s.walker.y = -1.2;
        s.walker.z = z;

        const prompts = liveInteractionPrompts(s, LIVE.eyeHeightM, false, LIVE).map((p) => p.text);
        if (prompts.includes('E: Pry open supply crate')) {
          sawCratePrompt++;
          const res = interactLive(sim, LIVE);
          expect(res.action, `at (${x.toFixed(1)}, ${z.toFixed(1)}) prompt said pry crate`).toBe('pry_camp_crate');
          expect(s.mechanisms.campMapLocation).toBe('table');
        } else if (prompts.includes('E: Take camp map')) {
          sawMapPrompt++;
          const res = interactLive(sim, LIVE);
          expect(res.action, `at (${x.toFixed(1)}, ${z.toFixed(1)}) prompt said take map`).toBe('pickup_map');
          expect(s.mechanisms.campMapLocation).toBe('main_hand');
        }
      }
    }
    expect(sawMapPrompt).toBeGreaterThan(0);
    expect(sawCratePrompt).toBeGreaterThan(0);
  });

  it('desktop "E: Take sun disc (to satchel)" puts the sun disc directly in rides_at without displacing held pry bar', () => {
    const sim = new WalkSimulation(42);
    const s = sim.state;
    s.areaId = '1';
    pickUpTool(s.tools, 'torch', 'other');
    pickUpTool(s.tools, 'prybar', 'main');
    s.walker.x = s.tools.positions.disc[0];
    s.walker.y = -1.2;
    s.walker.z = s.tools.positions.disc[2] + 1.0;

    const prompts = liveInteractionPrompts(s, LIVE.eyeHeightM, false, LIVE).map((p) => p.text);
    expect(prompts).toContain('E: Take sun disc (to satchel)');

    const res = interactLive(sim, LIVE);
    expect(res.action).toBe('pickup');
    expect(s.tools.inventory.disc.location).toBe('rides_at');
    expect(s.tools.inventory.disc.everPickedUp).toBe(true);
    expect(s.tools.inventory.prybar.location).toBe('main_hand');
  });

  it('shows Q prompt when holding the camp map on desktop ("Q: Lay map on table" at table, "Q: Drop camp map" away)', () => {
    const sim = new WalkSimulation(42);
    const s = sim.state;
    s.areaId = '1';
    s.mechanisms.campMapLocation = 'main_hand';
    s.mechanisms.campMapRead = true;

    // Facing the map table from reading stand
    s.walker.x = 24.3;
    s.walker.y = -1.2;
    s.walker.z = 53.3;
    s.walker.yaw = Math.atan2(-(24.008 - s.walker.x), -(52.523 - s.walker.z));
    const tablePrompts = liveInteractionPrompts(s, LIVE.eyeHeightM, false, LIVE).map((p) => p.text);
    expect(tablePrompts).toContain('Q: Lay map on table');
    expect(dropHeldLive(sim, COLLIDERS, LIVE).action).toBe('place_on_table');

    // Away from table
    s.mechanisms.campMapLocation = 'main_hand';
    s.walker.x = 26.5;
    s.walker.z = 56.0;
    s.walker.yaw = 0;
    const awayPrompts = liveInteractionPrompts(s, LIVE.eyeHeightM, false, LIVE).map((p) => p.text);
    expect(awayPrompts).toContain('Q: Drop camp map');
    expect(dropHeldLive(sim, COLLIDERS, LIVE).action).toBe('drop');
  });
});
