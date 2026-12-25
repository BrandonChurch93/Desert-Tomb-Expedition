import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { HERO_TOOL_SPECS, loadHeroTool } from './heroLoader';

function makeFakeGltf(meshName: string): { scene: THREE.Group } {
  const scene = new THREE.Group();
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.24, 0.14),
    new THREE.MeshStandardMaterial(),
  );
  mesh.name = meshName;
  scene.add(mesh);
  return { scene };
}

const MASK_SPEC = HERO_TOOL_SPECS.find((s) => s.id === 'mask')!;

describe('Order 495er / Ruling 70 + 73: burial mask hero load awaits neck gorget before resolving', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('does not resolve loadHeroTool("mask") before mask_gorget.glb and its albedo/orm maps finish, then mounts gorget atomically and disposes cleanly', async () => {
    vi.stubGlobal('window', {});
    vi.stubGlobal('document', {});

    let resolveGorgetGlb!: (v: { scene: THREE.Group }) => void;
    let resolveGorgetAlbedo!: (v: THREE.Texture) => void;
    let resolveGorgetOrm!: (v: THREE.Texture) => void;

    const requestedUrls: string[] = [];
    const gltfLoader = new GLTFLoader();
    vi.spyOn(gltfLoader, 'loadAsync').mockImplementation((url: string) => {
      requestedUrls.push(url);
      if (url.includes('mask_gorget.glb')) {
        return new Promise((resolve) => {
          resolveGorgetGlb = resolve;
        }) as never;
      }
      return Promise.resolve(makeFakeGltf('hero_gold_mask_mesh')) as never;
    });

    const texLoader = new THREE.TextureLoader();
    vi.spyOn(texLoader, 'loadAsync').mockImplementation((url: string) => {
      requestedUrls.push(url);
      if (url.includes('mask_gorget_albedo.webp')) {
        return new Promise<THREE.Texture>((resolve) => {
          resolveGorgetAlbedo = resolve;
        }) as never;
      }
      if (url.includes('mask_gorget_orm.webp')) {
        return new Promise<THREE.Texture>((resolve) => {
          resolveGorgetOrm = resolve;
        }) as never;
      }
      return Promise.resolve(new THREE.Texture()) as never;
    });

    let settled = false;
    const loadPromise = loadHeroTool(MASK_SPEC, '/assets/tools', gltfLoader, texLoader).then((res) => {
      settled = true;
      return res;
    });

    // Flush microtasks: primary mask.glb + maps are already resolved, but gorget is still in flight.
    for (let i = 0; i < 6; i++) await Promise.resolve();
    expect(requestedUrls.some((u) => u.includes('mask_gorget.glb'))).toBe(true);
    expect(requestedUrls.some((u) => u.includes('mask_gorget_albedo.webp'))).toBe(true);
    expect(requestedUrls.some((u) => u.includes('mask_gorget_orm.webp'))).toBe(true);
    expect(settled).toBe(false);

    // Resolve albedo & orm; still must NOT resolve while mask_gorget.glb is pending.
    const gorgetAlbedo = new THREE.Texture();
    const gorgetOrm = new THREE.Texture();
    const albedoDisposeSpy = vi.spyOn(gorgetAlbedo, 'dispose');
    const ormDisposeSpy = vi.spyOn(gorgetOrm, 'dispose');
    resolveGorgetAlbedo(gorgetAlbedo);
    resolveGorgetOrm(gorgetOrm);
    for (let i = 0; i < 6; i++) await Promise.resolve();
    expect(settled).toBe(false);

    // Once mask_gorget.glb resolves, loadHeroTool resolves with hero_tool_mask_gold_neck already mounted.
    resolveGorgetGlb(makeFakeGltf('gorget_mesh'));
    const loaded = await loadPromise;
    expect(settled).toBe(true);

    const gorgetMesh = loaded.root.getObjectByName('hero_tool_mask_gold_neck');
    expect(gorgetMesh).toBeTruthy();
    expect((gorgetMesh as THREE.Mesh).visible).toBe(true);

    // Clean dispose frees gorget textures and geometries too.
    loaded.dispose();
    expect(albedoDisposeSpy).toHaveBeenCalledTimes(1);
    expect(ormDisposeSpy).toHaveBeenCalledTimes(1);
  });

  it('falls back cleanly to primary mask without hanging if mask_gorget.glb fails (error path only) and disposes partial sibling maps', async () => {
    vi.stubGlobal('window', {});
    vi.stubGlobal('document', {});

    const gorgetAlbedo = new THREE.Texture();
    const gorgetOrm = new THREE.Texture();
    const albedoDisposeSpy = vi.spyOn(gorgetAlbedo, 'dispose');
    const ormDisposeSpy = vi.spyOn(gorgetOrm, 'dispose');

    const gltfLoader = new GLTFLoader();
    vi.spyOn(gltfLoader, 'loadAsync').mockImplementation((url: string) => {
      if (url.includes('mask_gorget.glb')) {
        return Promise.reject(new Error('404 mask_gorget.glb')) as never;
      }
      return Promise.resolve(makeFakeGltf('hero_gold_mask_mesh')) as never;
    });

    const texLoader = new THREE.TextureLoader();
    vi.spyOn(texLoader, 'loadAsync').mockImplementation((url: string) => {
      if (url.includes('mask_gorget_albedo.webp')) return Promise.resolve(gorgetAlbedo) as never;
      if (url.includes('mask_gorget_orm.webp')) return Promise.resolve(gorgetOrm) as never;
      return Promise.resolve(new THREE.Texture()) as never;
    });

    const loaded = await loadHeroTool(MASK_SPEC, '/assets/tools', gltfLoader, texLoader);
    expect(loaded.root.getObjectByName('hero_tool_mask_gold_neck')).toBeUndefined();
    expect(albedoDisposeSpy).toHaveBeenCalledTimes(1);
    expect(ormDisposeSpy).toHaveBeenCalledTimes(1);
    loaded.dispose();
  });

  it('bounds a stalled mask_gorget.glb at 15,000 ms, falls back without hanging, and disposes late-arriving assets', async () => {
    vi.useFakeTimers();
    try {
      vi.stubGlobal('window', {});
      vi.stubGlobal('document', {});

      let resolveStalledGorget!: (v: { scene: THREE.Group }) => void;
      const gorgetAlbedo = new THREE.Texture();
      const gorgetOrm = new THREE.Texture();
      const albedoDisposeSpy = vi.spyOn(gorgetAlbedo, 'dispose');
      const ormDisposeSpy = vi.spyOn(gorgetOrm, 'dispose');

      const gltfLoader = new GLTFLoader();
      vi.spyOn(gltfLoader, 'loadAsync').mockImplementation((url: string) => {
        if (url.includes('mask_gorget.glb')) {
          return new Promise((resolve) => {
            resolveStalledGorget = resolve;
          }) as never;
        }
        return Promise.resolve(makeFakeGltf('hero_gold_mask_mesh')) as never;
      });

      const texLoader = new THREE.TextureLoader();
      vi.spyOn(texLoader, 'loadAsync').mockImplementation((url: string) => {
        if (url.includes('mask_gorget_albedo.webp')) return Promise.resolve(gorgetAlbedo) as never;
        if (url.includes('mask_gorget_orm.webp')) return Promise.resolve(gorgetOrm) as never;
        return Promise.resolve(new THREE.Texture()) as never;
      });

      let settled = false;
      const p = loadHeroTool(MASK_SPEC, '/assets/tools', gltfLoader, texLoader).then((r) => {
        settled = true;
        return r;
      });

      await vi.advanceTimersByTimeAsync(14_900);
      expect(settled).toBe(false);

      await vi.advanceTimersByTimeAsync(200);
      const loaded = await p;
      expect(settled).toBe(true);
      expect(loaded.root.getObjectByName('hero_tool_mask_gold_neck')).toBeUndefined();

      // Late arrival after timeout is disposed cleanly rather than leaked or popped in.
      const lateGltf = makeFakeGltf('late_gorget');
      const lateGeomDispose = vi.spyOn((lateGltf.scene.children[0] as THREE.Mesh).geometry, 'dispose');
      resolveStalledGorget(lateGltf);
      for (let i = 0; i < 6; i++) await Promise.resolve();
      expect(lateGeomDispose).toHaveBeenCalledTimes(1);
      expect(albedoDisposeSpy).toHaveBeenCalledTimes(1);
      expect(ormDisposeSpy).toHaveBeenCalledTimes(1);
      expect(loaded.root.getObjectByName('hero_tool_mask_gold_neck')).toBeUndefined();
      loaded.dispose();
    } finally {
      vi.useRealTimers();
    }
  });
});
