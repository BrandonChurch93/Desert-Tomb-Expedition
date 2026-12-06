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
});
