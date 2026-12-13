import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { GALLERY_BOUNDS } from '../spec';
import {
  SHELL_LINER_DOORWAY,
  SHELL_LINER_GAP_M,
  SHELL_LINER_NORTH_DOORWAY,
  SHELL_LINER_NORTH_PLATE_Z,
  SHELL_LINER_NORTH_SILL_MIN_Z,
  SHELL_LINER_NORTH_STRIP_Z,
  SHELL_LINER_SOUTH_PLATE_Z,
  SHELL_LINER_STRIP_Z,
  buildShellLinerGeometry,
  createShellLiner,
  shellLinerInside,
  shellLinerQuads,
} from './shellLiner';

/** A small repeatable source of numbers in 0..1. */
function numbers(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

describe('the Gallery hall shell liner', () => {
  it('has 13 faces of two triangles, each looking into the hall', () => {
    const quads = shellLinerQuads();
    expect(quads).toHaveLength(13);
    const inside = shellLinerInside();
    for (const [a, b, c, d] of quads) {
      for (const [p, q, r] of [[a, b, c], [a, c, d]] as const) {
        const normal = new THREE.Vector3().subVectors(q, p).cross(new THREE.Vector3().subVectors(r, p));
        expect(normal.length()).toBeGreaterThan(0);
        expect(normal.dot(new THREE.Vector3().subVectors(inside, p))).toBeGreaterThan(0);
      }
    }
    const geometry = buildShellLinerGeometry();
    expect(geometry.getAttribute('position').count).toBe(13 * 6);
    expect(geometry.index).toBeNull();
  });

  it('stands behind the hall\'s own stone on every side', () => {
    const { min, max, floorLevel } = GALLERY_BOUNDS;
    const position = buildShellLinerGeometry().getAttribute('position');
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i);
      const y = position.getY(i);
      const z = position.getZ(i);
      // no corner of the liner lies inside the room the hall's stone encloses
      const insideRoom = x > min[0] && x < max[0] && y > floorLevel && y < max[1] && z > min[2] && z < -70.32;
      expect(insideRoom).toBe(false);
      // none lies beyond the south end wall's back (-70.02); only the sub-floor north threshold backing may extend under Burial's floor (-105.08)
      expect(z).toBeLessThan(-70.02);
      expect(z).toBeGreaterThanOrEqual(y < floorLevel ? SHELL_LINER_NORTH_SILL_MIN_Z - 1e-4 : -105.0);
    }
    expect(SHELL_LINER_GAP_M).toBeGreaterThanOrEqual(0.05);
    // the south plate and its strips: behind the painted wall (z -70.25), in front of the wall's back (z -70.02), 5 mm clear
    for (const z of [SHELL_LINER_SOUTH_PLATE_Z, SHELL_LINER_STRIP_Z]) {
      expect(z).toBeGreaterThan(-70.25 + 0.005);
      expect(z).toBeLessThan(-70.02 - 0.005);
    }
    expect(SHELL_LINER_SOUTH_PLATE_Z).not.toBe(SHELL_LINER_STRIP_Z);
    // the north plate and its strips: behind the gallery north wall (z -104.5), clear of the burial chamber (-105.0)
    for (const z of [SHELL_LINER_NORTH_PLATE_Z, SHELL_LINER_NORTH_STRIP_Z]) {
      expect(z).toBeLessThan(-104.5 - 0.005);
      expect(z).toBeGreaterThan(-105.0 + 0.005);
    }
    expect(SHELL_LINER_NORTH_PLATE_Z).not.toBe(SHELL_LINER_NORTH_STRIP_Z);
  });

  it('leaves both doorways open, with each hole\'s edge inside its wall\'s body', () => {
    const floor = GALLERY_BOUNDS.floorLevel;
    // the Key Room opening itself: x -0.5..0.5, y floor..floor + 2.005
    expect(SHELL_LINER_DOORWAY.minX).toBeLessThanOrEqual(-0.5 - 0.005);
    expect(SHELL_LINER_DOORWAY.maxX).toBeGreaterThanOrEqual(0.5 + 0.005);
    expect(SHELL_LINER_DOORWAY.minY).toBeLessThanOrEqual(floor - 0.005);
    expect(SHELL_LINER_DOORWAY.maxY).toBeGreaterThanOrEqual(floor + 2.005 + 0.005);
    // and no more than 2 cm beyond it
    expect(SHELL_LINER_DOORWAY.minX).toBeGreaterThanOrEqual(-0.52);
    expect(SHELL_LINER_DOORWAY.maxX).toBeLessThanOrEqual(0.52);
    expect(SHELL_LINER_DOORWAY.minY).toBeGreaterThanOrEqual(floor - 0.02);
    expect(SHELL_LINER_DOORWAY.maxY).toBeLessThanOrEqual(floor + 2.025);
    // the Burial Chamber opening itself: x -1.1..1.1, y floor..floor + 2.6
    expect(SHELL_LINER_NORTH_DOORWAY.minX).toBeLessThanOrEqual(-1.1 - 0.005);
    expect(SHELL_LINER_NORTH_DOORWAY.maxX).toBeGreaterThanOrEqual(1.1 + 0.005);
    expect(SHELL_LINER_NORTH_DOORWAY.minY).toBeLessThanOrEqual(floor - 0.005);
    expect(SHELL_LINER_NORTH_DOORWAY.maxY).toBeGreaterThanOrEqual(floor + 2.6 + 0.005);
    expect(SHELL_LINER_NORTH_DOORWAY.minX).toBeGreaterThanOrEqual(-1.15);
    expect(SHELL_LINER_NORTH_DOORWAY.maxX).toBeLessThanOrEqual(1.15);
    expect(SHELL_LINER_NORTH_DOORWAY.minY).toBeGreaterThanOrEqual(floor - 0.03);
    expect(SHELL_LINER_NORTH_DOORWAY.maxY).toBeLessThanOrEqual(floor + 2.65);
  });

  it('stops every line of sight from inside the hall to beyond the south wall, except through the doorway hole', () => {
    const liner = createShellLiner();
    liner.mesh.updateMatrixWorld(true);
    const { min, max, floorLevel } = GALLERY_BOUNDS;
    const next = numbers(20261211);
    const raycaster = new THREE.Raycaster();
    const from = new THREE.Vector3();
    const to = new THREE.Vector3();
    const direction = new THREE.Vector3();
    let throughHole = 0;
    let stopped = 0;
    for (let i = 0; i < 4000; i++) {
      // an eye anywhere inside the hall (12 cm clear of its stone), a point anywhere beyond the wall's back
      from.set(
        min[0] + 0.12 + next() * (max[0] - min[0] - 0.24),
        floorLevel + 0.12 + next() * (max[1] - floorLevel - 0.24),
        min[2] + 0.12 + next() * (-70.44 - min[2] - 0.12)
      );
      to.set(-30 + next() * 60, -20 + next() * 40, -70.015 + next() * 60);
      // one line in four aimed near the doorway, where the hole is
      if (i % 4 === 0) to.set(-1.5 + next() * 3, floorLevel - 0.5 + next() * 3, -70.0 + next() * 2);
      direction.subVectors(to, from);
      const length = direction.length();
      direction.divideScalar(length);
      raycaster.set(from, direction);
      raycaster.near = 0;
      raycaster.far = length;
      const hits = raycaster.intersectObject(liner.mesh, false);
      // where the line crosses the plate's plane
      const t = (SHELL_LINER_SOUTH_PLATE_Z - from.z) / direction.z;
      const x = from.x + direction.x * t;
      const y = from.y + direction.y * t;
      const inHole =
        x > SHELL_LINER_DOORWAY.minX && x < SHELL_LINER_DOORWAY.maxX && y > SHELL_LINER_DOORWAY.minY && y < SHELL_LINER_DOORWAY.maxY;
      if (hits.length === 0) {
        // the only way past the liner is the doorway's hole
        expect(inHole).toBe(true);
        throughHole++;
      } else {
        stopped++;
      }
    }
    expect(throughHole).toBeGreaterThan(20);
    expect(stopped).toBeGreaterThan(3000);
    liner.dispose();
  });

  it('is one plain dark mesh that casts and takes no shadow', () => {
    const liner = createShellLiner();
    expect(liner.mesh.name).toBe('gallery_shell_liner');
    expect(liner.mesh.material.color.getHex()).toBe(0x000000);
    expect(liner.mesh.material.side).toBe(THREE.FrontSide);
    expect(liner.mesh.material.transparent).toBe(false);
    expect(liner.mesh.material.fog).toBe(false);
    expect(liner.mesh.castShadow).toBe(false);
    expect(liner.mesh.receiveShadow).toBe(false);
    expect(liner.mesh.userData.standin).toBe(false);
    liner.dispose();
  });

  it('sends no triangles while it is to be left out of a picture, and all of them otherwise', () => {
    let leftOut = false;
    const liner = createShellLiner({ leftOutWhile: () => leftOut });
    const draw = liner.mesh.onBeforeRender as unknown as () => void;
    const range = liner.mesh.geometry.drawRange;
    draw();
    expect(range.start).toBe(0);
    expect(range.count).toBe(Infinity);
    leftOut = true;
    draw();
    expect(range.count).toBe(0);
    // straight after the draw it is whole again, whatever comes next
    (liner.mesh.onAfterRender as unknown as () => void)();
    expect(range.start).toBe(0);
    expect(range.count).toBe(Infinity);
    draw();
    expect(range.count).toBe(0);
    leftOut = false;
    draw();
    expect(range.count).toBe(Infinity);
    liner.dispose();
    // without the option the liner is always drawn whole
    const plain = createShellLiner();
    expect(plain.mesh.geometry.drawRange.count).toBe(Infinity);
    plain.dispose();
  });
});
