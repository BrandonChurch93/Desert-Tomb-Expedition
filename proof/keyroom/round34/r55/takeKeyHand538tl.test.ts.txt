// Job 494vh (Key Room). Rulings 538tl and 538to (lead, Dec 23, 2026), pinned from the Key Room's side.
// 538tl: "take_key gives the key to the hand that took it; the other hand keeps what it holds."
// 538to: desktop, a lit torch in one hand and the pry bar in the other: the key goes by the pry bar's hand and the bar
//        goes to its riding place; accepted on two terms: the bar can be had again afterwards, and the torch does not
//        move from its hand.
// The fix itself is the Hands helper's (job 494um, src/walk/simulation.ts take_key); this file changes no game code.
// Without that fix (the 117th join) the left-taker rows and the desktop torch-in-main_hand row of 538tl fail.
import { describe, expect, it, vi } from 'vitest';
import showcaseConfig from '../../../config/showcase.json';
vi.mock('../../hands/tools', async (orig) => {
  const m = (await orig()) as typeof import('../../hands/tools');
  return { ...m, pickUpTool: vi.fn(m.pickUpTool) };
});
import { pickUpTool, stepToolSystem } from '../../hands/tools';
import { buildLayoutColliders } from '../../scenes/colliders';
import { interactLive, liveNumbers, stepLiveTicks } from '../../walk/live-step';
import { newSessionRigState, sessionNumbers, stepSessionFrame, type SessionSample } from '../../walk/session-input';
import { WalkSimulation } from '../../walk/simulation';
import { KEYROOM_PEDESTAL } from './spec';

const live = liveNumbers(showcaseConfig);
const sess = sessionNumbers(showcaseConfig);
const colliders = buildLayoutColliders();
const spy = vi.mocked(pickUpTool);
type V3 = [number, number, number];

function worldToLocal(sim: WalkSimulation, w: readonly [number, number, number]): V3 {
  const s = sim.state;
  const dx = w[0] - s.walker.x;
  const dy = w[1] - s.walker.y;
  const dz = w[2] - s.walker.z;
  const cy = Math.cos(s.walker.yaw);
  const sy = Math.sin(s.walker.yaw);
  return [dx * cy - dz * sy, dy, dx * sy + dz * cy];
}

function sample(kind: 'controller' | 'hand', leftPos: V3, rightPos: V3, leftGrab: number, rightGrab: number): SessionSample {
  const hand = (position: V3, g: number) => ({
    kind,
    position,
    quaternion: [0, 0, 0, 1] as [number, number, number, number],
    squeeze: kind === 'controller' ? g : 0,
    pinch: kind === 'hand' ? g : 0,
    stick: [0, 0] as [number, number],
    stickPressed: false,
  });
  return { head: { position: [0, live.eyeHeightM, 0], quaternion: [0, 0, 0, 1] }, left: hand(leftPos, leftGrab), right: hand(rightPos, rightGrab) } as SessionSample;
}

/** The walker at the key's pedestal with the lit torch in the named hand (the page's "main_hand" is the right hand). */
function atPedestal(torchHand: 'main' | 'other'): WalkSimulation {
  const sim = new WalkSimulation(42);
  const s = sim.state;
  s.areaId = '6';
  s.walker.x = KEYROOM_PEDESTAL.center[0];
  s.walker.y = -3.5;
  s.walker.z = -67.3;
  s.walker.yaw = 0;
  pickUpTool(s.tools, 'torch', torchHand);
  s.tools.inventory.torch.lit = true;
  stepToolSystem(s.tools, 0, [s.walker.x, s.walker.y, s.walker.z], live.eyeHeightM, true);
  return sim;
}

const keyHands = () => spy.mock.calls.filter((c) => c[1] === 'key').map((c) => c[2]);

describe('Ruling 538tl: take_key gives the key to the hand that took it; the other hand keeps what it holds', () => {
  for (const kind of ['controller', 'hand'] as const) {
    for (const taker of ['left', 'right'] as const) {
      it(`${kind}: the ${taker} hand takes the key, the other hand keeps its lit torch`, () => {
        const torchHand = taker === 'left' ? 'main' : 'other';
        const sim = atPedestal(torchHand);
        const inv = sim.state.tools.inventory;
        const st = newSessionRigState();
        const keyLocal = worldToLocal(sim, KEYROOM_PEDESTAL.keyCenter);
        const idle: V3 = taker === 'left' ? [0.25, 1.15, -0.35] : [-0.25, 1.15, -0.35];
        // the torch hand stays shut (grab 1) the whole time; the taking hand opens, shuts on the key, opens again
        const mk = (g: number) => (taker === 'left' ? sample(kind, keyLocal, idle, g, 1) : sample(kind, idle, keyLocal, 1, g));
        stepSessionFrame(sim, colliders, live, sess, st, mk(0), 1);
        spy.mockClear();
        const grab = stepSessionFrame(sim, colliders, live, sess, st, mk(1), 1);
        const takeAction = grab.actions.find((a) => a.action === 'take_key') as { hand?: string } | undefined;
        expect(takeAction).toBeDefined();
        expect(takeAction?.hand).toBe(taker === 'left' ? 'other' : 'main');
        expect(keyHands()).toEqual([taker === 'left' ? 'other' : 'main']);
        expect(inv.torch.location).toBe(`${torchHand}_hand`);
        const letGo = stepSessionFrame(sim, colliders, live, sess, st, mk(0), 1);
        expect(letGo.actions.some((a) => a.action.includes('drop'))).toBe(false);
        for (let i = 0; i < 120; i++) {
          const f = stepSessionFrame(sim, colliders, live, sess, st, mk(0), 1);
          expect(f.actions.some((a) => a.action.includes('drop'))).toBe(false);
          expect(inv.torch.location).toBe(`${torchHand}_hand`);
        }
        expect(inv.torch.lit).toBe(true);
        expect(inv.key.location).toBe('rides_at');
        expect(sim.state.mechanisms.keyTaken).toBe(true);
      });
    }
  }

  for (const torchHand of ['main', 'other'] as const) {
    it(`desktop keys: E takes the key by the free hand, the lit torch stays in ${torchHand}_hand`, () => {
      const sim = atPedestal(torchHand);
      const inv = sim.state.tools.inventory;
      spy.mockClear();
      const res = interactLive(sim, live);
      expect(res.action).toBe('take_key');
      expect(keyHands()).toEqual([torchHand === 'main' ? 'other' : 'main']);
      expect(inv.torch.location).toBe(`${torchHand}_hand`);
      expect(inv.torch.lit).toBe(true);
      expect(inv.key.location).toBe('rides_at');
    });
  }
});

describe('Ruling 538to: desktop keys, the lit torch in one hand and the pry bar in the other at the key', () => {
  for (const torchHand of ['other', 'main'] as const) {
    const barHand = torchHand === 'main' ? 'other' : 'main';
    it(`torch in ${torchHand}_hand, pry bar in ${barHand}_hand: the bar rides, is used again at the gears${torchHand === 'other' ? ' and pulled back into its hand' : ''}, the torch never moves`, () => {
      const sim = atPedestal(torchHand);
      const s = sim.state;
      const inv = s.tools.inventory;
      pickUpTool(s.tools, 'prybar', barHand);
      stepToolSystem(s.tools, 0, [s.walker.x, s.walker.y, s.walker.z], live.eyeHeightM, true);
      expect(inv.prybar.location).toBe(`${barHand}_hand`);
      const torchUnmoved = () => {
        expect(inv.torch.location).toBe(`${torchHand}_hand`);
        expect(inv.torch.lit).toBe(true);
      };
      const still = { forward: 0, right: 0, turn: 0, run: false };

      // the take: the key passes by the pry bar's hand, the bar goes to its riding place
      spy.mockClear();
      const take = interactLive(sim, live);
      expect(take.action).toBe('take_key');
      expect(keyHands()).toEqual([barHand]);
      expect(inv.key.location).toBe('rides_at');
      expect(inv.prybar.location).toBe('rides_at');
      expect(s.mechanisms.keyRoomTrapActive).toBe(true);
      torchUnmoved();

      // term 1: the bar is had again. The desktop has no key that draws a riding thing; E uses it from where it rides.
      s.walker.x = -1.9;
      s.walker.z = -68.8;
      const jam = interactLive(sim, live);
      expect(jam.action).toBe('jam_gears');
      expect(inv.prybar.location).toBe('gear_recess');
      expect(s.mechanisms.keyRoomGearsJammed).toBe(true);
      torchUnmoved();
      for (let i = 0; i < 1200 && s.mechanisms.keyRoomDoorDropProgress > 0; i++) {
        stepLiveTicks(sim, colliders, live, still, 1);
        torchUnmoved();
      }
      expect(s.mechanisms.keyRoomDoorDropProgress).toBe(0);
      expect(s.danger.setBackCount).toBe(0);
      if (torchHand === 'main') {
        // This mirrored state is not reached by the desktop keys (the desktop takes the torch into "other_hand" only);
        // the desktop pull asks for the main hand (src/walk/live-step.ts), so it is left out here: a finding, not pinned.
        return;
      }
      const pull = interactLive(sim, live);
      expect(pull.action).toBe('pull_prybar_from_gears');
      expect(inv.prybar.location).toBe(`${barHand}_hand`);

      // term 2: the torch does not move from its hand, through the take, the jam, the lift and the pull
      torchUnmoved();
      stepLiveTicks(sim, colliders, live, still, 120);
      torchUnmoved();
      expect(inv.prybar.location).toBe(`${barHand}_hand`);
      expect(s.danger.setBackCount).toBe(0);
    });
  }
});
