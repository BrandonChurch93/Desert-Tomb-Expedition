import { createHash } from 'node:crypto';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  applyKing7Lightmaps,
  hideKing7CodeStaging,
  inKing7StagingBox,
  KING7_BASE_URL,
  KING7_FILES,
  KING7_PLACE,
  KING7_LIGHT_KEY,
  KING7_LIGHT_LAYERS,
  KING7_STAGING_BOX,
} from './king7';

const REPO_ROOT = resolve(__dirname, '../../../..');
const DIR = resolve(REPO_ROOT, 'public/assets/gallery/kings/king7');
const KING1_TRIANGLES = 37152;

interface ManifestFile {
  path: string;
  kind: string;
  bytes: number;
  sha256: string;
  triangles?: number;
  size?: [number, number];
}

function readGlb(path: string): { json: any; bin: Buffer } {
  const buf = readFileSync(path);
  expect(buf.readUInt32LE(0)).toBe(0x46546c67); // 'glTF'
  const jsonLen = buf.readUInt32LE(12);
  const json = JSON.parse(buf.subarray(20, 20 + jsonLen).toString('utf8'));
  const binStart = 20 + jsonLen + 8;
  return { json, bin: buf.subarray(binStart) };
}

describe('King 7 (gallery, right 1), in work: files', () => {
  const manifest = JSON.parse(readFileSync(resolve(DIR, 'manifest.json'), 'utf8'));
  const files: ManifestFile[] = manifest.files;

  it('names the model, its three maps and its two light layers, each with its bytes and sha256 as they lie on disk', () => {
    const kinds = files.map((x) => x.kind).sort();
    expect(kinds).toEqual(['lightmap', 'lightmap', 'lightmap_meta', 'lightmap_meta', 'map.albedo', 'map.normal', 'map.orm', 'model']);
    for (const file of files) {
      const p = resolve(REPO_ROOT, file.path);
      expect(existsSync(p)).toBe(true);
      expect(statSync(p).size).toBe(file.bytes);
      expect(createHash('sha256').update(readFileSync(p)).digest('hex')).toBe(file.sha256);
      expect(file.bytes).toBeLessThan(50 * 1024 * 1024);
    }
  });

  it('is loaded from the paths the manifest names', () => {
    const names = files.map((x) => x.path.split('/').pop());
    for (const n of [KING7_FILES.glb, KING7_FILES.albedo, KING7_FILES.normal, KING7_FILES.orm]) expect(names).toContain(n);
    for (const file of files) expect(file.path.startsWith(`public${KING7_BASE_URL}/`)).toBe(true);
  });

  it('has maps of 2048 by 2048', () => {
    for (const file of files.filter((x) => x.kind.startsWith('map.'))) {
      const png = readFileSync(resolve(REPO_ROOT, file.path));
      expect(png.readUInt32BE(16)).toBe(2048);
      expect(png.readUInt32BE(20)).toBe(2048);
    }
  });

  it('never says more of the figure than that it is in work', () => {
    expect(manifest.state).toBe('in work');
  });
});

describe('King 7 (gallery, right 1), in work: the model at its place', () => {
  const layout = JSON.parse(readFileSync(resolve(REPO_ROOT, 'world/layout.json'), 'utf8'));
  const area = layout.areas.find((a: any) => String(a.id) === '7');
  const solid = area.solids.find((s: any) => s.name === KING7_PLACE.solid);
  const plinth = area.solids.find((s: any) => s.name === KING7_PLACE.plinth);
  const { json, bin } = readGlb(resolve(DIR, KING7_FILES.glb));
  const prims = json.meshes.flatMap((m: any) => m.primitives);

  it('keeps the numbers of world/layout.json', () => {
    expect(solid.centre).toEqual([...KING7_PLACE.centre]);
    expect(solid.size).toEqual([...KING7_PLACE.size]);
    expect(plinth.centre[1] + plinth.size[1] / 2).toBeCloseTo(KING7_PLACE.solesY, 6);
    expect(KING7_PLACE.solesY + KING7_PLACE.size[1]).toBeCloseTo(KING7_PLACE.crownTopY, 6);
  });

  it('carries UVMap and a second UV set for baked light, with normals and tangents', () => {
    for (const p of prims) {
      for (const key of ['POSITION', 'NORMAL', 'TANGENT', 'TEXCOORD_0', 'TEXCOORD_1']) expect(p.attributes[key]).toBeTypeOf('number');
      expect(p.attributes.TEXCOORD_2).toBeUndefined();
    }
  });

  it('has a triangle count near King 1', () => {
    const tris = prims.reduce((n: number, p: any) => n + json.accessors[p.indices].count / 3, 0);
    expect(tris).toBe(files().triangles);
    expect(tris).toBeGreaterThan(KING1_TRIANGLES * 0.8);
    expect(tris).toBeLessThan(KING1_TRIANGLES * 1.2);
  });

  function files(): ManifestFile {
    const manifest = JSON.parse(readFileSync(resolve(DIR, 'manifest.json'), 'utf8'));
    return manifest.files.find((x: ManifestFile) => x.kind === 'model');
  }

  function positions(): Float32Array {
    const out: number[] = [];
    for (const p of prims) {
      const acc = json.accessors[p.attributes.POSITION];
      const view = json.bufferViews[acc.bufferView];
      const stride = view.byteStride ?? 12;
      const start = (view.byteOffset ?? 0) + (acc.byteOffset ?? 0);
      for (let i = 0; i < acc.count; i++) {
        for (let c = 0; c < 3; c++) out.push(bin.readFloatLE(start + i * stride + c * 4));
      }
    }
    return new Float32Array(out);
  }

  it('stands with its soles on the plinth top at y = -2.80 and is 3.5 m to the crown top', () => {
    const pos = positions();
    let minY = Infinity;
    let maxY = -Infinity;
    for (let i = 1; i < pos.length; i += 3) {
      minY = Math.min(minY, pos[i]!);
      maxY = Math.max(maxY, pos[i]!);
    }
    expect(Math.abs(minY - KING7_PLACE.solesY)).toBeLessThan(0.005);
    expect(Math.abs(maxY - KING7_PLACE.crownTopY)).toBeLessThan(0.01);
    expect(Math.abs(maxY - minY - KING7_PLACE.size[1])).toBeLessThan(0.01);
  });

  it('stands over its solid and faces the aisle (-X)', () => {
    const pos = positions();
    const [cx, , cz] = KING7_PLACE.centre;
    let minX = Infinity;
    let maxX = -Infinity;
    let minZ = Infinity;
    let maxZ = -Infinity;
    let frontReach = 0; // how far the crossed arms and blades reach toward the aisle
    let backReach = 0;
    const armLo = KING7_PLACE.solesY + 0.58 * KING7_PLACE.size[1];
    const armHi = KING7_PLACE.solesY + 0.70 * KING7_PLACE.size[1];
    for (let i = 0; i < pos.length; i += 3) {
      const x = pos[i]!;
      const y = pos[i + 1]!;
      const z = pos[i + 2]!;
      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x);
      minZ = Math.min(minZ, z);
      maxZ = Math.max(maxZ, z);
      if (y > armLo && y < armHi) {
        frontReach = Math.max(frontReach, cx - x);
        backReach = Math.max(backReach, x - cx);
      }
    }
    // across the hall (z) the figure is centred on its solid; its width is the sheet's, a little over the solid's 1.0
    expect(Math.abs((minZ + maxZ) / 2 - cz)).toBeLessThan(0.05);
    expect(maxZ - minZ).toBeLessThan(1.15);
    // it stays on its plinth and clear of the wall behind it
    expect(minX).toBeGreaterThan(plinth.centre[0] - plinth.size[0] / 2);
    expect(maxX).toBeLessThan(plinth.centre[0] + plinth.size[0] / 2);
    // the fists and the blades lie on the aisle's side of the body
    expect(frontReach).toBeGreaterThan(backReach);
    expect(KING7_PLACE.faces).toEqual([-1, 0, 0]);
  });
});

describe('King 7 (gallery, right 1), in work: the staging figure is hidden, not deleted', () => {
  it('covers the staging solid and leaves the plinth and the other kings alone', () => {
    const [cx, cy, cz] = KING7_PLACE.centre;
    const [sx, sy, sz] = KING7_PLACE.size;
    for (const dx of [-0.5, 0.5]) for (const dy of [-0.498, 0.5]) for (const dz of [-0.5, 0.5]) {
      expect(inKing7StagingBox(cx + dx * sx, cy + dy * sy, cz + dz * sz)).toBe(true);
    }
    expect(inKing7StagingBox(3.45, -2.81, -75.4)).toBe(false); // the plinth's top face
    expect(inKing7StagingBox(-3.85, -1.05, -75.4)).toBe(false); // King 1, across the aisle
    expect(inKing7StagingBox(3.85, -1.05, -78.9)).toBe(false); // the next king on this side
    expect(KING7_STAGING_BOX.max[0]).toBeLessThan(4.4); // short of the right wall's face
  });

  it('patches the staging kings\' materials only, and keeps mesh and flags', () => {
    const goldMat = new THREE.MeshStandardMaterial();
    const wallMat = new THREE.MeshStandardMaterial();
    const kings = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), goldMat);
    kings.name = 'gallery_kings_gold';
    kings.userData = { standin: false, kind: 'statue' };
    const wall = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), wallMat);
    wall.name = 'gallery_wall_right';
    const before = wallMat.customProgramCacheKey();
    expect(hideKing7CodeStaging([kings, wall])).toBe(1);
    expect(goldMat.customProgramCacheKey()).toContain('hide_king7');
    expect(wallMat.customProgramCacheKey()).toBe(before);
    expect(kings.visible).toBe(true);
    expect(kings.userData).toEqual({ standin: false, kind: 'statue' });
    const shader = {
      vertexShader: '#include <common>\n#include <worldpos_vertex>',
      fragmentShader: '#include <common>\n#include <clipping_planes_fragment>',
    } as unknown as THREE.WebGLProgramParametersWithUniforms;
    goldMat.onBeforeCompile(shader, undefined as unknown as THREE.WebGLRenderer);
    expect(shader.fragmentShader).toContain('discard');
    expect(shader.vertexShader).toContain('vKing7ClipWorldPos');
  });
});

describe('King 7, in work: the baked fire light', () => {
  const manifest = JSON.parse(readFileSync(resolve(DIR, 'manifest.json'), 'utf8')) as { files: ManifestFile[] };

  // Round 9: since the landing (main, fa1d941) the hall's one loader, src/world/gallery/kings/loader.ts, loads this king and binds
  // his two fire layers the hall's one way. king7.ts is no longer wired into the gallery; its own binding is kept and tested as it stands.
  it('is loaded and lit by the landing loader; the binding of king7.ts stays as it was, not wired in', () => {
    const landing = readFileSync(resolve(REPO_ROOT, 'src/world/gallery/kings/loader.ts'), 'utf8');
    for (const f of ['king7/king7.glb', 'king7/king7_albedo.png', 'king7/king7_normal.png', 'king7/king7_orm.png',
      'king7/king7_fires_left2.png', 'king7/king7_fires_right2.png']) expect(landing).toContain(f);
    const index = readFileSync(resolve(REPO_ROOT, 'src/world/gallery/index.ts'), 'utf8');
    expect(index).not.toContain('kings/king7');
    const mat = new THREE.MeshStandardMaterial();
    applyKing7Lightmaps(mat, {
      uKing7LmA: { value: null },
      uKing7LmB: { value: null },
      uKing7Range: { value: new THREE.Vector2(1, 1) },
      uKing7Lit: { value: new THREE.Vector2(1, 1) },
    });
    expect(mat.customProgramCacheKey()).toBe(KING7_LIGHT_KEY);
    const shader = {
      uniforms: {},
      vertexShader: '#include <common>\n#include <uv_vertex>',
      fragmentShader: '#include <common>\n#include <lights_fragment_maps>',
    } as unknown as THREE.WebGLProgramParametersWithUniforms;
    mat.onBeforeCompile(shader, undefined as unknown as THREE.WebGLRenderer);
    expect(shader.fragmentShader).toContain('radiance += k7Linear * 0.62 + vec3(0.085, 0.048, 0.016)');
    expect(shader.fragmentShader).toContain('irradiance += k7Linear + vec3(0.055, 0.030, 0.010)');
    expect(shader.vertexShader).toContain('vKing7LmUv = uv1');
    expect(mat.envMap).toBeNull();
  });

  it('has one layer a fire, for the two nearest lit torches, as the layout places them', () => {
    const layout = JSON.parse(readFileSync(resolve(REPO_ROOT, 'world/layout.json'), 'utf8'));
    const areas = (Array.isArray(layout) ? layout : layout.areas) as any[];
    const area = areas.find((a) => Array.isArray(a.fires) && a.fires.length === 16);
    expect(KING7_LIGHT_LAYERS.map((l) => l.torchIndex)).toEqual([8, 0]);
    for (const layer of KING7_LIGHT_LAYERS) {
      const meta = JSON.parse(readFileSync(resolve(DIR, layer.meta), 'utf8'));
      expect(meta.encoding).toBe('rgbm_pow4');
      expect(meta.fireIndex).toBe(layer.torchIndex);
      expect(meta.firePosition).toEqual(area.fires[layer.torchIndex].p);
      expect(meta.range).toBeGreaterThan(0);
      expect(meta.stats.bytes_exact).toBe(true);
      const entry = manifest.files.find((f) => f.path.endsWith(layer.png));
      expect(entry).toBeDefined();
      const buf = readFileSync(resolve(DIR, layer.png));
      expect(entry!.bytes).toBe(buf.length);
      expect(entry!.sha256).toBe(createHash('sha256').update(buf).digest('hex'));
    }
  });
});
