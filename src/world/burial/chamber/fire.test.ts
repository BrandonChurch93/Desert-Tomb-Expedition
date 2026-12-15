// Trench fire and haze of the built burial chamber: where the tongues stand, that the same seed gives the same
// fire, and that lighting and putting out the fires shows and hides the whole rig.
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { readFileSync } from 'node:fs';
import { BURIAL_HAZE_LEVELS, BURIAL_TRENCH_FIRE_ROWS, createBurialTrenchFire, layOutBurialTrenchFire } from './fire';

const layout = JSON.parse(readFileSync('world/layout.json', 'utf8')) as {
  areas: { unit?: string; bounds: { min: number[]; max: number[] }; fires?: { p?: number[]; centre?: number[] }[] }[];
};
const area = layout.areas.find((a) => a.unit === 'burial')!;

describe('burial chamber trench fire', () => {
  it('stands every tongue inside the chamber, on the three fire rows', () => {
    const tongues = layOutBurialTrenchFire(1922);
    expect(tongues.length).toBeGreaterThan(60);
    for (const t of tongues) {
      for (let k = 0; k < 3; k++) {
        expect(t.position[k]).toBeGreaterThanOrEqual(area.bounds.min[k]);
        expect(t.position[k]).toBeLessThanOrEqual(area.bounds.max[k]);
      }
      const onRow = BURIAL_TRENCH_FIRE_ROWS.some((r) => {
        const along = Math.abs(r.to[0] - r.from[0]) > 0.01 ? 0 : 2;
        const across = along === 0 ? 2 : 0;
        return (
          Math.abs(t.position[across] - r.from[across]) <= 0.05 &&
          t.position[along] >= Math.min(r.from[along], r.to[along]) - 0.05 &&
          t.position[along] <= Math.max(r.from[along], r.to[along]) + 0.05
        );
      });
      expect(onRow).toBe(true);
      expect(t.height).toBeGreaterThan(0.15);
      expect(t.height).toBeLessThan(0.85);
    }
  });

  it('gives the same fire for the same seed and another for another seed', () => {
    expect(layOutBurialTrenchFire(7)).toEqual(layOutBurialTrenchFire(7));
    expect(layOutBurialTrenchFire(7)).not.toEqual(layOutBurialTrenchFire(8));
  });

  it('draws sculpted tongues and soft haze, shown only while the fires burn', () => {
    const rig = createBurialTrenchFire(1922);
    const flames = rig.group.children.filter((c) => c.name.startsWith('burial_chamber_flame')) as THREE.InstancedMesh[];
    const haze = rig.group.children.filter((c) => c.name === 'burial_chamber_haze') as THREE.Mesh[];
    expect(flames).toHaveLength(2);
    expect(haze).toHaveLength(BURIAL_HAZE_LEVELS.length);
    for (const f of flames) {
      expect(f.count).toBe(rig.tongueCount);
      // a tongue is a closed round form, not a flat card: it has width on both level axes
      f.geometry.computeBoundingBox();
      const size = f.geometry.boundingBox!.getSize(new THREE.Vector3());
      expect(size.x).toBeGreaterThan(0.5);
      expect(size.z).toBeGreaterThan(0.5);
      expect((f.material as THREE.ShaderMaterial).blending).toBe(THREE.AdditiveBlending);
    }
    for (const h of haze) expect((h.material as THREE.ShaderMaterial).fragmentShader).toContain('smoothstep(0.32, 0.96, r)');
    rig.setLit(false);
    expect(rig.group.visible).toBe(true);
    expect(rig.group.scale.x).toBe(0);
    rig.setLit(true, 1.1);
    rig.update(2.5);
    expect(rig.group.visible).toBe(true);
    expect(rig.group.scale.x).toBe(1);
    expect((flames[0].material as THREE.ShaderMaterial).uniforms.uPhase.value).toBeCloseTo(7.75, 5);
    rig.dispose();
  });
});
