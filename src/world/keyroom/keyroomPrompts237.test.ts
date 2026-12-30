import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BlockoutScene } from '../../scenes/blockout';
import { WalkSimulation } from '../../walk/simulation';
import {
  formatSessionInteractionPrompt,
  formatSessionPickupMessage,
  interactLive,
  KEYROOM_TAKE_PRYBAR_CONTROLLER_TEXT,
  KEYROOM_TAKE_PRYBAR_DESKTOP_TEXT,
  KEYROOM_TAKE_PRYBAR_HAND_TEXT,
  liveInteractionPrompts,
  liveNumbers,
  sessionPickupPrompts,
} from '../../walk/live-step';
type WorldMessagePlacement = ReturnType<typeof liveInteractionPrompts>[number];

const config = JSON.parse(readFileSync(new URL('../../../config/showcase.json', import.meta.url), 'utf8'));
const nums = liveNumbers(config);
const TAKE_PROMPT_REACH_M = 2.5;

/** Mirrors `BlockoutScene.syncWorldMessages` winner selection for `take` prompts. */
function pickDisplayedTakePrompt(messages: readonly WorldMessagePlacement[]): WorldMessagePlacement | null {
  let best: WorldMessagePlacement | null = null;
  let bestDist = Infinity;
  for (const msg of messages) {
    if (msg.walkerDistanceM === undefined) return msg;
    if (msg.walkerDistanceM <= TAKE_PROMPT_REACH_M && msg.walkerDistanceM < bestDist) {
      bestDist = msg.walkerDistanceM;
      best = msg;
    }
  }
  return best;
}

describe('Order 237: Key Room pedestal key prompt priority and post-jam pry bar wording', () => {
  it('1. Desktop near the Key Room pedestal: "E: Take the tomb key" beats "Q: Stand torch in holder" from normal reach', () => {
    const sim = new WalkSimulation();
    const s = sim.state;
    s.areaId = '6';
    s.walker.y = -3.5;
    s.walker.yaw = 0;
    s.tools.inventory.torch.location = 'main_hand';
    s.tools.inventory.torch.lit = true;
    s.tools.inventory.key.location = 'pedestal';
    s.mechanisms.keyTaken = false;
    s.mechanisms.keyRoomTrapActive = false;
    s.mechanisms.keyRoomWallTorchesLit = [true, true];

    // Test normal-reach spots in front of the pedestal where the torch holder is also in desktop reach.
    const overlapSpots: Array<[number, number]> = [
      [0, -66.2],
      [0.2, -66.5],
      [0.5, -66.8],
    ];
    for (const [x, z] of overlapSpots) {
      s.walker.x = x;
      s.walker.z = z;
      const prompts = liveInteractionPrompts(s, nums.eyeHeightM, false, nums);
      expect(prompts.some((p) => p.text === 'Q: Stand torch in holder'), `holder should be in reach at (${x}, ${z})`).toBe(true);
      expect(prompts.some((p) => p.text === 'E: Take the tomb key')).toBe(true);
      const shown = pickDisplayedTakePrompt(prompts);
      expect(shown?.text, `at (${x}, ${z}) key prompt must beat holder prompt`).toBe('E: Take the tomb key');
    }
  });

  it('1b. Controllers and tracked hands near the pedestal show Squeeze / Pinch to take the tomb key without Q: holder masking', () => {
    const sim = new WalkSimulation();
    const s = sim.state;
    s.areaId = '6';
    s.walker.x = -0.3;
    s.walker.y = -3.5;
    s.walker.z = -66.8;
    s.tools.inventory.torch.location = 'main_hand';
    s.tools.inventory.torch.lit = true;
    s.tools.inventory.key.location = 'pedestal';

    const ctrlMsgs = [
      ...liveInteractionPrompts(s, nums.eyeHeightM, true, nums).map((m) =>
        formatSessionInteractionPrompt(m, true, 'controller'),
      ),
      ...sessionPickupPrompts(s, nums.eyeHeightM, true).map((m) =>
        formatSessionPickupMessage(m, true, 'controller'),
      ),
    ];
    expect(pickDisplayedTakePrompt(ctrlMsgs)?.text).toBe('Squeeze to take the tomb key.');

    const handMsgs = [
      ...liveInteractionPrompts(s, nums.eyeHeightM, true, nums).map((m) =>
        formatSessionInteractionPrompt(m, true, 'hand'),
      ),
      ...sessionPickupPrompts(s, nums.eyeHeightM, true).map((m) =>
        formatSessionPickupMessage(m, true, 'hand'),
      ),
    ];
    expect(pickDisplayedTakePrompt(handMsgs)?.text).toBe('Pinch to take the tomb key.');
  });

  it('2. Post-jam pry bar prompt clearly says doors stay open in desktop, controllers, and tracked hands, and beats Q: holder on desktop', () => {
    const sim = new WalkSimulation();
    const s = sim.state;
    s.areaId = '6';
    s.walker.x = -1.2;
    s.walker.y = -3.5;
    s.walker.z = -68.4;
    s.tools.inventory.torch.location = 'other_hand';
    s.tools.inventory.torch.lit = true;
    s.tools.inventory.prybar.location = 'gear_recess';
    s.tools.inventory.key.location = 'rides_at';
    s.mechanisms.keyTaken = true;
    s.mechanisms.keyRoomTrapActive = false;
    s.mechanisms.keyRoomGearsJammed = true;
    s.mechanisms.keyRoomDoorsLockedOpen = true;
    s.mechanisms.keyRoomDoorDropProgress = 0;

    // Desktop: wins over Q: Stand torch in holder
    const desktopMsgs = liveInteractionPrompts(s, nums.eyeHeightM, false, nums);
    expect(pickDisplayedTakePrompt(desktopMsgs)?.text).toBe(KEYROOM_TAKE_PRYBAR_DESKTOP_TEXT);

    // Controllers: names Squeeze, no desktop key prefix
    const ctrlMsgs = liveInteractionPrompts(s, nums.eyeHeightM, true, nums).map((m) =>
      formatSessionInteractionPrompt(m, true, 'controller'),
    );
    expect(pickDisplayedTakePrompt(ctrlMsgs)?.text).toBe(KEYROOM_TAKE_PRYBAR_CONTROLLER_TEXT);
    expect(KEYROOM_TAKE_PRYBAR_CONTROLLER_TEXT).not.toMatch(/^[EQ]:\s/);

    // Tracked hands: names Pinch, no desktop key prefix
    const handMsgs = liveInteractionPrompts(s, nums.eyeHeightM, true, nums).map((m) =>
      formatSessionInteractionPrompt(m, true, 'hand'),
    );
    expect(pickDisplayedTakePrompt(handMsgs)?.text).toBe(KEYROOM_TAKE_PRYBAR_HAND_TEXT);
    expect(KEYROOM_TAKE_PRYBAR_HAND_TEXT).not.toMatch(/^[EQ]:\s/);

    // Taking the pry bar back keeps doors permanently locked open and never re-triggers the trap
    const res = interactLive(sim, nums);
    expect(res.action).toBe('pull_prybar_from_gears');
    for (let i = 0; i < 60; i++) sim.stepOneTick();
    expect(s.mechanisms.keyRoomDoorsLockedOpen).toBe(true);
    expect(s.mechanisms.keyRoomTrapActive).toBe(false);
    expect(s.mechanisms.keyRoomDoorDropProgress).toBe(0);
    expect(s.tools.inventory.prybar.location).toBe('main_hand');
  });

  it('3. Room-wide "Jam gears with pry bar" prompt draws from anywhere in the Key Room (> 2.5 m) on desktop and in headset', () => {
    const sim = new WalkSimulation();
    const s = sim.state;
    s.areaId = '6';
    s.walker.y = -3.5;
    s.tools.inventory.prybar.location = 'main_hand';
    s.tools.inventory.torch.location = 'rides_at';
    s.tools.inventory.key.location = 'rides_at';
    s.mechanisms.keyTaken = true;
    s.mechanisms.keyRoomTrapActive = true;
    s.mechanisms.keyRoomGearsJammed = false;

    const scene = new BlockoutScene(1922, 'rough');
    try {
      const sync = (scene as unknown as { syncWorldMessages: (m: readonly WorldMessagePlacement[]) => void })
        .syncWorldMessages.bind(scene);

      // Far walkable Key Room spots (> 2.5 m and > 3.5 m from gear recess [-1.9, -68.8])
      const farSpots: Array<[number, number]> = [
        [1.5, -67.5], // 3.64 m
        [2.8, -65.8], // 5.57 m (farthest corner)
        [2.8, -71.2], // 5.28 m
      ];

      for (const [x, z] of farSpots) {
        s.walker.x = x;
        s.walker.z = z;

        // Desktop
        const deskMsgs = liveInteractionPrompts(s, nums.eyeHeightM, false, nums);
        const deskJam = deskMsgs.find((m) => m.text === 'E: Jam gears with pry bar');
        expect(deskJam, `desktop jam prompt at (${x}, ${z})`).toBeDefined();
        expect(deskJam!.maxDisplayDistanceM).toBe(6.5);
        sync(deskMsgs);
        expect(scene.messagesGroup.children.filter((c) => c.visible).length).toBe(1);

        // Headset (controllers & tracked hands)
        const xrMsgs = liveInteractionPrompts(s, nums.eyeHeightM, true, nums);
        const xrJam = xrMsgs.find((m) => m.text === 'Jam gears with pry bar');
        expect(xrJam, `headset jam prompt at (${x}, ${z})`).toBeDefined();
        expect(xrJam!.maxDisplayDistanceM).toBe(6.5);
        sync(xrMsgs);
        expect(scene.messagesGroup.children.filter((c) => c.visible).length).toBe(1);
      }

      // Ordinary 'take' prompt without maxDisplayDistanceM beyond 2.5 m stays hidden
      const farOrdinary: WorldMessagePlacement = {
        ...liveInteractionPrompts(s, nums.eyeHeightM, true, nums)[0],
        text: 'Ordinary prompt',
        walkerDistanceM: 3.0,
        maxDisplayDistanceM: undefined,
      };
      sync([farOrdinary]);
      expect(scene.messagesGroup.children.filter((c) => c.visible).length).toBe(0);
    } finally {
      scene.dispose();
    }
  });
});
