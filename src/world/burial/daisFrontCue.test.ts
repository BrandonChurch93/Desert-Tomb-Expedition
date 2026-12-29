import { describe, it, expect } from 'vitest';
import showcaseConfig from '../../../config/showcase.json';
import { WalkSimulation } from '../../walk/simulation';
import { formatSessionInteractionPrompt, interactLive, liveInteractionPrompts, liveNumbers } from '../../walk/live-step';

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

  it('Order 286: at dais front [0, -108.63], Unlock, Lid, and Mask each sit centered >= 1.1 m ahead in headset (hands + controllers) and show on desktop', () => {
    const sim = setupAtDaisFront(true);
    sim.state.walker.x = 0;
    sim.state.walker.z = -108.63;

    // 1. Unlock
    const unlockRaw = liveInteractionPrompts(sim.state, NUMS.eyeHeightM, true, NUMS);
    expect(unlockRaw).toHaveLength(1);
    expect(formatSessionInteractionPrompt(unlockRaw[0], true, 'hand').text).toBe('Pinch to unlock sarcophagus');
    expect(formatSessionInteractionPrompt(unlockRaw[0], true, 'controller').text).toBe('Squeeze to unlock sarcophagus');
    expect(unlockRaw[0].worldPosition[0]).toBe(0);
    expect(sim.state.walker.z - unlockRaw[0].worldPosition[2]).toBeGreaterThanOrEqual(1.1);
    expect(liveInteractionPrompts(sim.state, NUMS.eyeHeightM, false)[0].text).toBe('E: Unlock sarcophagus');

    // 2. Lid
    sim.state.mechanisms.sarcophagusUnlocked = true;
    sim.state.mechanisms.sarcophagusLidOpenProgress = 0;
    const lidRaw = liveInteractionPrompts(sim.state, NUMS.eyeHeightM, true, NUMS);
    expect(lidRaw).toHaveLength(1);
    expect(formatSessionInteractionPrompt(lidRaw[0], true, 'hand').text).toBe('Pinch to push sarcophagus lid');
    expect(formatSessionInteractionPrompt(lidRaw[0], true, 'controller').text).toBe('Squeeze to push sarcophagus lid');
    expect(lidRaw[0].worldPosition[0]).toBe(0);
    expect(sim.state.walker.z - lidRaw[0].worldPosition[2]).toBeGreaterThanOrEqual(1.1);
    expect(liveInteractionPrompts(sim.state, NUMS.eyeHeightM, false)[0].text).toBe('E: Push sarcophagus lid');

    // 3. Mask
    sim.state.mechanisms.sarcophagusLidOpenProgress = 1;
    sim.state.tools.inventory.mask.location = 'sarcophagus';
    const maskRaw = liveInteractionPrompts(sim.state, NUMS.eyeHeightM, true, NUMS);
    expect(maskRaw).toHaveLength(1);
    expect(formatSessionInteractionPrompt(maskRaw[0], true, 'hand').text).toBe('Pinch to lift golden mask');
    expect(formatSessionInteractionPrompt(maskRaw[0], true, 'controller').text).toBe('Squeeze to lift golden mask');
    expect(maskRaw[0].worldPosition[0]).toBe(0);
    expect(sim.state.walker.z - maskRaw[0].worldPosition[2]).toBeGreaterThanOrEqual(1.1);
    expect(liveInteractionPrompts(sim.state, NUMS.eyeHeightM, false)[0].text).toBe('E: Lift golden mask');
  });

  it('Order 286: usual west side spots keep Lid and Mask prompts at the side of the sarcophagus', () => {
    const sim = setupAtDaisFront(true);
    sim.state.walker.x = -1.312;
    sim.state.walker.z = -110.25;
    sim.state.mechanisms.sarcophagusUnlocked = true;
    sim.state.mechanisms.sarcophagusLidOpenProgress = 0;

    const lidSide = liveInteractionPrompts(sim.state, NUMS.eyeHeightM, true, NUMS);
    expect(formatSessionInteractionPrompt(lidSide[0], true, 'hand').text).toBe('Pinch to push sarcophagus lid');
    expect(lidSide[0].worldPosition[0]).toBeCloseTo(-1.312, 3);
    expect(lidSide[0].worldPosition[2]).toBeCloseTo(-110.25, 3);

    sim.state.walker.z = -111.0;
    sim.state.mechanisms.sarcophagusLidOpenProgress = 1;
    sim.state.tools.inventory.mask.location = 'sarcophagus';
    const maskSide = liveInteractionPrompts(sim.state, NUMS.eyeHeightM, true, NUMS);
    expect(formatSessionInteractionPrompt(maskSide[0], true, 'hand').text).toBe('Pinch to lift golden mask');
    expect(maskSide[0].worldPosition[0]).toBeCloseTo(-1.312, 3);
    expect(maskSide[0].worldPosition[2]).toBeCloseTo(-111.0, 3);
  });

  it('Order 292: with pry bar in right hand and tomb key carried, E unlocks from every spot where E: Unlock sarcophagus shows (including z = -105.4)', () => {
    for (const z of [-105.4, -106.2, -108.63]) {
      const sim = setupAtDaisFront(true);
      sim.state.walker.x = 0;
      sim.state.walker.z = z;
      sim.state.tools.inventory.prybar.location = 'main_hand';
      sim.state.tools.inventory.torch.location = 'other_hand';
      sim.state.tools.inventory.key.location = 'rides_at';

      const prompts = liveInteractionPrompts(sim.state, NUMS.eyeHeightM, false);
      expect(prompts.map((p) => p.text)).toContain('E: Unlock sarcophagus');

      const res = interactLive(sim, NUMS);
      expect(res.action).toBe('unlock_sarcophagus');
      expect(sim.state.mechanisms.sarcophagusUnlocked).toBe(true);
      expect(sim.state.tools.inventory.prybar.location).toBe('main_hand');
    }

    // Outside unlock reach: neither line shows nor E unlocks
    const farSim = setupAtDaisFront(true);
    farSim.state.walker.x = 0;
    farSim.state.walker.z = -104.8;
    farSim.state.tools.inventory.prybar.location = 'main_hand';
    farSim.state.tools.inventory.key.location = 'rides_at';
    expect(liveInteractionPrompts(farSim.state, NUMS.eyeHeightM, false).some((p) => p.text.includes('Unlock'))).toBe(false);
    expect(interactLive(farSim, NUMS).action).toBe('none');
  });

  it('Order 292: without the tomb key, shows "Locked. You need the tomb key from the Key Room" and never E: Unlock', () => {
    const sim = setupAtDaisFront(true);
    sim.state.walker.x = 0;
    sim.state.walker.z = -108.63;
    sim.state.tools.inventory.key.location = 'pedestal';

    const desktop = liveInteractionPrompts(sim.state, NUMS.eyeHeightM, false);
    expect(desktop.map((p) => p.text)).toEqual(['Locked. You need the tomb key from the Key Room']);
    expect(desktop.some((p) => p.text.includes('E: Unlock'))).toBe(false);

    const headsetRaw = liveInteractionPrompts(sim.state, NUMS.eyeHeightM, true, NUMS);
    expect(headsetRaw).toHaveLength(1);
    expect(formatSessionInteractionPrompt(headsetRaw[0], true, 'hand').text).toBe('Locked. You need the tomb key from the Key Room');
    expect(formatSessionInteractionPrompt(headsetRaw[0], true, 'controller').text).toBe('Locked. You need the tomb key from the Key Room');
  });

  it('Order 292: desktop Lid and Mask prompts match E action parity (every spot showing the line performs the action)', () => {
    for (const [x, z] of [[0, -106.2], [0, -108.63], [-1.312, -110.25]] as const) {
      const sim = setupAtDaisFront(true);
      sim.state.walker.x = x;
      sim.state.walker.z = z;
      sim.state.mechanisms.sarcophagusUnlocked = true;
      sim.state.mechanisms.sarcophagusLidOpenProgress = 0;

      expect(liveInteractionPrompts(sim.state, NUMS.eyeHeightM, false).map((p) => p.text)).toContain('E: Push sarcophagus lid');
      expect(interactLive(sim, NUMS).action).toBe('push_sarcophagus_lid');

      sim.state.mechanisms.sarcophagusLidOpenProgress = 1;
      sim.state.tools.inventory.mask.location = 'sarcophagus';
      expect(liveInteractionPrompts(sim.state, NUMS.eyeHeightM, false).map((p) => p.text)).toContain('E: Lift golden mask');
      expect(interactLive(sim, NUMS).action).toBe('lift_mask');
    }
  });
});
