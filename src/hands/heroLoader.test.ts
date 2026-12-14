// Focused unit tests for the Blender-built Hero Interactive Tools manifests & loader
// (torch, prybar, disc under public/assets/tools/).

import { existsSync, readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  HERO_BURIAL_MASK_BASE_URL,
  HERO_MECHANISMS_BASE_URL,
  HERO_PROPS_BASE_URL,
  HERO_TOOLS_BASE_URL,
  HERO_TOOL_SPECS,
  upgradeBlockoutToolsInBrowser,
  upgradeToolRootWithHero,
  type HeroToolManifest,
  type LoadedHeroTool,
} from './heroLoader';
import {
  buildBronzeKey,
  buildExplorerBrush,
  buildGoldMask,
  buildPitchTorch,
  buildPryBar,
  buildSunDisc,
} from './models';

const PUBLIC_TOOLS_DIR = resolve(process.cwd(), 'public/assets/tools');
const PUBLIC_PROPS_DIR = resolve(process.cwd(), 'public/assets/props');
const PUBLIC_MECHANISMS_DIR = resolve(process.cwd(), 'public/assets/mechanisms');
const PUBLIC_BURIAL_MASK_DIR = resolve(process.cwd(), 'public/assets/burial/mask');

describe('src/hands/heroLoader.ts — Hero Interactive Tools manifests & browser upgrade', () => {
  it('defines specs for torch, prybar, disc, brush, key, mask, and jewel with valid on-disk GLBs, PBR maps, and manifests', () => {
    expect(HERO_TOOLS_BASE_URL).toBe('/assets/tools');
    expect(HERO_PROPS_BASE_URL).toBe('/assets/props');
    expect(HERO_MECHANISMS_BASE_URL).toBe('/assets/mechanisms');
    expect(HERO_BURIAL_MASK_BASE_URL).toBe('/assets/burial/mask');
    expect(HERO_TOOL_SPECS.map((s) => s.id)).toEqual([
      'torch',
      'prybar',
      'disc',
      'brush',
      'key',
      'mask',
      'jewel',
    ]);

    for (const spec of HERO_TOOL_SPECS) {
      const baseDir =
        spec.baseUrl === HERO_PROPS_BASE_URL
          ? PUBLIC_PROPS_DIR
          : spec.baseUrl === HERO_MECHANISMS_BASE_URL
            ? PUBLIC_MECHANISMS_DIR
            : spec.baseUrl === HERO_BURIAL_MASK_BASE_URL
              ? PUBLIC_BURIAL_MASK_DIR
              : PUBLIC_TOOLS_DIR;
      const glbPath = resolve(baseDir, spec.glb);
      const manifestPath = resolve(baseDir, spec.manifest);
      const pathsToCheck = [glbPath, manifestPath];
      if (!spec.embeddedMaps) {
        pathsToCheck.push(
          resolve(baseDir, spec.albedo!),
          resolve(baseDir, spec.normal!),
          resolve(baseDir, spec.orm!),
        );
      }

      for (const p of pathsToCheck) {
        expect(existsSync(p), `Missing hero tool artifact: ${p}`).toBe(true);
        expect(statSync(p).size, `Empty hero tool artifact: ${p}`).toBeGreaterThan(0);
      }

      if (spec.id === 'brush' || spec.id === 'jewel') {
        const propsManifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as {
          textureResolution: number;
          emissive: boolean;
          props: Record<string, { triangles: number; drawCalls: number; emissive: boolean }>;
        };
        const propKey = spec.id === 'jewel' ? 'scarab_relic' : 'brush';
        const propMeta = propsManifest.props[propKey];
        expect(propsManifest.textureResolution).toBe(1024);
        expect(propsManifest.emissive).toBe(false);
        expect(propMeta.triangles).toBeGreaterThan(200);
        expect(propMeta.triangles).toBeLessThanOrEqual(4000);
        expect(propMeta.drawCalls).toBe(1);
        expect(propMeta.emissive).toBe(false);
      } else if (spec.id === 'key') {
        const mechManifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as {
          mechanisms: Array<{ id: string; triangles: number; drawCalls: number; emissive: boolean }>;
        };
        const keyMeta = mechManifest.mechanisms.find((m) => m.id === 'tomb_key')!;
        expect(keyMeta).toBeDefined();
        expect(keyMeta.triangles).toBeGreaterThan(200);
        expect(keyMeta.drawCalls).toBe(1);
        expect(keyMeta.emissive).toBe(false);
      } else if (spec.id === 'mask') {
        const maskManifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as {
          id: string;
          triangles: number;
          drawCalls: number;
          mapSize: number;
          emissive: boolean;
        };
        expect(maskManifest.id).toBe('burial_mask');
        expect(maskManifest.triangles).toBeGreaterThan(200);
        expect(maskManifest.drawCalls).toBe(1);
        expect(maskManifest.mapSize).toBe(2048);
        expect(maskManifest.emissive).toBe(false);
      } else {
        const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as HeroToolManifest;
        expect(manifest.id).toBe(spec.id);
        expect(manifest.builtBy).toBe('blender');
        expect(manifest.maps.resolution).toBe(1024);
        expect(manifest.metrics.triangles).toBeGreaterThan(200);
        expect(manifest.metrics.triangles).toBeLessThanOrEqual(6000);
        expect(manifest.metrics.drawCalls).toBeLessThanOrEqual(2);
        expect(manifest.metrics.emissive).toBe(false);
        expect(manifest.bboxMeters.size.every((v) => Number.isFinite(v) && v > 0)).toBe(true);
      }
    }
  });

  it('upgrades each procedural tool root while preserving dynamic flame/light/anchor children', () => {
    const torch = buildPitchTorch({ seed: 1922 });
    const prybar = buildPryBar({ seed: 1922 });
    const disc = buildSunDisc({ seed: 1922 });
    const brush = buildExplorerBrush({ seed: 1922 });
    const key = buildBronzeKey({ seed: 1922 });
    const mask = buildGoldMask({ seed: 1922 });
    const jewelRoot = new THREE.Group();
    jewelRoot.name = 'tool_jewel_SR2_05';

    const roots = new Map<string, THREE.Object3D>([
      ['torch', torch.root],
      ['prybar', prybar.root],
      ['disc', disc.root],
      ['brush', brush.root],
      ['key', key.root],
      ['mask', mask.root],
      ['jewel', jewelRoot],
    ]);

    try {
      for (const spec of HERO_TOOL_SPECS) {
        const targetRoot = roots.get(spec.id)!;
        const fakeHeroRoot = new THREE.Group();
        fakeHeroRoot.name = `hero_tool_${spec.id}`;
        const fakeMat = new THREE.MeshStandardMaterial({ color: 0xffffff });
        const fakeMesh = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.05), fakeMat);
        fakeHeroRoot.add(fakeMesh);

        const loaded: LoadedHeroTool = {
          spec,
          root: fakeHeroRoot,
          material: fakeMat,
          dispose: () => {
            fakeMesh.geometry.dispose();
            fakeMat.dispose();
          },
        };

        upgradeToolRootWithHero(targetRoot, loaded);

        // Static stand-in meshes are hidden
        for (const hiddenName of spec.standInMeshNames) {
          const standIn = targetRoot.getObjectByName(hiddenName);
          expect(standIn, `${spec.id} should contain stand-in ${hiddenName}`).toBeDefined();
          expect(standIn!.visible, `${spec.id} stand-in ${hiddenName} should be hidden`).toBe(false);
        }

        // Hero root is mounted
        expect(targetRoot.getObjectByName(`hero_tool_${spec.id}`)).toBe(fakeHeroRoot);
        loaded.dispose();
      }

      // Dynamic torch flame and carried light remain intact; flat ember lid stays hidden (DS T1 open charred cloth hollow)
      expect(torch.flameGroup.visible).toBe(true);
      expect(torch.emberMesh.visible).toBe(false);
      expect(torch.light.parent).toBe(torch.root);
      expect(prybar.gripAnchor.parent).toBe(prybar.root);
    } finally {
      torch.dispose();
      prybar.dispose();
      disc.dispose();
      brush.dispose();
    }
  });

  it('is a safe no-op in headless Node environments when window is undefined', async () => {
    const loaded = await upgradeBlockoutToolsInBrowser(new Map());
    expect(loaded).toEqual([]);
  });
});
