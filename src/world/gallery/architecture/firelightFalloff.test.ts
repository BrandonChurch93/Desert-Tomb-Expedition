// Gallery Hall polish on Merge 175. Guards for ./firelightFalloff: with torches lit the beams are brighter over the
// burning bays and fall off along the row, the pillars are brightest at the height of the flame, the plinths' sides
// shade down into the sand, the sand pour shades down to its foot, and none of it changes the hall while no torch burns.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { GALLERY_SAND_HEAP } from '../polish';
import { GALLERY_TORCHES, LOOK_SAMPLE_TORCHES_LIT } from '../spec';
import {
  applyFirelightFalloff,
  applySandPourGrounding,
  FIRELIGHT_FALLOFF,
  FIRELIGHT_FALLOFF_ANCHOR,
  FIRELIGHT_FALLOFF_HIGHEST_GAIN,
  FIRELIGHT_FLOOR_Y,
  FIRELIGHT_POUR_ANCHOR,
  FIRELIGHT_POUR_MESH,
  firelightBeamGain,
  firelightFalloffGlsl,
  firelightLitShare,
  firelightPillarGain,
  firelightPlinthGain,
  firelightPourGain,
  firelightPourGlsl,
  firelightRowShare,
  groundSandPour,
  type FirelightFalloffKind,
  type FirelightFalloffUniforms,
} from './firelightFalloff';

const KINDS: readonly FirelightFalloffKind[] = ['beam', 'pillar', 'plinth'];
const NONE_LIT: readonly boolean[] = GALLERY_TORCHES.map(() => false);
const SIX_LIT = LOOK_SAMPLE_TORCHES_LIT;
/** The hall (world/layout.json, area 7). */
const HALL = { halfX: 4.4, zNear: -70.2, zFar: -104.5 };

interface Shader {
  uniforms: Record<string, unknown>;
  vertexShader: string;
  fragmentShader: string;
}

const plainShader = (): Shader => ({
  uniforms: {},
  vertexShader: THREE.ShaderLib.standard.vertexShader,
  fragmentShader: THREE.ShaderLib.standard.fragmentShader,
});
const compile = (material: THREE.Material, shader: Shader): void =>
  (material.onBeforeCompile as unknown as (s: Shader, r: unknown) => void)(shader, {});

/** A material something has wrapped before (as the gallery's fire light and its polish wrap the hall's stone). */
function wrappedMaterial(): THREE.MeshStandardMaterial {
  const material = new THREE.MeshStandardMaterial();
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      'outgoingLight *= 0.74; // wrapped before\n#include <opaque_fragment>',
    );
  };
  material.customProgramCacheKey = () => 'lit';
  return material;
}

const polishUniforms = (): FirelightFalloffUniforms => ({
  uPoolTorch: { value: Array.from({ length: 16 }, () => new THREE.Vector3(0, 0, 0)) },
  uBounce: { value: 0 },
});

function compiled(
  kind: FirelightFalloffKind,
  material = wrappedMaterial(),
): { shader: Shader; key: string; uniforms: FirelightFalloffUniforms } {
  const uniforms = polishUniforms();
  applyFirelightFalloff(material, kind, uniforms);
  const shader = plainShader();
  compile(material, shader);
  return { shader, key: material.customProgramCacheKey(), uniforms };
}

describe('the share of burning torches along a row', () => {
  it('is nothing while no torch burns, anywhere in the hall', () => {
    for (let z = HALL.zNear; z >= HALL.zFar; z -= 0.5) {
      for (const kind of ['beam', 'pillar'] as const) {
        expect(firelightRowShare(kind, -3.2, z, NONE_LIT)).toBe(0);
        expect(firelightRowShare(kind, 3.2, z, NONE_LIT)).toBe(0);
      }
    }
  });

  it('is whole at a burning torch and gone well before the far end', () => {
    const lit = GALLERY_TORCHES.filter((t) => SIX_LIT[t.index]);
    expect(lit).toHaveLength(6);
    for (const t of lit) {
      expect(firelightRowShare('beam', t.firePoint[0], t.firePoint[2], SIX_LIT)).toBeGreaterThan(0.99);
      expect(firelightRowShare('pillar', t.firePoint[0], t.firePoint[2], SIX_LIT)).toBeGreaterThan(0.99);
    }
    const lastLeft = lit.filter((t) => t.side === 'left').sort((a, b) => a.firePoint[2] - b.firePoint[2])[0]!;
    // one bay past the last burning torch the pillar has little of it, the beam (wider) a little more; two bays past, none
    expect(firelightRowShare('pillar', lastLeft.firePoint[0], lastLeft.firePoint[2] - 3.5, SIX_LIT)).toBeLessThan(0.02);
    expect(firelightRowShare('beam', lastLeft.firePoint[0], lastLeft.firePoint[2] - 3.5, SIX_LIT)).toBeLessThan(0.15);
    expect(firelightRowShare('beam', lastLeft.firePoint[0], lastLeft.firePoint[2] - 7, SIX_LIT)).toBeLessThan(0.001);
  });

  it('beam: holds along the burning bays (no dark gap between two torches); pillar: each torch has its own', () => {
    const left = GALLERY_TORCHES.filter((t) => SIX_LIT[t.index] && t.side === 'left');
    const mid = (left[0]!.firePoint[2] + left[1]!.firePoint[2]) / 2;
    expect(firelightRowShare('beam', -3.2, mid, SIX_LIT)).toBeGreaterThan(0.95);
    const pillarMid = firelightRowShare('pillar', -3.2, mid, SIX_LIT);
    expect(pillarMid).toBeLessThan(0.75);
    expect(pillarMid).toBeGreaterThan(0.4);
  });

  it('takes a torch of the other side for nothing', () => {
    const onlyRight = GALLERY_TORCHES.map((t) => t.side === 'right' && t.pillarNumber === 3);
    const z = GALLERY_TORCHES.find((t) => t.side === 'right' && t.pillarNumber === 3)!.firePoint[2];
    expect(firelightRowShare('beam', 3.2, z, onlyRight)).toBeGreaterThan(0.99);
    expect(firelightRowShare('beam', -3.2, z, onlyRight)).toBe(0);
  });

  it('never leaves 0..1 whatever burns', () => {
    const all = GALLERY_TORCHES.map(() => true);
    for (let z = HALL.zNear; z >= HALL.zFar; z -= 0.25) {
      for (const kind of ['beam', 'pillar'] as const) {
        const s = firelightRowShare(kind, 3.2, z, all);
        expect(s).toBeGreaterThanOrEqual(0);
        expect(s).toBeLessThanOrEqual(1);
      }
    }
  });
});

describe('the gains', () => {
  it('are exactly 1 everywhere on the stone while no torch burns: the dark hall is as it was', () => {
    expect(firelightLitShare(NONE_LIT)).toBe(0);
    for (let z = HALL.zNear; z >= HALL.zFar; z -= 0.5) {
      for (const x of [-3.95, -3.2, 3.2, 3.95]) {
        expect(firelightBeamGain(x, z, NONE_LIT)).toBe(1);
        for (let y = FIRELIGHT_FLOOR_Y; y <= 3; y += 0.5) {
          expect(firelightPillarGain(x, y, z, NONE_LIT)).toBe(1);
          expect(firelightPlinthGain(x, y, z, NONE_LIT)).toEqual([1, 1, 1]);
        }
      }
    }
  });

  it('beam: most over a burning torch, as it was along the dark end, never less than it was', () => {
    const t = GALLERY_TORCHES.find((x) => SIX_LIT[x.index])!;
    expect(firelightBeamGain(t.firePoint[0], t.firePoint[2], SIX_LIT)).toBeCloseTo(FIRELIGHT_FALLOFF.beam.high, 2);
    expect(firelightBeamGain(t.firePoint[0], -100, SIX_LIT)).toBeCloseTo(1, 6);
    expect(FIRELIGHT_FALLOFF.beam.low).toBe(1);
    let last = Infinity;
    for (let z = -84.35; z >= HALL.zFar; z -= 0.25) {
      const g = firelightBeamGain(-3.2, z, SIX_LIT);
      expect(g).toBeGreaterThanOrEqual(1);
      expect(g).toBeLessThanOrEqual(FIRELIGHT_FALLOFF.beam.high);
      // past the last burning torch it only ever falls
      expect(g).toBeLessThanOrEqual(last + 1e-9);
      last = g;
    }
  });

  it('pillar: strongest at the height of the flame, weaker at foot and capital, weaker again on a dark pillar', () => {
    const t = GALLERY_TORCHES.find((x) => SIX_LIT[x.index])!;
    const [x, , z] = t.firePoint;
    const flame = firelightPillarGain(x, FIRELIGHT_FALLOFF.pillar.flameY, z, SIX_LIT);
    const foot = firelightPillarGain(x, FIRELIGHT_FLOOR_Y, z, SIX_LIT);
    const capital = firelightPillarGain(x, 2.0, z, SIX_LIT);
    expect(flame).toBeGreaterThan(1.15);
    expect(foot).toBeLessThan(flame * 0.82);
    expect(capital).toBeLessThan(flame * 0.78);
    expect(firelightPillarGain(x, FIRELIGHT_FALLOFF.pillar.flameY, -100, SIX_LIT)).toBeLessThan(flame * 0.82);
    // nothing is put out: the darkest place on a pillar keeps more than six tenths
    expect(firelightPillarGain(x, 3.0, -100, SIX_LIT)).toBeGreaterThan(0.6);
  });

  it('plinth: the foot keeps the named share, the light is back by the named height, and is warm at the foot only', () => {
    const P = FIRELIGHT_FALLOFF.plinth;
    for (let x = 2.65; x <= 4.25; x += 0.2) {
      for (let z = -76; z >= -100; z -= 0.3) {
        const foot = firelightPlinthGain(x, FIRELIGHT_FLOOR_Y + P.sandLineM - P.wanderM, z, SIX_LIT);
        expect(foot[0]).toBeCloseTo(P.footKeep, 5);
        // warm: red kept, green less, blue least
        expect(foot[1]).toBeLessThan(foot[0]);
        expect(foot[2]).toBeLessThan(foot[1]);
        const top = firelightPlinthGain(x, FIRELIGHT_FLOOR_Y + P.sandLineM + P.footReachM + P.wanderM, z, SIX_LIT);
        for (const c of top) expect(c).toBeCloseTo(1, 9);
        // it only ever goes up with height, and never over 1
        let last = 0;
        for (let h = 0; h <= 0.7; h += 0.05) {
          const g = firelightPlinthGain(x, FIRELIGHT_FLOOR_Y + h, z, SIX_LIT);
          expect(g[0]).toBeGreaterThanOrEqual(last);
          for (const c of g) expect(c).toBeLessThanOrEqual(1 + 1e-9);
          last = g[0];
        }
      }
    }
    // a plinth is 0.7 m high: its top face, where the king stands, is past the shade
    expect(P.sandLineM + P.footReachM + P.wanderM).toBeLessThan(0.7);
    expect(P.dustReachM).toBeLessThanOrEqual(P.footReachM);
  });

  it('pour: the thin sand at its foot keeps the named share, the crown all of it, a little more gold throughout', () => {
    const P = FIRELIGHT_FALLOFF.pour;
    const foot = firelightPourGain(0);
    const crown = firelightPourGain(GALLERY_SAND_HEAP.crownM);
    expect(foot[0]).toBeCloseTo(P.footKeep * P.tint[0], 9);
    expect(crown[0]).toBeCloseTo(P.tint[0], 9);
    // the whole apron (never deeper than this) is in the shade; the upper half of the slope is not
    expect(firelightPourGain(GALLERY_SAND_HEAP.apronM)[0]).toBeLessThan(P.footKeep + 0.03);
    expect(P.riseM).toBeLessThan(GALLERY_SAND_HEAP.crownM / 2);
    for (const g of [foot, crown]) {
      expect(g[1]).toBeLessThan(g[0]);
      expect(g[2]).toBeLessThan(g[1]);
    }
    let last = 0;
    for (let h = -0.05; h <= 0.7; h += 0.02) {
      const g = firelightPourGain(h)[0];
      expect(g).toBeGreaterThanOrEqual(last);
      expect(g).toBeLessThanOrEqual(1);
      last = g;
    }
  });

  it('no gain is above the named highest, and only the beam and the pillar go above 1', () => {
    expect(FIRELIGHT_FALLOFF_HIGHEST_GAIN).toBeLessThanOrEqual(2);
    expect(FIRELIGHT_FALLOFF.beam.high).toBeLessThanOrEqual(FIRELIGHT_FALLOFF_HIGHEST_GAIN);
    expect(FIRELIGHT_FALLOFF.pillar.rowHigh * FIRELIGHT_FALLOFF.pillar.heightHigh).toBeLessThanOrEqual(
      FIRELIGHT_FALLOFF_HIGHEST_GAIN,
    );
    expect(Math.max(...FIRELIGHT_FALLOFF.plinth.dust)).toBeLessThanOrEqual(1);
    expect(Math.max(...FIRELIGHT_FALLOFF.pour.tint)).toBeLessThanOrEqual(1);
  });
});

describe('the falloff in the stone\'s shader', () => {
  it.each(KINDS)('%s: scales the light just before it is written out, by exactly 1 with no torch lit', (kind) => {
    const { shader } = compiled(kind);
    const lines = firelightFalloffGlsl(kind);
    const at = shader.fragmentShader.indexOf(lines);
    expect(at).toBeGreaterThan(0);
    expect(shader.fragmentShader.indexOf(FIRELIGHT_FALLOFF_ANCHOR)).toBeGreaterThan(at);
    // after whatever wrapped the material before
    expect(shader.fragmentShader.indexOf('// wrapped before')).toBeLessThan(at);
    // the one thing written to is the light going out, by multiplying, and the multiplier is mixed in from 1 by the
    // share of torches lit
    expect(lines.match(/outgoingLight/g)).toHaveLength(1);
    expect(lines).toMatch(/outgoingLight \*= mix\( (1\.0|vec3\( 1\.0 \)), hallFallGain, uHallFallLit \);$/);
    expect(lines).not.toMatch(/\+=|gl_FragColor|irradiance|radiance|diffuseColor|totalEmissiveRadiance/);
  });

  it.each(KINDS)('%s: the surface place comes from the instance and the model, in the vertex shader', (kind) => {
    const { shader } = compiled(kind);
    expect(shader.vertexShader).toContain('varying vec3 vHallFallPos;');
    expect(shader.fragmentShader).toContain('varying vec3 vHallFallPos;');
    expect(shader.vertexShader).toContain('hallFallW = instanceMatrix * hallFallW;');
    expect(shader.vertexShader).toContain('vHallFallPos = ( modelMatrix * hallFallW ).xyz;');
  });

  it('reads the polish uniforms it is given: the lit share always, the torches for beam and pillar only', () => {
    for (const kind of KINDS) {
      const { shader, uniforms } = compiled(kind);
      const byRow = kind === 'beam' || kind === 'pillar';
      expect(shader.uniforms.uHallFallLit).toBe(uniforms.uBounce);
      expect(shader.fragmentShader.split('uniform float uHallFallLit;')).toHaveLength(2);
      if (byRow) expect(shader.uniforms.uHallFallTorch).toBe(uniforms.uPoolTorch);
      else expect(shader.uniforms.uHallFallTorch).toBeUndefined();
      // declared once, in the shader that sums it: the pillar's at its points, the beam's at each pixel
      const both = shader.vertexShader + shader.fragmentShader;
      expect(both.split('uniform vec3 uHallFallTorch').length - 1).toBe(byRow ? 1 : 0);
    }
    expect(compiled('pillar').shader.vertexShader).toContain('vHallFallRow = hallFallRow( vHallFallPos );');
    expect(compiled('pillar').shader.fragmentShader).not.toContain('hallFallRow(');
    expect(compiled('beam').shader.fragmentShader).toContain('float hallFallRow( vec3 p )');
  });

  it('adds no map and no loop over anything but the sixteen torches', () => {
    const count = (s: string, what: string): number => s.split(what).length - 1;
    for (const kind of KINDS) {
      const plain = plainShader();
      compile(wrappedMaterial(), plain);
      const { shader } = compiled(kind);
      expect(count(shader.fragmentShader, 'texture2D')).toBe(count(plain.fragmentShader, 'texture2D'));
      expect(count(shader.fragmentShader, 'sampler2D')).toBe(count(plain.fragmentShader, 'sampler2D'));
      const loops = count(shader.vertexShader + shader.fragmentShader, 'for ( int i = 0; i < 16; i ++ )');
      expect(loops).toBe(kind === 'plinth' ? 0 : 1);
    }
  });

  it('keeps what wrapped the material before it, and gives each kind its own program', () => {
    const keys = new Set<string>();
    for (const kind of KINDS) {
      const { shader, key } = compiled(kind);
      expect(key).toBe(`lit_hallfall175_${kind}`);
      keys.add(key);
      expect(shader.fragmentShader).toContain('outgoingLight *= 0.74; // wrapped before');
    }
    expect(keys.size).toBe(KINDS.length);
  });
});

describe('the sand pour', () => {
  /** The pour's material as ../polish.ts makes it: the firelight is its emissive, scaled by what each point takes. */
  function pourMaterial(): THREE.MeshStandardMaterial {
    const material = new THREE.MeshStandardMaterial({ emissive: new THREE.Color(0.47, 0.234, 0.1), emissiveIntensity: 0 });
    material.customProgramCacheKey = () => 'gallery_sand_heap_bake_q3';
    material.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= vHeapBake * vColor.rgb;',
      );
    };
    return material;
  }

  it('scales the firelight only, after the pour has worked it out, from the height in the pour\'s own frame', () => {
    const material = pourMaterial();
    applySandPourGrounding(material);
    const shader = plainShader();
    compile(material, shader);
    const line = firelightPourGlsl();
    expect(line.startsWith('totalEmissiveRadiance *=')).toBe(true);
    expect(line).not.toMatch(/\+=|outgoingLight|gl_FragColor|diffuseColor/);
    const at = shader.fragmentShader.indexOf(line);
    expect(at).toBeGreaterThan(shader.fragmentShader.indexOf('totalEmissiveRadiance *= vHeapBake * vColor.rgb;'));
    expect(at).toBeLessThan(shader.fragmentShader.indexOf(FIRELIGHT_POUR_ANCHOR));
    expect(shader.fragmentShader.split(line)).toHaveLength(2);
    expect(shader.vertexShader).toContain('vHallPourPos = position;');
    expect(material.customProgramCacheKey()).toBe('gallery_sand_heap_bake_q3_hallfall175_pour');
    // no torch lit: the pour's firelight is nothing (emissiveIntensity 0), and nothing times anything is nothing
    expect(material.emissiveIntensity).toBe(0);
  });

  it('is found by its name under the opening, once; a hall without it is left alone', () => {
    const group = new THREE.Group();
    const material = pourMaterial();
    const pour = new THREE.Mesh(new THREE.BufferGeometry(), material);
    pour.name = FIRELIGHT_POUR_MESH;
    group.add(new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial()), pour);
    expect(groundSandPour(group)).toBe(true);
    expect(material.customProgramCacheKey()).toContain('hallfall175_pour');
    expect(groundSandPour(new THREE.Group())).toBe(false);
    const basic = new THREE.Group();
    const other = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial());
    other.name = FIRELIGHT_POUR_MESH;
    basic.add(other);
    expect(groundSandPour(basic)).toBe(false);
  });

  it('the name is the one ../polish.ts gives the pour', () => {
    const polish = readFileSync(fileURLToPath(new URL('../polish.ts', import.meta.url)), 'utf8');
    expect(polish).toContain(`mound.name = '${FIRELIGHT_POUR_MESH}';`);
    expect(polish).toContain("'#include <emissivemap_fragment>\\ntotalEmissiveRadiance *= vHeapBake * vColor.rgb;'");
  });
});

describe('the falloff in the hall as built', () => {
  const source = readFileSync(fileURLToPath(new URL('./loader.ts', import.meta.url)), 'utf8');

  it('the loader puts it on the plinths, the beams and the pillars, after the baked firelight, and grounds the pour', () => {
    const fire = source.indexOf('applyGalleryFireLight(material, {');
    expect(fire).toBeGreaterThan(0);
    for (const call of [
      "applyFirelightFalloff(material, 'plinth', polishUniforms);",
      'applyFirelightFalloff(material, partName, polishUniforms);',
      'groundSandPour(opening.group);',
    ]) {
      expect(source.split(call)).toHaveLength(2);
      expect(source.indexOf(call)).toBeGreaterThan(fire);
    }
    expect(source).toContain("if (partName === 'beam' || partName === 'pillar') applyFirelightFalloff(");
  });

  it('the lit share and the torch list are the ones the loader keeps up as torches are lit', () => {
    expect(source).toContain('setGalleryPolishLit(polishUniforms, litFlags);');
    const polish = readFileSync(fileURLToPath(new URL('../polish.ts', import.meta.url)), 'utf8');
    expect(polish).toContain('uniforms.uBounce.value = Math.min(1, litFlags.filter(Boolean).length / 6);');
    expect(polish).toContain('if (v) v.z = litFlags[t.index] ? 1 : 0;');
  });
});
