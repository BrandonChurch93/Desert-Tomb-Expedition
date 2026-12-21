import { describe, expect, it } from 'vitest';
import { buildEscapeUnit } from './index';
import { ESCAPE_BOUNDS } from './spec';

describe('escape sand flood floor contact (Ruling 513h D7)', () => {
  it('keeps walkable interior sand flood vertices above floorLevelInterior once floodOffset clears the floor', () => {
    const unit = buildEscapeUnit({ seed: 1, tier: 'rough' });
    unit.setActive(true);
    unit.setEscapeProgress(0.16);
    unit.update(0);

    const mesh = unit.sandFloodInteriorMesh;
    const pos = mesh.geometry.getAttribute('position');
    const baseY = mesh.position.y;
    let minWalkableY = Infinity;

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      // Skip vertical edge-skirts (local y < -0.5) and intentional chasm lips / Pillars east talus skirt (x > 2.2)
      if (y < -0.5) continue;
      if (z >= -65.0 && z <= -54.0) continue; // Bridge chasm lips
      if (z >= -53.0 && z <= -28.0 && x > 2.2) continue; // Pillars east talus skirt into Treasury
      // Only check interior walkable room zones (Burial, Gallery, Keyroom, Pillars),
      // excluding the doorway threshold underlap edges (z in [-105.6, -104.1]).
      if (
        (z >= -112.0 && z <= -105.6 && Math.abs(x) <= 2.8) ||
        (z >= -104.0 && z <= -70.7 && Math.abs(x) <= 3.8) ||
        (z >= -69.5 && z <= -66.5 && x >= -2.2 && x <= 1.0) ||
        (z >= -52.5 && z <= -28.5 && x >= -4.0 && x <= 2.2)
      ) {
        const worldY = baseY + y;
        if (worldY < minWalkableY) minWalkableY = worldY;
      }
    }

    expect(minWalkableY).toBeGreaterThan(ESCAPE_BOUNDS.floorLevelInterior);
    unit.dispose();
  });

  it('joins Burial, doorway threshold, and Gallery sand flood flush across z = -105.0 and -104.5 (Ruling 538cc #4)', () => {
    for (const tier of ['rough', 'film'] as const) {
      const unit = buildEscapeUnit({ seed: 1, tier });
      const geo = unit.sandFloodInteriorMesh.geometry;
      const pos = geo.getAttribute('position');
      const uv = geo.getAttribute('uv');

      const expectedY = (x: number, z: number): number =>
        0.055 + 0.018 * Math.sin(x * 1.45 + z * 0.75) + 0.012 * Math.cos(x * 2.1 - z * 1.15);

      let checkedBoundaryVerts = 0;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const y = pos.getY(i);
        const z = pos.getZ(i);
        if (Math.abs(x) <= 1.01 && (Math.abs(z - -105.0) < 1e-4 || Math.abs(z - -104.5) < 1e-4)) {
          checkedBoundaryVerts += 1;
          expect(Math.abs(y - expectedY(x, z))).toBeLessThan(1e-4);
          expect(Math.abs(uv.getX(i) - x * 0.35)).toBeLessThan(1e-4);
          expect(Math.abs(uv.getY(i) - z * 0.35)).toBeLessThan(1e-4);
        }
      }
      expect(checkedBoundaryVerts).toBeGreaterThanOrEqual(10);
      unit.dispose();
    }
  });

  it('joins Key Room and Bridge ledges flush at y = 0.020 with their doorway thresholds (Ruling 538ck)', () => {
    for (const tier of ['rough', 'film'] as const) {
      const unit = buildEscapeUnit({ seed: 1, tier });
      const pos = unit.sandFloodInteriorMesh.geometry.getAttribute('position');
      let keyroomSouth = 0;
      let bridgeNorth = 0;
      let bridgeSouth = 0;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const y = pos.getY(i);
        const z = pos.getZ(i);
        if (y < -0.5) continue; // skip vertical edge-skirt vertices
        if (Math.abs(x) <= 0.59 && Math.abs(z - -66.0) < 1e-4) {
          keyroomSouth++;
          expect(Math.abs(y - 0.02)).toBeLessThan(1e-4);
        }
        if (Math.abs(x) <= 0.59 && Math.abs(z - -65.0) < 1e-4) {
          bridgeNorth++;
          expect(Math.abs(y - 0.02)).toBeLessThan(1e-4);
        }
        if (Math.abs(x) <= 1.24 && Math.abs(z - -54.0) < 1e-4) {
          bridgeSouth++;
          expect(Math.abs(y - 0.02)).toBeLessThan(1e-4);
        }
      }
      expect(keyroomSouth).toBeGreaterThanOrEqual(6);
      expect(bridgeNorth).toBeGreaterThanOrEqual(6);
      expect(bridgeSouth).toBeGreaterThanOrEqual(6);
      unit.dispose();
    }
  });
});
