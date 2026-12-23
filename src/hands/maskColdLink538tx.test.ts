import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { setSectionLoadRetry, type SectionLoadRetry } from '../core/sectionLoadRetry';
import {
  BURIAL_CHAMBER_PRELOAD_Z,
  ensureHeroToolUpgradedInBrowser,
  upgradeBlockoutToolsInBrowser,
} from './heroLoader';
import { buildGoldMask } from './models';
import { syncWaistGearTransform } from './waistGear';

function countVisibleMeshes(root: THREE.Object3D): number {
  let visible = 0;
  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh && obj.visible) visible++;
  });
  return visible;
}

function makeFakeGltf(): { scene: THREE.Group } {
  const scene = new THREE.Group();
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.24, 0.14),
    new THREE.MeshStandardMaterial(),
  );
  mesh.name = 'hero_gold_mask_mesh';
  scene.add(mesh);
  return { scene };
}

describe('Job 494wc / Ruling 538tx: cold-link burial mask never absent from hand', () => {
  afterEach(() => {
    setSectionLoadRetry(null);
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('preloads mask on entering Burial Chamber (z <= -103.5) and never at camp (z = +54)', async () => {
    vi.stubGlobal('window', {});
    vi.stubGlobal('fetch', vi.fn());
    const requestedGlbs: string[] = [];
    vi.spyOn(GLTFLoader.prototype, 'loadAsync').mockImplementation(async (url: string) => {
      requestedGlbs.push(url);
      return makeFakeGltf() as never;
    });
    vi.spyOn(THREE.TextureLoader.prototype, 'loadAsync').mockImplementation(
      async () => new THREE.Texture(),
    );

    const mask = buildGoldMask({ seed: 1 });
    const waistGroup = new THREE.Group();
    const handsRoot = new THREE.Group();
    handsRoot.visible = false;

    // Camp spawn: must NOT fetch mask (0 B added to first download)
    syncWaistGearTransform(waistGroup, handsRoot, { x: 22.0, y: 0.0, z: 54.0, yaw: 0 });
    await Promise.resolve();
    expect(requestedGlbs.filter((u) => u.includes('mask.glb'))).toHaveLength(0);

    // Entering Burial Chamber (desktop pose): immediately starts fetching mask.glb
    syncWaistGearTransform(waistGroup, handsRoot, {
      x: 0.0,
      y: -14.0,
      z: BURIAL_CHAMBER_PRELOAD_Z,
      yaw: 0,
    });
    await vi.waitFor(() => {
      expect(mask.root.userData.heroToolUpgraded).toBe(true);
    });
    expect(requestedGlbs.filter((u) => u.includes('mask.glb'))).toHaveLength(1);
    expect(countVisibleMeshes(mask.root)).toBeGreaterThan(0);

    mask.dispose();
  });

  it('keeps drawn mask visible (0 blank frames) while a slow cold-link fetch is in flight and deduplicates concurrent upgrades', async () => {
    vi.stubGlobal('window', {});
    vi.stubGlobal('fetch', vi.fn());
    const retry: SectionLoadRetry = {
      sleep: () => new Promise(() => {}),
      keepGoing: () => true,
    };
    setSectionLoadRetry(retry);

    let resolveMaskGlb!: (v: { scene: THREE.Group }) => void;
    const requestedGlbs: string[] = [];
    vi.spyOn(GLTFLoader.prototype, 'loadAsync').mockImplementation((url: string) => {
      requestedGlbs.push(url);
      return new Promise((resolve) => {
        resolveMaskGlb = resolve;
      }) as never;
    });
    vi.spyOn(THREE.TextureLoader.prototype, 'loadAsync').mockImplementation(
      async () => new THREE.Texture(),
    );

    const mask = buildGoldMask({ seed: 1 });
    expect(countVisibleMeshes(mask.root)).toBeGreaterThan(0);

    // Trigger both lazy onBeforeRender upgrade and burial-group upgrade concurrently
    ensureHeroToolUpgradedInBrowser('mask', mask.root);
    const groupUpgradeP = upgradeBlockoutToolsInBrowser(
      new Map([['mask', mask.root]]),
      { toolIds: ['mask'] },
    );

    // While slow cold-link download is in flight: 0 blank frames (drawn mask stays visible!)
    await Promise.resolve();
    expect(countVisibleMeshes(mask.root)).toBeGreaterThan(0);
    expect(requestedGlbs.filter((u) => u.includes('mask.glb'))).toHaveLength(1);

    // Once real GLB finishes downloading, real mesh is mounted and still visible
    resolveMaskGlb(makeFakeGltf());
    await groupUpgradeP;
    expect(mask.root.userData.heroToolUpgraded).toBe(true);
    expect(countVisibleMeshes(mask.root)).toBeGreaterThan(0);

    mask.dispose();
  });
});
