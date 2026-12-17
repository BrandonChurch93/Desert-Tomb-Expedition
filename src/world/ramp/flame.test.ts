import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import {
  createRampFlameGeometry,
  createRampFlames,
  RAMP_FIRE_MIN_NORTH_Z,
  RAMP_FLAME_LAYERS,
  shouldDrawRampFire,
} from './flame';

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

  it('gates Entry Ramp fire by room Z range and doorway portal frustum (Ruling 538ki)', () => {
    const makeCam = (pos: [number, number, number], target: [number, number, number], fov = 55): THREE.PerspectiveCamera => {
      const cam = new THREE.PerspectiveCamera(fov, 16 / 9, 0.1, 200);
      cam.position.set(pos[0], pos[1], pos[2]);
      cam.lookAt(target[0], target[1], target[2]);
      cam.updateMatrixWorld(true);
      cam.updateProjectionMatrix();
      return cam;
    };

    // Inside Entry Ramp (z in [-29, +1]): always drawn regardless of look direction
    expect(shouldDrawRampFire(makeCam([0, -0.15, -14], [0, -0.15, -28]))).toBe(true);
    expect(shouldDrawRampFire(makeCam([0, -0.15, -14], [0, -0.15, 0]))).toBe(true);

    // North of cutoff (Bridge, Key Room, Gallery, Burial): never drawn even facing south
    expect(shouldDrawRampFire(makeCam([0, -1.9, -57.5], [0, -1.9, -10]))).toBe(false);
    expect(shouldDrawRampFire(makeCam([0, -1.9, -67.5], [0, -1.9, -10]))).toBe(false);
    expect(shouldDrawRampFire(makeCam([0, -1.9, -87.3], [0, -1.9, -10]))).toBe(false);
    expect(shouldDrawRampFire(makeCam([0, -1.9, RAMP_FIRE_MIN_NORTH_Z - 0.1], [0, -1.9, -10]))).toBe(false);

    // Hall of Pillars facing south toward Entry Ramp: drawn; facing north away: hidden
    expect(shouldDrawRampFire(makeCam([0, -1.9, -39.0], [0, -1.9, -10]))).toBe(true);
    expect(shouldDrawRampFire(makeCam([0, -1.9, -39.0], [0, -1.9, -60]))).toBe(false);
    expect(shouldDrawRampFire(makeCam([0, -1.9, RAMP_FIRE_MIN_NORTH_Z + 0.1], [0, -1.9, -10]))).toBe(true);

    // Padded north doorway box turns fire ON before actual doorway x=+-2.25 enters view (zero pop)
    const realNorthDoorway = new THREE.Box3(new THREE.Vector3(-2.25, -3.5, -28.05), new THREE.Vector3(2.25, 0.7, -27.95));
    let firstFireDeg = -1;
    let firstDoorwayDeg = -1;
    const proj = new THREE.Matrix4();
    const frustum = new THREE.Frustum();
    for (let deg = 0; deg <= 180; deg += 1) {
      const yaw = (deg * Math.PI) / 180;
      const cam = makeCam([0, -1.9, -38.0], [Math.sin(yaw) * 10, -1.9, -38.0 - Math.cos(yaw) * 10]);
      if (firstFireDeg < 0 && shouldDrawRampFire(cam)) firstFireDeg = deg;
      proj.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
      frustum.setFromProjectionMatrix(proj);
      if (firstDoorwayDeg < 0 && frustum.intersectsBox(realNorthDoorway)) firstDoorwayDeg = deg;
    }
    expect(firstFireDeg).toBeLessThan(firstDoorwayDeg);

    // Tomb Front: facing north into Ramp draws; facing south away hides; unlit charcoal option stays drawn
    expect(shouldDrawRampFire(makeCam([0, 1.2, 2.25], [0, 1.2, -10]))).toBe(true);
    expect(shouldDrawRampFire(makeCam([0, 1.2, 4.0], [0, 1.2, 20]))).toBe(false);
    expect(shouldDrawRampFire(makeCam([0, 1.2, 4.0], [0, 1.2, 20]), { keepSouthUnlitCharcoal: true })).toBe(true);
  });
});
