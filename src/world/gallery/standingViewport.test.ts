import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createGalleryEnvCapture, GALLERY_LIGHTING_CONFIG } from './lighting';
import { readStandingViewport, restoreStandingViewport } from './standingViewport';

// The room capture's own code runs as it is. Only the one WebGL operation that needs a graphics card stands in.
vi.mock('three', async (importOriginal) => {
  const real = await importOriginal<typeof import('three')>();
  return {
    ...real,
    PMREMGenerator: class {
      fromCubemap() { return new real.WebGLRenderTarget(1, 1); }
      dispose() {}
    },
  };
});

const W = 960;
const H = 540;
const LEFT = new THREE.Vector4(0, 0, W / 2, H);
const RIGHT = new THREE.Vector4(W / 2, 0, W / 2, H);

/**
 * A renderer that keeps the viewport, the scissor and the scissor test by three 0.185's own rules
 * (WebGLRenderer.setRenderTarget and renderScene): a target that is set brings its own viewport, scissor and
 * scissor test; the start of an eye sets that eye's viewport and nothing else.
 */
function standInRenderer(sessionTarget: THREE.WebGLRenderTarget | null) {
  const record = new THREE.Vector4(0, 0, W, H);
  const card = { viewport: new THREE.Vector4(0, 0, W, H), scissor: new THREE.Vector4(0, 0, W, H), scissorTest: false };
  const screen = { viewport: new THREE.Vector4(0, 0, W, H), scissor: new THREE.Vector4(0, 0, W, H), scissorTest: false };
  let target: THREE.WebGLRenderTarget | null = sessionTarget;
  let face = 0;
  const calls = { setRenderTarget: 0, stateViewport: 0, faces: [] as number[], pictures: 0 };
  const renderer = {
    coordinateSystem: THREE.WebGLCoordinateSystem,
    xr: { enabled: sessionTarget !== null, isPresenting: sessionTarget !== null },
    shadowMap: { autoUpdate: true },
    getRenderTarget: () => target,
    getActiveCubeFace: () => face,
    getActiveMipmapLevel: () => 0,
    getCurrentViewport: (out: THREE.Vector4) => out.copy(record),
    setRenderTarget: (next: THREE.WebGLRenderTarget | null, activeCubeFace = 0) => {
      calls.setRenderTarget += 1;
      target = next;
      face = activeCubeFace;
      if (next && (next as { isWebGLCubeRenderTarget?: boolean }).isWebGLCubeRenderTarget === true) calls.faces.push(activeCubeFace);
      const from = next ?? screen;
      record.copy(from.viewport);
      card.viewport.copy(from.viewport);
      card.scissor.copy(from.scissor);
      card.scissorTest = from.scissorTest;
    },
    state: {
      viewport: (viewport: THREE.Vector4) => {
        calls.stateViewport += 1;
        card.viewport.copy(viewport);
      },
    },
    render: () => {
      calls.pictures += 1;
    },
  };
  /** What three does at the start of each eye of a picture (renderScene). */
  const startEye = (viewport: THREE.Vector4): void => {
    record.copy(viewport);
    card.viewport.copy(viewport);
  };
  return { renderer, record, card, calls, startEye };
}

function sessionTarget(): THREE.WebGLRenderTarget {
  const target = new THREE.WebGLRenderTarget(W, H);
  target.scissor.set(0, 0, W, H);
  target.scissorTest = false;
  return target;
}

describe('gallery: the viewport that stands is kept across a picture drawn from inside another (Ruling 538ev)', () => {
  it('three alone leaves an eye of a headset with the viewport of both eyes after a picture drawn inside it', () => {
    const session = sessionTarget();
    const { renderer, record, card, startEye } = standInRenderer(session);
    startEye(LEFT);
    const inside = new THREE.WebGLRenderTarget(64, 64);
    renderer.setRenderTarget(inside);
    renderer.setRenderTarget(session);
    // the defect as it stood: the rest of the left eye would be drawn across both eyes
    expect(record.toArray()).toEqual([0, 0, W, H]);
    expect(card.viewport.toArray()).toEqual([0, 0, W, H]);
    inside.dispose();
    session.dispose();
  });

  it.each([
    ['left', LEFT],
    ['right', RIGHT],
  ])('puts the %s eye its own viewport back, in the record and on the card, and nothing else changes', (_name, eye) => {
    const session = sessionTarget();
    const { renderer, record, card, startEye } = standInRenderer(session);
    startEye(eye);
    const standing = new THREE.Vector4();
    expect(readStandingViewport(renderer, standing)).toBe(true);
    const inside = new THREE.WebGLRenderTarget(64, 64);
    renderer.setRenderTarget(inside);
    renderer.setRenderTarget(session);
    expect(restoreStandingViewport(renderer, standing)).toBe(true);
    expect(record.toArray()).toEqual(eye.toArray());
    expect(card.viewport.toArray()).toEqual(eye.toArray());
    // the session's target is the target again, with its own viewport, scissor and scissor test as they were
    expect(renderer.getRenderTarget()).toBe(session);
    expect(session.viewport.toArray()).toEqual([0, 0, W, H]);
    expect(card.scissor.toArray()).toEqual([0, 0, W, H]);
    expect(card.scissorTest).toBe(false);
    inside.dispose();
    session.dispose();
  });

  it('touches nothing on the screen and in a target of one picture, where the viewport already stands as it did', () => {
    for (const standingTarget of [null, new THREE.WebGLRenderTarget(W, H)]) {
      const { renderer, record, card, calls } = standInRenderer(standingTarget);
      const standing = new THREE.Vector4();
      expect(readStandingViewport(renderer, standing)).toBe(true);
      const inside = new THREE.WebGLRenderTarget(64, 64);
      renderer.setRenderTarget(inside);
      renderer.setRenderTarget(standingTarget);
      const before = { ...calls };
      expect(restoreStandingViewport(renderer, standing)).toBe(false);
      expect(calls.setRenderTarget).toBe(before.setRenderTarget);
      expect(calls.stateViewport).toBe(0);
      expect(record.toArray()).toEqual([0, 0, W, H]);
      expect(card.viewport.toArray()).toEqual([0, 0, W, H]);
      inside.dispose();
      standingTarget?.dispose();
    }
  });

  it('puts a part of the screen back on the card where the screen itself is the target', () => {
    const { renderer, card, calls, startEye } = standInRenderer(null);
    startEye(LEFT);
    const standing = new THREE.Vector4();
    readStandingViewport(renderer, standing);
    const inside = new THREE.WebGLRenderTarget(64, 64);
    renderer.setRenderTarget(inside);
    renderer.setRenderTarget(null);
    expect(restoreStandingViewport(renderer, standing)).toBe(true);
    expect(card.viewport.toArray()).toEqual(LEFT.toArray());
    expect(calls.stateViewport).toBe(1);
    inside.dispose();
  });

  it('leaves a stand-in renderer that keeps no record of the viewport alone', () => {
    let set = 0;
    const bare = { getRenderTarget: () => null, setRenderTarget: () => { set += 1; } };
    const standing = new THREE.Vector4(1, 2, 3, 4);
    expect(readStandingViewport(bare, standing)).toBe(false);
    expect(restoreStandingViewport(bare, standing)).toBe(false);
    expect(standing.toArray()).toEqual([1, 2, 3, 4]);
    expect(set).toBe(0);
  });
});

describe('gallery: the room capture leaves each eye of a headset its own viewport (Ruling 538ev)', () => {
  const prevWindow = (globalThis as { window?: unknown }).window;
  afterEach(() => {
    if (prevWindow === undefined) delete (globalThis as { window?: unknown }).window;
    else (globalThis as { window?: unknown }).window = prevWindow;
  });

  const hallCamera = (): THREE.PerspectiveCamera => {
    const camera = new THREE.PerspectiveCamera();
    camera.position.set(0, -3.5, -91);
    camera.updateMatrixWorld(true);
    return camera;
  };

  it('through all seven steps of a capture spread over seven frames, with the capture begun inside the left eye', async () => {
    (globalThis as { window?: unknown }).window = { location: { search: '?tier=rough&mode=live' } };
    const gallery = createGalleryEnvCapture({ ...GALLERY_LIGHTING_CONFIG, mirror: 1 });
    gallery.setTier('rough');
    const mat = new THREE.MeshStandardMaterial();
    gallery.registerMaterial(mat);
    const session = sessionTarget();
    const { renderer, record, card, calls, startEye } = standInRenderer(session);
    const scene = new THREE.Scene();
    const camera = hallCamera();
    try {
      // Order 252 paces XR cubemap face draws with an 8-frame cooldown (1 face every 9th frame: 0, 9, 18, 27, 36, 45),
      // then joins them via PMREM after the final 8-frame cooldown (frame 54), and is idle on frame 55.
      const XR_FACE_STRIDE = 9;
      const PMREM_FRAME = 6 * XR_FACE_STRIDE;
      for (let frame = 0; frame < PMREM_FRAME + 2; frame++) {
        const picturesBefore = calls.pictures;
        const capturesBefore = gallery.getStats().zoneCaptureCount;
        for (const eye of [LEFT, RIGHT]) {
          startEye(eye);
          // ten pieces of the hall's stone, each asking for the capture from its own before-render hook
          for (let piece = 0; piece < 10; piece++) {
            gallery.update(renderer as unknown as THREE.WebGLRenderer, scene, camera);
            expect(record.toArray()).toEqual(eye.toArray());
            expect(card.viewport.toArray()).toEqual(eye.toArray());
            expect(renderer.getRenderTarget()).toBe(session);
            expect(renderer.xr.enabled).toBe(true);
            expect(renderer.shadowMap.autoUpdate).toBe(true);
            expect(card.scissor.toArray()).toEqual([0, 0, W, H]);
            expect(card.scissorTest).toBe(false);
          }
        }
        const isFaceFrame = frame < PMREM_FRAME && frame % XR_FACE_STRIDE === 0;
        expect(calls.pictures - picturesBefore).toBe(isFaceFrame ? 1 : 0);
        expect(gallery.getStats().zoneCaptureCount - capturesBefore).toBe(frame === PMREM_FRAME ? 1 : 0);
        await Promise.resolve();
      }
      expect(calls.faces).toEqual([0, 1, 2, 3, 4, 5]);
      expect(session.viewport.toArray()).toEqual([0, 0, W, H]);
    } finally {
      gallery.dispose();
      mat.dispose();
      session.dispose();
    }
  });

  it('after a capture taken whole in one call (film stills, tests), begun inside either eye', () => {
    delete (globalThis as { window?: unknown }).window;
    for (const eye of [LEFT, RIGHT]) {
      const gallery = createGalleryEnvCapture({ ...GALLERY_LIGHTING_CONFIG, mirror: 1 });
      gallery.setTier('rough');
      const mat = new THREE.MeshStandardMaterial();
      gallery.registerMaterial(mat);
      const cube = vi.spyOn(THREE.CubeCamera.prototype, 'update').mockImplementation(function (this: THREE.CubeCamera, r: unknown) {
        // three's own cube camera: sets its target, draws, and hands back the target it found
        const rr = r as ReturnType<typeof standInRenderer>['renderer'];
        const found = rr.getRenderTarget();
        rr.setRenderTarget(this.renderTarget, 0);
        rr.setRenderTarget(found);
      });
      const session = sessionTarget();
      const { renderer, record, card, startEye } = standInRenderer(session);
      try {
        startEye(eye);
        const camera = hallCamera() as THREE.PerspectiveCamera & { viewport?: THREE.Vector4 };
        camera.viewport = eye.clone();
        gallery.update(renderer as unknown as THREE.WebGLRenderer, new THREE.Scene(), camera);
        expect(gallery.getStats().zoneCaptureCount).toBe(1);
        expect(record.toArray()).toEqual(eye.toArray());
        expect(card.viewport.toArray()).toEqual(eye.toArray());
        expect(renderer.getRenderTarget()).toBe(session);
        expect(renderer.xr.enabled).toBe(true);
      } finally {
        cube.mockRestore();
        gallery.dispose();
        mat.dispose();
        session.dispose();
      }
    }
  });
});

describe('gallery: every sum of light sheets hands an eye of a headset its own viewport back (Rulings 538ev, 538fk)', () => {
  // The four sums are drawn from before-render hooks, in the frame the torches change: for a headset from inside the
  // left eye. Each must keep the viewport before it takes the target and put it back straight after the hand-back.
  const HERE = dirname(fileURLToPath(import.meta.url));
  const sums: ReadonlyArray<readonly [file: string, count: number]> = [
    ['architecture/loader.ts', 1],
    ['kings/loader.ts', 2],
    ['bay1/loader.ts', 1],
  ];
  it.each(sums)('%s: %i sum(s), each keeps the viewport and puts it back with the target', (file, count) => {
    const source = readFileSync(resolve(HERE, file), 'utf8');
    const handBacks = source.match(/renderer\.setRenderTarget\(prevTarget\);/g) ?? [];
    const kept = source.match(/const prevTarget = renderer\.getRenderTarget\(\);\n(?: *\/\/[^\n]*\n)* *const heldViewport = readStandingViewport\(renderer, sumStandingViewport\);/g) ?? [];
    const putBack = source.match(/renderer\.setRenderTarget\(prevTarget\);\n *if \(heldViewport\) restoreStandingViewport\(renderer, sumStandingViewport\);/g) ?? [];
    expect(handBacks.length).toBe(count);
    expect(kept.length).toBe(count);
    expect(putBack.length).toBe(count);
  });
});
