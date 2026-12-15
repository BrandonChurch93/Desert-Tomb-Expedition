import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { BlockoutScene } from './blockout';
import { spreadGroupWarmup } from '../core/deferUpload';

function countVisiblePointLights(root: THREE.Object3D): number {
  let count = 0;
  root.traverseVisible((obj) => {
    if ((obj as THREE.PointLight).isPointLight === true) count += 1;
  });
  return count;
}

function countShadowLights(root: THREE.Object3D): number {
  let count = 0;
  root.traverseVisible((obj) => {
    if ((obj as THREE.Light).isLight === true && (obj as THREE.Light).castShadow) count += 1;
  });
  return count;
}

describe('constant point-light count from boot (Ruling 500g b)', () => {
  it('adds zero-intensity, non-shadow pad PointLights in deferred live mode and swaps them off atomically on Pillars/Treasury show', async () => {
    const prepareSpy = vi.fn(async (_obj: THREE.Object3D) => {});
    const scene = new BlockoutScene(1, 'rough', true, prepareSpy);
    try {
      const pad4 = scene.root.getObjectByName('deferred_point_light_pad_4') as THREE.PointLight | undefined;
      const pad4a = scene.root.getObjectByName('deferred_point_light_pad_4a') as THREE.PointLight | undefined;
      expect(pad4?.isPointLight).toBe(true);
      expect(pad4a?.isPointLight).toBe(true);
      expect(pad4?.intensity).toBe(0);
      expect(pad4a?.intensity).toBe(0);
      expect(pad4?.castShadow).toBe(false);
      expect(pad4a?.castShadow).toBe(false);
      expect(pad4?.visible).toBe(true);
      expect(pad4a?.visible).toBe(true);

      const bootPointLights = countVisiblePointLights(scene.root);
      const bootShadowLights = countShadowLights(scene.root);

      // Build Pillars & Treasury while still hidden, turn off unlit troughs as live applyMechanisms does
      const internal = scene as unknown as {
        buildPillarsArea: () => void;
        buildTreasuryArea: () => void;
        prepareAndShowGroupTree: (obj: THREE.Object3D | undefined | null, padAreaId?: string) => Promise<void>;
      };
      internal.buildPillarsArea();
      internal.buildTreasuryArea();
      scene.pillarsUnit.setTroughsLit(false);

      // Still hidden before prepareAndShowGroupTree -> count unchanged
      expect(countVisiblePointLights(scene.root)).toBe(bootPointLights);

      await Promise.all([
        internal.prepareAndShowGroupTree(scene.pillarsUnit.group, '4'),
        internal.prepareAndShowGroupTree(scene.treasuryUnit.group, '4a'),
      ]);

      expect(pad4?.visible).toBe(false);
      expect(pad4a?.visible).toBe(false);
      expect(scene.pillarsUnit.group.visible).toBe(true);
      expect(scene.treasuryUnit.group.visible).toBe(true);
      expect(countVisiblePointLights(scene.root)).toBe(bootPointLights);
      expect(countShadowLights(scene.root)).toBe(bootShadowLights);
    } finally {
      scene.dispose();
    }
  });

  it('adds zero pad PointLights in eager/capture mode (deferInterior = false)', () => {
    const scene = new BlockoutScene(1, 'rough', false);
    try {
      expect(scene.root.getObjectByName('deferred_point_light_pad_4')).toBeUndefined();
      expect(scene.root.getObjectByName('deferred_point_light_pad_4a')).toBeUndefined();
    } finally {
      scene.dispose();
    }
  });

  it('compiles individual uncompiled meshes rather than root when root is already visible in scene', async () => {
    const prevWindow = (globalThis as { window?: unknown }).window;
    (globalThis as { window?: unknown }).window = {};
    try {
      const scene = new THREE.Scene();
      const root = new THREE.Group();
      root.visible = true;
      const light = new THREE.PointLight(0xffffff, 1);
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial());
      root.add(light, mesh);
      scene.add(root);

      const compiledTargets: THREE.Object3D[] = [];
      const fakeRenderer = {
        initTexture: vi.fn(),
        compileAsync: vi.fn(async (obj: THREE.Object3D) => {
          compiledTargets.push(obj);
        }),
      } as unknown as THREE.WebGLRenderer;

      await spreadGroupWarmup(fakeRenderer, scene, new THREE.PerspectiveCamera(), root);
      expect(compiledTargets).toEqual([mesh]);
    } finally {
      if (prevWindow === undefined) delete (globalThis as { window?: unknown }).window;
      else (globalThis as { window?: unknown }).window = prevWindow;
    }
  });
});
