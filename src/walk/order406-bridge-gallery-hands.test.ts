import { describe, expect, it } from 'vitest';
import showcaseConfig from '../../config/showcase.json';
import { holsterTool, pickUpTool, stepToolSystem } from '../hands/tools';
import { buildLayoutColliders } from '../scenes/colliders';
import { GALLERY_TORCHES } from '../world/gallery/spec';
import {
  formatSessionInteractionPrompt,
  KEYROOM_GEARS_TOUCH_TEXT,
  liveInteractionPrompts,
  liveNumbers,
} from './live-step';
import { newSessionRigState, sessionNumbers, stepSessionFrame, type SessionSample } from './session-input';
import { WalkSimulation } from './simulation';

const LIVE = liveNumbers(showcaseConfig);
const SESS = sessionNumbers(showcaseConfig);
const COLLIDERS = buildLayoutColliders();

function makeHandSample(
  leftPos: [number, number, number],
  rightPos: [number, number, number],
  leftPinch: number,
  rightPinch: number,
): SessionSample {
  return {
    head: { position: [0, LIVE.eyeHeightM, 0], quaternion: [0, 0, 0, 1] },
    left: {
      kind: 'hand',
      position: leftPos,
      quaternion: [0, 0, 0, 1],
      squeeze: 0,
      pinch: leftPinch,
      stick: [0, 0],
      stickPressed: false,
    },
    right: {
      kind: 'hand',
      position: rightPos,
      quaternion: [0, 0, 0, 1],
      squeeze: 0,
      pinch: rightPinch,
      stick: [0, 0],
      stickPressed: false,
    },
  };
}

function handPrompts(sim: WalkSimulation) {
  return liveInteractionPrompts(sim.state, LIVE.eyeHeightM, true).map((m) =>
    formatSessionInteractionPrompt(m, true, 'hand'),
  );
}

describe('Order 406: tracked-hands first-time player pass (Pillars far door -> Blade Bridge -> Key Room -> Gallery -> Burial doorway)', () => {
  it('1. Blade Bridge pull chain registers a tracked-hand pinch from natural arm reach on the near ledge', () => {
    const sim = new WalkSimulation(42);
    const s = sim.state;
    const rig = newSessionRigState();
    s.areaId = '5';
    s.walker.x = 1.2;
    s.walker.y = -3.5;
    s.walker.z = -55.4;
    s.walker.yaw = 0;
    pickUpTool(s.tools, 'torch', 'other');
    s.tools.inventory.torch.lit = true;

    // Open frame, then pinch right hand stretched 0.55 m east toward the chain at x = 2.2
    stepSessionFrame(sim, COLLIDERS, LIVE, SESS, rig, makeHandSample([-0.2, 1.1, -0.3], [0.55, 1.2, 0.0], 1, 0), 1);
    const res = stepSessionFrame(
      sim,
      COLLIDERS,
      LIVE,
      SESS,
      rig,
      makeHandSample([-0.2, 1.1, -0.3], [0.55, 1.2, 0.0], 1, 1),
      1,
    );
    expect(res.actions.some((a) => a.action === 'pull_bridge_chain')).toBe(true);
    expect(s.mechanisms.bridgeChainPulled).toBe(true);
  });

  it('2. Key Room gear-jam prompt tells tracked-hands players to touch pry bar to gears and sits on the gear wall in front of the eyes', () => {
    const sim = new WalkSimulation(42);
    const s = sim.state;
    s.areaId = '6';
    s.walker.x = -1.9;
    s.walker.y = -3.5;
    s.walker.z = -68.8;
    s.mechanisms.keyRoomTrapActive = true;
    s.mechanisms.keyRoomGearsJammed = false;
    pickUpTool(s.tools, 'prybar', 'main');
    holsterTool(s.tools, 'prybar');

    const prompts = handPrompts(sim);
    const jam = prompts.find((p) => p.text === KEYROOM_GEARS_TOUCH_TEXT);
    expect(jam).toBeDefined();
    // Placed on the west gear wall (x = -2.45), not directly on top of the player at x = -1.9
    expect(jam!.worldPosition[0]).toBeLessThan(-2.2);
    expect(Math.hypot(jam!.worldPosition[0] - s.walker.x, jam!.worldPosition[2] - s.walker.z)).toBeGreaterThan(0.4);
  });

  it('3. Key Room and Gallery wall torch prompts stay in comfortable forward view (<= 15 deg pitch) instead of 35-46 deg overhead', () => {
    const sim = new WalkSimulation(42);
    const s = sim.state;
    pickUpTool(s.tools, 'torch', 'other');
    s.tools.inventory.torch.lit = true;

    // Key Room wall torch
    s.areaId = '6';
    s.walker.x = 0.7;
    s.walker.y = -3.5;
    s.walker.z = -67.4;
    stepToolSystem(s.tools, 0, [s.walker.x, s.walker.y, s.walker.z], LIVE.eyeHeightM, false);
    const krPrompt = handPrompts(sim).find((p) => p.text === 'Pinch to light wall torch');
    expect(krPrompt).toBeDefined();
    const krDy = krPrompt!.worldPosition[1] - (s.walker.y + LIVE.eyeHeightM);
    const krHoriz = Math.hypot(krPrompt!.worldPosition[0] - s.walker.x, krPrompt!.worldPosition[2] - s.walker.z);
    expect((Math.atan2(krDy, krHoriz) * 180) / Math.PI).toBeLessThanOrEqual(15);

    // Gallery of Kings wall torch
    const gt0 = GALLERY_TORCHES[0];
    s.areaId = '7';
    s.walker.x = -2.2;
    s.walker.y = -3.5;
    s.walker.z = gt0.z;
    const galPrompt = handPrompts(sim).find((p) => p.text === 'Pinch to light wall torch');
    expect(galPrompt).toBeDefined();
    const galDy = galPrompt!.worldPosition[1] - (s.walker.y + LIVE.eyeHeightM);
    const galHoriz = Math.hypot(galPrompt!.worldPosition[0] - s.walker.x, galPrompt!.worldPosition[2] - s.walker.z);
    expect((Math.atan2(galDy, galHoriz) * 180) / Math.PI).toBeLessThanOrEqual(15);
  });

  it('4. Releasing a tracked-hand tap-pinch after striking the scorpion keeps held tools instead of dropping them', () => {
    const sim = new WalkSimulation(42);
    const s = sim.state;
    const rig = newSessionRigState();
    s.areaId = '7';
    s.walker.x = 0;
    s.walker.y = -3.5;
    s.walker.z = -89.0;
    s.mechanisms.scorpionEmerged = true;
    s.mechanisms.scorpionPosition = [0, -3.5, -91.5];
    pickUpTool(s.tools, 'prybar', 'main');
    holsterTool(s.tools, 'prybar');
    pickUpTool(s.tools, 'torch', 'other');
    s.tools.inventory.torch.lit = true;

    // Tap-pinch with left hand (holding lit torch) to strike scorpion while pry bar rides on belt, then release
    stepSessionFrame(sim, COLLIDERS, LIVE, SESS, rig, makeHandSample([-0.2, 1.3, -0.4], [0.2, 1.1, -0.3], 0, 0), 1);
    const strike = stepSessionFrame(
      sim,
      COLLIDERS,
      LIVE,
      SESS,
      rig,
      makeHandSample([-0.2, 1.3, -0.4], [0.2, 1.1, -0.3], 1, 0),
      1,
    );
    expect(strike.actions.some((a) => a.action === 'strike_scorpion')).toBe(true);
    const rel = stepSessionFrame(
      sim,
      COLLIDERS,
      LIVE,
      SESS,
      rig,
      makeHandSample([-0.2, 1.3, -0.4], [0.2, 1.1, -0.3], 0, 0),
      1,
    );
    expect(rel.actions.some((a) => a.action === 'drop')).toBe(false);
    expect(s.tools.inventory.torch.location).toBe('other_hand');
  });
});
