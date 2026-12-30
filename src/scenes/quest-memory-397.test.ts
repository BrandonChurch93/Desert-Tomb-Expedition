import { describe, expect, it } from 'vitest';
import { existsSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import * as THREE from 'three';
import { estimateTextureGpuBytes } from '../capture/memorySnapshot';
import { capPlayableTexture } from '../utils/playableTextureCap';
import { BlockoutSceneCore } from './blockoutCore';

describe('Order 397 — Quest memory budget, playable ramp maps, and area release on leave', () => {
  it('ships all 6 downsized playable ramp maps under public/assets-playable/ramp/maps/', () => {
    const dir = resolve(process.cwd(), 'public/assets-playable/ramp/maps');
    const files = [
      'wall_albedo.jpg',
      'wall_normal.jpg',
      'floor_albedo.jpg',
      'floor_normal.jpg',
      'ceiling_albedo.jpg',
      'ceiling_normal.jpg',
    ];
    for (const f of files) {
      const full = resolve(dir, f);
      expect(existsSync(full), `missing ${full}`).toBe(true);
      expect(statSync(full).size, `empty ${full}`).toBeGreaterThan(1024);
    }
  });

  it('estimates RGBA8+mip and compressed texture GPU bytes accurately', () => {
    const raw = new THREE.Texture();
    raw.image = { width: 2048, height: 1024 };
    raw.generateMipmaps = true;
    const estRaw = estimateTextureGpuBytes(raw);
    expect(estRaw.width).toBe(2048);
    expect(estRaw.height).toBe(1024);
    expect(estRaw.compressed).toBe(false);
    // 2048 * 1024 * 4 * (4/3) = 11,184,811 bytes (~10.67 MB)
    expect(estRaw.gpuBytes).toBe(Math.round(2048 * 1024 * 4 * (4 / 3)));

    const comp = new THREE.CompressedTexture(
      [{ data: new Uint8Array(4096), width: 128, height: 128 } as any],
      128,
      128,
    );
    const estComp = estimateTextureGpuBytes(comp);
    expect(estComp.compressed).toBe(true);
    expect(estComp.gpuBytes).toBe(4096);
    raw.dispose();
    comp.dispose();
  });

  it('capPlayableTexture safely skips DataTextures, CompressedTextures, and headless Node environments', () => {
    const dataTex = new THREE.DataTexture(new Uint8Array(1024 * 1024 * 4), 1024, 1024);
    expect(capPlayableTexture(dataTex, 512)).toBe(false);
    dataTex.dispose();

    const comp = new THREE.CompressedTexture(
      [{ data: new Uint8Array(4096), width: 1024, height: 1024 } as any],
      1024,
      1024,
    );
    expect(capPlayableTexture(comp, 512)).toBe(false);
    comp.dispose();
  });

  it('Order 423: never drops Escape-reappearing areas, global lights, or exterior horizon during descent', () => {
    const scene = new BlockoutSceneCore(1, 'rough', true);
    try {
      expect(scene.campUnit).toBeDefined();
      expect(scene.frontUnit).toBeDefined();

      // Mount a synthetic exterior horizon child under camp.group to mirror browser mountExteriorHorizonInBrowser
      const horizon = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial());
      horizon.name = 'exterior_horizon_mesas_test';
      scene.campUnit.group.add(horizon);

      // Walking all the way to Burial during descent must release nothing that reappears in Escape
      for (const z of [-56, -65, -80, -110]) {
        expect(scene.releaseUnusedAreasForZ(z, false)).toEqual([]);
      }
      expect(scene.campUnit).toBeDefined();
      expect(scene.frontUnit).toBeDefined();
      expect(scene.root.getObjectByName('camp_sunset_sun')).toBeInstanceOf(THREE.DirectionalLight);
      expect(scene.root.getObjectByName('camp_open_sky')).toBeInstanceOf(THREE.HemisphereLight);
      expect(scene.root.getObjectByName('exterior_horizon_mesas_test')).toBe(horizon);

      // Stepping animation never throws
      expect(() => scene.step(10)).not.toThrow();
    } finally {
      scene.dispose();
    }
  });

  it('Order 423: releases flooded rooms behind the runner during Escape while keeping light and shadow counts constant', () => {
    const scene = new BlockoutSceneCore(1, 'rough', true);
    try {
      const countLights = () => {
        let dir = 0;
        let dirShadow = 0;
        let hemi = 0;
        let spot = 0;
        let point = 0;
        scene.root.traverse((obj) => {
          if ((obj as THREE.DirectionalLight).isDirectionalLight) {
            dir += 1;
            if (obj.castShadow) dirShadow += 1;
          } else if ((obj as THREE.HemisphereLight).isHemisphereLight) {
            hemi += 1;
          } else if ((obj as THREE.SpotLight).isSpotLight) {
            spot += 1;
          } else if ((obj as THREE.PointLight).isPointLight) {
            point += 1;
          }
        });
        return { dir, dirShadow, hemi, spot, point };
      };

      // Attach a synthetic ramp unit with a SpotLight + PointLight and a synthetic treasury unit ('4a')
      const rampGroup = new THREE.Group();
      const rampSpot = new THREE.SpotLight(0xffe0b0, 2.0, 20, 0.6);
      rampSpot.name = 'test_ramp_spot';
      rampGroup.add(rampSpot, rampSpot.target);
      const rampPoint = new THREE.PointLight(0xffa040, 1.5, 10, 2);
      rampGroup.add(rampPoint);
      scene.root.add(rampGroup);
      let rampDisposed = false;
      (scene as unknown as Record<string, unknown>).rampUnit = {
        group: rampGroup,
        dispose: () => { rampDisposed = true; },
      };

      const treasuryGroup = new THREE.Group();
      const treasuryPoint = new THREE.PointLight(0xffa040, 1.2, 8, 2);
      treasuryGroup.add(treasuryPoint);
      scene.root.add(treasuryGroup);
      let treasuryDisposed = false;
      (scene as unknown as Record<string, unknown>).treasuryUnit = {
        group: treasuryGroup,
        dispose: () => { treasuryDisposed = true; },
      };

      const before = countLights();

      // Passing Pillars during Escape (z >= -12) releases Treasury ('4a')
      const relAtPillars = scene.releaseUnusedAreasForZ(-10, true);
      expect(relAtPillars).toContain('4a');
      expect(treasuryDisposed).toBe(true);
      expect(treasuryPoint.intensity).toBe(0);

      // Exiting Ramp during Escape (z >= 16) releases Ramp ('3') while retaining its SpotLight + PointLight at intensity 0
      const relAtExit = scene.releaseUnusedAreasForZ(20, true);
      expect(relAtExit).toContain('3');
      expect(rampDisposed).toBe(true);
      expect(rampSpot.intensity).toBe(0);
      expect(rampPoint.intensity).toBe(0);

      // Camp ('1') and Front ('2') are NEVER released even at the canyon mouth
      expect(scene.campUnit).toBeDefined();
      expect(scene.frontUnit).toBeDefined();

      // Light and shadow counts across the entire scene remain identical
      expect(countLights()).toEqual(before);
    } finally {
      scene.dispose();
    }
  });
});
