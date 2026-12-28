// Gallery Hall polish on Merge 172. Guards for ./hallVariety: the aisle flagstones, the sand drifts and the side walls
// no longer read the same from one end of the hall to the other, the change costs no map, mesh or uniform, and nothing
// in it can make unlit stone glow.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  applyHallVariety,
  HALL_SAND_MEAN_LINEAR,
  HALL_VARIETY,
  HALL_VARIETY_HIGHEST_GAIN,
  HALL_VARIETY_NOISE_GLSL,
  HALL_WALL_SLIDE_PER_M,
  hallVarietyAt,
  hallVarietyColourGlsl,
  hallVaryNoise,
  type HallVarietyKind,
} from './hallVariety';

const KINDS: readonly HallVarietyKind[] = ['floor', 'sand', 'wall'];

interface Shader {
  uniforms: Record<string, unknown>;
  vertexShader: string;
  fragmentShader: string;
}

/** The standard material's shader after the hall's variety is put in, as the renderer would get it. */
function compiled(kind: HallVarietyKind, material = new THREE.MeshStandardMaterial()): { shader: Shader; key: string } {
  applyHallVariety(material, kind);
  const shader: Shader = {
    uniforms: {},
    vertexShader: THREE.ShaderLib.standard.vertexShader,
    fragmentShader: THREE.ShaderLib.standard.fragmentShader,
  };
  (material.onBeforeCompile as unknown as (s: Shader, r: unknown) => void)(shader, {});
  return { shader, key: material.customProgramCacheKey() };
}

/** Places over a surface, 0.25 m apart: floor and sand across and along, the wall along and up. */
function places(kind: HallVarietyKind): [number, number, number][] {
  const out: [number, number, number][] = [];
  for (let z = -17; z <= 17; z += 0.25) {
    if (kind === 'wall') for (let y = 0; y <= 5.5; y += 0.25) out.push([0, y, z]);
    else for (let x = -4.25; x <= 4.25; x += 0.25) out.push([x, kind === 'sand' ? 0.2 : 0, z]);
  }
  return out;
}

const spread = (values: number[]): number => {
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  return Math.sqrt(values.reduce((a, b) => a + (b - mean) ** 2, 0) / values.length);
};

describe('the hall variety noise', () => {
  it('stays between 0 and 1 and uses its whole span', () => {
    let low = 1;
    let high = 0;
    for (let x = -40; x <= 40; x += 0.37) {
      for (let y = -40; y <= 40; y += 0.41) {
        const n = hallVaryNoise(x, y);
        low = Math.min(low, n);
        high = Math.max(high, n);
      }
    }
    expect(low).toBeGreaterThanOrEqual(0);
    expect(high).toBeLessThanOrEqual(1);
    expect(low).toBeLessThan(0.08);
    expect(high).toBeGreaterThan(0.92);
  });

  it('is smooth: no step between neighbours 1 mm apart, also across a whole-number line (no squares)', () => {
    let worst = 0;
    for (let k = -30; k <= 30; k++) {
      for (const t of [0.13, 0.5, 0.87]) {
        worst = Math.max(worst, Math.abs(hallVaryNoise(k - 0.0005, t + k) - hallVaryNoise(k + 0.0005, t + k)));
        worst = Math.max(worst, Math.abs(hallVaryNoise(t + k, k - 0.0005) - hallVaryNoise(t + k, k + 0.0005)));
      }
    }
    // the steepest the blend curve gets is 1.5 a unit: 1 mm of a unit moves the value by at most 0.0015
    expect(worst).toBeLessThan(0.002);
  });

  it('is blended in the shader with the smooth curve, never one value a square', () => {
    expect(HALL_VARIETY_NOISE_GLSL).toMatch(/w = w \* w \* \( 3\.0 - 2\.0 \* w \)/);
    for (const kind of KINDS) {
      // floor() appears only inside the noise; the surface lines read the smooth field
      expect(hallVarietyColourGlsl(kind)).not.toMatch(/floor\s*\(/);
      expect(hallVarietyColourGlsl(kind)).not.toMatch(/fract\s*\(/);
    }
  });
});

describe('the hall is not the same from end to end', () => {
  it.each(KINDS)('%s: tone, replaced share and relief all vary over the surface', (kind) => {
    const at = places(kind).map(([x, y, z]) => hallVarietyAt(kind, x, y, z));
    expect(spread(at.map((a) => a.tone))).toBeGreaterThan(0.045);
    expect(spread(at.map((a) => a.replaced))).toBeGreaterThan(0.05);
    expect(spread(at.map((a) => a.relief))).toBeGreaterThan(0.08);
  });

  it.each(KINDS)('%s: two places one bay (3.5 m) apart along the hall do not get the same tone', (kind) => {
    // the plinths, the pillars and the torches come every 3.5 m; the variety must not come round with them
    let same = 0;
    let count = 0;
    for (const [x, y, z] of places(kind)) {
      if (z + 3.5 > 17) continue;
      count += 1;
      if (Math.abs(hallVarietyAt(kind, x, y, z).tone - hallVarietyAt(kind, x, y, z + 3.5).tone) < 0.01) same += 1;
    }
    expect(count).toBeGreaterThan(1000);
    expect(same / count).toBeLessThan(0.2);
  });

  it('floor: the film of blown sand is thicker toward the drifts than on the middle line', () => {
    const mean = (xs: number[]): number => {
      let sum = 0;
      let n = 0;
      for (const x of xs) for (let z = -17; z <= 17; z += 0.1) (sum += hallVarietyAt('floor', x, 0, z).replaced), (n += 1);
      return sum / n;
    };
    const middle = mean([-0.3, 0, 0.3]);
    const sides = mean([-2.4, 2.4]);
    expect(sides).toBeGreaterThan(middle * 1.5);
    // and the middle of the aisle is mostly bare stone
    expect(middle).toBeLessThan(0.5 * HALL_VARIETY.floor.dustShare);
  });

  it('floor: the film fills joints (less relief where there is more film), bare stone keeps all its relief', () => {
    for (const [x, y, z] of places('floor')) {
      const a = hallVarietyAt('floor', x, y, z);
      expect(a.relief).toBeCloseTo(1 - (HALL_VARIETY.floor.dustFlatten * a.replaced) / HALL_VARIETY.floor.dustShare, 9);
      expect(a.relief).toBeGreaterThanOrEqual(1 - HALL_VARIETY.floor.dustFlatten - 1e-9);
      expect(a.relief).toBeLessThanOrEqual(1);
    }
  });

  it('sand: some stretches are swept nearly smooth and some keep the whole ripple', () => {
    const relief = places('sand').map(([x, y, z]) => hallVarietyAt('sand', x, y, z).relief);
    const swept = relief.filter((r) => r < 0.3).length / relief.length;
    const rippled = relief.filter((r) => r > 0.9).length / relief.length;
    expect(swept).toBeGreaterThan(0.1);
    expect(rippled).toBeGreaterThan(0.1);
  });

  it('wall: relief stands deeper than painted in some patches and worn in others; dust only at the foot', () => {
    const at = places('wall').map(([x, y, z]) => ({ y, ...hallVarietyAt('wall', x, y, z) }));
    expect(at.some((a) => a.relief > 1.2)).toBe(true);
    expect(at.some((a) => a.relief < 0.7)).toBe(true);
    for (const a of at) {
      expect(a.relief).toBeGreaterThanOrEqual(HALL_VARIETY.wall.reliefLow - 1e-9);
      expect(a.relief).toBeLessThanOrEqual(HALL_VARIETY.wall.reliefHigh + 1e-9);
      if (a.y >= HALL_VARIETY.wall.footDustToM) expect(a.replaced).toBe(0);
    }
    expect(at.filter((a) => a.y === 0).every((a) => a.replaced > 0.1)).toBe(true);
  });

  it('wall: the second side wall is slid along, so the two walls do not face each other with one pattern', () => {
    const { shader } = compiled('wall');
    expect(shader.vertexShader).toContain(`vHallVaryPos.z += ${HALL_WALL_SLIDE_PER_M} * instanceMatrix[ 3 ].x;`);
    // the walls stand 4.4 m either side of the middle line: 8.8 m apart, slid 27.28 m against each other
    const slide = HALL_WALL_SLIDE_PER_M * 8.8;
    let same = 0;
    let count = 0;
    for (const [, y, z] of places('wall')) {
      count += 1;
      // the right wall is turned half round, so its own z runs the other way
      if (Math.abs(hallVarietyAt('wall', 0, y, z).tone - hallVarietyAt('wall', 0, y, -z + slide).tone) < 0.01) same += 1;
    }
    expect(same / count).toBeLessThan(0.2);
  });
});

describe('unlit stone stays dark', () => {
  it.each(KINDS)('%s: the tone gain is never above the stated highest gain, and never below 0.7', (kind) => {
    let high = 0;
    let low = 9;
    for (const [x, , z] of places(kind)) {
      for (const y of kind === 'wall' ? [0, 0.3, 1.2, 2.7, 5.5] : [0, 0.2, 0.6]) {
        const tone = hallVarietyAt(kind, x, y, z).tone;
        high = Math.max(high, tone);
        low = Math.min(low, tone);
      }
    }
    expect(high).toBeLessThanOrEqual(HALL_VARIETY_HIGHEST_GAIN + 1e-9);
    expect(low).toBeGreaterThanOrEqual(0.7);
  });

  it('the numbers themselves cannot pass the highest gain', () => {
    const F = HALL_VARIETY.floor;
    const S = HALL_VARIETY.sand;
    const W = HALL_VARIETY.wall;
    expect(F.toneHigh + F.toneFine / 2).toBeLessThanOrEqual(HALL_VARIETY_HIGHEST_GAIN + 1e-9);
    expect(S.toneHigh + S.crestGain).toBeLessThanOrEqual(HALL_VARIETY_HIGHEST_GAIN + 1e-9);
    expect(W.toneHigh + W.runShare / 2).toBeLessThanOrEqual(HALL_VARIETY_HIGHEST_GAIN + 1e-9);
    expect(HALL_VARIETY_HIGHEST_GAIN).toBeLessThanOrEqual(1.12);
  });

  it('the dust colours are no brighter than the hall own sand, and no share replaced is above a half', () => {
    expect(HALL_VARIETY.floor.dustOfSand).toBeLessThanOrEqual(1);
    expect(HALL_VARIETY.wall.footDustOfSand).toBeLessThanOrEqual(0.5);
    expect(HALL_VARIETY.floor.dustShare).toBeLessThanOrEqual(0.5);
    expect(HALL_VARIETY.wall.footDustShare).toBeLessThanOrEqual(0.5);
    for (const c of HALL_SAND_MEAN_LINEAR) expect(c).toBeLessThan(0.5);
  });

  it.each(KINDS)('%s: the shader only multiplies or mixes the colour; it adds no light and no glow', (kind) => {
    const lines = hallVarietyColourGlsl(kind);
    const writes = lines.split('\n').filter((l) => /diffuseColor\.rgb\s*[+*\-/]?=/.test(l));
    expect(writes).toHaveLength(1);
    expect(writes[0]).toMatch(/^diffuseColor\.rgb = mix\( /);
    expect(lines).not.toMatch(/emissive|totalEmissiveRadiance|outgoingLight|gl_FragColor|reflectedLight/);
    // the dust colour rides under the material's own tint
    expect(writes[0]).toContain('diffuse * vec3(');
  });

  it.each(KINDS)('%s: the material keeps its glow, colour, maps and flags as they were', (kind) => {
    const material = new THREE.MeshStandardMaterial({ color: 0x806040, emissive: 0x010203 });
    const before = {
      color: material.color.getHex(),
      emissive: material.emissive.getHex(),
      emissiveIntensity: material.emissiveIntensity,
      transparent: material.transparent,
      depthWrite: material.depthWrite,
      side: material.side,
      name: material.name,
      type: material.type,
    };
    applyHallVariety(material, kind);
    expect({
      color: material.color.getHex(),
      emissive: material.emissive.getHex(),
      emissiveIntensity: material.emissiveIntensity,
      transparent: material.transparent,
      depthWrite: material.depthWrite,
      side: material.side,
      name: material.name,
      type: material.type,
    }).toEqual(before);
  });
});

describe('the variety costs no map, uniform, mesh or draw', () => {
  it.each(KINDS)('%s: no uniform set, no texture read, one varying', (kind) => {
    const { shader } = compiled(kind);
    expect(Object.keys(shader.uniforms)).toEqual([]);
    const plain = THREE.ShaderLib.standard.fragmentShader;
    const added = shader.fragmentShader.length - plain.length;
    expect(added).toBeGreaterThan(400);
    expect(added).toBeLessThan(2600);
    const count = (s: string, re: RegExp): number => (s.match(re) ?? []).length;
    expect(count(shader.fragmentShader, /texture2D\s*\(/g)).toBe(count(plain, /texture2D\s*\(/g));
    expect(count(shader.fragmentShader, /uniform /g)).toBe(count(plain, /uniform /g));
    expect(count(shader.fragmentShader, /varying vec3 vHallVaryPos;/g)).toBe(1);
    expect(count(shader.vertexShader, /varying vec3 vHallVaryPos;/g)).toBe(1);
    // two noise fields a pixel, no more
    expect(count(hallVarietyColourGlsl(kind), /hallVaryNoise\(/g)).toBe(2);
  });

  it.each(KINDS)('%s: the lines sit after the colour map and after the relief map', (kind) => {
    const { shader } = compiled(kind);
    const frag = shader.fragmentShader;
    expect(frag.indexOf('#include <map_fragment>')).toBeLessThan(frag.indexOf('float hallVaryTone'));
    expect(frag.indexOf('float hallVaryTone')).toBeLessThan(frag.indexOf('#include <color_fragment>'));
    expect(frag.indexOf('#include <normal_fragment_maps>')).toBeLessThan(frag.indexOf('nonPerturbedNormal, normal, hallVaryRelief'));
    expect(frag.indexOf('nonPerturbedNormal, normal, hallVaryRelief')).toBeLessThan(frag.indexOf('#include <lights_physical_fragment>'));
    expect(THREE.ShaderChunk.normal_fragment_begin).toContain('vec3 nonPerturbedNormal = normal;');
  });

  it('runs the earlier shader change first and adds to its program key', () => {
    const material = new THREE.MeshStandardMaterial();
    const order: string[] = [];
    material.onBeforeCompile = (shader) => {
      order.push('earlier');
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\n// earlier');
    };
    material.customProgramCacheKey = () => 'earlier_key';
    const { shader, key } = compiled('floor', material);
    expect(order).toEqual(['earlier']);
    expect(shader.fragmentShader).toContain('// earlier');
    expect(shader.fragmentShader).toContain('float hallVaryNoise');
    expect(key).toBe('earlier_key_hall_variety_r1_floor');
    expect(compiled('sand').key).not.toBe(compiled('wall').key);
  });

  it('says so plainly if a later three.js drops a line it hangs on', () => {
    const material = new THREE.MeshStandardMaterial();
    applyHallVariety(material, 'floor');
    const shader: Shader = { uniforms: {}, vertexShader: 'void main() {}', fragmentShader: 'void main() {}' };
    expect(() => (material.onBeforeCompile as unknown as (s: Shader, r: unknown) => void)(shader, {})).toThrow(
      /gallery hall variety \(floor\)/,
    );
  });
});

describe('the hall puts the variety on its three big surfaces and nowhere else', () => {
  const source = readFileSync(fileURLToPath(new URL('./loader.ts', import.meta.url)), 'utf8');

  it('floor, sand and the side walls each get their own kind, once', () => {
    expect(source.match(/applyHallVariety\(material, 'floor'\)/g)).toHaveLength(1);
    expect(source.match(/applyHallVariety\(material, 'sand'\)/g)).toHaveLength(1);
    expect(source.match(/applyHallVariety\(material, 'wall'\)/g)).toHaveLength(1);
    expect(source.match(/applyHallVariety\(/g)).toHaveLength(3);
    expect(source).toMatch(/if \(partName === 'wall_side'\) \{\s*\/\/[^\n]*\n\s*applyHallVariety\(material, 'wall'\);/);
  });

  it('comes after the sand edge feather and the south door threshold, which it must not undo', () => {
    expect(source.indexOf('applySandEdgeFeather(material);')).toBeLessThan(source.indexOf("applyHallVariety(material, 'sand')"));
    expect(source.indexOf('applySouthDoorThreshold(material);')).toBeLessThan(source.indexOf("applyHallVariety(material, 'floor')"));
  });
});
