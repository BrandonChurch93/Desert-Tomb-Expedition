import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { attachSessionBlendOverlay } from './sessionBlendOverlay';

function simulateCompile(mat: THREE.Material) {
  const shader = {
    uniforms: {} as Record<string, THREE.IUniform>,
    vertexShader: '',
    fragmentShader:
      '#include <common>\nvoid main() {\n\tgl_FragColor = vec4(1.0);\n\t#include <tonemapping_fragment>\n\t#include <colorspace_fragment>\n}',
  };
  mat.onBeforeCompile(shader as any, {} as any);
  return shader;
}

describe('attachSessionBlendOverlay (Ruling 538ko Step B)', () => {
  it('installs session-only additive blend compensation gated under TONE_MAPPING with unchanged desktop else branch', () => {
    const mat = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0.25,
      blending: THREE.AdditiveBlending,
    });
    attachSessionBlendOverlay(mat, { referenceBackground: [0.088, 0.031, 0.01] });

    expect(mat.customProgramCacheKey()).toContain('dte-session-blend-add-v1');
    const shader = simulateCompile(mat);
    expect(shader.uniforms.uDteSessionBlendRefBg.value).toEqual(new THREE.Vector3(0.088, 0.031, 0.01));
    expect(shader.fragmentShader).toContain('#if defined( TONE_MAPPING )');
    expect(shader.fragmentShader).toContain('dteTargetSrgb - dteBgSrgb');
    expect(shader.fragmentShader).toContain('#else\n  #include <tonemapping_fragment>\n  #include <colorspace_fragment>\n#endif');
    mat.dispose();
  });

  it('installs session-only normal alpha blend compensation gated under TONE_MAPPING', () => {
    const mat = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0.25,
      blending: THREE.NormalBlending,
    });
    attachSessionBlendOverlay(mat, { referenceBackground: new THREE.Color(0xba8344) });

    expect(mat.customProgramCacheKey()).toContain('dte-session-blend-norm-v1');
    const shader = simulateCompile(mat);
    expect(shader.fragmentShader).toContain('mix( dteBgLin, dteSrcLin, dteAlpha )');
    expect(shader.fragmentShader).toContain('#else\n  #include <tonemapping_fragment>\n  #include <colorspace_fragment>\n#endif');
    mat.dispose();
  });
});
