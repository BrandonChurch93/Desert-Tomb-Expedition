import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { createGalleryRoughFrustumController } from './roughFrustum';

function makeInstancedPart(part: string, zs: number[]): THREE.InstancedMesh {
  const geom = new THREE.BoxGeometry(0.6, 3.0, 0.6);
  const mat = new THREE.MeshBasicMaterial();
  const mesh = new THREE.InstancedMesh(geom, mat, zs.length);
  mesh.name = `arch_${part}`;
  mesh.userData = { part };
  const rects = new Float32Array(zs.length * 4);
  const offs = new Float32Array(zs.length * 2);
  const m = new THREE.Matrix4();
  zs.forEach((z, i) => {
    m.makeTranslation(4.0, -2.0, z);
    mesh.setMatrixAt(i, m);
    rects.set([i * 0.1, 0.2, 0.05, 0.05], i * 4);
    offs.set([i * 0.01, 0.02], i * 2);
  });
  geom.setAttribute('aLmRect', new THREE.InstancedBufferAttribute(rects, 4));
  geom.setAttribute('aUvOff', new THREE.InstancedBufferAttribute(offs, 2));
  mesh.instanceMatrix.needsUpdate = true;
  mesh.frustumCulled = false;
  return mesh;
}

describe('Gallery rough-tier per-instance architecture frustum culling', () => {
  it('culls behind-camera pillar and torch instances in rough tier while preserving attributes', () => {
    const pillars = makeInstancedPart('pillar', [-73.8, -77.3, -80.8, -84.3, -87.8]);
    const torches = makeInstancedPart('torch', [-77.3, -80.8, -84.3]);
    const sand = makeInstancedPart('sand', [-87.3]); // not in target set

    const ctrl = createGalleryRoughFrustumController([pillars, torches, sand]);
    expect(ctrl.entries.map((e) => e.partName)).toEqual(['pillar', 'torch']);

    // Camera at z=-79.5 looking SOUTH (+z) toward doorway: z=-73.8 pillar is in front inside FOV; z=-80.8.. are behind
    const cam = new THREE.PerspectiveCamera(54, 16 / 9, 0.1, 120);
    cam.position.set(0, -1.85, -79.5);
    cam.lookAt(0, -1.85, -68.0);
    cam.updateMatrixWorld(true);
    cam.updateProjectionMatrix();

    ctrl.update(cam, 'rough');
    expect(pillars.count).toBe(1);
    expect(pillars.visible).toBe(true);
    expect(torches.count).toBe(0);
    expect(torches.visible).toBe(false);

    // Check slot 0 of pillars matches original instance 0 (z=-73.8, rect[0]=0)
    const m0 = new THREE.Matrix4();
    pillars.getMatrixAt(0, m0);
    expect(m0.elements[14]).toBeCloseTo(-73.8, 4);
    const lm = pillars.geometry.getAttribute('aLmRect') as THREE.InstancedBufferAttribute;
    expect(lm.getX(0)).toBeCloseTo(0.0, 5);
  });

  it('restores all instances bit-for-bit in film tier and on restoreAll()', () => {
    const pillars = makeInstancedPart('pillar', [-73.8, -77.3, -80.8, -84.3]);
    const origMatCopy = new Float32Array(pillars.instanceMatrix.array as Float32Array);
    const origLmCopy = new Float32Array(
      (pillars.geometry.getAttribute('aLmRect') as THREE.InstancedBufferAttribute).array as Float32Array,
    );

    const ctrl = createGalleryRoughFrustumController([pillars]);
    const cam = new THREE.PerspectiveCamera(54, 16 / 9, 0.1, 120);
    cam.position.set(0, -1.85, -79.5);
    cam.lookAt(0, -1.85, -68.0);
    cam.updateMatrixWorld(true);
    cam.updateProjectionMatrix();

    ctrl.update(cam, 'rough');
    expect(pillars.count).toBe(1);

    ctrl.update(cam, 'film');
    expect(pillars.count).toBe(4);
    expect(pillars.visible).toBe(true);
    expect(Array.from(pillars.instanceMatrix.array as Float32Array)).toEqual(Array.from(origMatCopy));
    expect(
      Array.from((pillars.geometry.getAttribute('aLmRect') as THREE.InstancedBufferAttribute).array as Float32Array),
    ).toEqual(Array.from(origLmCopy));
  });
});
