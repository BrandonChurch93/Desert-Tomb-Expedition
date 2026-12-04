import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  CAMP_ASSETS_BASE_URL,
  CAMP_UNIT_ASSET_SPECS,
  type CampAssetUnit,
} from './loader';

interface CampManifestUnit {
  glb: string;
  textures: { albedo: string; normal: string; orm: string };
  triangles: number;
  drawCalls: number;
  parts: string[];
}

interface CampManifest {
  asset: string;
  version: number;
  emissive: boolean;
  textureResolution: number;
  textureDiskMB: number;
  glbDiskMB: number;
  totalTriangles: number;
  totalDrawCalls: number;
  units: Record<CampAssetUnit, CampManifestUnit>;
}

const ASSETS_DIR = resolve(__dirname, '../../../public', CAMP_ASSETS_BASE_URL.replace(/^\//, ''));

describe('camp / tomb front / entry ramp Blender asset manifest & loader contract', () => {
  it('has a valid public/assets/camp/manifest.json with all GLBs, baked PBR maps, and matte emissive=false', () => {
    const manifestFile = resolve(ASSETS_DIR, 'manifest.json');
    expect(existsSync(manifestFile)).toBe(true);

    const manifest = JSON.parse(readFileSync(manifestFile, 'utf-8')) as CampManifest;
    expect(manifest.asset).toBe('dig_camp_tomb_front_entry_ramp');
    expect(manifest.version).toBe(1);
    expect(manifest.emissive).toBe(false);
    expect(manifest.textureResolution).toBeGreaterThanOrEqual(1024);

    for (const unitKey of ['camp', 'front', 'ramp'] as const) {
      const spec = CAMP_UNIT_ASSET_SPECS[unitKey];
      const unit = manifest.units[unitKey];
      expect(unit).toBeDefined();
      expect(unit.glb).toBe(spec.glb);
      expect(unit.textures.albedo).toBe(spec.albedo);
      expect(unit.textures.normal).toBe(spec.normal);
      expect(unit.textures.orm).toBe(spec.orm);
      expect(unit.triangles).toBeGreaterThan(200);
      expect(unit.triangles).toBeLessThan(120_000);
      expect(unit.drawCalls).toBeGreaterThanOrEqual(1);
      expect(unit.drawCalls).toBeLessThanOrEqual(16);

      const glbPath = resolve(ASSETS_DIR, unit.glb);
      expect(existsSync(glbPath)).toBe(true);
      expect(statSync(glbPath).size).toBeGreaterThan(2048);

      for (const texFile of [unit.textures.albedo, unit.textures.normal, unit.textures.orm]) {
        const texPath = resolve(ASSETS_DIR, texFile);
        expect(existsSync(texPath)).toBe(true);
        expect(statSync(texPath).size).toBeGreaterThan(2048);
      }
    }

    expect(manifest.totalTriangles).toBeGreaterThan(1000);
    expect(manifest.glbDiskMB).toBeLessThan(15);
    expect(manifest.textureDiskMB).toBeLessThan(25);
  });
});
