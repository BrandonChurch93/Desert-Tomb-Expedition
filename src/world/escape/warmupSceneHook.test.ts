import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { buildEscapeUnit } from './index';

function makeFakeRenderer(compiled: THREE.Object3D[], uploaded: THREE.Texture[]) {
  let frameNum = 1;
  let currentRt: unknown = { id: 'mainLinear', width: 640, height: 360 };
  const renderer = {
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
    initTexture: (tex: THREE.Texture) => {
      uploaded.push(tex);
    },
  } as unknown as THREE.WebGLRenderer;
  return {
    renderer,
    nextFrame: () => {
      frameNum += 1;
    },
  };
}

function invokeSceneHook(
  scene: THREE.Scene,
  renderer: THREE.WebGLRenderer,
  cam: THREE.Camera,
): void {
  scene.onBeforeRender(
    renderer,
    scene,
    cam,
    null as unknown as THREE.BufferGeometry,
    null as unknown as THREE.Material,
    null as unknown as THREE.Group,
  );
}

describe('Ruling 538qd — scene.onBeforeRender warmup/staged drivers & lid-open trigger', () => {
  it('Item 1: attachInPassWarmup adds 0 driver meshes to the scene and runs both workers from scene.onBeforeRender', () => {
    const scene = new THREE.Scene();
    const originalHook = scene.onBeforeRender;
    const hostRoot = new THREE.Group();
    scene.add(hostRoot);

    const escapeUnit = buildEscapeUnit({ seed: 1922, stageMapUploads: true });
    escapeUnit.group.visible = false;
    hostRoot.add(escapeUnit.group);

    const childCountBefore = hostRoot.children.length;
    escapeUnit.attachInPassWarmup(hostRoot);

    // Zero driver meshes may join the scene graph.
    expect(hostRoot.getObjectByName('escape_shader_warmup_driver')).toBeUndefined();
    expect(hostRoot.getObjectByName('escape_staged_map_upload_driver')).toBeUndefined();
    expect(hostRoot.children.length).toBe(childCountBefore);

    // Workers run from scene.onBeforeRender instead.
    expect(scene.onBeforeRender).not.toBe(originalHook);

    const compiled: THREE.Object3D[] = [];
    const uploaded: THREE.Texture[] = [];
    const { renderer, nextFrame } = makeFakeRenderer(compiled, uploaded);
    const cam = new THREE.PerspectiveCamera();

    // Post-fight quiet walk (z = -98.0): compiles 1 mesh per frame via scene.onBeforeRender.
    cam.position.set(0, -1.85, -98.0);
    cam.updateMatrixWorld(true);
    invokeSceneHook(scene, renderer, cam);
    expect(compiled.length).toBe(1);

    nextFrame();
    invokeSceneHook(scene, renderer, cam);
    expect(compiled.length).toBe(2);

    // Dispose cleanly unhooks scene.onBeforeRender back to its original handler.
    escapeUnit.dispose();
    expect(scene.onBeforeRender).toBe(originalHook);
  });

  it('Item 2a: lid-open warmup begins and finishes at real-walk z = -109.935 (within 3 m of sarcophagus, never blocked by -110.0)', () => {
    const scene = new THREE.Scene();
    const hostRoot = new THREE.Group();
    scene.add(hostRoot);

    const escapeUnit = buildEscapeUnit({ seed: 1922 });
    escapeUnit.group.visible = false;
    hostRoot.add(escapeUnit.group);
    escapeUnit.attachInPassWarmup(hostRoot);

    const compiled: THREE.Object3D[] = [];
    const uploaded: THREE.Texture[] = [];
    const { renderer, nextFrame } = makeFakeRenderer(compiled, uploaded);
    const cam = new THREE.PerspectiveCamera();

    // Stand at the exact real-walk position Key Room measured (z = -109.935, outside -110.0
    // but ~1.14 m from sarcophagus centre [0, -2.625, -110.25]).
    cam.position.set(1.1, -1.85, -109.935);
    cam.updateMatrixWorld(true);

    for (let i = 0; i < 40; i++) {
      invokeSceneHook(scene, renderer, cam);
      nextFrame();
    }

    // Must include the lid-open warmup meshes (sandFloodInteriorMesh + sand curtains + dust sheets).
    const compiledNames = compiled.map((o) => o.name);
    expect(compiled).toContain(escapeUnit.sandFloodInteriorMesh);
    expect(compiledNames.some((n) => n.includes('sand_curtain'))).toBe(true);
    expect(compiledNames.some((n) => n.includes('dust'))).toBe(true);

    escapeUnit.dispose();
  });

  it('Item 2b: lid-open warmup begins when Door 5 is open (burial + scorpion visible) without waiting for z <= -110.0, while compiling 0 at gallery_scorpion_fight', () => {
    const scene = new THREE.Scene();
    const hostRoot = new THREE.Group();
    scene.add(hostRoot);

    // Simulate Door 5 open: area_8_burial present and visible.
    const burialGroup = new THREE.Group();
    burialGroup.name = 'area_8_burial';
    burialGroup.visible = true;
    hostRoot.add(burialGroup);

    const escapeUnit = buildEscapeUnit({ seed: 1922 });
    escapeUnit.group.visible = false;
    hostRoot.add(escapeUnit.group);
    escapeUnit.attachInPassWarmup(hostRoot);

    const compiled: THREE.Object3D[] = [];
    const uploaded: THREE.Texture[] = [];
    const { renderer, nextFrame } = makeFakeRenderer(compiled, uploaded);
    const cam = new THREE.PerspectiveCamera();

    // First verify gallery_scorpion_fight (z = -96.0) compiles 0 meshes even when Door 5 is open.
    cam.position.set(0, -1.85, -96.0);
    cam.updateMatrixWorld(true);
    for (let i = 0; i < 5; i++) {
      invokeSceneHook(scene, renderer, cam);
      nextFrame();
    }
    expect(compiled.length).toBe(0);

    // Outside the scorpion fight zone (e.g. Tomb Front z = +2.0 when Door 5 opens early on the real walk),
    // lid-open warmup runs and finishes completely.
    cam.position.set(0, 1.65, 2.0);
    cam.updateMatrixWorld(true);
    for (let i = 0; i < 15; i++) {
      invokeSceneHook(scene, renderer, cam);
      nextFrame();
    }

    const compiledNames = compiled.map((o) => o.name);
    expect(compiled).toContain(escapeUnit.sandFloodInteriorMesh);
    expect(compiledNames.some((n) => n.includes('sand_curtain'))).toBe(true);
    expect(compiledNames.some((n) => n.includes('dust'))).toBe(true);

    escapeUnit.dispose();
  });
});
