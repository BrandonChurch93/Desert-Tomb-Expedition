// Ruling 538aw Task B — Unit tests for Burial sarcophagus interior time-sliced warm-up
// and Burial-chamber pause of Gallery liveSpread env-capture.
import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { buildBurialUnit } from './index';
import { createGalleryEnvCapture } from '../gallery/lighting';

function findHookedBurialMesh(group: THREE.Group): THREE.Mesh {
  let hooked: THREE.Mesh | null = null;
  group.traverse((o) => {
    if (hooked) return;
    if (o instanceof THREE.Mesh && o.onBeforeRender !== THREE.Object3D.prototype.onBeforeRender) {
      hooked = o;
    }
  });
  if (!hooked) throw new Error('Expected a hooked Burial mesh with onBeforeRender');
  return hooked;
}

describe('Ruling 538aw Task B: Burial sarcophagus interior time-sliced warm-up', () => {
  it('warms at most 1 hidden sarcophagus interior mesh per frame for z <= -104.0 and restores visibility in finally', async () => {
    const unit = buildBurialUnit({ seed: 1, tier: 'rough' });
    const scene = new THREE.Scene();
    scene.add(unit.group);
    const hooked = findHookedBurialMesh(unit.group);

    const mummy = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1), new THREE.MeshStandardMaterial());
    mummy.name = 'burial_mummy_garlands_and_beads';
    mummy.visible = false;
    const mask = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1), new THREE.MeshStandardMaterial());
    mask.name = 'burial_mask_gold_neck';
    mask.visible = false;
    unit.group.add(mummy, mask);
    expect(mummy.visible).toBe(false);
    expect(mask.visible).toBe(false);

    const compiled: THREE.Object3D[] = [];
    const seenVisibleDuringCompile: boolean[] = [];
    const fakeRenderer = {
      initTexture: vi.fn(),
      compileAsync: vi.fn((obj: THREE.Object3D) => {
        compiled.push(obj);
        seenVisibleDuringCompile.push(obj.visible);
        if (compiled.length === 1) {
          throw new Error('simulated compile error');
        }
        return Promise.resolve();
      }),
    } as unknown as THREE.WebGLRenderer;

    const cam = new THREE.PerspectiveCamera();

    // Before warm-up window (z > -104.0): no-op.
    cam.position.set(0, 1.6, -103.5);
    cam.updateMatrixWorld(true);
    hooked.onBeforeRender(fakeRenderer, scene, cam, hooked.geometry, hooked.material as THREE.Material, unit.group);
    expect(compiled.length).toBe(0);

    // Inside skipEnvCapture pass: no-op.
    cam.position.set(0, 1.6, -109.2);
    cam.updateMatrixWorld(true);
    scene.userData.skipEnvCapture = true;
    hooked.onBeforeRender(fakeRenderer, scene, cam, hooked.geometry, hooked.material as THREE.Material, unit.group);
    expect(compiled.length).toBe(0);
    scene.userData.skipEnvCapture = false;

    // Inside CubeCamera pass: no-op.
    const cubeCam = new THREE.CubeCamera(0.1, 50, new THREE.WebGLCubeRenderTarget(16));
    cubeCam.position.set(0, 1.6, -109.2);
    cubeCam.updateMatrixWorld(true);
    const faceCam = cubeCam.children[0] as THREE.Camera;
    hooked.onBeforeRender(fakeRenderer, scene, faceCam, hooked.geometry, hooked.material as THREE.Material, unit.group);
    expect(compiled.length).toBe(0);

    // Inside warm-up window (z < -108.8): compiles 1 item per outer frame (microtask resets per-pass guard).
    hooked.onBeforeRender(fakeRenderer, scene, cam, hooked.geometry, hooked.material as THREE.Material, unit.group);
    // Second call in the same synchronous render pass is coalesced.
    hooked.onBeforeRender(fakeRenderer, scene, cam, hooked.geometry, hooked.material as THREE.Material, unit.group);
    expect(compiled.length).toBe(1);
    expect(seenVisibleDuringCompile[0]).toBe(true);
    // Even after simulated compile error, hidden interior groups are restored to visible=false.
    expect(mummy!.visible).toBe(false);
    expect(mask!.visible).toBe(false);

    // Next frame after microtask flush warms item #2.
    await Promise.resolve();
    hooked.onBeforeRender(fakeRenderer, scene, cam, hooked.geometry, hooked.material as THREE.Material, unit.group);
    expect(compiled.length).toBe(2);
    expect(seenVisibleDuringCompile[1]).toBe(true);
    expect(mummy!.visible).toBe(false);
    expect(mask!.visible).toBe(false);

    // Once lid opens, warm-up stops immediately.
    unit.setLidSlide(0.2);
    await Promise.resolve();
    const countBeforeOpen = compiled.length;
    hooked.onBeforeRender(fakeRenderer, scene, cam, hooked.geometry, hooked.material as THREE.Material, unit.group);
    expect(compiled.length).toBe(countBeforeOpen);

    unit.dispose();
  });

  it('pauses Gallery liveSpread envCapture while camera is inside Burial Chamber (z < -105.0)', () => {
    const prevWindow = (globalThis as Record<string, unknown>).window;
    (globalThis as Record<string, unknown>).window = { location: { search: '?play=1' } };
    try {
      const cap = createGalleryEnvCapture();
      cap.setLitFires([[0, 2, -90]], [true], 1, 1);

      const scene = new THREE.Scene();
      const cam = new THREE.PerspectiveCamera();
      const getRenderTarget = vi.fn(() => null);
      const fakeRenderer = {
        getRenderTarget,
        setRenderTarget: vi.fn(),
        xr: { enabled: false },
        shadowMap: { autoUpdate: true },
      } as unknown as THREE.WebGLRenderer;

      // Inside Burial Chamber (z < -105.0): liveSpread pauses before touching renderer.
      cam.position.set(0, 1.6, -108.5);
      cam.updateMatrixWorld(true);
      cap.update(fakeRenderer, scene, cam);
      expect(getRenderTarget).not.toHaveBeenCalled();

      cap.dispose();
    } finally {
      if (prevWindow === undefined) {
        delete (globalThis as Record<string, unknown>).window;
      } else {
        (globalThis as Record<string, unknown>).window = prevWindow;
      }
    }
  });
});
