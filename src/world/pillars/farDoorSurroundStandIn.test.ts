import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { buildPillarsUnit } from './index';
import { collectMeshInventory, syncStandInFlags } from '../../parts/register';

const makeUvBufferGeo = (): THREE.BufferGeometry => {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]), 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 0, 1]), 2));
  geo.computeVertexNormals();
  return geo;
};

const makeLoadedImageTex = (): THREE.Texture => {
  const tex = new THREE.Texture();
  (tex as { image: unknown }).image = { width: 8, height: 8, naturalWidth: 8, naturalHeight: 8 };
  return tex;
};

describe('Hall of Pillars: far door surround stand-in row (Ruling 538qo item 4)', () => {
  it('maps the fallback pillars_far_door_surround to pillars.far-door-of-the-hall-two-stone-leaves-in-a-frame (never an unmapped orphan row)', () => {
    const unit = buildPillarsUnit({ seed: 1, tier: 'rough', blenderAssets: false });
    try {
      syncStandInFlags(unit.group);
      const rows = collectMeshInventory(unit.group);
      const orphan = rows.find((r) => r.rawLabel === 'pillars_far_door_surround' && r.resolvedPartId === null);
      expect(orphan).toBeUndefined();
    } finally {
      unit.dispose();
    }
  });

  it('removes the code-staged pillars_far_door_surround from the group once hall_far_door.glb loads, leaving 0 stand-in rows for far_door_surround', async () => {
    const unit = buildPillarsUnit({
      seed: 1,
      tier: 'rough',
      blenderAssets: {
        loadGlb: async (url: string) => {
          const g = new THREE.Group();
          if (url.includes('hall_far_door.glb')) {
            const surr = new THREE.Mesh(makeUvBufferGeo(), new THREE.MeshStandardMaterial());
            surr.name = 'far_door_surround';
            g.add(surr);
          }
          return g;
        },
        loadTexture: async () => makeLoadedImageTex(),
      },
    });
    try {
      await unit.blenderReady;
      expect(unit.group.getObjectByName('pillars_far_door_surround')).toBeUndefined();
      expect(unit.group.getObjectByName('pillars_far_door_surround_baked')).toBeDefined();
      syncStandInFlags(unit.group);
      const rows = collectMeshInventory(unit.group);
      const orphan = rows.find((r) => r.rawLabel === 'pillars_far_door_surround');
      expect(orphan).toBeUndefined();
    } finally {
      unit.dispose();
    }
  });
});
