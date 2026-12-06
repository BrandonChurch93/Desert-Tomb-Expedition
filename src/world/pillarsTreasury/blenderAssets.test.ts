// Unit tests for the Blender-built Hall of Pillars + Side Treasury assets (public/assets/pillars_treasury/):
// the manifest matches the files as they lie, nothing glows of itself, the loader swaps the code-built meshes only
// after a clean load, and both units fall back cleanly when the files cannot be read.

import { describe, it, expect, vi } from 'vitest';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import * as THREE from 'three';
import { isPartStandIn, resolveObjectPartId } from '../../parts/register';
import layoutData from '../../../world/layout.json';
import appConfig from '../../../config/showcase.json';
import {
  attachBlenderAsset,
  defaultBlenderAssetIo,
  HALL_PILLARS_ASSET,
  PILLARS_TREASURY_BASE_URL,
  PILLARS_TREASURY_STILL_CAMERAS,
  TREASURY_ASSET,
  TREASURY_ROUGH_SHELL_TEXTURE_CAPS,
  type BlenderAssetIo,
} from './blenderAssets';
import { buildPillarsUnit } from '../pillars';
import { buildTreasuryUnit } from '../treasury';

const ASSET_DIR = resolve(__dirname, '../../../public/assets/pillars_treasury');

interface ManifestFile { file: string; bytes: number; mb: number; sha256: string; px?: number }
interface ManifestAsset {
  id: string;
  glb: ManifestFile;
  triangles: number;
  drawCalls: number;
  textures: Record<'albedo' | 'normal' | 'orm', ManifestFile>;
  textureMb: number;
  emissive: boolean;
  replaces: string[];
}
const manifest = JSON.parse(readFileSync(resolve(ASSET_DIR, 'manifest.json'), 'utf8')) as {
  emissive: boolean;
  totals: { triangles: number; drawCalls: number; glbMb: number; textureMb: number };
  assets: ManifestAsset[];
};

/** Triangles a GLB draws, read from its JSON chunk (no browser needed). */
function glbTriangles(path: string): { triangles: number; primitives: number; images: number } {
  const buf = readFileSync(path);
  expect(buf.toString('ascii', 0, 4)).toBe('glTF');
  const jsonLen = buf.readUInt32LE(12);
  const doc = JSON.parse(buf.toString('utf8', 20, 20 + jsonLen)) as {
    meshes: Array<{ primitives: Array<{ indices: number }> }>;
    accessors: Array<{ count: number }>;
    images?: unknown[];
  };
  let triangles = 0;
  let primitives = 0;
  for (const m of doc.meshes) {
    for (const p of m.primitives) {
      triangles += doc.accessors[p.indices].count / 3;
      primitives += 1;
    }
  }
  return { triangles, primitives, images: doc.images?.length ?? 0 };
}

function fakeIo(fail = false): BlenderAssetIo {
  return {
    loadGlb: async () => {
      if (fail) throw new Error('404');
      const root = new THREE.Group();
      root.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial()));
      return root;
    },
    loadTexture: async () => new THREE.Texture(),
  };
}

describe('Blender-built Hall of Pillars + Treasury assets', () => {
  it('has a manifest that matches the files as they lie, under the size limit, with nothing emissive', () => {
    const maxBytes = (appConfig as unknown as { repo?: { maxFileMb?: number } }).repo?.maxFileMb ?? 50;
    expect(manifest.emissive).toBe(false);
    expect(manifest.assets.map((a) => a.id)).toEqual([HALL_PILLARS_ASSET.id, TREASURY_ASSET.id]);
    let tris = 0;
    for (const a of manifest.assets) {
      expect(a.emissive).toBe(false);
      expect(a.drawCalls).toBe(1);
      for (const f of [a.glb, ...Object.values(a.textures)]) {
        const p = resolve(ASSET_DIR, f.file);
        expect(existsSync(p)).toBe(true);
        expect(statSync(p).size).toBe(f.bytes);
        expect(statSync(p).size).toBeLessThan(maxBytes * 1024 * 1024);
        expect(createHash('sha256').update(readFileSync(p)).digest('hex')).toBe(f.sha256);
      }
      for (const t of Object.values(a.textures)) {
        expect(t.px).toBeGreaterThanOrEqual(1024);
        expect(t.px).toBeLessThanOrEqual(2048);
      }
      const g = glbTriangles(resolve(ASSET_DIR, a.glb.file));
      expect(g.triangles).toBe(a.triangles);
      expect(g.primitives).toBe(a.drawCalls);
      expect(g.images).toBe(0); // maps ride beside the GLB, not inside it
      tris += a.triangles;
    }
    expect(manifest.totals.triangles).toBe(tris);
    expect(manifest.totals.drawCalls).toBe(2);
  });

  it('names the files and the replaced meshes the manifest names', () => {
    for (const d of [HALL_PILLARS_ASSET, TREASURY_ASSET]) {
      const a = manifest.assets.find((x) => x.id === d.id)!;
      expect(d.glb).toBe(`${PILLARS_TREASURY_BASE_URL}/${a.glb.file}`);
      expect(d.albedo).toBe(`${PILLARS_TREASURY_BASE_URL}/${a.textures.albedo.file}`);
      expect(d.normal).toBe(`${PILLARS_TREASURY_BASE_URL}/${a.textures.normal.file}`);
      expect(d.orm).toBe(`${PILLARS_TREASURY_BASE_URL}/${a.textures.orm.file}`);
      expect([...d.replaces]).toEqual(a.replaces);
    }
  });

  it('keeps the still cameras equal to world/layout.json (P04, P05)', () => {
    const areas = layoutData.areas as unknown as Array<{
      id: string;
      cameras: Array<{ picture: string; p: number[]; look_at: number[]; vfov_deg: number }>;
    }>;
    for (const [view, picture] of [['pillars.s04', 'P04'], ['treasury.s05', 'P05']] as const) {
      const spec = PILLARS_TREASURY_STILL_CAMERAS[view];
      const cam = areas.find((a) => String(a.id) === spec.areaId)!.cameras.find((c) => c.picture === picture)!;
      expect([...spec.p]).toEqual(cam.p);
      expect([...spec.lookAt]).toEqual(cam.look_at);
      expect(spec.vfovDeg).toBe(cam.vfov_deg);
    }
  });

  it('swaps the code-built meshes only after a clean load, with matte non-emissive baked PBR', async () => {
    const group = new THREE.Group();
    const old = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial());
    old.name = HALL_PILLARS_ASSET.replaces[0];
    const kept = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial());
    kept.name = 'pillars_oil_beds';
    group.add(old, kept);

    const asset = await attachBlenderAsset(group, HALL_PILLARS_ASSET, fakeIo());
    expect(asset).not.toBeNull();
    expect(old.visible).toBe(false);
    expect(kept.visible).toBe(true);
    expect(asset!.hidden).toEqual([old]);
    expect(asset!.object.parent).toBe(group);
    expect(asset!.triangles).toBe(12);
    expect(asset!.drawCalls).toBe(1);
    expect(asset!.material.emissive.getHex()).toBe(0x000000);
    expect(asset!.material.emissiveMap).toBeNull();
    expect(asset!.material.map!.flipY).toBe(false);
    expect(asset!.material.map!.colorSpace).toBe(THREE.SRGBColorSpace);
    expect(asset!.material.aoMap).toBe(asset!.material.roughnessMap);
    let flagged = 0;
    asset!.object.traverse((o) => {
      const expectedStandIn = isPartStandIn(resolveObjectPartId(o, 'blender_asset_pillars'));
      expect(o.userData.standin).toBe(expectedStandIn);
      expect(o.userData.isStandIn).toBe(expectedStandIn);
      expect(o.userData.unit).toBe('pillars');
      flagged += 1;
    });
    expect(flagged).toBeGreaterThan(0);
    asset!.dispose();
  });

  it('falls back cleanly: a failed read hides nothing and adds nothing', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const group = new THREE.Group();
    const old = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial());
    old.name = TREASURY_ASSET.replaces[0];
    group.add(old);
    expect(await attachBlenderAsset(group, TREASURY_ASSET, fakeIo(true))).toBeNull();
    expect(await attachBlenderAsset(group, TREASURY_ASSET, null)).toBeNull();
    expect(old.visible).toBe(true);
    expect(group.children).toEqual([old]);
    expect(warn).toHaveBeenCalledTimes(1);
    warn.mockRestore();
  });

  it('has no browser reads under node, so both units keep their code-built form by default', async () => {
    expect(defaultBlenderAssetIo()).toBeNull();
    const pillars = buildPillarsUnit({ seed: 404 });
    const treasury = buildTreasuryUnit({ seed: 404 });
    expect(await pillars.blenderReady).toBe(false);
    expect(await treasury.blenderReady).toBe(false);
    expect(pillars.getBlenderAsset()).toBeNull();
    expect(treasury.getBlenderAsset()).toBeNull();
    expect(pillars.group.getObjectByName('pillars_gilded_columns')!.visible).toBe(true);
    expect(treasury.group.getObjectByName('treasury_chests_wood')!.visible).toBe(true);
    pillars.dispose();
    treasury.dispose();
  });

  it('wires into both units: with reads given, the asset stands in the group and its stand-ins are hidden', async () => {
    const pillars = buildPillarsUnit({ seed: 404, blenderAssets: fakeIo() });
    const treasury = buildTreasuryUnit({ seed: 404, blenderAssets: fakeIo() });
    expect(await pillars.blenderReady).toBe(true);
    expect(await treasury.blenderReady).toBe(true);
    for (const n of HALL_PILLARS_ASSET.replaces) expect(pillars.group.getObjectByName(n)!.visible).toBe(false);
    for (const n of TREASURY_ASSET.replaces) expect(treasury.group.getObjectByName(n)!.visible).toBe(false);
    const figure = treasury.group.getObjectByName('treasury_toppled_statue')!;
    expect(figure.visible).toBe(false);
    expect(figure.userData.standin).toBe(true);
    expect(figure.userData.replacedByBlenderAsset).toBe('treasury_fallen_figure');
    expect(pillars.group.getObjectByName('blender_asset_hall_pillars')).toBeDefined();
    expect(treasury.group.getObjectByName('blender_asset_treasury')).toBeDefined();
    expect(treasury.group.getObjectByName('blender_asset_treasury_fallen_figure')).toBeDefined();
    // the moving parts and the fire stay the code-built unit's
    expect(pillars.group.getObjectByName('pillars_far_door_left_pivot')).toBeDefined();
    expect(treasury.group.getObjectByName('treasury_hero_chest_lid_pivot')).toBeDefined();
    expect(pillars.lights.length).toBe(5);
    pillars.dispose();
    treasury.dispose();
    expect(pillars.getBlenderAsset()).toBeNull();
  });

  it('keeps the code-built unit when the reads fail inside a unit build', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const pillars = buildPillarsUnit({ seed: 404, blenderAssets: fakeIo(true) });
    expect(await pillars.blenderReady).toBe(false);
    expect(pillars.group.getObjectByName('pillars_gilded_columns')!.visible).toBe(true);
    pillars.dispose();
    warn.mockRestore();
  });

  it('R8 rough-only whole-room texture remedy caps treasury rough shell + mipmaps <= 16 MB without retaining 2048 buffers or altering pillars/preview/film', async () => {
    function rgba8MipChainBytes(w: number, h: number): number {
      let bytes = 0;
      let cw = w;
      let ch = h;
      while (true) {
        bytes += cw * ch * 4;
        if (cw === 1 && ch === 1) break;
        cw = Math.max(1, cw >> 1);
        ch = Math.max(1, ch >> 1);
      }
      return bytes;
    }

    function collectActiveTextures(root: THREE.Object3D): Set<THREE.Texture> {
      const seen = new Set<THREE.Texture>();
      const slots = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'bumpMap', 'alphaMap', 'emissiveMap'] as const;
      root.traverse((obj) => {
        // Walk ancestors: skip meshes hidden by blenderAsset replacement
        let cur: THREE.Object3D | null = obj;
        while (cur) {
          if (!cur.visible) return;
          cur = cur.parent;
        }
        const mesh = obj as THREE.Mesh;
        if (!mesh.isMesh || !mesh.material) return;
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        for (const m of mats) {
          for (const slot of slots) {
            const t = (m as unknown as Record<string, unknown>)[slot];
            if (t instanceof THREE.Texture) seen.add(t);
          }
        }
      });
      return seen;
    }

    const rawSources: THREE.DataTexture[] = [];
    const disposedUrls: string[] = [];
    const io2048: BlenderAssetIo = {
      loadGlb: async () => {
        const root = new THREE.Group();
        root.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial()));
        return root;
      },
      loadTexture: async (url: string) => {
        const data = new Uint8Array(2048 * 2048 * 4);
        data[0] = 180;
        data[1] = 150;
        data[2] = 110;
        data[3] = 255;
        const tex = new THREE.DataTexture(data, 2048, 2048, THREE.RGBAFormat);
        const origDispose = tex.dispose.bind(tex);
        tex.dispose = () => {
          disposedUrls.push(url);
          origDispose();
        };
        rawSources.push(tex);
        return tex;
      },
    };

    // 1. Rough tier with R8 remedy: open chest + scorpion jewel visible (worst state)
    const rough = buildTreasuryUnit({ seed: 404, tier: 'rough', blenderAssets: io2048 });
    expect(await rough.blenderReady).toBe(true);
    rough.setChestOpen(1);
    rough.setJewelTaken(false);

    const roughShellMat = rough.getBlenderAsset()!.material;
    expect((roughShellMat.map!.image as { width: number }).width).toBe(TREASURY_ROUGH_SHELL_TEXTURE_CAPS.albedo);
    expect((roughShellMat.normalMap!.image as { width: number }).width).toBe(TREASURY_ROUGH_SHELL_TEXTURE_CAPS.normal);
    expect((roughShellMat.roughnessMap!.image as { width: number }).width).toBe(TREASURY_ROUGH_SHELL_TEXTURE_CAPS.orm);
    expect(roughShellMat.aoMap).toBe(roughShellMat.roughnessMap);
    expect(roughShellMat.metalnessMap).toBe(roughShellMat.roughnessMap);

    // Zero retained 2048x2048 source buffers on rough
    expect(rawSources.length).toBe(3);
    expect(disposedUrls.length).toBe(3);
    for (const src of rawSources) {
      expect(src.image).toBeNull();
    }

    // Measure EVERY unique active GPU texture in the visible scene (shell + fallen figure + open chest + jewel + jars + linen)
    const activeRough = collectActiveTextures(rough.group);
    let baseBytes = 0;
    let mipBytes = 0;
    for (const tex of activeRough) {
      const img = tex.image as { width: number; height: number } | null;
      expect(img).not.toBeNull();
      expect(img!.width).toBeLessThanOrEqual(1024);
      baseBytes += img!.width * img!.height * 4;
      mipBytes += rgba8MipChainBytes(img!.width, img!.height);
    }
    // Under BOTH 16.000 MiB (16,777,216 B) AND 16.000 decimal MB (16,000,000 B) including full mipmaps
    expect(mipBytes).toBeLessThanOrEqual(16 * 1000 * 1000);
    expect(mipBytes).toBeLessThanOrEqual(16 * 1024 * 1024);
    expect(baseBytes).toBeLessThan(mipBytes);

    // Verify discarding fallback textures never disposes any still-used texture, never breaks a failed shell load,
    // and survives a second load/dispose cycle and early dispose before blenderReady settles.
    const roughCheck = buildTreasuryUnit({ seed: 404, tier: 'rough', blenderAssets: io2048 });
    const disposedTextures = new Set<THREE.Texture>();
    roughCheck.group.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh || !mesh.material) return;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of mats) {
        for (const slot of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'bumpMap'] as const) {
          const t = (m as unknown as Record<string, unknown>)[slot];
          if (t instanceof THREE.Texture && !(t as unknown as { __r9Wrapped?: boolean }).__r9Wrapped) {
            (t as unknown as { __r9Wrapped?: boolean }).__r9Wrapped = true;
            const orig = t.dispose.bind(t);
            t.dispose = () => {
              disposedTextures.add(t);
              orig();
            };
          }
        }
      }
    });
    expect(await roughCheck.blenderReady).toBe(true);
    roughCheck.setChestOpen(1);
    roughCheck.setJewelTaken(false);
    const visibleAfterLoad = collectActiveTextures(roughCheck.group);
    for (const tex of visibleAfterLoad) {
      expect(disposedTextures.has(tex)).toBe(false);
    }
    // Failed shell load keeps fallback textures alive and floor/walls/ceiling visible
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const failedUnit = buildTreasuryUnit({ seed: 404, tier: 'rough', blenderAssets: fakeIo(true) });
    expect(await failedUnit.blenderReady).toBe(false);
    const floorMesh = failedUnit.group.getObjectByName('treasury_floor_limestone') as THREE.Mesh;
    expect(floorMesh.visible).toBe(true);
    expect((floorMesh.material as THREE.MeshStandardMaterial).map!.image).not.toBeNull();
    failedUnit.dispose();
    warnSpy.mockRestore();

    // Second load/dispose cycle + double dispose + early dispose before settle
    roughCheck.dispose();
    roughCheck.dispose();
    const secondLoad = buildTreasuryUnit({ seed: 404, tier: 'rough', blenderAssets: io2048 });
    expect(await secondLoad.blenderReady).toBe(true);
    expect(secondLoad.getBlenderAsset()).not.toBeNull();
    expect(secondLoad.getFallenFigureAsset()).not.toBeNull();
    secondLoad.dispose();
    const earlyDispose = buildTreasuryUnit({ seed: 404, tier: 'rough', blenderAssets: io2048 });
    earlyDispose.dispose();
    expect(await earlyDispose.blenderReady).toBe(false);
    expect(earlyDispose.getBlenderAsset()).toBeNull();
    expect(earlyDispose.getFallenFigureAsset()).toBeNull();

    // Live pickup and return still work identically
    rough.setJewelTaken(true);
    expect(rough.group.getObjectByName('treasury_gold_scorpion_jewel')!.visible).toBe(false);
    expect(rough.group.getObjectByName('treasury_gold_scorpion_jewel_inlay')!.visible).toBe(false);
    rough.setJewelTaken(false);
    expect(rough.group.getObjectByName('treasury_gold_scorpion_jewel')!.visible).toBe(true);
    expect(rough.group.getObjectByName('treasury_gold_scorpion_jewel_inlay')!.visible).toBe(true);
    rough.dispose();

    // 2. Independent controls: preview, film, roughShellRemedy:false, and Hall of Pillars stay at full 2048x2048
    for (const [label, build] of [
      ['preview', () => buildTreasuryUnit({ seed: 404, tier: 'preview', blenderAssets: io2048 })],
      ['film', () => buildTreasuryUnit({ seed: 404, tier: 'film', blenderAssets: io2048 })],
      ['rough-control-r7', () => buildTreasuryUnit({ seed: 404, tier: 'rough', roughShellRemedy: false, blenderAssets: io2048 })],
    ] as const) {
      const u = build();
      expect(await u.blenderReady).toBe(true);
      const m = u.getBlenderAsset()!.material;
      expect((m.map!.image as { width: number }).width, label).toBe(2048);
      expect((m.normalMap!.image as { width: number }).width, label).toBe(2048);
      expect((m.roughnessMap!.image as { width: number }).width, label).toBe(2048);
      u.dispose();
    }

    const pillars = buildPillarsUnit({ seed: 404, blenderAssets: io2048 });
    expect(await pillars.blenderReady).toBe(true);
    const pm = pillars.getBlenderAsset()!.material;
    expect((pm.map!.image as { width: number }).width).toBe(2048);
    expect((pm.normalMap!.image as { width: number }).width).toBe(2048);
    expect((pm.roughnessMap!.image as { width: number }).width).toBe(2048);
    pillars.dispose();
  });
});
