// Soft effect materials for Area 4 (The hall of pillars): trough flame plumes and the dusty light shafts.
// Drawn in code as a pure function of (time, place): no film, no texture, no cone and no hard tube.

import * as THREE from 'three';

/** Fire plume drawn on two crossed upright cards: a wide one along the trough and a narrow one across it. */
const PLUME_VERTEX = /* glsl */ `
  varying vec2 vUv;
  varying float vPhase;

  void main() {
    vUv = uv;
    #ifdef USE_INSTANCING
      mat4 inst = instanceMatrix;
    #else
      mat4 inst = mat4(1.0);
    #endif
    vec4 origin = modelMatrix * inst * vec4(0.0, 0.0, 0.0, 1.0);
    float sx = length(inst[0].xyz);
    float sy = length(inst[1].xyz);
    // The cards keep to the trough's line: the instance turn is left out on purpose
    vec3 wp = origin.xyz + vec3(position.x * sx, position.y * sy, position.z * sx);
    vPhase = fract(sin(dot(origin.xz, vec2(12.9898, 78.233))) * 43758.5453) * 40.0 + step(1e-4, abs(position.z)) * 7.3;
    gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
  }
`;

const PLUME_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform vec3 uColorCore;
  uniform vec3 uColorMid;
  uniform vec3 uColorTip;
  uniform float uOpacity;
  uniform float uTongues;
  varying vec2 vUv;
  varying float vPhase;

  float hash(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }
  float vnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
  }
  float fbm3(vec2 p) {
    float a = 0.5;
    float s = 0.0;
    for (int i = 0; i < 3; i++) {
      s += a * vnoise(p);
      p = p * 2.03 + vec2(17.3, 9.1);
      a *= 0.5;
    }
    return s;
  }

  void main() {
    float x = (vUv.x - 0.5) * 2.0;
    float y = vUv.y;
    float t = uTime * 1.35;
    vec2 q = vec2(vUv.x * uTongues + vPhase, y * 1.6 - t);
    // The fire leans and curls as it rises
    float curl = (vnoise(q * 0.9 + vec2(0.0, vPhase)) - 0.5) * 0.52 * y;
    float uC = (vUv.x + curl) * uTongues;
    float n1 = fbm3(vec2(uC * 1.7 + vPhase, y * 2.6 - t * 1.9));
    float n2 = vnoise(vec2(uC * 4.1 - vPhase, y * 5.2 - t * 3.1));
    // Height of the fire across the card: tall lively tongues and low gaps that drift sideways
    float c1 = vnoise(vec2(uC * 1.2 + vPhase * 1.7, t * 0.55));
    float c2 = vnoise(vec2(uC * 2.6 - vPhase * 0.9, t * 0.92));
    float crest = 0.28 + 0.68 * (c1 * 0.65 + c2 * 0.35);
    float side = 1.0 - smoothstep(0.45, 1.0, abs(x));
    float body = side * crest - y + (n1 - 0.5) * 0.40 + (n2 - 0.5) * 0.14;
    float alpha = smoothstep(-0.02, 0.26, body) * smoothstep(0.0, 0.06, y) * side;
    if (alpha * uOpacity < 0.004) discard;
    // Hot incandescent oil-line core transitioning cleanly to golden body and amber-orange licking tips
    float baseHeat = (1.0 - smoothstep(0.08, 0.48, y)) * smoothstep(0.04, 0.28, body) * 0.42;
    float heat = clamp(body * 2.05 + baseHeat + (n1 - 0.5) * 0.28, 0.0, 1.0);
    vec3 col = mix(uColorTip, uColorMid, smoothstep(0.0, 0.38, heat));
    col = mix(col, uColorCore, smoothstep(0.42, 0.92, heat));
    alpha *= uOpacity;
    gl_FragColor = vec4(col, alpha);
  }
`;

export interface PlumeOptions {
  readonly name: string;
  readonly core: number;
  readonly mid: number;
  readonly tip: number;
  readonly opacity: number;
  /** How many tongues of fire stand across one card. */
  readonly tongues: number;
}

export function createPlumeMaterial(o: PlumeOptions): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    name: o.name,
    vertexShader: PLUME_VERTEX,
    fragmentShader: PLUME_FRAGMENT,
    uniforms: {
      uTime: { value: 0 },
      uColorCore: { value: new THREE.Color(o.core) },
      uColorMid: { value: new THREE.Color(o.mid) },
      uColorTip: { value: new THREE.Color(o.tip) },
      uOpacity: { value: o.opacity },
      uTongues: { value: o.tongues },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
}

/**
 * Two crossed upright cards for one plume: `across` wide over the trough's width (x) and `along` wide down its
 * length (z). The foot sits `foot` below the instance origin.
 */
export function createPlumeCardGeometry(across: number, along: number, height: number, foot: number): THREE.BufferGeometry {
  const y0 = -foot;
  const y1 = height - foot;
  const a = across / 2;
  const b = along / 2;
  const g = new THREE.BufferGeometry();
  // prettier-ignore
  const pos = new Float32Array([
    -a, y0, 0,  a, y0, 0,  a, y1, 0,  -a, y1, 0,
    0, y0, -b,  0, y0, b,  0, y1, b,  0, y1, -b,
  ]);
  // prettier-ignore
  const uv = new Float32Array([0, 0, 1, 0, 1, 1, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1]);
  // prettier-ignore
  const nor = new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0]);
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]);
  return g;
}

/** Light in dusty air: bright where the eye looks through the thick middle, fading to nothing at the rim. */
const SHAFT_VERTEX = /* glsl */ `
  varying vec3 vNormalView;
  varying vec3 vViewDir;
  varying vec3 vWorld;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorld = wp.xyz;
    vec4 mv = viewMatrix * wp;
    vNormalView = normalize(normalMatrix * normal);
    vViewDir = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv;
  }
`;

const SHAFT_FRAGMENT = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity;
  uniform float uRimPower;
  uniform float uTime;
  uniform float uFadeLowY;
  uniform float uFadeHighY;
  uniform float uLowLevel;
  uniform float uLengthFalloff;
  uniform float uEndFeather;
  uniform float uStreakStrength;
  varying vec3 vNormalView;
  varying vec3 vViewDir;
  varying vec3 vWorld;
  varying vec2 vUv;

  float hash(vec3 p) {
    p = fract(p * 0.1031);
    p += dot(p, p.zyx + 31.32);
    return fract((p.x + p.y) * p.z);
  }
  float vnoise(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    vec3 u = f * f * (3.0 - 2.0 * f);
    float a = mix(mix(hash(i), hash(i + vec3(1.0, 0.0, 0.0)), u.x), mix(hash(i + vec3(0.0, 1.0, 0.0)), hash(i + vec3(1.0, 1.0, 0.0)), u.x), u.y);
    float b = mix(mix(hash(i + vec3(0.0, 0.0, 1.0)), hash(i + vec3(1.0, 0.0, 1.0)), u.x), mix(hash(i + vec3(0.0, 1.0, 1.0)), hash(i + vec3(1.0, 1.0, 1.0)), u.x), u.y);
    return mix(a, b, u.z);
  }

  void main() {
    float ndv = clamp(abs(dot(normalize(vNormalView), normalize(vViewDir))), 0.0, 1.0);
    // Double-feathered silhouette: pow curve plus smooth grazing fade so no hard edge ever appears
    float rim = pow(ndv, uRimPower) * smoothstep(0.0, 0.36, ndv);
    if (rim * uOpacity < 0.0015) discard;
    // Slow dust drifting through the light plus subtle god-ray striations along the shaft
    float dust = 0.74 + 0.50 * vnoise(vWorld * vec3(1.5, 0.85, 1.5) + vec3(0.0, -uTime * 0.045, uTime * 0.025));
    float streakWave = 0.5 + 0.5 * sin(vUv.x * 37.6991 + 0.6 * sin(vUv.x * 18.8495));
    float streaks = mix(1.0, 0.78 + 0.44 * streakWave, uStreakStrength);
    // Height falloff (roof shaft) + along-cylinder UV falloff (vUv.y = 0 at origin -> 1 at target)
    float alongY = mix(uLowLevel, 1.0, smoothstep(uFadeLowY, uFadeHighY, vWorld.y));
    float alongLen = mix(1.0, 1.0 - uLengthFalloff, smoothstep(0.0, 1.0, vUv.y));
    float endSoft = smoothstep(0.0, max(0.001, uEndFeather), vUv.y)
      * smoothstep(1.0, 1.0 - max(0.001, uEndFeather * 1.4), vUv.y);
    float alpha = rim * dust * streaks * alongY * alongLen * endSoft * uOpacity;
    if (alpha < 0.002) discard;
    // Slightly warmer golden tint toward the feathered outer edge, brighter sunlit core
    vec3 col = mix(uColor * vec3(1.04, 0.88, 0.68), uColor, smoothstep(0.15, 0.85, rim));
    gl_FragColor = vec4(col, alpha);
  }
`;

export interface ShaftOptions {
  readonly name: string;
  readonly color: number;
  readonly opacity: number;
  /** Higher = the rim fades sooner and the shaft reads thinner and softer. */
  readonly rimPower: number;
  /** World heights between which the light thins from full (high) to `lowLevel` (low). */
  readonly fadeLowY: number;
  readonly fadeHighY: number;
  readonly lowLevel: number;
  /** Fractional density drop along the shaft from origin (v=0) to target (v=1). */
  readonly lengthFalloff?: number;
  /** Fractional UV feather at the origin and target ends to avoid hard cutoffs. */
  readonly endFeather?: number;
  /** Subtle angular god-ray striation strength (0..1). */
  readonly streakStrength?: number;
}

export function createShaftMaterial(o: ShaftOptions): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    name: o.name,
    vertexShader: SHAFT_VERTEX,
    fragmentShader: SHAFT_FRAGMENT,
    uniforms: {
      uColor: { value: new THREE.Color(o.color) },
      uOpacity: { value: o.opacity },
      uRimPower: { value: o.rimPower },
      uTime: { value: 0 },
      uFadeLowY: { value: o.fadeLowY },
      uFadeHighY: { value: o.fadeHighY },
      uLowLevel: { value: o.lowLevel },
      uLengthFalloff: { value: o.lengthFalloff ?? 0.0 },
      uEndFeather: { value: o.endFeather ?? 0.04 },
      uStreakStrength: { value: o.streakStrength ?? 0.0 },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
}
