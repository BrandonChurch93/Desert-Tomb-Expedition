// Test-first guard for Ruling 538ro part B item 3 / Ruling 538rp (merge code 494si):
// Once the built Burial Chamber models (hall/sarcophagus, mummy, treasure piles, dried flower garlands,
// and hero gold mask) are mounted, their replaced code staging meshes leave the scene graph so no hidden
// stand-in rows linger in meshInventory(), while unit.dispose() and interactive parent groups stay intact.

import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { buildBurialUnit } from './index';
import { BURIAL_CHAMBER_STAGING_MESH_NAMES, hideBurialChamberStaging } from './chamber/loader';
import { BURIAL_PROP_REPLACES, mountBurialProp } from './mummyLoader';
import { BURIAL_GARLANDS_REPLACES, mountBurialGarlands } from './garlandsLoader';
import { mountBurialMask } from './mask/loader';

function makeDummyGlb(name: string): THREE.Group {
  const g = new THREE.Group();
  const m = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1), new THREE.MeshStandardMaterial());
  m.name = name;
  g.add(m);
  return g;
}

describe('Burial hidden stand-in rows leave the scene once built models mount (494si / Ruling 538rp)', () => {
  it('detaches all replaced chamber, mummy, treasure-pile, garlands, and mask staging meshes from the scene graph', () => {
    const unit = buildBurialUnit();
    const mat = new THREE.MeshStandardMaterial();
    const maskStagingChildren = [...unit.maskGroup.children];
    expect(maskStagingChildren.length).toBeGreaterThan(0);

    try {
      const hiddenChamber = hideBurialChamberStaging(unit.meshes);
      expect(hiddenChamber.length).toBe(BURIAL_CHAMBER_STAGING_MESH_NAMES.length);

      mountBurialProp('mummy', unit.group, makeDummyGlb('mummy_built'), mat);
      mountBurialProp('treasure_piles', unit.group, makeDummyGlb('treasure_piles_built'), mat);
      mountBurialGarlands(unit.group, makeDummyGlb('garlands_built'), mat);
      mountBurialMask(unit.maskGroup, makeDummyGlb('mask_built'), mat);

      const remainingNames = new Set<string>();
      unit.group.traverse((obj) => {
        if (obj.name) remainingNames.add(obj.name);
      });

      const forbiddenNames = [
        ...BURIAL_CHAMBER_STAGING_MESH_NAMES,
        ...BURIAL_PROP_REPLACES.mummy,
        ...BURIAL_PROP_REPLACES.treasure_piles,
        ...BURIAL_GARLANDS_REPLACES,
      ];

      const leaked = forbiddenNames.filter((name) => remainingNames.has(name));
      expect(leaked).toEqual([]);

      // Mask staging children must be detached from heroMaskGroup
      for (const child of maskStagingChildren) {
        expect(child.parent).toBeNull();
      }

      // Interactive parent groups stay in the scene graph for lid slide, wallClearance, and mask pickup
      expect(unit.group.getObjectByName('burial_sarcophagus_lid_group')).toBe(unit.sarcophagusLid);
      expect(unit.group.getObjectByName('burial_hero_gold_mask')).toBe(unit.maskGroup);
    } finally {
      mat.dispose();
      unit.dispose();
    }
  });
});
