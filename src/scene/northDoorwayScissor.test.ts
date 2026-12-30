import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import {
  NORTH_WALL_BACK_Z,
  cameraStrictlyInsideGalleryForNorth,
  createGalleryNorthDoorwayScissor,
  northDoorwayClipRect,
  whollyBeyondNorthWall,
} from './northDoorwayScissor';

function makePerspectiveCam(x: number, y: number, z: number, lookAtZ: number): THREE.PerspectiveCamera {
  const cam = new THREE.PerspectiveCamera(60, 1280 / 720, 0.1, 200);
  cam.position.set(x, y, z);
  cam.lookAt(x, y, lookAtZ);
  cam.updateMatrixWorld(true);
  cam.updateProjectionMatrix();
  return cam;
}

function makeMockRenderer(target: THREE.WebGLRenderTarget | null = null) {
  const scissorCalls: Array<[number, number, number, number]> = [];
  const scissorTestCalls: boolean[] = [];
  const renderer = {
    xr: { enabled: false },
    info: { render: { frame: 1 } },
    getRenderTarget: () => target,
    getCurrentViewport: (v: THREE.Vector4) => v.set(0, 0, 1280, 720),
    getScissor: (v: THREE.Vector4) => v.set(0, 0, 1280, 720),
    getPixelRatio: () => 1,
    getScissorTest: () => false,
    state: {
      scissor: (v: THREE.Vector4) => scissorCalls.push([v.x, v.y, v.z, v.w]),
      setScissorTest: (b: boolean) => scissorTestCalls.push(b),
    },
  } as unknown as THREE.WebGLRenderer;
  return { renderer, scissorCalls, scissorTestCalls };
}

describe('northDoorwayScissor (Gallery -> Burial doorway clip)', () => {
  it('projects the north doorway at z=-104.5..-105.0 to a small centered rect from z=-91.37', () => {
    const cam = makePerspectiveCam(0, -1.85, -91.37, -105);
    const rect = northDoorwayClipRect(cam, { x: 0, y: 0, width: 1280, height: 720 });
    expect(rect).not.toBeNull();
    expect(rect!.width).toBeGreaterThan(80);
    expect(rect!.width).toBeLessThan(350);
    expect(rect!.height).toBeGreaterThan(80);
    expect(rect!.height).toBeLessThan(350);
  });

  it('fails open (null) when doorway corners lie behind the camera near plane', () => {
    const cam = makePerspectiveCam(0, -1.85, -91.37, -70); // looking south away from Burial
    const rect = northDoorwayClipRect(cam, { x: 0, y: 0, width: 1280, height: 720 });
    expect(rect).toBeNull();
  });

  it('checks cameraStrictlyInsideGalleryForNorth and whollyBeyondNorthWall boundaries', () => {
    expect(cameraStrictlyInsideGalleryForNorth(makePerspectiveCam(0, -1.85, -91.37, -105))).toBe(true);
    expect(cameraStrictlyInsideGalleryForNorth(makePerspectiveCam(0, -1.85, -107.0, -110))).toBe(false);
    expect(cameraStrictlyInsideGalleryForNorth(makePerspectiveCam(0, -1.85, -104.45, -108))).toBe(false);
    expect(cameraStrictlyInsideGalleryForNorth(makePerspectiveCam(0, -1.85, -65.0, -90))).toBe(false);

    expect(whollyBeyondNorthWall(NORTH_WALL_BACK_Z - 1.0)).toBe(true);
    expect(whollyBeyondNorthWall(NORTH_WALL_BACK_Z + 0.1)).toBe(false);
  });

  it('clips area 8 Burial meshes inside Gallery when shell liner stands, fails open when liner hidden, and cleans up on dispose', () => {
    const scene = new THREE.Scene();

    const liner = new THREE.Mesh(
      new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshBasicMaterial({ name: 'gallery_shell_liner_dark' }),
    );
    liner.name = 'gallery_shell_liner';
    liner.updateMatrixWorld(true);
    scene.add(liner);

    const burialGroup = new THREE.Group();
    burialGroup.userData = { areaId: '8' };
    const burialMat = new THREE.MeshStandardMaterial({ name: 'burial_stone' });
    const burialMesh = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), burialMat);
    burialMesh.position.set(0, -2, -109);
    burialMesh.updateMatrixWorld(true);
    burialGroup.add(burialMesh);
    scene.add(burialGroup);

    const origBefore = vi.fn();
    const origAfter = vi.fn();
    burialMesh.onBeforeRender = origBefore;
    burialMesh.onAfterRender = origAfter;

    const ctrl = createGalleryNorthDoorwayScissor();
    ctrl.scanIfNeeded(scene);

    const cam = makePerspectiveCam(0, -1.85, -91.37, -105);
    const { renderer, scissorCalls, scissorTestCalls } = makeMockRenderer();

    // 1. Inside Gallery with intact liner -> clips and restores
    burialMesh.onBeforeRender(renderer, scene, cam, burialMesh.geometry, burialMat, null as unknown as THREE.Group);
    burialMesh.onAfterRender(renderer, scene, cam, burialMesh.geometry, burialMat, null as unknown as THREE.Group);
    expect(origBefore).toHaveBeenCalledTimes(1);
    expect(origAfter).toHaveBeenCalledTimes(1);
    expect(scissorCalls).toHaveLength(2);
    expect(scissorCalls[0]![2]).toBeLessThan(350);
    expect(scissorCalls[1]).toEqual([0, 0, 1280, 720]);
    expect(scissorTestCalls).toEqual([true, false]);

    // 2. Liner hidden -> fails open (zero scissor changes)
    scissorCalls.length = 0;
    scissorTestCalls.length = 0;
    liner.visible = false;
    (renderer.info.render as { frame: number }).frame = 2;
    burialMesh.onBeforeRender(renderer, scene, cam, burialMesh.geometry, burialMat, null as unknown as THREE.Group);
    burialMesh.onAfterRender(renderer, scene, cam, burialMesh.geometry, burialMat, null as unknown as THREE.Group);
    expect(scissorCalls).toHaveLength(0);
    expect(scissorTestCalls).toHaveLength(0);

    // 3. Dispose restores original hooks
    ctrl.dispose();
    expect(burialMesh.onBeforeRender).toBe(origBefore);
    expect(burialMesh.onAfterRender).toBe(origAfter);
  });

  it('cullOutsideDoorway hides Burial meshes outside the north doorway opening and settle restores them', () => {
    const scene = new THREE.Scene();
    const liner = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial());
    liner.name = 'gallery_shell_liner';
    scene.add(liner);

    const burialGroup = new THREE.Group();
    burialGroup.userData = { areaId: '8' };
    const mat = new THREE.MeshStandardMaterial({ name: 'burial_stone' });
    const centeredMesh = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.4, 1.4), mat);
    centeredMesh.name = 'burial_centered';
    centeredMesh.position.set(0, -1.8, -108);
    const farSideMesh = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.0, 1.0), mat);
    farSideMesh.name = 'burial_far_east';
    farSideMesh.position.set(6.5, -1.8, -108);
    burialGroup.add(centeredMesh, farSideMesh);
    scene.add(burialGroup);
    scene.updateMatrixWorld(true);

    const ctrl = createGalleryNorthDoorwayScissor();
    ctrl.scanIfNeeded(scene);

    const cam = makePerspectiveCam(0, -1.85, -86, -105);
    const { renderer } = makeMockRenderer();
    ctrl.cullOutsideDoorway(scene, cam);
    expect(centeredMesh.visible).toBe(true);
    expect(farSideMesh.visible).toBe(false);

    ctrl.settle(renderer);
    expect(farSideMesh.visible).toBe(true);

    // Fails open if liner is hidden
    liner.visible = false;
    ctrl.cullOutsideDoorway(scene, cam);
    expect(farSideMesh.visible).toBe(true);

    ctrl.dispose();
  });
});
