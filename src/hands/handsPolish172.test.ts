import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { HERO_TOOL_SPECS, loadHeroTool } from './heroLoader';

describe('Merge 172 Hands Polish — carried Sun Disc gilded-bronze calibration', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('calibrates carried Sun Disc ORM/metalness/envMapIntensity and chains hammered bronze inlay shader', async () => {
    const texStub = new THREE.Texture() as THREE.Texture<HTMLImageElement>;
    vi.spyOn(THREE.TextureLoader.prototype, 'loadAsync').mockResolvedValue(texStub);

    const geom = new THREE.BoxGeometry(0.18, 0.18, 0.02);
    const mesh = new THREE.Mesh(geom, new THREE.MeshStandardMaterial());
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

    const discSpec = HERO_TOOL_SPECS.find((s) => s.id === 'disc')!;
    const loaded = await loadHeroTool(discSpec);
    let heldMesh: THREE.Mesh | null = null;
    loaded.root.traverse((o) => {
      if (!heldMesh && o instanceof THREE.Mesh) heldMesh = o;
    });
    expect(heldMesh).toBeTruthy();
    const heldMat = heldMesh!.material as THREE.MeshStandardMaterial;
    expect(heldMat.aoMapIntensity).toBeLessThanOrEqual(0.45);
    expect(heldMat.metalness).toBeLessThan(0.85);
    expect(heldMat.envMapIntensity).toBeGreaterThanOrEqual(1.3);
    expect(heldMat.customProgramCacheKey()).toBe('near_light_knee_v9+hands_disc_polish_v1');

    loaded.dispose();
  });
});
