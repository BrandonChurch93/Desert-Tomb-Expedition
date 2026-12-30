// The key room in ordinary play: the walker lights each wall torch with the torch in his hand, and takes the key
// from inside the room only (kit/02-SUBJECT.md, Lighting fires, and line 307).
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { WalkSimulation } from '../../walk/simulation';
import {
  interactLive,
  KEYROOM_WALL_TORCH_REACH_M,
  KEYROOM_WALL_TORCH_TOUCH_M,
  keyRoomWallTorchInReach,
  liveInteractionPrompts,
  liveNumbers,
} from '../../walk/live-step';
import {
  newSessionRigState,
  sessionNumbers,
  sessionToWorld,
  stepSessionFrame,
  type SessionHandSample,
  type SessionSample,
} from '../../walk/session-input';
import { buildLayoutColliders } from '../../scenes/colliders';
import { buildKeyroomUnit } from './index';
import { KEYROOM_TORCHES } from './spec';

const config = JSON.parse(readFileSync(new URL('../../../config/showcase.json', import.meta.url), 'utf8'));
const nums = liveNumbers(config);
const FAR = 0, RIGHT = 1;

/** A walker at the key room's entry with what he carries there in ordinary play: the lit torch and the pry bar. */
function atKeyRoom(x: number, z: number, torchLit = true): WalkSimulation {
  const sim = new WalkSimulation(config.seed);
  const s = sim.state;
  s.areaId = '6';
  s.walker.x = x; s.walker.y = -3.5; s.walker.z = z;
  s.tools.inventory.torch.location = 'other_hand';
  s.tools.inventory.torch.lit = torchLit;
  s.tools.inventory.prybar.location = 'main_hand';
  return sim;
}
const stand = (sim: WalkSimulation, x: number, z: number) => { sim.state.walker.x = x; sim.state.walker.z = z; };
const promptTexts = (sim: WalkSimulation) => liveInteractionPrompts(sim.state, nums.eyeHeightM).map((p) => p.text);

describe('key room wall torches in ordinary play', () => {
  it('the order of the state, the spec and the unit lights is one order', () => {
    expect(KEYROOM_TORCHES.map((t) => t.id)).toEqual(['torch_far_wall', 'torch_right_wall']);
    expect(new WalkSimulation(config.seed).state.mechanisms.keyRoomWallTorchesLit).toEqual([false, false]);
  });

  it('a press at a wall torch lights that torch alone, with a prompt, and the key stays on the pedestal', () => {
    const sim = atKeyRoom(0.6, -67.0);
    const m = sim.state.mechanisms;
    expect(keyRoomWallTorchInReach(sim.state)).toBe(RIGHT);
    expect(promptTexts(sim)).toContain('E: Light wall torch');
    expect(promptTexts(sim)).not.toContain('E: Take the tomb key');
    expect(interactLive(sim, nums).action).toBe('light_keyroom_torch');
    expect(m.keyRoomWallTorchesLit).toEqual([false, true]);
    expect(m.keyTaken).toBe(false);
    expect(m.keyRoomTrapActive).toBe(false);
    expect(promptTexts(sim)).not.toContain('E: Light wall torch');

    stand(sim, -1.3, -69.0);
    expect(keyRoomWallTorchInReach(sim.state)).toBe(FAR);
    expect(interactLive(sim, nums).action).toBe('light_keyroom_torch');
    expect(m.keyRoomWallTorchesLit).toEqual([true, true]);
    expect(m.keyTaken).toBe(false);

    // Both burn: the next press at the same place takes the key, as before.
    expect(keyRoomWallTorchInReach(sim.state)).toBe(-1);
    expect(interactLive(sim, nums).action).toBe('take_key');
    expect(m.keyRoomTrapActive).toBe(true);
  });

  it('needs the lit torch in a hand, and the walker in reach', () => {
    const unlit = atKeyRoom(0.6, -67.0, false);
    expect(keyRoomWallTorchInReach(unlit.state)).toBe(-1);
    expect(promptTexts(unlit)).not.toContain('E: Light wall torch');
    expect(interactLive(unlit, nums).action).toBe('take_key');
    expect(unlit.state.mechanisms.keyRoomWallTorchesLit).toEqual([false, false]);

    const dropped = atKeyRoom(0.6, -67.0);
    dropped.state.tools.inventory.torch.location = 'ground';
    dropped.state.tools.positions.torch = [30, -1.2, 50];
    expect(keyRoomWallTorchInReach(dropped.state)).toBe(-1);

    const far = atKeyRoom(-1.8, -66.6);
    const d = KEYROOM_TORCHES.map((t) => Math.hypot(t.flamePos[0] + 1.8, t.flamePos[2] + 66.6));
    expect(Math.min(...d)).toBeGreaterThan(KEYROOM_WALL_TORCH_REACH_M);
    expect(keyRoomWallTorchInReach(far.state)).toBe(-1);
    expect(interactLive(far, nums).action).toBe('take_key');
  });

  it('nearer the key than the torch, the press takes the key, and no prompt offers the torch', () => {
    for (const [x, z] of [[-0.2, -67.6], [-1.2, -68.82]] as const) {
      const sim = atKeyRoom(x, z);
      const nearest = Math.min(...KEYROOM_TORCHES.map((t) => Math.hypot(t.flamePos[0] - x, t.flamePos[2] - z)));
      expect(nearest).toBeLessThan(KEYROOM_WALL_TORCH_REACH_M);
      expect(keyRoomWallTorchInReach(sim.state)).toBe(-1);
      expect(promptTexts(sim)).not.toContain('E: Light wall torch');
      expect(interactLive(sim, nums).action).toBe('take_key');
      expect(sim.state.mechanisms.keyRoomWallTorchesLit).toEqual([false, false]);
    }
  });

  it('the prompt and the press agree at every standing place in the room', () => {
    for (const keyOnPedestal of [true, false]) {
      for (let x = -1.8; x <= 1.8; x += 0.2) for (let z = -69.8; z <= -66.2; z += 0.2) {
        const sim = atKeyRoom(x, z);
        if (!keyOnPedestal) { sim.state.tools.inventory.key.location = 'rides_at'; sim.state.mechanisms.keyTaken = true; }
        const offered = promptTexts(sim).includes('E: Light wall torch');
        const action = interactLive(sim, nums).action;
        expect(action === 'light_keyroom_torch').toBe(offered);
      }
    }
  });

  it('with the trap running, the press at the gears jams them first; after pulling the pry bar free, the torch is lit', () => {
    const sim = atKeyRoom(-0.6, -67.4);
    const m = sim.state.mechanisms;
    expect(interactLive(sim, nums).action).toBe('take_key');
    stand(sim, -1.5, -68.6);
    expect(keyRoomWallTorchInReach(sim.state)).toBe(-1);
    expect(promptTexts(sim)).toEqual(['E: Jam gears with pry bar']);
    expect(interactLive(sim, nums).action).toBe('jam_gears');
    expect(m.keyRoomGearsJammed).toBe(true);
    // While the pry bar stays wedged in the gears (lifting or ready to pull), the wall torch yields to the gears (Job 494tw).
    expect(keyRoomWallTorchInReach(sim.state)).toBe(-1);
    while (m.keyRoomDoorDropProgress > 0) sim.stepOneTick();
    expect(promptTexts(sim)).toEqual(['E: Take pry bar — doors stay open']);
    expect(interactLive(sim, nums).action).toBe('pull_prybar_from_gears');
    expect(keyRoomWallTorchInReach(sim.state)).toBe(FAR);
    expect(promptTexts(sim)).toEqual(['E: Light wall torch']);
    expect(interactLive(sim, nums).action).toBe('light_keyroom_torch');
    expect(m.keyRoomWallTorchesLit).toEqual([true, false]);
  });

  it('a session: the hand takes what lies in its reach first, and a use lights the wall torch', () => {
    const sim = atKeyRoom(0.6, -67.0);
    const s = sim.state;
    // The pry bar lies on the floor by the walker; the hand is on it.
    s.tools.inventory.prybar.location = 'ground';
    s.tools.positions.prybar = [0.7, -3.42, -67.1];
    expect(interactLive(sim, nums, { hand: 'main', at: [0.7, -3.3, -67.1] }).action).toBe('pickup');
    expect(s.mechanisms.keyRoomWallTorchesLit).toEqual([false, false]);
    expect(interactLive(sim, nums, { hand: 'other', at: [1.1, -1.5, -67.3], useOnly: true }).action).toBe('light_keyroom_torch');
    expect(s.mechanisms.keyRoomWallTorchesLit).toEqual([false, true]);
    // A grip with nothing in the hand's reach lights the other torch, where the walker stands at it.
    stand(sim, -1.3, -69.4);
    expect(interactLive(sim, nums, { hand: 'other', at: [-1.4, -1.6, -69.7] }).action).toBe('light_keyroom_torch');
    expect(s.mechanisms.keyRoomWallTorchesLit).toEqual([true, true]);
    expect(s.mechanisms.keyTaken).toBe(false);
  });

  it('a wall torch he lit stays lit after the ceiling set-back', () => {
    const sim = atKeyRoom(0.6, -67.0);
    const m = sim.state.mechanisms;
    interactLive(sim, nums);
    stand(sim, -0.6, -67.4);
    expect(interactLive(sim, nums).action).toBe('take_key');
    for (let i = 0; i < 37 * nums.tickHz && sim.state.danger.setBackCount === 0; i++) sim.stepOneTick();
    expect(sim.state.danger.lastSetBack?.id).toBe('sb_keyroom_ceiling');
    expect(m.keyTaken).toBe(false);
    expect(m.keyRoomWallTorchesLit).toEqual([false, true]);
  });
});

describe('the key is taken from inside the key room only', () => {
  it('from the far ledge, at the set-back point, the press takes nothing', () => {
    const sim = atKeyRoom(0, -65.0);
    const key = sim.state.tools.positions.key;
    expect(Math.hypot(key[0] - 0, key[2] + 65.0)).toBeLessThan(3.2);
    expect(interactLive(sim, nums).action).toBe('none');
    expect(sim.state.mechanisms.keyTaken).toBe(false);
    expect(sim.state.tools.inventory.key.location).toBe('pedestal');
  });

  it('under the entry slab the press takes nothing; a step inside it takes the key', () => {
    const sim = atKeyRoom(0, -65.85);
    expect(interactLive(sim, nums).action).toBe('none');
    stand(sim, 0, -66.3);
    expect(interactLive(sim, nums, undefined).action).toBe('light_keyroom_torch');
    expect(interactLive(sim, nums).action).toBe('take_key');
    expect(sim.state.mechanisms.keyRoomDoorsDropped).toBe(true);
  });

  it('from the gallery side of the far slab the press takes nothing', () => {
    const sim = atKeyRoom(0, -70.6);
    sim.state.areaId = '7';
    const key = sim.state.tools.positions.key;
    expect(Math.hypot(key[0], key[2] + 70.6)).toBeLessThan(3.2);
    expect(interactLive(sim, nums).action).toBe('none');
  });
});

describe('key room wall torches in a session: the hand with the lit torch touches the wall torch', () => {
  const session = sessionNumbers(config);
  const colliders = buildLayoutColliders();
  const hand = (position: [number, number, number]): SessionHandSample => ({
    kind: 'controller', position, quaternion: [0, 0, 0, 1], squeeze: 0, pinch: 0, stick: [0, 0], stickPressed: false,
  });
  const head = { position: [0, 1.6, 0] as [number, number, number], quaternion: [0, 0, 0, 1] as [number, number, number, number] };
  /** One frame with the other hand (the left: the torch's) held at a point of the world; the main hand at the side. */
  function frameWithTorchHandAt(sim: WalkSimulation, world: readonly number[]) {
    const rig = newSessionRigState();
    const rest: SessionSample = { head, left: hand([-0.2, 1.2, -0.3]), right: hand([0.2, 1.0, -0.2]) };
    const w = sim.state.walker;
    const o = sessionToWorld(rig, rest, w, [0, 0, 0]);
    const ex = sessionToWorld(rig, rest, w, [1, 0, 0]);
    const ez = sessionToWorld(rig, rest, w, [0, 0, 1]);
    const dx = world[0] - o[0], dz = world[2] - o[2];
    const local: [number, number, number] = [
      dx * (ex[0] - o[0]) + dz * (ex[2] - o[2]),
      world[1] - o[1],
      dx * (ez[0] - o[0]) + dz * (ez[2] - o[2]),
    ];
    return stepSessionFrame(sim, colliders, nums, session, rig, { ...rest, left: hand(local) }, 1);
  }
  const flameOf = (i: number) => KEYROOM_TORCHES[i].flamePos;
  const below = (i: number, dy: number) => [flameOf(i)[0], flameOf(i)[1] - dy, flameOf(i)[2]];

  it('a touch lights that torch alone, with no press; a hand away from it lights nothing', () => {
    const sim = atKeyRoom(0.7, -67.3);
    const m = sim.state.mechanisms;
    expect(frameWithTorchHandAt(sim, below(RIGHT, KEYROOM_WALL_TORCH_TOUCH_M + 0.2)).actions).toEqual([]);
    expect(m.keyRoomWallTorchesLit).toEqual([false, false]);
    const frame = frameWithTorchHandAt(sim, below(RIGHT, 0.5));
    expect(frame.actions.map((a) => [a.hand, a.kind, a.action])).toEqual([['other', 'use', 'light_keyroom_torch']]);
    expect(m.keyRoomWallTorchesLit).toEqual([false, true]);
    expect(m.keyTaken).toBe(false);
    // Lit already: the same touch does nothing more.
    expect(frameWithTorchHandAt(sim, below(RIGHT, 0.5)).actions).toEqual([]);
    stand(sim, -1.3, -69.3);
    expect(frameWithTorchHandAt(sim, below(FAR, 0.4)).actions.map((a) => a.action)).toEqual(['light_keyroom_torch']);
    expect(m.keyRoomWallTorchesLit).toEqual([true, true]);
    expect(sim.state.events.filter((e) => e.detail.startsWith('key room wall torch lit')).length).toBe(2);
  });

  it('no touch lights it with the torch unlit, on the belt, or in the empty hand', () => {
    const unlit = atKeyRoom(0.7, -67.3, false);
    expect(frameWithTorchHandAt(unlit, below(RIGHT, 0.3)).actions).toEqual([]);
    const belt = atKeyRoom(0.7, -67.3);
    belt.state.tools.inventory.torch.location = 'rides_at';
    expect(frameWithTorchHandAt(belt, below(RIGHT, 0.3)).actions).toEqual([]);
    // The torch is in the main hand, which rests at the side: the empty other hand at the flame lights nothing.
    const wrongHand = atKeyRoom(0.7, -67.3);
    wrongHand.state.tools.inventory.torch.location = 'main_hand';
    wrongHand.state.tools.inventory.prybar.location = 'rides_at';
    expect(frameWithTorchHandAt(wrongHand, below(RIGHT, 0.3)).actions).toEqual([]);
    for (const sim of [unlit, belt, wrongHand]) expect(sim.state.mechanisms.keyRoomWallTorchesLit).toEqual([false, false]);
  });
});

describe('the key room unit lights each wall torch on its own', () => {
  it('one lit: its light and flame are on, the other is dark; both lights stay in the scene', () => {
    const unit = buildKeyroomUnit({ seed: 7, tier: 'rough', torchesLit: false });
    const flame = (i: number) => unit.group.getObjectByName(`keyroom_torch_flame_core_${i}`)!;
    unit.update(0.5);
    expect(unit.lights.map((l) => l.intensity)).toEqual([0, 0]);

    unit.setTorchesLit([false, true]);
    unit.update(0.5);
    expect(unit.lights[FAR].intensity).toBe(0);
    expect(unit.lights[RIGHT].intensity).toBeGreaterThan(2.0);
    expect(unit.lights.every((l) => l.visible)).toBe(true);
    expect(flame(FAR).visible).toBe(false);
    expect(flame(RIGHT).visible).toBe(true);

    unit.setTorchesLit([true, true]);
    unit.update(0.5);
    expect(unit.lights[FAR].intensity).toBeGreaterThan(1.5);
    expect(flame(FAR).visible).toBe(true);

    unit.setTorchesLit(false);
    expect(unit.lights.map((l) => l.intensity)).toEqual([0, 0]);
    unit.setTorchesLit(true);
    unit.update(0.5);
    expect(unit.lights.every((l) => l.intensity > 1.5)).toBe(true);
    unit.dispose();
  });
});
