// Gallery Hall polish on Merge 175: the firelight falls off more as fire does, and the plinths and the sand pour sit
// in it instead of on it.
//
// What read flat against the approved picture: the baked firelight lay about as strong on the beams over a dark bay
// as over a burning torch, and as strong at a pillar's capital and foot as at the height of its flame; the plinths'
// sides were as bright at the sand as at the top, in the pale stone's own colour, so each read as a block set down on
// the sand; and the paving round the foot of the sand pour was the brightest stone in the hall, with the pour standing
// on it like a cut-out.
//
// Nothing here adds a map, a mesh, a triangle or a draw call. Each material gets one multiplier on the hall's BAKED
// firelight, worked out from the surface's own place in the hall:
//   - beam: more of it over a burning torch of the beam's own side, less along the stretches between and beyond;
//   - pillar: the same along the row (gentler), and a band at the height of the flame that fades to capital and foot;
//   - plinth: the sides shade down toward the sand and take the sand's warm colour there, as stone does that stands
//     in a drift;
//   - floor and sand: a soft round shade at the foot of the sand pour.
//
// Unlit stone stays as it was: the multiplier is on the baked firelight only, which is nothing while no torch burns.
// The walker's own torch (a live light) and the room mirror are not touched, and no term adds light.

import * as THREE from 'three';
import { GALLERY_SAND_CONE, GALLERY_TORCHES } from '../spec';

export type FirelightFalloffKind = 'beam' | 'pillar' | 'plinth' | 'floor';

/** The hall's floor (world/layout.json, area 7: y of the paving, m). */
export const FIRELIGHT_FLOOR_Y = -3.5;

export const FIRELIGHT_FALLOFF = {
  /** How far along the row a burning torch's share reaches (m, one sigma). Torches stand 3.5 m apart. */
  rowSigmaM: 1.15,
  beam: {
    /** Gain on the baked firelight far from a burning torch of the beam's side, and right over one. */
    low: 0.7,
    high: 1.85,
  },
  pillar: {
    /** Gain along the row: far from a burning torch of the pillar's side, and at one. */
    rowLow: 0.84,
    rowHigh: 1.1,
    /** Gain up the shaft: far above or below the flame, and at its height; the height (m) and the band's sigma (m). */
    heightLow: 0.74,
    heightHigh: 1.14,
    flameY: -1.0,
    heightSigmaM: 1.5,
  },
  plinth: {
    /** Share of the firelight kept at the very foot, and the height (m above the paving) at which all of it is back. */
    footKeep: 0.46,
    footReachM: 0.52,
    /** Colour the light takes at the foot (the hall's sand against the pale stone), its share there and its reach (m). */
    dust: [1.0, 0.8, 0.58] as readonly [number, number, number],
    dustShare: 0.75,
    dustReachM: 0.44,
    /** How much the two reaches wander along the plinth's sides (m either way). */
    wanderM: 0.07,
  },
  pour: {
    /** Middle of the sand pour on the floor (x, z). */
    at: [GALLERY_SAND_CONE.centre[0], GALLERY_SAND_CONE.centre[2]] as readonly [number, number],
    /** Share of the firelight kept at the foot of the pour, and between which distances from its middle it comes back (m). */
    keep: 0.56,
    fromM: 0.5,
    toM: 1.55,
    /** How far the round edge wanders (m either way). */
    wanderM: 0.07,
  },
} as const;

/** No gain in this file is above this (the beam, right over a burning torch). */
export const FIRELIGHT_FALLOFF_HIGHEST_GAIN = FIRELIGHT_FALLOFF.beam.high;

const KEY = 'hallfall175';
/** The line of the gallery's fire-light shader that hands the baked firelight to the surface (../lighting.ts). */
export const FIRELIGHT_FALLOFF_ANCHOR = 'irradiance += galleryLight * uGalleryGain';

const f = (n: number): string => (Number.isInteger(n) ? n.toFixed(1) : String(n));
const v3 = (c: readonly [number, number, number]): string => `vec3( ${f(c[0])}, ${f(c[1])}, ${f(c[2])} )`;

/** Share (0..1) of burning torches of a place's own side near it along the row. `uHallFallTorch`: x, z, 1 if lit. */
export const FIRELIGHT_ROW_GLSL = `
uniform vec3 uHallFallTorch[ 16 ];
float hallFallRow( vec3 p ) {
  float row = 0.0;
  for ( int i = 0; i < 16; i ++ ) {
    vec3 t = uHallFallTorch[ i ];
    float dz = p.z - t.y;
    row += t.z * step( 0.0, p.x * t.x ) * exp( - dz * dz / ${f(2 * FIRELIGHT_FALLOFF.rowSigmaM * FIRELIGHT_FALLOFF.rowSigmaM)} );
  }
  return clamp( row, 0.0, 1.0 );
}`;

/** The multiplier on the baked firelight for a kind of surface, as shader lines (they end by scaling `galleryLight`). */
export function firelightFalloffGlsl(kind: FirelightFalloffKind): string {
  const F = FIRELIGHT_FALLOFF;
  if (kind === 'beam') {
    return `galleryLight *= mix( ${f(F.beam.low)}, ${f(F.beam.high)}, hallFallRow( vHallFallPos ) );`;
  }
  if (kind === 'pillar') {
    const P = F.pillar;
    return `float hallFallDy = vHallFallPos.y - ( ${f(P.flameY)} );
        galleryLight *= mix( ${f(P.rowLow)}, ${f(P.rowHigh)}, vHallFallRow ) * mix( ${f(P.heightLow)}, ${f(P.heightHigh)}, exp( - hallFallDy * hallFallDy / ${f(2 * P.heightSigmaM * P.heightSigmaM)} ) );`;
  }
  if (kind === 'plinth') {
    const P = F.plinth;
    return `float hallFallH = vHallFallPos.y - ( ${f(FIRELIGHT_FLOOR_Y)} ) + ${f(P.wanderM)} * sin( vHallFallPos.x * 5.1 + vHallFallPos.z * 3.3 ) * sin( vHallFallPos.z * 4.7 - vHallFallPos.x * 2.9 );
        galleryLight *= mix( ${f(P.footKeep)}, 1.0, smoothstep( 0.0, ${f(P.footReachM)}, hallFallH ) ) * mix( vec3( 1.0 ), ${v3(P.dust)}, ${f(P.dustShare)} * ( 1.0 - smoothstep( 0.0, ${f(P.dustReachM)}, hallFallH ) ) );`;
  }
  const P = F.pour;
  return `float hallFallD = length( vHallFallPos.xz - vec2( ${f(P.at[0])}, ${f(P.at[1])} ) ) + ${f(P.wanderM)} * sin( vHallFallPos.x * 4.3 + 1.1 ) * sin( vHallFallPos.z * 3.7 + 0.4 );
        galleryLight *= mix( ${f(P.keep)}, 1.0, smoothstep( ${f(P.fromM)}, ${f(P.toM)}, hallFallD ) );`;
}

/** The uniform the beam and the pillar read: the polish uniforms' own list of torches (x, z, 1 if lit). */
export interface FirelightFalloffTorches {
  value: THREE.Vector3[];
}

/**
 * Puts the falloff into a material that already carries the gallery's baked firelight (`applyGalleryFireLight` ran
 * on it first; everything else that wraps the material may come before or after). `torches` is needed for the beam
 * and the pillar: the list `setGalleryPolishLit` keeps (`uPoolTorch`), so the falloff follows the torches that burn.
 */
export function applyFirelightFalloff(
  material: THREE.MeshStandardMaterial,
  kind: FirelightFalloffKind,
  torches?: FirelightFalloffTorches,
): void {
  const byRow = kind === 'beam' || kind === 'pillar';
  if (byRow && !torches) throw new Error(`gallery firelight falloff (${kind}): no list of torches`);
  const prevCompile = material.onBeforeCompile;
  const prevKey = material.customProgramCacheKey?.bind(material);
  material.customProgramCacheKey = () => `${prevKey ? prevKey() : 'std'}_${KEY}_${kind}`;
  material.onBeforeCompile = (shader, renderer) => {
    prevCompile.call(material, shader, renderer);
    const put = (source: string, at: string, before: string, after: string): string => {
      if (!source.includes(at)) throw new Error(`gallery firelight falloff (${kind}): the shader has no ${at}`);
      return source.replace(at, `${before}${at}${after}`);
    };
    if (byRow) shader.uniforms.uHallFallTorch = torches!;
    // the pillar's share along the row is worked out at its points (a pillar is 1 m across: the share hardly changes
    // over it); the beam runs the hall's whole length on few points, so its share is worked out at each pixel
    const atPoints = kind === 'pillar';
    shader.vertexShader = put(
      shader.vertexShader,
      '#include <common>',
      '',
      `\nvarying vec3 vHallFallPos;${atPoints ? `\nvarying float vHallFallRow;${FIRELIGHT_ROW_GLSL}` : ''}`,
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
      `\nvarying vec3 vHallFallPos;${atPoints ? '\nvarying float vHallFallRow;' : kind === 'beam' ? FIRELIGHT_ROW_GLSL : ''}`,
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

// ---- the same sums on the processor, for the tests (and for anyone who wants to know what a place gets) ----

const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
const smoothstep = (e0: number, e1: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};

/** Share (0..1) of burning torches of the place's own side near it along the row: `hallFallRow` of the shader. */
export function firelightRowShare(x: number, z: number, litFlags: readonly boolean[]): number {
  let row = 0;
  for (const t of GALLERY_TORCHES) {
    if (!litFlags[t.index]) continue;
    if (x * t.firePoint[0] < 0) continue;
    const dz = z - t.firePoint[2];
    row += Math.exp(-(dz * dz) / (2 * FIRELIGHT_FALLOFF.rowSigmaM * FIRELIGHT_FALLOFF.rowSigmaM));
  }
  return Math.min(1, Math.max(0, row));
}

/** Gain on the baked firelight at a place on a beam. */
export function firelightBeamGain(x: number, z: number, litFlags: readonly boolean[]): number {
  return mix(FIRELIGHT_FALLOFF.beam.low, FIRELIGHT_FALLOFF.beam.high, firelightRowShare(x, z, litFlags));
}

/** Gain on the baked firelight at a place on a pillar. */
export function firelightPillarGain(x: number, y: number, z: number, litFlags: readonly boolean[]): number {
  const P = FIRELIGHT_FALLOFF.pillar;
  const dy = y - P.flameY;
  return (
    mix(P.rowLow, P.rowHigh, firelightRowShare(x, z, litFlags)) *
    mix(P.heightLow, P.heightHigh, Math.exp(-(dy * dy) / (2 * P.heightSigmaM * P.heightSigmaM)))
  );
}

/** Gain (red, green, blue) on the baked firelight at a place on a plinth's side. */
export function firelightPlinthGain(x: number, y: number, z: number): [number, number, number] {
  const P = FIRELIGHT_FALLOFF.plinth;
  const h = y - FIRELIGHT_FLOOR_Y + P.wanderM * Math.sin(x * 5.1 + z * 3.3) * Math.sin(z * 4.7 - x * 2.9);
  const keep = mix(P.footKeep, 1, smoothstep(0, P.footReachM, h));
  const dust = P.dustShare * (1 - smoothstep(0, P.dustReachM, h));
  return [keep * mix(1, P.dust[0], dust), keep * mix(1, P.dust[1], dust), keep * mix(1, P.dust[2], dust)];
}

/** Gain on the baked firelight at a place on the paving or the sand, from the shade at the foot of the sand pour. */
export function firelightPourGain(x: number, z: number): number {
  const P = FIRELIGHT_FALLOFF.pour;
  const d = Math.hypot(x - P.at[0], z - P.at[1]) + P.wanderM * Math.sin(x * 4.3 + 1.1) * Math.sin(z * 3.7 + 0.4);
  return mix(P.keep, 1, smoothstep(P.fromM, P.toM, d));
}
