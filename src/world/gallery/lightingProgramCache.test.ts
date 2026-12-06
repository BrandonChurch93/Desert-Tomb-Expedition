import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { applyGalleryFireLight, type GalleryLightUniforms } from './lighting';

function makeUniforms(): GalleryLightUniforms {
  return {
    uGalleryLight: { value: null },
    uGalleryRange: { value: 1 },
    uGalleryIntensity: { value: 1 },
    uGalleryGain: { value: 1 },
    uGalleryGlow: { value: 0 },
    uGalleryGoldGlowScale: { value: 1 },
    uGalleryEnv: { value: 1 },
    uGalleryLocalCapture: { value: 0 },
    uGalleryTint: { value: new THREE.Vector3(1, 1, 1) },
    uGalleryFixed: { value: new THREE.Vector3(0, 0, 1) },
  };
}

function compileMaterial(options: {
  instanced?: boolean;
  decodeRgbmPow4?: boolean;
  inpaintUv1Rect?: readonly [number, number, number, number];
}) {
  const mat = new THREE.MeshStandardMaterial();
  applyGalleryFireLight(mat, {
    uniforms: makeUniforms(),
    instanced: options.instanced ?? true,
    decodeRgbmPow4: options.decodeRgbmPow4 ?? false,
    inpaintUv1Rect: options.inpaintUv1Rect,
  });
  const shader: THREE.WebGLProgramParametersWithUniforms = {
    uniforms: {},
    vertexShader: '#include <common>\n#include <uv_vertex>',
    fragmentShader:
      '#include <common>\n#include <lights_fragment_begin>\n#include <lights_fragment_maps>\n#include <lights_fragment_end>',
  } as unknown as THREE.WebGLProgramParametersWithUniforms;
  mat.onBeforeCompile(shader, {} as THREE.WebGLRenderer);
  return {
    key: mat.customProgramCacheKey(),
    vs: shader.vertexShader,
    fs: shader.fragmentShader,
  };
}

describe('applyGalleryFireLight customProgramCacheKey', () => {
  it('shares a key and emitted shader for equal inpaintUv1Rect values', () => {
    const a = compileMaterial({ inpaintUv1Rect: [0.045, 0.645, 0.245, 0.925] });
    const b = compileMaterial({ inpaintUv1Rect: [0.045, 0.645, 0.245, 0.925] });
    expect(a.key).toBe(b.key);
    expect(a.vs).toBe(b.vs);
    expect(a.fs).toBe(b.fs);
  });

  it('gives distinct keys for arch_plinth and arch_plinth_broken rectangles', () => {
    const plinth = compileMaterial({ inpaintUv1Rect: [0.045, 0.645, 0.245, 0.925] });
    const broken = compileMaterial({ inpaintUv1Rect: [0.035, 0.65, 0.255, 0.91] });
    expect(plinth.fs).not.toBe(broken.fs);
    expect(plinth.key).not.toBe(broken.key);
  });

  it('does not conflate rectangles whose 4 corners round equally at toFixed(4) but whose emitted span differs', () => {
    // Both round corners to [0.1000, 0.2000, 0.3000, 0.4000],
    // but (u1 - u0).toFixed(4) emits 0.2000 vs 0.2001.
    const a = compileMaterial({ inpaintUv1Rect: [0.10004, 0.2, 0.30004, 0.4] });
    const b = compileMaterial({ inpaintUv1Rect: [0.09996, 0.2, 0.30004, 0.4] });
    expect(a.fs).not.toBe(b.fs);
    expect(a.key).not.toBe(b.key);

    // Vertical span counterpart: (v1 - v0).toFixed(4) emits 0.2000 vs 0.2001.
    const c = compileMaterial({ inpaintUv1Rect: [0.1, 0.20004, 0.3, 0.40004] });
    const d = compileMaterial({ inpaintUv1Rect: [0.1, 0.19996, 0.3, 0.40004] });
    expect(c.fs).not.toBe(d.fs);
    expect(c.key).not.toBe(d.key);
  });

  it('maintains a 1-to-1 bijection between emitted GLSL and cache key across rectangle variants', () => {
    const cases: Array<Parameters<typeof compileMaterial>[0]> = [
      { instanced: true, decodeRgbmPow4: false, inpaintUv1Rect: undefined },
      { instanced: true, decodeRgbmPow4: false, inpaintUv1Rect: [0.045, 0.645, 0.245, 0.925] },
      { instanced: true, decodeRgbmPow4: false, inpaintUv1Rect: [0.04501, 0.64501, 0.24501, 0.92501] },
      { instanced: true, decodeRgbmPow4: false, inpaintUv1Rect: [0.035, 0.65, 0.255, 0.91] },
      { instanced: true, decodeRgbmPow4: false, inpaintUv1Rect: [0.10004, 0.2, 0.30004, 0.4] },
      { instanced: true, decodeRgbmPow4: false, inpaintUv1Rect: [0.09996, 0.2, 0.30004, 0.4] },
      { instanced: true, decodeRgbmPow4: true, inpaintUv1Rect: undefined },
      { instanced: true, decodeRgbmPow4: true, inpaintUv1Rect: [0.045, 0.645, 0.245, 0.925] },
      { instanced: false, decodeRgbmPow4: false, inpaintUv1Rect: undefined },
      { instanced: false, decodeRgbmPow4: false, inpaintUv1Rect: [0.045, 0.645, 0.245, 0.925] },
    ];
    const results = cases.map(compileMaterial);
    for (let i = 0; i < results.length; i++) {
      for (let j = i + 1; j < results.length; j++) {
        const sameSource = results[i].vs === results[j].vs && results[i].fs === results[j].fs;
        if (sameSource) {
          expect(results[i].key).toBe(results[j].key);
        } else {
          expect(results[i].key).not.toBe(results[j].key);
        }
      }
    }
  });

  it('is invariant to parallel load order when resolving through a shared program cache', () => {
    const specs = {
      plinth: [0.045, 0.645, 0.245, 0.925] as const,
      broken: [0.035, 0.65, 0.255, 0.91] as const,
    };

    const resolveInOrder = (order: Array<'plinth' | 'broken'>) => {
      const programCache = new Map<string, { vs: string; fs: string }>();
      const resolved: Record<string, { vs: string; fs: string }> = {};
      for (const name of order) {
        const compiled = compileMaterial({ inpaintUv1Rect: specs[name] });
        if (!programCache.has(compiled.key)) {
          programCache.set(compiled.key, { vs: compiled.vs, fs: compiled.fs });
        }
        resolved[name] = programCache.get(compiled.key)!;
      }
      return resolved;
    };

    const orderA = resolveInOrder(['plinth', 'broken']);
    const orderB = resolveInOrder(['broken', 'plinth']);
    expect(orderA.plinth).toEqual(orderB.plinth);
    expect(orderA.broken).toEqual(orderB.broken);
    expect(orderA.plinth.fs).toContain('0.0450');
    expect(orderA.broken.fs).toContain('0.0350');
  });
});
