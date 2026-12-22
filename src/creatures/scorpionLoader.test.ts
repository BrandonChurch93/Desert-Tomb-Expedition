import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import showcaseConfig from '../../config/showcase.json';
import { setSectionLoadRetry } from '../core/sectionLoadRetry';
import { ScorpionRig } from './scorpion';
import { makeScorpionChitin, resolveScorpionPartName, scorpionSurfaceForPart, type LoadedScorpionHero } from './scorpionLoader';

describe('Hero Giant Scorpion Blender asset contract', () => {
  it('keeps the baked maps and a non-emitting, dielectric shell with bounded roughness', () => {
    const [color, normal, orm] = [new THREE.Texture(), new THREE.Texture(), new THREE.Texture()];
    const m = makeScorpionChitin(color, normal, orm);
    expect([m.map, m.normalMap, m.roughnessMap, m.aoMap]).toEqual([color, normal, orm, orm]);
    expect(m.emissive.getHex()).toBe(0);
    expect(m.emissiveIntensity).toBe(0);
    expect(m.metalness).toBe(0);
    expect(m.clearcoatRoughness).toBeGreaterThan(0.25);
    expect(m.clearcoat).toBe(0);
    const shader = { fragmentShader: THREE.ShaderLib.physical.fragmentShader } as Parameters<typeof m.onBeforeCompile>[0];
    m.onBeforeCompile(shader, {} as THREE.WebGLRenderer);
    expect(shader.fragmentShader).toContain('#include <roughnessmap_fragment>\nroughnessFactor = mix(0.14, 0.72, smoothstep(0.18, 0.82, roughnessFactor));');
    expect(shader.fragmentShader).toContain('warmRim');
    expect(m.customProgramCacheKey()).not.toBe(new THREE.MeshPhysicalMaterial().customProgramCacheKey());
    m.dispose(); [color, normal, orm].forEach(t => t.dispose());
  });

  it('maps every runtime ScorpionRig mesh to a canonical part in scorpion.glb and satisfies budgets', () => {
    const rig = new ScorpionRig(showcaseConfig.seed);
    const manifestPath = path.resolve(
      process.cwd(),
      'public/assets/creatures/scorpion/manifest.json',
    );
    expect(fs.existsSync(manifestPath)).toBe(true);

    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8')) as {
      asset: string;
      glb: string;
      textures: Record<string, string>;
      textureResolution: number;
      textureDiskMB: number;
      glbDiskMB: number;
      uniqueTriangles: number;
      instancedTriangles: number;
      drawCalls: number;
      emissive: boolean;
      parts: Record<string, { triangles: number; instances: number }>;
    };

    expect(manifest.emissive).toBe(false);
    expect(manifest.instancedTriangles).toBeGreaterThan(2000);
    expect(manifest.instancedTriangles).toBeLessThanOrEqual(25000);
    expect(manifest.drawCalls).toBeLessThanOrEqual(35);
    expect(manifest.textureDiskMB).toBeLessThanOrEqual(4.0);

    // Every articulated body/limb mesh in ScorpionRig must resolve to an exported GLB part
    let meshCount = 0;
    rig.root.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      if (obj.userData.scorpionFx) return;
      meshCount += 1;
      const partName = resolveScorpionPartName(obj.name);
      expect(partName, `Unmapped ScorpionRig mesh: ${obj.name}`).not.toBeNull();
      expect(manifest.parts[partName!], `Missing GLB part: ${partName}`).toBeDefined();
    });
    expect(meshCount).toBe(manifest.drawCalls);

    // Verify GLB and all 3 PBR texture files exist on disk
    const baseDir = path.dirname(manifestPath);
    expect(fs.existsSync(path.join(baseDir, manifest.glb))).toBe(true);
    for (const mapFile of Object.values(manifest.textures)) {
      expect(fs.existsSync(path.join(baseDir, mapFile))).toBe(true);
    }

    rig.dispose();
  });

  it('isolates the pincer finish and reuses the body textures without changing them', () => {
    const maps = [new THREE.Texture(), new THREE.Texture(), new THREE.Texture()] as const;
    const body = makeScorpionChitin(...maps), claw = makeScorpionChitin(...maps, 'claw');
    const manifest = JSON.parse(fs.readFileSync(path.resolve('public/assets/creatures/scorpion/manifest.json'), 'utf8'));
    const clawParts = Object.keys(manifest.parts).filter(p => scorpionSurfaceForPart(p) === 'claw');
    const expected = ['upper', 'forearm', 'palm', 'movable'].flatMap(s =>
      ['L', 'R'].map(side => 'scorpion_claw_' + s + '_mesh_' + side));
    expect(clawParts.sort()).toEqual(expected.sort());
    expect(scorpionSurfaceForPart('scorpion_eyes')).toBe('body');
    expect(scorpionSurfaceForPart('scorpion_chelicera_jaw_R')).toBe('body');
    for (const k of ['map', 'normalMap', 'roughnessMap', 'aoMap'] as const) {
      expect(claw[k]).toBe(body[k]);
    }
    expect(claw.metalness).toBe(0);
    expect(claw.emissiveIntensity).toBe(0);
    expect(claw.specularIntensity).toBeLessThan(body.specularIntensity);
    expect(claw.clearcoat).toBe(0);
    expect(claw.customProgramCacheKey()).not.toBe(body.customProgramCacheKey());
    const shader = { fragmentShader: THREE.ShaderLib.physical.fragmentShader } as Parameters<typeof claw.onBeforeCompile>[0];
    claw.onBeforeCompile(shader, {} as THREE.WebGLRenderer);
    expect(shader.fragmentShader).toContain('smoothstep(0.20, 0.82, roughnessFactor)');
    expect(body.color.toArray()).toEqual([0.64, 0.64, 0.66]);
    expect(body.clearcoat).toBe(0);
    claw.dispose(); body.dispose(); maps.forEach(t => t.dispose());
  });

  it('Ruling 538pa: retries a refused scorpion file without end in live play via loadSection, never resolves fallback while refused, and keeps one-try fallback outside live play', async () => {
    const prevWindow = globalThis.window;
    const prevDocument = globalThis.document;
    // Simulate browser environment so startHeroLoad executes the loader path
    (globalThis as unknown as Record<string, unknown>).window = {};
    (globalThis as unknown as Record<string, unknown>).document = {};
    try {
      // 1. Outside live play (sectionLoadRetry === null): one try, resolves null (present capture/film/test behaviour)
      setSectionLoadRetry(null);
      const rigCapture = new ScorpionRig(showcaseConfig.seed, showcaseConfig.clock.tickHz, true);
      let captureTries = 0;
      const captureRes = await rigCapture.startHeroLoad(async () => {
        captureTries += 1;
        throw new Error('refused: /assets/creatures/scorpion/scorpion.glb');
      });
      expect(captureTries).toBe(1);
      expect(captureRes).toBeNull();
      rigCapture.dispose();

      // 2. Live play (sectionLoadRetry set): retries without end while refused, stays pending, then succeeds
      const waits: number[] = [];
      const failedSections: string[] = [];
      let loadedInfo: { section: string; failedTries: number } | null = null;
      const releaseQueue: Array<() => void> = [];
      let refused = true;
      let liveTries = 0;

      setSectionLoadRetry({
        sleep: (ms) => {
          waits.push(ms);
          return new Promise<void>((resolve) => {
            releaseQueue.push(resolve);
          });
        },
        keepGoing: () => true,
        onFailed: (section) => { failedSections.push(section); },
        onLoaded: (section, failedTries) => { loadedInfo = { section, failedTries }; },
      });

      const rigLive = new ScorpionRig(showcaseConfig.seed, showcaseConfig.clock.tickHz, true);
      rigLive.root.visible = false;
      const fakeLoaded = {
        swappedMeshes: 34,
        dispose: () => {},
      } as unknown as LoadedScorpionHero;
      let settled = false;
      const livePromise = rigLive.startHeroLoad(async () => {
        liveTries += 1;
        if (refused) throw new Error('refused: /assets/creatures/scorpion/scorpion.glb');
        return fakeLoaded;
      }).then((v) => {
        settled = true;
        return v;
      });

      // Advance 3 refused tries; promise MUST stay pending and root stays hidden (no code-made scorpion drawn)
      for (let i = 0; i < 3; i++) {
        await Promise.resolve();
        await Promise.resolve();
        expect(settled).toBe(false);
        expect(rigLive.root.visible).toBe(false);
        if (i < 2) {
          releaseQueue.shift()?.();
        }
      }
      expect(liveTries).toBe(3);
      expect(waits).toEqual([1000, 2000, 4000]);
      expect(failedSections).toEqual(['gallery_scorpion', 'gallery_scorpion', 'gallery_scorpion']);

      // Clear refusal and release 4th try -> resolves with real hero asset
      refused = false;
      releaseQueue.shift()?.();
      const liveRes = await livePromise;
      expect(liveRes).toBe(fakeLoaded);
      expect(liveTries).toBe(4);
      expect(loadedInfo).toEqual({ section: 'gallery_scorpion', failedTries: 3 });
      rigLive.dispose();

      // 3. Live play stopped/disposed while refused (keepGoing() === false): MUST reject, never resolve null fallback
      setSectionLoadRetry({
        sleep: async () => {},
        keepGoing: () => false,
      });
      const rigDisposed = new ScorpionRig(showcaseConfig.seed, showcaseConfig.clock.tickHz, true);
      await expect(
        rigDisposed.startHeroLoad(async () => {
          throw new Error('refused: /assets/creatures/scorpion/scorpion.glb');
        }),
      ).rejects.toThrow('refused: /assets/creatures/scorpion/scorpion.glb');
      rigDisposed.dispose();
    } finally {
      setSectionLoadRetry(null);
      if (prevWindow === undefined) delete (globalThis as unknown as Record<string, unknown>).window;
      else (globalThis as unknown as Record<string, unknown>).window = prevWindow;
      if (prevDocument === undefined) delete (globalThis as unknown as Record<string, unknown>).document;
      else (globalThis as unknown as Record<string, unknown>).document = prevDocument;
    }
  });
});
