// Focused unit tests for the Blender-built Hero Interactive Tools manifests & loader
// (torch, prybar, disc under public/assets/tools/).

import { existsSync, readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  HERO_TOOLS_BASE_URL,
  HERO_TOOL_SPECS,
  upgradeBlockoutToolsInBrowser,
  upgradeToolRootWithHero,
  type HeroToolManifest,
  type LoadedHeroTool,
} from './heroLoader';
import { buildPitchTorch, buildPryBar, buildSunDisc } from './models';

const PUBLIC_TOOLS_DIR = resolve(process.cwd(), 'public/assets/tools');

describe('src/hands/heroLoader.ts — Hero Interactive Tools manifests & browser upgrade', () => {
  it('defines specs for torch, prybar, and disc with valid on-disk GLBs, 1024x1024 PBR maps, and manifests', () => {
    expect(HERO_TOOLS_BASE_URL).toBe('/assets/tools');
    expect(HERO_TOOL_SPECS.map((s) => s.id)).toEqual(['torch', 'prybar', 'disc']);

    for (const spec of HERO_TOOL_SPECS) {
      const glbPath = resolve(PUBLIC_TOOLS_DIR, spec.glb);
      const albPath = resolve(PUBLIC_TOOLS_DIR, spec.albedo);
      const nrmPath = resolve(PUBLIC_TOOLS_DIR, spec.normal);
      const ormPath = resolve(PUBLIC_TOOLS_DIR, spec.orm);
      const manifestPath = resolve(PUBLIC_TOOLS_DIR, spec.manifest);

      for (const p of [glbPath, albPath, nrmPath, ormPath, manifestPath]) {
        expect(existsSync(p), `Missing hero tool artifact: ${p}`).toBe(true);
        expect(statSync(p).size, `Empty hero tool artifact: ${p}`).toBeGreaterThan(0);
      }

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
  });

  it('upgrades each procedural tool root while preserving dynamic flame/light/anchor children', () => {
    const torch = buildPitchTorch({ seed: 1922 });
    const prybar = buildPryBar({ seed: 1922 });
    const disc = buildSunDisc({ seed: 1922 });

    const roots = new Map([
      ['torch', torch.root],
      ['prybar', prybar.root],
      ['disc', disc.root],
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

      // Dynamic torch flame, ember bed, and carried light remain intact and visible
      expect(torch.flameGroup.visible).toBe(true);
      expect(torch.emberMesh.visible).toBe(true);
      expect(torch.light.parent).toBe(torch.root);
      expect(prybar.gripAnchor.parent).toBe(prybar.root);
    } finally {
      torch.dispose();
      prybar.dispose();
      disc.dispose();
    }
  });

  it('is a safe no-op in headless Node environments when window is undefined', async () => {
    const loaded = await upgradeBlockoutToolsInBrowser(new Map());
    expect(loaded).toEqual([]);
  });
});
