// The sand flood's bumped normal stays finite: three's own bump line is kept, with a fallback for degenerate fragments.

import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { FLOOD_NORMAL_KEY, floodFiniteNormalFragment, guardFloodBumpNormal } from './materials';

const BUMP_LINE = 'perturbNormalArb( - vViewPosition, normal, dHdxy_fwd(), faceDirection );';

describe('escape sand flood: finite bumped normal', () => {
  it("three's chunk still holds the bump line this guard replaces", () => {
    expect(THREE.ShaderChunk.normal_fragment_maps).toContain(`normal = ${BUMP_LINE}`);
  });

  it('keeps the bump line and falls back to the unperturbed normal only for a degenerate result', () => {
    const out = floodFiniteNormalFragment('#include <normal_fragment_begin>\n#include <normal_fragment_maps>\n');
    expect(out).toContain('#include <normal_fragment_begin>');
    expect(out).not.toContain('#include <normal_fragment_maps>');
    expect(out).toContain(`vec3 escFloodBumped = ${BUMP_LINE}`);
    expect(out).not.toContain(`normal = ${BUMP_LINE}`);
    expect(out).toContain('? escFloodBumped : escFloodPlain;');
    expect(out).toContain('? nonPerturbedNormal : vec3( 0.0, 0.0, 1.0 );');
  });

  it('is set on the material it is given alone, under its own program key', () => {
    const flood = new THREE.MeshStandardMaterial();
    const other = new THREE.MeshStandardMaterial();
    guardFloodBumpNormal(flood);
    expect(flood.customProgramCacheKey()).toBe(FLOOD_NORMAL_KEY);
    expect(other.customProgramCacheKey()).not.toBe(FLOOD_NORMAL_KEY);
    const shader = { fragmentShader: '#include <normal_fragment_maps>' };
    (flood.onBeforeCompile as unknown as (s: typeof shader) => void)(shader);
    expect(shader.fragmentShader).toContain('escFloodPlain');
    flood.dispose();
    other.dispose();
  });
});
