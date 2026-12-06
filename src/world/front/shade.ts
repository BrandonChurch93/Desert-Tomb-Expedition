// The entrance's drawn shadow and the rock's laminae, laid in the forms' own materials (round 3).
//
// The engine draws these views without shadow maps and lights them with the camp's sun and sky (read only:
// src/world/camp/spec.ts, CAMP_LIGHT_SPEC: sun elevation 34, azimuth 68, i.e. from the right, above and in front of
// the carved face). A cast shadow can therefore only be drawn by the forms themselves. Here it is worked out per
// pixel from a few plain occluders, toward that same sun, and takes away the sun's light only (the sky's stays), so
// the shadow agrees with the light that shades the forms.
//
// It is a drawn shadow, not one computed from the cliff as built: by the cliff as built (30 m walls) the whole court
// would lie in shade at this sun. The occluders:
//   1. the right rim: the court's right wall and the slot, from a leaning edge on (the hard diagonal on the sand);
//   2. the rock right of the recess (the right flank's shadow on the carved face);
//   3. the rock over the frieze (a band under it);
//   4. the two seated figures, as four ellipsoids each (lap, trunk, head, fan of rays).
// Nothing here touches another unit's material, a light, or the renderer.

import * as THREE from 'three';

const DEG = Math.PI / 180;
export const FRONT_SUN_ELEVATION_DEG = 34;
export const FRONT_SUN_AZIMUTH_DEG = 68;
/** Unit vector toward the sun, as src/world/camp/index.ts places it. */
export const FRONT_SUN_DIR: readonly [number, number, number] = [
  Math.cos(FRONT_SUN_ELEVATION_DEG * DEG) * Math.sin(FRONT_SUN_AZIMUTH_DEG * DEG),
  Math.sin(FRONT_SUN_ELEVATION_DEG * DEG),
  Math.cos(FRONT_SUN_ELEVATION_DEG * DEG) * Math.cos(FRONT_SUN_AZIMUTH_DEG * DEG),
];

/** The right rim's plane, and its edge: z = RIM_Z0 + RIM_LEAN * height, never beyond RIM_Z_MAX. */
export const RIM_X = 3.5;
export const RIM_Z0 = 6.4;
export const RIM_LEAN = -0.3;
export const RIM_Z_MAX = 9.0;
/** The recess: the rock right of it begins here at the cliff's face. */
const SPLAY_X = 3.3;
const FACE_Z = 1.1;
/** The rock over the frieze: its lip. */
const LIP_Z = 0.6;
const LIP_Y = 3.76;
const LIP_HALF = 2.35;

/** The figures, each as ellipsoids [centre x offset from the figure's middle, y, z, radius x, y, z]. */
const FIGURE_X = 1.4;
const FIGURE_PARTS: ReadonlyArray<readonly [number, number, number, number, number, number]> = [
  [0, 0.05, 1.2, 0.68, 0.45, 0.52],
  [0, 0.95, 0.9, 0.62, 0.6, 0.3],
  [0, 1.62, 0.92, 0.24, 0.3, 0.26],
  [0, 1.68, 0.785, 0.76, 0.76, 0.03],
];

function sstep(a: number, b: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

/** The rim's share of the shadow at a point (0 lit .. 1 in shadow): the same sum the shader does. */
export function frontRimShadow(x: number, y: number, z: number): number {
  const A = FRONT_SUN_DIR;
  const t = Math.max(0, (RIM_X - x) / A[0]);
  const qy = y + A[1] * t;
  const qz = z + A[2] * t;
  const edge = Math.min(RIM_Z_MAX, RIM_Z0 + RIM_LEAN * qy);
  const w = 0.004 + 0.006 * t;
  return sstep(-w, w, qz - edge);
}

/** The whole drawn shadow at a point (0 lit .. 1 in shadow): the same sum the shader does. */
export function frontSunShadow(x: number, y: number, z: number): number {
  const A = FRONT_SUN_DIR;
  let s = frontRimShadow(x, y, z);
  if (z < FACE_Z && x < SPLAY_X - 0.02) {
    const t = (FACE_Z - z) / A[2];
    const w = 0.003 + 0.006 * t;
    s = Math.max(s, sstep(-w, w, x + A[0] * t - SPLAY_X));
  }
  if (z < LIP_Z && y < LIP_Y - 0.04 && Math.abs(x) < LIP_HALF) {
    const t = (LIP_Z - z) / A[2];
    const w = 0.003 + 0.006 * t;
    s = Math.max(s, sstep(-w, w, y + A[1] * t - LIP_Y));
  }
  for (const side of [-1, 1]) {
    for (const [ox, cy, cz, rx, ry, rz] of FIGURE_PARTS) {
      const o: [number, number, number] = [(x - (side * FIGURE_X + ox)) / rx, (y - cy) / ry, (z - cz) / rz];
      const d: [number, number, number] = [A[0] / rx, A[1] / ry, A[2] / rz];
      const dd = d[0] * d[0] + d[1] * d[1] + d[2] * d[2];
      const b = o[0] * d[0] + o[1] * d[1] + o[2] * d[2];
      const c = o[0] * o[0] + o[1] * o[1] + o[2] * o[2] - 1;
      if (b < 0 && c > 0) s = Math.max(s, sstep(0, 0.05, (b * b) / dd - c));
    }
  }
  return s;
}

const f = (v: number): string => (Number.isInteger(v) ? `${v}.0` : `${v}`);

function shaderFunctions(): string {
  const A = FRONT_SUN_DIR;
  const parts = [-1, 1]
    .flatMap((side) =>
      FIGURE_PARTS.map(
        ([ox, cy, cz, rx, ry, rz]) =>
          `s = max(s, frontEllipsoid(p, vec3(${f(side * FIGURE_X + ox)}, ${f(cy)}, ${f(cz)}), vec3(${f(rx)}, ${f(ry)}, ${f(rz)})));`,
      ),
    )
    .join('\n    ');
  return /* glsl */ `
  const vec3 FRONT_SUN = vec3(${f(A[0])}, ${f(A[1])}, ${f(A[2])});
  float frontEllipsoid(vec3 p, vec3 c, vec3 r) {
    vec3 o = (p - c) / r;
    vec3 d = FRONT_SUN / r;
    float b = dot(o, d);
    float cc = dot(o, o) - 1.0;
    if (b >= 0.0 || cc <= 0.0) return 0.0;
    return smoothstep(0.0, 0.05, b * b / dot(d, d) - cc);
  }
  float frontRimShadow(vec3 p) {
    float t = max(0.0, (${f(RIM_X)} - p.x) / FRONT_SUN.x);
    vec3 q = p + FRONT_SUN * t;
    float edge = min(${f(RIM_Z_MAX)}, ${f(RIM_Z0)} + (${f(RIM_LEAN)}) * q.y);
    float w = 0.004 + 0.006 * t;
    return smoothstep(-w, w, q.z - edge);
  }
  float frontSunShadow(vec3 p, float rim) {
    float s = rim;
    if (p.z < ${f(FACE_Z)} && p.x < ${f(SPLAY_X - 0.02)}) {
      float t = (${f(FACE_Z)} - p.z) / FRONT_SUN.z;
      float w = 0.003 + 0.006 * t;
      s = max(s, smoothstep(-w, w, p.x + FRONT_SUN.x * t - ${f(SPLAY_X)}));
    }
    if (p.z < ${f(LIP_Z)} && p.y < ${f(LIP_Y - 0.04)} && abs(p.x) < ${f(LIP_HALF)}) {
      float t = (${f(LIP_Z)} - p.z) / FRONT_SUN.z;
      float w = 0.003 + 0.006 * t;
      s = max(s, smoothstep(-w, w, p.y + FRONT_SUN.y * t - ${f(LIP_Y)}));
    }
    ${parts}
    return s;
  }
  float frontHash(float n) { return fract(sin(n * 127.1 + 3.7) * 43758.5453); }
  // one family of laminae: each its own tone, its upper edge crisp, thickness th
  float frontBand(float w, float th) {
    float i = floor(w / th);
    float fr = fract(w / th);
    return mix(frontHash(i), frontHash(i + 1.0), smoothstep(0.82, 1.0, fr));
  }
  // the beds' lie at a point: level, dipping a little along the run, warped, thrown at upright fractures
  float frontBedHeight(vec3 p) {
    float run = p.x + p.z * 0.83;
    float thrown = (frontHash(floor(run / 2.3 + 0.35 * sin(p.y * 0.4)) + 31.0) - 0.5) * 0.11;
    return p.y + run * 0.018 + thrown
      + 0.07 * sin(run * 0.71 + 1.3) + 0.03 * sin(run * 1.9 + p.y * 0.6) + 0.012 * sin(run * 5.3 + 0.4);
  }
  // 0 dark lamina .. 1 pale; and partings (thin dark lines that come and go along the run)
  vec2 frontStrata(vec3 p) {
    float w = frontBedHeight(p);
    float run = p.x + p.z * 0.83;
    float tone = 0.46 * frontBand(w, 0.31) + 0.32 * frontBand(w + 3.1, 0.083) + 0.22 * frontBand(w + 7.7, 0.027);
    float th = 0.083;
    float i = floor((w + 3.1) / th);
    float fr = fract((w + 3.1) / th);
    float open = step(0.55, frontHash(i + 57.0)) * smoothstep(0.35, 0.6, 0.5 + 0.5 * sin(run * (1.1 + frontHash(i + 9.0)) + i * 2.7));
    float line = open * (1.0 - smoothstep(0.0, 0.11, abs(fr - 0.91)));
    return vec2(tone, line);
  }
`;
}

export interface FrontShadeOptions {
  /** Strength of the laminae in the colour: 1 on the rock, a trace on the carved face, 0 on the sand. */
  readonly strata: number;
}

/**
 * Gives one of the forms' materials the drawn shadow (and, on stone, the laminae). The material must be the forms'
 * own (made in buildFrontForms): no shared material is changed.
 */
export function applyFrontShade(material: THREE.MeshStandardMaterial, options: FrontShadeOptions): void {
  const strata = options.strata;
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vFrontWorld;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvFrontWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vFrontWorld;\n${shaderFunctions()}`)
      .replace(
        '#include <color_fragment>',
        strata > 0
          ? `#include <color_fragment>
  {
    vec2 st = frontStrata(vFrontWorld);
    // the flanks' dressed stone (inside the recess, under 4.5 m) shows its beds only faintly
    float dressed = step(vFrontWorld.z, 1.12) * step(abs(vFrontWorld.x), 3.32) * (1.0 - smoothstep(4.2, 4.7, vFrontWorld.y));
    float k = ${f(strata)} * mix(1.0, 0.4, dressed);
    diffuseColor.rgb *= 1.0 + k * (mix(-0.3, 0.16, st.x) - 0.3 * st.y);
    diffuseColor.gb *= 1.0 - k * 0.1 * (1.0 - st.x);
  }`
          : '#include <color_fragment>',
      )
      .replace(
        '#include <lights_fragment_end>',
        `#include <lights_fragment_end>
  {
    float rim = frontRimShadow(vFrontWorld);
    float sh = frontSunShadow(vFrontWorld, rim);
    reflectedLight.directDiffuse *= 1.0 - sh;
    reflectedLight.directSpecular *= 1.0 - sh;
    // under the rim and in the slot less of the sky is open
    float deep = smoothstep(9.7, 11.5, vFrontWorld.z);
    // and what comes is the cool sky's own (sheet: slot rock reads #3A1F18..#542E23, a red-brown, not a pure red)
    float closed = max(rim, deep);
    reflectedLight.indirectDiffuse *= mix(1.0, 0.62, rim) * mix(1.0, 0.9, deep) * mix(vec3(1.0), ${strata >= 1 ? 'vec3(0.78, 1.25, 1.7)' : strata > 0 ? 'vec3(0.92, 1.02, 1.12)' : 'vec3(0.97, 0.94, 0.9)'}, closed);
  }`,
      );
  };
  material.customProgramCacheKey = () => `front-shade-${strata}`;
  material.needsUpdate = true;
}
