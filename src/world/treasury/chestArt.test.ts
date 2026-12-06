import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { resolveObjectPartId } from '../../parts/register';
import { buildTreasuryUnit } from './index';

describe('the openable treasury exhibit', () => {
  it('keeps the gold and blue pieces under the closed lid and leaves its woven lining after pickup', () => {
    const unit = buildTreasuryUnit({ seed: 1, tier: 'rough', blenderAssets: false });
    try {
      const mesh = (name: string) => {
        const found = unit.group.getObjectByName(name);
        expect(found, name).toBeInstanceOf(THREE.Mesh);
        return found as THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
      };
      const wood = mesh('treasury_hero_chest_lid_wood');
      const bronze = mesh('treasury_hero_chest_lid_bronze');
      const rim = mesh('treasury_hero_chest_rim_wood');
      const lining = mesh('treasury_chest_lining_cloth');
      const pieces = ['treasury_gold_scorpion_jewel', 'treasury_gold_scorpion_jewel_inlay'].map(mesh);
      expect(lining.material.map).toBeInstanceOf(THREE.Texture);
      expect(lining.geometry.getAttribute('color')).toBeDefined();
      expect(wood.parent).toBe(bronze.parent);
      expect(wood.parent).not.toBe(rim.parent);
      expect(pieces[0].material).not.toBe(pieces[1].material);
      expect(resolveObjectPartId(rim)).toBe('treasury.chests');
      expect(pieces.map(p => resolveObjectPartId(p))).toEqual([
        'hands.in-the-hand-gold-scorpion-jewel', 'hands.in-the-hand-gold-scorpion-jewel',
      ]);
      unit.setChestOpen(0);
      unit.group.updateMatrixWorld(true);
      // Cast from below the two closed lid meshes through every distinct jewel vertex.
      // A missed ray is an uncovered piece. A nonpositive gap is an intersection.
      const heights = new Map<string, THREE.Vector3>();
      for (const piece of pieces) {
        const pos = piece.geometry.getAttribute('position');
        for (let i = 0; i < pos.count; i++) {
          const v = new THREE.Vector3().fromBufferAttribute(pos, i).applyMatrix4(piece.matrixWorld);
          const key = v.x + '/' + v.z;
          if (v.y > (heights.get(key)?.y ?? -Infinity)) heights.set(key, v);
        }
      }
      expect(heights.size).toBeGreaterThan(500);
      const ray = new THREE.Raycaster(), up = new THREE.Vector3(0, 1, 0);
      let minimumGap = Infinity, closedGap = Infinity, uncovered = 0;
      for (let step = 0; step <= 10; step++) {
        unit.setChestOpen(step / 10);
        unit.group.updateMatrixWorld(true);
        for (const v of heights.values()) {
          ray.set(new THREE.Vector3(v.x, v.y - 2, v.z), up);
          const hit = ray.intersectObjects([wood, bronze], false)[0];
          if (hit) minimumGap = Math.min(minimumGap, hit.point.y - v.y);
          else if (step === 0) uncovered++;
        }
        if (step === 0) closedGap = minimumGap;
      }
      if (process.env.CHEST_CLEARANCE_REPORT)
        console.info('Closed lid: %d samples; %d uncovered; gap %d mm; minimum across 11 poses %d mm',
          heights.size, uncovered, Number((closedGap * 1000).toFixed(2)), Number((minimumGap * 1000).toFixed(2)));
      expect(uncovered).toBe(0);
      expect(minimumGap).toBeGreaterThan(0.001);
      unit.setChestOpen(1);
      unit.setJewelTaken(true);
      expect(pieces.every(p => !p.visible)).toBe(true);
      expect([wood, bronze, rim, lining].every(p => p.visible)).toBe(true);
      unit.setJewelTaken(false);
      expect(pieces.every(p => p.visible)).toBe(true);
    } finally {
      unit.dispose();
    }
  });
});
