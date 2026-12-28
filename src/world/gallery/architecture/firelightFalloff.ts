// Gallery Hall polish on Merge 175: the firelight falls off more as fire does, and the plinths and the sand pour sit
// in it instead of on it.
//
// What read flat against the approved picture: with the torches lit, the beams over the burning bays were no
// brighter than the beams over the dark end; a pillar was about as bright at capital and foot as at the height of
// its flame; the plinths' sides were as bright at the sand as at the top, in the pale stone's own colour, so each
// read as a block set down on the sand; and the sand pour was one pale tone from crown to the thin sand at its foot,
// so it stood on the paving like a cut-out.
//
// Nothing here adds a map, a mesh, a triangle or a draw call. Each material gets one multiplier, worked out from the
// surface's own place in the hall:
//   - beam: more light over the burning torches of the beam's own side, falling off along the row to what it was;
//   - pillar: the same along the row (gentler), and a band at the height of the flame that fades to capital and foot;
//   - plinth: the sides shade down toward the sand and take the sand's warm colour there, as stone does that stands
//     in a drift;
//   - sand pour: its firelight shades down from the crown to the skirt and the thin sand on the paving, a little
//     more gold, so the pour has a form and a foot.
//
// Unlit stone stays as it was, to the pixel: on the hall's stone the multiplier comes in with the share of torches
// lit (none lit: exactly 1), and on the sand pour it is on the pour's firelight only, which is nothing while no torch
// burns. No term adds light.

import * as THREE from 'three';
import { GALLERY_TORCHES } from '../spec';

export type FirelightFalloffKind = 'beam' | 'pillar' | 'plinth';

/** The hall's floor (world/layout.json, area 7: y of the paving, m). */
export const FIRELIGHT_FLOOR_Y = -3.5;
/** The sand pour's mesh, as ../polish.ts names it. Its points lie round its own middle, y the height over the paving. */
export const FIRELIGHT_POUR_MESH = 'gallery_sand_mound';

export const FIRELIGHT_FALLOFF = {
  beam: {
    /** How far along the row a burning torch's share reaches (m, one sigma). Torches stand 3.5 m apart. */
    rowSigmaM: 1.6,
    /** Gain far from a burning torch of the beam's side (as it was), and over one. */
    low: 1.0,
    high: 1.9,
  },
  pillar: {
    rowSigmaM: 1.15,
    /** Gain along the row: far from a burning torch of the pillar's side, and at one. */
    rowLow: 0.86,
    rowHigh: 1.08,
    /** Gain up the shaft: far above or below the flame, and at its height; the height (m) and the band's sigma (m). */
    heightLow: 0.76,
    heightHigh: 1.12,
    flameY: -1.0,
    heightSigmaM: 1.5,
  },
  plinth: {
    /** How deep the drift stands against a plinth (m over the paving): the shade is deepest at this line. */
    sandLineM: 0.16,
    /** Share of the light kept at the sand line, and the height above it (m) at which all of it is back. */
    footKeep: 0.46,
    footReachM: 0.46,
    /** Colour the light takes at the foot (the hall's sand against the pale stone), its share there and its reach (m). */
    dust: [1.0, 0.8, 0.58] as readonly [number, number, number],
    dustShare: 0.75,
    dustReachM: 0.4,
    /** How much the two reaches wander along the plinth's sides (m either way). */
    wanderM: 0.07,
  },
  pour: {
    /** Share of the pour's firelight kept on the thin sand at its foot, and the height (m) at which all of it is back. */
    footKeep: 0.44,
    riseM: 0.3,
    /** Colour over the pour's firelight: a little more gold, as the approved picture has it. */
    tint: [1.0, 0.83, 0.64] as readonly [number, number, number],
  },
} as const;

/** No gain in this file is above this (the beam, over a burning torch). */
export const FIRELIGHT_FALLOFF_HIGHEST_GAIN = FIRELIGHT_FALLOFF.beam.high;

const KEY = 'hallfall175';
/** Where the multiplier goes in: just before the surface's light is written out. */
export const FIRELIGHT_FALLOFF_ANCHOR = '#include <opaque_fragment>';
/** Where the pour's multiplier goes in: after its firelight is worked out (../polish.ts), before the lights. */
export const FIRELIGHT_POUR_ANCHOR = '#include <lights_physical_fragment>';

const f = (n: number): string => (Number.isInteger(n) ? n.toFixed(1) : String(n));
const v3 = (c: readonly [number, number, number]): string => `vec3( ${f(c[0])}, ${f(c[1])}, ${f(c[2])} )`;

/** Share (0..1) of burning torches of a place's own side near it along the row. `uHallFallTorch`: x, z, 1 if lit. */
export function firelightRowGlsl(kind: 'beam' | 'pillar'): string {
  const sigma = FIRELIGHT_FALLOFF[kind].rowSigmaM;
  return `
uniform vec3 uHallFallTorch[ 16 ];
float hallFallRow( vec3 p ) {
  float row = 0.0;
  for ( int i = 0; i < 16; i ++ ) {
    vec3 t = uHallFallTorch[ i ];
    float dz = p.z - t.y;
    row += t.z * step( 0.0, p.x * t.x ) * exp( - dz * dz / ${f(2 * sigma * sigma)} );
  }
  return clamp( row, 0.0, 1.0 );
}`;
}

/**
 * The multiplier for a kind of surface, as shader lines. They end by scaling `outgoingLight`, and the scale is
 * exactly 1 while `uHallFallLit` (the share of torches lit) is 0.
 */
export function firelightFalloffGlsl(kind: FirelightFalloffKind): string {
  const F = FIRELIGHT_FALLOFF;
  if (kind === 'beam') {
    return `float hallFallGain = mix( ${f(F.beam.low)}, ${f(F.beam.high)}, hallFallRow( vHallFallPos ) );
        outgoingLight *= mix( 1.0, hallFallGain, uHallFallLit );`;
  }
  if (kind === 'pillar') {
    const P = F.pillar;
    return `float hallFallDy = vHallFallPos.y - ( ${f(P.flameY)} );
        float hallFallGain = mix( ${f(P.rowLow)}, ${f(P.rowHigh)}, vHallFallRow ) * mix( ${f(P.heightLow)}, ${f(P.heightHigh)}, exp( - hallFallDy * hallFallDy / ${f(2 * P.heightSigmaM * P.heightSigmaM)} ) );
        outgoingLight *= mix( 1.0, hallFallGain, uHallFallLit );`;
  }
  const P = F.plinth;
  return `float hallFallH = vHallFallPos.y - ( ${f(FIRELIGHT_FLOOR_Y + P.sandLineM)} ) + ${f(P.wanderM)} * sin( vHallFallPos.x * 5.1 + vHallFallPos.z * 3.3 ) * sin( vHallFallPos.z * 4.7 - vHallFallPos.x * 2.9 );
        vec3 hallFallGain = mix( ${f(P.footKeep)}, 1.0, smoothstep( 0.0, ${f(P.footReachM)}, hallFallH ) ) * mix( vec3( 1.0 ), ${v3(P.dust)}, ${f(P.dustShare)} * ( 1.0 - smoothstep( 0.0, ${f(P.dustReachM)}, hallFallH ) ) );
        outgoingLight *= mix( vec3( 1.0 ), hallFallGain, uHallFallLit );`;
}

/** The multiplier on the sand pour's firelight, as a shader line. `vHallPourPos`: the point in the pour's own frame. */
export function firelightPourGlsl(): string {
  const P = FIRELIGHT_FALLOFF.pour;
  return `totalEmissiveRadiance *= mix( ${f(P.footKeep)}, 1.0, smoothstep( 0.0, ${f(P.riseM)}, vHallPourPos.y ) ) * ${v3(P.tint)};`;
}

/** What the falloff reads of the hall's polish uniforms (../polish.ts keeps both as the torches are lit). */
export interface FirelightFalloffUniforms {
  /** x, z of each torch and 1 when it burns (16). */
  readonly uPoolTorch: { value: THREE.Vector3[] };
  /** Share of the torches lit (0..1). */
  readonly uBounce: { value: number };
}

/**
 * Puts the falloff into one of the hall's stone materials. Whatever wrapped the material before stays. The falloff
 * follows the torches that burn through the uniforms it is given.
 */
export function applyFirelightFalloff(
  material: THREE.MeshStandardMaterial,
  kind: FirelightFalloffKind,
  uniforms: FirelightFalloffUniforms,
): void {
  const byRow = kind === 'beam' || kind === 'pillar';
  const prevCompile = material.onBeforeCompile;
  const prevKey = material.customProgramCacheKey?.bind(material);
  material.customProgramCacheKey = () => `${prevKey ? prevKey() : 'std'}_${KEY}_${kind}`;
  material.onBeforeCompile = (shader, renderer) => {
    prevCompile.call(material, shader, renderer);
    const put = (source: string, at: string, before: string, after: string): string => {
      if (!source.includes(at)) throw new Error(`gallery firelight falloff (${kind}): the shader has no ${at}`);
      return source.replace(at, `${before}${at}${after}`);
    };
    shader.uniforms.uHallFallLit = uniforms.uBounce;
    if (byRow) shader.uniforms.uHallFallTorch = uniforms.uPoolTorch;
    // the pillar's share along the row is worked out at its points (a pillar is 1 m across: the share hardly changes
    // over it); the beam runs the hall's whole length on few points, so its share is worked out at each pixel
    const atPoints = kind === 'pillar';
    shader.vertexShader = put(
      shader.vertexShader,
      '#include <common>',
      '',
      `\nvarying vec3 vHallFallPos;${atPoints ? `\nvarying float vHallFallRow;${firelightRowGlsl('pillar')}` : ''}`,
    );
    shader.vertexShader = put(
      shader.vertexShader,
      '#include <project_vertex>',
      '',
      `
        vec4 hallFallW = vec4( transformed, 1.0 );
        #ifdef USE_INSTANCING
          hallFallW = instanceMatrix * hallFallW;
        #endif
        vHallFallPos = ( modelMatrix * hallFallW ).xyz;${atPoints ? '\n        vHallFallRow = hallFallRow( vHallFallPos );' : ''}`,
    );
    shader.fragmentShader = put(
      shader.fragmentShader,
      '#include <common>',
      '',
      `\nvarying vec3 vHallFallPos;\nuniform float uHallFallLit;${atPoints ? '\nvarying float vHallFallRow;' : kind === 'beam' ? firelightRowGlsl('beam') : ''}`,
    );
    shader.fragmentShader = put(
      shader.fragmentShader,
      FIRELIGHT_FALLOFF_ANCHOR,
      `${firelightFalloffGlsl(kind)}\n        `,
      '',
    );
  };
  material.needsUpdate = true;
}

/**
 * Shades the sand pour's firelight down to its foot. `material` is the pour's own (../polish.ts: a standard material
 * whose emissive is the firelight, nothing while no torch burns). Whatever wrapped it before stays.
 */
export function applySandPourGrounding(material: THREE.MeshStandardMaterial): void {
  const prevCompile = material.onBeforeCompile;
  const prevKey = material.customProgramCacheKey?.bind(material);
  material.customProgramCacheKey = () => `${prevKey ? prevKey() : 'std'}_${KEY}_pour`;
  material.onBeforeCompile = (shader, renderer) => {
    prevCompile.call(material, shader, renderer);
    const put = (source: string, at: string, before: string, after: string): string => {
      if (!source.includes(at)) throw new Error(`gallery firelight falloff (pour): the shader has no ${at}`);
      return source.replace(at, `${before}${at}${after}`);
    };
    shader.vertexShader = put(shader.vertexShader, '#include <common>', '', '\nvarying vec3 vHallPourPos;');
    shader.vertexShader = put(shader.vertexShader, '#include <begin_vertex>', '', '\nvHallPourPos = position;');
    shader.fragmentShader = put(shader.fragmentShader, '#include <common>', '', '\nvarying vec3 vHallPourPos;');
    shader.fragmentShader = put(shader.fragmentShader, FIRELIGHT_POUR_ANCHOR, `${firelightPourGlsl()}\n`, '');
  };
  material.needsUpdate = true;
}

/** Finds the sand pour under `root` and grounds it. True when it was found (a hall without the opening has none). */
export function groundSandPour(root: THREE.Object3D): boolean {
  const pour = root.getObjectByName(FIRELIGHT_POUR_MESH);
  if (!(pour instanceof THREE.Mesh) || !(pour.material instanceof THREE.MeshStandardMaterial)) return false;
  applySandPourGrounding(pour.material);
  return true;
}

// ---- the same sums on the processor, for the tests (and for anyone who wants to know what a place gets) ----

const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
const smoothstep = (e0: number, e1: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};

/** Share (0..1) of burning torches of the place's own side near it along the row: `hallFallRow` of the shader. */
export function firelightRowShare(
  kind: 'beam' | 'pillar',
  x: number,
  z: number,
  litFlags: readonly boolean[],
): number {
  const sigma = FIRELIGHT_FALLOFF[kind].rowSigmaM;
  let row = 0;
  for (const t of GALLERY_TORCHES) {
    if (!litFlags[t.index]) continue;
    if (x * t.firePoint[0] < 0) continue;
    const dz = z - t.firePoint[2];
    row += Math.exp(-(dz * dz) / (2 * sigma * sigma));
  }
  return Math.min(1, Math.max(0, row));
}

/** Share of the torches lit as the hall's polish keeps it (six lit: 1). */
export function firelightLitShare(litFlags: readonly boolean[]): number {
  return Math.min(1, litFlags.filter(Boolean).length / 6);
}

/** Gain on a beam's light at a place. */
export function firelightBeamGain(x: number, z: number, litFlags: readonly boolean[]): number {
  const gain = mix(FIRELIGHT_FALLOFF.beam.low, FIRELIGHT_FALLOFF.beam.high, firelightRowShare('beam', x, z, litFlags));
  return mix(1, gain, firelightLitShare(litFlags));
}

/** Gain on a pillar's light at a place. */
export function firelightPillarGain(x: number, y: number, z: number, litFlags: readonly boolean[]): number {
  const P = FIRELIGHT_FALLOFF.pillar;
  const dy = y - P.flameY;
  const gain =
    mix(P.rowLow, P.rowHigh, firelightRowShare('pillar', x, z, litFlags)) *
    mix(P.heightLow, P.heightHigh, Math.exp(-(dy * dy) / (2 * P.heightSigmaM * P.heightSigmaM)));
  return mix(1, gain, firelightLitShare(litFlags));
}

/** Gain (red, green, blue) on a plinth's light at a place on its side. */
export function firelightPlinthGain(
  x: number,
  y: number,
  z: number,
  litFlags: readonly boolean[],
): [number, number, number] {
  const P = FIRELIGHT_FALLOFF.plinth;
  const h = y - (FIRELIGHT_FLOOR_Y + P.sandLineM) + P.wanderM * Math.sin(x * 5.1 + z * 3.3) * Math.sin(z * 4.7 - x * 2.9);
  const keep = mix(P.footKeep, 1, smoothstep(0, P.footReachM, h));
  const dust = P.dustShare * (1 - smoothstep(0, P.dustReachM, h));
  const lit = firelightLitShare(litFlags);
  return [
    mix(1, keep * mix(1, P.dust[0], dust), lit),
    mix(1, keep * mix(1, P.dust[1], dust), lit),
    mix(1, keep * mix(1, P.dust[2], dust), lit),
  ];
}

/** Gain (red, green, blue) on the sand pour's firelight at a height over the paving (m). */
export function firelightPourGain(heightM: number): [number, number, number] {
  const P = FIRELIGHT_FALLOFF.pour;
  const keep = mix(P.footKeep, 1, smoothstep(0, P.riseM, heightM));
  return [keep * P.tint[0], keep * P.tint[1], keep * P.tint[2]];
}
