import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { EngineWarmupQueue, type WarmupRendererLike } from '../../scene/roomWarmup';
import { collectShownLaterMeshes, prepareShownLater } from './shownLater';

function mesh(name: string, material: THREE.Material, visible = true): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.BufferGeometry(), material);
  m.name = name;
  m.visible = visible;
  return m;
}

function pictured(texName: string): THREE.MeshBasicMaterial {
  const tex = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  tex.name = texName;
  return new THREE.MeshBasicMaterial({ map: tex });
}

/** A small copy of the Hall's fire-and-air group: shown parts, hidden torch batches, hidden fan groups. */
function fireAndAirLike() {
  const group = new THREE.Group();
  group.name = 'gallery_fire_and_air';
  const fires = new THREE.Group();
  const air = new THREE.Group();
  group.add(fires, air);

  const sparkMat = pictured('spark_tex');
  const flameMat = pictured('flame_tex');
  const sootMat = pictured('soot_tex');
  const sparks = mesh('gallery_torch_sparks', sparkMat);
  const flameOuter = mesh('gallery_torch_flame_outer', flameMat, false);
  const flameMid = mesh('gallery_torch_flame_mid', flameMat, false); // same material: no second hand-over
  const soot = mesh('gallery_torch_soot_arc', sootMat, false);
  fires.add(sparks, flameOuter, flameMid, soot);

  const fanMats = [pictured('fan_tex'), pictured('fan_tex')];
  const fans = fanMats.map((mat, i) => {
    const fan = new THREE.Group();
    fan.name = `gallery_air_fan_left_${i + 2}`;
    fan.visible = false;
    // the sheets are shown, their fan is hidden
    fan.add(mesh(`fan_${i}_sheet_0`, mat), mesh(`fan_${i}_sheet_1`, mat));
    air.add(fan);
    return fan;
  });
  const dust = mesh('gallery_floor_dust', sparkMat, false); // hidden, but its material is on a shown mesh already
  air.add(dust);
  const helper = mesh('collider_helper', pictured('helper_tex'), false);
  helper.userData.colliderHelper = true;
  air.add(helper);
  return { group, sparks, flameOuter, flameMid, soot, fans, dust };
}

function mockRenderer() {
  const events: string[] = [];
  let target: THREE.WebGLRenderTarget | null = null;
  const renderer: WarmupRendererLike = {
    compile: vi.fn(() => new Set<THREE.Material>()),
    compileAsync: vi.fn((obj: THREE.Object3D) => {
      events.push(`compile:${obj.name}`);
      return Promise.resolve(obj);
    }),
    initTexture: vi.fn((tex: THREE.Texture) => {
      events.push(`initTex:${tex.name || 'tex'}`);
    }),
    getRenderTarget: () => target,
    setRenderTarget: (t: THREE.WebGLRenderTarget | null) => {
      target = t;
    },
    render: vi.fn(() => {
      events.push('jitDraw');
    }),
    shadowMap: { autoUpdate: true },
    xr: { enabled: true },
    info: { programs: [] },
  };
  return { renderer, events };
}

describe('Hall parts shown later (Ruling 538lu item 3)', () => {
  it('lists each hidden mesh once per material, and none whose material a shown mesh carries', () => {
    const f = fireAndAirLike();
    const names = collectShownLaterMeshes(f.group).map((m) => m.name);
    expect(names).toEqual(['gallery_torch_flame_outer', 'gallery_torch_soot_arc', 'fan_0_sheet_0', 'fan_1_sheet_0']);
  });

  it('takes a hidden root as shown and lists nothing when nothing is hidden', () => {
    const root = new THREE.Group();
    root.visible = false;
    root.add(mesh('a', pictured('a_tex')), mesh('b', pictured('b_tex')));
    expect(collectShownLaterMeshes(root)).toEqual([]);
  });

  it("the engine's ready step leaves the hidden parts out of the group's own job", async () => {
    const f = fireAndAirLike();
    const scene = new THREE.Scene();
    scene.add(f.group);
    const queue = new EngineWarmupQueue();
    const { renderer, events } = mockRenderer();
    const camera = new THREE.PerspectiveCamera();
    const done = queue.enqueueDeferredObject(f.group, { passes: [{ batchSize: 4 }] });
    for (let t = 1; t <= 6; t += 1) {
      queue.stepFrame({ frameToken: t, renderer, scene, camera, worldRoot: scene });
      await Promise.resolve();
      await Promise.resolve();
    }
    await done;
    expect(events.filter((e) => e.startsWith('compile:'))).toEqual(['compile:gallery_torch_sparks']);
    expect(events).not.toContain('initTex:flame_tex');
  });

  it('handed over one by one, every hidden part is compiled and its picture set up, and stays hidden', async () => {
    const f = fireAndAirLike();
    const scene = new THREE.Scene();
    scene.add(f.group);
    const queue = new EngineWarmupQueue();
    const { renderer, events } = mockRenderer();
    const camera = new THREE.PerspectiveCamera();
    let finished = -1;
    const all = prepareShownLater(f.group, (obj) => queue.enqueueDeferredObject(obj, { passes: [{ batchSize: 1 }] })).then(
      (n) => {
        finished = n;
      },
    );
    for (let t = 1; t <= 40 && finished < 0; t += 1) {
      queue.stepFrame({ frameToken: t, renderer, scene, camera, worldRoot: scene });
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
    }
    await all;
    expect(finished).toBe(4);
    const compiled = events.filter((e) => e.startsWith('compile:'));
    expect(compiled).toEqual([
      'compile:gallery_torch_flame_outer',
      'compile:gallery_torch_soot_arc',
      'compile:fan_0_sheet_0',
      'compile:fan_1_sheet_0',
    ]);
    for (const tex of ['flame_tex', 'soot_tex', 'fan_tex']) expect(events).toContain(`initTex:${tex}`);
    expect(events).not.toContain('initTex:helper_tex');
    // nothing is left shown that was hidden
    expect(f.flameOuter.visible).toBe(false);
    expect(f.flameMid.visible).toBe(false);
    expect(f.soot.visible).toBe(false);
    expect(f.fans.every((fan) => !fan.visible)).toBe(true);
    expect(f.dust.visible).toBe(false);
    expect(f.sparks.visible).toBe(true);
  });
});
