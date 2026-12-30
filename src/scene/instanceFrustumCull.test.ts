import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { createInstanceFrustumCuller } from './instanceFrustumCull';

function makeCam(x: number, y: number, z: number, lookX: number, lookY: number, lookZ: number): THREE.PerspectiveCamera {
  const cam = new THREE.PerspectiveCamera(75, 16 / 9, 0.05, 300);
  cam.position.set(x, y, z);
  cam.lookAt(lookX, lookY, lookZ);
  cam.updateMatrixWorld(true);
  cam.updateProjectionMatrix();
  return cam;
}

describe('instanceFrustumCull', () => {
  it('compacts behind-camera Gallery instances along with InstancedBufferAttributes and restores on settle()', () => {
    const scene = new THREE.Scene();
    const geom = new THREE.BoxGeometry(1, 2, 1);
    const lmRects = new Float32Array([
      1, 2, 3, 4,
      5, 6, 7, 8,
    ]);
    geom.setAttribute('aLmRect', new THREE.InstancedBufferAttribute(lmRects, 4));
    const mesh = new THREE.InstancedMesh(geom, new THREE.MeshStandardMaterial(), 2);
    mesh.name = 'gallery_pillars_made';
    mesh.userData = { areaId: '7' };
    const m0 = new THREE.Matrix4().makeTranslation(0, 0, -75); // behind camera at z=-91 looking north
    const m1 = new THREE.Matrix4().makeTranslation(0, 0, -98); // in front of camera
    mesh.setMatrixAt(0, m0);
    mesh.setMatrixAt(1, m1);
    mesh.instanceMatrix.needsUpdate = true;
    scene.add(mesh);
    scene.updateMatrixWorld(true);

    const culler = createInstanceFrustumCuller();
    culler.scanIfNeeded(scene);

    const cam = makeCam(0, 0, -91, 0, 0, -105);
    culler.cull(cam, true);

    expect(mesh.count).toBe(1);
    const pos = new THREE.Vector3();
    const gotMat = new THREE.Matrix4();
    mesh.getMatrixAt(0, gotMat);
    pos.setFromMatrixPosition(gotMat);
    expect(pos.z).toBeCloseTo(-98, 4);
    const aLm = geom.getAttribute('aLmRect') as THREE.InstancedBufferAttribute;
    expect(Array.from(aLm.array.slice(0, 4))).toEqual([5, 6, 7, 8]);

    culler.settle();
    expect(mesh.count).toBe(2);
    expect(Array.from(aLm.array.slice(0, 8))).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    mesh.getMatrixAt(0, gotMat);
    pos.setFromMatrixPosition(gotMat);
    expect(pos.z).toBeCloseTo(-75, 4);

    culler.dispose();
  });

  it('culls secondary torch flame detail beyond 13 m only in roughDetailCull mode', () => {
    const scene = new THREE.Scene();
    const geom = new THREE.BoxGeometry(0.3, 0.6, 0.3);
    const mesh = new THREE.InstancedMesh(geom, new THREE.MeshBasicMaterial(), 2);
    mesh.name = 'gallery_torch_flame_lick';
    mesh.userData = { areaId: '7' };
    mesh.setMatrixAt(0, new THREE.Matrix4().makeTranslation(0, 0, -80)); // 6 m ahead
    mesh.setMatrixAt(1, new THREE.Matrix4().makeTranslation(0, 0, -100)); // 26 m ahead
    mesh.instanceMatrix.needsUpdate = true;
    scene.add(mesh);
    scene.updateMatrixWorld(true);

    const culler = createInstanceFrustumCuller();
    culler.scanIfNeeded(scene);

    const cam = makeCam(0, 0, -74, 0, 0, -105);
    culler.cull(cam, false);
    expect(mesh.count).toBe(2);
    culler.settle();

    culler.cull(cam, true);
    expect(mesh.count).toBe(1);
    culler.settle();
    expect(mesh.count).toBe(2);

    culler.dispose();
  });
});
