import { describe, expect, it } from 'vitest';
import showcaseConfig from '../../config/showcase.json';
import { holsterTool, pickUpTool, stepToolSystem } from '../hands/tools';
import { buildLayoutColliders } from '../scenes/colliders';
import { SCORPION_FIGHT_POS } from '../scenes/mechanisms';
import { GALLERY_TORCHES } from '../world/gallery/spec';
import { KEYROOM_GEAR_RECESS, KEYROOM_PEDESTAL } from '../world/keyroom/spec';
import {
  formatSessionInteractionPrompt,
  interactLive,
  liveInteractionPrompts,
  liveNumbers,
  ridingToolWorldPosition,
  tryTouchLightGalleryTorch,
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

describe('Order 391: tracked-hands first-visitor pass (Key Room -> Gallery wall torches -> Scorpion fight)', () => {
  it('1. Gallery wall torch touch-lighting works at natural raised-arm height (1.75 m above floor) and rejects waist-height walk-by', () => {
    const sim = new WalkSimulation(42);
    const s = sim.state;
    s.areaId = '7';
    const t0 = GALLERY_TORCHES[0]; // left pillar 2: x = -3.4, y = -1.5, firePoint = [-3.4, -1.0, -77.35]
    s.walker.x = -2.4;
    s.walker.y = -3.5;
    s.walker.z = t0.z;
    pickUpTool(s.tools, 'torch', 'other');
    s.tools.inventory.torch.lit = true;

    // Waist-height walk-by (y = -3.5 + 0.9 = -2.6) must NOT accidentally light the wall torch
    expect(tryTouchLightGalleryTorch(sim, [-2.85, -2.6, t0.z])).toBeNull();
    expect(s.mechanisms.galleryTorchesLit[t0.index]).toBe(false);

    // Raising the held lit torch to shoulder/head height (y = -1.75, 1.75 m above floor, 0.55 m from pillar bracket) lights it
    const lit = tryTouchLightGalleryTorch(sim, [-2.85, -1.75, t0.z]);
    expect(lit?.action).toBe('light_gallery_torch');
    expect(s.mechanisms.galleryTorchesLit[t0.index]).toBe(true);
  });

  it('2. Gallery wall torch tracked-hands pinch lights everywhere "Pinch to light wall torch" is shown (2.2 m–3.2 m parity)', () => {
    const sim = new WalkSimulation(42);
    const s = sim.state;
    s.areaId = '7';
    const firstLeft = GALLERY_TORCHES[0]; // (-3.4, -1.5, -77.35)
    s.walker.x = -1.6;
    s.walker.y = -3.5;
    s.walker.z = -75.6; // 2.51 m from firstLeft (inside 3.2 m prompt, outside old 2.2 m headset cap)
    s.walker.yaw = 0;
    pickUpTool(s.tools, 'torch', 'other');
    s.tools.inventory.torch.lit = true;
    stepToolSystem(s.tools, 0, [s.walker.x, s.walker.y, s.walker.z], LIVE.eyeHeightM, false);

    const handPrompts = liveInteractionPrompts(s, LIVE.eyeHeightM, true, LIVE).map(
      (m) => formatSessionInteractionPrompt(m, true, 'hand').text,
    );
    expect(handPrompts).toContain('Pinch to light wall torch');

    const res = interactLive(sim, LIVE, {
      hand: 'main',
      at: [s.walker.x + 0.25, s.walker.y + 1.2, s.walker.z - 0.35],
      handKind: 'hand',
    });
    expect(res.action).toBe('light_gallery_torch');
    expect(s.mechanisms.galleryTorchesLit[firstLeft.index]).toBe(true);
  });

  it('3. Tracked-hands Scorpion fight: off-hand pinch near waist strikes scorpion instead of pulling a belt tool when pry bar is already held', () => {
    const sim = new WalkSimulation(42);
    const s = sim.state;
    s.areaId = '7';
    s.mechanisms.scorpionEmerged = true;
    s.mechanisms.scorpionPosition = [...SCORPION_FIGHT_POS];
    s.walker.x = SCORPION_FIGHT_POS[0];
    s.walker.y = -3.5;
    s.walker.z = SCORPION_FIGHT_POS[2] + 2.8; // inside 3.5 m headset strike prompt reach
    s.walker.yaw = 0;
    pickUpTool(s.tools, 'prybar', 'main');
    holsterTool(s.tools, 'brush');
    holsterTool(s.tools, 'torch');
    s.tools.inventory.torch.lit = true;
    stepToolSystem(s.tools, 0, [s.walker.x, s.walker.y, s.walker.z], LIVE.eyeHeightM, false);

    const handPrompts = liveInteractionPrompts(s, LIVE.eyeHeightM, true, LIVE).map(
      (m) => formatSessionInteractionPrompt(m, true, 'hand').text,
    );
    expect(handPrompts).toContain('Strike scorpion with pry bar (pinch or swing)');

    // Off-hand (left) rests near waist right beside the belted brush, then pinches to strike
    const brushBelt = ridingToolWorldPosition(s.walker, 'brush', s.tools.positions.brush);
    const res = interactLive(sim, LIVE, { hand: 'other', at: brushBelt, handKind: 'hand' });
    expect(res.action).toBe('strike_scorpion');
    expect(s.mechanisms.scorpionHitsTaken).toBe(1);
    expect(s.tools.inventory.brush.location).toBe('rides_at');
  });

  it('4. Tracked-hands Scorpion fight: when pry bar is still on belt, pinching at belt still draws the pry bar', () => {
    const sim = new WalkSimulation(42);
    const s = sim.state;
    s.areaId = '7';
    s.mechanisms.scorpionEmerged = true;
    s.mechanisms.scorpionPosition = [...SCORPION_FIGHT_POS];
    s.walker.x = SCORPION_FIGHT_POS[0];
    s.walker.y = -3.5;
    s.walker.z = SCORPION_FIGHT_POS[2] + 2.8;
    s.walker.yaw = 0;
    holsterTool(s.tools, 'prybar');
    stepToolSystem(s.tools, 0, [s.walker.x, s.walker.y, s.walker.z], LIVE.eyeHeightM, false);

    const pryBelt = ridingToolWorldPosition(s.walker, 'prybar', s.tools.positions.prybar);
    const res = interactLive(sim, LIVE, { hand: 'main', at: pryBelt, handKind: 'hand' });
    expect(res.action).toBe('pickup');
    expect(s.tools.inventory.prybar.location).toBe('main_hand');
  });

  it('5. Full tracked-hands Key Room -> Gears -> Pull Pry Bar -> Gallery Torches -> Scorpion Defeat sequence completes cleanly', () => {
    const sim = new WalkSimulation(42);
    const s = sim.state;
    s.areaId = '6';
    s.walker.x = KEYROOM_PEDESTAL.center[0];
    s.walker.y = -3.5;
    s.walker.z = -67.3;
    s.walker.yaw = 0;
    pickUpTool(s.tools, 'torch', 'other');
    s.tools.inventory.torch.lit = true;
    holsterTool(s.tools, 'prybar');
    stepToolSystem(s.tools, 0, [s.walker.x, s.walker.y, s.walker.z], LIVE.eyeHeightM, false);

    const st = newSessionRigState();
    st.closed.other = true;

    // 1. Pinch tomb key on pedestal
    const kp = s.tools.positions.key;
    const keyLocal: [number, number, number] = [kp[0] - s.walker.x, kp[1] - s.walker.y, kp[2] - s.walker.z];
    stepSessionFrame(sim, COLLIDERS, LIVE, SESS, st, makeHandSample([-0.25, 1.2, -0.35], keyLocal, 1, 0), 1);
    const fKey = stepSessionFrame(sim, COLLIDERS, LIVE, SESS, st, makeHandSample([-0.25, 1.2, -0.35], keyLocal, 1, 1), 1);
    expect(fKey.actions.some((a) => a.action === 'take_key')).toBe(true);
    expect(s.mechanisms.keyRoomTrapActive).toBe(true);
    // Open right hand
    stepSessionFrame(sim, COLLIDERS, LIVE, SESS, st, makeHandSample([-0.25, 1.2, -0.35], [0.25, 1.1, -0.35], 1, 0), 1);

    // 2. Move beside gears, draw prybar from belt, touch large gear to jam
    s.walker.x = -1.65;
    s.walker.z = -68.7;
    stepToolSystem(s.tools, 0, [s.walker.x, s.walker.y, s.walker.z], LIVE.eyeHeightM, false);
    const pryBelt = ridingToolWorldPosition(s.walker, 'prybar', s.tools.positions.prybar);
    const beltLocal: [number, number, number] = [pryBelt[0] - s.walker.x, pryBelt[1] - s.walker.y, pryBelt[2] - s.walker.z];
    stepSessionFrame(sim, COLLIDERS, LIVE, SESS, st, makeHandSample([-0.25, 1.2, -0.35], beltLocal, 1, 0), 1);
    const fDraw = stepSessionFrame(sim, COLLIDERS, LIVE, SESS, st, makeHandSample([-0.25, 1.2, -0.35], beltLocal, 1, 1), 1);
    expect(fDraw.actions.some((a) => a.action === 'pickup')).toBe(true);
    expect(s.tools.inventory.prybar.location).toBe('main_hand');

    const gearLocal: [number, number, number] = [
      KEYROOM_GEAR_RECESS.largeGearCenter[0] - s.walker.x + 0.25,
      KEYROOM_GEAR_RECESS.largeGearCenter[1] - s.walker.y,
      KEYROOM_GEAR_RECESS.largeGearCenter[2] - s.walker.z,
    ];
    const fJam = stepSessionFrame(sim, COLLIDERS, LIVE, SESS, st, makeHandSample([-0.25, 1.2, -0.35], gearLocal, 1, 1), 1);
    expect(fJam.actions.some((a) => a.action === 'jam_gears')).toBe(true);
    expect(s.mechanisms.keyRoomGearsJammed).toBe(true);

    // Release right hand and wait for slabs to finish lifting
    stepSessionFrame(sim, COLLIDERS, LIVE, SESS, st, makeHandSample([-0.25, 1.2, -0.35], [0.25, 1.1, -0.35], 1, 0), 1);
    for (let i = 0; i < 60 && s.mechanisms.keyRoomDoorDropProgress > 0; i++) {
      stepSessionFrame(sim, COLLIDERS, LIVE, SESS, st, makeHandSample([-0.25, 1.2, -0.35], [0.25, 1.1, -0.35], 1, 0), 10);
    }
    expect(s.mechanisms.keyRoomDoorDropProgress).toBe(0);
    expect(s.mechanisms.keyRoomDoorsLockedOpen).toBe(true);

    // 3. Pull wedged pry bar free of gears
    const wedged = s.tools.positions.prybar;
    const wedgedLocal: [number, number, number] = [wedged[0] - s.walker.x + 0.15, wedged[1] - s.walker.y, wedged[2] - s.walker.z];
    const fPull = stepSessionFrame(sim, COLLIDERS, LIVE, SESS, st, makeHandSample([-0.25, 1.2, -0.35], wedgedLocal, 1, 1), 1);
    expect(fPull.actions.some((a) => a.action === 'pull_prybar_from_gears')).toBe(true);
    expect(s.tools.inventory.prybar.location).toBe('main_hand');

    // 4. Enter Gallery of Kings, raise lit torch to light pillar 2 wall torch
    s.areaId = '7';
    const t0 = GALLERY_TORCHES[0];
    s.walker.x = -2.4;
    s.walker.z = t0.z;
    const fTorch = stepSessionFrame(
      sim,
      COLLIDERS,
      LIVE,
      SESS,
      st,
      makeHandSample([-0.45, 1.75, 0], [0.25, 1.15, -0.35], 1, 1),
      1,
    );
    expect(fTorch.actions.some((a) => a.action === 'light_gallery_torch')).toBe(true);
    expect(s.mechanisms.galleryTorchesLit[t0.index]).toBe(true);

    // 5. Defeat Giant Scorpion with 4 strikes while holding prybar
    s.mechanisms.scorpionEmerged = true;
    s.mechanisms.scorpionPosition = [...SCORPION_FIGHT_POS];
    s.walker.x = SCORPION_FIGHT_POS[0];
    s.walker.z = SCORPION_FIGHT_POS[2] + 2.5;
    holsterTool(s.tools, 'torch');
    st.closed.other = false;
    for (let hit = 1; hit <= s.mechanisms.scorpionHitsRequired; hit++) {
      stepSessionFrame(sim, COLLIDERS, LIVE, SESS, st, makeHandSample([-0.2, 0.9, -0.1], [0.25, 1.15, -0.35], 0, 1), 1);
      const fHit = stepSessionFrame(sim, COLLIDERS, LIVE, SESS, st, makeHandSample([-0.2, 0.9, -0.1], [0.25, 1.15, -0.35], 1, 1), 1);
      expect(fHit.actions.some((a) => a.action === 'strike_scorpion')).toBe(true);
      expect(s.mechanisms.scorpionHitsTaken).toBe(hit);
    }
    expect(s.mechanisms.scorpionDefeated).toBe(true);
  });
});
