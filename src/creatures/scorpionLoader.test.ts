import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import showcaseConfig from '../../config/showcase.json';
import { ScorpionRig } from './scorpion';
import { resolveScorpionPartName } from './scorpionLoader';

describe('Hero Giant Scorpion Blender asset contract', () => {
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
