import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  HERO_TOOL_SPECS,
  clearSharedTombKeyGlbCache,
  loadHeroTool,
} from './heroLoader';

describe('Order 495ev — carried Tomb Key grip orientation & verdigris-bronze AO fix', () => {
  afterEach(() => {
    clearSharedTombKeyGlbCache();
    vi.restoreAllMocks();
  });

  it('seats shaft inside fist with forward-pointing bit and bow clear below pinky', () => {
    const keySpec = HERO_TOOL_SPECS.find((s) => s.id === 'key');
    expect(keySpec).toBeDefined();
    // Negative Y localPosition keeps the spiked sun-rayed bow (-X -> -Y) below the pinky.
    expect(keySpec!.localPosition![1]).toBeLessThan(0);
    // localRotationZ = +PI/2 aligns the shaft along Y; localRotationY near PI points the bit forward (-Z).
    expect(keySpec!.localRotationZ).toBeCloseTo(Math.PI / 2, 5);
    expect(keySpec!.localRotationY!).toBeGreaterThan(Math.PI * 0.75);
    expect(keySpec!.localRotationY!).toBeLessThan(Math.PI * 1.4);
  });

  it('disables all-zero embedded AO multiply (aoMapIntensity === 0) while preserving shared orm aoMap', async () => {
    const albedo = new THREE.Texture();
    const normal = new THREE.Texture();
    const orm = new THREE.Texture();
    const mat = new THREE.MeshStandardMaterial({
      name: 'Mat_tomb_key_Baked',
      map: albedo,
      normalMap: normal,
      aoMap: orm,
      roughnessMap: orm,
      metalnessMap: orm,
    });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.369, 0.035, 0.153), mat);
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
    vi.spyOn(GLTFLoader.prototype, 'loadAsync').mockResolvedValueOnce(gltf);

    const keySpec = HERO_TOOL_SPECS.find((s) => s.id === 'key')!;
    const loaded = await loadHeroTool(keySpec);
    let heldMesh: THREE.Mesh | null = null;
    loaded.root.traverse((o) => {
      if (!heldMesh && o instanceof THREE.Mesh) heldMesh = o;
    });
    expect(heldMesh).toBeTruthy();
    const heldMat = heldMesh!.material as THREE.MeshStandardMaterial;
    expect(heldMat.aoMap).toBe(orm);
    expect(heldMat.aoMapIntensity).toBe(0);
    expect(heldMat.metalness).toBeLessThan(0.9);
    expect(heldMat.envMapIntensity).toBeGreaterThanOrEqual(1.2);

    loaded.dispose();
  });
});
