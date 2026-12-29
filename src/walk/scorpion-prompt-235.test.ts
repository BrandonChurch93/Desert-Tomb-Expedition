import { describe, expect, it } from 'vitest';
import showcaseConfig from '../../config/showcase.json';
import { WalkSimulation } from './simulation';
import {
  LIVE_REACH_AS_BUILT,
  SCORPION_CONTROLLER_BELT_TEXT,
  SCORPION_CONTROLLER_GET_PRYBAR_TEXT,
  SCORPION_CONTROLLER_STRIKE_TEXT,
  SCORPION_CONTROLLER_TORCH_SWITCH_TEXT,
  SCORPION_DESKTOP_EMPTY_SWITCH_TEXT,
  SCORPION_DESKTOP_OTHER_SWITCH_TEXT,
  SCORPION_DESKTOP_STRIKE_TEXT,
  SCORPION_DESKTOP_TORCH_SWITCH_TEXT,
  SCORPION_HAND_BELT_TEXT,
  SCORPION_HAND_GET_PRYBAR_TEXT,
  SCORPION_HAND_STRIKE_TEXT,
  SCORPION_HAND_TORCH_SWITCH_TEXT,
  formatSessionInteractionPrompt,
  liveInteractionPrompts,
} from './live-step';

const KEY_OR_MOUSE_RE = /\b([EQKRF]\s*:|WASD|Arrows?|Shift|Space|Mouse|click|Hold R)\b/i;
const HAND_ONLY_RE = /\b(Open one hand|Pinch)\b/i;
const CONTROLLER_ONLY_RE = /\b(Release one grip|Squeeze|trigger)\b/i;

function makeReachScorpionSim(distM = 2.8): WalkSimulation {
  const sim = new WalkSimulation(showcaseConfig.seed);
  const s = sim.state;
  s.areaId = '7';
  s.walker.x = 0;
  s.walker.y = -3.5;
  s.walker.z = -96.0;
  s.walker.yaw = 0;
  s.mechanisms.scorpionEmerged = true;
  s.mechanisms.scorpionDefeated = false;
  s.mechanisms.escapeActive = false;
  s.mechanisms.scorpionPosition = [0, -2.9, -96.0 - distM];
  return sim;
}

function promptTexts(
  sim: WalkSimulation,
  mode: 'desktop' | 'controller' | 'hand',
): string[] {
  const inSession = mode !== 'desktop';
  const kind = mode === 'hand' ? 'hand' : 'controller';
  return liveInteractionPrompts(sim.state, 1.65, inSession, LIVE_REACH_AS_BUILT)
    .map((m) => formatSessionInteractionPrompt(m, inSession, kind).text);
}

describe('Order 235: Gallery scorpion prompts for desktop, controllers, and tracked hands', () => {
  it('shows tool-aware strike and switch prompts on desktop across full 4.2 m reach', () => {
    // 1. Lit torch in hand, no pry bar carried -> tells player torch only wards it and to switch to pry bar (E)
    const simTorchOnly = makeReachScorpionSim(3.8);
    simTorchOnly.state.tools.inventory.torch.location = 'other_hand';
    simTorchOnly.state.tools.inventory.torch.lit = true;
    simTorchOnly.state.tools.inventory.prybar.location = 'ground';
    expect(promptTexts(simTorchOnly, 'desktop')).toContain(SCORPION_DESKTOP_TORCH_SWITCH_TEXT);

    // 2. Non-damaging tool (brush) in hand, no pry bar -> tells player to switch to pry bar (E)
    const simBrush = makeReachScorpionSim(3.2);
    simBrush.state.tools.inventory.brush.location = 'main_hand';
    simBrush.state.tools.inventory.prybar.location = 'ground';
    expect(promptTexts(simBrush, 'desktop')).toContain(SCORPION_DESKTOP_OTHER_SWITCH_TEXT);

    // 3. Empty hands, no pry bar -> tells player to get pry bar (E)
    const simEmpty = makeReachScorpionSim(3.2);
    simEmpty.state.tools.inventory.prybar.location = 'ground';
    expect(promptTexts(simEmpty, 'desktop')).toContain(SCORPION_DESKTOP_EMPTY_SWITCH_TEXT);

    // 4. Pry bar on belt with lit torch in hand -> E strikes with pry bar
    const simBelt = makeReachScorpionSim(3.8);
    simBelt.state.tools.inventory.torch.location = 'other_hand';
    simBelt.state.tools.inventory.torch.lit = true;
    simBelt.state.tools.inventory.prybar.location = 'rides_at';
    expect(promptTexts(simBelt, 'desktop')).toContain(SCORPION_DESKTOP_STRIKE_TEXT);

    // 5. Pry bar in hand with lit torch in other hand -> E strikes with pry bar
    const simInHand = makeReachScorpionSim(3.8);
    simInHand.state.tools.inventory.torch.location = 'other_hand';
    simInHand.state.tools.inventory.torch.lit = true;
    simInHand.state.tools.inventory.prybar.location = 'main_hand';
    expect(promptTexts(simInHand, 'desktop')).toContain(SCORPION_DESKTOP_STRIKE_TEXT);
  });

  it('uses controller-specific wording with zero desktop keys or tracked-hand verbs', () => {
    const cases: Array<{ setup: (sim: WalkSimulation) => void; expected: string }> = [
      {
        setup: (sim) => {
          sim.state.tools.inventory.torch.location = 'other_hand';
          sim.state.tools.inventory.torch.lit = true;
          sim.state.tools.inventory.prybar.location = 'main_hand';
        },
        expected: SCORPION_CONTROLLER_STRIKE_TEXT,
      },
      {
        setup: (sim) => {
          sim.state.tools.inventory.torch.location = 'other_hand';
          sim.state.tools.inventory.torch.lit = true;
          sim.state.tools.inventory.prybar.location = 'rides_at';
        },
        expected: SCORPION_CONTROLLER_BELT_TEXT,
      },
      {
        setup: (sim) => {
          sim.state.tools.inventory.torch.location = 'other_hand';
          sim.state.tools.inventory.torch.lit = true;
          sim.state.tools.inventory.prybar.location = 'ground';
        },
        expected: SCORPION_CONTROLLER_TORCH_SWITCH_TEXT,
      },
      {
        setup: (sim) => {
          sim.state.tools.inventory.prybar.location = 'ground';
        },
        expected: SCORPION_CONTROLLER_GET_PRYBAR_TEXT,
      },
    ];

    for (const c of cases) {
      const sim = makeReachScorpionSim(2.9);
      c.setup(sim);
      const texts = promptTexts(sim, 'controller');
      expect(texts).toContain(c.expected);
      expect(c.expected).not.toMatch(KEY_OR_MOUSE_RE);
      expect(c.expected).not.toMatch(HAND_ONLY_RE);
    }
  });

  it('uses tracked-hands-specific wording with zero desktop keys or controller verbs', () => {
    const cases: Array<{ setup: (sim: WalkSimulation) => void; expected: string }> = [
      {
        setup: (sim) => {
          sim.state.tools.inventory.torch.location = 'other_hand';
          sim.state.tools.inventory.torch.lit = true;
          sim.state.tools.inventory.prybar.location = 'main_hand';
        },
        expected: SCORPION_HAND_STRIKE_TEXT,
      },
      {
        setup: (sim) => {
          sim.state.tools.inventory.torch.location = 'other_hand';
          sim.state.tools.inventory.torch.lit = true;
          sim.state.tools.inventory.prybar.location = 'rides_at';
        },
        expected: SCORPION_HAND_BELT_TEXT,
      },
      {
        setup: (sim) => {
          sim.state.tools.inventory.torch.location = 'other_hand';
          sim.state.tools.inventory.torch.lit = true;
          sim.state.tools.inventory.prybar.location = 'ground';
        },
        expected: SCORPION_HAND_TORCH_SWITCH_TEXT,
      },
      {
        setup: (sim) => {
          sim.state.tools.inventory.prybar.location = 'ground';
        },
        expected: SCORPION_HAND_GET_PRYBAR_TEXT,
      },
    ];

    for (const c of cases) {
      const sim = makeReachScorpionSim(2.9);
      c.setup(sim);
      const texts = promptTexts(sim, 'hand');
      expect(texts).toContain(c.expected);
      expect(c.expected).not.toMatch(KEY_OR_MOUSE_RE);
      expect(c.expected).not.toMatch(CONTROLLER_ONLY_RE);
    }
  });
});
