import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { ESCAPE_INTERIOR_SAND_ZONES } from './spec';
import { buildEscapeUnit } from './index';

describe('Key Room doorway rising sand sheet bounds (Ruling 538ce c)', () => {
  it('keeps both Key Room doorway sand zones strictly inside the stone jambs and flush with the thresholds', () => {
    const northDoor = ESCAPE_INTERIOR_SAND_ZONES.find(
      (z) => z.id === 'sand_flood_door_gallery_keyroom',
    );
    const southDoor = ESCAPE_INTERIOR_SAND_ZONES.find(
      (z) => z.id === 'sand_flood_door_bridge_keyroom',
    );
    expect(northDoor).toBeDefined();
    expect(southDoor).toBeDefined();

    // North doorway to Gallery: opening x in [-0.50, 0.50], threshold z in [-70.2, -70.0]
    expect(northDoor!.minX).toBeGreaterThan(-0.5);
    expect(northDoor!.maxX).toBeLessThan(0.5);
    expect(northDoor!.minZ).toBeGreaterThanOrEqual(-70.2);
    expect(northDoor!.maxZ).toBeLessThanOrEqual(-70.0);

    // South doorway to Blade Bridge: opening x in [-0.60, 0.60], threshold z in [-66.0, -65.0]
    expect(southDoor!.minX).toBeGreaterThan(-0.6);
    expect(southDoor!.maxX).toBeLessThan(0.6);
    expect(southDoor!.minZ).toBeGreaterThanOrEqual(-66.0);
    expect(southDoor!.maxZ).toBeLessThanOrEqual(-65.0);
  });

  it('produces flat-ended doorway thresholds without upturned jamb flaps in the built interior sand mesh', () => {
    const unit = buildEscapeUnit({ tier: 'film', seed: 1 });
    try {
      const flood = unit.sandFloodInteriorMesh;
      expect(flood).toBeDefined();
      const pos = flood.geometry.attributes.position as THREE.BufferAttribute;
      let northCount = 0;
      let southCount = 0;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const y = pos.getY(i);
        const z = pos.getZ(i);
        if (y < -0.5) continue; // skip vertical edge-skirt vertices
        // Strictly inside north doorway opening (-70.2 < z < -70.0)
        if (z > -70.199 && z < -70.001) {
          northCount++;
          expect(Math.abs(x)).toBeLessThan(0.5);
          expect(y).toBeGreaterThanOrEqual(0.015);
          expect(y).toBeLessThan(0.06);
        }
        // Strictly inside south doorway opening (-66.0 < z < -65.0)
        if (z > -65.999 && z < -65.001) {
          southCount++;
          expect(Math.abs(x)).toBeLessThan(0.6);
          expect(y).toBeGreaterThanOrEqual(0.015);
          expect(y).toBeLessThan(0.06);
        }
      }
      expect(northCount).toBeGreaterThan(0);
      expect(southCount).toBeGreaterThan(0);
    } finally {
      unit.dispose();
    }
  });
});
