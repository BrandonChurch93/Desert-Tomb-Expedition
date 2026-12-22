// Ruling 538mr (Dec 21, 2026), from King 1's finding on join 494kq: when a dropped key and a key room wall torch
// are both in reach of the desktop's press, the press goes to what the player aims at; if neither is aimed at,
// the key comes first. A needed item never sits behind another press. Hand paths only: the desktop's press and
// drop (interactLive, dropHeldLive) and a headset hand's press (interactLive with a hand).
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { WalkSimulation } from '../../walk/simulation';
import {
  aimAngleTo,
  DESKTOP_PICKUP_REACH_M,
  dropHeldLive,
  interactLive,
  KEYROOM_AIM_CONE_RAD,
  KEYROOM_WALL_TORCH_REACH_M,
  keyRoomWallTorchInReach,
  liveInteractionPrompts,
  liveNumbers,
} from '../../walk/live-step';
import { buildLayoutColliders } from '../../scenes/colliders';
import { KEYROOM_TORCHES } from './spec';

const config = JSON.parse(readFileSync(new URL('../../../config/showcase.json', import.meta.url), 'utf8'));
const nums = liveNumbers(config);
const FAR = 0, RIGHT = 1;
const FLOOR_Y = -3.5;
const TORCH_PROMPT = 'E: Light wall torch';

/** The walker in the key room after the trap is jammed: the lit torch in his other hand, the key lying on the floor. */
function withDroppedKey(walker: [number, number], key: [number, number], lit: [boolean, boolean] = [false, false]): WalkSimulation {
  const sim = new WalkSimulation(config.seed);
  const s = sim.state;
  s.areaId = '6';
  s.walker.x = walker[0]; s.walker.y = FLOOR_Y; s.walker.z = walker[1];
  s.walker.eyeY = FLOOR_Y + nums.eyeHeightM;
  s.walker.yaw = 0; s.walker.pitch = 0;
  s.tools.inventory.torch.location = 'other_hand';
  s.tools.inventory.torch.lit = true;
  s.tools.inventory.prybar.location = 'rides_at';
  s.tools.inventory.key.location = 'ground';
  s.tools.positions.key = [key[0], FLOOR_Y + 0.08, key[1]];
  s.mechanisms.keyTaken = true;
  s.mechanisms.keyRoomGearsJammed = true;
  s.mechanisms.keyRoomWallTorchesLit = [...lit];
  return sim;
}

/** Turns the walker's view onto a point in the world (the camera's own turn order: yaw, then pitch). */
function lookAt(sim: WalkSimulation, p: readonly [number, number, number]): void {
  const w = sim.state.walker;
  const dx = p[0] - w.x, dy = p[1] - w.eyeY, dz = p[2] - w.z;
  w.yaw = Math.atan2(-dx, -dz);
  w.pitch = Math.atan2(dy, Math.hypot(dx, dz));
}
const hasTorchPrompt = (sim: WalkSimulation) =>
  liveInteractionPrompts(sim.state, nums.eyeHeightM).map((p) => p.text).includes(TORCH_PROMPT);
const press = (sim: WalkSimulation) => interactLive(sim, nums).action;

describe('Ruling 538mr: a dropped key and a key room wall torch both in reach of the desktop press', () => {
  // King 1's measured case on join 494kq: key near [0.44, -69.50], walker [0.19, -69.20], one wall torch lit.
  const KING1_WALKER: [number, number] = [0.19, -69.2];
  const KING1_KEY: [number, number] = [0.44, -69.5];

  it("King 1's case, aiming at neither: the first press picks the key up", () => {
    const sim = withDroppedKey(KING1_WALKER, KING1_KEY, [false, true]);
    const s = sim.state;
    const far = KEYROOM_TORCHES[FAR].flamePos;
    // both are in reach: the unlit far wall torch within its 2.0 m, the key within the press's 3.2 m
    expect(Math.hypot(far[0] - s.walker.x, far[2] - s.walker.z)).toBeLessThanOrEqual(KEYROOM_WALL_TORCH_REACH_M);
    expect(Math.hypot(KING1_KEY[0] - s.walker.x, KING1_KEY[1] - s.walker.z)).toBeLessThan(DESKTOP_PICKUP_REACH_M);
    // he looks level along the room, at neither
    expect(aimAngleTo(s, far)).toBeGreaterThan(KEYROOM_AIM_CONE_RAD);
    expect(aimAngleTo(s, s.tools.positions.key)).toBeGreaterThan(KEYROOM_AIM_CONE_RAD);
    expect(keyRoomWallTorchInReach(s)).toBe(-1);
    expect(hasTorchPrompt(sim)).toBe(false);
    expect(press(sim)).toBe('pickup');
    expect(s.tools.inventory.key.location).toBe('main_hand');
    expect(s.mechanisms.keyRoomWallTorchesLit).toEqual([false, true]);
    // with the key in his hand the wall torch is the press again
    expect(keyRoomWallTorchInReach(s)).toBe(FAR);
    expect(hasTorchPrompt(sim)).toBe(true);
    expect(press(sim)).toBe('light_keyroom_torch');
    expect(s.mechanisms.keyRoomWallTorchesLit).toEqual([true, true]);
  });

  it('aiming at the key: the press picks the key up', () => {
    const sim = withDroppedKey(KING1_WALKER, KING1_KEY, [false, true]);
    lookAt(sim, sim.state.tools.positions.key);
    expect(aimAngleTo(sim.state, sim.state.tools.positions.key)).toBeCloseTo(0, 6);
    expect(hasTorchPrompt(sim)).toBe(false);
    expect(press(sim)).toBe('pickup');
    expect(sim.state.tools.inventory.key.location).toBe('main_hand');
  });

  it('aiming at the wall torch: the press lights it, and the next press picks the key up', () => {
    const sim = withDroppedKey(KING1_WALKER, KING1_KEY, [false, true]);
    const s = sim.state;
    lookAt(sim, KEYROOM_TORCHES[FAR].flamePos);
    expect(keyRoomWallTorchInReach(s)).toBe(FAR);
    expect(hasTorchPrompt(sim)).toBe(true);
    expect(press(sim)).toBe('light_keyroom_torch');
    expect(s.mechanisms.keyRoomWallTorchesLit).toEqual([true, true]);
    expect(s.tools.inventory.key.location).toBe('ground');
    expect(press(sim)).toBe('pickup');
    expect(s.tools.inventory.key.location).toBe('main_hand');
  });

  it('looking level toward the wall torch counts as aiming at it; turned away it does not', () => {
    const sim = withDroppedKey(KING1_WALKER, KING1_KEY, [false, true]);
    const s = sim.state;
    const far = KEYROOM_TORCHES[FAR].flamePos;
    s.walker.yaw = Math.atan2(-(far[0] - s.walker.x), -(far[2] - s.walker.z));
    s.walker.pitch = 0;
    expect(aimAngleTo(s, far)).toBeLessThan(KEYROOM_AIM_CONE_RAD);
    expect(keyRoomWallTorchInReach(s)).toBe(FAR);
    s.walker.yaw += Math.PI;
    expect(keyRoomWallTorchInReach(s)).toBe(-1);
    expect(press(sim)).toBe('pickup');
  });

  it('both near the middle of the view: the one nearer the middle gets the press', () => {
    // the key lies on the floor under the far wall torch, 1.9 m from the walker
    const far = KEYROOM_TORCHES[FAR].flamePos;
    const walker: [number, number] = [far[0] + 1.9, far[2]];
    const key: [number, number] = [far[0] + 0.1, far[2]];
    const torchFirst = withDroppedKey(walker, key);
    lookAt(torchFirst, far);
    expect(press(torchFirst)).toBe('light_keyroom_torch');
    const keyFirst = withDroppedKey(walker, key);
    lookAt(keyFirst, keyFirst.state.tools.positions.key);
    expect(hasTorchPrompt(keyFirst)).toBe(false);
    expect(press(keyFirst)).toBe('pickup');
    expect(keyFirst.state.mechanisms.keyRoomWallTorchesLit).toEqual([false, false]);
  });

  it('two unlit wall torches in reach: the key waits behind no more than the one he aimed at', () => {
    // a spot within 2.0 m of both wall torches
    const a = KEYROOM_TORCHES[FAR].flamePos, b = KEYROOM_TORCHES[RIGHT].flamePos;
    const spot: [number, number] = [(a[0] + b[0]) / 2, (a[2] + b[2]) / 2];
    const sim = withDroppedKey(spot, [spot[0] + 0.3, spot[1] + 0.3]);
    const s = sim.state;
    for (const t of [a, b]) {
      expect(Math.hypot(t[0] - spot[0], t[2] - spot[1])).toBeLessThanOrEqual(KEYROOM_WALL_TORCH_REACH_M);
    }
    // he aims at the far one: that is the one lit, though the press alone would take the other
    lookAt(sim, a);
    expect(keyRoomWallTorchInReach(s)).toBe(FAR);
    expect(press(sim)).toBe('light_keyroom_torch');
    expect(s.mechanisms.keyRoomWallTorchesLit).toEqual([true, false]);
    // the other wall torch is in reach and unlit, but he does not aim at it: the key comes first
    expect(hasTorchPrompt(sim)).toBe(false);
    expect(press(sim)).toBe('pickup');
    expect(s.tools.inventory.key.location).toBe('main_hand');
  });

  it('the real desktop drop: he lets the key fall, turns away, and the press takes it back', () => {
    const colliders = buildLayoutColliders();
    const sim = withDroppedKey(KING1_WALKER, KING1_KEY, [false, true]);
    const s = sim.state;
    s.tools.inventory.key.location = 'main_hand';
    expect(dropHeldLive(sim, colliders, nums).action).toBe('drop');
    expect(s.tools.inventory.key.location).toBe('ground');
    // it lies 0.75 m ahead of him on the floor
    expect(Math.hypot(s.tools.positions.key[0] - s.walker.x, s.tools.positions.key[2] - s.walker.z)).toBeCloseTo(0.75, 6);
    s.walker.yaw = Math.PI / 2; // turned a quarter, looking level at neither
    expect(hasTorchPrompt(sim)).toBe(false);
    expect(press(sim)).toBe('pickup');
    expect(s.tools.inventory.key.location).toBe('main_hand');
  });

  it('a key lying out of the press reach does not hold the wall torch back', () => {
    const sim = withDroppedKey([-1.3, -69.4], [1.9, -66.9]);
    const s = sim.state;
    expect(Math.hypot(1.9 - s.walker.x, -66.9 - s.walker.z)).toBeGreaterThan(DESKTOP_PICKUP_REACH_M);
    s.walker.yaw = Math.PI; // looking away from the wall torch
    expect(keyRoomWallTorchInReach(s)).toBe(FAR);
    expect(press(sim)).toBe('light_keyroom_torch');
  });

  it('a headset hand is as before: it takes the key within its own reach first, and lights the wall torch when the key is not', () => {
    const sim = withDroppedKey(KING1_WALKER, KING1_KEY, [false, true]);
    const s = sim.state;
    s.walker.yaw = Math.PI; // the head looks away from the wall torch
    // the hand is at the wall torch, far from the key: the press lights the torch
    expect(interactLive(sim, nums, { hand: 'other', at: [-1.4, -1.6, -69.7] }).action).toBe('light_keyroom_torch');
    expect(s.tools.inventory.key.location).toBe('ground');
    // the hand is on the key: the press takes it
    const k = s.tools.positions.key;
    expect(interactLive(sim, nums, { hand: 'main', at: [k[0], k[1] + 0.1, k[2]] }).action).toBe('pickup');
    expect(s.tools.inventory.key.location).toBe('main_hand');
  });

  it('a key on the pedestal is as before: the nearer of the two gets the press, whatever he aims at', () => {
    const sim = new WalkSimulation(config.seed);
    const s = sim.state;
    s.areaId = '6';
    s.walker.x = 0.6; s.walker.y = FLOOR_Y; s.walker.z = -67.0;
    s.walker.eyeY = FLOOR_Y + nums.eyeHeightM;
    s.tools.inventory.torch.location = 'other_hand';
    s.tools.inventory.torch.lit = true;
    expect(s.tools.inventory.key.location).toBe('pedestal');
    s.walker.yaw = Math.PI; // looking away from the wall torch
    expect(keyRoomWallTorchInReach(s)).toBe(RIGHT);
    expect(press(sim)).toBe('light_keyroom_torch');
    expect(s.mechanisms.keyTaken).toBe(false);
  });
});
