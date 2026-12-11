import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import showcaseConfig from '../../config/showcase.json';
import { ScorpionRig } from './scorpion';
import { makeScorpionChitin, resolveScorpionPartName, scorpionSurfaceForPart } from './scorpionLoader';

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
    expect(shader.fragmentShader).toContain('#include <roughnessmap_fragment>\nroughnessFactor = mix(0.24, 0.84, roughnessFactor);');
    expect(shader.fragmentShader).toContain('warmRim');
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

    // Every articulated body/limb mesh in ScorpionRig must resolve to an exported GLB part
    let meshCount = 0;
    rig.root.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      if (obj.userData.scorpionFx) return;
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

  it('isolates the pincer finish and reuses the body textures without changing them', () => {
    const maps = [new THREE.Texture(), new THREE.Texture(), new THREE.Texture()] as const;
    const body = makeScorpionChitin(...maps), claw = makeScorpionChitin(...maps, 'claw');
    const manifest = JSON.parse(fs.readFileSync(path.resolve('public/assets/creatures/scorpion/manifest.json'), 'utf8'));
    const clawParts = Object.keys(manifest.parts).filter(p => scorpionSurfaceForPart(p) === 'claw');
    const expected = ['upper', 'forearm', 'palm', 'movable'].flatMap(s =>
      ['L', 'R'].map(side => 'scorpion_claw_' + s + '_mesh_' + side));
    expect(clawParts.sort()).toEqual(expected.sort());
    expect(scorpionSurfaceForPart('scorpion_eyes')).toBe('body');
    expect(scorpionSurfaceForPart('scorpion_chelicera_jaw_R')).toBe('body');
    for (const k of ['map', 'normalMap', 'roughnessMap', 'aoMap'] as const) {
      expect(claw[k]).toBe(body[k]);
    }
    expect(claw.metalness).toBe(0);
    expect(claw.emissiveIntensity).toBe(0);
    expect(claw.specularIntensity).toBeLessThan(body.specularIntensity);
    expect(claw.clearcoat).toBeLessThan(body.clearcoat);
    expect(claw.customProgramCacheKey()).not.toBe(body.customProgramCacheKey());
    const shader = { fragmentShader: THREE.ShaderLib.physical.fragmentShader } as Parameters<typeof claw.onBeforeCompile>[0];
    claw.onBeforeCompile(shader, {} as THREE.WebGLRenderer);
    expect(shader.fragmentShader).toContain('smoothstep(0.22, 0.80, roughnessFactor)');
    expect(body.color.toArray()).toEqual([1.08, 1.06, 1.04]);
    expect(body.clearcoat).toBe(0.26);
    claw.dispose(); body.dispose(); maps.forEach(t => t.dispose());
  });
});
