import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  PROPS_ASSETS_BASE_URL,
  TOMB_PROP_IDS,
  disposePropsMaterialCache,
  getPropAssetUrls,
  loadAllTombProps,
  loadTombProp,
} from './loader';

const PROPS_DIR = path.resolve(process.cwd(), 'public', 'assets', 'props');
const MANIFEST_PATH = path.join(PROPS_DIR, 'manifest.json');

interface PropManifestEntry {
  id: string;
  glb: string;
  bytes: number;
  textures: {
    albedo: string;
    normal: string;
    orm: string;
    resolution: [number, number];
  };
  vertices: number;
  polygons: number;
  triangles: number;
  drawCalls: number;
  emissive: boolean;
  dimensionsM: { x: number; y: number; z: number };
}

interface PropsManifest {
  kit: string;
  method: string;
  textureResolution: number;
  emissive: boolean;
  props: Record<string, PropManifestEntry>;
}

describe('Tomb Props & Relics Kit (src/world/props/loader.ts)', () => {
  it('exposes all 6 canonical prop IDs and local /assets/props/ URLs', () => {
    expect(PROPS_ASSETS_BASE_URL).toBe('/assets/props');
    expect(TOMB_PROP_IDS).toEqual([
      'brush',
      'canopic_jar',
      'urn_terracotta',
      'offering_bowl',
      'scarab_relic',
      'camp_journal_lantern',
    ]);

    for (const id of TOMB_PROP_IDS) {
      const urls = getPropAssetUrls(id);
      expect(urls.glb).toBe(`/assets/props/${id}.glb`);
      expect(urls.albedo).toBe(`/assets/props/${id}_albedo.png`);
      expect(urls.normal).toBe(`/assets/props/${id}_normal.png`);
      expect(urls.orm).toBe(`/assets/props/${id}_orm.png`);
    }

    expect(typeof loadTombProp).toBe('function');
    expect(typeof loadAllTombProps).toBe('function');
    expect(typeof disposePropsMaterialCache).toBe('function');
  });

  it('ships valid manifest.json, GLBs, and 1024px PBR maps within all budgets', () => {
    expect(fs.existsSync(MANIFEST_PATH)).toBe(true);
    const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8')) as PropsManifest;

    expect(manifest.textureResolution).toBe(1024);
    expect(manifest.emissive).toBe(false);

    for (const id of TOMB_PROP_IDS) {
      const entry = manifest.props[id];
      expect(entry, `missing manifest entry for ${id}`).toBeDefined();
      expect(entry.triangles).toBeGreaterThan(100);
      expect(entry.triangles).toBeLessThanOrEqual(4000);
      expect(entry.drawCalls).toBe(1);
      expect(entry.emissive).toBe(false);
      expect(entry.textures.resolution).toEqual([1024, 1024]);
      expect(entry.dimensionsM.x).toBeGreaterThan(0);
      expect(entry.dimensionsM.y).toBeGreaterThan(0);
      expect(entry.dimensionsM.z).toBeGreaterThan(0);

      for (const file of [
        entry.glb,
        entry.textures.albedo,
        entry.textures.normal,
        entry.textures.orm,
      ]) {
        const fullPath = path.join(PROPS_DIR, file);
        expect(fs.existsSync(fullPath), `missing asset file ${file}`).toBe(true);
        const stat = fs.statSync(fullPath);
        expect(stat.size, `empty asset file ${file}`).toBeGreaterThan(1024);
      }
    }
  });
});
