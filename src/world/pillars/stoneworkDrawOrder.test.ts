import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { buildPillarsUnit } from './index';

/**
 * Ruling 538op. three.js draws opaque meshes in the order of their materials' ids. The hall's carved stonework and
 * the hall's pillars lie within millimetres of each other in places, so the order in which the two were drawn
 * reached pixels of the fixed view `pillars.test`, and that order followed the order in which their files
 * arrived. The stonework's material is now made before any file is asked for, so its id is the lower one
 * whichever files arrive first.
 */
describe('Hall of Pillars: the stonework is drawn before the pillars whichever files arrive first (Ruling 538op)', () => {
  const geo = (): THREE.BufferGeometry => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 0, 1, 0], 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1], 2));
    return g;
  };
  const later = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));

  const idsWith = async (slow: 'hall_stonework' | 'hall_pillars'): Promise<{ stonework: number; pillars: number }> => {
    const wait = (url: string): Promise<void> => later(url.includes(slow) ? 40 : 0);
    const io = {
      loadGlb: async (url: string) => {
        await wait(url);
        const g = new THREE.Group();
        if (url.endsWith('/hall_stonework.glb') || url.endsWith('/hall_pillars.glb')) {
          const m = new THREE.Mesh(geo(), new THREE.MeshStandardMaterial());
          m.name = url.endsWith('/hall_stonework.glb') ? 'pillars_carved_stonework' : 'hall_pillars';
          g.add(m);
          return g;
        }
        throw new Error(`skip ${url}`);
      },
      loadTexture: async (url: string) => {
        await wait(url);
        return new THREE.Texture({ width: 16, height: 16 } as HTMLImageElement);
      },
    };
    const prevDoc = (globalThis as { document?: unknown }).document;
    (globalThis as { document?: unknown }).document = prevDoc ?? {};
    const unit = buildPillarsUnit({ seed: 1, tier: 'rough', blenderAssets: io });
    try {
      await unit.blenderReady;
      const stonework = unit.group.getObjectByName('pillars_carved_stonework') as THREE.Mesh;
      const pillars = unit.group.getObjectByName('hall_pillars') as THREE.Mesh;
      expect(stonework).toBeDefined();
      expect(pillars).toBeDefined();
      const a = stonework.material as THREE.MeshStandardMaterial;
      const b = pillars.material as THREE.MeshStandardMaterial;
      expect(a.name).toBe('hall_stonework_baked_pbr');
      expect(b.name).toBe('hall_pillars_baked_pbr');
      expect(a.map).not.toBeNull();
      expect(a.roughnessMap).not.toBeNull();
      expect(a.bumpMap).not.toBeNull();
      // `id` is the number three.js gives each material as it is made; the type files here do not declare it.
      const idOf = (m: THREE.Material): number => (m as unknown as { id: number }).id;
      return { stonework: idOf(a), pillars: idOf(b) };
    } finally {
      unit.dispose();
      if (prevDoc === undefined) delete (globalThis as { document?: unknown }).document;
      else (globalThis as { document?: unknown }).document = prevDoc;
    }
  };

  it('when the stonework files arrive last', async () => {
    const ids = await idsWith('hall_stonework');
    expect(ids.stonework).toBeLessThan(ids.pillars);
  });

  it('when the pillars files arrive last', async () => {
    const ids = await idsWith('hall_pillars');
    expect(ids.stonework).toBeLessThan(ids.pillars);
  });
});
