import { describe, expect, it } from 'vitest';
import showcaseConfig from '../../config/showcase.json';
import { pickUpTool } from '../hands/tools';
import { buildLayoutColliders } from '../scenes/colliders';
import {
  BRIDGE_BRINK_SOFT_STOP_TICKS,
  BRIDGE_CROSSING_CUE_TEXT,
  BRIDGE_LOWERING_CUE_TEXT,
  BRIDGE_NEAR_BRINK_SOFT_STOP_Z,
  interactLive,
  liveInteractionPrompts,
  liveNumbers,
  stepLiveTicks,
} from './live-step';
import { WalkSimulation } from './simulation';

const LIVE = liveNumbers(showcaseConfig);
const COLLIDERS = buildLayoutColliders();

function makeNearLedgeSim(x = 0, z = -54.2): WalkSimulation {
  const sim = new WalkSimulation(42);
  const s = sim.state;
  s.areaId = '5';
  s.stateId = 'bridge_near_ledge';
  s.walker.x = x;
  s.walker.y = -3.5;
  s.walker.z = z;
  s.walker.yaw = 0;
  s.mechanisms.tombDoorOpenProgress = 1;
  s.mechanisms.pillarsFarDoorOpenProgress = 1;
  s.mechanisms.bridgeChainPulled = false;
  s.mechanisms.bridgeSwingProgress = 0;
  s.mechanisms.bridgeOilBasinLit = false;
  pickUpTool(s.tools, 'torch', 'other');
  s.tools.inventory.torch.lit = true;
  pickUpTool(s.tools, 'prybar', 'main');
  return sim;
}

describe('Order 422: Blade Bridge near-ledge brink soft stop, oil-basin safety, and lowering cue', () => {
  it('1. Running in from Hall of Pillars before the chain is pulled catches cleanly at the brink soft stop instead of plunging into bridge_fall', () => {
    const sim = makeNearLedgeSim(0, -54.2);
    // Run straight north across the 1.68 m near ledge and into the brink (60 ticks: ~39 ticks approach + ~21 ticks at brink)
    stepLiveTicks(sim, COLLIDERS, LIVE, { forward: 1, right: 0, turn: 0, run: true }, 60);
    expect(sim.state.danger.setBackCount).toBe(0);
    expect(sim.state.walker.z).toBeCloseTo(BRIDGE_NEAR_BRINK_SOFT_STOP_Z, 2);

    // Releasing forward resets the brink hold cleanly
    stepLiveTicks(sim, COLLIDERS, LIVE, { forward: 0, right: 0, turn: 0, run: false }, 5);
    expect(sim.state.danger.setBackCount).toBe(0);

    // A deliberate sustained forward push past BRIDGE_BRINK_SOFT_STOP_TICKS still steps off into sb_bridge_fall
    stepLiveTicks(
      sim,
      COLLIDERS,
      LIVE,
      { forward: 1, right: 0, turn: 0, run: false },
      BRIDGE_BRINK_SOFT_STOP_TICKS + 10,
    );
    expect(sim.state.danger.setBackCount).toBe(1);
    expect(sim.state.danger.lastSetBack?.id).toBe('sb_bridge_fall');
  });

  it('2. Standing at (0, -55.95) and pressing E on Light oil basin causes 0 bridge_fall setbacks while standing still or briefly nudging forward', () => {
    const sim = makeNearLedgeSim(-0.1, -55.95);
    const res = interactLive(sim, LIVE);
    expect(res.action).toBe('light_bridge_oil');
    expect(sim.state.mechanisms.bridgeOilBasinLit).toBe(true);

    // Stand still for 60 ticks (1.0 s) right after pressing E
    stepLiveTicks(sim, COLLIDERS, LIVE, { forward: 0, right: 0, turn: 0, run: false }, 60);
    expect(sim.state.danger.setBackCount).toBe(0);

    // Even a brief accidental forward tap (20 ticks) after pressing E is caught by the brink soft stop
    stepLiveTicks(sim, COLLIDERS, LIVE, { forward: 1, right: 0, turn: 0, run: false }, 20);
    expect(sim.state.danger.setBackCount).toBe(0);
    expect(sim.state.walker.z).toBeGreaterThanOrEqual(BRIDGE_NEAR_BRINK_SOFT_STOP_Z - 0.08);
  });

  it('3. Pulling the chain shows the lowering cue and keeps the brink soft stop active until the bridge is level, then switches to the crossing cue', () => {
    const sim = makeNearLedgeSim(0.2, -55.4);
    const pull = interactLive(sim, LIVE);
    expect(pull.action).toBe('pull_bridge_chain');
    expect(sim.state.mechanisms.bridgeChainPulled).toBe(true);

    // Mid-swing (bridgeSwingProgress < 0.99): lowering cue shown and brink soft stop still catches running forward
    stepLiveTicks(sim, COLLIDERS, LIVE, { forward: 0, right: 0, turn: 0, run: false }, 60);
    expect(sim.state.mechanisms.bridgeSwingProgress).toBeLessThan(0.99);
    const midPrompts = liveInteractionPrompts(sim.state, LIVE.eyeHeightM, false);
    expect(midPrompts.some((p) => p.text === BRIDGE_LOWERING_CUE_TEXT)).toBe(true);
    expect(BRIDGE_LOWERING_CUE_TEXT).not.toMatch(/\b[EQK]\s*:/);

    stepLiveTicks(sim, COLLIDERS, LIVE, { forward: 1, right: 0, turn: 0, run: true }, 24);
    expect(sim.state.danger.setBackCount).toBe(0);

    // Finish the 6 s swing: crossing cue replaces lowering cue and player walks freely onto the span
    stepLiveTicks(sim, COLLIDERS, LIVE, { forward: 0, right: 0, turn: 0, run: false }, 310);
    expect(sim.state.mechanisms.bridgeSwingProgress).toBe(1);
    const readyPrompts = liveInteractionPrompts(sim.state, LIVE.eyeHeightM, false);
    expect(readyPrompts.some((p) => p.text === BRIDGE_CROSSING_CUE_TEXT)).toBe(true);
  });
});
