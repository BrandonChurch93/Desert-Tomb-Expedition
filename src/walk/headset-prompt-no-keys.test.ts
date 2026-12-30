import { describe, expect, it } from 'vitest';
import { WalkSimulation } from './simulation';
import {
  formatSessionInteractionPrompt,
  formatSessionPickupMessage,
  handBeltPrompt,
  handTurnPrompt,
  liveInteractionPrompts,
  SCORPION_TORCH_CUE_TEXT,
  sessionPickupPrompts,
  TOOL_RETURN_CUE_TEXT,
} from './live-step';
import { liveRestartPrompts } from './live-restart';
import { WALK_STATE_TABLE } from './state-table';
import { ALL_TOOL_IDS } from '../hands/tools';
import { CAMP_LAMP_TOUCH_WORDS } from '../world/camp/campLampTouchWords';

const KEY_OR_MOUSE_RE = /\b([EQKRF]\s*:|WASD|Arrows?|Shift|Space|Mouse|click|Hold R)\b/i;
const HAND_ONLY_RE = /\b(Open one hand|Pinch)\b/i;
const CONTROLLER_ONLY_RE = /\b(Release one grip|Squeeze|Pull trigger)\b/i;

function collectSessionTexts(sim: WalkSimulation, kind: 'controller' | 'hand'): string[] {
  const s = sim.state;
  return [
    ...liveInteractionPrompts(s, 1.6, true).map((m) => formatSessionInteractionPrompt(m, true, kind).text),
    ...sessionPickupPrompts(s, 1.6, true).map((m) => formatSessionPickupMessage(m, true, kind).text),
    ...liveRestartPrompts(s, 1.6, true, kind).map((m) => m.text),
  ];
}

describe('Headset session prompts never name keyboard keys or mouse', () => {
  it('strips desktop key prefixes across all liveInteractionPrompts (including Key Room gear recess) for controllers and tracked hands', () => {
    const scenarios: Array<{ label: string; setup: (sim: WalkSimulation) => void; expectSubstring?: string }> = [
      {
        label: 'Area 3 Entry Ramp brazier & dart stone',
        setup: (sim) => {
          const s = sim.state;
          s.areaId = '3';
          s.walker.x = 0; s.walker.y = -1; s.walker.z = -10.5;
          s.tools.inventory.torch.location = 'other_hand'; s.tools.inventory.torch.lit = true;
          s.tools.inventory.prybar.location = 'main_hand';
        },
      },
      {
        label: 'Area 4 Pillars trough & mirror',
        setup: (sim) => {
          const s = sim.state;
          s.areaId = '4';
          s.walker.x = 0; s.walker.y = -3.5; s.walker.z = -30;
          s.tools.inventory.torch.location = 'other_hand'; s.tools.inventory.torch.lit = true;
          s.mechanisms.pillarsOilLit = true;
        },
      },
      {
        label: 'Area 4a Treasury chest, jewel & wall',
        setup: (sim) => {
          const s = sim.state;
          s.areaId = '4a';
          s.walker.x = 8.0; s.walker.y = -3.5; s.walker.z = -41.5;
          s.tools.inventory.prybar.location = 'main_hand';
          s.tools.inventory.brush.location = 'rides_at';
        },
      },
      {
        label: 'Area 5 Blade Bridge oil basin & chain',
        setup: (sim) => {
          const s = sim.state;
          s.areaId = '5';
          s.walker.x = 0; s.walker.y = -3.5; s.walker.z = -55.3;
          s.tools.inventory.torch.location = 'other_hand'; s.tools.inventory.torch.lit = true;
        },
      },
      {
        label: 'Area 6 Key Room gear recess & pedestal key',
        setup: (sim) => {
          const s = sim.state;
          s.areaId = '6';
          s.walker.x = -1.5; s.walker.y = -3.5; s.walker.z = -68.8;
          s.mechanisms.keyRoomTrapActive = true;
          s.mechanisms.keyRoomGearsJammed = false;
          s.tools.inventory.torch.location = 'other_hand'; s.tools.inventory.torch.lit = true;
          s.tools.inventory.prybar.location = 'main_hand';
        },
        expectSubstring: 'Touch pry bar to gears',
      },
      {
        label: 'Area 6 Key Room pull pry bar free of gears',
        setup: (sim) => {
          const s = sim.state;
          s.areaId = '6';
          s.walker.x = -1.5; s.walker.y = -3.5; s.walker.z = -68.8;
          s.mechanisms.keyRoomGearsJammed = true;
          s.mechanisms.keyRoomDoorsLockedOpen = true;
          s.mechanisms.keyRoomDoorDropProgress = 0;
          s.tools.inventory.prybar.location = 'gear_recess';
        },
        expectSubstring: 'take pry bar — doors stay open',
      },
      {
        label: 'Area 7 Gallery Scorpion cue & strike',
        setup: (sim) => {
          const s = sim.state;
          s.areaId = '7';
          s.walker.x = 0; s.walker.y = -3.5; s.walker.z = -95;
          s.mechanisms.scorpionEmerged = true;
          s.mechanisms.scorpionPosition = [0, -3.5, -96.5];
          s.tools.inventory.torch.location = 'ground'; s.tools.inventory.torch.lit = true;
        },
        expectSubstring: SCORPION_TORCH_CUE_TEXT,
      },
      {
        label: 'Area 8 Burial Chamber oil, lock, lid & mask',
        setup: (sim) => {
          const s = sim.state;
          s.areaId = '8';
          s.walker.x = -0.5; s.walker.y = -3.0; s.walker.z = -108.5;
          s.mechanisms.burialOilLit = true;
          s.mechanisms.sarcophagusUnlocked = false;
          s.tools.inventory.key.location = 'rides_at';
        },
        expectSubstring: 'unlock sarcophagus',
      },
      {
        label: 'End-of-walk restart prompt',
        setup: (sim) => {
          sim.state.stateId = WALK_STATE_TABLE.endStateId;
        },
      },
      {
        label: 'End-of-walk restart prompt (both hands full)',
        setup: (sim) => {
          sim.state.stateId = WALK_STATE_TABLE.endStateId;
          sim.state.tools.inventory.torch.location = 'other_hand';
        },
      },
    ];

    for (const sc of scenarios) {
      for (const kind of ['controller', 'hand'] as const) {
        const sim = new WalkSimulation();
        sc.setup(sim);
        const texts = collectSessionTexts(sim, kind);
        if (sc.expectSubstring) {
          expect(texts.some((t) => t.includes(sc.expectSubstring!)), `${sc.label} (${kind})`).toBe(true);
        }
        for (const t of texts) {
          expect(t, `${sc.label} (${kind}) leaked key/mouse in "${t}"`).not.toMatch(KEY_OR_MOUSE_RE);
          if (kind === 'controller') {
            expect(t, `${sc.label} (${kind}) leaked tracked-hand wording in "${t}"`).not.toMatch(HAND_ONLY_RE);
          } else {
            expect(t, `${sc.label} (${kind}) leaked controller wording in "${t}"`).not.toMatch(CONTROLLER_ONLY_RE);
          }
        }
      }
    }
  });

  it('keeps static session cues (hand turn, belt, camp lamp touch, scorpion, tool return) free of key/mouse names', () => {
    const sim = new WalkSimulation();
    const texts = [
      handTurnPrompt(sim.state, 1.6).text,
      handBeltPrompt(sim.state, 1.6).text,
      CAMP_LAMP_TOUCH_WORDS,
      SCORPION_TORCH_CUE_TEXT,
      ...ALL_TOOL_IDS.map((id) => TOOL_RETURN_CUE_TEXT[id]),
    ];
    for (const t of texts) {
      expect(t).not.toMatch(KEY_OR_MOUSE_RE);
    }
  });
});
