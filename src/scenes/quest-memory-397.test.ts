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

  it('releases distant areas when walking deep in live mode and restores on backtrack / Escape while keeping scene-global light counts constant (Order 424)', () => {
    const scene = new BlockoutSceneCore(1, 'rough', true);
    const countVisibleLights = () => {
      let dir = 0;
      let dirShadow = 0;
      let hemi = 0;
      let spot = 0;
      scene.root.traverseVisible((obj) => {
        if ((obj as THREE.DirectionalLight).isDirectionalLight) {
          dir += 1;
          if (obj.castShadow) dirShadow += 1;
        } else if ((obj as THREE.HemisphereLight).isHemisphereLight) {
          hemi += 1;
        } else if ((obj as THREE.SpotLight).isSpotLight) {
          spot += 1;
        }
      });
      return { dir, dirShadow, hemi, spot };
    };
    try {
      expect(scene.campUnit).toBeDefined();
      expect(scene.frontUnit).toBeDefined();
      const initialCounts = countVisibleLights();
      expect(initialCounts).toEqual({ dir: 1, dirShadow: 1, hemi: 1, spot: 1 });

      // Walking deep to Bridge / Key Room releases Camp (Area 1) without mutating global lights
      const releasedAtBridge = scene.releaseUnusedAreasForZ(-56, false);
      expect(releasedAtBridge).toContain('1');
      expect(scene.campUnit).toBeUndefined();
      expect(countVisibleLights()).toEqual(initialCounts);
      expect(scene.root.getObjectByName('camp_sunset_sun')).toBeTruthy();
      expect(scene.root.getObjectByName('camp_open_sky')).toBeTruthy();

      // Walking deep to Gallery releases Front (Area 2)
      const releasedAtGallery = scene.releaseUnusedAreasForZ(-80, false);
      expect(releasedAtGallery).toContain('2');
      expect(scene.frontUnit).toBeUndefined();
      expect(countVisibleLights()).toEqual(initialCounts);

      // Stepping into Escape restores Front (Area 2) ahead of the runner without throwing or mutating lights
      scene.releaseUnusedAreasForZ(-110, true);
      expect(scene.frontUnit).toBeDefined();
      expect(countVisibleLights()).toEqual(initialCounts);

      // Backtracking to Camp restores campUnit without duplicating global sun/sky lights
      scene.releaseUnusedAreasForZ(30, false);
      expect(scene.campUnit).toBeDefined();
      expect(countVisibleLights()).toEqual(initialCounts);

      // Order 434: exterior_horizon_group_434 survives Area 1 release and culls indoors / draws outdoors
      const horizonGroup = scene.root.getObjectByName('exterior_horizon_group_434');
      expect(horizonGroup).toBeTruthy();
      const dummyMesa = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial());
      horizonGroup!.add(dummyMesa);
      scene.applyRoomCulling([0, 0, -84], true);
      expect(dummyMesa.layers.mask).toBe(0);
      scene.applyRoomCulling([0, 0, 22], true);
      expect(dummyMesa.layers.mask).not.toBe(0);

      // Escape restores front + camp (tent/cliffs) while keeping global light counts constant
      scene.releaseUnusedAreasForZ(-80, false);
      expect(scene.campUnit).toBeUndefined();
      scene.releaseUnusedAreasForZ(-114, true);
      expect(scene.campUnit).toBeDefined();
      expect(scene.frontUnit).toBeDefined();
      expect(countVisibleLights()).toEqual(initialCounts);

      // Stepping animation after area release never throws
      expect(() => scene.step(10)).not.toThrow();
    } finally {
      scene.dispose();
    }
  });
});
