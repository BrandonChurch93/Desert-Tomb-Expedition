import * as THREE from 'three';

export interface SessionBlendOverlayOptions {
  /**
   * Stated reference background radiance in linear working space (or a THREE.Color / hex,
   * which Three.js stores in linear working space). Used only in headset sessions
   * (`#if defined( TONE_MAPPING )`) to compute the sRGB framebuffer blend equivalent to
   * desktop's linear-light accumulation followed by ACES + sRGB grade.
   */
  readonly referenceBackground: THREE.Color | number | readonly [number, number, number];
}

const HELPER_PARS_GLSL = /* glsl */ `
uniform vec3 uDteSessionBlendRefBg;
vec3 dteSessionLinearToSrgb( vec3 c ) {
  vec3 v = max( c, vec3( 0.0 ) );
  return mix( v * 12.92, 1.055 * pow( v, vec3( 1.0 / 2.4 ) ) - 0.055, step( vec3( 0.0031308 ), v ) );
}
`;

const SESSION_LINEAR_FOG_IN_BLEND = /* glsl */ `
    #ifdef USE_FOG
      #ifdef FOG_EXP2
        float dteFogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
      #else
        float dteFogFactor = smoothstep( fogNear, fogFar, vFogDepth );
      #endif
      vec3 dteFogLinear = mix(
        fogColor / 12.92,
        pow( max( ( fogColor + 0.055 ) / 1.055, vec3( 0.0 ) ), vec3( 2.4 ) ),
        step( vec3( 0.04045 ), fogColor )
      );
      dteSrcLin = mix( dteSrcLin, dteFogLinear, dteFogFactor );
    #endif
`;

const ADDITIVE_BLOCK_GLSL = /* glsl */ `
#if defined( TONE_MAPPING )
  {
    float dteAlpha = clamp( gl_FragColor.a, 0.0, 1.0 );
    vec3 dteSrcLin = max( gl_FragColor.rgb, vec3( 0.0 ) );
${SESSION_LINEAR_FOG_IN_BLEND}
    vec3 dteBgLin = max( uDteSessionBlendRefBg, vec3( 0.0 ) );
    vec3 dteBgSrgb = dteSessionLinearToSrgb( toneMapping( dteBgLin ) );
    vec3 dteTargetSrgb = dteSessionLinearToSrgb( toneMapping( dteBgLin + dteAlpha * dteSrcLin ) );
    gl_FragColor = vec4( clamp( dteTargetSrgb - dteBgSrgb, 0.0, 1.0 ), 1.0 );
  }
#else
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
#endif
`;

const NORMAL_BLOCK_GLSL = /* glsl */ `
#if defined( TONE_MAPPING )
  {
    float dteAlpha = clamp( gl_FragColor.a, 0.0, 1.0 );
    vec3 dteSrcLin = max( gl_FragColor.rgb, vec3( 0.0 ) );
${SESSION_LINEAR_FOG_IN_BLEND}
    vec3 dteBgLin = max( uDteSessionBlendRefBg, vec3( 0.0 ) );
    vec3 dteBgSrgb = dteSessionLinearToSrgb( toneMapping( dteBgLin ) );
    vec3 dteTargetSrgb = dteSessionLinearToSrgb( toneMapping( mix( dteBgLin, dteSrcLin, dteAlpha ) ) );
    vec3 dteDelta = dteTargetSrgb - dteBgSrgb;
    float dteNeedA = dteAlpha;
    if ( dteDelta.r > 0.0 ) dteNeedA = max( dteNeedA, dteDelta.r / max( 1.0 - dteBgSrgb.r, 1e-4 ) );
    if ( dteDelta.g > 0.0 ) dteNeedA = max( dteNeedA, dteDelta.g / max( 1.0 - dteBgSrgb.g, 1e-4 ) );
    if ( dteDelta.b > 0.0 ) dteNeedA = max( dteNeedA, dteDelta.b / max( 1.0 - dteBgSrgb.b, 1e-4 ) );
    if ( dteDelta.r < 0.0 ) dteNeedA = max( dteNeedA, -dteDelta.r / max( dteBgSrgb.r, 1e-4 ) );
    if ( dteDelta.g < 0.0 ) dteNeedA = max( dteNeedA, -dteDelta.g / max( dteBgSrgb.g, 1e-4 ) );
    if ( dteDelta.b < 0.0 ) dteNeedA = max( dteNeedA, -dteDelta.b / max( dteBgSrgb.b, 1e-4 ) );
    float dteOutA = dteAlpha <= 1e-5 ? 0.0 : clamp( dteNeedA, dteAlpha, 1.0 );
    vec3 dteOutRgb = dteOutA <= 1e-5
      ? vec3( 0.0 )
      : clamp( ( dteTargetSrgb - ( 1.0 - dteOutA ) * dteBgSrgb ) / dteOutA, 0.0, 1.0 );
    gl_FragColor = vec4( dteOutRgb, dteOutA );
  }
#else
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
#endif
`;

function toLinearVec3(ref: SessionBlendOverlayOptions['referenceBackground']): THREE.Vector3 {
  if (ref instanceof THREE.Color) {
    return new THREE.Vector3(ref.r, ref.g, ref.b);
  }
  if (typeof ref === 'number') {
    const c = new THREE.Color(ref);
    return new THREE.Vector3(c.r, c.g, c.b);
  }
  return new THREE.Vector3(ref[0], ref[1], ref[2]);
}

/**
 * Ruling 538ko Step B: one-line session-only opt-in helper for additive or alpha-blended
 * overlay materials. In headset sessions (`TONE_MAPPING` defined), shapes the fragment
 * output in a single pass so that over `referenceBackground` it lands where desktop's
 * linear-light accumulation + ACES/sRGB grade lands. Desktop (`NoToneMapping`) executes
 * the unmodified `#else` branch (0 px change).
 */
export function attachSessionBlendOverlay<T extends THREE.Material>(
  material: T,
  options: SessionBlendOverlayOptions,
): T {
  const isAdditive = material.blending === THREE.AdditiveBlending;
  const refUniform = { value: toLinearVec3(options.referenceBackground) };
  material.userData.dteSessionBlendRefBg = refUniform;

  const prevCompile = material.onBeforeCompile;
  const prevCacheKey = material.customProgramCacheKey?.bind(material);
  const modeKey = isAdditive ? 'dte-session-blend-add-v1' : 'dte-session-blend-norm-v1';

  material.customProgramCacheKey = () => {
    const base = prevCacheKey ? prevCacheKey() : '';
    return base ? `${base}|${modeKey}` : modeKey;
  };

  material.onBeforeCompile = (shader, renderer) => {
    prevCompile?.call(material, shader, renderer);
    shader.uniforms.uDteSessionBlendRefBg = refUniform;
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${HELPER_PARS_GLSL}`)
      .replace(
        /#include <tonemapping_fragment>\s*#include <colorspace_fragment>/,
        isAdditive ? ADDITIVE_BLOCK_GLSL : NORMAL_BLOCK_GLSL,
      );
  };

  material.needsUpdate = true;
  return material;
}
