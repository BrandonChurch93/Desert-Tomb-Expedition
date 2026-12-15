// Guard: the fine grain that breaks up the edge of the sand drift's thin lip is smooth noise, not one value per
// square of a regular lattice. The lattice term (`fract(dot(floor(xz * 28.0), ...))`) held one value per 36 mm
// square, and where the lip thins out over the paving those squares showed as a chequerboard (plain in the lower
// corners of the scorpion view).

import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { applySandEdgeFeather, SAND_LIP_GRAIN_GLSL } from './loader';

/** The sand material's fragment shader as the hall hands it to the renderer. */
function sandFragment(): { fragment: string; key: string } {
  const material = new THREE.MeshStandardMaterial();
  applySandEdgeFeather(material);
  const shader = {
    uniforms: {},
    vertexShader: THREE.ShaderLib.standard.vertexShader,
    fragmentShader: THREE.ShaderLib.standard.fragmentShader,
  };
  (material.onBeforeCompile as unknown as (s: typeof shader, r: unknown) => void)(shader, {});
  return { fragment: shader.fragmentShader, key: material.customProgramCacheKey() };
}

/** Everything the shader writes on the right of `float sandGrainN =`, up to the semicolon. */
function grainTerm(fragment: string): string {
  const found = /float\s+sandGrainN\s*=\s*([^;]+);/.exec(fragment);
  expect(found, 'the sand shader sets sandGrainN once, in one statement').not.toBeNull();
  return found![1]!.trim();
}

describe('the grain on the sand lip is smooth noise', () => {
  it('the shader takes its grain from the one exported term', () => {
    const { fragment } = sandFragment();
    expect(grainTerm(fragment)).toBe(SAND_LIP_GRAIN_GLSL);
    expect(fragment.match(/float\s+sandGrainN\s*=/g)).toHaveLength(1);
  });

  it('the grain term is the interpolated noise the shader declares, read at the lip position', () => {
    const { fragment } = sandFragment();
    expect(SAND_LIP_GRAIN_GLSL).toMatch(/^sandValNoise\(vSandLocalPos\.xz \* [0-9.]+\)$/);
    // The noise it calls blends its four corner values with a smooth weight, so it has no step from square to square.
    const noise = /float sandValNoise\(vec2 p\) \{([\s\S]*?)\n\}/.exec(fragment);
    expect(noise, 'sandValNoise is declared in the sand shader').not.toBeNull();
    expect(noise![1]).toContain('vec2 f = fract(p);');
    expect(noise![1]).toContain('mix(mix(a, b, f.x), mix(c, d, f.x), f.y)');
  });

  it('nothing in the grain term is held constant across a square', () => {
    const term = grainTerm(sandFragment().fragment);
    for (const stepped of ['floor(', 'ceil(', 'round(', 'step(', 'mod(']) {
      expect(term, `the grain term must not use ${stepped}`).not.toContain(stepped);
    }
  });

  it('the program key changed with the shader, so a cached program of the old text is not reused', () => {
    expect(sandFragment().key).not.toContain('sand_edge_feather_r15');
    expect(sandFragment().key).toContain('sand_edge_feather_r');
  });
});
