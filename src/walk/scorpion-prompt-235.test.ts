import { describe, expect, it } from 'vitest';
import showcaseConfig from '../../config/showcase.json';
import { WalkSimulation } from './simulation';
import {
  KEYROOM_LEAVE_PRYBAR_REMINDER_TEXT,
  LIVE_REACH_AS_BUILT,
  SCORPION_APPROACH_STRIKE_TEXT,
  SCORPION_CONTROLLER_BELT_TEXT,
  SCORPION_CONTROLLER_STRIKE_TEXT,
  SCORPION_DESKTOP_STRIKE_TEXT,
  SCORPION_HAND_BELT_TEXT,
  SCORPION_HAND_STRIKE_TEXT,
  SCORPION_PRYBAR_DROPPED_TEXT,
  SCORPION_PRYBAR_IN_CAMP_TEXT,
  SCORPION_PRYBAR_IN_GEARS_TEXT,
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

describe('Order 235 + Order 291: Gallery scorpion prompts for desktop, controllers, and tracked hands', () => {
  it('shows honest missing-prybar location lines, full 5.2 m desktop strike reach, and middle-range lead-in', () => {
    // 1. Pry bar left in Key Room gears -> tells player to go back and take it (never "switch to pry bar (E)")
    const simGears = makeReachScorpionSim(3.8);
    simGears.state.tools.inventory.torch.location = 'other_hand';
    simGears.state.tools.inventory.torch.lit = true;
    simGears.state.tools.inventory.prybar.location = 'gear_recess';
    const gearTexts = promptTexts(simGears, 'desktop');
    expect(gearTexts).toContain(SCORPION_PRYBAR_IN_GEARS_TEXT);
    expect(gearTexts.some((t) => /switch to pry bar/i.test(t))).toBe(false);

    // 2. Pry bar dropped on ground -> tells player to go back and pick it up (never "switch to pry bar (E)")
    const simDropped = makeReachScorpionSim(3.2);
    simDropped.state.tools.inventory.brush.location = 'main_hand';
    simDropped.state.tools.inventory.prybar.location = 'ground';
    expect(promptTexts(simDropped, 'desktop')).toContain(SCORPION_PRYBAR_DROPPED_TEXT);

    // 3. Pry bar never taken from camp crate -> tells player where it is
    const simCamp = makeReachScorpionSim(3.2);
    simCamp.state.tools.inventory.prybar.location = 'camp_crate';
    expect(promptTexts(simCamp, 'desktop')).toContain(SCORPION_PRYBAR_IN_CAMP_TEXT);

    // 4. Pry bar on belt or in hand at normal standing distance (4.8 m) -> E strikes with pry bar
    const simBelt = makeReachScorpionSim(4.8);
    simBelt.state.tools.inventory.torch.location = 'other_hand';
    simBelt.state.tools.inventory.torch.lit = true;
    simBelt.state.tools.inventory.prybar.location = 'rides_at';
    expect(promptTexts(simBelt, 'desktop')).toContain(SCORPION_DESKTOP_STRIKE_TEXT);

    const simInHand = makeReachScorpionSim(4.8);
    simInHand.state.tools.inventory.torch.location = 'other_hand';
    simInHand.state.tools.inventory.torch.lit = true;
    simInHand.state.tools.inventory.prybar.location = 'main_hand';
    expect(promptTexts(simInHand, 'desktop')).toContain(SCORPION_DESKTOP_STRIKE_TEXT);

    // 5. Middle range (6.5 m) with pry bar in hand -> shows lead-in line ("Move closer and strike with the pry bar")
    const simMid = makeReachScorpionSim(6.5);
    simMid.state.tools.inventory.prybar.location = 'main_hand';
    const midTexts = promptTexts(simMid, 'desktop');
    expect(midTexts).toContain(SCORPION_APPROACH_STRIKE_TEXT);
    expect(midTexts).not.toContain(SCORPION_DESKTOP_STRIKE_TEXT);

    // 6. Leaving Key Room with pry bar still in the gears -> short reminder
    const simLeave = new WalkSimulation(showcaseConfig.seed);
    simLeave.state.areaId = '6';
    simLeave.state.walker.x = 0;
    simLeave.state.walker.y = -3.5;
    simLeave.state.walker.z = -72.5;
    simLeave.state.walker.yaw = 0;
    simLeave.state.mechanisms.keyRoomGearsJammed = true;
    simLeave.state.mechanisms.keyRoomDoorsLockedOpen = true;
    simLeave.state.mechanisms.keyRoomDoorDropProgress = 0;
    simLeave.state.tools.inventory.prybar.location = 'gear_recess';
    expect(promptTexts(simLeave, 'desktop')).toContain(KEYROOM_LEAVE_PRYBAR_REMINDER_TEXT);
    expect(promptTexts(simLeave, 'controller')).toContain(KEYROOM_LEAVE_PRYBAR_REMINDER_TEXT);
    expect(promptTexts(simLeave, 'hand')).toContain(KEYROOM_LEAVE_PRYBAR_REMINDER_TEXT);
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
          sim.state.tools.inventory.prybar.location = 'gear_recess';
        },
        expected: SCORPION_PRYBAR_IN_GEARS_TEXT,
      },
      {
        setup: (sim) => {
          sim.state.tools.inventory.prybar.location = 'ground';
        },
        expected: SCORPION_PRYBAR_DROPPED_TEXT,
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
          sim.state.tools.inventory.prybar.location = 'gear_recess';
        },
        expected: SCORPION_PRYBAR_IN_GEARS_TEXT,
      },
      {
        setup: (sim) => {
          sim.state.tools.inventory.prybar.location = 'ground';
        },
        expected: SCORPION_PRYBAR_DROPPED_TEXT,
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
