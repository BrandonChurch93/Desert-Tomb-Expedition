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
});
