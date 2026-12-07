import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import showcaseConfig from '../../config/showcase.json';
import { ScorpionRig } from './scorpion';
import { makeScorpionChitin, resolveScorpionPartName } from './scorpionLoader';

describe('Hero Giant Scorpion Blender asset contract', () => {
  it('keeps the baked maps and a non-emitting, dielectric shell with bounded roughness', () => {
    const [color, normal, orm] = [new THREE.Texture(), new THREE.Texture(), new THREE.Texture()];
    const m = makeScorpionChitin(color, normal, orm);
    expect([m.map, m.normalMap, m.roughnessMap, m.aoMap]).toEqual([color, normal, orm, orm]);
    expect(m.emissive.getHex()).toBe(0);
    expect(m.emissiveIntensity).toBe(0);
    expect(m.metalness).toBe(0);
    expect(m.clearcoatRoughness).toBeGreaterThan(0.25);
    expect(m.clearcoat).toBeLessThan(0.3);
    const shader = { fragmentShader: THREE.ShaderLib.physical.fragmentShader } as Parameters<typeof m.onBeforeCompile>[0];
    m.onBeforeCompile(shader, {} as THREE.WebGLRenderer);
    expect(shader.fragmentShader).toContain('#include <roughnessmap_fragment>\nroughnessFactor = mix(0.29, 0.87, roughnessFactor);');
    expect(m.customProgramCacheKey()).not.toBe(new THREE.MeshPhysicalMaterial().customProgramCacheKey());
    m.dispose(); [color, normal, orm].forEach(t => t.dispose());
  });

  it('maps every runtime ScorpionRig mesh to a canonical part in scorpion.glb and satisfies budgets', () => {
    const rig = new ScorpionRig(showcaseConfig.seed);
    const manifestPath = path.resolve(
      process.cwd(),
      'public/assets/creatures/scorpion/manifest.json',
    );
    expect(fs.existsSync(manifestPath)).toBe(true);

    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8')) as {
      asset: string;
      glb: string;
      textures: Record<string, string>;
      textureResolution: number;
      textureDiskMB: number;
      glbDiskMB: number;
      uniqueTriangles: number;
      instancedTriangles: number;
      drawCalls: number;
      emissive: boolean;
      parts: Record<string, { triangles: number; instances: number }>;
    };

    expect(manifest.emissive).toBe(false);
    expect(manifest.instancedTriangles).toBeGreaterThan(2000);
    expect(manifest.instancedTriangles).toBeLessThanOrEqual(25000);
    expect(manifest.drawCalls).toBeLessThanOrEqual(35);
    expect(manifest.textureDiskMB).toBeLessThanOrEqual(4.0);

    // Every runtime mesh in ScorpionRig must resolve to an exported GLB part
    let meshCount = 0;
    rig.root.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      meshCount += 1;
      const partName = resolveScorpionPartName(obj.name);
      expect(partName, `Unmapped ScorpionRig mesh: ${obj.name}`).not.toBeNull();
      expect(manifest.parts[partName!], `Missing GLB part: ${partName}`).toBeDefined();
    });
    expect(meshCount).toBe(manifest.drawCalls);

    // Verify GLB and all 3 PBR texture files exist on disk
    const baseDir = path.dirname(manifestPath);
    expect(fs.existsSync(path.join(baseDir, manifest.glb))).toBe(true);
    for (const mapFile of Object.values(manifest.textures)) {
      expect(fs.existsSync(path.join(baseDir, mapFile))).toBe(true);
    }

    rig.dispose();
  });
});
