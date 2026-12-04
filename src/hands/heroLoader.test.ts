// Focused unit tests for the Blender-built Hero Interactive Tools manifests & loader
// (torch, prybar, disc under public/assets/tools/).

import { existsSync, readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  HERO_PROPS_BASE_URL,
  HERO_TOOLS_BASE_URL,
  HERO_TOOL_SPECS,
  upgradeBlockoutToolsInBrowser,
  upgradeToolRootWithHero,
  type HeroToolManifest,
  type LoadedHeroTool,
} from './heroLoader';
import { buildExplorerBrush, buildPitchTorch, buildPryBar, buildSunDisc } from './models';

const PUBLIC_TOOLS_DIR = resolve(process.cwd(), 'public/assets/tools');
const PUBLIC_PROPS_DIR = resolve(process.cwd(), 'public/assets/props');

describe('src/hands/heroLoader.ts — Hero Interactive Tools manifests & browser upgrade', () => {
  it('defines specs for torch, prybar, disc, and brush with valid on-disk GLBs, 1024x1024 PBR maps, and manifests', () => {
    expect(HERO_TOOLS_BASE_URL).toBe('/assets/tools');
    expect(HERO_PROPS_BASE_URL).toBe('/assets/props');
    expect(HERO_TOOL_SPECS.map((s) => s.id)).toEqual(['torch', 'prybar', 'disc', 'brush']);

    for (const spec of HERO_TOOL_SPECS) {
      const baseDir = spec.baseUrl === HERO_PROPS_BASE_URL ? PUBLIC_PROPS_DIR : PUBLIC_TOOLS_DIR;
      const glbPath = resolve(baseDir, spec.glb);
      const albPath = resolve(baseDir, spec.albedo);
      const nrmPath = resolve(baseDir, spec.normal);
      const ormPath = resolve(baseDir, spec.orm);
      const manifestPath = resolve(baseDir, spec.manifest);

      for (const p of [glbPath, albPath, nrmPath, ormPath, manifestPath]) {
        expect(existsSync(p), `Missing hero tool artifact: ${p}`).toBe(true);
        expect(statSync(p).size, `Empty hero tool artifact: ${p}`).toBeGreaterThan(0);
      }

      if (spec.id === 'brush') {
        const propsManifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as {
          textureResolution: number;
          emissive: boolean;
          props: Record<string, { triangles: number; drawCalls: number; emissive: boolean }>;
        };
        const brushMeta = propsManifest.props.brush;
        expect(propsManifest.textureResolution).toBe(1024);
        expect(propsManifest.emissive).toBe(false);
        expect(brushMeta.triangles).toBeGreaterThan(200);
        expect(brushMeta.triangles).toBeLessThanOrEqual(4000);
        expect(brushMeta.drawCalls).toBe(1);
        expect(brushMeta.emissive).toBe(false);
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

    const roots = new Map([
      ['torch', torch.root],
      ['prybar', prybar.root],
      ['disc', disc.root],
      ['brush', brush.root],
    ] as const);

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
