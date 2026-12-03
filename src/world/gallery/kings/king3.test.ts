import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  KING3_FILES,
  KING3_FIRES,
  KING3_LIGHT_INTENSITY,
  KING3_STONE_LIGHT_NEUTRAL,
  KING3_HEIGHT_M,
  KING3_LEAN_CONTACT,
  KING3_PART_ID,
  KING3_STAGING_BOX,
  king3FireTorchIndices,
  king3Spec,
  king3WorldMatrix,
} from './king3';

const REPO_ROOT = resolve(__dirname, '../../../..');
const PUBLIC_DIR = resolve(REPO_ROOT, 'public');
const KING1_TRIANGLES = 40676;

interface ManifestFile {
  path: string;
  kind: string;
  bytes: number;
  sha256: string;
  triangles?: number;
  partId?: string;
}

function readGlbJson(path: string): any {
  const buf = readFileSync(path);
  expect(buf.readUInt32LE(0)).toBe(0x46546c67); // 'glTF'
  const jsonLen = buf.readUInt32LE(12);
  expect(buf.readUInt32LE(16)).toBe(0x4e4f534a); // 'JSON'
  return JSON.parse(buf.subarray(20, 20 + jsonLen).toString('utf8'));
}

function pngSize(path: string): [number, number] {
  const buf = readFileSync(path);
  return [buf.readUInt32BE(16), buf.readUInt32BE(20)];
}

describe('King 3 (gallery, left 3) — files', () => {
  const manifestPath = resolve(PUBLIC_DIR, 'assets/gallery/kings/king3/manifest.json');
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as { status: string; files: ManifestFile[] };

  it('is named in work and never as a finished thing', () => {
    expect(manifest.status).toBe('in work');
  });

  it('has every file of its manifest, with the bytes and the sha256 the manifest gives', () => {
    expect(manifest.files.length).toBeGreaterThanOrEqual(4);
    for (const f of manifest.files) {
      const full = resolve(REPO_ROOT, f.path);
      expect(existsSync(full), f.path).toBe(true);
      const bytes = readFileSync(full);
      expect(bytes.length, f.path).toBe(f.bytes);
      expect(createHash('sha256').update(bytes).digest('hex'), f.path).toBe(f.sha256);
    }
  });

  it('loads only from the site\'s own folder, and every file the loader names is in the manifest', () => {
    const inManifest = new Set(manifest.files.map((f) => f.path));
    for (const url of Object.values(KING3_FILES)) {
      expect(url.startsWith('/assets/gallery/kings/king3/')).toBe(true);
      expect(inManifest.has(`public${url}`), url).toBe(true);
    }
    for (const f of KING3_FIRES) {
      expect(inManifest.has(`public/assets/gallery/kings/king3/fires_${f.id}.png`), f.id).toBe(true);
      expect(inManifest.has(`public/assets/gallery/kings/king3/fires_${f.id}.json`), f.id).toBe(true);
    }
    expect(KING3_PART_ID).toBe('gallery.gold-kings-eight-designs');
  });

  it('has a model near King 1\'s triangle count, with two UV sets, origin at the soles and 3.5 m to the crown\'s top', () => {
    const gltf = readGlbJson(resolve(PUBLIC_DIR, KING3_FILES.glb.slice(1)));
    let triangles = 0;
    const min = [Infinity, Infinity, Infinity];
    const max = [-Infinity, -Infinity, -Infinity];
    for (const mesh of gltf.meshes) {
      for (const prim of mesh.primitives) {
        expect(prim.attributes.TEXCOORD_0).toBeDefined();
        expect(prim.attributes.TEXCOORD_1).toBeDefined();
        expect(prim.attributes.NORMAL).toBeDefined();
        triangles += gltf.accessors[prim.indices].count / 3;
        const pos = gltf.accessors[prim.attributes.POSITION];
        for (let i = 0; i < 3; i++) {
          min[i] = Math.min(min[i], pos.min[i]);
          max[i] = Math.max(max[i], pos.max[i]);
        }
      }
    }
    const model = manifest.files.find((f) => f.kind === 'model');
    expect(model?.triangles).toBe(triangles);
    expect(Math.abs(triangles - KING1_TRIANGLES) / KING1_TRIANGLES).toBeLessThan(0.15);
    expect(min[1]).toBeGreaterThan(-0.01); // soles at y = 0
    expect(min[1]).toBeLessThan(0.01);
    expect(max[1]).toBeGreaterThan(KING3_HEIGHT_M - 0.02);
    expect(max[1]).toBeLessThan(KING3_HEIGHT_M + 0.02);
    expect(Math.abs((min[0] + max[0]) / 2)).toBeLessThan(0.15); // stands over his origin
  });

  it('has albedo, normal and orm at 2048 and four fire layers with their ranges', () => {
    for (const key of ['albedo', 'normal', 'orm'] as const) {
      expect(pngSize(resolve(PUBLIC_DIR, KING3_FILES[key].slice(1)))).toEqual([2048, 2048]);
    }
    for (const f of KING3_FIRES) {
      const meta = JSON.parse(readFileSync(resolve(PUBLIC_DIR, `assets/gallery/kings/king3/fires_${f.id}.json`), 'utf8'));
      expect(meta.encoding).toBe('rgbm_pow4');
      expect(meta.power).toBe(4);
      expect(meta.range).toBeGreaterThan(0);
      expect(meta.fireId).toBe(f.id);
      expect(pngSize(resolve(PUBLIC_DIR, `assets/gallery/kings/king3/fires_${f.id}.png`))).toEqual([meta.width, meta.height]);
    }
  });
});

describe('King 3 (gallery, left 3) — place', () => {
  const layout = JSON.parse(readFileSync(resolve(REPO_ROOT, 'world/layout.json'), 'utf8'));
  const area = layout.areas.find((a: { id: string }) => a.id === '7');
  const solid = area.solids.find((s: { name: string }) => s.name.startsWith('Gold king, left 3'));
  const plinth = area.solids.find((s: { name: string }) => s.name === 'Plinth, left 3');

  it('takes his slot from the layout: third plinth on the left, tilted 18 degrees', () => {
    const spec = king3Spec();
    expect([spec.x, spec.y, spec.z]).toEqual(solid.centre);
    expect(spec.tiltZDeg).toBe(solid.tilt_z_deg);
    expect(spec.tiltZDeg).toBe(18);
  });

  it('stands with his soles on the plinth\'s top, 3.5 m high, facing the aisle', () => {
    const m = king3WorldMatrix({ upright: true });
    const soles = new THREE.Vector3(0, 0, 0).applyMatrix4(m);
    const plinthTop = plinth.centre[1] + plinth.size[1] / 2;
    expect(soles.x).toBeCloseTo(-3.85, 6);
    expect(soles.y).toBeCloseTo(plinthTop, 6);
    expect(soles.y).toBeCloseTo(-2.8, 6);
    expect(soles.z).toBeCloseTo(-82.4, 6);
    const crown = new THREE.Vector3(0, KING3_HEIGHT_M, 0).applyMatrix4(m);
    expect(crown.y).toBeCloseTo(0.7, 6);
    const forward = new THREE.Vector3(0, 0, 1).transformDirection(m);
    expect(forward.x).toBeCloseTo(1, 6); // the left side's kings face +x, into the aisle
  });

  it('keeps the layout\'s own placing for the staging king: 18 degrees about his own forward axis, soles unmoved', () => {
    const m = king3WorldMatrix({ layout: true });
    const soles = new THREE.Vector3(0, 0, 0).applyMatrix4(m);
    expect(soles.toArray()).toEqual(new THREE.Vector3(0, 0, 0).applyMatrix4(king3WorldMatrix({ upright: true })).toArray());
    const up = new THREE.Vector3(0, 1, 0).transformDirection(m);
    expect(Math.acos(up.y) * (180 / Math.PI)).toBeCloseTo(18, 5);
  });

  it('leans as contact: the tilt and the offset that solve_lean.py found, behind one constant', () => {
    const solved = JSON.parse(readFileSync(resolve(REPO_ROOT, 'pipeline/blender/gallery/kings/king3/lean_contact.json'), 'utf8')) as {
      contact: { tilt_z_deg: number; offset_m: number[] };
      pillar_deepest_m: number;
      plinth_deepest_m: number;
      after: Array<{ solid: string; 'vertices_deeper_than_0.005': number; deepest_m: number }>;
    };
    expect(KING3_LEAN_CONTACT.tiltZDeg).toBe(solved.contact.tilt_z_deg);
    expect([...KING3_LEAN_CONTACT.offset]).toEqual(solved.contact.offset_m);
    // contact, never a body inside another: nothing deeper than 0.005 m, and the pillar and the plinth are touched
    for (const row of solved.after) expect(row['vertices_deeper_than_0.005']).toBe(0);
    expect(solved.pillar_deepest_m).toBeGreaterThanOrEqual(0);
    expect(solved.pillar_deepest_m).toBeLessThanOrEqual(0.005);
    expect(solved.plinth_deepest_m).toBeGreaterThanOrEqual(0);
    expect(solved.plinth_deepest_m).toBeLessThanOrEqual(0.005);
    const m = king3WorldMatrix();
    const soles = new THREE.Vector3(0, 0, 0).applyMatrix4(m);
    const [ox, oy, oz] = KING3_LEAN_CONTACT.offset;
    expect(soles.x).toBeCloseTo(-3.85 + ox, 6);
    expect(soles.y).toBeCloseTo(-2.8 + oy, 6);
    expect(soles.z).toBeCloseTo(-82.4 + oz, 6);
    const up = new THREE.Vector3(0, 1, 0).transformDirection(m);
    expect(Math.acos(up.y) * (180 / Math.PI)).toBeCloseTo(KING3_LEAN_CONTACT.tiltZDeg, 5);
    expect(Math.abs(up.x)).toBeLessThan(1e-6); // the lean runs along the hall, toward the pillar, not into the aisle
    const forward = new THREE.Vector3(0, 0, 1).transformDirection(m);
    expect(forward.x).toBeCloseTo(1, 6);
  });

  it('hides the staging king only above the plinth\'s top', () => {
    expect(KING3_STAGING_BOX.min[1]).toBeGreaterThan(0);
    expect(KING3_STAGING_BOX.max[1]).toBeGreaterThan(KING3_HEIGHT_M);
  });

  it('binds the fires of pillars 3 and 4 on both sides', () => {
    expect(king3FireTorchIndices()).toEqual([1, 2, 9, 10]);
  });

  it('binds the fire layers at 0.3 of the bay\'s strength (the lead\'s rule of Dec 3, 2026)', () => {
    expect(KING3_LIGHT_INTENSITY).toBe(0.3);
    // the constant scales the layers' light and the warm floors, before either goes into the irradiance or the indirect specular term
    const src = readFileSync(resolve(__dirname, 'king3.ts'), 'utf8');
    const scaleLm = src.indexOf('king3Lm *= ${KING3_LIGHT_INTENSITY.toFixed(3)};');
    const scaleAny = src.indexOf('king3Any *= ${KING3_LIGHT_INTENSITY.toFixed(3)};');
    const irr = src.indexOf('irradiance += king3Lm + vec3(0.055, 0.030, 0.010) * king3Any;');
    const rad = src.indexOf('radiance += king3Lm * 0.62 + vec3(0.085, 0.048, 0.016) * king3Any;');
    expect(scaleLm).toBeGreaterThan(0);
    expect(scaleAny).toBeGreaterThan(scaleLm);
    expect(irr).toBeGreaterThan(scaleAny);
    expect(rad).toBeGreaterThan(irr);
  });

  it('adds no fill of its own: the stone\'s light is not drawn toward grey (ruled to 0 by the lead, Dec 3, 2026)', () => {
    expect(KING3_STONE_LIGHT_NEUTRAL).toBe(0);
    const src = readFileSync(resolve(__dirname, 'king3.ts'), 'utf8');
    expect(src).toContain('KING3_STONE_LIGHT_NEUTRAL > 0');
    expect(src).not.toMatch(/reflectedLight\.(directSpecular|indirectSpecular)\s*=/);
    expect(src).toContain('radiance += king3Lm * 0.62 + vec3(0.085, 0.048, 0.016) * king3Any;');
  });
});
