// Regression test for hero tool partId and stand-in metadata assigned by loadHeroTool().
// Keeps existing src/hands/heroLoader.test.ts untouched.

import * as THREE from 'three';
import type { GLTF, GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { describe, expect, it } from 'vitest';
import { isPartStandIn } from '../parts/register';
import { HERO_TOOL_SPECS, loadHeroTool, type HeroToolId } from './heroLoader';
import { buildPitchTorch } from './models';

const EXPECTED_PART_IDS: Record<HeroToolId, string> = {
  torch: 'hands.in-the-hand-torch',
  prybar: 'hands.in-the-hand-pry-bar',
  disc: 'hands.in-the-hand-bronze-sun-disc',
  brush: 'hands.in-the-hand-brush',
  key: 'hands.in-the-hand-key',
  mask: 'hands.in-the-hand-gold-burial-mask',
  jewel: 'hands.in-the-hand-gold-scorpion-jewel',
};

function makeStubGltfLoader(meshName: string): GLTFLoader {
  return {
    loadAsync: async () => {
      const scene = new THREE.Group();
      const geom = new THREE.BoxGeometry(0.05, 0.05, 0.05);
      const mesh = new THREE.Mesh(geom, new THREE.MeshStandardMaterial());
      mesh.name = meshName;
      scene.add(mesh);
      return { scene } as unknown as GLTF;
    },
  } as unknown as GLTFLoader;
}

function makeStubTextureLoader(): THREE.TextureLoader {
  return {
    loadAsync: async () => new THREE.Texture(),
  } as unknown as THREE.TextureLoader;
}

describe('loadHeroTool() partId and stand-in metadata', () => {
  it('assigns hands.in-the-hand-* partIds for all seven hero tools (torch, prybar, disc, brush, key, mask, jewel)', async () => {
    expect(HERO_TOOL_SPECS.map((s) => s.id)).toEqual([
      'torch',
      'prybar',
      'disc',
      'brush',
      'key',
      'mask',
      'jewel',
    ]);

    for (const spec of HERO_TOOL_SPECS) {
      const loaded = await loadHeroTool(
        spec,
        '/assets/tools',
        makeStubGltfLoader(`stub_${spec.id}_mesh`),
        makeStubTextureLoader(),
      );

      try {
        const meshes: THREE.Mesh[] = [];
        loaded.root.traverse((obj) => {
          if (obj instanceof THREE.Mesh) meshes.push(obj);
        });
        expect(meshes.length).toBe(1);

        const expectedPartId = EXPECTED_PART_IDS[spec.id];
        const expectedStandIn = isPartStandIn(expectedPartId);
        const ud = meshes[0].userData;

        expect(ud.unit).toBe('hands');
        expect(ud.toolId).toBe(spec.id);
        expect(ud.partId).toBe(expectedPartId);
        expect(ud.builtBy).toBe('blender');
        expect(ud.heroTool).toBe(true);
        expect(ud.isStandIn).toBe(expectedStandIn);
        expect(ud.standin).toBe(expectedStandIn);
      } finally {
        loaded.dispose();
      }
    }
  });

  it('builds torch_sparks as a single 8-instance InstancedMesh with normalized BufferGeometry and loaded-map slot (no SphereGeometry primitive)', () => {
    const torch = buildPitchTorch({ seed: 42 });
    try {
      const sparks = torch.root.getObjectByName('torch_sparks');
      expect(sparks).toBeTruthy();
      expect(sparks).toBeInstanceOf(THREE.InstancedMesh);
      const inst = sparks as THREE.InstancedMesh;
      expect(inst.count).toBe(8);
      expect(inst.instanceColor).toBeTruthy();
      const dots: THREE.Mesh[] = [];
      sparks!.traverse((obj) => {
        if (obj instanceof THREE.Mesh) dots.push(obj);
      });
      expect(dots.length).toBe(1);
      expect(inst.geometry.type).toBe('BufferGeometry');
      expect(inst.geometry.getAttribute('position')?.count ?? 0).toBeGreaterThan(0);
      expect(inst.geometry.getAttribute('uv')?.count ?? 0).toBeGreaterThan(0);
      const mat = inst.material as THREE.MeshBasicMaterial;
      expect(mat.map).toBeInstanceOf(THREE.Texture);
    } finally {
      torch.dispose();
    }
  });

  it('builds torch_flame_core, torch_flame_outer, and torch_smoke_plume as normalized BufferGeometry (no CylinderGeometry primitive)', () => {
    const torch = buildPitchTorch({ seed: 42 });
    try {
      for (const name of ['torch_flame_outer', 'torch_flame_core', 'torch_smoke_plume'] as const) {
        const mesh = torch.root.getObjectByName(name) as THREE.Mesh | undefined;
        expect(mesh, `${name} should exist`).toBeInstanceOf(THREE.Mesh);
        expect(mesh!.geometry.type, `${name} geometry.type`).toBe('BufferGeometry');
        expect(mesh!.geometry.getAttribute('position')?.count ?? 0).toBeGreaterThan(0);
        expect(mesh!.geometry.getAttribute('uv')?.count ?? 0).toBeGreaterThan(0);
      }
    } finally {
      torch.dispose();
    }
  });
});
