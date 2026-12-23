/**
 * Ruling 538sx / Job 494ui:
 * While the Door 4 hold cue ("Stone door grinding — stand clear") is shown, no second
 * ordinary prompt is drawn across desktop, controllers, and tracked hands, and the earlier
 * prompt returns once the hold cue clears.
 * Also checks Item 3: "Slabs lifting — wait a moment" can coexist with Door 4 hold at
 * z = -69.6 (2.06 m from the gear recess) while slabs are lifting, and is spared.
 */
import { describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import type * as THREE from 'three';
import { BlockoutScene } from '../../scenes/blockout';
import { WalkSimulation } from '../../walk/simulation';
import {
  formatSessionInteractionPrompt,
  formatSessionPickupMessage,
  interactLive,
  liveInteractionPrompts,
  liveNumbers,
  sessionPickupPrompts,
} from '../../walk/live-step';
import type { WorldMessagePlacement } from '../../hands/tools';

const showcaseConfig = JSON.parse(
  readFileSync(new URL('../../../config/showcase.json', import.meta.url), 'utf8'),
);
const nums = liveNumbers(showcaseConfig);

type Way = {
  name: 'desktop' | 'controllers' | 'tracked_hands';
  inSession: boolean;
  inputKind: 'controller' | 'hand';
  expectedKeyPrompt: string;
};

const WAYS: readonly Way[] = [
  { name: 'desktop', inSession: false, inputKind: 'controller', expectedKeyPrompt: 'E: Take the tomb key' },
  { name: 'controllers', inSession: true, inputKind: 'controller', expectedKeyPrompt: 'Squeeze to take the tomb key.' },
  { name: 'tracked_hands', inSession: true, inputKind: 'hand', expectedKeyPrompt: 'Pinch to take the tomb key.' },
];

type InternalScene = {
  deferredGroups: Map<string, { status: { ready: boolean; readyAtMs: number | null } }>;
  triggerGroupById: (id: string, z: number | null) => Promise<void>;
  activeDoorHold: { spec: { id: string }; elapsedMs: number } | null;
  doorHoldCueSprite: THREE.Sprite | null;
  messageSprites: Map<string, THREE.Sprite>;
  messagesGroup: THREE.Group;
  keyroomUnit: {
    setCeilingHeight: (y: number) => void;
    setDoorDrop: (entry: number, exit: number) => void;
    setKeyTaken: (taken: boolean) => void;
    setTorchesLit: (lit: boolean) => void;
    update: (t: number) => void;
    dispose: () => void;
  } | null;
};

function buildMessagesLikeEngine(sim: WalkSimulation, way: Way): WorldMessagePlacement[] {
  const s = sim.state;
  const eye = nums.eyeHeightM;
  return [
    ...s.tools.activeMessages.map((msg) => formatSessionPickupMessage(msg, way.inSession, way.inputKind)),
    ...s.tools.doorSealMessages.map((msg) => formatSessionPickupMessage(msg, way.inSession, way.inputKind)),
    ...liveInteractionPrompts(s, eye, way.inSession).map((msg) =>
      formatSessionInteractionPrompt(msg, way.inSession, way.inputKind),
    ),
    ...sessionPickupPrompts(s, eye, way.inSession).map((msg) =>
      formatSessionPickupMessage(msg, way.inSession, way.inputKind),
    ),
  ];
}

function visiblePromptTexts(internal: InternalScene): string[] {
  const out: string[] = [];
  if (internal.doorHoldCueSprite?.visible) {
    out.push('Stone door grinding — stand clear');
  }
  for (const [key, sprite] of internal.messageSprites.entries()) {
    if (sprite.visible) {
      const parts = key.split('|');
      out.push(parts[2] ?? key);
    }
  }
  return out;
}

function makeSceneWithDoor4Unready(): { scene: BlockoutScene; internal: InternalScene } {
  const scene = new BlockoutScene(showcaseConfig.seed, 'rough', true);
  const internal = scene as unknown as InternalScene;
  internal.triggerGroupById = () => Promise.resolve();
  internal.keyroomUnit = {
    setCeilingHeight: vi.fn(),
    setDoorDrop: vi.fn(),
    setKeyTaken: vi.fn(),
    setTorchesLit: vi.fn(),
    update: vi.fn(),
    dispose: vi.fn(),
  };
  internal.deferredGroups.get('gallery_hall')!.status.ready = true;
  internal.deferredGroups.get('gallery_kings_near')!.status.ready = true;
  internal.deferredGroups.get('gallery_scorpion')!.status.ready = true;
  internal.deferredGroups.get('gallery_kings_far')!.status.ready = false;
  return { scene, internal };
}

describe('Ruling 538sx / Job 494ui — Door 4 hold cue outranks ordinary prompts', () => {
  for (const way of WAYS) {
    it(`${way.name}: draws only the Door 4 hold cue while held, and restores the earlier prompt once released`, () => {
      const { scene, internal } = makeSceneWithDoor4Unready();
      try {
        const sim = new WalkSimulation(showcaseConfig.seed);
        sim.state.areaId = '6';
        sim.state.walker.x = 0;
        sim.state.walker.y = -3.5;
        sim.state.walker.z = -69.6;
        sim.state.tools.inventory.key.location = 'pedestal';
        sim.state.mechanisms.keyTaken = false;
        sim.state.mechanisms.keyRoomWallTorchesLit = [true, true];

        // 1. Before Door 4 hold: only the pedestal key prompt is visible
        const msgs = buildMessagesLikeEngine(sim, way);
        scene.syncFromWalkState(sim.state, msgs);
        expect(visiblePromptTexts(internal)).toEqual([way.expectedKeyPrompt]);

        // 2. Engage Door 4 hold (elapsed >= 300 ms): ONLY the hold cue is drawn (count = 1)
        const heldZ = scene.clampWalkerZForDoorHolds(-69.3, -69.9, 350);
        expect(heldZ).toBe(-69.6);
        expect(internal.doorHoldCueSprite?.visible).toBe(true);
        scene.syncFromWalkState(sim.state, msgs);
        expect(visiblePromptTexts(internal)).toEqual(['Stone door grinding — stand clear']);

        // 3. Release Door 4 hold: hold cue hides and the earlier key prompt returns
        internal.deferredGroups.get('gallery_kings_far')!.status.ready = true;
        const releasedZ = scene.clampWalkerZForDoorHolds(-69.6, -69.9, 16.67);
        expect(releasedZ).toBe(-69.9);
        expect(internal.doorHoldCueSprite?.visible).toBe(false);
        scene.syncFromWalkState(sim.state, msgs);
        expect(visiblePromptTexts(internal)).toEqual([way.expectedKeyPrompt]);
      } finally {
        scene.dispose();
      }
    });
  }

  it('Item 3: spares "Slabs lifting — wait a moment" if up at the same time as Door 4 hold, while hiding ordinary prompts', () => {
    const { scene, internal } = makeSceneWithDoor4Unready();
    try {
      const sim = new WalkSimulation(showcaseConfig.seed);
      sim.state.areaId = '6';
      sim.state.walker.x = -1.2;
      sim.state.walker.y = -3.5;
      sim.state.walker.z = -68.8;
      sim.state.mechanisms.keyTaken = true;
      sim.state.mechanisms.keyRoomTrapActive = true;
      sim.state.mechanisms.keyRoomDoorsDropped = true;
      sim.state.mechanisms.keyRoomDoorDropProgress = 1;
      sim.state.tools.inventory.key.location = 'rides_at';
      sim.state.tools.inventory.prybar.location = 'main_hand';
      sim.state.tools.inventory.torch.location = 'other_hand';
      sim.state.tools.inventory.torch.lit = true;

      // Jam gears, then press during lift to raise "Slabs lifting — wait a moment"
      expect(interactLive(sim, nums).action).toBe('jam_gears');
      sim.state.mechanisms.keyRoomDoorDropProgress = 0.6;
      expect(interactLive(sim, nums).action).toBe('pull_prybar_wait');

      // Walk to Door 4 (0, -69.6) — still within 2.5 m (2.06 m) of gear recess while slabs lift
      sim.state.walker.x = 0;
      sim.state.walker.z = -69.6;
      const heldZ = scene.clampWalkerZForDoorHolds(-69.3, -69.9, 350);
      expect(heldZ).toBe(-69.6);
      expect(internal.doorHoldCueSprite?.visible).toBe(true);

      const msgs = buildMessagesLikeEngine(sim, WAYS[1]);
      scene.syncFromWalkState(sim.state, msgs);
      const shown = visiblePromptTexts(internal);
      expect(shown).toContain('Stone door grinding — stand clear');
      expect(shown).toContain('Slabs lifting — wait a moment');
      expect(shown).not.toContain('Light wall torch');
      expect(shown).not.toContain('Squeeze to take the tomb key.');
    } finally {
      scene.dispose();
    }
  });
});
