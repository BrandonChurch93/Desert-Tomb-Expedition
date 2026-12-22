import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { afterEach, describe, expect, it, vi } from 'vitest';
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
  it('exposes all 5 canonical prop IDs and local /assets/props/ URLs', () => {
    expect(PROPS_ASSETS_BASE_URL).toBe('/assets/props');
    expect(TOMB_PROP_IDS).toEqual([
      'brush',
      'canopic_jar',
      'urn_terracotta',
      'offering_bowl',
      'scarab_relic',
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

describe('materialCache rejection eviction (Ruling 538pc)', () => {
  afterEach(async () => {
    await disposePropsMaterialCache();
    vi.restoreAllMocks();
  });

  it('evicts a rejected texture promise so a second ask for the same id retries and succeeds', async () => {
    vi.spyOn(GLTFLoader.prototype, 'loadAsync').mockImplementation(async () => {
      const scene = new THREE.Group();
      scene.add(new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1)));
      return { scene } as unknown as Awaited<ReturnType<GLTFLoader['loadAsync']>>;
    });

    let albedoCalls = 0;
    const texSpy = vi
      .spyOn(THREE.TextureLoader.prototype, 'load')
      .mockImplementation((url, onLoad, _onProgress, onError) => {
        const tex = new THREE.Texture() as THREE.Texture<HTMLImageElement>;
        if (url === '/assets/props/brush_albedo.png' && albedoCalls === 0) {
          albedoCalls += 1;
          queueMicrotask(() => onError?.(new Error('503 refused')));
          return tex;
        }
        if (url === '/assets/props/brush_albedo.png') {
          albedoCalls += 1;
        }
        queueMicrotask(() => onLoad?.(tex));
        return tex;
      });

    // First ask: refused once (no internal retry loop in loader)
    await expect(loadTombProp('brush')).rejects.toThrow('503 refused');
    expect(albedoCalls).toBe(1);
    expect(texSpy).toHaveBeenCalledTimes(3);

    // Second ask for the same id: must re-request textures and return the good material
    const second = await loadTombProp('brush');
    expect(albedoCalls).toBe(2);
    expect(texSpy).toHaveBeenCalledTimes(6);

    let meshMaterial: THREE.Material | THREE.Material[] | null = null;
    second.group.traverse((obj) => {
      if (obj instanceof THREE.Mesh) meshMaterial = obj.material;
    });
    expect(meshMaterial).toBeInstanceOf(THREE.MeshStandardMaterial);
    const stdMat = meshMaterial as unknown as THREE.MeshStandardMaterial;
    expect(stdMat.name).toBe('tomb_prop_brush_pbr');
    expect(stdMat.map).toBeInstanceOf(THREE.Texture);
    expect(stdMat.normalMap).toBeInstanceOf(THREE.Texture);
    expect(stdMat.aoMap).toBeInstanceOf(THREE.Texture);

    // Third ask after success: reuses cached material without re-downloading textures
    const third = await loadTombProp('brush');
    expect(texSpy).toHaveBeenCalledTimes(6);
    let thirdMat: THREE.Material | THREE.Material[] | null = null;
    third.group.traverse((obj) => {
      if (obj instanceof THREE.Mesh) thirdMat = obj.material;
    });
    expect(thirdMat).toBe(stdMat);

    second.dispose();
    third.dispose();
  });
});
