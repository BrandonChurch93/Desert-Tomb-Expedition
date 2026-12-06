// Tests of the hall's loader: the placing file against the layout's counts, the manifest against the files,
// the sheet of baked light's rectangles, and the pure helpers of the loader.

import { createHash } from 'node:crypto';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
// @ts-expect-error pngjs ships without bundled TypeScript declarations
import { PNG } from 'pngjs';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  ARCH_STAGING_MESH_NAMES,
  BAY1_ARCH_PART_NAMES,
  hideArchitectureStaging,
  hideBay1Architecture,
} from './hideStaging';
import {
  applyArchLight,
  lightmapUv,
  placementMatrix,
  torchFlicker,
  type ArchLightFile,
  type ArchLightUniforms,
  type ArchPlacementFile,
} from './loader';
import {
  buildPlinthRubbleMesh,
  computePlinthRubblePlacements,
  GALLERY_FLOOR_Y,
  PLINTH_HALF_X,
  PLINTH_HALF_Z,
} from './rubble';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(HERE, '../../../..');
const PUBLIC_DIR = resolve(REPO_ROOT, 'public/assets/gallery/architecture');
const placement = JSON.parse(readFileSync(resolve(PUBLIC_DIR, 'placement.json'), 'utf8')) as ArchPlacementFile;

describe('gallery architecture: placings', () => {
  const count = (part: string): number => placement.placements.filter((p) => p.part === part).length;

  it('places what the layout of Area 7 counts', () => {
    expect(count('pillar')).toBe(18);
    expect(count('plinth') + count('plinth_broken')).toBe(16);
    expect(count('torch')).toBe(16);
    expect(count('wall_side')).toBe(2);
    expect(count('beam')).toBe(2);
    expect(count('floor')).toBe(1);
    expect(count('ceiling')).toBe(1);
    expect(count('end_wall')).toBe(1);
    expect(count('torch_holder')).toBeGreaterThanOrEqual(1);
  });

  it('has a model and three maps for every part it places', () => {
    for (const p of placement.placements) {
      const def = placement.parts[p.part];
      expect(def, p.part).toBeDefined();
      expect(existsSync(resolve(PUBLIC_DIR, def!.glb))).toBe(true);
      for (const kind of ['albedo', 'normal', 'orm']) {
        expect(existsSync(resolve(PUBLIC_DIR, 'maps', `${def!.mapsOf ?? p.part}_${kind}.png`)), `${p.part} ${kind}`).toBe(true);
      }
    }
  });

  it('gives every placing a rectangle of its own in the sheet of baked light', () => {
    // a sheet of cobweb has no rectangle of its own: it reads its pillar's
    const rects = placement.placements.filter((p) => !p.lightFrom).map((p) => p.lightmapRect);
    for (const p of placement.placements.filter((q) => q.lightFrom)) {
      const host = placement.placements.find((q) => q.part === p.lightFrom && q.position[0] === p.position[0] && q.position[2] === p.position[2]);
      expect(host?.lightmapRect, p.id).toEqual(p.lightmapRect);
    }
    for (const r of rects) {
      expect(r[0]).toBeGreaterThanOrEqual(0);
      expect(r[1]).toBeGreaterThanOrEqual(0);
      expect(r[0] + r[2]).toBeLessThanOrEqual(1);
      expect(r[1] + r[3]).toBeLessThanOrEqual(1);
    }
    for (let i = 0; i < rects.length; i++) {
      for (let j = i + 1; j < rects.length; j++) {
        const a = rects[i]!;
        const b = rects[j]!;
        const apart = a[0] + a[2] <= b[0] || b[0] + b[2] <= a[0] || a[1] + a[3] <= b[1] || b[1] + b[3] <= a[1];
        expect(apart, `${i} against ${j}`).toBe(true);
      }
    }
  });

  it('stays inside the rough budget of triangles', () => {
    const tris = placement.placements.reduce((n, p) => n + placement.parts[p.part]!.triangles, 0);
    expect(tris).toBeLessThan(200_000);
  });
});

describe('gallery architecture: helpers', () => {
  it('maps the second UV set into the placing rectangle, v down in the sheet', () => {
    const rect: [number, number, number, number] = [0.25, 0.5, 0.25, 0.125];
    expect(lightmapUv([0, 1], rect)).toEqual([0.25, 0.5]);
    expect(lightmapUv([1, 0], rect)).toEqual([0.5, 0.375]);
  });

  it('turns a placing about y and moves it to its place', () => {
    const m = placementMatrix({ id: 'x', part: 'pillar', position: [3.95, -3.5, -73.85], turnYDeg: 180, lightmapRect: [0, 0, 1, 1] });
    const v = new THREE.Vector3(1, 2, 0).applyMatrix4(m);
    expect(v.x).toBeCloseTo(2.95, 6);
    expect(v.y).toBeCloseTo(-1.5, 6);
    expect(v.z).toBeCloseTo(-73.85, 6);
  });

  it('flickers the same for the same time', () => {
    expect(torchFlicker(3, 2.0)).toBe(torchFlicker(3, 2.0));
    expect(Math.abs(torchFlicker(3, 2.0) - 1)).toBeLessThan(0.08);
  });

  it('patches the point lights of the material: the fixed torches give their glint only', () => {
    const uniforms: ArchLightUniforms = {
      uArchLight: { value: null },
      uArchGain: { value: 1 },
      uArchGlow: { value: 1 },
      uArchFixed: { value: new THREE.Vector3(14.5, 16, 0.1) },
      uArchEnv: { value: 0.2 },
      uArchTint: { value: new THREE.Vector3(1, 1, 1) },
    };
    const mat = new THREE.MeshStandardMaterial();
    applyArchLight(mat, uniforms);
    const shader = {
      uniforms: {} as Record<string, unknown>,
      vertexShader: THREE.ShaderLib.standard.vertexShader,
      fragmentShader: THREE.ShaderLib.standard.fragmentShader,
    };
    (mat.onBeforeCompile as unknown as (s: typeof shader) => void)(shader);
    expect(shader.fragmentShader).toContain('galleryPrevDiffuse = reflectedLight.directDiffuse;');
    expect(shader.fragmentShader).toContain('irradiance += galleryLight * uGalleryGain;');
    expect(shader.fragmentShader).toContain('galleryLight * uGalleryGlow * galleryGlowScale;');
    expect(shader.vertexShader).toContain('vGalleryLmUv');
    expect(shader.uniforms.uGalleryLight).toBe(uniforms.uArchLight);
  });

  it('hides the staging and the first bay parts without deleting them', () => {
    const meshes = [...ARCH_STAGING_MESH_NAMES, 'gallery_kings_gold', 'gallery_giant_scorpion'].map((n) => {
      const o = new THREE.Object3D();
      o.name = n;
      return o;
    });
    expect(hideArchitectureStaging(meshes).length).toBe(ARCH_STAGING_MESH_NAMES.length);
    expect(meshes.find((m) => m.name === 'gallery_kings_gold')!.visible).toBe(true);
    expect(meshes.find((m) => m.name === 'gallery_gilded_pillars')!.visible).toBe(false);
    const bay = new THREE.Group();
    for (const n of [...BAY1_ARCH_PART_NAMES, 'bay1_king_left1']) {
      const o = new THREE.Object3D();
      o.name = n;
      bay.add(o);
    }
    expect(hideBay1Architecture(bay).length).toBe(5);
    expect(bay.children.length).toBe(6);
    expect(bay.getObjectByName('bay1_king_left1')!.visible).toBe(true);
  });
});

describe('gallery architecture: files', () => {
  it('matches its manifest byte for byte', () => {
    const manifest = JSON.parse(readFileSync(resolve(PUBLIC_DIR, 'manifest.json'), 'utf8')) as {
      unit: string;
      files: Array<{ path: string; bytes: number; sha256: string }>;
    };
    expect(manifest.unit).toBe('gallery');
    expect(manifest.files.length).toBeGreaterThan(30);
    for (const entry of manifest.files) {
      const full = resolve(REPO_ROOT, entry.path);
      expect(existsSync(full), entry.path).toBe(true);
      expect(statSync(full).size).toBe(entry.bytes);
      expect(entry.bytes).toBeLessThan(10 * 1024 * 1024);
      expect(createHash('sha256').update(readFileSync(full)).digest('hex')).toBe(entry.sha256);
    }
  });

  it('stores each torch in baked light sheets (rgbm_pow4 or packed4_pow4)', () => {
    const light = JSON.parse(readFileSync(resolve(PUBLIC_DIR, 'lightmaps/lightmaps.json'), 'utf8')) as ArchLightFile;
    expect(['rgbm_pow4', 'packed4_pow4']).toContain(light.encoding);
    expect(light.power).toBe(4);
    expect(light.premultiplyAlpha).toBe(false);
    expect(light.layers.length).toBeGreaterThanOrEqual(6);
    const seen = new Set<number>();
    for (const layer of light.layers) {
      expect(existsSync(resolve(PUBLIC_DIR, 'lightmaps', layer.file))).toBe(true);
      expect(layer.range).toBeGreaterThan(0);
      expect(seen.has(layer.torchIndex)).toBe(false);
      seen.add(layer.torchIndex);
    }
    for (const lit of [0, 1, 2, 8, 9, 10]) expect(seen.has(lit)).toBe(true);
  });

  it('keeps all four packed4_pow4 channels non-saturated and non-empty in every baked light sheet', () => {
    const light = JSON.parse(readFileSync(resolve(PUBLIC_DIR, 'lightmaps/lightmaps.json'), 'utf8')) as ArchLightFile & {
      sheets?: readonly string[];
    };
    if (light.encoding !== 'packed4_pow4') return;
    const sheetNames =
      light.sheets && light.sheets.length > 0
        ? [...light.sheets]
        : [...new Set(light.layers.map((l) => l.file))];
    expect(sheetNames.length).toBeGreaterThan(0);
    for (const sheet of sheetNames) {
      const png = PNG.sync.read(readFileSync(resolve(PUBLIC_DIR, 'lightmaps', sheet)));
      const min = [255, 255, 255, 255];
      const max = [0, 0, 0, 0];
      const sum = [0, 0, 0, 0];
      const pixels = png.width * png.height;
      for (let i = 0; i < png.data.length; i += 4) {
        for (let c = 0; c < 4; c++) {
          const v = png.data[i + c]!;
          if (v < min[c]!) min[c] = v;
          if (v > max[c]!) max[c] = v;
          sum[c] = sum[c]! + v;
        }
      }
      const means = sum.map((s) => s / pixels);
      const meanSummary = means.map((m) => m.toFixed(2)).join(', ');
      for (let c = 0; c < 4; c++) {
        const label = `${sheet} channel ${c} (means=[${meanSummary}])`;
        expect(min[c], label).toBeLessThan(255);
        expect(means[c], label).toBeLessThan(250);
        expect(max[c], label).toBeGreaterThan(0);
      }
    }
  });

  it('keeps plinth bases free of scattered low-poly rubble pebbles (gallery-7)', () => {
    const placements = computePlinthRubblePlacements(placement.placements);
    expect(placements).toEqual([]);
    const mat = new THREE.MeshStandardMaterial();
    const mesh = buildPlinthRubbleMesh(placement.placements, mat);
    expect(mesh).toBeNull();
    expect(GALLERY_FLOOR_Y).toBeCloseTo(-3.5, 3);
    expect(PLINTH_HALF_X).toBeCloseTo(0.8, 3);
    expect(PLINTH_HALF_Z).toBeCloseTo(0.6, 3);
    mat.dispose();
  });
});
