// Front round 5: the front-only correction, held to the engine's own code. No shared code is edited here.
// The patch (reports/front/round5-bent-fix.patch) reads the turn of two named solids the other way inside
// resolveHorizontalCollision and nothing else. That is the engine's own function given a collider list in which
// only those two solids' turn is negated: `two` below. Every other solid is the same object in both lists.
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import config from '../../../config/showcase.json';
import { buildLayoutColliders, resolveHorizontalCollision, type BoxCollider } from '../../../src/scenes/colliders';
import { WalkSimulation } from '../../../src/walk/simulation';
import { liveNumbers, stepLiveTicks } from '../../../src/walk/live-step';

const live = liveNumbers(config);
const R = live.bodyWidthM / 2;
const LEFT = 'Cliff, left of the bent canyon, out to the face at the mouth';
const RIGHT = 'Cliff, right of the bent canyon, out to the face at the mouth';
const NAMED = new Set([LEFT, RIGHT]);
const original = buildLayoutColliders();
const two: BoxCollider[] = original.map((c) => (NAMED.has(c.name) ? { ...c, turnYRad: -c.turnYRad } : c));
const find = (name: string): BoxCollider => {
  const c = original.find((k) => k.name === name);
  if (!c) throw new Error(`no collider named ${name}`);
  return c;
};
const TURN = (35 * Math.PI) / 180;
const DIR: readonly [number, number] = [Math.sin(TURN), Math.cos(TURN)];
const ACROSS: readonly [number, number] = [Math.cos(TURN), -Math.sin(TURN)];
const BEND: readonly [number, number] = [0, 22];
const MOUTH: readonly [number, number] = [4.589, 28.553];
const CAMP_START: readonly [number, number] = [25.556, 55.011];
const r3 = (v: number): number => Math.round(v * 1000) / 1000;
const solid = (c: BoxCollider): boolean => c.active && (c.category === 'wall' || c.category === 'obstacle');

/** Signed distance from a point to a solid where three.js draws it (rotation.y = +turn): negative inside. */
function drawn(c: BoxCollider, x: number, z: number): number {
  const m = new THREE.Matrix4().makeRotationY(c.turnYRad).setPosition(c.centre[0], c.centre[1], c.centre[2]).invert();
  const v = new THREE.Vector3(x, c.centre[1], z).applyMatrix4(m);
  const qx = Math.abs(v.x) - c.size[0] / 2;
  const qz = Math.abs(v.z) - c.size[2] / 2;
  return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0);
}
function walker(x: number, z: number, y = -1.2): WalkSimulation {
  const sim = new WalkSimulation(config.seed, config.clock.tickHz);
  const w = sim.state.walker;
  w.x = x;
  w.z = z;
  w.y = y;
  return sim;
}
function tick(sim: WalkSimulation, set: readonly BoxCollider[], hx: number, hz: number, run: boolean): void {
  sim.state.walker.yaw = Math.atan2(-hx, -hz);
  stepLiveTicks(sim, set, live, { forward: 1, right: 0, turn: 0, run }, 1);
}
function route(set: readonly BoxCollider[], pts: ReadonlyArray<readonly [number, number]>, run: boolean): Array<readonly [number, number]> {
  const sim = walker(pts[0][0], pts[0][1]);
  const w = sim.state.walker;
  const step = (run ? live.runSpeedMps : live.walkSpeedMps) / live.tickHz;
  const out: Array<readonly [number, number]> = [];
  for (let i = 1; i < pts.length; i++) {
    for (let k = 0; k < 8000; k++) {
      const tx = pts[i][0] - w.x;
      const tz = pts[i][1] - w.z;
      const d = Math.hypot(tx, tz);
      if (d <= step) break;
      tick(sim, set, tx / d, tz / d, run);
      out.push([w.x, w.z]);
    }
  }
  return out;
}
function rng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

describe('front round 5: the turn of the two bent canyon cliffs read as drawn, and of no other solid', () => {
  it('scope: two solids differ; every other solid, the camp and any creature among them, is the same object', () => {
    const differ = original.filter((c, i) => two[i] !== c);
    const same = original.filter((c, i) => two[i] === c);
    const camp = same.filter((c) => c.areaId === '1');
    const creature = original.filter((c) => /scorpion|creature|snake|bat\b/i.test(c.name));
    console.log(`FIX scope: ${original.length} colliders, ${original.filter(solid).length} solids the walker meets; ${differ.length} differ (${differ.map((c) => c.name).join(' | ')}); ${same.length} are the same object in both lists, ${camp.length} of them in area 1 (the camp), ${camp.filter(solid).length} of those solid; colliders named for a creature in the layout list: ${creature.length}`);
    expect(differ.map((c) => c.name).sort()).toEqual([LEFT, RIGHT].sort());
    for (const c of creature) expect(two[original.indexOf(c)]).toBe(c);
    for (const c of camp) expect(two[original.indexOf(c)]).toBe(c);
  });

  it('seeded points over the whole outside: the answer changes only where one of the two bent cliffs is met', () => {
    const next = rng(20261206);
    let changed = 0;
    let same = 0;
    let campPoints = 0;
    for (let i = 0; i < 60000; i++) {
      const x = -35 + next() * 75;
      const z = -2 + next() * 62;
      const o = resolveHorizontalCollision(x, -1.2, z, R, live.eyeHeightM, original);
      const t = resolveHorizontalCollision(x, -1.2, z, R, live.eyeHeightM, two);
      const meets = o.collidedWith.some((n) => NAMED.has(n)) || t.collidedWith.some((n) => NAMED.has(n));
      const differs = o.x !== t.x || o.z !== t.z || o.collidedWith.join() !== t.collidedWith.join();
      if (!meets) expect(differs).toBe(false);
      if (differs) changed += 1;
      else same += 1;
      if (x > 12 && z > 40) {
        campPoints += 1;
        expect(differs).toBe(false);
      }
    }
    console.log(`FIX points: 60000 seeded points over x -35..40, z -2..60 at the floor: the answer changes at ${changed} (each meets a bent cliff under one list or the other) and is the same at ${same}; ${campPoints} of the points lie in the camp's ground (x > 12, z > 40): none changes`);
  });

  it('the bent faces: the body stops one radius off the drawn face at each metre, walking and running', () => {
    for (const run of [false, true]) {
      for (const [name, sign] of [[LEFT, -1], [RIGHT, 1]] as const) {
        const c = find(name);
        const offs: number[] = [];
        const before: number[] = [];
        for (let a = 1; a <= 7.001; a += 1) {
          for (const [set, bag] of [[two, offs], [original, before]] as const) {
            const sim = walker(BEND[0] + DIR[0] * a, BEND[1] + DIR[1] * a);
            for (let i = 0; i < 300; i++) tick(sim, set, sign * ACROSS[0], sign * ACROSS[1], run);
            bag.push(drawn(c, sim.state.walker.x, sim.state.walker.z));
          }
        }
        console.log(`FIX press ${sign < 0 ? 'left' : 'right'} bent face ${run ? 'running' : 'walking'}, 1..7 m from the bend: centre off the drawn face with the fix ${offs.map(r3).join(', ')} m (radius ${R}); without ${before.map(r3).join(', ')} m (negative: inside the drawn rock)`);
        for (const o of offs) expect(o).toBeCloseTo(R, 3);
      }
    }
  });

  it('control: from the camp start down the middle to the door and back, walking and running: tick for tick the same', () => {
    const cl = Math.hypot(CAMP_START[0] - MOUTH[0], CAMP_START[1] - MOUTH[1]);
    const OUTSIDE: readonly [number, number] = [MOUTH[0] + ((CAMP_START[0] - MOUTH[0]) / cl) * 10, MOUTH[1] + ((CAMP_START[1] - MOUTH[1]) / cl) * 10];
    const IN: Array<readonly [number, number]> = [CAMP_START, [26.3, 53], [25.5, 50], OUTSIDE, MOUTH, BEND, [0, 12]];
    for (const run of [false, true]) {
      for (const [name, pts] of [['in (camp start to the court mouth)', IN], ['back (the same line)', [...IN].reverse()]] as const) {
        const a = route(original, pts, run);
        const b = route(two, pts, run);
        let worst = 0;
        for (let i = 0; i < Math.min(a.length, b.length); i++) worst = Math.max(worst, Math.hypot(a[i][0] - b[i][0], a[i][1] - b[i][1]));
        let minL = 1e9;
        let minR = 1e9;
        for (const p of b) {
          minL = Math.min(minL, drawn(find(LEFT), p[0], p[1]) - R);
          minR = Math.min(minR, drawn(find(RIGHT), p[0], p[1]) - R);
        }
        console.log(`FIX control ${run ? 'running' : 'walking'} ${name}: ${a.length} ticks without, ${b.length} with; the two differ by at most ${worst} m; with the fix the body's edge comes no nearer the drawn bent faces than ${r3(minL)} m (left) and ${r3(minR)} m (right)`);
        expect(b.length).toBe(a.length);
        expect(worst).toBe(0);
      }
    }
  });
});
