import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { createDoorwayPortalCuller } from './doorwayPortalCull';

function makeCam(x: number, y: number, z: number, lookX: number, lookY: number, lookZ: number): THREE.PerspectiveCamera {
  const cam = new THREE.PerspectiveCamera(75, 16 / 9, 0.05, 300);
  cam.position.set(x, y, z);
  cam.lookAt(lookX, lookY, lookZ);
  cam.updateMatrixWorld(true);
  cam.updateProjectionMatrix();
  return cam;
}

describe('doorwayPortalCull', () => {
  it('culls off-doorway Pillars meshes and shut-door Bridge meshes from Tomb Front and restores in settle()', () => {
    const scene = new THREE.Scene();
    const pillarsGroup = new THREE.Group();
    pillarsGroup.userData = { areaId: '4' };
    const mat = new THREE.MeshStandardMaterial();
    const centerPillar = new THREE.Mesh(new THREE.BoxGeometry(1, 2, 1), mat);
    centerPillar.position.set(0, 0, -35);
    const farSidePillar = new THREE.Mesh(new THREE.BoxGeometry(1, 2, 1), mat);
    farSidePillar.position.set(4.5, 0, -35);
    pillarsGroup.add(centerPillar, farSidePillar);

    const bridgeGroup = new THREE.Group();
    bridgeGroup.userData = { areaId: '5' };
    const bridgeMesh = new THREE.Mesh(new THREE.BoxGeometry(2, 1, 2), mat);
    bridgeMesh.position.set(0, -2, -58);
    bridgeGroup.add(bridgeMesh);

    scene.add(pillarsGroup, bridgeGroup);
    scene.updateMatrixWorld(true);

    const culler = createDoorwayPortalCuller();
    culler.scanIfNeeded(scene);

    const cam = makeCam(0, 1.6, 19, 0, 1.6, 0);
    culler.cull(scene, cam, { pillarsFarDoorShut: true });

    expect(centerPillar.visible).toBe(true);
    expect(farSidePillar.visible).toBe(false);
    expect(bridgeMesh.visible).toBe(false);

    culler.settle();
    expect(farSidePillar.visible).toBe(true);
    expect(bridgeMesh.visible).toBe(true);

    culler.dispose();
  });

  it('culls Treasury and off-doorway Bridge meshes when looking north inside Hall of Pillars', () => {
    const scene = new THREE.Scene();
    const mat = new THREE.MeshStandardMaterial();

    const treasuryGroup = new THREE.Group();
    treasuryGroup.userData = { areaId: '4a' };
    const treasuryMesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), mat);
    treasuryMesh.position.set(8.5, -2.5, -40);
    treasuryGroup.add(treasuryMesh);

    const bridgeGroup = new THREE.Group();
    bridgeGroup.userData = { areaId: '5' };
    const bridgeCenter = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), mat);
    bridgeCenter.position.set(0, -2, -58);
    const bridgeFarWall = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), mat);
    bridgeFarWall.position.set(4.5, -2, -55);
    bridgeGroup.add(bridgeCenter, bridgeFarWall);

    scene.add(treasuryGroup, bridgeGroup);
    scene.updateMatrixWorld(true);

    const culler = createDoorwayPortalCuller();
    culler.scanIfNeeded(scene);

    const cam = makeCam(0, -1.8, -38, 0, -1.8, -60);
    culler.cull(scene, cam, { pillarsFarDoorShut: false });

    expect(treasuryMesh.visible).toBe(false);
    expect(bridgeCenter.visible).toBe(true);
    expect(bridgeFarWall.visible).toBe(false);

    culler.settle();
    expect(treasuryMesh.visible).toBe(true);
    expect(bridgeFarWall.visible).toBe(true);

    culler.dispose();
  });

  it('culls shut-door Bridge/KeyRoom and off-axis KeyRoom meshes behind the narrow Bridge->KeyRoom doorway from Hall of Pillars', () => {
    const scene = new THREE.Scene();
    const mat = new THREE.MeshStandardMaterial();

    const bridgeGroup = new THREE.Group();
    bridgeGroup.userData = { areaId: '5' };
    const bridgeCenter = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), mat);
    bridgeCenter.position.set(0, -2, -58);
    bridgeGroup.add(bridgeCenter);

    const keyroomGroup = new THREE.Group();
    keyroomGroup.userData = { areaId: '6' };
    const krCenter = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.8, 0.6), mat);
    krCenter.position.set(0, -2.4, -67.5);
    const krSideWall = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.2, 0.5), mat);
    krSideWall.position.set(-2.3, -2.0, -67.5);
    keyroomGroup.add(krCenter, krSideWall);

    scene.add(bridgeGroup, keyroomGroup);
    scene.updateMatrixWorld(true);

    const culler = createDoorwayPortalCuller();
    culler.scanIfNeeded(scene);

    const cam = makeCam(0, -1.8, -36, 0, -1.8, -68);

    // Far door shut: both Bridge and Key Room hidden
    culler.cull(scene, cam, { pillarsFarDoorShut: true });
    expect(bridgeCenter.visible).toBe(false);
    expect(krCenter.visible).toBe(false);
    expect(krSideWall.visible).toBe(false);

    // Far door open: Bridge center and Key Room center through narrow 5->6 doorway stay visible,
    // while Key Room side wall (inside wide 4->5 doorway but outside narrow 5->6 doorway) is culled.
    culler.cull(scene, cam, { pillarsFarDoorShut: false });
    expect(bridgeCenter.visible).toBe(true);
    expect(krCenter.visible).toBe(true);
    expect(krSideWall.visible).toBe(false);

    culler.settle();
    expect(krSideWall.visible).toBe(true);

    culler.dispose();
  });
});
