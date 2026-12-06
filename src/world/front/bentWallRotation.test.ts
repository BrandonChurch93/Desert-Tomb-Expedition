// Round 3, separate from the art trial: the bent wall rotation disagreement, reproduced and named.
//
// NAME: "turn sign of the collision test". world/layout.json gives a solid's turn as `turn_y_deg`. The engine draws
// a turned box with three.js `rotation.y = +turn` (src/scenes/blockout.ts, buildColliderHelpers: `mesh.rotation.y =
// c.turnYRad`; src/world/front/geometry.ts, makeTransform(..., turnYDeg * DEG2RAD, ...)). The collision test
// (src/scenes/colliders.ts, resolveHorizontalCollision) brings the walker into the box's own space with
// `cos(-turn), sin(-turn)` in `lx = dx*cos - dz*sin; lz = dx*sin + dz*cos`, which is the inverse of three.js
// `rotation.y = -turn`. So the solid a walker collides with is the drawn box mirrored about its own centre:
// turned by -turn where the engine draws +turn. For turn 0 (and 90, 180 on a box) the two agree; for the two bent
// cliffs (turn 35, 32 m long) they do not.
//
// This file changes nothing: it reads world/layout.json through buildLayoutColliders and calls the collision test.
// No path, no collider and no layout value is edited here.

import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { buildLayoutColliders, LAYOUT_AREAS, resolveHorizontalCollision, type BoxCollider } from '../../scenes/colliders';

const colliders = buildLayoutColliders();
const LEFT = 'Cliff, left of the bent canyon, out to the face at the mouth';
const RIGHT = 'Cliff, right of the bent canyon, out to the face at the mouth';
const find = (name: string): BoxCollider => {
  const c = colliders.find((k) => k.name === name);
  if (!c) throw new Error(`no collider named ${name}`);
  return c;
};

/** Is (x, z) inside the box as three.js draws it with rotation.y = turn? */
function insideDrawn(c: BoxCollider, x: number, z: number, turn: number): boolean {
  const m = new THREE.Matrix4().makeRotationY(turn).setPosition(c.centre[0], c.centre[1], c.centre[2]).invert();
  const v = new THREE.Vector3(x, c.centre[1], z).applyMatrix4(m);
  return Math.abs(v.x) <= c.size[0] / 2 && Math.abs(v.z) <= c.size[2] / 2;
}

/** Within a hundredth of a millimetre of the box's own edge (where rounding may fall either way). */
function onEdge(c: BoxCollider, x: number, z: number, turn: number): boolean {
  const m = new THREE.Matrix4().makeRotationY(turn).setPosition(c.centre[0], c.centre[1], c.centre[2]).invert();
  const v = new THREE.Vector3(x, c.centre[1], z).applyMatrix4(m);
  return Math.abs(Math.abs(v.x) - c.size[0] / 2) < 1e-5 || Math.abs(Math.abs(v.z) - c.size[2] / 2) < 1e-5;
}

/** Does the collision test hold (x, z) to be inside this one box? A body of no breadth, standing on the canyon floor. */
function insideCollision(c: BoxCollider, x: number, z: number): boolean {
  return resolveHorizontalCollision(x, -1.2, z, 1e-6, 1.7, [c]).collidedWith.includes(c.name);
}

function compare(c: BoxCollider): { drawnOnly: number; collisionOnly: number; both: number; mirrored: number; n: number } {
  const reach = Math.hypot(c.size[0], c.size[2]) / 2 + 1;
  const step = 0.25;
  let drawnOnly = 0;
  let collisionOnly = 0;
  let both = 0;
  let mirrored = 0;
  let n = 0;
  for (let x = c.centre[0] - reach; x <= c.centre[0] + reach; x += step) {
    for (let z = c.centre[2] - reach; z <= c.centre[2] + reach; z += step) {
      const d = insideDrawn(c, x, z, c.turnYRad);
      const k = insideCollision(c, x, z);
      const m = insideDrawn(c, x, z, -c.turnYRad);
      n += 1;
      if (d && k) both += 1;
      else if (d) drawnOnly += 1;
      else if (k) collisionOnly += 1;
      if (m === k || onEdge(c, x, z, -c.turnYRad)) mirrored += 1;
    }
  }
  return { drawnOnly, collisionOnly, both, mirrored, n };
}

describe('bent wall rotation: the engine draws +turn, the collision test resolves -turn', () => {
  it('the layout turns both bent cliffs by 35 degrees', () => {
    for (const name of [LEFT, RIGHT]) {
      const c = find(name);
      expect(c.turnYRad).toBeCloseTo((35 * Math.PI) / 180, 9);
      expect(c.category === 'wall' || c.category === 'obstacle').toBe(true);
    }
  });

  it('as drawn (+turn) the bent canyon is the gap between the two cliffs: its centre line is free, its walls are 1.25 m off it', () => {
    // the layout's bent leg: from (0, 22) toward the mouth at (4.589, 28.553)
    const dir: [number, number] = [Math.sin((35 * Math.PI) / 180), Math.cos((35 * Math.PI) / 180)];
    const across: [number, number] = [dir[1], -dir[0]];
    const mouth: [number, number] = [4.589, 28.553];
    for (const c of [find(LEFT), find(RIGHT)]) {
      expect(insideDrawn(c, mouth[0], mouth[1], c.turnYRad)).toBe(false);
    }
    // 1 m behind the mouth's face line... the cliffs' faces: 1.3 m either side of the centre line is rock as drawn
    const back = 2;
    const px = mouth[0] - dir[0] * back;
    const pz = mouth[1] - dir[1] * back;
    expect(insideDrawn(find(LEFT), px - across[0] * 1.3, pz - across[1] * 1.3, find(LEFT).turnYRad)).toBe(true);
    expect(insideDrawn(find(RIGHT), px + across[0] * 1.3, pz + across[1] * 1.3, find(RIGHT).turnYRad)).toBe(true);
    expect(insideDrawn(find(LEFT), px - across[0] * 1.2, pz - across[1] * 1.2, find(LEFT).turnYRad)).toBe(false);
    expect(insideDrawn(find(RIGHT), px + across[0] * 1.2, pz + across[1] * 1.2, find(RIGHT).turnYRad)).toBe(false);
  });

  it('witness points: rock as drawn that the collision test leaves free, and free ground as drawn that it blocks', () => {
    const dir: [number, number] = [Math.sin((35 * Math.PI) / 180), Math.cos((35 * Math.PI) / 180)];
    const across: [number, number] = [dir[1], -dir[0]];
    const mouth: [number, number] = [4.589, 28.553];
    const px = mouth[0] - dir[0] * 2;
    const pz = mouth[1] - dir[1] * 2;
    const out: string[] = [];
    for (const [c, sign] of [[find(LEFT), -1], [find(RIGHT), 1]] as const) {
      // 3 m into the drawn rock from the bent canyon's centre line, 2 m inside the mouth
      const x = px + sign * across[0] * 3;
      const z = pz + sign * across[1] * 3;
      const drawn = insideDrawn(c, x, z, c.turnYRad);
      const hit = insideCollision(c, x, z);
      out.push(`${sign < 0 ? 'left' : 'right'} cliff, point (${x.toFixed(3)}, ${z.toFixed(3)}): drawn rock ${drawn}, collision blocks ${hit}`);
      expect(drawn).toBe(true);
    }
    // the bent canyon's own centre line, every half metre from the bend to the mouth: free as drawn
    let blockedOnCentre = 0;
    let centrePoints = 0;
    for (let a = 0; a <= 8.001; a += 0.5) {
      const x = dir[0] * a;
      const z = 22 + dir[1] * a;
      centrePoints += 1;
      for (const c of [find(LEFT), find(RIGHT)]) {
        expect(insideDrawn(c, x, z, c.turnYRad)).toBe(false);
      }
      if (insideCollision(find(LEFT), x, z) || insideCollision(find(RIGHT), x, z)) blockedOnCentre += 1;
    }
    out.push(`bent canyon centre line: ${centrePoints} points free as drawn, ${blockedOnCentre} of them blocked by the collision test`);
    console.log(`ROTATION witness: ${out.join('; ')}`);
  });

  it('over each cliff: the collision solid is not the drawn box, and is exactly the drawn box turned the other way', () => {
    for (const name of [LEFT, RIGHT]) {
      const c = find(name);
      const r = compare(c);
      const cell = 0.25 * 0.25;
      console.log(
        `ROTATION ${name.slice(0, 32)}: ${r.n} points at 0.25 m; rock as drawn but free to the collision test ${r.drawnOnly} (${(r.drawnOnly * cell).toFixed(1)} m2); ` +
          `open as drawn but blocked by the collision test ${r.collisionOnly} (${(r.collisionOnly * cell).toFixed(1)} m2); agreed rock ${r.both}; ` +
          `points where collision == box drawn with -turn: ${r.mirrored} of ${r.n}`,
      );
      expect(r.drawnOnly).toBeGreaterThan(0);
      expect(r.collisionOnly).toBeGreaterThan(0);
      // the name of the disagreement: the collision test's solid is the box turned by -turn
      expect(r.mirrored).toBe(r.n);
    }
  });

  it('the layout path through areas 1 and 2: which of its points lie in rock as drawn, and which the collision test blocks', () => {
    const cliffs = [find(LEFT), find(RIGHT)];
    const rows: string[] = [];
    let drawnHits = 0;
    let collisionHits = 0;
    let n = 0;
    for (const area of LAYOUT_AREAS) {
      if (area.id !== '1' && area.id !== '2') continue;
      for (const stop of area.path) {
        const [x, , z] = stop.p;
        n += 1;
        const d = cliffs.some((c) => insideDrawn(c, x, z, c.turnYRad));
        const k = cliffs.some((c) => insideCollision(c, x, z));
        if (d) drawnHits += 1;
        if (k) collisionHits += 1;
        if (d || k) rows.push(`area ${area.id} (${x}, ${z}) drawn rock ${d}, collision blocks ${k}`);
      }
    }
    console.log(`ROTATION path: ${n} layout path points in areas 1 and 2; in rock as drawn ${drawnHits}; blocked by the collision test ${collisionHits}${rows.length ? '; ' + rows.join('; ') : ''}`);
    expect(n).toBeGreaterThan(0);
    expect(drawnHits).toBe(0);
    expect(collisionHits).toBe(0);
  });

  it('control: a box with no turn is the same solid to both', () => {
    const c = colliders.find((k) => k.areaId === '2' && k.turnYRad === 0 && (k.category === 'wall' || k.category === 'obstacle'));
    expect(c).toBeDefined();
    if (!c) return;
    const r = compare(c);
    expect(r.drawnOnly).toBe(0);
    expect(r.collisionOnly).toBe(0);
  });

  it('control: the push comes back out along the same mirrored axes (a body pressed into the mirrored solid is put out of it)', () => {
    const c = find(LEFT);
    // a point just inside the mirrored solid's long face
    const m = new THREE.Matrix4().makeRotationY(-c.turnYRad).setPosition(c.centre[0], c.centre[1], c.centre[2]);
    const p = new THREE.Vector3(0, 0, c.size[2] / 2 - 0.05).applyMatrix4(m);
    const r = resolveHorizontalCollision(p.x, -1.2, p.z, 0.2, 1.7, [c]);
    expect(r.collidedWith).toContain(c.name);
    expect(insideDrawn(c, r.x, r.z, -c.turnYRad)).toBe(false);
  });
});
