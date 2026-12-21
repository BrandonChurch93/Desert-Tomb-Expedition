// Guard: the soft glow ball round each gallery torch flame falls away all the way from its middle to its rim.
// It used to hold full strength over the inner 95% of its radius and drop to nothing in the last 5%
// (`smoothstep(0.0, 0.3, ndv)`), which drew a flat round disc with a hard edge behind the two end-wall torches.

import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { createGalleryTorchFires, TORCH_GLOW_FALLOFF_GLSL } from './torchFire';

const EXPECTED_TORCH_COUNT = 16;

interface GlowBallEntry {
  readonly mesh: THREE.Mesh;
  readonly fragment: string;
}

/** Collects every glow ball mesh (`gallery_torch_glow_ball` with `uGlowMap`) and its fragment shader. */
function collectGlowBalls(group: THREE.Object3D): GlowBallEntry[] {
  const entries: GlowBallEntry[] = [];
  group.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh || mesh.name !== 'gallery_torch_glow_ball') return;
    const material = mesh.material as THREE.ShaderMaterial;
    if (!material.uniforms || !material.uniforms.uGlowMap) return;
    entries.push({ mesh, fragment: material.fragmentShader });
  });
  return entries;
}

/** What the shader multiplies the glow map by: everything between `glow.a *` and `* uOpacity` in the halo line. */
function falloffTerm(fragment: string): string {
  const found = /float\s+halo\s*=\s*glow\.a\s*\*\s*(.+?)\s*\*\s*uOpacity\b[^;]*;/.exec(fragment);
  if (!found) throw new Error('the glow shader must set halo once, as glow.a * (falloff) * uOpacity ...');
  return found[1]!.trim();
}

/**
 * Accepts EITHER today's unbatched layout (16 plain glow meshes) OR the Ruling 538gn batched layout
 * (1 InstancedMesh with 16 slots), and proves every glow ball drawn takes TORCH_GLOW_FALLOFF_GLSL
 * with exactly one `float halo =` line.
 */
function assertGlowBallsUseExportedFalloff(group: THREE.Object3D): 'unbatched' | 'instanced' {
  const entries = collectGlowBalls(group);
  if (entries.length === 0) {
    throw new Error('Expected gallery_torch_glow_ball mesh(es), found 0');
  }
  const instancedFlags = entries.map((e) => e.mesh instanceof THREE.InstancedMesh);
  const allInstanced = instancedFlags.every(Boolean);
  const noneInstanced = instancedFlags.every((f) => !f);
  if (!allInstanced && !noneInstanced) {
    throw new Error('Torch glow balls mix instanced and plain meshes');
  }
  let mode: 'unbatched' | 'instanced';
  if (allInstanced) {
    if (entries.length !== 1) {
      throw new Error(`Expected 1 instanced gallery_torch_glow_ball mesh, got ${entries.length}`);
    }
    const inst = entries[0]!.mesh as THREE.InstancedMesh;
    if (inst.instanceMatrix.count !== EXPECTED_TORCH_COUNT) {
      throw new Error(
        `Expected ${EXPECTED_TORCH_COUNT} glow instance slots (instanceMatrix.count), got ${inst.instanceMatrix.count}`,
      );
    }
    mode = 'instanced';
  } else {
    if (entries.length !== EXPECTED_TORCH_COUNT) {
      throw new Error(`Expected ${EXPECTED_TORCH_COUNT} plain gallery_torch_glow_ball meshes, got ${entries.length}`);
    }
    mode = 'unbatched';
  }
  for (const { fragment } of entries) {
    const term = falloffTerm(fragment);
    if (term !== TORCH_GLOW_FALLOFF_GLSL) {
      throw new Error(`Expected glow falloff term "${TORCH_GLOW_FALLOFF_GLSL}", got "${term}"`);
    }
    const haloLines = fragment.match(/float\s+halo\s*=/g) ?? [];
    if (haloLines.length !== 1) {
      throw new Error(`Expected 1 halo line in glow shader, got ${haloLines.length}`);
    }
  }
  return mode;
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
    const rig = createGalleryTorchFires(7, []);
    try {
      const mode = assertGlowBallsUseExportedFalloff(rig.group);
      expect(['unbatched', 'instanced']).toContain(mode);
    } finally {
      rig.dispose();
    }
  });

  it('Ruling 538gn negative controls: accepts a 1x16 instanced glow ball and fails on missing mesh, 15 slots, or old smoothstep term', () => {
    const validShader = `void main() { vec4 glow = vec4(1.0); float ndv = 0.5; float halo = glow.a * ${TORCH_GLOW_FALLOFF_GLSL} * uOpacity; gl_FragColor = vec4(halo); }`;
    const oldShader = `void main() { vec4 glow = vec4(1.0); float ndv = 0.5; float halo = glow.a * smoothstep(0.0, 0.3, ndv) * uOpacity; gl_FragColor = vec4(halo); }`;
    const makeInstancedGroup = (slots: number, fragmentShader: string): THREE.Group => {
      const group = new THREE.Group();
      const mat = new THREE.ShaderMaterial({
        uniforms: { uGlowMap: { value: null } },
        fragmentShader,
      });
      const inst = new THREE.InstancedMesh(new THREE.BufferGeometry(), mat, slots);
      inst.name = 'gallery_torch_glow_ball';
      inst.count = 0; // dynamic lit count may be 0 while 16 slots are allocated
      group.add(inst);
      return group;
    };

    // Positive control: valid 1x16 instanced glow ball passes
    expect(assertGlowBallsUseExportedFalloff(makeInstancedGroup(EXPECTED_TORCH_COUNT, validShader))).toBe('instanced');

    // Negative control 1: rig with no glow mesh MUST fail
    expect(() => assertGlowBallsUseExportedFalloff(new THREE.Group())).toThrow(/found 0/);

    // Negative control 2: instanced glow mesh with 15 slots MUST fail
    expect(() => assertGlowBallsUseExportedFalloff(makeInstancedGroup(15, validShader))).toThrow(/Expected 16 glow instance slots/);

    // Negative control 3: glow shader with old smoothstep(0.0, 0.3, ndv) term MUST fail
    expect(() => assertGlowBallsUseExportedFalloff(makeInstancedGroup(EXPECTED_TORCH_COUNT, oldShader))).toThrow(
      /Expected glow falloff term/,
    );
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
