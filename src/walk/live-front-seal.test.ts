// The tomb front's door seal in hand play (Ruling 538ly; src/walk/STATE-TABLE.md, Tomb door and sun disc, Pick-up
// messages): the sun disc locks into the slab (SP15), and the way-forward words show on reaching the shut seal and
// clear on leaving it, with no press.
// Unseeded unless a test's name says SEEDED: every walker starts at the camp's start state and is moved only by the
// live step (mouse look, the forward and side keys) and the take / use / let-go presses, as a person's input would.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { WalkSimulation } from './simulation';
import {
  IRON_HOLDER_DESKTOP_REACH_M,
  dropHeldLive,
  interactLive,
  liveInteractionPrompts,
  liveNumbers,
  stepLiveTicks,
} from './live-step';
import { buildLayoutColliders, type BoxCollider } from '../scenes/colliders';
import { IRON_TORCH_HOLDERS, MESSAGE_VISUAL_STYLE } from '../hands/tools';

const showcaseConfig = JSON.parse(readFileSync(new URL('../../config/showcase.json', import.meta.url), 'utf8'));
const nums = liveNumbers(showcaseConfig);

function start() {
  return { sim: new WalkSimulation(showcaseConfig.seed, nums.tickHz), colliders: buildLayoutColliders() };
}
type W = ReturnType<typeof start>;

/** The page's own collider switch for the tomb door slab and the escape-only solids (src/scenes/blockoutCore.ts). */
function sync(w: W): void {
  const m = w.sim.state.mechanisms;
  for (const c of w.colliders as BoxCollider[]) {
    if (c.escapeOnly) c.active = m.escapeActive;
    else if (c.areaId === '2' && (/^Door slab with the socket ring/i.test(c.name) || /^Socket ring on the door slab/i.test(c.name))) {
      c.active = m.tombDoorOpenProgress < 0.85;
    }
  }
}

function idle(w: W, seconds: number): void {
  for (let i = 0; i < Math.round(seconds * nums.tickHz); i++) {
    stepLiveTicks(w.sim, w.colliders, nums, { forward: 0, right: 0, turn: 0, run: false }, 1);
    sync(w);
  }
}

/** Mouse look toward the point and the forward key, a tick at a time; held up by a thing, the side keys, then on. */
function walkTo(w: W, tx: number, tz: number, run = true, maxSeconds = 200): boolean {
  const s = w.sim.state;
  let best = Infinity, bestTick = s.tick, sidesteps = 0;
  for (let i = 0; i < maxSeconds * nums.tickHz; i++) {
    const dx = tx - s.walker.x, dz = tz - s.walker.z;
    const d = Math.hypot(dx, dz);
    if (d < 0.12) return true;
    stepLiveTicks(w.sim, w.colliders, nums, { forward: 1, right: 0, turn: 0, run, yawDelta: Math.atan2(-dx, -dz) - s.walker.yaw }, 1);
    sync(w);
    if (d < best - 0.004) { best = d; bestTick = s.tick; }
    if (s.tick - bestTick > 0.5 * nums.tickHz) {
      if (sidesteps >= 8) return false;
      const side = sidesteps % 2 === 0 ? 1 : -1;
      const ticks = Math.round((0.7 + 0.5 * Math.floor(sidesteps / 2)) * nums.tickHz);
      for (let k = 0; k < ticks; k++) {
        stepLiveTicks(w.sim, w.colliders, nums, { forward: 0.25, right: side, turn: 0, run: false }, 1);
        sync(w);
      }
      sidesteps += 1; best = Infinity; bestTick = s.tick;
    }
  }
  return false;
}

const press = (w: W, by?: Parameters<typeof interactLive>[2]) => { const r = interactLive(w.sim, nums, by); sync(w); return r.action; };
const letGo = (w: W) => dropHeldLive(w.sim, w.colliders, nums).action;
const prompts = (w: W, inSession = false) => liveInteractionPrompts(w.sim.state, nums.eyeHeightM, inSession).map((p) => p.text);
const sealWords = (w: W) => w.sim.state.tools.doorSealMessages.map((m) => m.text);
const walk = (w: W, legs: readonly (readonly [number, number])[]) => {
  for (const [x, z] of legs) expect(walkTo(w, x, z)).toBe(true);
};

const CRATE: readonly [number, number] = [22.987, 54.946];
const LAMP: readonly [number, number] = [24.795, 52.949];
const MOUTH: readonly [number, number] = [4.589, 28.553];
/** On the canyon's axis, 8.9 m from the seal: not at it. */
const AWAY: readonly [number, number] = [0, 10];
/** 2.8 m from the seal at [0, 1.1]: reached, the slab still out of arm's length. */
const REACHED: readonly [number, number] = [0, 3.9];
const SEAL: readonly [number, number] = [0, 1.1];
/** Beside the canyon's axis: 3.2 m from the seal (out of its 3.0 m reach), 2.75 m from the iron stake at [0.85, 1.1]. */
const SIDE: readonly [number, number] = [2.0, 3.6];

const STILL_AT_CAMP = [
  'Your torch is still at the camp.',
  'Your pry bar is still at the camp.',
  'Your sun disc is still at the camp.',
];

describe('the tomb front door seal, by hand', () => {
  it('nothing taken: the three "still at the camp" lines show on reaching the shut seal with no press, clear on leaving, and show again on coming back', () => {
    const w = start();
    walk(w, [MOUTH, [0, 22], AWAY]);
    expect(sealWords(w)).toEqual([]);
    walk(w, [REACHED]);
    expect(sealWords(w)).toEqual(STILL_AT_CAMP);
    expect(w.sim.state.tools.doorSealMessages.every((m) => m.kind === 'leftBehind' && m.atReadingDistance)).toBe(true);
    // No press was made: the seal is not brushed and no gate check of a press is on record.
    expect(w.sim.state.lastDoorSealCheck).toBeNull();
    expect(w.sim.state.mechanisms.doorSealBrushed).toBe(false);
    idle(w, 5);
    expect(sealWords(w)).toEqual(STILL_AT_CAMP);
    walk(w, [AWAY]);
    expect(sealWords(w)).toEqual([]);
    walk(w, [MOUTH]);
    expect(sealWords(w)).toEqual([]);
    walk(w, [[0, 22], AWAY, REACHED]);
    expect(sealWords(w)).toEqual(STILL_AT_CAMP);
  });

  it('one tool taken at the camp: its line is not among the words at the seal', () => {
    const w = start();
    walk(w, [CRATE]);
    expect(press(w)).toBe('pickup');
    const inv = w.sim.state.tools.inventory;
    const taken = (['torch', 'prybar', 'disc'] as const).filter((id) => inv[id].everPickedUp);
    expect(taken).toHaveLength(1);
    const lineOf = { torch: STILL_AT_CAMP[0], prybar: STILL_AT_CAMP[1], disc: STILL_AT_CAMP[2] } as const;
    // By the lamp's spot, the way out of the camp the other walks take; the lamp is not pressed.
    walk(w, [LAMP, MOUTH, [0, 22], AWAY, REACHED]);
    expect(sealWords(w)).toEqual(STILL_AT_CAMP.filter((t) => t !== lineOf[taken[0]!]));
  });

  it('all taken, the pry bar let go at the canyon mouth: "Pick up your pry bar." shows on reaching the seal, clears on leaving, and is gone for good once the bar is taken up', () => {
    const w = start();
    walk(w, [CRATE]);
    expect([press(w), press(w), press(w)]).toEqual(['pickup', 'pickup', 'pickup']);
    walk(w, [LAMP]);
    expect(press(w)).toBe('light_torch');
    walk(w, [MOUTH]);
    letGo(w);
    expect(w.sim.state.tools.inventory.prybar.location).toBe('ground');
    walk(w, [[0, 22], AWAY]);
    expect(sealWords(w)).toEqual([]);
    walk(w, [REACHED]);
    expect(sealWords(w)).toEqual(['Pick up your pry bar.']);
    walk(w, [AWAY]);
    expect(sealWords(w)).toEqual([]);
    // Back for the bar, by hand.
    const bar = w.sim.state.tools.positions.prybar;
    walk(w, [[0, 22], [bar[0], bar[2] - 1.0]]);
    expect(press(w)).toBe('pickup');
    expect(w.sim.state.tools.inventory.prybar.location).not.toBe('ground');
    walk(w, [[0, 22], AWAY, REACHED]);
    expect(sealWords(w)).toEqual([]);
  });

  it('the sun disc locks into the slab on the turn (SP15), stays there as the walker goes in, and the opened seal takes no further press', () => {
    const w = start();
    walk(w, [CRATE]);
    expect([press(w), press(w), press(w)]).toEqual(['pickup', 'pickup', 'pickup']);
    walk(w, [LAMP]);
    expect(press(w)).toBe('light_torch');
    walk(w, [MOUTH, [0, 22], AWAY, [0, 7], SEAL]);
    const s = w.sim.state;
    // All with the walker: reaching the seal shows no words.
    expect(sealWords(w)).toEqual([]);
    expect(s.tools.inventory.disc.location).toBe('rides_at');
    expect(press(w)).toBe('door_open');
    expect(s.mechanisms.doorSunDiscTurned).toBe(true);
    expect(s.tools.inventory.disc.location).toBe('door_slab_embedded');
    expect(s.tools.positions.disc).toEqual([0, 0.9, 0.32]);
    expect(sealWords(w)).toEqual([]);
    // A second and third press at the open seal neither opens nor blocks, and asks for no disc.
    for (let i = 0; i < 2; i++) {
      const again = press(w);
      expect(again).not.toBe('door_open');
      expect(again).not.toBe('door_blocked');
      expect(s.tools.inventory.disc.location).toBe('door_slab_embedded');
      expect(sealWords(w)).toEqual([]);
    }
    idle(w, 8.2);
    expect(s.mechanisms.tombDoorOpenProgress).toBeGreaterThanOrEqual(0.85);
    expect(walkTo(w, 0, -2.4, false)).toBe(true);
    expect(s.areaId).toBe('3');
    expect(s.tools.inventory.disc.location).toBe('door_slab_embedded');
    const allWords = [...s.tools.activeMessages, ...s.tools.doorSealMessages].map((m) => m.text);
    expect(allWords.filter((t) => /sun disc/i.test(t))).toEqual([]);
    // The walker's other things are still his.
    expect(['main_hand', 'other_hand', 'rides_at']).toContain(s.tools.inventory.torch.location);
    expect(['main_hand', 'other_hand', 'rides_at']).toContain(s.tools.inventory.prybar.location);
  });

  it('headset hands: a use press of one hand at the seal turns the disc and locks it into the slab', () => {
    const w = start();
    walk(w, [CRATE]);
    expect([press(w), press(w), press(w)]).toEqual(['pickup', 'pickup', 'pickup']);
    walk(w, [LAMP]);
    expect(press(w)).toBe('light_torch');
    walk(w, [MOUTH, [0, 22], AWAY, [0, 7], SEAL]);
    const s = w.sim.state;
    expect(press(w, { hand: 'main', at: [0, s.walker.y + 1.1, s.walker.z - 0.4], useOnly: true })).toBe('door_open');
    expect(s.tools.inventory.disc.location).toBe('door_slab_embedded');
  });

  it('a press with a tool missing blocks; the words then clear on leaving the seal (they used to stay for good)', () => {
    const w = start();
    walk(w, [MOUTH, [0, 22], AWAY, [0, 7], SEAL]);
    expect(press(w)).toBe('door_blocked');
    expect(w.sim.state.tools.inventory.disc.location).toBe('camp_crate');
    expect(sealWords(w)).toEqual(STILL_AT_CAMP);
    walk(w, [AWAY]);
    expect(sealWords(w)).toEqual([]);
  });

  it('desktop keys, the iron stake beside the seal: the let-go key stands the torch in it, the use key then turns the disc, and after the door is open the use key takes the torch back', () => {
    const holder = IRON_TORCH_HOLDERS.find((h) => h.isDoorSealHolder)!;
    expect(holder.id).toBe('holder_door_seal');
    const w = start();
    walk(w, [CRATE]);
    expect([press(w), press(w), press(w)]).toEqual(['pickup', 'pickup', 'pickup']);
    walk(w, [LAMP]);
    expect(press(w)).toBe('light_torch');
    walk(w, [MOUTH, [0, 22], AWAY]);
    const s = w.sim.state;
    const inv = s.tools.inventory;
    // Far from any holder there is no such prompt, and (next test) the let-go key drops as it always did.
    expect(prompts(w)).not.toContain('Q: Stand torch in holder');
    walk(w, [[0, 7], SEAL]);
    expect(Math.hypot(holder.position[0] - s.walker.x, holder.position[2] - s.walker.z)).toBeLessThan(IRON_HOLDER_DESKTOP_REACH_M);
    expect(prompts(w)).toContain('Q: Stand torch in holder');
    expect(prompts(w, true)).toEqual([]);
    const barBefore = inv.prybar.location;
    expect(letGo(w)).toBe('place_in_holder');
    expect(s.tools.torchHolderId).toBe('holder_door_seal');
    expect(inv.torch.location).toBe('door_seal_holder');
    expect(inv.torch.lit).toBe(true);
    expect(s.tools.positions.torch).toEqual([...holder.position]);
    // The pry bar was not the thing let go.
    expect(inv.prybar.location).toBe(barBefore);
    idle(w, 1);
    // The torch in the stake counts as with the walker: no words, and no offer to take it while the seal is shut.
    expect(sealWords(w)).toEqual([]);
    expect(prompts(w)).not.toContain('E: Take torch');
    expect(press(w)).toBe('door_open');
    expect(inv.torch.location).toBe('door_seal_holder');
    expect(inv.disc.location).toBe('door_slab_embedded');
    idle(w, 8.2);
    expect(prompts(w)).toContain('E: Take torch');
    expect(press(w)).toBe('pickup');
    expect(s.tools.torchHolderId).toBeNull();
    expect(['main_hand', 'other_hand']).toContain(inv.torch.location);
    expect(inv.torch.lit).toBe(true);
    expect(walkTo(w, 0, -2.4, false)).toBe(true);
    expect(s.areaId).toBe('3');
  });

  it('desktop keys: the torch stood in the stake is taken back with the use key from outside the shut seal\'s reach; away from every holder the let-go key drops what the main hand holds', () => {
    const w = start();
    walk(w, [CRATE]);
    expect([press(w), press(w), press(w)]).toEqual(['pickup', 'pickup', 'pickup']);
    walk(w, [LAMP]);
    expect(press(w)).toBe('light_torch');
    walk(w, [MOUTH, [0, 22], AWAY, [0, 7], SEAL]);
    const s = w.sim.state;
    expect(letGo(w)).toBe('place_in_holder');
    // Within the shut seal's reach the use key is the seal's (here it opens the door); so step out of it first.
    walk(w, [SIDE]);
    expect(Math.hypot(SEAL[0] - s.walker.x, SEAL[1] - s.walker.z)).toBeGreaterThan(3.0);
    expect(prompts(w)).toContain('E: Take torch');
    expect(press(w)).toBe('pickup');
    expect(s.tools.torchHolderId).toBeNull();
    expect(['main_hand', 'other_hand']).toContain(s.tools.inventory.torch.location);
    expect(s.mechanisms.doorSunDiscTurned).toBe(false);
    // Away from every holder: the let-go key drops, it does not stand the torch anywhere.
    walk(w, [AWAY]);
    const r = letGo(w);
    expect(r).toBe('drop');
    expect(s.tools.torchHolderId).toBeNull();
  });

  it('SEEDED: words put in the same list by a press elsewhere are not touched away from the seal, whatever their kind', () => {
    const word = (kind: 'take' | 'dropped_far_once', text: string) => ({
      thing: 'prybar' as const,
      kind,
      text,
      worldPosition: [0, 1, 0] as [number, number, number],
      atReadingDistance: true,
      strongShadow: true,
      style: MESSAGE_VISUAL_STYLE,
      walkerDistanceM: 0.9,
      opacity: 1,
    });
    const w = start();
    const placed = [word('take', 'Escape route settling — hold a moment'), word('dropped_far_once', 'Pick up your pry bar.')];
    w.sim.state.tools.doorSealMessages = placed.map((p) => ({ ...p }));
    // Standing and walking in the camp and down the canyon, never within the seal's reach: both stay.
    idle(w, 0.5);
    walk(w, [MOUTH, [0, 22], AWAY]);
    expect(sealWords(w)).toEqual(placed.map((p) => p.text));
    // Within the shut seal's reach the list is the gate's own, every tick; out of it again the gate's words go, once.
    walk(w, [REACHED]);
    expect(sealWords(w)).toEqual(STILL_AT_CAMP);
    walk(w, [AWAY]);
    expect(sealWords(w)).toEqual([]);
    // Words placed after leaving are again left alone.
    w.sim.state.tools.doorSealMessages = placed.map((p) => ({ ...p }));
    idle(w, 0.5);
    walk(w, [[0, 22]]);
    expect(sealWords(w)).toEqual(placed.map((p) => p.text));
  });
});
