// Guard: the soft glow ball round each gallery torch flame falls away all the way from its middle to its rim.
// It used to hold full strength over the inner 95% of its radius and drop to nothing in the last 5%
// (`smoothstep(0.0, 0.3, ndv)`), which drew a flat round disc with a hard edge behind the two end-wall torches.

import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { createGalleryTorchFires, TORCH_GLOW_FALLOFF_GLSL } from './torchFire';

/** The fragment shaders of the glow balls (a ball of the glow map, one a torch) as the hall builds them. */
function glowFragments(): string[] {
  const rig = createGalleryTorchFires(7, []);
  const fragments: string[] = [];
  rig.group.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh || mesh.geometry.type !== 'SphereGeometry') return;
    const material = mesh.material as THREE.ShaderMaterial;
    if (!material.uniforms || !material.uniforms.uGlowMap) return;
    fragments.push(material.fragmentShader);
  });
  rig.dispose();
  return fragments;
}

/** What the shader multiplies the glow map by: everything between `glow.a *` and `* uOpacity` in the halo line. */
function falloffTerm(fragment: string): string {
  const found = /float\s+halo\s*=\s*glow\.a\s*\*\s*(.+?)\s*\*\s*uOpacity\b[^;]*;/.exec(fragment);
  expect(found, 'the glow shader sets halo once, as glow.a * (falloff) * uOpacity ...').not.toBeNull();
  return found![1]!.trim();
}

/** The falloff term worked out in plain numbers, with the GLSL built-ins it may use. */
function falloffAt(term: string, ndv: number): number {
  const smoothstep = (a: number, b: number, x: number): number => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  const pow = Math.pow;
  const clamp = (x: number, a: number, b: number): number => Math.min(b, Math.max(a, x));
  const withDots = term.replace(/(\d+\.\d+|\d+\.)(?![\w.])/g, (m) => String(Number(m)));
  const run = new Function('ndv', 'smoothstep', 'pow', 'clamp', `return (${withDots});`) as (
    ndv: number,
    s: typeof smoothstep,
    p: typeof pow,
    c: typeof clamp,
  ) => number;
  return run(ndv, smoothstep, pow, clamp);
}

/** ndv at a share r of the ball's radius as the camera sees it (0 the middle, 1 the rim). */
const ndvAtRadius = (r: number): number => Math.sqrt(1 - r * r);

describe('the glow ball round a torch flame has no outline', () => {
  it('every torch glow ball takes its falloff from the one exported term', () => {
    const fragments = glowFragments();
    expect(fragments).toHaveLength(16);
    for (const fragment of fragments) {
      expect(falloffTerm(fragment)).toBe(TORCH_GLOW_FALLOFF_GLSL);
      expect(fragment.match(/float\s+halo\s*=/g)).toHaveLength(1);
    }
  });

  it('is full in the middle and nothing at the rim', () => {
    expect(falloffAt(TORCH_GLOW_FALLOFF_GLSL, 1)).toBeCloseTo(1, 6);
    expect(falloffAt(TORCH_GLOW_FALLOFF_GLSL, 0)).toBeCloseTo(0, 6);
  });

  it('falls away across the whole ball, not only in a thin ring at the rim', () => {
    // The old term was still 1.0 at 80% and at 95% of the radius, and lost everything in the last 5%.
    expect(falloffAt(TORCH_GLOW_FALLOFF_GLSL, ndvAtRadius(0.5))).toBeLessThan(0.8);
    expect(falloffAt(TORCH_GLOW_FALLOFF_GLSL, ndvAtRadius(0.8))).toBeLessThan(0.35);
    expect(falloffAt(TORCH_GLOW_FALLOFF_GLSL, ndvAtRadius(0.95))).toBeLessThan(0.06);
    // No ring of the radius 5% wide loses more than a quarter of the full strength (the old term lost all of it
    // between 95% and 100%).
    let steepest = 0;
    for (let i = 0; i < 20; i++) {
      const inner = falloffAt(TORCH_GLOW_FALLOFF_GLSL, ndvAtRadius(i / 20));
      const outer = falloffAt(TORCH_GLOW_FALLOFF_GLSL, ndvAtRadius((i + 1) / 20));
      expect(outer, `the glow never grows outward (ring ${i})`).toBeLessThanOrEqual(inner + 1e-9);
      steepest = Math.max(steepest, inner - outer);
    }
    expect(steepest).toBeLessThan(0.25);
  });

  it('leaves no visible edge where the 16-sided ball ends', () => {
    // On the ball's outline the smoothed normals still read up to sin(11.25 deg) = 0.195 (half of one of its 16
    // sides). Of the glow's full strength, less than 1% may be left there (the old term left 77%).
    expect(falloffAt(TORCH_GLOW_FALLOFF_GLSL, 0.195)).toBeLessThan(0.01);
  });
});
