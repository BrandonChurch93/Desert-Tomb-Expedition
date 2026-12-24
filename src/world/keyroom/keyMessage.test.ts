// The key's pick-up words in hand-driven play (config/showcase.json, messages.neededLater and messages.note;
// src/walk/STATE-TABLE.md, area 6, Pick-up messages and creatures): "Pick up the key." stands above the key once it
// has lain on reachable ground for dropSeconds; past dropFarM the same words show once at reading distance and
// fade; a key that cannot be reached gets no words and is back in the satchel after returnSeconds.
// Every step here goes through what a person's input reaches: the live tick and the press on desktop keys, and the
// session frame on a headset (the head, the other hand's stick, a hand that closes, opens or pulls its trigger).
// No tool, timer or message is set by the test after the walker stands on the far ledge with what he carries there.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { WalkSimulation } from '../../walk/simulation';
import { dropHeldLive, interactLive, liveNumbers, ridingToolWorldPosition, stepLiveTicks } from '../../walk/live-step';
import {
  newSessionRigState,
  sessionNumbers,
  stepSessionFrame,
  type SessionHandSample,
  type SessionSample,
} from '../../walk/session-input';
import { buildLayoutColliders } from '../../scenes/colliders';
import { KEYROOM_BOUNDS, KEYROOM_PEDESTAL } from './spec';

const config = JSON.parse(readFileSync(new URL('../../../config/showcase.json', import.meta.url), 'utf8'));
const nums = liveNumbers(config);
const session = sessionNumbers(config);
const colliders = buildLayoutColliders();
const { dropSeconds, dropFarM, returnSeconds, readDistanceM } = config.messages as {
  dropSeconds: number; dropFarM: number; returnSeconds: number; readDistanceM: number;
};
const WORDS = 'Pick up the key.';
const TICK_S = 1 / nums.tickHz;
type V3 = [number, number, number];

/** A walker on the far ledge before the key room's doorway, with what he carries there in ordinary play. */
function onFarLedge(): WalkSimulation {
  const sim = new WalkSimulation(config.seed);
  const s = sim.state;
  s.areaId = '5';
  s.walker.x = 0; s.walker.y = -3.5; s.walker.z = -65.0; s.walker.yaw = 0;
  const inv = s.tools.inventory;
  inv.torch.location = 'other_hand'; inv.torch.lit = true; inv.torch.everPickedUp = true;
  inv.prybar.location = 'main_hand'; inv.prybar.everPickedUp = true;
  inv.disc.location = 'rides_at'; inv.disc.everPickedUp = true;
  inv.brush.location = 'rides_at';
  return sim;
}
const keyWords = (sim: WalkSimulation) => sim.state.tools.activeMessages.filter((m) => m.thing === 'key');
const keyAt = (sim: WalkSimulation): V3 => [...sim.state.tools.positions.key] as V3;
const turnFlat = (x: number, z: number, yaw: number): [number, number] =>
  [x * Math.cos(yaw) + z * Math.sin(yaw), -x * Math.sin(yaw) + z * Math.cos(yaw)];

/** A headset on the walker. Each call of `frame` is one sample through `stepSessionFrame`, one tick long. */
function headset(sim: WalkSimulation) {
  const s = sim.state;
  const rig = newSessionRigState();
  let headYaw = 0;
  let headY = 1.6;
  const closed = { main: false, other: false };
  const hand = (position: V3, squeeze: number, stick: [number, number], pinch: number): SessionHandSample => ({
    kind: 'controller', position, quaternion: [0, 0, 0, 1], squeeze, pinch, stick, stickPressed: false,
  });
  /** A point of the world, in the session's floor space (the head stays over the rig's own centre). */
  const toLocal = (p: V3): V3 => {
    const [lx, lz] = turnFlat(p[0] - s.walker.x, p[2] - s.walker.z, -rig.rigYaw);
    return [lx, p[1] - s.walker.y, lz];
  };
  const atRest = (x: number, y: number, z: number): V3 => { const [lx, lz] = turnFlat(x, z, headYaw); return [lx, y, lz]; };
  const frame = (o: { stick?: [number, number]; mainAt?: V3; trigger?: boolean } = {}) => {
    const sample: SessionSample = {
      head: { position: [0, headY, 0], quaternion: [0, Math.sin(headYaw / 2), 0, Math.cos(headYaw / 2)] },
      right: hand(o.mainAt ? toLocal(o.mainAt) : atRest(0.2, 1.0, -0.2), closed.main ? 1 : 0, [0, 0], o.trigger ? 1 : 0),
      left: hand(atRest(-0.2, 1.2, -0.3), 0, o.stick ?? [0, 0], 0),
    };
    return stepSessionFrame(sim, colliders, nums, session, rig, sample, 1).actions;
  };
  frame();
  const wait = (seconds: number, each?: () => void) => {
    for (let i = 0; i < Math.round(seconds * nums.tickHz); i++) { frame(); each?.(); }
  };
  /** Looks at a place of the floor and pushes the other hand's stick forward until he is there. */
  const go = (x: number, z: number, each?: () => void, tol = 0.08): void => {
    for (let i = 0; i < 2400; i++) {
      const dx = x - s.walker.x;
      const dz = z - s.walker.z;
      if (Math.hypot(dx, dz) <= tol) return;
      headYaw = Math.atan2(-dx, -dz) - rig.rigYaw;
      frame({ stick: [0, -1] });
      each?.();
    }
    throw new Error(`the headset walk did not reach [${x}, ${z}]: stopped at [${s.walker.x.toFixed(2)}, ${s.walker.z.toFixed(2)}]`);
  };
  /** How far a point is from the head: an arm reaches about 0.9 m from it, a crouch brings the head down. */
  const reach = (p: V3) => Math.hypot(p[0] - s.walker.x, p[1] - (s.walker.y + headY), p[2] - s.walker.z);
  const act = (at: V3, o: { trigger?: boolean } = {}) => {
    expect(reach(at)).toBeLessThan(1.05);
    const a = frame({ mainAt: at, ...o });
    return a.length ? a[a.length - 1].action : 'none';
  };
  /** The main hand closes at a place of the world, opens there, or pulls its trigger there. */
  const grab = (at: V3) => { closed.main = true; return act(at); };
  const letGo = (at: V3) => { closed.main = false; return act(at); };
  const use = (at: V3) => { const r = act(at, { trigger: true }); frame({ mainAt: at }); return r; };
  const hip = (): V3 => [s.walker.x, s.walker.y + 0.9, s.walker.z];
  /** A point before the walker: `ahead` metres on, `right` metres to his right, `up` above his feet. */
  const before = (ahead: number, right: number, up: number): V3 => {
    const y = s.walker.yaw;
    return [s.walker.x - Math.sin(y) * ahead + Math.cos(y) * right, s.walker.y + up, s.walker.z - Math.cos(y) * ahead - Math.sin(y) * right];
  };
  const crouch = (down: boolean) => { headY = down ? 0.9 : 1.6; };
  return { frame, wait, go, grab, letGo, use, hip, before, crouch };
}

/**
 * The room played by a headset up to the key lying on the floor: in by the stick, the hand closes on the key (it
 * goes to the satchel and the trap starts), the trigger jams the gears, then the hand takes the key back out of
 * the satchel and opens over the floor. The satchel gives up what rides above the key first; each is put down.
 */
function keyOnTheFloor() {
  const sim = onFarLedge();
  const s = sim.state;
  const h = headset(sim);
  h.go(0, -66.6);
  h.go(KEYROOM_PEDESTAL.center[0], -67.3, undefined, 0.05);
  expect(h.grab([...KEYROOM_PEDESTAL.keyCenter] as V3)).toBe('take_key');
  expect(s.tools.inventory.key.location).toBe('rides_at');
  h.letGo(h.before(0.3, 0.2, 1.0));
  // Ruling 538tw: in a headset a press at range no longer jams the gears. The hand draws the pry bar from the
  // belt, carries it to the gears and holds it against them; then it opens.
  expect(h.use(h.before(0.3, 0.2, 1.0))).not.toBe('jam_gears');
  expect(s.mechanisms.keyRoomGearsJammed).toBe(false);
  h.go(-1.9, -68.8);
  expect(h.grab(ridingToolWorldPosition(s.walker, 'prybar', s.tools.positions.prybar) as V3)).toBe('pickup');
  expect(s.tools.inventory.prybar.location).toBe('main_hand');
  expect(h.grab([-2.4, -2.0, -69.0])).toBe('jam_gears');
  h.letGo(h.before(0.3, 0.2, 1.0));
  h.wait(4);
  expect(s.mechanisms.keyRoomGearsJammed).toBe(true);
  expect(s.mechanisms.keyRoomDoorsLockedOpen).toBe(true);
  h.go(-1.9, -68.8);
  expect(h.grab([...s.tools.positions.prybar] as V3)).toBe('pull_prybar_from_gears');
  expect(h.letGo(h.hip())).toBe('holster');
  h.go(0.5, -67.2);
  h.go(0.5, -67.3, undefined, 0.02);
  const putDown: string[] = [];
  for (let i = 0; i < 5; i++) {
    expect(h.grab(h.hip())).toBe('pickup');
    if (s.tools.inventory.key.location === 'main_hand') break;
    const held = (['prybar', 'disc', 'brush'] as const).find((id) => s.tools.inventory[id].location === 'main_hand');
    putDown.push(String(held));
    expect(h.letGo(h.before(0.35, 0.45 - i * 0.25, 0.9))).toBe('drop');
  }
  expect(s.tools.inventory.key.location).toBe('main_hand');
  expect(keyWords(sim)).toEqual([]);
  expect(h.letGo(h.before(0.5, 0, 1.0))).toBe('drop');
  expect(s.tools.inventory.key.location).toBe('ground');
  return { sim, s, h, putDown };
}

describe('the key\'s pick-up words in hand-driven play: desktop keys', () => {
  it('the press puts the key in the satchel and the drop key never lets it go, so the words are never due', () => {
    const sim = onFarLedge();
    const s = sim.state;
    const walkTo = (x: number, z: number) => {
      for (let i = 0; i < 1200 && Math.hypot(x - s.walker.x, z - s.walker.z) > 0.08; i++) {
        const want = Math.atan2(-(x - s.walker.x), -(z - s.walker.z));
        stepLiveTicks(sim, colliders, nums, { forward: 1, right: 0, turn: 0, run: false, yawDelta: want - s.walker.yaw }, 1);
      }
    };
    walkTo(0, -66.6);
    walkTo(KEYROOM_PEDESTAL.center[0], -67.3);
    expect(interactLive(sim, nums).action).toBe('take_key');
    expect(interactLive(sim, nums).action).toBe('jam_gears');
    stepLiveTicks(sim, colliders, nums, { forward: 0, right: 0, turn: 0, run: false }, Math.ceil(3.1 * nums.tickHz));
    expect(interactLive(sim, nums).action).toBe('pull_prybar_from_gears');
    expect(s.tools.inventory.key.location).toBe('rides_at');
    const dropped: string[] = [];
    for (let i = 0; i < 4; i++) dropped.push(dropHeldLive(sim, colliders, nums).detail);
    expect(dropped).toEqual(['Dropped prybar', 'Dropped torch', 'No tool held', 'No tool held']);
    expect(s.tools.inventory.key.location).toBe('rides_at');
    let words = 0;
    for (let i = 0; i < (dropSeconds + 2) * nums.tickHz; i++) {
      stepLiveTicks(sim, colliders, nums, { forward: 0, right: 0, turn: 0, run: false }, 1);
      words += keyWords(sim).length;
    }
    expect(words).toBe(0);
    // The two he did let go get their own words, so the words' clock was running.
    expect(s.tools.activeMessages.map((m) => m.text).sort()).toEqual(['Pick up your pry bar.', 'Pick up your torch.']);
    expect(s.danger.setBackCount).toBe(0);
  });
});

describe('the key\'s pick-up words in hand-driven play: a headset', () => {
  it('the hand takes the key out of the satchel after the things that ride above it', () => {
    const { s, putDown } = keyOnTheFloor();
    expect(putDown.slice().sort()).toEqual(['brush', 'disc', 'prybar']);
    const [x, y, z] = s.tools.positions.key;
    expect(x).toBeGreaterThan(KEYROOM_BOUNDS.min[0]);
    expect(x).toBeLessThan(KEYROOM_BOUNDS.max[0]);
    expect(z).toBeGreaterThan(KEYROOM_BOUNDS.min[2]);
    expect(z).toBeLessThan(KEYROOM_BOUNDS.max[2]);
    expect(y).toBeCloseTo(KEYROOM_BOUNDS.floorLevel + 0.08, 6);
  });

  it('no words before dropSeconds; then "Pick up the key." stands above the key until a hand takes it', () => {
    const { sim, s, h } = keyOnTheFloor();
    const t0 = s.tick;
    let firstTick = -1;
    h.wait(dropSeconds + 1, () => { if (firstTick < 0 && keyWords(sim).length) firstTick = s.tick; });
    const after = (firstTick - t0) * TICK_S;
    expect(after).toBeGreaterThanOrEqual(dropSeconds - 1e-9);
    expect(after).toBeLessThanOrEqual(dropSeconds + 2 * TICK_S);
    const words = keyWords(sim);
    expect(words.map((m) => [m.kind, m.text])).toEqual([['dropped_above', WORDS]]);
    const key = keyAt(sim);
    expect(words[0].worldPosition[0]).toBeCloseTo(key[0], 6);
    expect(words[0].worldPosition[2]).toBeCloseTo(key[2], 6);
    expect(words[0].worldPosition[1]).toBeGreaterThan(key[1] + 0.3);
    expect(words[0].worldPosition[1]).toBeLessThan(s.walker.y + nums.eyeHeightM);
    // A minute on they still stand there: nothing takes them away but the hand.
    h.wait(60);
    expect(keyWords(sim).map((m) => m.kind)).toEqual(['dropped_above']);
    h.crouch(true);
    expect(h.grab(key)).toBe('pickup');
    h.crouch(false);
    expect(s.tools.inventory.key.location).toBe('main_hand');
    expect(keyWords(sim)).toEqual([]);
    // Opened at the hip, the hand puts it back in the satchel; no words follow.
    expect(h.letGo(h.hip())).toBe('holster');
    expect(s.tools.inventory.key.location).toBe('rides_at');
    let later = 0;
    h.wait(dropSeconds + 1, () => { later += keyWords(sim).length; });
    expect(later).toBe(0);
    expect(s.danger.setBackCount).toBe(0);
  });

  it('past dropFarM the words show once at reading distance, toward the key, and fade; back near, they stand above it', () => {
    const { sim, s, h } = keyOnTheFloor();
    const key = keyAt(sim);
    h.wait(dropSeconds + 0.5);
    expect(keyWords(sim).map((m) => m.kind)).toEqual(['dropped_above']);
    const fromKey = () => Math.hypot(s.walker.x - key[0], s.walker.y - key[1], s.walker.z - key[2]);
    let farFirstTick = -1;
    let farLastTick = -1;
    let farFirstFromKey = 0;
    let nearWordsWhileFar = 0;
    let lastOpacity = 1;
    let opacityRose = false;
    const watch = () => {
      const m = keyWords(sim)[0];
      if (m && m.kind === 'dropped_far_once') {
        if (farFirstTick < 0) {
          farFirstTick = s.tick;
          farFirstFromKey = fromKey();
          const eye: V3 = [s.walker.x, s.walker.y + nums.eyeHeightM, s.walker.z];
          const toWords: V3 = [m.worldPosition[0] - eye[0], m.worldPosition[1] - eye[1], m.worldPosition[2] - eye[2]];
          // At reading distance of the eye, and on the key's side of him.
          expect(Math.hypot(...toWords)).toBeLessThanOrEqual(readDistanceM + 1e-6);
          expect(Math.hypot(...toWords)).toBeGreaterThan(readDistanceM - 0.2);
          expect(toWords[0] * (key[0] - eye[0]) + toWords[2] * (key[2] - eye[2])).toBeGreaterThan(0);
          expect(m.atReadingDistance).toBe(true);
          expect(m.text).toBe(WORDS);
        }
        farLastTick = s.tick;
        const o = m.opacity ?? 1;
        if (o > lastOpacity + 1e-9) opacityRose = true;
        lastOpacity = o;
      } else if (m && fromKey() > dropFarM + 0.05) {
        nearWordsWhileFar += 1;
      }
    };
    // Out through the far door into the gallery, the words watched at every frame.
    h.go(0.3, -68.6, watch);
    h.go(0, -69.6, watch);
    h.go(0, -71.5, watch);
    h.go(0, -74.5, watch);
    h.wait(6, watch);
    expect(farFirstTick).toBeGreaterThan(0);
    expect(farFirstFromKey).toBeGreaterThan(dropFarM);
    expect(farFirstFromKey).toBeLessThan(dropFarM + 0.05);
    expect(nearWordsWhileFar).toBe(0);
    expect(opacityRose).toBe(false);
    expect(lastOpacity).toBeLessThan(0.05);
    // They are gone within a few seconds and do not come a second time while he stays far.
    expect((farLastTick + 1 - farFirstTick) * TICK_S).toBeLessThanOrEqual(3 + TICK_S);
    expect(keyWords(sim)).toEqual([]);
    expect(fromKey()).toBeGreaterThan(dropFarM);
    // Back within dropFarM they stand above the key again, and the hand takes it.
    h.go(0, -71.5, watch);
    h.go(0, -69.6);
    h.go(0.3, -68.6);
    h.go(key[0], -67.25);
    expect(keyWords(sim).map((m) => [m.kind, m.text])).toEqual([['dropped_above', WORDS]]);
    h.crouch(true);
    expect(h.grab(key)).toBe('pickup');
    expect(keyWords(sim)).toEqual([]);
    expect(s.danger.setBackCount).toBe(0);
  });

  it('opened inside the side wall the key gets no words and is back in the satchel after returnSeconds', () => {
    const { sim, s, h } = keyOnTheFloor();
    const key = keyAt(sim);
    h.crouch(true);
    expect(h.grab(key)).toBe('pickup');
    h.crouch(false);
    h.go(-0.2, -66.9);
    h.go(KEYROOM_BOUNDS.min[0] + 0.3, -66.9, undefined, 0.06);
    expect(h.letGo([KEYROOM_BOUNDS.min[0] - 0.18, s.walker.y + 1.0, -66.9])).toBe('drop_unreachable');
    expect(s.tools.inventory.key.location).toBe('unreachable');
    const t0 = s.tick;
    let words = 0;
    let backTick = -1;
    h.wait(returnSeconds + 4, () => {
      words += keyWords(sim).length;
      if (backTick < 0 && s.tools.inventory.key.location !== 'unreachable') backTick = s.tick;
    });
    expect(words).toBe(0);
    const after = (backTick - t0) * TICK_S;
    expect(after).toBeGreaterThanOrEqual(returnSeconds - 1e-9);
    expect(after).toBeLessThanOrEqual(returnSeconds + 2 * TICK_S);
    expect(s.tools.inventory.key.location).toBe('rides_at');
    expect(s.mechanisms.keyTaken).toBe(true);
    expect(s.danger.setBackCount).toBe(0);
  });
});
