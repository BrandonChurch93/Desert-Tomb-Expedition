import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { SUM_FRAGMENT } from './loader';
import { applyGalleryFireLight, createGalleryLightUniforms } from '../lighting';
import { createGalleryLitAir } from '../fire/litAir';

function compileGalleryFragment(mirrorOnlyWhereUsed: boolean): string {
  const tex = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
  const uniforms = createGalleryLightUniforms({ lightTex: tex });
  const mat = new THREE.MeshStandardMaterial();
  applyGalleryFireLight(mat, { uniforms, mirrorOnlyWhereUsed });
  const shader = {
    uniforms: {},
    vertexShader: '#include <common>\n#include <uv_vertex>',
    fragmentShader: '#include <common>\n#include <lights_fragment_begin>\n#include <lights_fragment_maps>',
  };
  mat.onBeforeCompile(shader as unknown as THREE.WebGLProgramParametersWithUniforms, {} as THREE.WebGLRenderer);
  mat.dispose();
  tex.dispose();
  return shader.fragmentShader;
}

describe('Order 352 arch_floor & rolling floor dust GPU NaN/Inf/half-float guards', () => {
  it('SUM_FRAGMENT clamps additive half-float output below RGBA16F overflow and scrubs NaN', () => {
    expect(SUM_FRAGMENT).toContain('clamp( col, vec3( 0.0 ), vec3( 2048.0 ) )');
    expect(SUM_FRAGMENT).toContain('if ( !( col.r >= 0.0 ) ) col.r = 0.0;');
    expect(SUM_FRAGMENT).toContain('if ( !( col.g >= 0.0 ) ) col.g = 0.0;');
    expect(SUM_FRAGMENT).toContain('if ( !( col.b >= 0.0 ) ) col.b = 0.0;');
  });

  it('applyGalleryLighting guards galleryLight, radiance, and galleryEnvWeight denominator in both modes', () => {
    for (const mirrorOnlyWhereUsed of [true, false]) {
      const frag = compileGalleryFragment(mirrorOnlyWhereUsed);
      expect(frag).toContain('galleryLight = clamp( galleryLight, vec3( 0.0 ), vec3( 65504.0 ) );');
      expect(frag).toContain('if ( !( galleryLight.r >= 0.0 ) ) galleryLight.r = 0.0;');
      expect(frag).toContain('radiance = clamp( radiance, vec3( 0.0 ), vec3( 65504.0 ) );');
      expect(frag).toContain('if ( !( radiance.r >= 0.0 ) ) radiance.r = 0.0;');
      expect(frag).toContain('galleryLum / max( galleryLum + uGalleryEnv, 1e-6 )');
    }
  });

  it('rolling floor dust shader guards zero-length normals/view vectors and pow(0, y)', () => {
    const litAir = createGalleryLitAir(42);
    const sheet = litAir.group.getObjectByName('gallery_rolling_floor_dust_0') as THREE.Mesh | undefined;
    expect(sheet).toBeDefined();
    const mat = sheet!.material as THREE.ShaderMaterial;
    expect(mat.fragmentShader).toContain('max(length(vNormalView), 1e-6)');
    expect(mat.fragmentShader).toContain('max(length(vViewDir), 1e-6)');
    expect(mat.fragmentShader).toContain('pow(max(clamp(ndv, 0.0, 1.0), 1e-6), 0.78)');
    expect(mat.fragmentShader).toContain('pow(max(clamp(ndv, 0.0, 1.0), 1e-6), 1.05)');
    expect(mat.fragmentShader).toContain('if (!(alpha >= 0.002)) discard;');
    litAir.dispose();
  });
});
