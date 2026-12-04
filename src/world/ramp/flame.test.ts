import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { createRampFlameGeometry, createRampFlames, RAMP_FLAME_LAYERS } from './flame';

const SPECS = [
  { name: 'brazier', position: [1.85, 0.33, -5.4] as const, width: 1.0, height: 0.7 },
  { name: 'torch', position: [-2.15, 0.76, -15.2] as const, width: 0.5, height: 0.3 },
];

describe('ramp sculpted flames (in work)', () => {
  it('shapes a tongue, not a cone: the widest ring sits above the root and the rings are lobed', () => {
    const geo = createRampFlameGeometry(0.148, 0.96, 20, 18);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const rings = new Map<number, number[]>();
    for (let i = 0; i < pos.count; i++) {
      const y = Math.round(pos.getY(i) * 1000);
      const r = Math.hypot(pos.getX(i), pos.getZ(i));
      rings.set(y, [...(rings.get(y) ?? []), r]);
    }
    const ys = [...rings.keys()].sort((a, b) => a - b);
    const maxR = (y: number) => Math.max(...rings.get(y)!);
    const widest = ys.reduce((best, y) => (maxR(y) > maxR(best) ? y : best), ys[0]);
    expect(widest).toBeGreaterThan(ys[0]); // a cone is widest at its foot
    expect(widest).toBeLessThan(ys[ys.length - 1]);
    expect(maxR(ys[0])).toBeLessThan(0.01);
    expect(maxR(ys[ys.length - 1])).toBeLessThan(0.01);
    const mid = rings.get(widest)!;
    expect(Math.max(...mid) - Math.min(...mid)).toBeGreaterThan(0.01); // lobed, not round
    geo.dispose();
  });

  it('shows a fire only while it is lit and gives the same flame for the same seed and time', () => {
    const a = createRampFlames(SPECS, 7);
    const b = createRampFlames(SPECS, 7);
    expect(a.roots).toHaveLength(2);
    expect(a.roots.every((r) => !r.visible)).toBe(true);
    a.update([true, false], 3.25);
    b.update([true, false], 3.25);
    expect(a.roots[0].visible).toBe(true);
    expect(a.roots[1].visible).toBe(false);
    expect(a.roots[0].scale.toArray()).toEqual(b.roots[0].scale.toArray());
    expect(a.roots[0].children).toHaveLength(RAMP_FLAME_LAYERS.length);
    const phase = (rig: typeof a) =>
      ((rig.roots[0].children[0] as THREE.Mesh).material as THREE.ShaderMaterial).uniforms.uPhase.value;
    expect(phase(a)).toBe(phase(b));
    for (const child of a.roots[0].children) {
      expect(((child as THREE.Mesh).geometry as THREE.BufferGeometry).type).not.toBe('ConeGeometry');
    }
    a.dispose();
    b.dispose();
  });
});
