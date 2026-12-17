import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import * as THREE from 'three';
import { buildCampUnit } from './index';
import {
  CAMP_ASSETS_BASE_URL,
  CAMP_UNIT_ASSET_SPECS,
  STRAIGHT_CANYON_CORRIDOR,
  attachCampNightMoonlightGrade,
  buildCampSandDunesHorizonSkirt,
  clearStraightCanyonCorridor,
  healCampCanyonApproachSandCrease,
  healCampCanyonMouthLeftCheek,
  setCampAssetNightBlend,
  type CampAssetUnit,
} from './loader';

interface CampManifestUnit {
  glb: string;
  textures: { albedo: string; normal: string; orm: string };
  triangles: number;
  drawCalls: number;
  parts: string[];
}

interface CampManifest {
  asset: string;
  version: number;
  emissive: boolean;
  textureResolution: number;
  textureDiskMB: number;
  glbDiskMB: number;
  totalTriangles: number;
  totalDrawCalls: number;
  units: Record<CampAssetUnit, CampManifestUnit>;
}

const ASSETS_DIR = resolve(__dirname, '../../../public', CAMP_ASSETS_BASE_URL.replace(/^\//, ''));

describe('camp / tomb front / entry ramp Blender asset manifest & loader contract', () => {
  it('has a valid public/assets/camp/manifest.json with all GLBs, baked PBR maps, and matte emissive=false', () => {
    const manifestFile = resolve(ASSETS_DIR, 'manifest.json');
    expect(existsSync(manifestFile)).toBe(true);

    const manifest = JSON.parse(readFileSync(manifestFile, 'utf-8')) as CampManifest;
    expect(manifest.asset).toBe('dig_camp_tomb_front_entry_ramp');
    expect(manifest.version).toBe(1);
    expect(manifest.emissive).toBe(false);
    expect(manifest.textureResolution).toBeGreaterThanOrEqual(1024);

    for (const unitKey of ['front', 'ramp'] as const) {
      const spec = CAMP_UNIT_ASSET_SPECS[unitKey];
      const unit = manifest.units[unitKey];
      expect(unit).toBeDefined();
      expect(unit.glb).toBe(spec.glb);
      expect(unit.textures.albedo).toBe(spec.albedo);
      expect(unit.textures.normal).toBe(spec.normal);
      expect(unit.textures.orm).toBe(spec.orm);
      expect(unit.triangles).toBeGreaterThan(200);
      expect(unit.triangles).toBeLessThan(120_000);
      expect(unit.drawCalls).toBeGreaterThanOrEqual(1);
      expect(unit.drawCalls).toBeLessThanOrEqual(16);

      const glbPath = resolve(ASSETS_DIR, unit.glb);
      expect(existsSync(glbPath)).toBe(true);
      expect(statSync(glbPath).size).toBeGreaterThan(2048);

      for (const texFile of [unit.textures.albedo, unit.textures.normal, unit.textures.orm]) {
        const texPath = resolve(ASSETS_DIR, texFile);
        expect(existsSync(texPath)).toBe(true);
        expect(statSync(texPath).size).toBeGreaterThan(2048);
      }
    }

    expect(manifest.totalTriangles).toBeGreaterThan(1000);
    expect(manifest.glbDiskMB).toBeLessThan(15);
    expect(manifest.textureDiskMB).toBeLessThan(25);
  });

  it('clearStraightCanyonCorridor strips indexed and non-indexed triangles crossing |x| <= 1.25 for z <= 22.0', () => {
    const geom = new THREE.BufferGeometry();
    // Triangle 0: spans across x = 0 inside z < 22 (must be removed)
    // Triangle 1: vertex inside |x| < 1.25 at z = 18 (must be removed)
    // Triangle 2: intact canyon wall face right on x = -1.25 (must remain)
    // Triangle 3: beyond corridor at x = 0, z = 25..27 (must remain)
    geom.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(
        [
          -2.0, 0.0, 15.0, 2.0, 0.0, 15.0, 0.0, 2.0, 15.0,
          0.2, 0.0, 18.0, 2.5, 0.0, 18.0, 2.5, 2.0, 18.0,
          -1.25, 0.0, 12.0, -1.25, 0.0, 20.0, -1.25, 8.0, 16.0,
          -0.5, 0.0, 25.0, 0.5, 0.0, 25.0, 0.0, 2.0, 27.0,
        ],
        3,
      ),
    );
    geom.setIndex([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
    const removedIndexed = clearStraightCanyonCorridor(geom);
    expect(removedIndexed).toBe(2);
    expect(geom.getIndex()!.count).toBe(6);
    expect(clearStraightCanyonCorridor(geom)).toBe(0);
    geom.dispose();

    const nonIdx = new THREE.BufferGeometry();
    nonIdx.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(
        [
          -0.4, 0.0, 12.0, 0.8, 0.0, 19.6, 0.0, 3.0, 16.0,
          5.0, 0.0, 16.0, 7.0, 0.0, 16.0, 6.0, 3.0, 16.0,
        ],
        3,
      ),
    );
    const removedNonIdx = clearStraightCanyonCorridor(nonIdx);
    expect(removedNonIdx).toBe(1);
    expect(nonIdx.getAttribute('position').count).toBe(3);
    expect(clearStraightCanyonCorridor(nonIdx)).toBe(0);
    nonIdx.dispose();
  });

  it('removed code-staged canyon cliffs stand-in so cliffs load solely from baked GLB asset (Rule 56)', () => {
    for (const tier of ['rough', 'film'] as const) {
      const camp = buildCampUnit({ tier });
      expect(camp.group.getObjectByName('camp_red_rock_cliffs')).toBeUndefined();
      camp.dispose();
    }
  });

  it('buildCampSandDunesHorizonSkirt bridges camp perimeter past horizon inner rim without entering tomb corridor (Ruling 538ai defect 2)', () => {
    const plane = new THREE.PlaneGeometry(60, 50, 4, 4);
    plane.rotateX(-Math.PI / 2);
    plane.translate(14, -1.1, 52);
    const mesh = new THREE.Mesh(plane);

    const skirt = buildCampSandDunesHorizonSkirt(mesh);
    expect(skirt).not.toBeNull();

    const pos = skirt!.getAttribute('position');
    const norm = skirt!.getAttribute('normal');
    expect(pos.count).toBeGreaterThan(0);
    expect(skirt!.getAttribute('uv')).toBeDefined();
    expect(skirt!.getAttribute('uv2')).toBeDefined();
    expect(skirt!.getAttribute('color')).toBeDefined();

    let maxRadius = 0;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const r = Math.hypot(x - 14, z - 50);
      if (r > maxRadius) maxRadius = r;
      // Strictly outside Tomb Front & underground tomb corridor
      expect(x >= -13.5 && x <= 13.5 && z <= 30.5).toBe(false);
      // Upward-facing (+Y) normals
      expect(norm.getY(i)).toBeGreaterThan(0);
    }
    // Overlaps desert_horizon.glb inner rim (r ~ 64..72 m)
    expect(maxRadius).toBeGreaterThanOrEqual(91.5);

    skirt!.dispose();
    plane.dispose();
  });

  it('healCampCanyonMouthLeftCheek softens +X cheek normals and deepens crevice AO without touching front cliff faces (Ruling 538ai defect 3)', () => {
    const geom = new THREE.BufferGeometry();
    // Vertex 0: left canyon-mouth cheek (+X facing, z=28.6); Vertex 1: front cliff face (+Z facing, z=29.1)
    geom.setAttribute(
      'position',
      new THREE.BufferAttribute(new Float32Array([2.7, 1.5, 28.6, 2.2, 1.5, 29.1]), 3),
    );
    geom.setAttribute(
      'normal',
      new THREE.BufferAttribute(new Float32Array([0.94, 0.02, -0.34, 0.35, 0.15, 0.92]), 3),
    );
    geom.setAttribute(
      'color',
      new THREE.BufferAttribute(new Float32Array([0.85, 0.80, 0.76, 0.78, 0.74, 0.70]), 3),
    );
    const mesh = new THREE.Mesh(geom);

    const healed = healCampCanyonMouthLeftCheek(mesh);
    expect(healed).toBe(1);

    const norm = geom.getAttribute('normal');
    const col = geom.getAttribute('color');
    // Cheek vertex normal rotated away from harsh +X sun-catch and AO deepened
    expect(norm.getX(0)).toBeLessThan(0.4);
    expect(norm.getZ(0)).toBeGreaterThan(0.8);
    expect(col.getX(0)).toBeLessThan(0.6);
    // Front cliff face vertex completely untouched
    expect(norm.getX(1)).toBeCloseTo(0.35, 5);
    expect(norm.getZ(1)).toBeCloseTo(0.92, 5);
    expect(col.getX(1)).toBeCloseTo(0.78, 5);

    geom.dispose();
  });

  it('attachCampNightMoonlightGrade defaults to 0 (daytime no-op) and updates cleanly via setCampAssetNightBlend (Rulings 538cb, 538hr)', () => {
    const cliffMat = new THREE.MeshStandardMaterial({ name: 'camp_red_rock_cliffs_baked' });
    const pebbleMat = new THREE.MeshStandardMaterial({ name: 'camp_desert_pebbles_baked' });
    const propMat = new THREE.MeshStandardMaterial({ name: 'camp_canvas_tent_baked' });
    const cliffUniform = attachCampNightMoonlightGrade(cliffMat, 'cliff');
    const pebbleUniform = attachCampNightMoonlightGrade(pebbleMat, 'pebbles');
    const propUniform = attachCampNightMoonlightGrade(propMat, 'prop');

    expect(cliffUniform.value).toBe(0);
    expect(pebbleUniform.value).toBe(0);
    expect(propUniform.value).toBe(0);
    expect(cliffMat.customProgramCacheKey()).toContain('camp-night-cliff-v2');
    expect(pebbleMat.customProgramCacheKey()).toContain('camp-night-pebbles-v2');
    expect(propMat.customProgramCacheKey()).toContain('camp-night-prop-v2');

    const cliffMesh = new THREE.Mesh(new THREE.BufferGeometry(), cliffMat);
    const pebbleMesh = new THREE.Mesh(new THREE.BufferGeometry(), pebbleMat);
    const propMesh = new THREE.Mesh(new THREE.BufferGeometry(), propMat);
    const cliffAsset = { group: new THREE.Group(), meshes: [cliffMesh], dispose: () => {} };
    const pebbleAsset = { group: new THREE.Group(), meshes: [pebbleMesh], dispose: () => {} };
    const propAsset = { group: new THREE.Group(), meshes: [propMesh], dispose: () => {} };

    setCampAssetNightBlend(cliffAsset, 1.0);
    setCampAssetNightBlend(pebbleAsset, 0.75);
    setCampAssetNightBlend(propAsset, 1.0);
    expect(cliffUniform.value).toBe(1.0);
    expect(pebbleUniform.value).toBe(0.75);
    expect(propUniform.value).toBe(1.0);

    setCampAssetNightBlend(cliffAsset, 0);
    setCampAssetNightBlend(pebbleAsset, -0.5);
    setCampAssetNightBlend(propAsset, 0);
    expect(cliffUniform.value).toBe(0);
    expect(pebbleUniform.value).toBe(0);
    expect(propUniform.value).toBe(0);

    const mockPebbleShader = {
      uniforms: {} as Record<string, { value: unknown }>,
      vertexShader: '#include <common>\n#include <begin_vertex>',
      fragmentShader: '#include <common>\n#include <tonemapping_fragment>',
    };
    pebbleMat.onBeforeCompile(mockPebbleShader as never, {} as never);
    expect(mockPebbleShader.vertexShader).toContain('vCampWorldPos');
    expect(mockPebbleShader.fragmentShader).toContain('uCampLampPos');
    expect(mockPebbleShader.fragmentShader).toContain('uCampLampRange');
    expect(mockPebbleShader.fragmentShader).toContain('lampReach');
    expect(mockPebbleShader.fragmentShader).toContain('nightPebble');

    const mockPropShader = {
      uniforms: {} as Record<string, { value: unknown }>,
      vertexShader: '#include <common>\n#include <begin_vertex>',
      fragmentShader: '#include <common>\n#include <tonemapping_fragment>',
    };
    propMat.onBeforeCompile(mockPropShader as never, {} as never);
    expect(mockPropShader.vertexShader).toContain('vCampWorldPos');
    expect(mockPropShader.fragmentShader).toContain('uCampLampPos');
    expect(mockPropShader.fragmentShader).toContain('lampReach');
    expect(mockPropShader.fragmentShader).toContain('nightProp');

    cliffMesh.geometry.dispose();
    pebbleMesh.geometry.dispose();
    propMesh.geometry.dispose();
    cliffMat.dispose();
    pebbleMat.dispose();
    propMat.dispose();
  });

  it('healCampCanyonApproachSandCrease softens the diagonal canyon-approach kink while keeping walking path flat and camp apron untouched (Ruling 538hr d08)', () => {
    const COLS = 35;
    const ROWS = 31;
    const rad = (35 * Math.PI) / 180;
    const sinA = Math.sin(rad);
    const cosA = Math.cos(rad);
    const cx = 20.362;
    const cz = 51.08;

    const positions = new Float32Array(COLS * ROWS * 3);
    const normals = new Float32Array(COLS * ROWS * 3);
    const uvs = new Float32Array(COLS * ROWS * 2);
    for (let r = 0; r < ROWS; r++) {
      const along = -27.5 + (r / (ROWS - 1)) * 55.0;
      for (let c = 0; c < COLS; c++) {
        const across = -32.0 + (c / (COLS - 1)) * 64.0;
        const x = cx + across * cosA + along * sinA;
        const z = cz - across * sinA + along * cosA;
        // Replicate the sharp C0 canyon-approach bank kink at |across| > 3.8
        const bank = along < -4 && Math.abs(across) > 3.8 ? Math.min(1.5, (Math.abs(across) - 3.8) * 0.42) : 0;
        const y = -1.2 + bank;
        const k = r * COLS + c;
        positions[k * 3] = x;
        positions[k * 3 + 1] = y;
        positions[k * 3 + 2] = z;
        normals[k * 3] = 0;
        normals[k * 3 + 1] = 1;
        normals[k * 3 + 2] = 0;
        uvs[k * 2] = c / (COLS - 1);
        uvs[k * 2 + 1] = r / (ROWS - 1);
      }
    }
    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geom.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
    geom.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    const mesh = new THREE.Mesh(geom);

    expect(healCampCanyonApproachSandCrease(mesh)).toBe(true);
    const outPos = mesh.geometry.getAttribute('position');
    expect(outPos.count).toBe(69 * 61);

    // Check walking corridor stays flat at y = -1.20 and camp apron stays untouched
    for (let k = 0; k < outPos.count; k++) {
      const x = outPos.getX(k);
      const y = outPos.getY(k);
      const z = outPos.getZ(k);
      const dx = x - cx;
      const dz = z - cz;
      const across = dx * cosA - dz * sinA;
      const along = dx * sinA + dz * cosA;
      if (Math.abs(across) <= 2.0) {
        expect(y).toBeCloseTo(-1.2, 4);
      }
      if (along >= -3.6) {
        expect(y).toBeCloseTo(-1.2, 4);
      }
    }

    // Check the steep kink at across ~ 5.65, along ~ -16.5 was smoothed downward from the hard ramp
    const sr = 12; // along = -16.5
    const sc = 40; // across = +5.65
    const smoothedY = outPos.getY(sr * 69 + sc);
    const originalRampY = -1.2 + (5.65 - 3.8) * 0.42; // -0.423
    expect(smoothedY).toBeLessThan(originalRampY - 0.1);
    expect(smoothedY).toBeGreaterThan(-1.2);

    mesh.geometry.dispose();
  });
});
