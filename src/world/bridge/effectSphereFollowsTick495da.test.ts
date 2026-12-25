import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { buildBridgeUnit } from './index';

/**
 * Order 495da. three.js keeps an instanced mesh's bounding sphere from the first frame the mesh is drawn in; it leaves
 * the mesh out of a frame whose view misses that sphere, and it orders see-through meshes by the sphere's centre.
 * On the Bridge an unlit fire's flame is written with no size at the unit's own origin, so a page whose first frame came before the fires were lit kept a sphere of no size there and the lit flames were left out of every view that missed that point.
 * The unit now drops the sphere where it writes these places each tick, so three.js works it out from the tick drawn
 * (the same change as the Hall of Pillars', Order 495cu a).
 */
const NAMES = ['bridge_flame_cores', 'bridge_flame_outers', 'bridge_dust_motes'] as const;
const T_FIRST = 15000 / 60;
const T_LATER = 15300 / 60;

type Unit = ReturnType<typeof buildBridgeUnit>;

const withUnit = <R>(run: (unit: Unit) => R, options: Parameters<typeof buildBridgeUnit>[0] = { seed: 1, tier: 'rough', initialFiresLit: [true, true, true, true] }): R => {
  const prevDoc = (globalThis as { document?: unknown }).document;
  (globalThis as { document?: unknown }).document = prevDoc ?? {};
  const unit = buildBridgeUnit(options);
  try {
    return run(unit);
  } finally {
    unit.dispose();
    if (prevDoc === undefined) delete (globalThis as { document?: unknown }).document;
    else (globalThis as { document?: unknown }).document = prevDoc;
  }
};

const meshOf = (unit: Unit, name: string): THREE.InstancedMesh => {
  const m = unit.group.getObjectByName(name) as THREE.InstancedMesh;
  expect(m, name).toBeDefined();
  expect(m.isInstancedMesh, name).toBe(true);
  return m;
};

/** What three.js does with an instanced mesh as it draws a frame: a sphere that is not there is worked out, one that is there is kept. */
const sphereAsDrawn = (m: THREE.InstancedMesh): number[] => {
  if (m.boundingSphere === null) m.computeBoundingSphere();
  const s = m.boundingSphere as THREE.Sphere;
  return [s.center.x, s.center.y, s.center.z, s.radius];
};

/** The sphere of the instances as they stand now, whatever the mesh holds. */
const sphereOfInstances = (m: THREE.InstancedMesh): number[] => {
  const c = new THREE.InstancedMesh(m.geometry, m.material, m.count);
  c.instanceMatrix.array.set(m.instanceMatrix.array);
  c.computeBoundingSphere();
  const s = c.boundingSphere as THREE.Sphere;
  return [s.center.x, s.center.y, s.center.z, s.radius];
};

describe('Bridge: the kept sphere of the moving effect instances follows the tick drawn (Order 495da)', () => {
  it('the sphere a frame is drawn with is the sphere of the instances at that tick', () => {
    withUnit((unit) => {
      for (const t of [0, T_FIRST, T_LATER, T_FIRST]) {
        unit.update(t);
        for (const n of NAMES) {
          const m = meshOf(unit, n);
          expect(sphereAsDrawn(m), `${n} at ${t}`).toEqual(sphereOfInstances(m));
        }
      }
    });
  });

  it('a page that drew an earlier tick first and a page that draws the later tick first hold the same spheres at the later tick', () => {
    const drawnFromTheStart = withUnit((unit) => {
      unit.update(T_FIRST);
      const first = NAMES.map((n) => sphereAsDrawn(meshOf(unit, n)));
      unit.update(T_LATER);
      const later = NAMES.map((n) => sphereAsDrawn(meshOf(unit, n)));
      return { first, later };
    });
    const startedLater = withUnit((unit) => {
      unit.update(T_LATER);
      return NAMES.map((n) => sphereAsDrawn(meshOf(unit, n)));
    });
    expect(drawnFromTheStart.later).toEqual(startedLater);
    // The instances do move between the two ticks: a sphere kept from the first draw would not be the later tick's.
    for (let i = 0; i < NAMES.length; i++) expect(drawnFromTheStart.first[i], NAMES[i]).not.toEqual(drawnFromTheStart.later[i]);
  });

  it('flames first drawn unlit and lit afterwards are held by the sphere of the lit tick', () => {
    withUnit((unit) => {
      unit.update(T_FIRST);
      const cores = meshOf(unit, 'bridge_flame_cores');
      const outers = meshOf(unit, 'bridge_flame_outers');
      // The first frame of a page that opens before the fires are lit: every flame has no size, at the unit's origin.
      for (const v of [...sphereAsDrawn(cores), ...sphereAsDrawn(outers)]) expect(Math.abs(v)).toBe(0);
      unit.setFiresLit([true, true, true, true], T_LATER);
      unit.update(T_LATER);
      const m4 = new THREE.Matrix4();
      const at = new THREE.Vector3();
      for (const m of [cores, outers]) {
        const [x, y, z, radius] = sphereAsDrawn(m);
        expect(radius, m.name).toBeGreaterThan(0.5);
        const centre = new THREE.Vector3(x, y, z);
        for (let i = 0; i < m.count; i++) {
          m.getMatrixAt(i, m4);
          at.setFromMatrixPosition(m4);
          expect(at.length(), `${m.name} flame ${i} stands away from the origin once lit`).toBeGreaterThan(1);
          expect(at.distanceTo(centre), `${m.name} flame ${i} lies inside the sphere`).toBeLessThanOrEqual(radius);
        }
      }
    }, { seed: 1, tier: 'rough', initialFiresLit: [false, false, false, false] });
  });
});
