// Round 4, diagnostics only: the actual walker body (src/walk/live-step.ts, stepLiveTicks: a round body of radius
// walk.bodyWidthM / 2 = 0.2 m, stepped at 60 Hz and 1.3 m/s, resolved by resolveHorizontalCollision at the body's own
// centre) against each bent face, through both bends (the mouth at (4.589, 28.553) and the bend at (0, 22)), in both
// directions. It separates three things a stop off the drawn face could be:
//   - the normal push-out: the body's centre stops one radius (0.2 m) off the face, the same along the whole face;
//   - a probe offset: the centre stops a constant distance off the face that is not the radius;
//   - a rotation error: the face that stops the body is not parallel to the drawn one.
// Nothing is changed: world/layout.json is read through buildLayoutColliders, the walker is the engine's own.
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import config from '../../../config/showcase.json';
import { buildLayoutColliders, resolveHorizontalCollision, type BoxCollider } from '../../scenes/colliders';
import { WalkSimulation } from '../../walk/simulation';
import { liveNumbers, stepLiveTicks } from '../../walk/live-step';

const live = liveNumbers(config);
const R = live.bodyWidthM / 2;
const colliders = buildLayoutColliders();
const LEFT = 'Cliff, left of the bent canyon, out to the face at the mouth';
const RIGHT = 'Cliff, right of the bent canyon, out to the face at the mouth';
const S_LEFT = 'Cliff, left of the straight canyon';
const S_RIGHT = 'Cliff, right of the straight canyon';
const find = (name: string): BoxCollider => {
  const c = colliders.find((k) => k.name === name);
  if (!c) throw new Error(`no collider named ${name}`);
  return c;
};
const TURN = (35 * Math.PI) / 180;
const DIR: readonly [number, number] = [Math.sin(TURN), Math.cos(TURN)]; // along the bent leg, from the bend to the mouth
const ACROSS: readonly [number, number] = [Math.cos(TURN), -Math.sin(TURN)]; // to the walker's left hand going in (+x side)
const BEND: readonly [number, number] = [0, 22];
const MOUTH: readonly [number, number] = [4.589, 28.553];
const r3 = (v: number): number => Math.round(v * 1000) / 1000;

/** A point in the box's own frame when the box is turned as three.js turns it by rotation.y = turn. */
function local(c: BoxCollider, x: number, z: number, turn: number): readonly [number, number] {
  const m = new THREE.Matrix4().makeRotationY(turn).setPosition(c.centre[0], c.centre[1], c.centre[2]).invert();
  const v = new THREE.Vector3(x, c.centre[1], z).applyMatrix4(m);
  return [v.x, v.z];
}
/** Signed distance from (x, z) to the box turned by `turn`: negative inside. */
function dist(c: BoxCollider, x: number, z: number, turn: number): number {
  const [lx, lz] = local(c, x, z, turn);
  const qx = Math.abs(lx) - c.size[0] / 2;
  const qz = Math.abs(lz) - c.size[2] / 2;
  return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0);
}
const drawn = (c: BoxCollider, x: number, z: number): number => dist(c, x, z, c.turnYRad);
const mirrored = (c: BoxCollider, x: number, z: number): number => dist(c, x, z, -c.turnYRad);
function corners(c: BoxCollider, turn: number): string {
  const m = new THREE.Matrix4().makeRotationY(turn).setPosition(c.centre[0], c.centre[1], c.centre[2]);
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]]
    .map(([a, b]) => {
      const v = new THREE.Vector3((a * c.size[0]) / 2, 0, (b * c.size[2]) / 2).applyMatrix4(m);
      return `(${r3(v.x)}, ${r3(v.z)})`;
    })
    .join(' ');
}
function inBand(c: BoxCollider): boolean {
  if (!c.active || (c.category !== 'wall' && c.category !== 'obstacle')) return false;
  const y = -1.2;
  return !(c.centre[1] + c.size[1] / 2 < y + 0.15 || c.centre[1] - c.size[1] / 2 > y + live.eyeHeightM);
}
const solids = colliders.filter(inBand);

function walker(x: number, z: number): WalkSimulation {
  const sim = new WalkSimulation(config.seed, config.clock.tickHz);
  const w = sim.state.walker;
  w.x = x;
  w.z = z;
  w.y = -1.2;
  return sim;
}
/** One tick of the engine's own walk toward a heading (forward 1) with an optional side push (right -1, 0, 1). */
function tick(sim: WalkSimulation, hx: number, hz: number, right = 0): void {
  sim.state.walker.yaw = Math.atan2(-hx, -hz);
  stepLiveTicks(sim, colliders, live, { forward: 1, right, turn: 0, run: false }, 1);
}

interface Leg { name: string; from: readonly [number, number]; to: readonly [number, number] }
interface LegResult {
  ticks: number; pushedTicks: number; maxOffLine: number;
  minDrawnLeft: number; minDrawnRight: number; minMirLeft: number; minMirRight: number; minOther: number; minOtherName: string; hit: string[];
}
function walkLeg(sim: WalkSimulation, leg: Leg): LegResult {
  const w = sim.state.walker;
  const len = Math.hypot(leg.to[0] - leg.from[0], leg.to[1] - leg.from[1]);
  const ux = (leg.to[0] - leg.from[0]) / len;
  const uz = (leg.to[1] - leg.from[1]) / len;
  const out: LegResult = { ticks: 0, pushedTicks: 0, maxOffLine: 0, minDrawnLeft: 1e9, minDrawnRight: 1e9, minMirLeft: 1e9, minMirRight: 1e9, minOther: 1e9, minOtherName: '', hit: [] };
  const step = live.walkSpeedMps / live.tickHz;
  for (let i = 0; i < 20000; i++) {
    const tx = leg.to[0] - w.x;
    const tz = leg.to[1] - w.z;
    const d = Math.hypot(tx, tz);
    if (d <= step) break;
    const wantX = w.x + (tx / d) * step;
    const wantZ = w.z + (tz / d) * step;
    const names = resolveHorizontalCollision(wantX, w.y, wantZ, R, live.eyeHeightM, colliders).collidedWith;
    tick(sim, tx / d, tz / d);
    out.ticks += 1;
    if (Math.hypot(w.x - wantX, w.z - wantZ) > 1e-9) out.pushedTicks += 1;
    for (const n of names) if (!out.hit.includes(n)) out.hit.push(n);
    out.maxOffLine = Math.max(out.maxOffLine, Math.abs((w.x - leg.from[0]) * uz - (w.z - leg.from[1]) * ux));
    out.minDrawnLeft = Math.min(out.minDrawnLeft, drawn(find(LEFT), w.x, w.z) - R);
    out.minDrawnRight = Math.min(out.minDrawnRight, drawn(find(RIGHT), w.x, w.z) - R);
    out.minMirLeft = Math.min(out.minMirLeft, mirrored(find(LEFT), w.x, w.z) - R);
    out.minMirRight = Math.min(out.minMirRight, mirrored(find(RIGHT), w.x, w.z) - R);
    for (const c of solids) {
      if (c.name === LEFT || c.name === RIGHT) continue;
      const k = mirrored(c, w.x, w.z) - R;
      if (k < out.minOther) { out.minOther = k; out.minOtherName = c.name; }
    }
  }
  return out;
}
const legLine = (l: Leg, r: LegResult): string =>
  `${l.name}: ${r.ticks} ticks, pushed on ${r.pushedTicks}, off its line by at most ${r3(r.maxOffLine)} m; body edge to the drawn bent faces: left ${r3(r.minDrawnLeft)} m, right ${r3(r.minDrawnRight)} m; ` +
  `to the solids the collision test holds for them: left ${r3(r.minMirLeft)} m, right ${r3(r.minMirRight)} m; to any other solid ${r3(r.minOther)} m (${r.minOtherName}); touched: ${r.hit.length ? r.hit.join(', ') : 'nothing'}`;

describe('round 4: the walker body against the bent faces', () => {
  it('layout, drawn corners and clearances', () => {
    for (const name of [LEFT, RIGHT]) {
      const c = find(name);
      console.log(`SWEEP corners ${name.slice(0, 31)}: drawn (rotation.y = +35) ${corners(c, c.turnYRad)}; as the collision test holds it (-35) ${corners(c, -c.turnYRad)}`);
    }
    const rows: string[] = [];
    for (let a = 0; a <= 8.001; a += 1) {
      const x = BEND[0] + DIR[0] * a;
      const z = BEND[1] + DIR[1] * a;
      const dl = drawn(find(LEFT), x, z);
      const dr = drawn(find(RIGHT), x, z);
      const ml = mirrored(find(LEFT), x, z);
      const mr = mirrored(find(RIGHT), x, z);
      rows.push(`${a} m: drawn L ${r3(dl)} R ${r3(dr)} (gap ${r3(dl + dr)}), collision L ${r3(ml)} R ${r3(mr)}`);
      if (a >= 1 && a <= 7) {
        expect(dl).toBeCloseTo(1.25, 2);
        expect(dr).toBeCloseTo(1.25, 2);
      }
    }
    console.log(`SWEEP clearances from the bent centre line, by metres from the bend: ${rows.join('; ')}`);
    console.log(`SWEEP body: radius ${R} m, step ${r3(live.walkSpeedMps / live.tickHz)} m, tested at the body's own centre (live-step.ts line 74); a body on the centre line has ${r3(1.25 - R)} m each side as drawn`);
  });

  it('the layout path, in and back, with the engine walker', () => {
    // the layout's line from the camp point (24.795, 52.949) crosses camp furniture (the map table holds the body
    // there: the camp's matter, not the entrance's), so the walk starts on that same line 10 m outside the mouth
    const CAMP: readonly [number, number] = [24.795, 52.949];
    const cl = Math.hypot(CAMP[0] - MOUTH[0], CAMP[1] - MOUTH[1]);
    const OUTSIDE: readonly [number, number] = [MOUTH[0] + ((CAMP[0] - MOUTH[0]) / cl) * 10, MOUTH[1] + ((CAMP[1] - MOUTH[1]) / cl) * 10];
    const turnAtMouth = (Math.acos(((CAMP[0] - MOUTH[0]) * DIR[0] + (CAMP[1] - MOUTH[1]) * DIR[1]) / cl) * 180) / Math.PI;
    console.log(`SWEEP bends: at the mouth the line turns ${r3(turnAtMouth)} degrees, at (0, 22) it turns 35`);
    const P: Array<readonly [number, number]> = [OUTSIDE, MOUTH, BEND, [0, 10], [0, 7]];
    const names = ['10 m outside to the mouth', 'mouth to the bend (bent leg)', 'bend to the court mouth (straight leg)', 'court mouth to the foot of the drift'];
    for (const dir of ['in', 'back'] as const) {
      const pts = dir === 'in' ? P : [...P].reverse();
      const sim = walker(pts[0][0], pts[0][1]);
      for (let i = 0; i + 1 < pts.length; i++) {
        const leg: Leg = { name: `${dir}, ${dir === 'in' ? names[i] : names[names.length - 1 - i]}`, from: pts[i], to: pts[i + 1] };
        const r = walkLeg(sim, leg);
        console.log(`SWEEP path ${legLine(leg, r)}`);
        expect(r.pushedTicks).toBe(0);
        expect(r.maxOffLine).toBeLessThan(0.022); // a leg starts within one step of the turn
      }
    }
  });

  it('pressed square into each bent face from the centre line, at each metre of the bent leg', () => {
    for (const [name, sign] of [[LEFT, -1], [RIGHT, 1]] as const) {
      const c = find(name);
      const rows: string[] = [];
      const stopPts: Array<readonly [number, number]> = [];
      for (let a = 1; a <= 7.001; a += 1) {
        const sx = BEND[0] + DIR[0] * a;
        const sz = BEND[1] + DIR[1] * a;
        const sim = walker(sx, sz);
        const w = sim.state.walker;
        let crossed = -1;
        for (let i = 0; i < 300; i++) {
          tick(sim, sign * ACROSS[0], sign * ACROSS[1]);
          if (crossed < 0 && drawn(c, w.x, w.z) < R - 1e-6) crossed = i;
        }
        const travelled = Math.hypot(w.x - sx, w.z - sz);
        const hit = resolveHorizontalCollision(w.x + sign * ACROSS[0] * 0.02, w.y, w.z + sign * ACROSS[1] * 0.02, R, live.eyeHeightM, colliders).collidedWith;
        rows.push(
          `${a} m: went ${r3(travelled)} m of 6.5 asked; centre ends ${r3(-drawn(c, w.x, w.z))} m inside the drawn rock at (${r3(w.x)}, ${r3(w.z)}); ` +
            `off the solid the collision test holds: ${r3(mirrored(c, w.x, w.z))} m; held by: ${hit.length ? hit.map((h) => h.slice(0, 38)).join(' + ') : 'nothing'}`,
        );
        if (hit.includes(name)) stopPts.push([w.x, w.z]);
        // a normal push-out would stop the centre 0.2 m short of the drawn face: travelled 1.05 m
        expect(travelled).toBeGreaterThan(1.25 - R + 0.5);
      }
      console.log(`SWEEP press ${sign < 0 ? 'left' : 'right'} bent face: ${rows.join(' | ')}`);
    }
  });

  it('where the bent cliffs do stop the body: one radius off the mirrored solid, on a face 70 degrees from the drawn one', () => {
    // walk at the solid the collision test holds, square to its long face, from 3 m outside it, at five places along it
    for (const name of [LEFT, RIGHT]) {
      const c = find(name);
      const stops: Array<readonly [number, number]> = [];
      const offs: number[] = [];
      for (const along of [-10, -5, 0, 5, 10]) {
        // the mirrored box's own frame: long axis x', its +z' face
        const m = new THREE.Matrix4().makeRotationY(-c.turnYRad).setPosition(c.centre[0], c.centre[1], c.centre[2]);
        const start = new THREE.Vector3(along, 0, c.size[2] / 2 + 3).applyMatrix4(m);
        const inward = new THREE.Vector3(0, 0, -1).transformDirection(m);
        const sim = walker(start.x, start.z);
        const w = sim.state.walker;
        let touchedOther = false;
        for (let i = 0; i < 200; i++) {
          const names = resolveHorizontalCollision(w.x + inward.x * 0.0217, w.y, w.z + inward.z * 0.0217, R, live.eyeHeightM, colliders).collidedWith;
          if (names.some((n) => n !== name)) touchedOther = true;
          tick(sim, inward.x, inward.z);
        }
        if (touchedOther) continue;
        stops.push([w.x, w.z]);
        offs.push(mirrored(c, w.x, w.z));
      }
      expect(stops.length).toBeGreaterThanOrEqual(2);
      for (const o of offs) expect(o).toBeCloseTo(R, 3);
      const a = stops[0];
      const b = stops[stops.length - 1];
      const stopAngle = (Math.atan2(b[0] - a[0], b[1] - a[1]) * 180) / Math.PI; // of the line of stops, from +z toward +x
      // the drawn long face runs along the box's x axis turned by +35: direction (cos 35, -sin 35) in (x, z)
      const drawnAngle = (Math.atan2(Math.cos(c.turnYRad), -Math.sin(c.turnYRad)) * 180) / Math.PI;
      let between = Math.abs(stopAngle - drawnAngle) % 180;
      if (between > 90) between = 180 - between;
      console.log(
        `SWEEP stops ${name.slice(0, 31)}: ${stops.length} free approaches; centre stops ${offs.map(r3).join(', ')} m off the mirrored solid (radius ${R}); ` +
          `the line of stops lies ${r3(between)} degrees from the drawn long face (push-out or a probe offset: 0; mirrored turn: 70)`,
      );
      expect(between).toBeCloseTo(70, 1);
    }
  });

  it('open ground the bent cliffs close where no rock is drawn (court, straight canyon, outside the mouth)', () => {
    // floor points every 0.1 m where a body stands clear of every drawn solid, and the collision test still moves it
    const zones: Array<{ name: string; x0: number; x1: number; z0: number; z1: number }> = [
      { name: 'court (x -3.5..3.5, z 1.9..10)', x0: -3.5, x1: 3.5, z0: 1.9, z1: 10 },
      { name: 'straight canyon (x -1.25..1.25, z 10..22)', x0: -1.25, x1: 1.25, z0: 10, z1: 22 },
      { name: 'outside the mouth (x -2..16, z 29..40)', x0: -2, x1: 16, z0: 29, z1: 40 },
    ];
    for (const zone of zones) {
      let free = 0;
      let closed = 0;
      let bx0 = 1e9, bx1 = -1e9, bz0 = 1e9, bz1 = -1e9;
      const who = new Set<string>();
      for (let x = zone.x0 + 0.05; x < zone.x1; x += 0.1) {
        for (let z = zone.z0 + 0.05; z < zone.z1; z += 0.1) {
          if (solids.some((c) => drawn(c, x, z) < R)) continue;
          free += 1;
          const y = z < 7 ? -1.2 + (1.2 * (7 - z)) / 7 : -1.2;
          const hit = resolveHorizontalCollision(x, y, z, R, live.eyeHeightM, colliders).collidedWith.filter((n) => n === LEFT || n === RIGHT);
          if (hit.length) {
            closed += 1;
            for (const h of hit) who.add(h === LEFT ? 'left bent cliff' : 'right bent cliff');
            bx0 = Math.min(bx0, x); bx1 = Math.max(bx1, x); bz0 = Math.min(bz0, z); bz1 = Math.max(bz1, z);
          }
        }
      }
      console.log(
        `SWEEP closed open ground, ${zone.name}: ${free} free places of 0.01 m2, ${closed} closed with nothing drawn (${r3(closed * 0.01)} m2)` +
          (closed ? `, by the ${[...who].join(' and ')}, within x ${r3(bx0)}..${r3(bx1)}, z ${r3(bz0)}..${r3(bz1)}` : ''),
      );
    }
  });

  it('control: the straight canyon walls stop the body one radius off the drawn face, the same at every station', () => {
    for (const [name, sign] of [[S_LEFT, -1], [S_RIGHT, 1]] as const) {
      const c = find(name);
      const offs: number[] = [];
      for (const z of [12, 14, 16, 18, 20]) {
        const sim = walker(0, z);
        const w = sim.state.walker;
        for (let i = 0; i < 150; i++) tick(sim, sign, 0);
        offs.push(drawn(c, w.x, w.z));
        expect(drawn(c, w.x, w.z)).toBeCloseTo(R, 3);
        expect(Math.abs(w.x)).toBeCloseTo(1.25 - R, 3);
      }
      console.log(`SWEEP control ${name}: centre stops ${offs.map(r3).join(', ')} m off the drawn face at z 12..20 (radius ${R})`);
    }
  });

  it('through both bends hugging each side, in and back: how far the body goes into the drawn rock', () => {
    // forward along the leg with a full side push (the keys' diagonal), one walk through both legs. 7.4 m from the
    // bend is inside both bent cliffs (the right one ends 7.8 m from the bend, at its face at the mouth).
    const far: readonly [number, number] = [BEND[0] + DIR[0] * 7.4, BEND[1] + DIR[1] * 7.4];
    const names = [LEFT, RIGHT, S_LEFT, S_RIGHT, 'Cliff, fill behind the outside of the bend, 1'];
    for (const dir of ['in', 'back'] as const) {
      for (const right of [-1, 1]) {
        const legs: Array<[readonly [number, number], readonly [number, number]]> = dir === 'in' ? [[far, BEND], [BEND, [0, 12.5]]] : [[[0, 12.5], BEND], [BEND, far]];
        let maxIn = -1e9;
        let maxAt = '';
        let stuck = 0;
        let lets = 0;
        let ticks = 0;
        const held = new Set<string>();
        const sim = walker(legs[0][0][0], legs[0][0][1]);
        const w = sim.state.walker;
        const note = (): void => {
          for (const n of names) {
            const pen = R - drawn(find(n), w.x, w.z);
            if (pen > maxIn) {
              maxIn = pen;
              maxAt = `(${r3(w.x)}, ${r3(w.z)}) in the ${n.slice(0, 34)}`;
            }
          }
        };
        for (const [from, to] of legs) {
          const len = Math.hypot(to[0] - from[0], to[1] - from[1]);
          const ux = (to[0] - from[0]) / len;
          const uz = (to[1] - from[1]) / len;
          for (let i = 0; i < 2500; i++) {
            if ((w.x - from[0]) * ux + (w.z - from[1]) * uz >= len) break;
            const px = w.x;
            const pz = w.z;
            for (const n of resolveHorizontalCollision(w.x + (ux - right * uz) * 0.0153, w.y, w.z + (uz + right * ux) * 0.0153, R, live.eyeHeightM, colliders).collidedWith) held.add(n.slice(0, 34));
            tick(sim, ux, uz, right);
            ticks += 1;
            note();
            if (Math.hypot(w.x - px, w.z - pz) < 1e-6) stuck += 1;
            // held in a corner by the side push: the walker lets the side key go and walks at the leg's end for two
            // thirds of a second, then hugs the wall again
            if (stuck > 60 && lets < 6) {
              lets += 1;
              stuck = 0;
              for (let k = 0; k < 40; k++) {
                const d = Math.hypot(to[0] - w.x, to[1] - w.z);
                if (d < 0.05) break;
                tick(sim, (to[0] - w.x) / d, (to[1] - w.z) / d);
                ticks += 1;
                note();
              }
            }
          }
        }
        console.log(`SWEEP hug ${dir}, pushing to the walker's ${right < 0 ? 'left' : 'right'}: ${ticks} ticks, body at most ${r3(maxIn)} m into drawn rock at ${maxAt}; ends at (${r3(w.x)}, ${r3(w.z)}); let go ${lets} times; held on the way by: ${[...held].join(' + ') || 'nothing'}`);
        // the finding, held as it stands: the body goes metres into the drawn bent rock
        expect(maxIn).toBeGreaterThan(2);
      }
    }
  });
});
