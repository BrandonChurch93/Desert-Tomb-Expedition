import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { describe, expect, it, afterEach } from 'vitest';
import {
  detectKingsLightFlag,
  detectStandaloneHeadset,
  getKingLodSnapshot,
  isKingsLightTierActive,
  prepareLightKingGeometry,
  registerKingLod,
  setKingLodMode,
  setKingLodTier,
  setKingsLightTier,
  updateKingLods,
} from './lod';
import { IN_WORK_KINGS } from './loader';

const REPO_ROOT = path.resolve(import.meta.dirname, '../../../..');
const GALLERY_DIR = path.join(REPO_ROOT, 'public/assets/gallery');

const LIGHT_KING_FILES: ReadonlyArray<{ id: string; rel: string; placements: number }> = [
  { id: 'king1', rel: 'bay1/king_left1_light.glb', placements: 1 },
  { id: 'king2', rel: 'kings/king2/king2_light.glb', placements: 3 }, // right_2, right_6, escape_fallen_king
  { id: 'king3', rel: 'kings/king3/king3_light.glb', placements: 3 }, // left_3, left_7, right_8
  { id: 'king4', rel: 'kings/king4/king4_light.glb', placements: 2 }, // left_4, left_8
  { id: 'king5', rel: 'kings/king5/king5_light.glb', placements: 2 }, // right_4, left_6
  { id: 'king6', rel: 'kings/king6/king6_light.glb', placements: 2 }, // left_2, left_5
  { id: 'king7', rel: 'kings/king7/king7_light.glb', placements: 2 }, // right_1, right_5
  { id: 'king8', rel: 'kings/king8/king8_light.glb', placements: 2 }, // right_3, right_7
];

function readGlbTriangles(filePath: string): number {
  const buf = fs.readFileSync(filePath);
  const jsonLen = buf.readUInt32LE(12);
  const gltf = JSON.parse(buf.subarray(20, 20 + jsonLen).toString('utf8'));
  const idxAcc = gltf.accessors[gltf.meshes[0].primitives[0].indices];
  return Math.floor(idxAcc.count / 3);
}

describe('Gallery kings LIGHT tier (Ruling 513f)', () => {
  afterEach(() => {
    setKingsLightTier(null);
  });

  it('defaults to OFF on desktop browsers and ON on standalone headsets or explicit URL flags', () => {
    const desktopUa = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36';
    const questUa = 'Mozilla/5.0 (X11; Linux x86_64; Quest 3) AppleWebKit/537.36 OculusBrowser/34.0 Mobile VR Safari/537.36';

    expect(detectStandaloneHeadset(desktopUa)).toBe(false);
    expect(detectStandaloneHeadset(questUa)).toBe(true);

    expect(detectKingsLightFlag('', desktopUa)).toBe(false);
    expect(detectKingsLightFlag('?tier=film', desktopUa)).toBe(false);
    expect(detectKingsLightFlag('?tier=rough&scene=blockout&play=1', desktopUa)).toBe(false);

    expect(detectKingsLightFlag('?light=1', desktopUa)).toBe(true);
    expect(detectKingsLightFlag('?kings=light', desktopUa)).toBe(true);
    expect(detectKingsLightFlag('?tier=light', desktopUa)).toBe(true);
    expect(detectKingsLightFlag('', questUa)).toBe(true);
    expect(detectKingsLightFlag('?light=0', questUa)).toBe(false);

    setKingsLightTier(true);
    expect(isKingsLightTierActive()).toBe(true);
    setKingsLightTier(false);
    expect(isKingsLightTierActive()).toBe(false);
  });

  it('bakes KHR_mesh_quantization normalized Int16 position + node TRS into Float32, computes normals, and aliases uv -> uv1', () => {
    const geom = new THREE.BufferGeometry();
    const quantizedPos = new THREE.Int16BufferAttribute([0, 0, 0, 32767, 0, 0, 0, 32767, 0], 3, true);
    geom.setAttribute('position', quantizedPos);
    geom.setAttribute('uv', new THREE.Uint16BufferAttribute([0, 0, 65535, 0, 0, 65535], 2, true));
    geom.setIndex([0, 1, 2]);
    const mesh = new THREE.Mesh(geom);
    mesh.position.set(1, 2, -77);
    mesh.scale.set(2, 3, 4);
    const scene = new THREE.Group();
    scene.add(mesh);

    const out = prepareLightKingGeometry({ scene });
    expect(out).toBe(geom);
    expect(mesh.position.toArray()).toEqual([0, 0, 0]);
    expect(mesh.scale.toArray()).toEqual([1, 1, 1]);
    expect(geom.attributes.position.array).toBeInstanceOf(Float32Array);
    expect(geom.attributes.position.getX(1)).toBeCloseTo(3, 3);
    expect(geom.attributes.position.getY(2)).toBeCloseTo(5, 3);
    expect(geom.attributes.position.getZ(0)).toBeCloseTo(-77, 3);
    expect(geom.attributes.normal).toBeDefined();
    expect(geom.attributes.uv1).toBe(geom.attributes.uv);
    geom.dispose();
  });

  it('ships all 8 light king GLBs within <= 6,000 tris/king, <= 100,000 tris across all 17 kings, and <= 600,000 B total', () => {
    let totalBytes = 0;
    let total17Tris = 0;
    for (const item of LIGHT_KING_FILES) {
      const fullPath = path.join(GALLERY_DIR, item.rel);
      expect(fs.existsSync(fullPath)).toBe(true);
      const bytes = fs.statSync(fullPath).size;
      const tris = readGlbTriangles(fullPath);
      expect(tris).toBeGreaterThan(500);
      expect(tris).toBeLessThanOrEqual(6000);
      totalBytes += bytes;
      total17Tris += tris * item.placements;
    }
    expect(total17Tris).toBeLessThanOrEqual(100_000);
    expect(totalBytes).toBeLessThanOrEqual(600_000);
  });

  it('configures distance LOD on all 7 primary standing kings (reusing shipped lighter GLBs) and keeps full geometry inside switch distance and on film tier', () => {
    expect(IN_WORK_KINGS.length).toBe(7);
    for (const spec of IN_WORK_KINGS) {
      expect(spec.roughGlb, `${spec.id} missing roughGlb`).toBeTruthy();
      expect(spec.lodSwitchM, `${spec.id} missing lodSwitchM`).toBeDefined();
      const [toFull, toLow] = spec.lodSwitchM!;
      expect(toFull).toBeGreaterThan(0);
      expect(toLow).toBeGreaterThan(toFull);
      const glbPath = path.join(GALLERY_DIR, 'kings', spec.roughGlb!);
      expect(fs.existsSync(glbPath), `${glbPath} must exist`).toBe(true);
    }

    const fullGeom = new THREE.BoxGeometry(1, 1, 1);
    const lowGeom = new THREE.BoxGeometry(0.5, 0.5, 0.5);
    const mesh = new THREE.Mesh(fullGeom);
    const unregister = registerKingLod({
      id: 'test_king_lod',
      mesh,
      fullGeom,
      lowGeom,
      worldCenter: [0, 0, -80],
      switchToFullM: 10.0,
      switchToLowM: 11.5,
    });
    const cam = new THREE.PerspectiveCamera();
    try {
      setKingLodMode('auto');
      setKingLodTier('rough');

      // Inside switch distance -> full geometry
      cam.position.set(0, 0, -72);
      cam.updateMatrixWorld(true);
      updateKingLods(cam);
      expect(mesh.geometry).toBe(fullGeom);

      // Beyond switchToLowM -> low geometry
      cam.position.set(0, 0, -65);
      cam.updateMatrixWorld(true);
      updateKingLods(cam);
      expect(mesh.geometry).toBe(lowGeom);
      expect(getKingLodSnapshot().find((e) => e.id === 'test_king_lod')?.isLow).toBe(true);

      // Hysteresis band (between 10.0 and 11.5 m) -> stays low when approaching
      cam.position.set(0, 0, -69.2);
      cam.updateMatrixWorld(true);
      updateKingLods(cam);
      expect(mesh.geometry).toBe(lowGeom);

      // Back inside switchToFullM -> full geometry
      cam.position.set(0, 0, -70.5);
      cam.updateMatrixWorld(true);
      updateKingLods(cam);
      expect(mesh.geometry).toBe(fullGeom);

      // Film tier ALWAYS keeps full geometry even far away
      setKingLodTier('film');
      cam.position.set(0, 0, -40);
      cam.updateMatrixWorld(true);
      updateKingLods(cam);
      expect(mesh.geometry).toBe(fullGeom);
    } finally {
      setKingLodTier('rough');
      unregister();
      fullGeom.dispose();
      lowGeom.dispose();
    }
  });
});
