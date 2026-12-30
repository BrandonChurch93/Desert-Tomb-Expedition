/**
 * Order 420: One shared target picker for interaction prompts and E / trigger actions.
 * Verifies:
 *  - F07: Key Room "E: Take the tomb key" always takes the key and never lights a wall torch,
 *         while facing a wall torch prompts and lights that wall torch (100% prompt-to-action parity).
 *  - F04: Only prompt for things in view — Entry Ramp brazier off-screen at (-0.59, -5.71) never prompts.
 *  - Gallery 16 wall torches: walking down the centre aisle (x = 0) prompts and lights all 16 wall torches.
 *  - Preserves 214 eye-height clamp on Key Room and Gallery wall-torch prompts.
 */
import { describe, expect, it } from 'vitest';
import config from '../../config/showcase.json';
import { lightWalkerTorch, pickUpTool } from '../hands/tools';
import { GALLERY_TORCHES } from '../world/gallery/spec';
import { KEYROOM_TORCHES } from '../world/keyroom/spec';
import { RAMP_AREA_ID, RAMP_BRAZIER } from '../world/ramp/spec';
import {
  interactLive,
  isTargetInWalkerView,
  liveInteractionPrompts,
  liveNumbers,
  pickPrimaryInteractionTarget,
} from './live-step';
import { WalkSimulation } from './simulation';

const live = liveNumbers(config);

function makeKeyRoomSim(x: number, z: number, yaw: number): WalkSimulation {
  const sim = new WalkSimulation(config.seed, config.clock.tickHz);
  const s = sim.state;
  s.areaId = '6';
  s.stateId = 'keyroom_entry';
  s.walker.x = x;
  s.walker.y = -3.5;
  s.walker.z = z;
  s.walker.yaw = yaw;
  pickUpTool(s.tools, 'torch', 'other');
  lightWalkerTorch(s.tools);
  pickUpTool(s.tools, 'prybar', 'main');
  return sim;
}

describe('Order 420: Shared target picker — F07, F04, Gallery 16 wall torches', () => {
  it('F07: in the Key Room, "E: Take the tomb key" always takes the key and never lights the right wall torch', () => {
    // Facing the pedestal key at (0, -68.9) from (0.6, -67.8) with a lit torch in hand
    const kp = new WalkSimulation(config.seed, config.clock.tickHz).state.tools.positions.key;
    const yawToKey = Math.atan2(-(kp[0] - 0.6), -(kp[2] - -67.8));
    const sim = makeKeyRoomSim(0.6, -67.8, yawToKey);

    const prompts = liveInteractionPrompts(sim.state, live.eyeHeightM, false).map((p) => p.text);
    expect(prompts).toContain('E: Take the tomb key');
    expect(prompts).not.toContain('E: Light wall torch');

    const picked = pickPrimaryInteractionTarget(sim.state, { inSession: false, eyeHeightM: live.eyeHeightM });
    expect(picked?.kind).toBe('keyroom_key');

    const res = interactLive(sim, live);
    expect(res.action).toBe('take_key');
    expect(sim.state.mechanisms.keyRoomWallTorchesLit).toEqual([false, false]);
  });

  it('F07: turning to face the right wall torch in the Key Room prompts and lights the right wall torch', () => {
    const rightIdx = KEYROOM_TORCHES.findIndex((t) => t.flamePos[0] > 0);
    const rightTorch = KEYROOM_TORCHES[rightIdx]!;
    const yawToRightTorch = Math.atan2(-(rightTorch.flamePos[0] - 0.9), -(rightTorch.flamePos[2] - -68.5));
    const sim = makeKeyRoomSim(0.9, -68.5, yawToRightTorch);

    const prompts = liveInteractionPrompts(sim.state, live.eyeHeightM, false).map((p) => p.text);
    expect(prompts).toContain('E: Light wall torch');
    expect(prompts).not.toContain('E: Take the tomb key');

    const res = interactLive(sim, live);
    expect(res.action).toBe('light_keyroom_torch');
    expect(sim.state.mechanisms.keyRoomWallTorchesLit[rightIdx]).toBe(true);
    expect(sim.state.tools.inventory.key.location).toBe('pedestal');
  });

  it('F07: 100% prompt-to-action parity across positions and headings inside the Key Room', () => {
    const xs = [-1.1, -0.4, 0.0, 0.5, 1.1];
    const zs = [-67.5, -68.4, -69.2];
    const yaws = [0, Math.PI / 4, -Math.PI / 4, Math.PI / 2, -Math.PI / 2];

    for (const x of xs) {
      for (const z of zs) {
        for (const yaw of yaws) {
          const sim = makeKeyRoomSim(x, z, yaw);
          const prompts = liveInteractionPrompts(sim.state, live.eyeHeightM, false).map((p) => p.text);
          const res = interactLive(sim, live);
          if (prompts.includes('E: Take the tomb key')) {
            expect(res.action).toBe('take_key');
          } else if (prompts.includes('E: Light wall torch')) {
            expect(res.action).toBe('light_keyroom_torch');
          }
        }
      }
    }
  });

  it('F04: Ramp brazier ~2.4 m off-screen at (-0.59, -5.71) does not prompt and E does not light it', () => {
    for (const yaw of [0, -0.46]) {
      const sim = new WalkSimulation(config.seed, config.clock.tickHz);
      const s = sim.state;
      s.areaId = RAMP_AREA_ID;
      s.walker.x = -0.59;
      s.walker.y = -0.7;
      s.walker.z = -5.71;
      s.walker.yaw = yaw;
      pickUpTool(s.tools, 'torch', 'other');
      lightWalkerTorch(s.tools);

      expect(isTargetInWalkerView(s.walker, RAMP_BRAZIER.centre)).toBe(false);
      const prompts = liveInteractionPrompts(s, live.eyeHeightM, false).map((p) => p.text);
      expect(prompts).not.toContain('E: Light brazier');

      const res = interactLive(sim, live);
      expect(res.action).not.toBe('light_ramp_brazier');
      expect(s.mechanisms.rampBrazierLit).toBe(false);
    }

    // Turning to face the brazier from the same spot brings it into view, prompts, and lights it
    const simFacing = new WalkSimulation(config.seed, config.clock.tickHz);
    const sf = simFacing.state;
    sf.areaId = RAMP_AREA_ID;
    sf.walker.x = -0.59;
    sf.walker.y = -0.7;
    sf.walker.z = -5.71;
    sf.walker.yaw = Math.atan2(-(RAMP_BRAZIER.centre[0] - sf.walker.x), -(RAMP_BRAZIER.centre[2] - sf.walker.z));
    pickUpTool(sf.tools, 'torch', 'other');
    lightWalkerTorch(sf.tools);

    expect(liveInteractionPrompts(sf, live.eyeHeightM, false).map((p) => p.text)).toContain('E: Light brazier');
    expect(interactLive(simFacing, live).action).toBe('light_ramp_brazier');
    expect(sf.mechanisms.rampBrazierLit).toBe(true);
  });

  it('Gallery 16 wall torches prompt on desktop and can all be lit while walking down the centre aisle (x = 0)', () => {
    const sim = new WalkSimulation(config.seed, config.clock.tickHz);
    const s = sim.state;
    s.areaId = '7';
    s.stateId = 'gallery_entry';
    s.walker.x = 0;
    s.walker.y = -3.5;
    s.walker.yaw = 0;
    pickUpTool(s.tools, 'torch', 'other');
    lightWalkerTorch(s.tools);

    // 8 bays, 2 torches per bay (left at -3.4, right at +3.4)
    const bayZs = GALLERY_TORCHES.filter((t) => t.side === 'left').map((t) => t.z);
    for (const bayZ of bayZs) {
      s.walker.x = 0;
      s.walker.z = bayZ + 1.5; // approaching bay down the centre aisle
      s.walker.yaw = 0;

      // First E lights one side of the bay; second E lights the opposite side of the bay
      for (let side = 0; side < 2; side++) {
        // Keep scorpion out of the way when testing all 16 wall-torch prompts in isolation
        s.mechanisms.scorpionDefeated = true;
        const prompts = liveInteractionPrompts(s, live.eyeHeightM, false).map((p) => p.text);
        expect(prompts).toContain('E: Light wall torch');
        const res = interactLive(sim, live);
        expect(res.action).toBe('light_gallery_torch');
      }
    }

    expect(s.mechanisms.galleryTorchesLit.every(Boolean)).toBe(true);
  });

  it('preserves 214 eye-height clamp on headset Key Room and Gallery wall-torch prompts', () => {
    const krSim = makeKeyRoomSim(1.5, -68.5, 0);
    const krPrompt = liveInteractionPrompts(krSim.state, live.eyeHeightM, true).find((p) =>
      p.text.includes('wall torch'),
    );
    expect(krPrompt).toBeDefined();
    expect(krPrompt!.worldPosition[1]).toBeLessThanOrEqual(krSim.state.walker.y + live.eyeHeightM + 0.051);

    const gSim = new WalkSimulation(config.seed, config.clock.tickHz);
    gSim.state.areaId = '7';
    gSim.state.walker.x = -2.0;
    gSim.state.walker.y = -3.5;
    gSim.state.walker.z = GALLERY_TORCHES[0].z;
    pickUpTool(gSim.state.tools, 'torch', 'other');
    lightWalkerTorch(gSim.state.tools);
    const gPrompt = liveInteractionPrompts(gSim.state, live.eyeHeightM, true).find((p) =>
      p.text.includes('wall torch'),
    );
    expect(gPrompt).toBeDefined();
    expect(gPrompt!.worldPosition[1]).toBeLessThanOrEqual(gSim.state.walker.y + live.eyeHeightM + 0.051);
  });
});
