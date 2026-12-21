import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { HANDS_BUILT_ASSETS } from './assetManifest';
import {
  HERO_TOOL_SPECS,
  clearSharedTombKeyGlbCache,
  loadHeroTool,
  loadSharedTombKeyGlb,
} from './heroLoader';
import { loadAndAttachHeroMechanisms } from '../world/mechanisms/mechanismLoader';

function makeFakeTombKeyGltf(): {
  gltf: GLTF;
  albedo: THREE.Texture;
  normal: THREE.Texture;
  orm: THREE.Texture;
} {
  const albedo = new THREE.Texture();
  albedo.name = 'tomb_key_albedo';
  const normal = new THREE.Texture();
  normal.name = 'tomb_key_normal';
  const orm = new THREE.Texture();
  orm.name = 'tomb_key_orm';

  const mat = new THREE.MeshStandardMaterial({
    name: 'Mat_tomb_key_Baked',
    map: albedo,
    normalMap: normal,
    aoMap: orm,
    roughnessMap: orm,
    metalnessMap: orm,
  });
  const geom = new THREE.BoxGeometry(0.369, 0.04, 0.08);
  const mesh = new THREE.Mesh(geom, mat);
  mesh.name = 'tomb_key_mesh';
  const scene = new THREE.Group();
  scene.add(mesh);

  const gltf = {
    animations: [],
    scene,
    scenes: [scene],
    cameras: [],
    asset: {},
    parser: {} as GLTF['parser'],
    userData: {},
  };
  return { gltf, albedo, normal, orm };
}

describe('Ruling 538hk — shared single-parse tomb_key.glb across pedestal key and held key', () => {
  afterEach(() => {
    clearSharedTombKeyGlbCache();
    vi.restoreAllMocks();
  });

  it('uses embeddedMaps=true for key hero tool and removes the 3 separate 512x512 WebP manifest entries', () => {
    const keySpec = HERO_TOOL_SPECS.find((s) => s.id === 'key');
    expect(keySpec).toBeDefined();
    expect(keySpec?.embeddedMaps).toBe(true);
    expect(keySpec?.albedo).toBeUndefined();
    expect(keySpec?.normal).toBeUndefined();
    expect(keySpec?.orm).toBeUndefined();
    expect(HANDS_BUILT_ASSETS['hands.in-the-hand-key']).toEqual([
      '/assets/mechanisms/tomb_key.glb',
    ]);
  });

  it('parses tomb_key.glb exactly once when mechanismLoader and heroLoader load concurrently, sharing the 3 embedded GPU textures while isolating geometry & material wrappers', async () => {
    const { gltf: fakeKeyGltf, albedo, normal, orm } = makeFakeTombKeyGltf();
    let keyLoadCount = 0;

    const loadSpy = vi
      .spyOn(GLTFLoader.prototype, 'loadAsync')
      .mockImplementation(async (url: string) => {
        if (url.endsWith('/tomb_key.glb')) {
          keyLoadCount++;
          return fakeKeyGltf;
        }
        const dummy = new THREE.Group();
        return {
          animations: [],
          scene: dummy,
          scenes: [dummy],
          cameras: [],
          asset: {},
          parser: {} as GLTF['parser'],
          userData: {},
        };
      });

    const keyroomRoot = new THREE.Group();
    const standInKey = new THREE.Mesh(
      new THREE.BoxGeometry(0.3, 0.05, 0.05),
      new THREE.MeshStandardMaterial(),
    );
    standInKey.name = 'keyroom_bronze_key';
    keyroomRoot.add(standInKey);

    const keySpec = HERO_TOOL_SPECS.find((s) => s.id === 'key')!;
    const [mechRes, heroKeyTool] = await Promise.all([
      loadAndAttachHeroMechanisms({ keyroomRoot }),
      loadHeroTool(keySpec),
    ]);

    expect(keyLoadCount).toBe(1);
    expect(loadSpy).toHaveBeenCalledWith('/assets/mechanisms/tomb_key.glb');

    const pedestalRoot = keyroomRoot.getObjectByName('hero_tomb_key');
    expect(pedestalRoot).toBeTruthy();

    let pedestalMesh: THREE.Mesh | null = null;
    pedestalRoot!.traverse((o) => {
      if (!pedestalMesh && o instanceof THREE.Mesh) pedestalMesh = o;
    });
    let heldMesh: THREE.Mesh | null = null;
    heroKeyTool.root.traverse((o) => {
      if (!heldMesh && o instanceof THREE.Mesh) heldMesh = o;
    });

    expect(pedestalMesh).toBeTruthy();
    expect(heldMesh).toBeTruthy();

    const pedMat = pedestalMesh!.material as THREE.MeshStandardMaterial;
    const heldMat = heldMesh!.material as THREE.MeshStandardMaterial;

    // Exact same 3 THREE.Texture instances shared across both call sites (0 duplicate GPU textures).
    expect(pedMat.map).toBe(albedo);
    expect(heldMat.map).toBe(albedo);
    expect(pedMat.normalMap).toBe(normal);
    expect(heldMat.normalMap).toBe(normal);
    expect(pedMat.roughnessMap).toBe(orm);
    expect(heldMat.roughnessMap).toBe(orm);
    expect(pedMat.metalnessMap).toBe(orm);
    expect(heldMat.metalnessMap).toBe(orm);
    expect(pedMat.aoMap).toBe(orm);
    expect(heldMat.aoMap).toBe(orm);

    // Independent material wrappers and BufferGeometries so per-site mutations & dispose stay isolated.
    expect(heldMat).not.toBe(pedMat);
    expect(heldMesh!.geometry).not.toBe(pedestalMesh!.geometry);

    pedestalMesh!.geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(3), 3));
    expect(heldMesh!.geometry.getAttribute('color')).toBeUndefined();

    heroKeyTool.dispose();
    mechRes.dispose();
  });

  it('evicts failed cache entries so a subsequent loadSharedTombKeyGlb call can retry', async () => {
    const { gltf } = makeFakeTombKeyGltf();
    const loader = new GLTFLoader();
    const spy = vi
      .spyOn(loader, 'loadAsync')
      .mockRejectedValueOnce(new Error('transient network error'))
      .mockResolvedValueOnce(gltf);

    await expect(loadSharedTombKeyGlb('/assets/mechanisms/tomb_key.glb', loader)).rejects.toThrow(
      'transient network error',
    );
    const recovered = await loadSharedTombKeyGlb('/assets/mechanisms/tomb_key.glb', loader);
    expect(recovered).toBe(gltf);
    expect(spy).toHaveBeenCalledTimes(2);
  });
});
