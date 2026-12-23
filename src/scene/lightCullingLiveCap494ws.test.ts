/**
 * Job 494ws part A (Ruling 538ug): in live play the engine hands the pool a fixed target on every draw
 * (`apply(camera, drawnBounds, CONSTANT_POINT_LIGHT_TARGET, false)`). With all 16 Gallery wall torches lit,
 * the 4 bounce fills and the carried torch, up to 21 real point lights lie in view; the count three.js is
 * handed must stay at the target, or every change of it builds new shading programs in the middle of play.
 */
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { CONSTANT_POINT_LIGHT_TARGET, ConstantPointLightPool } from './lightCulling';

/** Fire point of the wall torch at pillar p (2..9): the Gallery's own numbers (x +-3.4, y -1.0, z -77.35 - 3.5 (p - 2)). */
const torchZ = (p: number): number => -77.35 - 3.5 * (p - 2);

function litGallery(scene: THREE.Scene): THREE.PointLight[] {
  const lights: THREE.PointLight[] = [];
  for (const x of [-3.4, 3.4]) {
    for (let p = 2; p <= 9; p++) {
      const l = new THREE.PointLight(0xffa050, 2.4, 14, 2);
      l.position.set(x, -1.0, torchZ(p));
      lights.push(l);
    }
  }
  for (const z of [-78, -86, -94, -101]) {
    const fill = new THREE.PointLight(0xffb070, 0.6, 9, 2);
    fill.position.set(0, -2.6, z);
    lights.push(fill);
  }
  const carried = new THREE.PointLight(0xffa050, 2.0, 10, 2);
  carried.position.set(0.3, -2.0, -88.4);
  lights.push(carried);
  for (const l of lights) scene.add(l);
  scene.updateMatrixWorld(true);
  return lights;
}

function eye(z: number, towardZ: number): THREE.PerspectiveCamera {
  const cam = new THREE.PerspectiveCamera(70, 16 / 9, 0.05, 400);
  cam.position.set(0, -1.9, z);
  cam.lookAt(0, -1.9, towardZ);
  cam.updateMatrixWorld(true);
  return cam;
}

function counted(scene: THREE.Scene, camera: THREE.Camera): number {
  let n = 0;
  scene.traverseVisible((o) => {
    if ((o as THREE.PointLight).isPointLight === true && o.layers.test(camera.layers)) n += 1;
  });
  return n;
}

describe('494ws A: the live draw holds the point-light count at the target with all 16 Gallery torches lit', () => {
  it('counts exactly the target from the entry, the middle and the far end, looking either way along the hall', () => {
    const scene = new THREE.Scene();
    const pool = new ConstantPointLightPool(scene);
    const real = litGallery(scene);
    expect(real.length).toBe(21);

    const seen: number[] = [];
    for (const z of [-71, -76, -82, -88.4, -94, -99, -103]) {
      for (const toward of [-200, 200]) {
        const cam = eye(z, toward);
        // The engine's own live call: a fixed target, and capToTarget passed as false.
        const stats = pool.apply(cam, null, CONSTANT_POINT_LIGHT_TARGET, false);
        seen.push(counted(scene, cam));
        expect(stats.totalCounted).toBe(CONSTANT_POINT_LIGHT_TARGET);
        pool.restore();
      }
    }
    expect([...new Set(seen)]).toEqual([CONSTANT_POINT_LIGHT_TARGET]);
    pool.dispose();
  });

  it('leaves out the lights of least effect at the camera, never the carried torch beside it', () => {
    const scene = new THREE.Scene();
    const pool = new ConstantPointLightPool(scene);
    const real = litGallery(scene);
    const carried = real[real.length - 1]!;
    const cam = eye(-88.4, -200);
    pool.apply(cam, null, CONSTANT_POINT_LIGHT_TARGET, false);
    expect(carried.layers.test(cam.layers)).toBe(true);
    const kept = real.filter((l) => l.layers.test(cam.layers));
    expect(kept.length).toBeLessThanOrEqual(CONSTANT_POINT_LIGHT_TARGET);
    pool.restore();
    // After the draw every real light has its own mask back: nothing is switched off for good.
    for (const l of real) expect(l.layers.mask).toBe(1);
    pool.dispose();
  });
});
