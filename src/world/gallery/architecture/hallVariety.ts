// Gallery Hall polish on Merge 172: less sameness on the aisle flagstones, the sand drifts and the side walls.
//
// What was the same everywhere: the floor's, the sand's and the side walls' maps are tiles laid end to end down a
// 34.3 m hall, so the same five courses of flagstone, the same wind ripple and the same mural panel come round again
// every few metres, each at the same strength. Nothing here adds a map, a mesh, a triangle, a draw call or a uniform:
// each of the three materials gets a few lines of shader worked out from the surface's own place in the hall (smooth
// noise, so no squares), which
//   - floor: lets some stretches of paving read deeper and others paler and warmer, and lays a thin film of blown sand
//     over the stones in tongues that run along the aisle and thicken toward the drifts (the joints fill there);
//   - sand: sweeps some stretches smooth (the ripple of the colour map and of the relief map both fade there) and
//     leaves the ripple in others, with a slow change of tone, and a little more gold on the drifts' high backs;
//   - wall: weathers the mural and the dado in big faded and sooted patches with thin runs down the wall, lets the
//     carved relief stand deeper in some patches and worn in others, and dusts the foot of the dado with sand.
//
// Unlit stone stays dark: every term multiplies the surface's own colour (highest gain HALL_VARIETY_HIGHEST_GAIN) or
// mixes it toward a dust colour no brighter than the hall's own sand; nothing is added, nothing glows.

import * as THREE from 'three';

export type HallVarietyKind = 'floor' | 'sand' | 'wall';

/** No tone gain in this file is above this. */
export const HALL_VARIETY_HIGHEST_GAIN = 1.12;

/**
 * The hall's own sand, mean of `sand_albedo.png` in linear light (MEASURED on Merge 172: 0.4589, 0.3846, 0.2922).
 * The film of blown sand on the paving and the swept stretches of the drifts use it, under the material's own tint.
 */
export const HALL_SAND_MEAN_LINEAR: readonly [number, number, number] = [0.459, 0.385, 0.292];

export const HALL_VARIETY = {
  floor: {
    /** Big patches of deeper and paler paving: size across and along the hall (m). */
    bigM: [2.3, 3.7] as readonly [number, number],
    /** Tongues of blown sand: narrow across, long along the aisle (m). */
    tongueM: [0.9, 2.9] as readonly [number, number],
    toneLow: 0.76,
    toneHigh: 1.1,
    /** Share of the tongue noise in the tone (half of it either way). */
    toneFine: 0.04,
    /** The film of sand starts and is full at these values of tongue noise plus the edge lean. */
    dustFrom: 0.5,
    dustTo: 0.86,
    /** How much nearer the drifts the film gets (added toward the hall's sides), and between which |x| (m). */
    dustEdgeLean: 0.32,
    dustEdgeFromM: 0.9,
    dustEdgeToM: 2.3,
    /** Most of the stone's colour the film replaces, and its colour as a share of the hall's own sand. */
    dustShare: 0.46,
    dustOfSand: 0.9,
    /** Most of the joints' and chips' relief the film fills. */
    dustFlatten: 0.65,
  },
  sand: {
    /** Swept and rippled stretches: size across and along (m). */
    bigM: [1.3, 2.3] as readonly [number, number],
    /** Slow change of tone (m). */
    toneM: [0.7, 1.1] as readonly [number, number],
    toneLow: 0.84,
    toneHigh: 1.1,
    sweptFrom: 0.36,
    sweptTo: 0.72,
    /** Most of the colour map's ripple and of the relief map's ripple a swept stretch loses. */
    sweptColourShare: 0.8,
    sweptFlatten: 0.85,
    /** A little more light on the drifts' high backs: gain, and between which heights over the paving (m). */
    crestGain: 0.02,
    crestFromM: 0.12,
    crestToM: 0.5,
  },
  wall: {
    /** Faded and sooted patches: size along the wall and up it (m). */
    bigM: [3.3, 2.3] as readonly [number, number],
    /** Runs down the wall: narrow along, long up (m). */
    runM: [0.42, 2.6] as readonly [number, number],
    toneLow: 0.78,
    toneHigh: 1.06,
    /** Share of the runs in the tone (half of it either way). */
    runShare: 0.12,
    /** Carved relief: least and most of the relief map kept (1 = as painted). */
    reliefLow: 0.55,
    reliefHigh: 1.35,
    /** Sand dust at the foot of the dado: gone by this height (m), most of the colour it replaces, its colour. */
    footDustToM: 0.55,
    footDustShare: 0.4,
    footDustOfSand: 0.42,
  },
} as const;

/** Where each noise field starts, so the three surfaces and the two fields of one surface do not line up. */
const OFFSETS = {
  floor: [
    [17.3, 5.1],
    [3.7, 41.9],
  ],
  sand: [
    [29.4, 11.8],
    [7.9, 63.2],
  ],
  wall: [
    [51.6, 23.7],
    [13.1, 87.4],
  ],
} as const;

/** How far along the wall the second side wall's pattern is slid, per metre its placing lies from the middle line. */
export const HALL_WALL_SLIDE_PER_M = 3.1;

const f = (v: number): string => (Number.isInteger(v) ? v.toFixed(1) : String(v));
const v2 = (a: readonly [number, number]): string => `vec2( ${f(a[0])}, ${f(a[1])} )`;
const v3 = (a: readonly [number, number, number], k = 1): string =>
  `vec3( ${f(+(a[0] * k).toFixed(4))}, ${f(+(a[1] * k).toFixed(4))}, ${f(+(a[2] * k).toFixed(4))} )`;
const inv = (a: readonly [number, number]): string => `vec2( ${f(+(1 / a[0]).toFixed(5))}, ${f(+(1 / a[1]).toFixed(5))} )`;

/** Smooth noise, 0 to 1: four hashed corners blended with a smooth curve, so it has no squares and no seams. */
export const HALL_VARIETY_NOISE_GLSL = `
varying vec3 vHallVaryPos;
float hallVaryHash( vec2 p ) {
  vec3 p3 = fract( vec3( p.xyx ) * 0.1031 );
  p3 += dot( p3, p3.yzx + 33.33 );
  return fract( ( p3.x + p3.y ) * p3.z );
}
float hallVaryNoise( vec2 p ) {
  vec2 i = floor( p );
  vec2 w = fract( p );
  w = w * w * ( 3.0 - 2.0 * w );
  return mix(
    mix( hallVaryHash( i ), hallVaryHash( i + vec2( 1.0, 0.0 ) ), w.x ),
    mix( hallVaryHash( i + vec2( 0.0, 1.0 ) ), hallVaryHash( i + vec2( 1.0, 1.0 ) ), w.x ),
    w.y );
}`;

/** The lines put after the colour map is read, by surface. Each leaves `hallVaryRelief` for the relief step. */
export function hallVarietyColourGlsl(kind: HallVarietyKind): string {
  if (kind === 'floor') {
    const P = HALL_VARIETY.floor;
    return `
float hallVaryBig = hallVaryNoise( vHallVaryPos.xz * ${inv(P.bigM)} + ${v2(OFFSETS.floor[0])} );
float hallVaryTongue = hallVaryNoise( vHallVaryPos.xz * ${inv(P.tongueM)} + ${v2(OFFSETS.floor[1])} );
float hallVaryTone = mix( ${f(P.toneLow)}, ${f(P.toneHigh)}, smoothstep( 0.2, 0.8, hallVaryBig ) ) + ${f(P.toneFine)} * ( hallVaryTongue - 0.5 );
float hallVaryDust = smoothstep( ${f(P.dustFrom)}, ${f(P.dustTo)}, hallVaryTongue + ${f(P.dustEdgeLean)} * smoothstep( ${f(P.dustEdgeFromM)}, ${f(P.dustEdgeToM)}, abs( vHallVaryPos.x ) ) );
diffuseColor.rgb = mix( diffuseColor.rgb * hallVaryTone, diffuse * ${v3(HALL_SAND_MEAN_LINEAR, P.dustOfSand)}, ${f(P.dustShare)} * hallVaryDust );
float hallVaryRelief = 1.0 - ${f(P.dustFlatten)} * hallVaryDust;`;
  }
  if (kind === 'sand') {
    const P = HALL_VARIETY.sand;
    return `
float hallVaryBig = hallVaryNoise( vHallVaryPos.xz * ${inv(P.bigM)} + ${v2(OFFSETS.sand[0])} );
float hallVaryFine = hallVaryNoise( vHallVaryPos.xz * ${inv(P.toneM)} + ${v2(OFFSETS.sand[1])} );
float hallVarySwept = smoothstep( ${f(P.sweptFrom)}, ${f(P.sweptTo)}, hallVaryBig );
float hallVaryTone = mix( ${f(P.toneLow)}, ${f(P.toneHigh)}, hallVaryFine ) + ${f(P.crestGain)} * smoothstep( ${f(P.crestFromM)}, ${f(P.crestToM)}, vHallVaryPos.y );
diffuseColor.rgb = mix( diffuseColor.rgb, diffuse * ${v3(HALL_SAND_MEAN_LINEAR)}, ${f(P.sweptColourShare)} * hallVarySwept ) * hallVaryTone;
float hallVaryRelief = 1.0 - ${f(P.sweptFlatten)} * hallVarySwept;`;
  }
  const P = HALL_VARIETY.wall;
  return `
vec2 hallVaryWallAt = vec2( vHallVaryPos.z + vHallVaryPos.x, vHallVaryPos.y );
float hallVaryBig = hallVaryNoise( hallVaryWallAt * ${inv(P.bigM)} + ${v2(OFFSETS.wall[0])} );
float hallVaryRun = hallVaryNoise( hallVaryWallAt * ${inv(P.runM)} + ${v2(OFFSETS.wall[1])} );
float hallVaryPatch = smoothstep( 0.2, 0.8, hallVaryBig );
float hallVaryTone = mix( ${f(P.toneLow)}, ${f(P.toneHigh)}, hallVaryPatch ) + ${f(P.runShare)} * ( hallVaryRun - 0.5 );
float hallVaryFoot = ( 1.0 - smoothstep( 0.0, ${f(P.footDustToM)}, vHallVaryPos.y ) ) * ( 0.35 + 0.65 * hallVaryRun );
diffuseColor.rgb = mix( diffuseColor.rgb * hallVaryTone, diffuse * ${v3(HALL_SAND_MEAN_LINEAR, P.footDustOfSand)}, ${f(P.footDustShare)} * hallVaryFoot );
float hallVaryRelief = mix( ${f(P.reliefLow)}, ${f(P.reliefHigh)}, hallVaryPatch );`;
}

/** The line put after the relief map is read: the surface's own flat normal and the mapped one, by `hallVaryRelief`. */
export const HALL_VARIETY_RELIEF_GLSL = `
normal = normalize( mix( nonPerturbedNormal, normal, hallVaryRelief ) );`;

/** The lines put in the vertex shader: the surface's own place, and the second side wall slid along. */
export function hallVarietyVertexGlsl(kind: HallVarietyKind): string {
  if (kind !== 'wall') return '\nvHallVaryPos = position;';
  return `
vHallVaryPos = position;
#ifdef USE_INSTANCING
  vHallVaryPos.z += ${f(HALL_WALL_SLIDE_PER_M)} * instanceMatrix[ 3 ].x;
#endif`;
}

const KEY = 'hall_variety_r1';

/**
 * Give one of the hall's three big surfaces its variety. Runs after every earlier change to the material's shader
 * (it calls the one before it first and adds to the program key), reads no texture and sets no uniform.
 */
export function applyHallVariety(material: THREE.MeshStandardMaterial, kind: HallVarietyKind): void {
  const prevCompile = material.onBeforeCompile;
  const prevKey = material.customProgramCacheKey?.bind(material);
  material.customProgramCacheKey = () => `${prevKey ? prevKey() : 'std'}_${KEY}_${kind}`;
  material.onBeforeCompile = (shader, renderer) => {
    prevCompile.call(material, shader, renderer);
    const put = (source: string, after: string, lines: string): string => {
      if (!source.includes(after)) throw new Error(`gallery hall variety (${kind}): the shader has no ${after}`);
      return source.replace(after, `${after}${lines}`);
    };
    shader.vertexShader = put(shader.vertexShader, '#include <common>', '\nvarying vec3 vHallVaryPos;');
    shader.vertexShader = put(shader.vertexShader, '#include <begin_vertex>', hallVarietyVertexGlsl(kind));
    shader.fragmentShader = put(shader.fragmentShader, '#include <common>', HALL_VARIETY_NOISE_GLSL);
    shader.fragmentShader = put(shader.fragmentShader, '#include <map_fragment>', hallVarietyColourGlsl(kind));
    shader.fragmentShader = put(shader.fragmentShader, '#include <normal_fragment_maps>', HALL_VARIETY_RELIEF_GLSL);
  };
  material.needsUpdate = true;
}

// ---- the same sums on the processor, for the tests (and for anyone who wants to know what a place gets) ----

const fract = (x: number): number => x - Math.floor(x);
const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
const smoothstep = (e0: number, e1: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};

function hash(x: number, y: number): number {
  let a = fract(x * 0.1031);
  let b = fract(y * 0.1031);
  let c = fract(x * 0.1031);
  const d = a * (b + 33.33) + b * (c + 33.33) + c * (a + 33.33);
  a += d;
  b += d;
  c += d;
  return fract((a + b) * c);
}

/** `hallVaryNoise` of the shader, in double precision (the shader's is single: same field, last digits differ). */
export function hallVaryNoise(x: number, y: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  let wx = x - ix;
  let wy = y - iy;
  wx = wx * wx * (3 - 2 * wx);
  wy = wy * wy * (3 - 2 * wy);
  return mix(
    mix(hash(ix, iy), hash(ix + 1, iy), wx),
    mix(hash(ix, iy + 1), hash(ix + 1, iy + 1), wx),
    wy,
  );
}

export interface HallVarietyAt {
  /** Gain on the surface's own colour. */
  readonly tone: number;
  /** Share of the surface's colour replaced (floor: sand film; sand: swept to its mean; wall: dust at the foot). */
  readonly replaced: number;
  /** Share of the relief map kept (1 = as painted). */
  readonly relief: number;
}

/**
 * What a place on a surface gets. `x`, `y`, `z` are the part's own coordinates as in its file: floor and sand x across
 * (-4.4 to 4.4), y up from the paving, z along (-17.15 to 17.15); wall y up (0 to 5.5), z along, x 0.
 */
export function hallVarietyAt(kind: HallVarietyKind, x: number, y: number, z: number): HallVarietyAt {
  if (kind === 'floor') {
    const P = HALL_VARIETY.floor;
    const big = hallVaryNoise(x / P.bigM[0] + OFFSETS.floor[0][0], z / P.bigM[1] + OFFSETS.floor[0][1]);
    const tongue = hallVaryNoise(x / P.tongueM[0] + OFFSETS.floor[1][0], z / P.tongueM[1] + OFFSETS.floor[1][1]);
    const tone = mix(P.toneLow, P.toneHigh, smoothstep(0.2, 0.8, big)) + P.toneFine * (tongue - 0.5);
    const dust = smoothstep(
      P.dustFrom,
      P.dustTo,
      tongue + P.dustEdgeLean * smoothstep(P.dustEdgeFromM, P.dustEdgeToM, Math.abs(x)),
    );
    return { tone, replaced: P.dustShare * dust, relief: 1 - P.dustFlatten * dust };
  }
  if (kind === 'sand') {
    const P = HALL_VARIETY.sand;
    const big = hallVaryNoise(x / P.bigM[0] + OFFSETS.sand[0][0], z / P.bigM[1] + OFFSETS.sand[0][1]);
    const fine = hallVaryNoise(x / P.toneM[0] + OFFSETS.sand[1][0], z / P.toneM[1] + OFFSETS.sand[1][1]);
    const swept = smoothstep(P.sweptFrom, P.sweptTo, big);
    const tone = mix(P.toneLow, P.toneHigh, fine) + P.crestGain * smoothstep(P.crestFromM, P.crestToM, y);
    return { tone, replaced: P.sweptColourShare * swept, relief: 1 - P.sweptFlatten * swept };
  }
  const P = HALL_VARIETY.wall;
  const along = z + x;
  const big = hallVaryNoise(along / P.bigM[0] + OFFSETS.wall[0][0], y / P.bigM[1] + OFFSETS.wall[0][1]);
  const run = hallVaryNoise(along / P.runM[0] + OFFSETS.wall[1][0], y / P.runM[1] + OFFSETS.wall[1][1]);
  const patch = smoothstep(0.2, 0.8, big);
  const tone = mix(P.toneLow, P.toneHigh, patch) + P.runShare * (run - 0.5);
  const foot = (1 - smoothstep(0, P.footDustToM, y)) * (0.35 + 0.65 * run);
  return { tone, replaced: P.footDustShare * foot, relief: mix(P.reliefLow, P.reliefHigh, patch) };
}
