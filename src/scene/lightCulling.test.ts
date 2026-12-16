import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import {
  CONSTANT_POINT_LIGHT_TARGET,
  ConstantPointLightPool,
  isDeepInteriorWarmupObject,
  pointLightTargetForVisibility,
  PRE_BRIDGE_MASKED_LIGHT_AREAS,
} from './lightCulling';
import type { CullBounds } from './roomCulling';

function makeCamera(pos: [number, number, number], lookAt: [number, number, number]): THREE.PerspectiveCamera {
  const cam = new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 100);
  cam.position.set(pos[0], pos[1], pos[2]);
  cam.lookAt(lookAt[0], lookAt[1], lookAt[2]);
  cam.updateMatrixWorld(true);
  return cam;
}

function countCameraVisiblePointLights(scene: THREE.Scene, camera: THREE.Camera): number {
  let n = 0;
  scene.traverseVisible((obj) => {
    if ((obj as THREE.PointLight).isPointLight === true && obj.layers.test(camera.layers)) {
      n += 1;
    }
  });
  return n;
}

describe('ConstantPointLightPool', () => {
  it('holds counted PointLights constant at targetCount without mutating .visible', () => {
    const scene = new THREE.Scene();
    const pool = new ConstantPointLightPool(scene, 6);

    const inFront = new THREE.PointLight(0xffaa66, 3, 12, 2);
    inFront.position.set(0, 0, -5);
    const behind = new THREE.PointLight(0xffaa66, 3, 5, 2);
    behind.position.set(0, 0, 20);
    const unlit = new THREE.PointLight(0xffaa66, 0, 12, 2);
    unlit.position.set(0, 0, -4);
    const black = new THREE.PointLight(0x000000, 4, 12, 2);
    black.position.set(0, 0, -4);
    scene.add(inFront, behind, unlit, black);
    scene.updateMatrixWorld(true);

    const cam = makeCamera([0, 0, 0], [0, 0, -10]);
    const stats = pool.apply(cam);

    expect(stats.activeReal).toBe(1);
    expect(stats.activePads).toBe(5);
    expect(stats.totalCounted).toBe(6);
    expect(countCameraVisiblePointLights(scene, cam)).toBe(6);

    // Every light keeps visible === true; only layers.mask is gated.
    expect(inFront.visible).toBe(true);
    expect(behind.visible).toBe(true);
    expect(unlit.visible).toBe(true);
    expect(black.visible).toBe(true);
    expect(inFront.layers.test(cam.layers)).toBe(true);
    expect(behind.layers.test(cam.layers)).toBe(false);
    expect(unlit.layers.test(cam.layers)).toBe(false);
    expect(black.layers.test(cam.layers)).toBe(false);

    // Restoring returns all lights to original layer masks and disables all pads.
    pool.restore();
    expect(behind.layers.test(cam.layers)).toBe(true);
    expect(unlit.layers.test(cam.layers)).toBe(true);
    expect(black.layers.test(cam.layers)).toBe(true);
    expect(countCameraVisiblePointLights(scene, cam)).toBe(4);
    pool.dispose();
  });

  it('culls lit PointLights whose cutoff sphere misses every drawn room bound', () => {
    const scene = new THREE.Scene();
    const pool = new ConstantPointLightPool(scene, 4);

    const nearRoomLight = new THREE.PointLight(0xffcc88, 2, 10, 2);
    nearRoomLight.position.set(0, 0, -10);
    const farRoomLight = new THREE.PointLight(0xffcc88, 2, 8, 2);
    farRoomLight.position.set(0, 0, -60);
    scene.add(nearRoomLight, farRoomLight);
    scene.updateMatrixWorld(true);

    const cam = makeCamera([0, 0, 0], [0, 0, -10]);
    const drawnBounds: CullBounds[] = [{ min: [-5, -4, -20], max: [5, 6, 0] }];

    const stats = pool.apply(cam, drawnBounds);
    expect(stats.activeReal).toBe(1);
    expect(stats.activePads).toBe(3);
    expect(stats.totalCounted).toBe(4);
    expect(nearRoomLight.layers.test(cam.layers)).toBe(true);
    expect(farRoomLight.layers.test(cam.layers)).toBe(false);

    pool.restore();
    pool.dispose();
  });

  it('never drops a real active PointLight when activeReal exceeds targetCount', () => {
    const scene = new THREE.Scene();
    const pool = new ConstantPointLightPool(scene, 2);

    const lights = [0, 1, 2, 3].map((i) => {
      const l = new THREE.PointLight(0xffaa44, 2, 15, 2);
      l.position.set(i - 1.5, 0, -6);
      scene.add(l);
      return l;
    });
    scene.updateMatrixWorld(true);

    const cam = makeCamera([0, 0, 0], [0, 0, -10]);
    const stats = pool.apply(cam);

    expect(stats.activeReal).toBe(4);
    expect(stats.activePads).toBe(0);
    expect(stats.totalCounted).toBe(4);
    for (const l of lights) {
      expect(l.layers.test(cam.layers)).toBe(true);
    }

    pool.restore();
    pool.dispose();
  });

  it('supports nested CubeCamera passes and restores cleanly after outer pass', () => {
    const scene = new THREE.Scene();
    const pool = new ConstantPointLightPool(scene, CONSTANT_POINT_LIGHT_TARGET);

    const northLight = new THREE.PointLight(0xffbb77, 3, 8, 2);
    northLight.position.set(0, 0, 15);
    const southLight = new THREE.PointLight(0xffbb77, 3, 8, 2);
    southLight.position.set(0, 0, -15);
    scene.add(northLight, southLight);
    scene.updateMatrixWorld(true);

    const mainCam = makeCamera([0, 0, 0], [0, 0, -10]);
    const northCam = makeCamera([0, 0, 0], [0, 0, 10]);

    // Outer pass (looking south): only southLight active
    pool.apply(mainCam);
    expect(southLight.layers.test(mainCam.layers)).toBe(true);
    expect(northLight.layers.test(mainCam.layers)).toBe(false);
    expect(countCameraVisiblePointLights(scene, mainCam)).toBe(CONSTANT_POINT_LIGHT_TARGET);

    // Inner nested pass (looking north): only northLight active
    pool.apply(northCam);
    expect(northLight.layers.test(northCam.layers)).toBe(true);
    expect(southLight.layers.test(northCam.layers)).toBe(false);
    expect(countCameraVisiblePointLights(scene, northCam)).toBe(CONSTANT_POINT_LIGHT_TARGET);

    // Re-apply outer pass when inner pass finishes
    pool.apply(mainCam);
    expect(southLight.layers.test(mainCam.layers)).toBe(true);
    expect(northLight.layers.test(mainCam.layers)).toBe(false);
    expect(countCameraVisiblePointLights(scene, mainCam)).toBe(CONSTANT_POINT_LIGHT_TARGET);

    pool.restore();
    expect(northLight.layers.test(mainCam.layers)).toBe(true);
    expect(southLight.layers.test(mainCam.layers)).toBe(true);
    pool.dispose();
  });

  it('passes through untouched in Camp/Front/Ramp/Pillars/Treasury and applies K=14 in deep interior', () => {
    expect(pointLightTargetForVisibility({ zone: 'outdoor', standingIn: [], visible: ['camp'] })).toBeNull();
    expect(pointLightTargetForVisibility({ zone: 'rooms', standingIn: ['camp'], visible: ['camp'] })).toBeNull();
    expect(pointLightTargetForVisibility({ zone: 'rooms', standingIn: ['ramp'], visible: ['ramp', 'pillars'] })).toBeNull();
    expect(pointLightTargetForVisibility({ zone: 'rooms', standingIn: ['pillars'], visible: ['pillars', 'bridge'] })).toBeNull();
    expect(pointLightTargetForVisibility({ zone: 'rooms', standingIn: ['treasury'], visible: ['treasury', 'pillars'] })).toBeNull();
    expect(pointLightTargetForVisibility({ zone: 'rooms', standingIn: ['bridge'], visible: ['bridge', 'keyroom'] })).toBe(
      CONSTANT_POINT_LIGHT_TARGET,
    );
    expect(pointLightTargetForVisibility({ zone: 'rooms', standingIn: ['gallery'], visible: ['gallery'] })).toBe(
      CONSTANT_POINT_LIGHT_TARGET,
    );
    expect(pointLightTargetForVisibility({ zone: 'rooms', standingIn: ['burial'], visible: ['burial'] })).toBe(
      CONSTANT_POINT_LIGHT_TARGET,
    );
    expect(pointLightTargetForVisibility({ zone: 'rooms', standingIn: ['camp'], visible: ['camp'] }, true)).toBe(
      CONSTANT_POINT_LIGHT_TARGET,
    );
  });

  it('identifies deep-interior deferred warmup objects by areaId or name prefix', () => {
    const pillars = new THREE.Group();
    pillars.name = 'area_4_pillars';
    expect(isDeepInteriorWarmupObject(pillars)).toBe(false);

    const gallery = new THREE.Group();
    gallery.name = 'gallery_kings_near';
    expect(isDeepInteriorWarmupObject(gallery)).toBe(true);

    const child = new THREE.Mesh();
    const bridge = new THREE.Group();
    bridge.userData = { areaId: '5' };
    bridge.add(child);
    expect(isDeepInteriorWarmupObject(child)).toBe(true);
  });

  it('honours targetOverride per pass without exceeding pool capacity', () => {
    const scene = new THREE.Scene();
    const pool = new ConstantPointLightPool(scene, CONSTANT_POINT_LIGHT_TARGET);
    const l = new THREE.PointLight(0xffaa66, 3, 12, 2);
    l.position.set(0, 0, -5);
    scene.add(l);
    scene.updateMatrixWorld(true);

    const cam = makeCamera([0, 0, 0], [0, 0, -10]);
    const lowStats = pool.apply(cam, null, 6);
    expect(lowStats.totalCounted).toBe(6);
    expect(countCameraVisiblePointLights(scene, cam)).toBe(6);

    const fullStats = pool.apply(cam, null, CONSTANT_POINT_LIGHT_TARGET);
    expect(fullStats.totalCounted).toBe(CONSTANT_POINT_LIGHT_TARGET);
    expect(countCameraVisiblePointLights(scene, cam)).toBe(CONSTANT_POINT_LIGHT_TARGET);

    pool.restore();
    pool.dispose();
  });

  it('masks PointLights in distant interior areas (7/8/9) during pre-Bridge draws and restores them cleanly', () => {
    const scene = new THREE.Scene();
    const pool = new ConstantPointLightPool(scene, CONSTANT_POINT_LIGHT_TARGET);

    const pillarsGroup = new THREE.Group();
    pillarsGroup.userData = { areaId: '4' };
    const pillarsLight = new THREE.PointLight(0xffaa66, 2, 12, 2);
    pillarsGroup.add(pillarsLight);
    scene.add(pillarsGroup);

    const burialGroup = new THREE.Group();
    burialGroup.userData = { areaId: '8' };
    const burialLight = new THREE.PointLight(0xffdd88, 2, 10, 2);
    burialGroup.add(burialLight);
    scene.add(burialGroup);

    const cam = makeCamera([0, 0, -40], [0, 0, -52]);
    expect(countCameraVisiblePointLights(scene, cam)).toBe(2);

    pool.maskAreaLights(PRE_BRIDGE_MASKED_LIGHT_AREAS);
    expect(pillarsLight.layers.mask).toBe(1);
    expect(burialLight.layers.mask).toBe(0);
    expect(countCameraVisiblePointLights(scene, cam)).toBe(1);

    pool.restore();
    expect(pillarsLight.layers.mask).toBe(1);
    expect(burialLight.layers.mask).toBe(1);
    expect(countCameraVisiblePointLights(scene, cam)).toBe(2);
    pool.dispose();
  });

  it('caps activeReal to desiredTarget when capToTarget is true, keeping shadow and strongest/closest lights', () => {
    const scene = new THREE.Scene();
    const pool = new ConstantPointLightPool(scene, 2);

    const farDim = new THREE.PointLight(0xffaa44, 1, 30, 2);
    farDim.position.set(0, 0, -20);
    const nearBright = new THREE.PointLight(0xffaa44, 6, 30, 2);
    nearBright.position.set(0, 0, -3);
    const midShadow = new THREE.PointLight(0xffaa44, 0.5, 30, 2);
    midShadow.position.set(0, 0, -12);
    midShadow.castShadow = true;
    const midDim = new THREE.PointLight(0xffaa44, 2, 30, 2);
    midDim.position.set(0, 0, -10);
    scene.add(farDim, nearBright, midShadow, midDim);
    scene.updateMatrixWorld(true);

    const cam = makeCamera([0, 0, 0], [0, 0, -10]);
    const stats = pool.apply(cam, null, 2, true);

    expect(stats.activeReal).toBe(2);
    expect(stats.activePads).toBe(0);
    expect(stats.totalCounted).toBe(2);
    expect(countCameraVisiblePointLights(scene, cam)).toBe(2);
    expect(midShadow.layers.test(cam.layers)).toBe(true);
    expect(nearBright.layers.test(cam.layers)).toBe(true);
    expect(midDim.layers.test(cam.layers)).toBe(false);
    expect(farDim.layers.test(cam.layers)).toBe(false);

    pool.restore();
    expect(midDim.layers.test(cam.layers)).toBe(true);
    expect(farDim.layers.test(cam.layers)).toBe(true);
    pool.dispose();
  });
});
