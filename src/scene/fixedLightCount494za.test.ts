import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Engine } from '../core/engine';
import {
  CONSTANT_POINT_LIGHT_TARGET,
  ConstantPointLightPool,
  pointLightTargetForVisibility,
} from './lightCulling';
import type { RoomVisibility } from './roomCulling';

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

describe('Job 494za / Ruling 538xb — fixed K=14 point-light count in live play', () => {
  it('(a) renderer sees 14 point lights in live play at Dig Camp, Tomb Door open, Hall entry, Treasury, and Escape', () => {
    const stations: Array<{ name: string; vis: RoomVisibility; escapeActive?: boolean }> = [
      { name: 'Dig Camp start', vis: { zone: 'rooms', standingIn: ['camp'], visible: ['camp', 'front'] } },
      { name: 'After tomb door opens (Front)', vis: { zone: 'rooms', standingIn: ['front'], visible: ['camp', 'front', 'ramp', 'pillars', 'treasury'] } },
      { name: 'After tomb door opens (Ramp top)', vis: { zone: 'rooms', standingIn: ['ramp'], visible: ['front', 'ramp', 'pillars', 'treasury'] } },
      { name: 'Hall of Pillars entry', vis: { zone: 'rooms', standingIn: ['pillars'], visible: ['front', 'ramp', 'pillars', 'treasury', 'bridge'] } },
      { name: 'Inside Treasury', vis: { zone: 'rooms', standingIn: ['treasury'], visible: ['pillars', 'treasury', 'bridge'] } },
      { name: 'Escape', vis: { zone: 'rooms', standingIn: ['camp'], visible: ['camp', 'front'] }, escapeActive: true },
    ];

    const scene = new THREE.Scene();
    const pool = new ConstantPointLightPool(scene, CONSTANT_POINT_LIGHT_TARGET);
    const campLamp = new THREE.PointLight(0xffbb66, 3, 12, 2);
    campLamp.name = 'camp_lamp_light';
    campLamp.position.set(0, 1, -4);
    scene.add(campLamp);
    scene.updateMatrixWorld(true);
    const cam = makeCamera([0, 1.6, 0], [0, 1.2, -10]);

    for (const st of stations) {
      const target = (
        pointLightTargetForVisibility as (
          vis: RoomVisibility | null,
          escapeActive?: boolean,
          liveMode?: boolean,
        ) => number | null
      )(st.vis, st.escapeActive === true, true);
      expect(target, `${st.name} live target`).toBe(CONSTANT_POINT_LIGHT_TARGET);
      const stats = pool.apply(cam, null, target!, true);
      expect(stats.totalCounted, `${st.name} totalCounted`).toBe(14);
      expect(countCameraVisiblePointLights(scene, cam), `${st.name} visible lights`).toBe(14);
      pool.restore();
    }
    pool.dispose();
  });

  it('(b) drops zero real lit lights in Dig Camp, Tomb Front, Entry Ramp, and Treasury', () => {
    const stations: Array<{ name: string; lightNames: string[] }> = [
      { name: 'Dig Camp', lightNames: ['camp_lamp', 'carried_torch'] },
      { name: 'Tomb Front', lightNames: ['carried_torch', 'front_brazier_left', 'front_brazier_right'] },
      { name: 'Entry Ramp', lightNames: ['carried_torch', 'ramp_brazier_1', 'ramp_brazier_2'] },
      {
        name: 'Treasury',
        lightNames: [
          'carried_torch',
          'pillars_roof',
          'pillars_trough_1',
          'pillars_trough_2',
          'pillars_trough_3',
          'pillars_trough_4',
          'treasury_fill_1',
          'treasury_fill_2',
        ],
      },
    ];

    for (const st of stations) {
      const scene = new THREE.Scene();
      const pool = new ConstantPointLightPool(scene, CONSTANT_POINT_LIGHT_TARGET);
      const created: THREE.PointLight[] = [];
      for (let i = 0; i < st.lightNames.length; i++) {
        const l = new THREE.PointLight(0xffbb66, 2 + (i % 3), 15, 2);
        l.name = st.lightNames[i]!;
        l.position.set((i - 2) * 0.5, 1.5, -5);
        scene.add(l);
        created.push(l);
      }
      scene.updateMatrixWorld(true);
      const cam = makeCamera([0, 1.6, 0], [0, 1.5, -10]);

      const stats = pool.apply(cam, null, CONSTANT_POINT_LIGHT_TARGET, true);
      expect(stats.activeReal, `${st.name} activeReal`).toBe(st.lightNames.length);
      expect(stats.activePads, `${st.name} activePads`).toBe(14 - st.lightNames.length);
      expect(stats.totalCounted, `${st.name} totalCounted`).toBe(14);
      for (const l of created) {
        expect(l.layers.test(cam.layers), `${st.name} kept ${l.name}`).toBe(true);
      }
      pool.restore();
      pool.dispose();
    }
  });

  it('(c) leaves stills and diagnostic mode (liveMode = false) unchanged', () => {
    expect(pointLightTargetForVisibility({ zone: 'outdoor', standingIn: [], visible: ['camp'] }, false)).toBeNull();
    expect(pointLightTargetForVisibility({ zone: 'rooms', standingIn: ['camp'], visible: ['camp'] }, false)).toBeNull();
    expect(pointLightTargetForVisibility({ zone: 'rooms', standingIn: ['front'], visible: ['front'] }, false)).toBeNull();
    expect(pointLightTargetForVisibility({ zone: 'rooms', standingIn: ['ramp'], visible: ['ramp', 'pillars'] }, false)).toBeNull();
    expect(pointLightTargetForVisibility({ zone: 'rooms', standingIn: ['pillars'], visible: ['pillars', 'treasury'] }, false)).toBeNull();
    expect(pointLightTargetForVisibility({ zone: 'rooms', standingIn: ['treasury'], visible: ['treasury', 'pillars'] }, false)).toBeNull();
    expect(pointLightTargetForVisibility({ zone: 'rooms', standingIn: ['bridge'], visible: ['bridge', 'keyroom'] }, false)).toBe(14);
    expect(pointLightTargetForVisibility({ zone: 'rooms', standingIn: ['gallery'], visible: ['gallery'] }, false)).toBe(14);
    expect(pointLightTargetForVisibility({ zone: 'rooms', standingIn: ['burial'], visible: ['burial'] }, false)).toBe(14);
    expect(pointLightTargetForVisibility({ zone: 'rooms', standingIn: ['camp'], visible: ['camp'] }, true)).toBe(14);
  });

  it('(d) Ruling 538xh / Job 494zd: fixedLights defaults on (K=14), and ?fixedLights=0 restores 125th per-room counts and treasuryApproachK10', () => {
    const applyFn = (
      Engine.prototype as unknown as {
        applyPointLightCullingFor(camera: THREE.Camera, targetOverride?: number, capToTarget?: boolean): void;
      }
    ).applyPointLightCullingFor;

    const runWithSwitch = (fixedLights: boolean, vis: RoomVisibility): number => {
      const scene = new THREE.Scene();
      const campLight = new THREE.PointLight(0xffbb66, 3, 12, 2);
      campLight.position.set(0, 1.5, -5);
      scene.add(campLight);
      scene.updateMatrixWorld(true);
      const cam = makeCamera([0, 1.6, 0], [0, 1.5, -10]);
      const pool = new ConstantPointLightPool(scene, CONSTANT_POINT_LIGHT_TARGET);
      const stub = Object.create(Engine.prototype) as Record<string, unknown>;
      stub.mode = 'live';
      stub.fixedLights = fixedLights;
      stub.pointLightPool = pool;
      stub.lastRoomVisibility = vis;
      stub.walkSim = { state: { mechanisms: { escapeActive: false } } };
      stub.roomCullingEnabled = false;
      stub.activePhase3View = null;
      stub.readingTestView = null;
      stub.customCamera = null;
      applyFn.call(stub, cam);
      const visibleCount = countCameraVisiblePointLights(scene, cam);
      pool.restore();
      pool.dispose();
      return visibleCount;
    };

    const campVis: RoomVisibility = { zone: 'rooms', standingIn: ['camp'], visible: ['camp', 'front'] };
    const treasuryVis: RoomVisibility = { zone: 'rooms', standingIn: ['treasury'], visible: ['treasury', 'pillars'] };
    const pillarsVis: RoomVisibility = { zone: 'rooms', standingIn: ['pillars'], visible: ['pillars', 'treasury', 'bridge'] };

    // Default ON (fixedLights = true): 14 everywhere in live play
    expect(runWithSwitch(true, campVis)).toBe(14);
    expect(runWithSwitch(true, treasuryVis)).toBe(14);
    expect(runWithSwitch(true, pillarsVis)).toBe(14);

    // Per-room path (?fixedLights=0 -> fixedLights = false): passes through in Camp & Treasury (1 real light), 14 in Pillars
    expect(runWithSwitch(false, campVis)).toBe(1);
    expect(runWithSwitch(false, treasuryVis)).toBe(1);
    expect(runWithSwitch(false, pillarsVis)).toBe(14);

    // Verify URL switch defaults ON and ?fixedLights=0 restores per-room counts + treasuryApproachK10
    const engineSrc = readFileSync(fileURLToPath(new URL('../core/engine.ts', import.meta.url)), 'utf8');
    expect(engineSrc).toContain("new URLSearchParams(window.location.search).get('fixedLights') !== '0'");
    expect(engineSrc).toContain("id: 'treasuryApproachK10'");
  });
});
