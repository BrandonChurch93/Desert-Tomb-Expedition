// Round 4, a trial only: the collision test with the turn of each solid taken the way the engine draws it.
// No shared code is edited. The trial is made two ways and both are held to each other:
//   - `flipped`: the engine's own colliders with each solid's turn negated, given to the engine's own walker
//     (src/walk/live-step.ts, stepLiveTicks) and its own resolveHorizontalCollision: the test's -turn then lands on
//     the drawn +turn;
//   - `patched`: a copy of resolveHorizontalCollision with the four signs changed that the patch file changes
//     (reports/front/round4-collision-trial.patch: src/scenes/colliders.ts lines 262, 263, 295, 296).
// Controls: the original entrance walk, the return walk, and the neighbouring walls, each under the original and
// under the trial.
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import config from '../../../config/showcase.json';
import { buildLayoutColliders, resolveHorizontalCollision, type BoxCollider } from '../../scenes/colliders';
import { WalkSimulation } from '../../walk/simulation';
import { liveNumbers, stepLiveTicks } from '../../walk/live-step';

const live = liveNumbers(config);
const R = live.bodyWidthM / 2;
const original = buildLayoutColliders();
const flipped: BoxCollider[] = original.map((c) => ({ ...c, turnYRad: -c.turnYRad }));
const LEFT = 'Cliff, left of the bent canyon, out to the face at the mouth';
const RIGHT = 'Cliff, right of the bent canyon, out to the face at the mouth';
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
const CAMP: readonly [number, number] = [24.795, 52.949];
const r3 = (v: number): number => Math.round(v * 1000) / 1000;
const solid = (c: BoxCollider): boolean => c.active && (c.category === 'wall' || c.category === 'obstacle');

/** The patch, as a copy: resolveHorizontalCollision with the turn taken as three.js draws it (rotation.y = +turn). */
function patched(x: number, y: number, z: number, bodyRadius: number, bodyHeight: number, colliders: readonly BoxCollider[]): { x: number; z: number; collidedWith: string[] } {
  let rx = x;
  let rz = z;
  const collidedWith: string[] = [];
  const yMin = y + 0.15;
  const yMax = y + bodyHeight;
  for (const c of colliders) {
    if (!c.active) continue;
    if (c.category !== 'wall' && c.category !== 'obstacle') continue;
    const cMinY = c.centre[1] - c.size[1] / 2;
    const cMaxY = c.centre[1] + c.size[1] / 2;
    if (cMaxY < yMin || cMinY > yMax) continue;
    const dx = rx - c.centre[0];
    const dz = rz - c.centre[2];
    const cos = Math.cos(c.turnYRad); // was Math.cos(-c.turnYRad)
    const sin = Math.sin(c.turnYRad); // was Math.sin(-c.turnYRad)
    const lx = dx * cos - dz * sin;
    const lz = dx * sin + dz * cos;
    const hx = c.size[0] / 2;
    const hz = c.size[2] / 2;
    const cx = Math.max(-hx, Math.min(hx, lx));
    const cz = Math.max(-hz, Math.min(hz, lz));
    const ex = lx - cx;
    const ez = lz - cz;
    const distSq = ex * ex + ez * ez;
    if (distSq < bodyRadius * bodyRadius) {
      collidedWith.push(c.name);
      let pushX = 0;
      let pushZ = 0;
      if (distSq > 1e-8) {
        const dist = Math.sqrt(distSq);
        const overlap = bodyRadius - dist;
        pushX = (ex / dist) * overlap;
        pushZ = (ez / dist) * overlap;
      } else {
        const penX = hx - Math.abs(lx) + bodyRadius;
        const penZ = hz - Math.abs(lz) + bodyRadius;
        if (penX < penZ) pushX = lx >= 0 ? penX : -penX;
        else pushZ = lz >= 0 ? penZ : -penZ;
      }
      const wCos = Math.cos(-c.turnYRad); // was Math.cos(c.turnYRad)
      const wSin = Math.sin(-c.turnYRad); // was Math.sin(c.turnYRad)
      rx += pushX * wCos - pushZ * wSin;
      rz += pushX * wSin + pushZ * wCos;
    }
  }
  return { x: rx, z: rz, collidedWith };
}

function drawn(c: BoxCollider, x: number, z: number): number {
  const m = new THREE.Matrix4().makeRotationY(c.turnYRad).setPosition(c.centre[0], c.centre[1], c.centre[2]).invert();
  const v = new THREE.Vector3(x, c.centre[1], z).applyMatrix4(m);
  const qx = Math.abs(v.x) - c.size[0] / 2;
  const qz = Math.abs(v.z) - c.size[2] / 2;
  return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0);
}
function walker(x: number, z: number): WalkSimulation {
  const sim = new WalkSimulation(config.seed, config.clock.tickHz);
  const w = sim.state.walker;
  w.x = x;
  w.z = z;
  w.y = -1.2;
  return sim;
}
function tick(sim: WalkSimulation, set: readonly BoxCollider[], hx: number, hz: number, right = 0): void {
  sim.state.walker.yaw = Math.atan2(-hx, -hz);
  stepLiveTicks(sim, set, live, { forward: 1, right, turn: 0, run: false }, 1);
}
/** Walks straight from point to point; returns each tick's place. */
function route(set: readonly BoxCollider[], pts: ReadonlyArray<readonly [number, number]>): Array<readonly [number, number]> {
  const sim = walker(pts[0][0], pts[0][1]);
  const w = sim.state.walker;
  const step = live.walkSpeedMps / live.tickHz;
  const out: Array<readonly [number, number]> = [];
  for (let i = 1; i < pts.length; i++) {
    for (let k = 0; k < 5000; k++) {
      const tx = pts[i][0] - w.x;
      const tz = pts[i][1] - w.z;
      const d = Math.hypot(tx, tz);
      if (d <= step) break;
      tick(sim, set, tx / d, tz / d);
      out.push([w.x, w.z]);
    }
  }
  return out;
}
/** Seeded numbers in 0..1, the same each run. */
function rng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

describe('round 4 trial: the turn taken as it is drawn', () => {
  it('what the trial touches: the solids with a turn, and no other', () => {
    const solids = original.filter(solid);
    const turned = solids.filter((c) => Math.abs(c.turnYRad) > 1e-9);
    const rows = turned.map((c) => `area ${c.areaId}: ${c.name.slice(0, 44)} (${r3((c.turnYRad * 180) / Math.PI)} deg, ${c.size[0]} x ${c.size[2]} m)`);
    const idle = original.filter((c) => !solid(c) && Math.abs(c.turnYRad) > 1e-9);
    console.log(`TRIAL scope: ${solids.length} solids the walker meets, ${turned.length} with a turn: ${rows.join('; ')}; turned but never tested (floors or not active): ${idle.length}`);
    expect(turned.length).toBe(10);
  });

  it('the two makes of the trial agree, and both leave every unturned solid as it was', () => {
    const next = rng(20261206);
    let n = 0;
    let worst = 0;
    let same = 0;
    let changed = 0;
    const unturned = original.filter((c) => Math.abs(c.turnYRad) <= 1e-9);
    let worstUnturned = 0;
    for (let i = 0; i < 40000; i++) {
      const x = -35 + next() * 75;
      const z = -2 + next() * 60;
      const a = patched(x, -1.2, z, R, live.eyeHeightM, original);
      const b = resolveHorizontalCollision(x, -1.2, z, R, live.eyeHeightM, flipped);
      const o = resolveHorizontalCollision(x, -1.2, z, R, live.eyeHeightM, original);
      worst = Math.max(worst, Math.hypot(a.x - b.x, a.z - b.z));
      expect(a.collidedWith).toEqual(b.collidedWith);
      if (Math.hypot(a.x - o.x, a.z - o.z) > 1e-12 || a.collidedWith.join() !== o.collidedWith.join()) changed += 1;
      else same += 1;
      const u1 = patched(x, -1.2, z, R, live.eyeHeightM, unturned);
      const u0 = resolveHorizontalCollision(x, -1.2, z, R, live.eyeHeightM, unturned);
      worstUnturned = Math.max(worstUnturned, Math.hypot(u1.x - u0.x, u1.z - u0.z));
      n += 1;
    }
    console.log(`TRIAL makes: ${n} seeded points over x -35..40, z -2..58 at the floor: patched copy against the flipped set differ by at most ${worst} m; against the original the answer changes at ${changed} points and is the same at ${same}; with the turned solids left out the patched copy and the original differ by at most ${worstUnturned} m`);
    expect(worst).toBeLessThan(1e-9);
    expect(worstUnturned).toBe(0);
  });

  it('control: the original entrance walk and the return walk are the same, tick for tick', () => {
    const cl = Math.hypot(CAMP[0] - MOUTH[0], CAMP[1] - MOUTH[1]);
    const OUTSIDE: readonly [number, number] = [MOUTH[0] + ((CAMP[0] - MOUTH[0]) / cl) * 10, MOUTH[1] + ((CAMP[1] - MOUTH[1]) / cl) * 10];
    const IN: Array<readonly [number, number]> = [OUTSIDE, MOUTH, BEND, [0, 10], [0, 7], [0, 2.2]];
    for (const [name, pts] of [['entrance (10 m outside the mouth to 2.2 m before the door)', IN], ['return walk (the same line back)', [...IN].reverse()]] as const) {
      const a = route(original, pts);
      const b = route(flipped, pts);
      expect(b.length).toBe(a.length);
      let worst = 0;
      for (let i = 0; i < a.length; i++) worst = Math.max(worst, Math.hypot(a[i][0] - b[i][0], a[i][1] - b[i][1]));
      let minL = 1e9;
      let minR = 1e9;
      for (const p of b) {
        minL = Math.min(minL, drawn(find(LEFT), p[0], p[1]) - R);
        minR = Math.min(minR, drawn(find(RIGHT), p[0], p[1]) - R);
      }
      console.log(`TRIAL control ${name}: ${a.length} ticks under each; the two walks differ by at most ${worst} m; under the trial the body's edge comes no nearer the bent faces than ${r3(minL)} m (left) and ${r3(minR)} m (right)`);
      expect(worst).toBe(0);
    }
  });

  it('the bent faces under the trial: the body stops one radius off the drawn face, at each metre, both faces', () => {
    for (const [name, sign] of [[LEFT, -1], [RIGHT, 1]] as const) {
      const c = find(name);
      const offs: number[] = [];
      const before: number[] = [];
      for (let a = 1; a <= 7.001; a += 1) {
        const sx = BEND[0] + DIR[0] * a;
        const sz = BEND[1] + DIR[1] * a;
        for (const [set, bag] of [[flipped, offs], [original, before]] as const) {
          const sim = walker(sx, sz);
          for (let i = 0; i < 300; i++) tick(sim, set, sign * ACROSS[0], sign * ACROSS[1]);
          bag.push(drawn(c, sim.state.walker.x, sim.state.walker.z));
        }
      }
      console.log(`TRIAL press ${sign < 0 ? 'left' : 'right'} bent face, 1..7 m from the bend: centre off the drawn face under the trial ${offs.map(r3).join(', ')} m (radius ${R}); under the original ${before.map(r3).join(', ')} m (negative: inside the drawn rock)`);
      for (const o of offs) expect(o).toBeCloseTo(R, 3);
    }
  });

  it('through both bends hugging each side, in and back, under the trial: never into drawn rock', () => {
    // 7.4 m from the bend: inside both bent cliffs (the right one ends 7.8 m from the bend, at its face at the mouth)
    const far: readonly [number, number] = [BEND[0] + DIR[0] * 7.4, BEND[1] + DIR[1] * 7.4];
    const names = [LEFT, RIGHT, 'Cliff, left of the straight canyon', 'Cliff, right of the straight canyon', 'Cliff, fill behind the outside of the bend, 1'];
    for (const dir of ['in', 'back'] as const) {
      for (const right of [-1, 1]) {
        const legs: Array<[readonly [number, number], readonly [number, number]]> = dir === 'in' ? [[far, BEND], [BEND, [0, 12.5]]] : [[[0, 12.5], BEND], [BEND, far]];
        const rows: string[] = [];
        for (const set of [flipped, original]) {
          let maxIn = -1e9;
          let maxAt = '';
          let stuck = 0;
          let lets = 0;
          const letAt: string[] = [];
          let ticks = 0;
          // one walk through both legs, not set back to the middle at the bend
          const sim = walker(legs[0][0][0], legs[0][0][1]);
          const w = sim.state.walker;
          for (const [from, to] of legs) {
            const len = Math.hypot(to[0] - from[0], to[1] - from[1]);
            const ux = (to[0] - from[0]) / len;
            const uz = (to[1] - from[1]) / len;
            for (let i = 0; i < 2500; i++) {
              const prog = (w.x - from[0]) * ux + (w.z - from[1]) * uz;
              if (prog >= len) break;
              const px = w.x;
              const pz = w.z;
              tick(sim, set, ux, uz, right);
              ticks += 1;
              if (Math.hypot(w.x - px, w.z - pz) < 1e-6) stuck += 1;
              // held in a corner by the side push: the walker lets the side key go and walks at the leg's end for
              // two thirds of a second, then hugs the wall again
              if (stuck > 60 && lets < 6) {
                lets += 1;
                stuck = 0;
                letAt.push(`(${r3(w.x)}, ${r3(w.z)})`);
                for (let k = 0; k < 40; k++) {
                  const d = Math.hypot(to[0] - w.x, to[1] - w.z);
                  if (d < 0.05) break;
                  tick(sim, set, (to[0] - w.x) / d, (to[1] - w.z) / d);
                  ticks += 1;
                  for (const n of names) maxIn = Math.max(maxIn, R - drawn(find(n), w.x, w.z));
                }
              }
              for (const n of names) {
                const pen = R - drawn(find(n), w.x, w.z);
                if (pen > maxIn) {
                  maxIn = pen;
                  maxAt = `(${r3(w.x)}, ${r3(w.z)}) in ${n.slice(0, 34)}`;
                }
              }
              if (stuck > 120) break;
            }
          }
          rows.push(`${set === flipped ? 'trial' : 'original'}: ${ticks} ticks, body at most ${r3(maxIn)} m into drawn rock at ${maxAt}, ${stuck > 120 ? 'held still at' : 'ends at'} (${r3(w.x)}, ${r3(w.z)}); held in a corner and let go ${lets} times${lets ? ' at ' + letAt.join(' ') : ''}`);
          // the engine pushes the body out of each solid once, in order: at a corner of two solids a millimetre can be left
          if (set === flipped) expect(maxIn).toBeLessThan(0.005);
        }
        console.log(`TRIAL hug ${dir}, pushing to the walker's ${right < 0 ? 'left' : 'right'}: ${rows.join(' | ')}`);
      }
    }
  });

  it('control: the neighbouring walls stop the body at the same place under both', () => {
    const cases: Array<{ name: string; from: readonly [number, number]; dir: readonly [number, number] }> = [];
    for (const z of [12.5, 14, 16, 18, 20]) {
      cases.push({ name: 'Cliff, left of the straight canyon', from: [0, z], dir: [-1, 0] });
      cases.push({ name: 'Cliff, right of the straight canyon', from: [0, z], dir: [1, 0] });
    }
    for (const z of [3, 5, 8, 9.5]) {
      cases.push({ name: 'Court wall of rock, left', from: [0, z], dir: [-1, 0] });
      cases.push({ name: 'Court wall of rock, right', from: [0, z], dir: [1, 0] });
    }
    for (const x of [-2.85, 2.85]) cases.push({ name: x < 0 ? 'Cliff left of the recess' : 'Cliff right of the recess', from: [x, 4], dir: [0, -1] });
    for (const x of [-1.4, 1.4]) cases.push({ name: x < 0 ? 'Seated stone figure, left' : 'Seated stone figure, right', from: [x, 4], dir: [0, -1] });
    cases.push({ name: 'Door slab with the socket ring', from: [0, 4], dir: [0, -1] });
    for (const z of [23, 25, 27, 29, 31]) cases.push({ name: 'Cliff, fill behind the outside of the bend, 1', from: [1.2 + (z - 22) * 0.7, z], dir: [-1, 0] });
    const byName: Record<string, { n: number; worst: number; note: string; met?: number }> = {};
    for (const k of cases) {
      const ends: Array<readonly [number, number]> = [];
      const held: string[] = [];
      let metTurned = false;
      for (const set of [original, flipped]) {
        const sim = walker(k.from[0], k.from[1]);
        sim.state.walker.y = k.from[1] < 7 ? -1.2 + (1.2 * (7 - k.from[1])) / 7 : -1.2;
        const w = sim.state.walker;
        for (let i = 0; i < 700; i++) {
          for (const n of resolveHorizontalCollision(w.x + k.dir[0] * 0.0217, w.y, w.z + k.dir[1] * 0.0217, R, live.eyeHeightM, set).collidedWith)
            if (Math.abs(find(n).turnYRad) > 1e-9) metTurned = true;
          tick(sim, set, k.dir[0], k.dir[1]);
        }
        ends.push([w.x, w.z]);
        held.push(resolveHorizontalCollision(w.x + k.dir[0] * 0.02, w.y, w.z + k.dir[1] * 0.02, R, live.eyeHeightM, set).collidedWith.map((s) => s.slice(0, 30)).join(' + ') || 'nothing');
      }
      const d = Math.hypot(ends[0][0] - ends[1][0], ends[0][1] - ends[1][1]);
      const row = (byName[k.name] ??= { n: 0, worst: 0, note: '' });
      row.n += 1;
      row.worst = Math.max(row.worst, d);
      // a press that met no turned solid on its way must end where it did before
      if (!metTurned) expect(d).toBe(0);
      else row.met = (row.met ?? 0) + 1;
      if (d > 1e-9 && !row.note) row.note = ` (from (${k.from[0]}, ${k.from[1]}): original ends (${r3(ends[0][0])}, ${r3(ends[0][1])}) held by ${held[0]}; trial ends (${r3(ends[1][0])}, ${r3(ends[1][1])}) held by ${held[1]})`;
    }
    for (const [name, row] of Object.entries(byName)) console.log(`TRIAL neighbour ${name}: ${row.n} presses, end places differ by at most ${r3(row.worst)} m; presses that met a turned solid on the way: ${row.met ?? 0}${row.note}`);
  });
});
