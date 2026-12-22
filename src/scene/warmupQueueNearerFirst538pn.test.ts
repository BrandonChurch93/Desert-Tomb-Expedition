import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { EngineWarmupQueue, type WarmupRendererLike } from './roomWarmup';

/**
 * Ruling 538pn (show-step cure), with Ruling 538pw item 3, first cure.
 *
 * The walker stands at a shut door and waits for the section behind it. Its warm-up job must not wait behind a job
 * for a section further down the walk that happens to be in the queue already. The nearer job goes ahead at a slice
 * boundary: the slice in flight is finished first, nothing is compiled twice, nothing is lost, and the passed job
 * takes up again where it stopped. Ruling 538js stays: one small slice per frame, compile on one frame and the draw
 * on a later one, no timer.
 */

function makeRenderer() {
  const events: string[] = [];
  let currentTarget: THREE.WebGLRenderTarget | null = null;
  const renderer: WarmupRendererLike = {
    compile: vi.fn(() => new Set<THREE.Material>()),
    compileAsync: vi.fn((obj: THREE.Object3D) => {
      events.push(`compile:${obj.name}`);
      return Promise.resolve(obj);
    }),
    initTexture: vi.fn(),
    getRenderTarget: () => currentTarget,
    setRenderTarget: (t: THREE.WebGLRenderTarget | null) => {
      currentTarget = t;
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

function section(name: string, areaId: string, meshes: number): THREE.Group {
  const g = new THREE.Group();
  g.name = name;
  g.userData.areaId = areaId;
  g.visible = false;
  for (let i = 0; i < meshes; i += 1) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial());
    m.name = `${name}_${i}`;
    g.add(m);
  }
  return g;
}

const settle = async (): Promise<void> => {
  for (let i = 0; i < 4; i += 1) await Promise.resolve();
};

describe('EngineWarmupQueue: the job nearer the walker goes first (Ruling 538pn)', () => {
  it('a job for an earlier section goes ahead of a started job for a later section, at a slice boundary', async () => {
    const queue = new EngineWarmupQueue();
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera();
    const gallery = section('area_7_gallery', '7', 12);
    const keyroom = section('area_6_keyroom', '6', 4);
    scene.add(gallery, keyroom);
    const { renderer, events } = makeRenderer();
    let frame = 0;
    const step = () => {
      frame += 1;
      return queue.stepFrame({ frameToken: frame, renderer, scene, camera, worldRoot: scene });
    };
    const done: string[] = [];
    const twoPasses = { passes: [{ batchSize: 4 }, { batchSize: 4 }] };

    void queue.enqueueDeferredObject(gallery, twoPasses).then(() => done.push('gallery'));
    // Frame 1: the gallery's first slice is sent to compile. The gallery job is now started.
    expect(step().phase).toBe('compile');
    await settle();
    expect(events).toEqual(['compile:area_7_gallery_0', 'compile:area_7_gallery_1', 'compile:area_7_gallery_2', 'compile:area_7_gallery_3']);

    // The Key Room's files arrive: its job is queued while the gallery's slice is in flight.
    void queue.enqueueDeferredObject(keyroom, twoPasses).then(() => done.push('keyroom'));

    // Frame 2: the slice in flight is finished (its draw), not dropped.
    const f2 = step();
    expect(f2.phase).toBe('jit');
    expect(f2.jitThisFrame).toBe(4);
    await settle();

    // Frames 3 to 6: the Key Room job, both passes, before any more of the gallery.
    events.length = 0;
    const phases: string[] = [];
    for (let i = 0; i < 4; i += 1) {
      phases.push(step().phase);
      await settle();
    }
    expect(phases).toEqual(['compile', 'jit', 'compile', 'jit']);
    expect(events.filter((e) => e.startsWith('compile:')).every((e) => e.startsWith('compile:area_6_keyroom_'))).toBe(true);
    expect(events.filter((e) => e.startsWith('compile:')).length).toBe(8);
    expect(done).toEqual(['keyroom']);

    // Then the gallery takes up where it stopped: meshes 4 to 11 of pass one, then all twelve in pass two.
    events.length = 0;
    let frames = 0;
    while (done.length < 2 && frames < 40) {
      step();
      frames += 1;
      await settle();
    }
    expect(done).toEqual(['keyroom', 'gallery']);
    const compiled = events.filter((e) => e.startsWith('compile:')).map((e) => Number(e.split('_').pop()));
    expect(compiled).toEqual([4, 5, 6, 7, 8, 9, 10, 11, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
    // (2 slices left of pass one + 3 of pass two) x (compile, draw) = 10 frames: none added, none lost.
    expect(frames).toBe(10);
    expect(queue.getStats().idle).toBe(true);
  });

  it('a job for the same section or a later one does not pass a started job', async () => {
    const queue = new EngineWarmupQueue();
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera();
    const keyroom = section('area_6_keyroom', '6', 8);
    const bridge = section('area_5_bridge', '5', 4);
    const gallery = section('area_7_gallery', '7', 4);
    scene.add(keyroom, bridge, gallery);
    const { renderer, events } = makeRenderer();
    let frame = 0;
    const step = () => {
      frame += 1;
      return queue.stepFrame({ frameToken: frame, renderer, scene, camera, worldRoot: scene });
    };
    const done: string[] = [];
    void queue.enqueueDeferredObject(keyroom, { passes: [{ batchSize: 4 }] }).then(() => done.push('keyroom'));
    step();
    await settle();
    // Bridge and Key Room are one step of the walk (the same place in the order); the gallery is later.
    void queue.enqueueDeferredObject(gallery, { passes: [{ batchSize: 4 }] }).then(() => done.push('gallery'));
    void queue.enqueueDeferredObject(bridge, { passes: [{ batchSize: 4 }] }).then(() => done.push('bridge'));
    for (let i = 0; i < 12 && done.length < 3; i += 1) {
      step();
      await settle();
    }
    expect(done).toEqual(['keyroom', 'bridge', 'gallery']);
    const order = events.filter((e) => e.startsWith('compile:')).map((e) => e.replace(/^compile:(area_\d)_.*$/, '$1'));
    expect(order).toEqual([...Array(8).fill('area_6'), ...Array(4).fill('area_5'), ...Array(4).fill('area_7')]);
  });

  it('the Gallery Hall job as the page makes it (named area_7_gallery, no area id, no unit) is not passed by a Burial job', async () => {
    // MEASURED on the page (84th join e7785d8b, trace of the queue): the hall's own job arrives with a root named
    // `area_7_gallery` that carries neither `userData.areaId` nor `userData.unit`. It must still take the gallery's
    // place in the walk: before the Burial Chamber, after the Key Room.
    const queue = new EngineWarmupQueue();
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera();
    const hall = section('area_7_gallery', '7', 8);
    delete hall.userData.areaId;
    const burial = section('area_8_burial', '8', 4);
    burial.userData.unit = 'burial';
    const keyroom = section('area_6_keyroom', '6', 4);
    scene.add(hall, burial, keyroom);
    const { renderer, events } = makeRenderer();
    let frame = 0;
    const step = () => {
      frame += 1;
      return queue.stepFrame({ frameToken: frame, renderer, scene, camera, worldRoot: scene });
    };
    const done: string[] = [];
    void queue.enqueueDeferredObject(hall, { passes: [{ batchSize: 4 }] }).then(() => done.push('hall'));
    step();
    await settle();
    // The hall job is started. A Burial job (further down the walk) and a Key Room job (nearer) arrive.
    void queue.enqueueDeferredObject(burial, { passes: [{ batchSize: 4 }] }).then(() => done.push('burial'));
    void queue.enqueueDeferredObject(keyroom, { passes: [{ batchSize: 4 }] }).then(() => done.push('keyroom'));
    for (let i = 0; i < 12 && done.length < 3; i += 1) {
      step();
      await settle();
    }
    expect(done).toEqual(['keyroom', 'hall', 'burial']);
    const order = events.filter((e) => e.startsWith('compile:')).map((e) => e.replace(/^compile:(area_\d)_.*$/, '$1'));
    expect(order).toEqual([...Array(4).fill('area_7'), ...Array(4).fill('area_6'), ...Array(4).fill('area_7'), ...Array(4).fill('area_8')]);
  });
});
