import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import * as THREE from 'three';

const fromCubemapSpy = vi.fn();
const disposeSpy = vi.fn();

vi.mock('three', async () => {
  const actual = await vi.importActual<typeof import('three')>('three');
  return {
    ...actual,
    PMREMGenerator: class {
      fromCubemap(...args: unknown[]) {
        fromCubemapSpy(...args);
        const tex = new actual.Texture();
        tex.mapping = actual.CubeUVReflectionMapping;
        return {
          width: 256,
          height: 256,
          texture: tex,
          dispose: disposeSpy,
        };
      }
      dispose() {}
    },
  };
});

import { createGalleryEnvCapture, GALLERY_LIGHTING_CONFIG } from './lighting';

function makeMockRenderer(): THREE.WebGLRenderer {
  const vp = new THREE.Vector4(0, 0, 320, 180);
  let rt: THREE.WebGLRenderTarget | null = null;
  return {
    coordinateSystem: THREE.WebGLCoordinateSystem,
    xr: { enabled: false, isPresenting: false },
    shadowMap: { autoUpdate: true },
    getRenderTarget: () => rt,
    setRenderTarget: (next: THREE.WebGLRenderTarget | null) => {
      rt = next;
    },
    getViewport: (out: THREE.Vector4) => out.copy(vp),
    setViewport: () => {},
    state: { viewport: () => {} },
    render: vi.fn(),
  } as unknown as THREE.WebGLRenderer;
}

function makeCameraInGallery(): THREE.PerspectiveCamera {
  const cam = new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 100);
  cam.position.set(0, -1.8, -82);
  cam.updateMatrixWorld(true);
  return cam;
}

async function runFullSpreadCapture(
  cap: ReturnType<typeof createGalleryEnvCapture>,
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.Camera,
): Promise<void> {
  // 6 cube faces + 1 PMREM pass = 7 frames; each frame's microtask resets spreadRanThisPass.
  for (let i = 0; i < 7; i++) {
    cap.update(renderer, scene, camera);
    await Promise.resolve();
  }
}

describe('GalleryEnvCapture live PMREM cache and zero-recompile face capture (Ruling 538kq Item 4)', () => {
  beforeEach(() => {
    fromCubemapSpy.mockClear();
    disposeSpy.mockClear();
    vi.stubGlobal('window', { location: { search: '?mode=live&tier=playable' } });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('reuses cached zone PMREM on revisited lit pattern with zero extra cube faces or PMREM passes', async () => {
    const cap = createGalleryEnvCapture({ ...GALLERY_LIGHTING_CONFIG, mirror: 1.15 });
    const mat = new THREE.MeshStandardMaterial();
    cap.registerMaterial(mat);

    const renderer = makeMockRenderer();
    const scene = new THREE.Scene();
    const camera = makeCameraInGallery();
    const positions: readonly (readonly [number, number, number])[] = [
      [0, 1, -80],
      [0, 1, -84],
    ];

    // Pattern A: unlit ('00')
    cap.setLitFires(positions, [false, false], 0, 1);
    await runFullSpreadCapture(cap, renderer, scene, camera);
    expect(cap.getStats().zoneCaptureCount).toBe(1);
    expect(fromCubemapSpy).toHaveBeenCalledTimes(1);
    const texA = mat.envMap;
    expect(texA).not.toBeNull();

    // Pattern B: first torch lit ('10')
    cap.markDirty();
    cap.setLitFires(positions, [true, false], 60, 1);
    await runFullSpreadCapture(cap, renderer, scene, camera);
    expect(cap.getStats().zoneCaptureCount).toBe(2);
    expect(fromCubemapSpy).toHaveBeenCalledTimes(2);
    const texB = mat.envMap;
    expect(texB).not.toBeNull();
    expect(texB).not.toBe(texA);

    // Revisit Pattern A ('00'): even with markDirty() preceding setLitFires (matching architecture/loader.ts),
    // cache hits immediately with zero extra cube faces and zero PMREM calls.
    const renderCallsBefore = (renderer.render as unknown as ReturnType<typeof vi.fn>).mock.calls.length;
    cap.markDirty();
    cap.setLitFires(positions, [false, false], 120, 1);
    await runFullSpreadCapture(cap, renderer, scene, camera);

    expect(mat.envMap).toBe(texA);
    expect(cap.getStats().zoneCaptureCount).toBe(2);
    expect(cap.getStats().zoneCacheHits).toBe(1);
    expect(fromCubemapSpy).toHaveBeenCalledTimes(2);
    expect((renderer.render as unknown as ReturnType<typeof vi.fn>).mock.calls.length).toBe(renderCallsBefore);

    cap.dispose();
  });

  it('cancels an in-flight spread capture when litKey changes so no stale PMREM pass runs', async () => {
    const cap = createGalleryEnvCapture({ ...GALLERY_LIGHTING_CONFIG, mirror: 1.15 });
    const mat = new THREE.MeshStandardMaterial();
    cap.registerMaterial(mat);

    const renderer = makeMockRenderer();
    const scene = new THREE.Scene();
    const camera = makeCameraInGallery();
    const positions: readonly (readonly [number, number, number])[] = [[0, 1, -80]];

    cap.setLitFires(positions, [false], 0, 1);
    // Run only 4 cube faces (mid-capture)
    for (let i = 0; i < 4; i++) {
      cap.update(renderer, scene, camera);
      await Promise.resolve();
    }
    expect(fromCubemapSpy).toHaveBeenCalledTimes(0);

    // Switch lit pattern mid-capture: stale faces must be aborted, so only ONE PMREM pass runs after 7 frames.
    cap.setLitFires(positions, [true], 10, 1);
    await runFullSpreadCapture(cap, renderer, scene, camera);
    expect(fromCubemapSpy).toHaveBeenCalledTimes(1);
    expect(cap.getStats().zoneCaptureCount).toBe(1);

    cap.dispose();
  });

  it('suppresses reflections during live cube-face capture via envMapIntensity without clearing envMap or setting needsUpdate', async () => {
    const cap = createGalleryEnvCapture({ ...GALLERY_LIGHTING_CONFIG, mirror: 1.15 });
    const mat = new THREE.MeshStandardMaterial();
    cap.registerMaterial(mat);

    const renderer = makeMockRenderer();
    const scene = new THREE.Scene();
    const camera = makeCameraInGallery();
    const positions: readonly (readonly [number, number, number])[] = [[0, 1, -80]];

    // Complete first capture so mat.envMap is populated
    cap.setLitFires(positions, [false], 0, 1);
    await runFullSpreadCapture(cap, renderer, scene, camera);
    const initialTex = mat.envMap;
    expect(initialTex).not.toBeNull();
    const versionAfterFirst = mat.version;

    let envMapDuringFace: THREE.Texture | null = null;
    let intensityDuringFace = -1;
    (renderer.render as unknown as ReturnType<typeof vi.fn>).mockImplementation(() => {
      envMapDuringFace = mat.envMap;
      intensityDuringFace = mat.envMapIntensity;
    });

    // Trigger second capture for a new lit pattern
    cap.setLitFires(positions, [true], 30, 1);
    await runFullSpreadCapture(cap, renderer, scene, camera);

    // During face render: envMap remained non-null while intensity was zeroed; mat.version never incremented.
    expect(envMapDuringFace).toBe(initialTex);
    expect(intensityDuringFace).toBe(0);
    expect(mat.envMapIntensity).toBe(1.15);
    expect(mat.version).toBe(versionAfterFirst);

    cap.dispose();
  });

  it('still recaptures same litKey when markDirty is called without a litKey change (e.g. streamed lightmap layer)', async () => {
    const cap = createGalleryEnvCapture({ ...GALLERY_LIGHTING_CONFIG, mirror: 1.15 });
    const mat = new THREE.MeshStandardMaterial();
    cap.registerMaterial(mat);

    const renderer = makeMockRenderer();
    const scene = new THREE.Scene();
    const camera = makeCameraInGallery();
    const positions: readonly (readonly [number, number, number])[] = [[0, 1, -80]];

    cap.setLitFires(positions, [true], 0, 1);
    await runFullSpreadCapture(cap, renderer, scene, camera);
    expect(fromCubemapSpy).toHaveBeenCalledTimes(1);

    // Same litKey + markDirty() (simulating onLayerHere) must recapture and refresh the cache entry.
    cap.markDirty();
    cap.setLitFires(positions, [true], 1, 1);
    await runFullSpreadCapture(cap, renderer, scene, camera);
    expect(fromCubemapSpy).toHaveBeenCalledTimes(2);

    cap.dispose();
  });

  it('evicts oldest entries beyond cache cap and disposes every cached target cleanly', async () => {
    const cap = createGalleryEnvCapture({ ...GALLERY_LIGHTING_CONFIG, mirror: 1.15 });
    const mat = new THREE.MeshStandardMaterial();
    cap.registerMaterial(mat);

    const renderer = makeMockRenderer();
    const scene = new THREE.Scene();
    const camera = makeCameraInGallery();
    const positions: readonly (readonly [number, number, number])[] = [
      [0, 1, -80],
      [0, 1, -82],
      [0, 1, -84],
    ];

    // 7 distinct lit patterns (> MAX_ZONE_ENV_CACHE = 6) -> 1 LRU eviction during captures
    for (let mask = 0; mask < 7; mask++) {
      cap.setLitFires(positions, [Boolean(mask & 1), Boolean(mask & 2), Boolean(mask & 4)], mask * 10, 1);
      await runFullSpreadCapture(cap, renderer, scene, camera);
    }
    expect(cap.getStats().zoneCacheSize).toBe(6);
    expect(disposeSpy).toHaveBeenCalledTimes(1);

    // dispose() releases the remaining 6 cached targets (total 7)
    cap.dispose();
    expect(disposeSpy).toHaveBeenCalledTimes(7);
  });
});
