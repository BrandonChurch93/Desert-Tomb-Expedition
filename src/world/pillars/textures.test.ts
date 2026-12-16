import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { createPillarsTextureAtlas } from './textures';
import { buildPillarsUnit } from './index';
import { PILLARS_BUILT_ASSETS } from './assetManifest';
import { isDrawnAsStandIn } from '../../parts/register';
import type { PillarsTier } from './spec';

describe('Pillars texture atlas (Ruling 505q P2A dead-work removal)', () => {
  it('allocates zero unused sandstoneFloor PBR bytes across all tiers and disposes cleanly', () => {
    const tiers: PillarsTier[] = ['rough', 'preview', 'film'];
    for (const tier of tiers) {
      const t0 = performance.now();
      const atlas = createPillarsTextureAtlas(1, tier);
      const elapsedMs = performance.now() - t0;

      expect(atlas.totalBytes).toBe(0);
      expect(elapsedMs).toBeLessThan(10);
      expect(() => atlas.dispose()).not.toThrow();
    }
  });

  it('reports live material texture bytes (sandDriftMap + cobwebMap) accurately in unit budget stats', () => {
    const unit = buildPillarsUnit({ seed: 1, tier: 'rough' });
    const stats = unit.getBudgetStats();

    // 256x256x4 (sandDriftMap) + 256x256x4 (cobwebMap) = 524,288 B = 0.500 MiB
    expect(stats.textureBytes).toBe(256 * 256 * 4 * 2);
    expect(stats.textureMb).toBe(0.5);
    expect(() => unit.dispose()).not.toThrow();
  });

  it('ships pre-baked 256x256 RGBA sand drift and cobweb maps in pillars_treasury and binds them via blenderIo (Ruling 506e P2B)', async () => {
    const assetDir = resolve(__dirname, '../../../public/assets/pillars_treasury');
    const files = ['hall_sand_drift_albedo.png', 'hall_cobweb_albedo.png'];
    for (const f of files) {
      const full = resolve(assetDir, f);
      expect(existsSync(full)).toBe(true);
      const buf = readFileSync(full);
      // PNG signature + IHDR width/height/colorType (6 = RGBA)
      expect(buf.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))).toBe(true);
      expect(buf.readUInt32BE(16)).toBe(256);
      expect(buf.readUInt32BE(20)).toBe(256);
      expect(buf[25]).toBe(6);
      expect(PILLARS_BUILT_ASSETS['pillars.oil-troughs']).toContain(`/assets/pillars_treasury/${f}`);
    }

    const loadedUrls: string[] = [];
    const mockIo = {
      loadGlb: async () => {
        throw new Error('skip glb in surface-map unit test');
      },
      loadTexture: async (url: string) => {
        loadedUrls.push(url);
        return new THREE.Texture();
      },
    };
    const unit = buildPillarsUnit({ seed: 1, tier: 'rough', blenderAssets: mockIo });
    await unit.blenderReady;

    expect(loadedUrls).toContain('/assets/pillars_treasury/hall_sand_drift_albedo.png');
    expect(loadedUrls).toContain('/assets/pillars_treasury/hall_cobweb_albedo.png');

    const sandMesh = unit.group.getObjectByName('pillars_sand_drifts') as THREE.Mesh;
    const webMesh = unit.group.getObjectByName('pillars_cobwebs') as THREE.Mesh;
    const sandMat = sandMesh.material as THREE.MeshLambertMaterial;
    const webMat = webMesh.material as THREE.MeshLambertMaterial;
    expect(sandMat.map).not.toBeNull();
    expect(sandMat.opacity).toBe(1.0);
    expect(webMat.map).not.toBeNull();
    expect(webMat.opacity).toBeCloseTo(0.68, 5);
    expect(() => unit.dispose()).not.toThrow();
  });

  it('binds baked PBR image maps onto forgedIron sconces and carvedSandstone floor debris so neither is flagged as a stand-in (Ruling 538cf)', async () => {
    const makeUvBufferGeo = (): THREE.BufferGeometry => {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 0, 1, 0], 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1], 2));
      return geo;
    };
    const loadedUrls: string[] = [];
    const mockIo = {
      loadGlb: async (url: string) => {
        const g = new THREE.Group();
        if (url.endsWith('hall_mirrors_props.glb')) {
          for (const name of ['mirror_bezel_unit', 'mirror_face_unit', 'mirror_stands_and_sconce_cups', 'iron_sconces']) {
            const m = new THREE.Mesh(makeUvBufferGeo(), new THREE.MeshStandardMaterial());
            m.name = name;
            g.add(m);
          }
          return g;
        }
        if (url.endsWith('hall_stonework.glb')) {
          const m = new THREE.Mesh(makeUvBufferGeo(), new THREE.MeshStandardMaterial());
          m.name = 'hall_stonework_mesh';
          g.add(m);
          return g;
        }
        if (url.endsWith('hall_oil_beds.glb')) {
          const m = new THREE.Mesh(makeUvBufferGeo(), new THREE.MeshStandardMaterial());
          m.name = 'floor_debris_unit';
          g.add(m);
          return g;
        }
        throw new Error(`skip ${url}`);
      },
      loadTexture: async (url: string) => {
        loadedUrls.push(url);
        const tex = new THREE.Texture({ width: 16, height: 16 } as HTMLImageElement);
        return tex;
      },
    };
    const prevDoc = (globalThis as { document?: unknown }).document;
    (globalThis as { document?: unknown }).document = prevDoc ?? {};
    const unit = buildPillarsUnit({ seed: 1, tier: 'rough', blenderAssets: mockIo });
    try {
      await unit.blenderReady;

      expect(loadedUrls).toContain('/assets/bridge_keyroom/bridge_iron_chains_albedo.webp');
      expect(loadedUrls).toContain('/assets/bridge_keyroom/bridge_iron_chains_roughness.webp');
      expect(loadedUrls).toContain('/assets/bridge_keyroom/bridge_iron_chains_bump.webp');

      const sconces = unit.group.getObjectByName('pillars_iron_sconces_baked') as THREE.Mesh;
      expect(sconces).toBeDefined();
      const ironMat = sconces.material as THREE.MeshStandardMaterial;
      expect(ironMat.map).not.toBeNull();
      expect(ironMat.roughnessMap).not.toBeNull();
      expect(ironMat.bumpMap).not.toBeNull();
      expect(isDrawnAsStandIn(sconces, 'pillars.bronze-mirrors-on-stands')).toBe(false);

      const debris = unit.group.getObjectByName('pillars_floor_debris') as THREE.InstancedMesh;
      expect(debris).toBeDefined();
      const debrisMat = debris.material as THREE.MeshStandardMaterial;
      expect(debrisMat.map).not.toBeNull();
      expect(debrisMat.roughnessMap).not.toBeNull();
      expect(debrisMat.bumpMap).not.toBeNull();
      expect(isDrawnAsStandIn(debris, 'front.sand-drifts-heaps-and-cones')).toBe(false);

      expect(() => unit.dispose()).not.toThrow();
    } finally {
      if (prevDoc === undefined) {
        delete (globalThis as { document?: unknown }).document;
      } else {
        (globalThis as { document?: unknown }).document = prevDoc;
      }
    }
  });
});
