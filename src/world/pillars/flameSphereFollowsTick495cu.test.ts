import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { buildPillarsUnit } from './index';

/**
 * Order 495cu (a). three.js keeps an instanced mesh's bounding sphere from the first frame the mesh is drawn in, and
 * it orders see-through meshes by the centre of that sphere. The hall's two flame layers flicker and its dust motes
 * drift, so the kept sphere, and with it the order the layers were drawn in, followed the tick a page happened to
 * draw first: a film piece drawn in one go and the same piece drawn from a later start differed by 1 of 255 in a few
 * pixels. The unit now drops the sphere whenever it moves these meshes, so three.js works it out from the tick drawn.
 */
describe('Hall of Pillars: the flames and dust motes are ordered by the tick drawn, not by the first tick a page drew (Order 495cu a)', () => {
  const NAMES = ['pillars_flames_core', 'pillars_flames_outer', 'pillars_dust_motes'] as const;
  const T_FIRST = 7920 / 60;
  const T_LATER = 8408 / 60;

  const withUnit = async <R>(run: (unit: ReturnType<typeof buildPillarsUnit>) => R, troughsLit = true): Promise<R> => {
    const io = {
      loadGlb: async (url: string): Promise<THREE.Group> => { throw new Error(`skip ${url}`); },
      loadTexture: async (url: string): Promise<THREE.Texture> => { throw new Error(`skip ${url}`); },
    };
    const prevDoc = (globalThis as { document?: unknown }).document;
    (globalThis as { document?: unknown }).document = prevDoc ?? {};
    const unit = buildPillarsUnit({ seed: 1, tier: 'rough', blenderAssets: io, troughsLit });
    try {
      await unit.blenderReady.catch(() => undefined);
      return run(unit);
    } finally {
      unit.dispose();
      if (prevDoc === undefined) delete (globalThis as { document?: unknown }).document;
      else (globalThis as { document?: unknown }).document = prevDoc;
    }
  };

  const meshOf = (unit: ReturnType<typeof buildPillarsUnit>, name: string): THREE.InstancedMesh => {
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

  it('a page that drew an earlier tick first and a page that draws the later tick first hold the same spheres at the later tick', async () => {
    const drawnFromTheStart = await withUnit((unit) => {
      unit.update(T_FIRST);
      const first = NAMES.map((n) => sphereAsDrawn(meshOf(unit, n)));
      unit.update(T_LATER);
      const later = NAMES.map((n) => sphereAsDrawn(meshOf(unit, n)));
      return { first, later };
    });
    const startedLater = await withUnit((unit) => {
      unit.update(T_LATER);
      return NAMES.map((n) => sphereAsDrawn(meshOf(unit, n)));
    });
    expect(drawnFromTheStart.later).toEqual(startedLater);
    // The meshes do move between the two ticks: a sphere kept from the first draw would not be the later tick's.
    for (let i = 0; i < NAMES.length; i++) expect(drawnFromTheStart.first[i], NAMES[i]).not.toEqual(drawnFromTheStart.later[i]);
  });

  it('the sphere a frame is drawn with is the sphere of the instances at that tick', async () => {
    await withUnit((unit) => {
      for (const t of [0, T_FIRST, T_LATER, T_FIRST]) {
        unit.update(t);
        for (const n of NAMES) {
          const m = meshOf(unit, n);
          expect(sphereAsDrawn(m), `${n} at ${t}`).toEqual(sphereOfInstances(m));
        }
      }
    });
  });

  it('with the troughs unlit the flames are not moved and keep the sphere they have; the dust motes still follow the tick', async () => {
    await withUnit((unit) => {
      unit.update(T_FIRST);
      const core = meshOf(unit, 'pillars_flames_core');
      const outer = meshOf(unit, 'pillars_flames_outer');
      const motes = meshOf(unit, 'pillars_dust_motes');
      const kept = [sphereAsDrawn(core), sphereAsDrawn(outer)];
      const motesFirst = sphereAsDrawn(motes);
      unit.update(T_LATER);
      expect(core.boundingSphere).not.toBeNull();
      expect(outer.boundingSphere).not.toBeNull();
      expect([sphereAsDrawn(core), sphereAsDrawn(outer)]).toEqual(kept);
      expect(sphereAsDrawn(motes)).toEqual(sphereOfInstances(motes));
      expect(sphereAsDrawn(motes)).not.toEqual(motesFirst);
    }, false);
  });
});
