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
    expect(heldMat.customProgramCacheKey()).toBe('near_light_knee_v9+hands_disc_polish_v2');

    loaded.dispose();
  });

  it('chains Merge 173+174 torch & prybar leather-wrap grain, bevel edge catch, and tomb key bronze sheen', async () => {
    const texStub = new THREE.Texture() as THREE.Texture<HTMLImageElement>;
    vi.spyOn(THREE.TextureLoader.prototype, 'loadAsync').mockResolvedValue(texStub);

    for (const id of ['torch', 'prybar'] as const) {
      const geom = new THREE.BoxGeometry(0.04, 0.32, 0.04);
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
      vi.spyOn(GLTFLoader.prototype, 'loadAsync').mockResolvedValue(gltf);

      const spec = HERO_TOOL_SPECS.find((s) => s.id === id)!;
      const loaded = await loadHeroTool(spec);
      let heldMesh: THREE.Mesh | null = null;
      loaded.root.traverse((o) => {
        if (!heldMesh && o instanceof THREE.Mesh) heldMesh = o;
      });
      expect(heldMesh).toBeTruthy();
      const heldMat = heldMesh!.material as THREE.MeshPhysicalMaterial;
      expect(heldMat.customProgramCacheKey()).toBe('near_light_knee_v9+hands_tool_polish_v6');

      const shader = {
        uniforms: {},
        vertexShader: '#include <common>\n#include <begin_vertex>',
        fragmentShader: '#include <common>\n#include <metalnessmap_fragment>\n#include <emissivemap_fragment>',
      };
      heldMat.onBeforeCompile(shader as unknown as THREE.WebGLProgramParametersWithUniforms, {} as THREE.WebGLRenderer);
      expect(shader.fragmentShader).toContain('_htLeatherWrap');
      expect(shader.fragmentShader).toContain('_htStitch');
      expect(shader.fragmentShader).toContain('_htSpecGlint');
      expect(shader.fragmentShader).toContain('_htBevelEdge');
      expect(shader.fragmentShader).toContain('uTorchBurning');

      loaded.dispose();
    }
  });
});
