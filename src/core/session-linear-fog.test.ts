import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { installSessionLinearFogChunks } from './engine';

describe('installSessionLinearFogChunks (Ruling 538ko Step A)', () => {
  it('moves fog ahead of toneMapping in linear space when TONE_MAPPING is defined, suppresses post-colorspace fog, and is idempotent', () => {
    installSessionLinearFogChunks();
    const tmFirst = THREE.ShaderChunk.tonemapping_fragment;
    const fogFirst = THREE.ShaderChunk.fog_fragment;

    // Linear fog runs inside #if defined( TONE_MAPPING ) strictly before toneMapping( gl_FragColor.rgb )
    const tmIfIdx = tmFirst.indexOf('#if defined( TONE_MAPPING )');
    const fogMixIdx = tmFirst.indexOf('gl_FragColor.rgb = mix( gl_FragColor.rgb, dteFogLinear, dteFogFactor );');
    const tmCallIdx = tmFirst.indexOf('gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );');
    expect(tmIfIdx).toBeGreaterThanOrEqual(0);
    expect(fogMixIdx).toBeGreaterThan(tmIfIdx);
    expect(tmCallIdx).toBeGreaterThan(fogMixIdx);
    // Converts sRGB fogColor uniform back to linear working space via IEC 61966-2-1 EOTF
    expect(tmFirst).toContain('fogColor / 12.92');
    expect(tmFirst).toContain('pow( max( ( fogColor + 0.055 ) / 1.055, vec3( 0.0 ) ), vec3( 2.4 ) )');

    // Post-colorspace fog_fragment is gated off whenever TONE_MAPPING is defined (no double-fog)
    expect(fogFirst).toContain('#if !defined( TONE_MAPPING )');
    expect(fogFirst).toContain('gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );');

    // Calling a second time is a no-op
    installSessionLinearFogChunks();
    expect(THREE.ShaderChunk.tonemapping_fragment).toBe(tmFirst);
    expect(THREE.ShaderChunk.fog_fragment).toBe(fogFirst);
  });
});
