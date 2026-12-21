import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { isPartStandIn } from '../../parts/register';
import { createSoftMoteGeometry } from '../shared/softMotes';
import { countGeometryTriangles } from './geometry';
import { buildTreasuryUnit } from './index';
import {
  attachTreasuryDustMoteCard,
  TREASURY_DUST_MOTE_CARD_GLB,
  TREASURY_DUST_MOTE_CARD_NODE,
  TREASURY_DUST_MOTE_MAP,
  TREASURY_DUST_MOTES_MESH_NAME,
  TREASURY_DUST_MOTES_PART_ID,
  TREASURY_MADE_MOTE_CORE_GAIN,
} from './dustMoteCard';
import {
  attachTreasurySconceFlames,
  TREASURY_FIRE_TRIANGLE_CEILING,
  TREASURY_SCONCE_FLAME_CORE_U,
  TREASURY_SCONCE_FLAME_OUTER_U,
  TREASURY_SCONCE_FLAME_PLUME_URL,
  TREASURY_SCONCE_FLAMES_PART_ID,
} from './sconceFlamesAsset';
import type { BlenderAssetIo } from '../pillarsTreasury/blenderAssets';

const ROOT = resolve(import.meta.dirname, '../../..');

async function parseGlbFromDisk(relPath: string): Promise<THREE.Object3D> {
  const buf = readFileSync(resolve(ROOT, 'public', relPath));
  const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
  const loader = new GLTFLoader();
  const gltf = await new Promise<{ scene: THREE.Group }>((res, rej) => {
    loader.parse(ab, '', (g) => res(g), (err) => rej(err));
  });
  return gltf.scene;
}

describe('Treasury made dust motes & sconce flames (Ruling 538mi item 2 / 538mo item 5 / 538iv item 3c)', () => {
  it('registers treasury.dust-motes and treasury.sconce-flames as built in parts/PARTS.json', () => {
    expect(isPartStandIn(TREASURY_DUST_MOTES_PART_ID)).toBe(false);
    expect(isPartStandIn(TREASURY_SCONCE_FLAMES_PART_ID)).toBe(false);
    expect(existsSync(resolve(ROOT, 'public', TREASURY_DUST_MOTE_CARD_GLB))).toBe(true);
    expect(existsSync(resolve(ROOT, 'public', TREASURY_DUST_MOTE_MAP))).toBe(true);
    expect(existsSync(resolve(ROOT, 'public', TREASURY_SCONCE_FLAME_PLUME_URL))).toBe(true);
  });

  it('loads real treasury_dust_mote_card.glb + map, matches createSoftMoteGeometry(0.0042), clears stand-in flag, and restores on dispose', async () => {
    const unit = buildTreasuryUnit({ tier: 'rough', blenderAssets: false, deferTextures: false });
    const motes = unit.group.getObjectByName(TREASURY_DUST_MOTES_MESH_NAME) as THREE.InstancedMesh;
    expect(motes).toBeInstanceOf(THREE.InstancedMesh);
    const mat = motes.material as THREE.MeshBasicMaterial;
    const origColor = mat.color.clone();

    const io: BlenderAssetIo = {
      loadGlb: async (url) => {
        if (url === TREASURY_DUST_MOTE_CARD_GLB) return parseGlbFromDisk(url);
        throw new Error(`unexpected glb: ${url}`);
      },
      loadTexture: async (url) => {
        if (url === TREASURY_DUST_MOTE_MAP) {
          const data = new Uint8Array(64 * 64 * 4);
          return new THREE.DataTexture(data, 64, 64, THREE.RGBAFormat);
        }
        throw new Error(`unexpected tex: ${url}`);
      },
    };

    const handle = await attachTreasuryDustMoteCard(motes, io, () => true);
    expect(handle).not.toBeNull();
    expect(motes.userData.partId).toBe(TREASURY_DUST_MOTES_PART_ID);
    expect(motes.userData.isStandIn).toBe(false);
    expect(motes.userData.standin).toBe(false);
    expect(countGeometryTriangles(motes.geometry)).toBe(2);
    expect(motes.geometry.getAttribute('position').count).toBe(4);

    // Dimensions match createSoftMoteGeometry(0.0042) to the millimetre
    const expected = createSoftMoteGeometry(0.0042);
    expected.computeBoundingBox();
    motes.geometry.computeBoundingBox();
    const expSize = expected.boundingBox!.getSize(new THREE.Vector3());
    const gotSize = motes.geometry.boundingBox!.getSize(new THREE.Vector3());
    expect(gotSize.x).toBeCloseTo(expSize.x, 5);
    expect(gotSize.y).toBeCloseTo(expSize.y, 5);
    expected.dispose();

    expect(mat.map).toBe(handle!.map);
    expect(handle!.map.colorSpace).toBe(THREE.NoColorSpace);
    expect(mat.customProgramCacheKey()).toBe('dte_made_mote_card_v1');
    expect(mat.color.r).toBeCloseTo(origColor.r * TREASURY_MADE_MOTE_CORE_GAIN, 4);

    handle!.dispose();
    expect(mat.map).toBeNull();
    expect(mat.color.r).toBeCloseTo(origColor.r, 4);
    expect(motes.userData.isStandIn).toBe(true);
    unit.dispose();
  });

  it('swaps both sconce flame meshes to one shared baked MeshBasicMaterial, shifts UVs, enforces 640-tri fire gate, and restores on dispose', async () => {
    const unit = buildTreasuryUnit({ tier: 'rough', blenderAssets: false, deferTextures: false });
    const core = unit.group.getObjectByName('treasury_sconce_flame_core') as THREE.Mesh;
    const outer = unit.group.getObjectByName('treasury_sconce_flame_outer') as THREE.Mesh;
    expect(core).toBeInstanceOf(THREE.Mesh);
    expect(outer).toBeInstanceOf(THREE.Mesh);

    // Ruling 538iv Item 3c gate: Treasury fire geometry <= 640 triangles
    const fireTris = countGeometryTriangles(core.geometry) + countGeometryTriangles(outer.geometry);
    expect(fireTris).toBeGreaterThan(0);
    expect(fireTris).toBeLessThanOrEqual(TREASURY_FIRE_TRIANGLE_CEILING);

    const origCoreMat = core.material;
    const origOuterMat = outer.material;

    const io: BlenderAssetIo = {
      loadGlb: async (url) => {
        throw new Error(`unexpected glb: ${url}`);
      },
      loadTexture: async (url) => {
        if (url === TREASURY_SCONCE_FLAME_PLUME_URL) {
          return new THREE.DataTexture(new Uint8Array(16 * 16 * 4), 16, 16, THREE.RGBAFormat);
        }
        throw new Error(`unexpected tex: ${url}`);
      },
    };

    const handle = await attachTreasurySconceFlames(core, outer, io, () => true);
    expect(handle).not.toBeNull();
    expect(core.material).toBe(handle!.material);
    expect(outer.material).toBe(handle!.material);
    expect(handle!.material).toBeInstanceOf(THREE.MeshBasicMaterial);
    expect(handle!.material.map).toBe(handle!.flamePlume);
    expect(core.userData.isStandIn).toBe(false);
    expect(outer.userData.isStandIn).toBe(false);
    expect(core.userData.partId).toBe(TREASURY_SCONCE_FLAMES_PART_ID);
    expect(outer.userData.partId).toBe(TREASURY_SCONCE_FLAMES_PART_ID);

    const coreUv = core.geometry.attributes.uv as THREE.BufferAttribute;
    const outerUv = outer.geometry.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < coreUv.count; i++) {
      expect(coreUv.getX(i)).toBeGreaterThanOrEqual(TREASURY_SCONCE_FLAME_CORE_U[0] - 1e-6);
      expect(coreUv.getX(i)).toBeLessThanOrEqual(TREASURY_SCONCE_FLAME_CORE_U[1] + 1e-6);
    }
    for (let i = 0; i < outerUv.count; i++) {
      expect(outerUv.getX(i)).toBeGreaterThanOrEqual(TREASURY_SCONCE_FLAME_OUTER_U[0] - 1e-6);
      expect(outerUv.getX(i)).toBeLessThanOrEqual(TREASURY_SCONCE_FLAME_OUTER_U[1] + 1e-6);
    }

    handle!.dispose();
    expect(core.material).toBe(origCoreMat);
    expect(outer.material).toBe(origOuterMat);
    expect(core.userData.isStandIn).toBe(true);
    expect(outer.userData.isStandIn).toBe(true);
    unit.dispose();
  });

  it('keeps fallback stand-ins intact when asset load fails', async () => {
    const unit = buildTreasuryUnit({ tier: 'rough', blenderAssets: false, deferTextures: false });
    const motes = unit.group.getObjectByName(TREASURY_DUST_MOTES_MESH_NAME) as THREE.InstancedMesh;
    const core = unit.group.getObjectByName('treasury_sconce_flame_core') as THREE.Mesh;
    const outer = unit.group.getObjectByName('treasury_sconce_flame_outer') as THREE.Mesh;

    const failIo: BlenderAssetIo = {
      loadGlb: async () => { throw new Error('offline'); },
      loadTexture: async () => { throw new Error('offline'); },
    };

    expect(await attachTreasuryDustMoteCard(motes, failIo, () => true)).toBeNull();
    expect(await attachTreasurySconceFlames(core, outer, failIo, () => true)).toBeNull();
    expect(motes.userData.isStandIn).toBe(true);
    expect(core.userData.isStandIn).toBe(true);
    expect(outer.userData.isStandIn).toBe(true);
    expect(TREASURY_DUST_MOTE_CARD_NODE).toBe('treasury_dust_mote_card');
    unit.dispose();
  });
});
