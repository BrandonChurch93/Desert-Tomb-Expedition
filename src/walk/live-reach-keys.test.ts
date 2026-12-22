// Ruling 538mi item 2: the two reaches of the tomb front's hand play are keys of config/showcase.json
// (walk.reach.doorSealM, walk.reach.ironHolderDesktopM), as built (3.0 m and 1.8 m), and the config governs them:
// the live step, the press, the let-go and the prompts all take them from `liveNumbers(config)`.
// Unseeded: every walker starts at the camp's start state and is moved only by the live step (mouse look, the
// forward and side keys) and the take / use / let-go presses, as a person's input would.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { WalkSimulation } from './simulation';
import {
  LIVE_REACH_AS_BUILT,
  dropHeldLive,
  interactLive,
  liveInteractionPrompts,
  liveNumbers,
  stepLiveTicks,
  type LiveNumbers,
} from './live-step';
import { buildLayoutColliders, type BoxCollider } from '../scenes/colliders';
import { IRON_TORCH_HOLDERS, MESSAGE_VISUAL_STYLE } from '../hands/tools';
import { tidyPressWords } from './press-words';
import { PAGE_CONFIG_KEYS, pickConfig } from '../core/config-pick.mjs';
import { validateConfig } from '../core/config-rules.mjs';

const showcaseConfig = JSON.parse(readFileSync(new URL('../../config/showcase.json', import.meta.url), 'utf8'));
const NUMS = liveNumbers(showcaseConfig);

function start() {
  return { sim: new WalkSimulation(showcaseConfig.seed, NUMS.tickHz), colliders: buildLayoutColliders() };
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

/** Mouse look toward the point and the forward key, a tick at a time; held up by a thing, the side keys, then on. */
function walkTo(w: W, nums: LiveNumbers, tx: number, tz: number, run = true, maxSeconds = 200): boolean {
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

const press = (w: W, n: LiveNumbers) => { const r = interactLive(w.sim, n); sync(w); return r.action; };
const letGo = (w: W, n: LiveNumbers) => dropHeldLive(w.sim, w.colliders, n).action;
const promptsWith = (w: W, n?: LiveNumbers) =>
  (n ? liveInteractionPrompts(w.sim.state, NUMS.eyeHeightM, false, n) : liveInteractionPrompts(w.sim.state, NUMS.eyeHeightM)).map((p) => p.text);
const sealWords = (w: W) => w.sim.state.tools.doorSealMessages.map((m) => m.text);
const walk = (w: W, n: LiveNumbers, legs: readonly (readonly [number, number])[]) => {
  for (const [x, z] of legs) expect(walkTo(w, n, x, z)).toBe(true);
};

const CRATE: readonly [number, number] = [22.987, 54.946];
const LAMP: readonly [number, number] = [24.795, 52.949];
const MOUTH: readonly [number, number] = [4.589, 28.553];
/** On the canyon's axis, 8.9 m from the seal at [0, 1.1]. */
const AWAY: readonly [number, number] = [0, 10];
/** 2.8 m from the seal. */
const REACHED: readonly [number, number] = [0, 3.9];
/** 1.5 m from the seal. */
const NEARER: readonly [number, number] = [0, 2.6];
/** Beside the canyon's axis: 3.2 m from the seal, 2.75 m from the iron stake at [0.85, 1.1]. */
const SIDE: readonly [number, number] = [2.0, 3.6];

const STILL_AT_CAMP = [
  'Your torch is still at the camp.',
  'Your pry bar is still at the camp.',
  'Your sun disc is still at the camp.',
];

describe('the two reaches are keys of config/showcase.json (Ruling 538mi item 2)', () => {
  it('the keys hold the numbers as built, and liveNumbers reads them', () => {
    expect(showcaseConfig.walk.reach.doorSealM).toBe(3.0);
    expect(showcaseConfig.walk.reach.ironHolderDesktopM).toBe(1.8);
    expect(NUMS.doorSealReachM).toBe(showcaseConfig.walk.reach.doorSealM);
    expect(NUMS.ironHolderDesktopReachM).toBe(showcaseConfig.walk.reach.ironHolderDesktopM);
  });

  it('the numbers a caller without a config gets are the config\'s own', () => {
    expect(LIVE_REACH_AS_BUILT).toEqual({
      doorSealReachM: showcaseConfig.walk.reach.doorSealM,
      ironHolderDesktopReachM: showcaseConfig.walk.reach.ironHolderDesktopM,
    });
  });

  it('the page carries both keys, and the page hands them to the prompts', () => {
    expect(PAGE_CONFIG_KEYS).toContain('walk.reach.doorSealM');
    expect(PAGE_CONFIG_KEYS).toContain('walk.reach.ironHolderDesktopM');
    expect(pickConfig(showcaseConfig).walk.reach).toEqual({ doorSealM: 3.0, ironHolderDesktopM: 1.8 });
    const engine = readFileSync(new URL('../core/engine.ts', import.meta.url), 'utf8');
    expect(engine).toContain('this.liveReach = liveNumbers(config);');
    expect(engine).toContain('liveInteractionPrompts(s, this.config.walk.eyeHeightM, this.inSession, this.liveReach)');
  });

  it('the config check names a reach that is missing or not above zero', () => {
    const keysOf = (c: unknown) => validateConfig(c).errors.map((e: { key: string }) => e.key);
    expect(keysOf(showcaseConfig).filter((k: string) => k.startsWith('walk.reach'))).toEqual([]);
    const gone = JSON.parse(JSON.stringify(showcaseConfig));
    delete gone.walk.reach.doorSealM;
    expect(keysOf(gone)).toContain('walk.reach.doorSealM');
    const zero = JSON.parse(JSON.stringify(showcaseConfig));
    zero.walk.reach.ironHolderDesktopM = 0;
    expect(keysOf(zero)).toContain('walk.reach.ironHolderDesktopM');
  });

  it('there is no second copy of the two numbers in the live step', () => {
    const code = readFileSync(new URL('./live-step.ts', import.meta.url), 'utf8');
    expect(code).not.toContain('DOOR_SEAL_REACH_M');
    expect(code).not.toContain('IRON_HOLDER_DESKTOP_REACH_M');
    expect(code.match(/doorSealReachM: 3\.0/g)).toHaveLength(1); // the one line of LIVE_REACH_AS_BUILT
  });

  it('there is no second copy of the door seal reach in the press words, and the live step hands the config\'s over (Ruling 538og item 4)', () => {
    const words = readFileSync(new URL('./press-words.ts', import.meta.url), 'utf8');
    expect(words).not.toContain('DOOR_SEAL_REACH_M');
    const code = readFileSync(new URL('./live-step.ts', import.meta.url), 'utf8');
    expect(code).toContain('tidyPressWords(s, n.doorSealReachM)');
    expect(code).not.toContain('tidyPressWords(s)');
  });

  it('the press words\' door zone follows the key: a word 5.5 m from the seal is the seal\'s own only when the reach covers it', () => {
    // a word of a blocked press 5.5 m out from the seal on the floor plan; the walker is 20 m further off, without the thing
    const make = () => {
      const sim = new WalkSimulation(showcaseConfig.seed, NUMS.tickHz);
      const s = sim.state;
      s.tools.doorSealMessages = [{
        thing: 'prybar', kind: 'leftBehind', text: 'k7', worldPosition: [0, 0, 1.1 + 5.5],
        atReadingDistance: true, strongShadow: false, style: MESSAGE_VISUAL_STYLE,
      }];
      s.walker.x = 0; s.walker.z = 1.1 + 25.5;
      return s;
    };
    const read = MESSAGE_VISUAL_STYLE.readDistanceM;
    expect(NUMS.doorSealReachM + read).toBeLessThan(5.5); // as built the word is outside the door's zone
    const asBuilt = make();
    tidyPressWords(asBuilt, NUMS.doorSealReachM);
    expect(asBuilt.tools.doorSealMessages).toHaveLength(0);
    const wideConfig = JSON.parse(JSON.stringify(showcaseConfig));
    wideConfig.walk.reach.doorSealM = 5.5 - read + 0.25;
    const wide = liveNumbers(wideConfig);
    const kept = make();
    tidyPressWords(kept, wide.doorSealReachM);
    expect(kept.tools.doorSealMessages).toHaveLength(1);
    // and through the live step itself: one tick with each set of numbers
    const colliders = buildLayoutColliders();
    const stepped = (n: LiveNumbers) => {
      const sim = new WalkSimulation(showcaseConfig.seed, NUMS.tickHz);
      const s = sim.state;
      s.tools.doorSealMessages = make().tools.doorSealMessages;
      stepLiveTicks(sim, colliders, n, { forward: 0, right: 0, turn: 0, run: false }, 1);
      return s.tools.doorSealMessages.filter((m) => m.text === 'k7').length;
    };
    expect(stepped(NUMS)).toBe(0);
    expect(stepped(wide)).toBe(1);
  });
});

describe('the config governs the door seal reach', () => {
  it('as built (3.0 m): the way-forward words show 2.8 m from the shut seal', () => {
    const w = start();
    walk(w, NUMS, [MOUTH, [0, 22], AWAY]);
    expect(sealWords(w)).toEqual([]);
    walk(w, NUMS, [REACHED]);
    expect(sealWords(w)).toEqual(STILL_AT_CAMP);
  });

  it('with the key at 2.0 m: no words 2.8 m from the seal, the words 1.5 m from it, and a press 2.8 m away is not the seal\'s', () => {
    const n: LiveNumbers = { ...NUMS, doorSealReachM: 2.0 };
    const w = start();
    walk(w, n, [MOUTH, [0, 22], AWAY, REACHED]);
    expect(sealWords(w)).toEqual([]);
    expect(press(w, n)).not.toBe('door_blocked');
    expect(press(w, NUMS)).toBe('door_blocked');
    // that last press, with the numbers as built, wrote the words; one tick with the 2.0 m key leaves them be
    // (outside the reach the list is not touched), so start again for the walk-in
    const w2 = start();
    walk(w2, n, [MOUTH, [0, 22], AWAY, REACHED]);
    expect(sealWords(w2)).toEqual([]);
    walk(w2, n, [NEARER]);
    expect(sealWords(w2)).toEqual(STILL_AT_CAMP);
  });
});

describe('the config governs the desktop reach of the iron holders', () => {
  const withTorch = (n: LiveNumbers): W => {
    const w = start();
    walk(w, n, [CRATE]);
    expect([press(w, n), press(w, n), press(w, n)]).toEqual(['pickup', 'pickup', 'pickup']);
    walk(w, n, [LAMP]);
    expect(press(w, n)).toBe('light_torch');
    walk(w, n, [MOUTH, [0, 22], AWAY, SIDE]);
    return w;
  };
  const stake = IRON_TORCH_HOLDERS.find((h) => h.isDoorSealHolder)!;

  it('as built (1.8 m): 2.75 m from the stake there is no offer, and the let-go key does not stand the torch in it', () => {
    const w = withTorch(NUMS);
    const s = w.sim.state;
    const d = Math.hypot(stake.position[0] - s.walker.x, stake.position[2] - s.walker.z);
    expect(d).toBeGreaterThan(NUMS.ironHolderDesktopReachM);
    expect(d).toBeLessThan(3.0);
    expect(promptsWith(w, NUMS)).not.toContain('Q: Stand torch in holder');
    expect(promptsWith(w)).not.toContain('Q: Stand torch in holder');
    expect(letGo(w, NUMS)).not.toBe('place_in_holder');
    expect(s.tools.torchHolderId).toBeNull();
  });

  it('with the key at 3.0 m: at the same spot the offer shows and the let-go key stands the torch in the stake', () => {
    const n: LiveNumbers = { ...NUMS, ironHolderDesktopReachM: 3.0 };
    const w = withTorch(n);
    const s = w.sim.state;
    expect(promptsWith(w, n)).toContain('Q: Stand torch in holder');
    expect(letGo(w, n)).toBe('place_in_holder');
    expect(s.tools.torchHolderId).toBe('holder_door_seal');
    expect(s.tools.positions.torch).toEqual([...stake.position]);
  });
});
