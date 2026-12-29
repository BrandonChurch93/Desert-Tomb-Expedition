// Job 494ty (Ruling 538ss): Unit tests for Key Room prompt-selection fixes in src/walk/live-step.ts:
// 1. "Slabs lifting — wait a moment" clears when the walker leaves reach (> 2.5 m) or once the slabs finish lifting (dropProgress === 0).
// 2. Without the pry bar, "Jam gears with pry bar" remains visible so pressing triggers jam_gears_blocked and blocked-press words (matching live-expedition-actions.test.ts).
// 3. Headset sessions (controllers and tracked hands) never show desktop key prefixes ("E:", "Q:") on any Key Room prompt.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { WalkSimulation } from '../../walk/simulation';
import {
  formatSessionPickupMessage,
  interactLive,
  liveInteractionPrompts,
  liveNumbers,
  sessionPickupPrompts,
  stepLiveTicks,
} from '../../walk/live-step';
import { buildLayoutColliders } from '../../scenes/colliders';

const config = JSON.parse(readFileSync(new URL('../../../config/showcase.json', import.meta.url), 'utf8'));
const nums = liveNumbers(config);
const colliders = buildLayoutColliders();
const IDLE = { forward: 0, right: 0, turn: 0, run: false };

function setupTrappedKeyRoom(prybarLocation: 'main_hand' | 'rides_at' | 'ground' | 'camp_crate') {
  const sim = new WalkSimulation(config.seed);
  const s = sim.state;
  s.areaId = '6';
  s.walker.x = -1.2;
  s.walker.y = -3.5;
  s.walker.z = -68.8;
  s.walker.eyeY = -3.5 + nums.eyeHeightM;
  s.mechanisms.keyTaken = true;
  s.mechanisms.keyRoomTrapActive = true;
  s.mechanisms.keyRoomDoorsDropped = true;
  s.mechanisms.keyRoomDoorDropProgress = 1;
  s.mechanisms.keyRoomGearsJammed = false;
  s.mechanisms.keyRoomDoorsLockedOpen = false;
  s.mechanisms.keyRoomWallTorchesLit = [true, true];
  s.tools.inventory.key.location = 'rides_at';
  s.tools.inventory.key.everPickedUp = true;
  s.tools.inventory.torch.location = 'other_hand';
  s.tools.inventory.torch.lit = true;
  s.tools.inventory.torch.everPickedUp = true;
  s.tools.inventory.prybar.location = prybarLocation;
  s.tools.inventory.prybar.everPickedUp = prybarLocation !== 'camp_crate';
  if (prybarLocation === 'ground') {
    s.tools.positions.prybar = [1.5, -3.42, -66.5];
  }
  return sim;
}

describe('Job 494ty (Ruling 538ss) — Key Room prompt audit fixes', () => {
  it('keeps "Jam gears with pry bar" available without the pry bar so pressing reports jam_gears_blocked with missing-tool words', () => {
    for (const loc of ['ground', 'camp_crate'] as const) {
      const sim = setupTrappedKeyRoom(loc);
      const desktopPrompts = liveInteractionPrompts(sim.state, nums.eyeHeightM, false).map((m) => m.text);
      const headsetPrompts = liveInteractionPrompts(sim.state, nums.eyeHeightM, true).map((m) => m.text);
      expect(desktopPrompts).toContain('E: Jam gears with pry bar');
      expect(headsetPrompts).toContain('Jam gears with pry bar');
      expect(interactLive(sim, nums).action).toBe('jam_gears_blocked');
      expect(sim.state.tools.doorSealMessages.length).toBeGreaterThan(0);
    }

    for (const loc of ['main_hand', 'rides_at'] as const) {
      const sim = setupTrappedKeyRoom(loc);
      const desktopPrompts = liveInteractionPrompts(sim.state, nums.eyeHeightM, false).map((m) => m.text);
      const headsetPrompts = liveInteractionPrompts(sim.state, nums.eyeHeightM, true).map((m) => m.text);
      expect(desktopPrompts).toContain('E: Jam gears with pry bar');
      expect(headsetPrompts).toContain('Jam gears with pry bar');
    }
  });

  it('clears "Slabs lifting — wait a moment" as soon as the walker leaves reach (> 2.5 m)', () => {
    const sim = setupTrappedKeyRoom('main_hand');
    expect(interactLive(sim, nums).action).toBe('jam_gears');
    stepLiveTicks(sim, colliders, nums, IDLE, 6);
    expect(sim.state.mechanisms.keyRoomDoorDropProgress).toBeGreaterThan(0);

    // Early press during lift shows the wait cue.
    expect(interactLive(sim, nums).action).toBe('pull_prybar_wait');
    expect(sim.state.tools.doorSealMessages.map((m) => m.text)).toEqual(['Slabs lifting — wait a moment']);

    // Staying in reach while still lifting keeps the cue.
    stepLiveTicks(sim, colliders, nums, IDLE, 2);
    expect(sim.state.tools.doorSealMessages.map((m) => m.text)).toEqual(['Slabs lifting — wait a moment']);

    // Walking out of reach (> 2.5 m from [-1.9, -68.8]) clears the wait cue immediately.
    sim.state.walker.x = 1.4;
    sim.state.walker.z = -66.3;
    stepLiveTicks(sim, colliders, nums, IDLE, 1);
    expect(sim.state.mechanisms.keyRoomDoorDropProgress).toBeGreaterThan(0);
    expect(sim.state.tools.doorSealMessages).toEqual([]);
  });

  it('clears "Slabs lifting — wait a moment" automatically once the slabs finish lifting (dropProgress === 0)', () => {
    const sim = setupTrappedKeyRoom('main_hand');
    expect(interactLive(sim, nums).action).toBe('jam_gears');
    stepLiveTicks(sim, colliders, nums, IDLE, 6);
    expect(interactLive(sim, nums).action).toBe('pull_prybar_wait');
    expect(sim.state.tools.doorSealMessages.map((m) => m.text)).toEqual(['Slabs lifting — wait a moment']);

    // Step until slabs finish lifting without pressing again.
    for (let i = 0; i < 240 && sim.state.mechanisms.keyRoomDoorDropProgress > 0; i++) {
      stepLiveTicks(sim, colliders, nums, IDLE, 1);
    }
    expect(sim.state.mechanisms.keyRoomDoorDropProgress).toBe(0);
    // One more tick after reaching 0 ensures the stale wait cue is cleared.
    stepLiveTicks(sim, colliders, nums, IDLE, 1);
    expect(sim.state.tools.doorSealMessages).toEqual([]);
    expect(liveInteractionPrompts(sim.state, nums.eyeHeightM, false).map((m) => m.text)).toContain(
      'E: Take pry bar — doors stay open',
    );
    expect(liveInteractionPrompts(sim.state, nums.eyeHeightM, true).map((m) => m.text)).toContain(
      'Squeeze to take pry bar — doors stay open',
    );
  });

  it('never includes desktop key prefixes ("E:", "Q:") in any headset Key Room prompt', () => {
    const sim = setupTrappedKeyRoom('main_hand');
    // Before key taken, unlit wall torches
    sim.state.mechanisms.keyTaken = false;
    sim.state.mechanisms.keyRoomTrapActive = false;
    sim.state.mechanisms.keyRoomWallTorchesLit = [false, false];
    sim.state.tools.inventory.key.location = 'pedestal';
    const allHeadsetTexts = [
      ...liveInteractionPrompts(sim.state, nums.eyeHeightM, true).map((m) => m.text),
      ...sessionPickupPrompts(sim.state, nums.eyeHeightM, true).map((m) => formatSessionPickupMessage(m, true, 'controller').text),
      ...sessionPickupPrompts(sim.state, nums.eyeHeightM, true).map((m) => formatSessionPickupMessage(m, true, 'hand').text),
    ];
    for (const t of allHeadsetTexts) {
      expect(t).not.toMatch(/^[EQ]:\s/);
    }
  });
});
