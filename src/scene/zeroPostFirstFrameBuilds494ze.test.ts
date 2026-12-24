import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { warmSceneForXrSession, type WarmupRendererLike } from './roomWarmup';

describe('Job 494ze (Ruling 538xk) — XR pre-session warm-up', () => {
  it('compiles in XR direct-framebuffer CustomToneMapping state, un-culls layer-0 meshes, and restores renderer state', () => {
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 100);
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshStandardMaterial({ name: 'test_mat' }),
    );
    mesh.layers.mask = 0; // room-culled
    scene.add(mesh);

    const initialTarget = new THREE.WebGLRenderTarget(16, 16);
    let currentTarget: THREE.WebGLRenderTarget | null = initialTarget;
    const calls: Array<{
      target: THREE.WebGLRenderTarget | null;
      toneMapping: THREE.ToneMapping;
      meshMask: number;
      lightCount: number | null;
    }> = [];
    let activeLightCount: number | null = null;

    const fakeRenderer: WarmupRendererLike & { toneMapping: THREE.ToneMapping } = {
      toneMapping: THREE.NoToneMapping,
      getRenderTarget: () => currentTarget,
      setRenderTarget: (t: THREE.WebGLRenderTarget | null) => {
        currentTarget = t;
      },
      compile: (obj: THREE.Object3D) => {
        if ((obj as THREE.Points).isPoints || (obj as THREE.Sprite).isSprite) return new Set<THREE.Material>();
        let mask = -1;
        obj.traverse((o) => {
          if (o === mesh) mask = o.layers.mask;
        });
        calls.push({
          target: currentTarget,
          toneMapping: fakeRenderer.toneMapping,
          meshMask: mask,
          lightCount: activeLightCount,
        });
        return new Set<THREE.Material>();
      },
      compileAsync: async (obj: THREE.Object3D) => obj,
    };

    const res = warmSceneForXrSession(fakeRenderer, scene, camera, {
      gradeOff: false,
      passes: [
        { root: scene, lightCount: 14 },
        { root: scene, lightCount: 14, offscreenTarget: true },
      ],
      onBeforePass: (k) => {
        activeLightCount = k;
      },
      onAfterPass: () => {
        activeLightCount = null;
      },
    });

    expect(res.passesRun).toBe(2);
    expect(res.lightCounts).toEqual([14, 14]);
    expect(res.toneMappingUsed).toBe(THREE.CustomToneMapping);
    expect(calls).toHaveLength(2);

    // Pass 1: direct XR framebuffer (null) + CustomToneMapping + un-culled layer mask + K=14
    expect(calls[0].target).toBeNull();
    expect(calls[0].toneMapping).toBe(THREE.CustomToneMapping);
    expect(calls[0].meshMask).toBe(camera.layers.mask);
    expect(calls[0].lightCount).toBe(14);

    // Pass 2: offscreen CubeCamera target (non-null) + NoToneMapping + K=14
    expect(calls[1].target).not.toBeNull();
    expect(calls[1].toneMapping).toBe(THREE.NoToneMapping);
    expect(calls[1].lightCount).toBe(14);

    // Restored cleanly after warm-up
    expect(fakeRenderer.toneMapping).toBe(THREE.NoToneMapping);
    expect(currentTarget).toBe(initialTarget);
    expect(mesh.layers.mask).toBe(0);
    expect(activeLightCount).toBeNull();
    initialTarget.dispose();
  });

  it('honors gradeOff (?sessionGrade=0) by compiling with NoToneMapping', () => {
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera();
    let seenTone: THREE.ToneMapping | null = null;
    const fakeRenderer: WarmupRendererLike & { toneMapping: THREE.ToneMapping } = {
      toneMapping: THREE.NoToneMapping,
      getRenderTarget: () => null,
      setRenderTarget: () => {},
      compile: () => {
        seenTone = fakeRenderer.toneMapping;
        return new Set<THREE.Material>();
      },
      compileAsync: async (obj: THREE.Object3D) => obj,
    };

    const res = warmSceneForXrSession(fakeRenderer, scene, camera, {
      gradeOff: true,
      passes: [{ root: scene, lightCount: 14 }],
    });

    expect(res.toneMappingUsed).toBe(THREE.NoToneMapping);
    expect(seenTone).toBe(THREE.NoToneMapping);
  });

  it('pre-warms scene.background into the direct framebuffer so session frame 1 links 0 BackgroundCubeMaterial programs (Job 494zn)', () => {
    const scene = new THREE.Scene();
    scene.background = new THREE.CubeTexture();
    const camera = new THREE.PerspectiveCamera();
    let bgRenders = 0;
    let seenBg: THREE.Scene['background'] = null;
    let seenTarget: THREE.WebGLRenderTarget | null = new THREE.WebGLRenderTarget(8, 8);
    let currentTarget: THREE.WebGLRenderTarget | null = seenTarget;
    const fakeRenderer: WarmupRendererLike & { toneMapping: THREE.ToneMapping } = {
      toneMapping: THREE.NoToneMapping,
      getRenderTarget: () => currentTarget,
      setRenderTarget: (t: THREE.WebGLRenderTarget | null) => {
        currentTarget = t;
      },
      compile: () => new Set<THREE.Material>(),
      compileAsync: async (obj: THREE.Object3D) => obj,
      render: (s: THREE.Object3D) => {
        bgRenders += 1;
        seenBg = (s as THREE.Scene).background;
        seenTarget = currentTarget;
      },
    };

    warmSceneForXrSession(fakeRenderer, scene, camera, {
      gradeOff: false,
      passes: [{ root: scene, lightCount: 14 }],
    });

    expect(bgRenders).toBe(1);
    expect(seenBg).toBe(scene.background);
    expect(seenTarget).toBeNull();
    (scene.background as THREE.CubeTexture).dispose();
  });

  it('gates headset pre-session warm-up behind xrSessionSupported in engine.ts so desktop play never pays for it', () => {
    const src = readFileSync(join(__dirname, '..', 'core', 'engine.ts'), 'utf8');
    expect(src).toContain('isSessionSupported(\'immersive-vr\')');
    expect(src).toContain('if (this.xrSessionSupported && this.fixedLights)');
    expect(src).toContain('await this.waitForXrPreSessionLoads();');
    expect(src).toContain('await this.warmSceneForXrSessionAsyncNow();');
  });
});
