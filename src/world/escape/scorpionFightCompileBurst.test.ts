import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { buildEscapeUnit } from './index';
import { createEscapeInPassWarmupDriver } from './escapePointLightBudget';

describe('gallery_scorpion_fight compile burst fix (escape_shader_warmup_driver)', () => {
  it('attachInPassWarmup compiles 0 meshes at gallery_scorpion_fight (z = -96.0) and at most 1 mesh/frame past z = -97.5', () => {
    const scene = new THREE.Scene();
    const hostRoot = new THREE.Group();
    scene.add(hostRoot);

    const escapeUnit = buildEscapeUnit({ seed: 1922 });
    escapeUnit.group.visible = false;
    hostRoot.add(escapeUnit.group);
    escapeUnit.attachInPassWarmup(hostRoot);

    // Ruling 538qd: driver meshes never join the scene graph; work runs via scene.onBeforeRender.
    expect(hostRoot.getObjectByName('escape_shader_warmup_driver')).toBeUndefined();
    expect(hostRoot.getObjectByName('escape_staged_map_upload_driver')).toBeUndefined();

    const compiled: THREE.Object3D[] = [];
    let frameNum = 1;
    let currentRt: unknown = { id: 'mainLinear' };
    const fakeRenderer = {
      getRenderTarget: () => currentRt,
      setRenderTarget: (rt: unknown) => {
        currentRt = rt;
      },
      render: () => {},
      shadowMap: { autoUpdate: true },
      xr: { enabled: false },
      info: {
        render: {
          get frame() {
            return frameNum;
          },
        },
      },
      compile: (obj: THREE.Object3D) => {
        compiled.push(obj);
      },
    } as unknown as THREE.WebGLRenderer;

    const cam = new THREE.PerspectiveCamera();
    const invoke = () => {
      cam.updateMatrixWorld(true);
      scene.onBeforeRender(
        fakeRenderer,
        scene,
        cam,
        null as unknown as THREE.BufferGeometry,
        null as unknown as THREE.Material,
        null as unknown as THREE.Group,
      );
    };

    // At gallery_scorpion_fight (z = -96.0) and approach (z = -95.0, -96.5): 0 compiles
    for (const z of [-95.0, -96.0, -96.5, -97.0]) {
      cam.position.set(0, -1.85, z);
      invoke();
      frameNum += 1;
    }
    expect(compiled.length).toBe(0);

    // Quiet post-fight walk (z = -98.0): strictly 1 unique-material mesh per frame
    cam.position.set(0, -1.85, -98.0);
    invoke();
    expect(compiled.length).toBe(1);

    frameNum += 1;
    invoke();
    expect(compiled.length).toBe(2);

    escapeUnit.dispose();
  });

  it('jitWarmupBatchOffscreen excludes hidden escapeRoot PointLights and skips hidden return-axis stand-ins', () => {
    const scene = new THREE.Scene();
    const hostRoot = new THREE.Group();
    const escapeRoot = new THREE.Group();
    escapeRoot.visible = false;

    const activeGalleryLight = new THREE.PointLight(0xffaa55, 2.0, 14, 2);
    const hiddenEscapeLight = new THREE.PointLight(0xff6622, 1.8, 12, 2);
    escapeRoot.add(hiddenEscapeLight);

    const escapeMesh = new THREE.Mesh(
      new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshStandardMaterial({ name: 'escape_test_mat' }),
    );
    escapeRoot.add(escapeMesh);

    const galleryGroup = new THREE.Group();
    galleryGroup.userData.areaId = '7';
    const hiddenStandIn = new THREE.Mesh(
      new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshBasicMaterial({ name: 'gallery_flame_core' }),
    );
    hiddenStandIn.visible = false;
    const roomCulledReal = new THREE.Mesh(
      new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshStandardMaterial({ name: 'gallery_real_mat' }),
    );
    roomCulledReal.layers.mask = 0; // room-culled via layers, not hidden via .visible
    galleryGroup.add(hiddenStandIn, roomCulledReal);

    scene.add(hostRoot, escapeRoot, activeGalleryLight, galleryGroup);

    const handle = createEscapeInPassWarmupDriver(escapeRoot, {
      minZ: -109.5,
      maxZ: -97.5,
      batchSize: 4,
      returnAxisAreaIds: ['7'],
      jitOffscreen: true,
    });
    hostRoot.add(handle.driver);

    const compiledNames: string[] = [];
    let hiddenLightLayerDuringJit = -1;
    let activeLightLayerDuringJit = -1;
    let currentRt: unknown = { id: 'mainLinear' };
    const fakeRenderer = {
      getRenderTarget: () => currentRt,
      setRenderTarget: (rt: unknown) => {
        currentRt = rt;
      },
      render: (_s: THREE.Scene, c: THREE.Camera) => {
        const bit = c.layers.mask;
        hiddenLightLayerDuringJit = (hiddenEscapeLight.layers.mask & bit) !== 0 ? 1 : 0;
        activeLightLayerDuringJit = (activeGalleryLight.layers.mask & bit) !== 0 ? 1 : 0;
      },
      shadowMap: { autoUpdate: true },
      xr: { enabled: false },
      info: { render: { frame: 1 } },
      compile: (obj: THREE.Object3D) => {
        const mat = (obj as THREE.Mesh).material as THREE.Material;
        compiledNames.push(mat.name);
      },
    } as unknown as THREE.WebGLRenderer;

    const cam = new THREE.PerspectiveCamera();
    cam.position.set(0, -1.85, -98.0);
    cam.updateMatrixWorld(true);

    handle.driver.onBeforeRender(
      fakeRenderer,
      scene,
      cam,
      handle.driver.geometry,
      handle.driver.material as THREE.Material,
      null as unknown as THREE.Group,
    );

    expect(compiledNames).toContain('escape_test_mat');
    expect(compiledNames).toContain('gallery_real_mat');
    expect(compiledNames).not.toContain('gallery_flame_core');
    expect(activeLightLayerDuringJit).toBe(1);
    expect(hiddenLightLayerDuringJit).toBe(0);

    handle.dispose();
  });
});
