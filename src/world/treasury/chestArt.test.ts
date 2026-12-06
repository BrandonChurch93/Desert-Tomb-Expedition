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

  it('verifies scorpion contact against the square-corner-folded cloth and triangle clearance at closed, halfway, and open states', () => {
    const unit = buildTreasuryUnit({ seed: 1, tier: 'preview', blenderAssets: false });
    try {
      unit.group.updateMatrixWorld(true);
      const cloth = unit.group.getObjectByName('treasury_chest_lining_cloth') as THREE.Mesh;
      const rim = unit.group.getObjectByName('treasury_hero_chest_rim_wood') as THREE.Mesh;
      const wood = unit.group.getObjectByName('treasury_hero_chest_lid_wood') as THREE.Mesh;
      const bronze = unit.group.getObjectByName('treasury_hero_chest_lid_bronze') as THREE.Mesh;
      const pieces = [
        unit.group.getObjectByName('treasury_gold_scorpion_jewel') as THREE.Mesh,
        unit.group.getObjectByName('treasury_gold_scorpion_jewel_inlay') as THREE.Mesh,
      ];

      // Cloth reaches all 4 square inner corners of the cedar rim (no pulled-in rounded cushion corners)
      const rimBox = new THREE.Box3().setFromObject(rim);
      const clothBox = new THREE.Box3().setFromObject(cloth);
      const rimThick = 0.048;
      expect(Math.abs(clothBox.min.x - (rimBox.min.x + rimThick))).toBeLessThan(0.005);
      expect(Math.abs(clothBox.max.x - (rimBox.max.x - rimThick))).toBeLessThan(0.005);
      expect(Math.abs(clothBox.min.z - (rimBox.min.z + rimThick))).toBeLessThan(0.005);
      expect(Math.abs(clothBox.max.z - (rimBox.max.z - rimThick))).toBeLessThan(0.005);

      // Raycast down onto cloth triangles from jewel vertices to verify contact without sinking or floating
      const ray = new THREE.Raycaster();
      const down = new THREE.Vector3(0, -1, 0);
      const jewelVerts: THREE.Vector3[] = [];
      for (const piece of pieces) {
        const pos = piece.geometry.getAttribute('position') as THREE.BufferAttribute;
        for (let i = 0; i < pos.count; i++) {
          jewelVerts.push(new THREE.Vector3().fromBufferAttribute(pos, i).applyMatrix4(piece.matrixWorld));
        }
      }
      const jewelMinY = Math.min(...jewelVerts.map(v => v.y));
      let minClothGap = Infinity;
      let contactVerts = 0;
      for (let i = 0; i < jewelVerts.length; i += 2) {
        const v = jewelVerts[i];
        ray.set(new THREE.Vector3(v.x, clothBox.max.y + 0.4, v.z), down);
        const hit = ray.intersectObject(cloth, false)[0];
        expect(hit).toBeDefined();
        const gap = v.y - hit.point.y;
        if (gap < minClothGap) minClothGap = gap;
        if (v.y <= jewelMinY + 0.012 && Math.abs(gap) <= 0.012) contactVerts++;
      }
      expect(minClothGap).toBeGreaterThan(-0.010);
      expect(minClothGap).toBeLessThan(0.012);
      expect(contactVerts).toBeGreaterThan(0);

      // Exact triangle-to-vertex minimum distance in closed (0.0), halfway (0.5), and open (1.0) states
      const extractTris = (mesh: THREE.Mesh): THREE.Triangle[] => {
        const g = mesh.geometry;
        const pos = g.getAttribute('position') as THREE.BufferAttribute;
        const idx = g.index;
        const count = idx ? idx.count : pos.count;
        const out: THREE.Triangle[] = [];
        for (let i = 0; i < count; i += 3) {
          const a = idx ? idx.getX(i) : i;
          const b = idx ? idx.getX(i + 1) : i + 1;
          const c = idx ? idx.getX(i + 2) : i + 2;
          out.push(
            new THREE.Triangle(
              new THREE.Vector3().fromBufferAttribute(pos, a).applyMatrix4(mesh.matrixWorld),
              new THREE.Vector3().fromBufferAttribute(pos, b).applyMatrix4(mesh.matrixWorld),
              new THREE.Vector3().fromBufferAttribute(pos, c).applyMatrix4(mesh.matrixWorld),
            ),
          );
        }
        return out;
      };
      const tmp = new THREE.Vector3();
      const poseClearancesMm: Record<string, number> = {};
      for (const [label, frac] of [['closed', 0.0], ['halfway', 0.5], ['open', 1.0]] as const) {
        unit.setChestOpen(frac);
        unit.group.updateMatrixWorld(true);
        const lidTris = [...extractTris(wood), ...extractTris(bronze)];
        let minDist = Infinity;
        for (let i = 0; i < jewelVerts.length; i += 4) {
          const v = jewelVerts[i];
          for (const tri of lidTris) {
            tri.closestPointToPoint(v, tmp);
            const d = v.distanceTo(tmp);
            if (d < minDist) minDist = d;
          }
        }
        poseClearancesMm[label] = Number((minDist * 1000).toFixed(2));
        expect(minDist).toBeGreaterThan(0.015);
      }
      if (process.env.CHEST_CLEARANCE_REPORT) {
        console.info(
          'Cloth contact: minGap=%d mm, contactVerts=%d; triangle clearances (mm): closed=%d, halfway=%d, open=%d',
          Number((minClothGap * 1000).toFixed(2)),
          contactVerts,
          poseClearancesMm.closed,
          poseClearancesMm.halfway,
          poseClearancesMm.open,
        );
      }
    } finally {
      unit.dispose();
    }
  });
});
