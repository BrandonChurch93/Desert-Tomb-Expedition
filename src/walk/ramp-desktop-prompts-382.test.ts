import { describe, expect, it } from 'vitest';
import { WalkSimulation } from './simulation';
import { liveInteractionPrompts } from './live-step';
import { RAMP_BRAZIER, RAMP_TRAP_STONE, RAMP_WALL_TORCHES } from '../world/ramp/spec';

describe('Order 382: Entry Ramp desktop prompts are centered in forward view while headset keeps world-space placement', () => {
  it('centers E: Light brazier, E: Light wall torch, and E: Press stone with pry bar on desktop', () => {
    const sim = new WalkSimulation();
    const s = sim.state;
    s.areaId = '3';
    s.walker.yaw = 0; // looking straight down the ramp (-Z)
    s.tools.inventory.torch.location = 'main_hand';
    s.tools.inventory.torch.lit = true;
    s.tools.inventory.prybar.location = 'other_hand';

    // 1) Brazier: standing on centerline approaching the brazier (in view, Order 420 F04)
    s.walker.x = 0;
    s.walker.z = RAMP_BRAZIER.centre[2] + 1.2;
    const brazierDesk = liveInteractionPrompts(s, 1.65, false).find((p) => p.text === 'E: Light brazier');
    const brazierXr = liveInteractionPrompts(s, 1.65, true).find((p) => p.text === 'Light brazier');
    expect(brazierDesk).toBeDefined();
    expect(brazierDesk!.worldPosition[0]).toBeCloseTo(0, 3);
    expect(brazierDesk!.worldPosition[2]).toBeLessThan(s.walker.z);
    expect(brazierXr).toBeDefined();
    expect(brazierXr!.worldPosition[0]).toBeCloseTo(RAMP_BRAZIER.centre[0], 3);

    // 2) Wall torch: standing on centerline approaching wall torch (in view, Order 420 F04)
    s.mechanisms.rampBrazierLit = true;
    const wt = RAMP_WALL_TORCHES[0]!;
    s.walker.x = 0;
    s.walker.z = wt.centre[2] + 1.2;
    const torchDesk = liveInteractionPrompts(s, 1.65, false).find((p) => p.text === 'E: Light wall torch');
    const torchXr = liveInteractionPrompts(s, 1.65, true).find((p) => p.text === 'Light wall torch');
    expect(torchDesk).toBeDefined();
    expect(torchDesk!.worldPosition[0]).toBeCloseTo(0, 3);
    expect(torchDesk!.worldPosition[2]).toBeLessThan(s.walker.z);
    expect(torchXr).toBeDefined();
    expect(torchXr!.worldPosition[0]).toBeCloseTo(wt.centre[0], 3);

    // 3) Dart trap pressure stone: standing just before the stone facing -Z with pry bar
    s.mechanisms.rampWallTorchesLit = [true, true, true];
    s.walker.x = 0;
    s.walker.z = RAMP_TRAP_STONE.centre[2] + 1.4;
    const stoneDesk = liveInteractionPrompts(s, 1.65, false).find((p) => p.text === 'E: Press stone with pry bar');
    const stoneXr = liveInteractionPrompts(s, 1.65, true).find((p) => p.text === 'Press stone with pry bar');
    expect(stoneDesk).toBeDefined();
    expect(stoneDesk!.worldPosition[0]).toBeCloseTo(0, 3);
    expect(stoneDesk!.worldPosition[1]).toBeGreaterThan(s.walker.y + 1.0);
    expect(stoneXr).toBeDefined();
    expect(stoneXr!.worldPosition[0]).toBeCloseTo(RAMP_TRAP_STONE.centre[0], 3);
  });
});
