// Unit tests for the unified Gallery of Kings lighting module (src/world/gallery/lighting.ts).
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import lookConfig from '../../../config/look.json';
import {
  applyGalleryFireLight,
  computeBakeTint,
  createGalleryLightUniforms,
  GALLERY_LIGHTING_CONFIG,
} from './lighting';

describe('src/world/gallery/lighting (unified gallery fire lighting)', () => {
  it('reads flame colour and gains from config/look.json', () => {
    const gl = lookConfig.galleryLighting;
    expect(GALLERY_LIGHTING_CONFIG.flameColorLinear).toEqual(gl.flameColorLinear);
    expect(GALLERY_LIGHTING_CONFIG.gain).toBe(gl.gain);
    expect(GALLERY_LIGHTING_CONFIG.glow).toBe(gl.glow);
    expect(GALLERY_LIGHTING_CONFIG.envKnee).toBe(gl.envKnee);
    expect(GALLERY_LIGHTING_CONFIG.mirror).toBe(gl.mirror);
    expect(GALLERY_LIGHTING_CONFIG.goldMirror).toBe(gl.goldMirror);
    expect(GALLERY_LIGHTING_CONFIG.goldFirePointHdr).toBe(gl.goldFirePointHdr);
    expect(GALLERY_LIGHTING_CONFIG.goldNormalScale).toBe(gl.goldNormalScale);
    expect(GALLERY_LIGHTING_CONFIG.pillarNormalScale).toBe(gl.pillarNormalScale);
    expect(GALLERY_LIGHTING_CONFIG.cobwebOpacity).toBe(gl.cobwebOpacity);
    expect(GALLERY_LIGHTING_CONFIG.torchLiveStrength).toBe(gl.torchLiveStrength);
    expect(GALLERY_LIGHTING_CONFIG.torchLiveDistanceM).toBe(gl.torchLiveDistanceM);
  });

  it('divides out each bake lamp colour cleanly against look.file flame colour', () => {
    const archTint = computeBakeTint([1.0, 0.69, 0.39], [1.0, 0.6, 0.27]);
    expect(archTint.x).toBeCloseTo(1.0, 4);
    expect(archTint.y).toBeCloseTo(1.15, 4);
    expect(archTint.z).toBeCloseTo(0.39 / 0.27, 4);

    const bay1Tint = computeBakeTint([1.0, 0.69, 0.39], [1.0, 0.5, 0.15]);
    expect(bay1Tint.x).toBeCloseTo(1.0, 4);
    expect(bay1Tint.y).toBeCloseTo(1.38, 4);
    expect(bay1Tint.z).toBeCloseTo(2.6, 4);
  });

  it('patches both instanced and single-sheet materials with zero constant floor term', () => {
    for (const [instanced, decodeRgbmPow4] of [
      [true, false],
      [false, true],
    ] as const) {
      const mat = new THREE.MeshStandardMaterial();
      const uniforms = createGalleryLightUniforms({
        bakeLampColor: decodeRgbmPow4 ? [1.0, 0.5, 0.15] : [1.0, 0.6, 0.27],
      });
      applyGalleryFireLight(mat, { uniforms, instanced, decodeRgbmPow4 });

      const fakeShader = {
        uniforms: {} as Record<string, { value: unknown }>,
        vertexShader: '#include <common>\n#include <uv_vertex>\n',
        fragmentShader: '#include <common>\n#include <lights_fragment_begin>\n#include <lights_fragment_maps>\n',
      };
      mat.onBeforeCompile(fakeShader as never, {} as never);

      // Must never inject any constant floor fill
      expect(fakeShader.fragmentShader).not.toContain('0.055');
      expect(fakeShader.fragmentShader).not.toContain('0.085');
      expect(fakeShader.fragmentShader).toContain('iblIrradiance = vec3( 0.0 )');
      expect(fakeShader.fragmentShader).toContain('irradiance += galleryLight * uGalleryGain');
      expect(fakeShader.fragmentShader).toContain('uGalleryFixed');
      if (instanced) {
        expect(fakeShader.vertexShader).toContain('aLmRect');
      } else {
        expect(fakeShader.vertexShader).not.toContain('aLmRect');
      }
      if (decodeRgbmPow4) {
        expect(fakeShader.fragmentShader).toContain('uGalleryRange');
      }
      mat.dispose();
    }
  });

  it('reads the room mirror only where it is used when asked to, and leaves every other program as it was', () => {
    const compile = (mirrorOnlyWhereUsed: boolean | undefined) => {
      const mat = new THREE.MeshStandardMaterial();
      const uniforms = createGalleryLightUniforms({ bakeLampColor: [1.0, 0.6, 0.27] });
      applyGalleryFireLight(mat, { uniforms, instanced: true, decodeRgbmPow4: false, mirrorOnlyWhereUsed });
      const fakeShader = {
        uniforms: {} as Record<string, { value: unknown }>,
        vertexShader: '#include <common>\n#include <uv_vertex>\n',
        fragmentShader: '#include <common>\n#include <lights_fragment_begin>\n#include <lights_fragment_maps>\n',
      };
      mat.onBeforeCompile(fakeShader as never, {} as never);
      const key = mat.customProgramCacheKey();
      mat.dispose();
      return { fragment: fakeShader.fragmentShader, key };
    };
    const stock = compile(undefined);
    const lean = compile(true);

    // the stock form keeps the chunk as three ships it
    expect(stock.fragment).toContain('#include <lights_fragment_maps>');
    expect(compile(false).fragment).toBe(stock.fragment);
    expect(compile(false).key).toBe(stock.key);

    // the lean form: its own program, no diffuse mirror read, the specular read behind its weight
    expect(lean.key).not.toBe(stock.key);
    expect(lean.fragment).not.toContain('#include <lights_fragment_maps>');
    expect(lean.fragment).not.toContain('getIBLIrradiance(');
    expect(lean.fragment).toContain(
      'if ( galleryEnvWeight > 0.0 ) { radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness ); }',
    );
    expect(lean.fragment.match(/radiance \+= getIBLRadiance\(/g)).toHaveLength(1);
    // the weight is worked out before the read it guards, once
    expect(lean.fragment.indexOf('float galleryEnvWeight')).toBeLessThan(lean.fragment.indexOf('if ( galleryEnvWeight > 0.0 )'));
    expect(lean.fragment.match(/float galleryEnvWeight/g)).toHaveLength(1);
    expect(lean.fragment.match(/float galleryLum/g)).toHaveLength(1);
    // the lines the hall's other hooks hold on to are still there, and the law is the same
    expect(lean.fragment).toContain('iblIrradiance = vec3( 0.0 );');
    expect(lean.fragment).toContain('irradiance += galleryLight * uGalleryGain;');
    expect(lean.fragment).toContain(
      'radiance = radiance * galleryEnvWeight * galleryStoneEnv + galleryLight * uGalleryGlow * galleryGlowScale;',
    );
    expect(stock.fragment).toContain(
      'radiance = radiance * galleryEnvWeight * galleryStoneEnv + galleryLight * uGalleryGlow * galleryGlowScale;',
    );
  });
});
