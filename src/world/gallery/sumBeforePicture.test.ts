import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { createSumBeforePicture, isAboutToBeDrawn } from './sumBeforePicture';

// A camera at the origin looking down -z, and a small box four metres in front of it.
function stage(): { scene: THREE.Scene; room: THREE.Group; mesh: THREE.Mesh; camera: THREE.PerspectiveCamera } {
  const scene = new THREE.Scene();
  const room = new THREE.Group();
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial());
  mesh.position.set(0, 0, -4);
  room.add(mesh);
  scene.add(room);
  scene.updateMatrixWorld(true);
  const camera = new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 100);
  camera.updateProjectionMatrix();
  return { scene, room, mesh, camera };
}

function frustumOf(camera: THREE.Camera): THREE.Frustum {
  camera.updateWorldMatrix(true, false);
  return new THREE.Frustum().setFromProjectionMatrix(
    new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
  );
}

const renderer = {} as THREE.WebGLRenderer;

describe('gallery sums before the picture (Ruling 538fn)', () => {
  it('sums a king that three is about to draw', () => {
    const { scene, mesh, camera } = stage();
    const sums = createSumBeforePicture();
    const seen: unknown[] = [];
    sums.register(mesh, (r) => seen.push(r));
    expect(sums.run(renderer, scene, camera)).toBe(1);
    expect(seen).toEqual([renderer]);
  });

  it('leaves a king behind the camera alone, and sums it once the camera has turned to it', () => {
    const { scene, mesh, camera } = stage();
    const sums = createSumBeforePicture();
    let count = 0;
    sums.register(mesh, () => count++);
    camera.rotation.y = Math.PI;
    expect(sums.run(renderer, scene, camera)).toBe(0);
    expect(count).toBe(0);
    camera.rotation.y = 0;
    expect(sums.run(renderer, scene, camera)).toBe(1);
    expect(count).toBe(1);
  });

  it('follows a camera that stands in a moved parent', () => {
    const { scene, mesh, camera } = stage();
    const rig = new THREE.Group();
    rig.add(camera);
    scene.add(rig);
    const sums = createSumBeforePicture();
    let count = 0;
    sums.register(mesh, () => count++);
    rig.position.set(0, 0, -50);
    expect(sums.run(renderer, scene, camera)).toBe(0);
    rig.position.set(0, 0, 0);
    expect(sums.run(renderer, scene, camera)).toBe(1);
    expect(count).toBe(1);
  });

  it('leaves alone a king that is hidden, in a hidden room, off the camera layers, or with a hidden material', () => {
    const { scene, room, mesh, camera } = stage();
    const frustum = frustumOf(camera);
    expect(isAboutToBeDrawn(mesh, scene, camera.layers, frustum)).toBe(true);
    mesh.visible = false;
    expect(isAboutToBeDrawn(mesh, scene, camera.layers, frustum)).toBe(false);
    mesh.visible = true;
    room.visible = false;
    expect(isAboutToBeDrawn(mesh, scene, camera.layers, frustum)).toBe(false);
    room.visible = true;
    mesh.layers.set(3);
    expect(isAboutToBeDrawn(mesh, scene, camera.layers, frustum)).toBe(false);
    mesh.layers.set(0);
    (mesh.material as THREE.Material).visible = false;
    expect(isAboutToBeDrawn(mesh, scene, camera.layers, frustum)).toBe(false);
    (mesh.material as THREE.Material).visible = true;
    expect(isAboutToBeDrawn(mesh, scene, camera.layers, frustum)).toBe(true);
  });

  it('leaves alone a king that is not in the scene being drawn', () => {
    const { scene, room, mesh, camera } = stage();
    const frustum = frustumOf(camera);
    scene.remove(room);
    expect(isAboutToBeDrawn(mesh, scene, camera.layers, frustum)).toBe(false);
    expect(isAboutToBeDrawn(mesh, room, camera.layers, frustum)).toBe(true);
  });

  it('takes a mesh three never culls as drawn wherever the camera looks', () => {
    const { scene, mesh, camera } = stage();
    camera.rotation.y = Math.PI;
    const frustum = frustumOf(camera);
    expect(isAboutToBeDrawn(mesh, scene, camera.layers, frustum)).toBe(false);
    mesh.frustumCulled = false;
    expect(isAboutToBeDrawn(mesh, scene, camera.layers, frustum)).toBe(true);
  });

  it('asks nothing when no king has registered, and nothing after clear()', () => {
    const { scene, mesh, camera } = stage();
    const sums = createSumBeforePicture();
    expect(sums.run(renderer, scene, camera)).toBe(0);
    let count = 0;
    sums.register(mesh, () => count++);
    sums.clear();
    expect(sums.run(renderer, scene, camera)).toBe(0);
    expect(count).toBe(0);
  });
});
