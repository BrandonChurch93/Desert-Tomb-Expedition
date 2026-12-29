import { describe, it, expect } from 'vitest';
import showcaseConfig from '../../../config/showcase.json';
import { WalkSimulation } from '../../walk/simulation';
import { interactLive, liveInteractionPrompts, liveNumbers } from '../../walk/live-step';

const NUMS = liveNumbers(showcaseConfig);

function setupAtDaisFront(oilLit: boolean) {
  const sim = new WalkSimulation(showcaseConfig.seed);
  const s = sim.state;
  s.areaId = '8';
  s.walker.x = 0;
  s.walker.y = -3.0;
  s.walker.z = -108.67;
  s.walker.yaw = 0; // facing -Z toward the sarcophagus
  s.walker.eyeY = -3.0 + NUMS.eyeHeightM;
  s.tools.inventory.torch.location = 'other_hand';
  s.tools.inventory.torch.lit = true;
  s.tools.inventory.key.location = 'rides_at';
  s.mechanisms.burialOilLit = oilLit;
  s.mechanisms.burialOilFireProgress = oilLit ? 1 : 0;
  s.mechanisms.sarcophagusUnlocked = false;
  s.mechanisms.sarcophagusLidOpenProgress = 0;
  return sim;
}

describe('Burial Chamber dais-front first cue (Order 278)', () => {
  it('shows Light oil channel in front of the player at z = -108.67 in the dark (desktop + headset) and lights on E', () => {
    const sim = setupAtDaisFront(false);

    const desktop = liveInteractionPrompts(sim.state, NUMS.eyeHeightM, false);
    const desktopCue = desktop.find((p) => p.text === 'E: Light oil channel');
    expect(desktopCue).toBeDefined();
    // Must sit ahead of the player (-Z), not behind their back at z = -105.375.
    expect(desktopCue!.worldPosition[2]).toBeLessThan(sim.state.walker.z);

    const headset = liveInteractionPrompts(sim.state, NUMS.eyeHeightM, true);
    const headsetCue = headset.find((p) => p.text === 'Light oil channel');
    expect(headsetCue).toBeDefined();
    expect(headsetCue!.worldPosition[2]).toBeLessThan(sim.state.walker.z);

    const res = interactLive(sim, NUMS);
    expect(res.action).toBe('light_burial_oil');
    expect(sim.state.mechanisms.burialOilLit).toBe(true);
  });

  it('shows Unlock sarcophagus in front of the player at z = -108.67 once lit (desktop + headset) and unlocks on E', () => {
    const sim = setupAtDaisFront(true);

    const desktop = liveInteractionPrompts(sim.state, NUMS.eyeHeightM, false);
    const desktopCue = desktop.find((p) => p.text === 'E: Unlock sarcophagus');
    expect(desktopCue).toBeDefined();
    expect(desktopCue!.worldPosition[2]).toBeLessThan(sim.state.walker.z);

    const headset = liveInteractionPrompts(sim.state, NUMS.eyeHeightM, true);
    const headsetCue = headset.find((p) => p.text === 'Unlock sarcophagus');
    expect(headsetCue).toBeDefined();
    expect(headsetCue!.worldPosition[2]).toBeLessThan(sim.state.walker.z);

    const res = interactLive(sim, NUMS);
    expect(res.action).toBe('unlock_sarcophagus');
    expect(sim.state.mechanisms.sarcophagusUnlocked).toBe(true);
  });
});
