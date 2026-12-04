// Lit air, diagonal inward-and-downward torch light-fans, drifting dust motes, low rolling flagstone dust,
// and shaped mid-hall haze for Area 7 (The gallery of kings).
// Pure deterministic function of (tick, seed, litTorches) — zero Math.random, zero wall clock,
// zero constant light floor, zero uniform haze; unlit bays and the far end stay completely dark.
// (kit/03-METHOD.md, Fire gold and dust; kit/04-LOOK.md, 2, lines 3 & 6)

import * as THREE from 'three';
import { GALLERY_AREA_ID, GALLERY_BOUNDS, GALLERY_TORCHES, GALLERY_UNIT } from '../spec';
import { hash01, type TorchFireState } from './flicker';
import { createGalleryScatter } from './scatter';

const MOTES_PER_POOL = 48; // Matches config/look.json recipes.hangingDust.moteCountPerPool

// --- 2. Drifting dust motes in each lit torch pool (1 draw call for all 16 torches) ---

const MOTE_VERT = /* glsl */ `
  attribute vec3 aAnchor;
  attribute vec4 aParams; // x = rad, y = heightOff, z = angle0, w = speed/size seed
  attribute float aTorchIdx;
  uniform float uTimeS;
  uniform float uSeed;
  uniform float uFlicker[16];
  varying float vBright;

  void main() {
    int idx = int(aTorchIdx + 0.5);
    float flk = uFlicker[idx];
    if (flk <= 0.005) {
      vBright = 0.0;
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      gl_PointSize = 0.0;
      return;
    }

    float s = aParams.w * 19.31 + uSeed * 0.73;
    float t = uTimeS * (0.14 + aParams.w * 0.12);

    // Continuous non-looping 3D drift inside the torch's pool of light
    float dx = sin(t * 1.4142 + s) * 0.24 + cos(t * 0.7321 + s * 1.7) * 0.14;
    float dy = sin(t * 1.1180 + s * 2.3) * 0.18 + cos(t * 0.6180 + s * 0.9) * 0.10;
    float dz = cos(t * 1.3161 + s * 1.3) * 0.24 + sin(t * 0.8660 + s * 2.1) * 0.14;

    float ang = aParams.z;
    vec3 offset = vec3(
      cos(ang) * aParams.x + dx,
      aParams.y + dy,
      sin(ang) * aParams.x + dz
    );
    vec3 pos = aAnchor + offset;
    pos.x = clamp(pos.x, -3.55, 3.55);
    pos.y = clamp(pos.y, -3.42, 1.65);

    float dist = length(pos - aAnchor);
    float falloff = exp(-dist * dist * 0.26);
    float twinkle = 0.58 + 0.42 * sin(uTimeS * 1.85 + s * 3.7);
    vBright = flk * falloff * twinkle;

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPos;
    float sz = (0.026 + 0.032 * fract(aParams.w * 7.13)) * (360.0 / max(-mvPos.z, 0.4));
    gl_PointSize = clamp(sz, 0.0, 8.0);
  }
`;

const MOTE_FRAG = /* glsl */ `
  varying float vBright;

  void main() {
    if (vBright <= 0.004) discard;
    vec2 d = gl_PointCoord * 2.0 - 1.0;
    float r2 = dot(d, d);
    if (r2 > 1.0) discard;
    float soft = exp(-r2 * 3.6);
    vec3 col = vec3(0.98, 0.84, 0.56) * vBright * 1.55;
    gl_FragColor = vec4(col, soft * clamp(vBright * 0.95, 0.0, 0.95));
  }
`;

// --- 4. Deterministic low near-field drifting embers (LOOK foreground sparks near plinths & flagstones) ---

const NEAR_EMBER_COUNT = 230;

const EMBER_VERT = /* glsl */ `
  attribute vec3 aBasePos;
  attribute vec4 aSeedParams; // x = speed, y = phase, z = size, w = driftAmp
  uniform float uTimeS;
  uniform float uSeed;
  uniform float uFireGain;
  varying float vGlow;
  varying float vTilt;

  void main() {
    if (uFireGain <= 0.005) {
      vGlow = 0.0;
      vTilt = 0.0;
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      gl_PointSize = 0.0;
      return;
    }

    float p = aSeedParams.y * 23.17 + uSeed * 1.13;
    float t = uTimeS * (0.22 + aSeedParams.x * 0.32);

    // Non-looping gentle upward & lateral curl over the flagstones and plinths
    float cycle = fract(t * 0.28 + aSeedParams.y);
    float rise = cycle * 1.35;
    float swayX = sin(t * 1.4142 + p) * aSeedParams.w + cos(t * 0.7321 + p * 1.9) * (aSeedParams.w * 0.5);
    float swayZ = cos(t * 1.1180 + p * 1.3) * aSeedParams.w;

    vec3 pos = aBasePos + vec3(swayX, rise, swayZ);
    float lifeFade = smoothstep(0.0, 0.14, cycle) * (1.0 - smoothstep(0.68, 1.0, cycle));
    float pulse = 0.68 + 0.32 * sin(uTimeS * 5.3 + p * 4.1);
    // no two alike: each spark has its own brightness and size
    float own = fract(p * 3.17);
    float big = fract(p * 7.31);
    vGlow = uFireGain * lifeFade * pulse * (0.42 + 0.9 * own);
    vTilt = sin(p * 3.7) * 0.45;

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPos;
    float sz = aSeedParams.z * (0.4 + 1.5 * big * big) * (440.0 / max(-mvPos.z, 0.5));
    gl_PointSize = clamp(sz, 1.4, 17.0);
  }
`;

const EMBER_FRAG = /* glsl */ `
  varying float vGlow;
  varying float vTilt;

  void main() {
    if (vGlow <= 0.01) discard;
    vec2 d = gl_PointCoord * 2.0 - 1.0;
    // Slight vertical elongation like LOOK's rising near-field embers (4x10 px streaks)
    float ca = cos(vTilt);
    float sa = sin(vTilt);
    vec2 rot = vec2(d.x * ca - d.y * sa, d.x * sa + d.y * ca);
    vec2 stretched = vec2(rot.x * 1.85, rot.y * 0.92);
    float r2 = dot(stretched, stretched);
    if (r2 > 1.0) discard;

    float core = exp(-r2 * 5.0);
    float halo = exp(-r2 * 2.9) * (1.0 - smoothstep(0.55, 1.0, r2));
    vec3 col = mix(vec3(1.0, 0.22, 0.02), vec3(1.0, 0.72, 0.20), core) * (1.75 + 1.55 * core) * vGlow;
    float alpha = clamp((halo * 0.88 + core * 0.45) * vGlow, 0.0, 1.0);
    gl_FragColor = vec4(col, alpha);
  }
`;

export interface GalleryLitAirRig {
  readonly group: THREE.Group;
  readonly update: (states: readonly TorchFireState[], tick: number) => void;
  /** 'rough' is the live tier: the air is stepped more coarsely and the rows cast no shadows in it. */
  readonly setTier: (tier: string) => void;
  readonly dispose: () => void;
}

/**
 * Creates the gallery lit air system:
 * 1. Diagonal inward-and-downward volumetric light-fans inside each lit torch's pool (world-anchored, flicker-synced).
 * 2. Drifting dust motes in each lit torch pool (48 per pool, single draw call).
 * 3. Low rolling flagstone dust (horizontal ground layers + 6 staggered floor-hugging billowing banks, side-lit by active torches only).
 * 4. Shaped mid-hall haze veils strictly inside the lit zone (far end stays pitch dark).
 */
export function createGalleryLitAir(seed: number): GalleryLitAirRig {
  const group = new THREE.Group();
  group.name = 'gallery_lit_air_and_dust';

  const disposables: Array<{ dispose(): void }> = [];
  // --- 1. The hall's dusty air itself, lit by the torches that burn (round 19): fire/scatter.ts ---
  // (the fans, the floor sheets, the banks and the veils of earlier rounds are gone: nothing carries a glow by itself)
  const scatter = createGalleryScatter(seed);
  group.add(scatter.mesh);
  disposables.push(scatter);

  // --- 2. Drifting dust motes in each torch pool (single draw call) ---
  const totalMotes = GALLERY_TORCHES.length * MOTES_PER_POOL;
  const mPos = new Float32Array(totalMotes * 3);
  const mAnchor = new Float32Array(totalMotes * 3);
  const mParams = new Float32Array(totalMotes * 4);
  const mTorchIdx = new Float32Array(totalMotes);

  let ptr = 0;
  for (const t of GALLERY_TORCHES) {
    const inwardSign = t.side === 'left' ? 1 : -1;
    const ax = t.firePoint[0] + inwardSign * 0.85;
    const ay = t.firePoint[1] - 0.65;
    const az = t.firePoint[2];
    for (let k = 0; k < MOTES_PER_POOL; k++) {
      mPos[ptr * 3 + 0] = ax;
      mPos[ptr * 3 + 1] = ay;
      mPos[ptr * 3 + 2] = az;
      mAnchor[ptr * 3 + 0] = ax;
      mAnchor[ptr * 3 + 1] = ay;
      mAnchor[ptr * 3 + 2] = az;
      mParams[ptr * 4 + 0] = 0.25 + 2.25 * Math.sqrt(hash01(seed, t.index * 131 + k, 7));
      mParams[ptr * 4 + 1] = -1.85 + 3.15 * hash01(seed, t.index * 131 + k, 19);
      mParams[ptr * 4 + 2] = hash01(seed, t.index * 131 + k, 31) * Math.PI * 2;
      mParams[ptr * 4 + 3] = hash01(seed, t.index * 131 + k, 47);
      mTorchIdx[ptr] = t.index;
      ptr++;
    }
  }

  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(mPos, 3));
  moteGeo.setAttribute('aAnchor', new THREE.BufferAttribute(mAnchor, 3));
  moteGeo.setAttribute('aParams', new THREE.BufferAttribute(mParams, 4));
  moteGeo.setAttribute('aTorchIdx', new THREE.BufferAttribute(mTorchIdx, 1));
  moteGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, -1.0, -88), 28);

  const flickerUniform = new Array<number>(16).fill(0);
  const moteMat = new THREE.ShaderMaterial({
    vertexShader: MOTE_VERT,
    fragmentShader: MOTE_FRAG,
    uniforms: {
      uTimeS: { value: 0 },
      uSeed: { value: (seed % 1000) * 0.7319 + 5.11 },
      uFlicker: { value: flickerUniform },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const motePoints = new THREE.Points(moteGeo, moteMat);
  motePoints.name = 'gallery_lit_air_motes';
  motePoints.frustumCulled = false;
  motePoints.renderOrder = 8;
  motePoints.userData = { standin: false, areaId: GALLERY_AREA_ID, unit: GALLERY_UNIT };
  group.add(motePoints);
  disposables.push(moteGeo, moteMat);

  const floorY = GALLERY_BOUNDS.floorLevel; // -3.5 m

  // --- 5. Deterministic low near-field drifting embers (single draw call, gated by active lit torches) ---
  const ePos = new Float32Array(NEAR_EMBER_COUNT * 3);
  const eBase = new Float32Array(NEAR_EMBER_COUNT * 3);
  const eParams = new Float32Array(NEAR_EMBER_COUNT * 4);
  for (let ei = 0; ei < NEAR_EMBER_COUNT; ei++) {
    const h0 = hash01(seed, ei * 97 + 13, 101);
    const h1 = hash01(seed, ei * 97 + 29, 103);
    const h2 = hash01(seed, ei * 97 + 43, 107);
    const h3 = hash01(seed, ei * 97 + 61, 109);
    const h4 = hash01(seed, ei * 97 + 79, 113);
    // Distribute across near foreground (near left/right plinths and center flagstones: z in -71.2..-84.0)
    const bx = (h0 * 2.0 - 1.0) * 3.75;
    const by = floorY + 0.08 + h1 * 1.20;
    const bz = -71.2 - Math.pow(h2, 1.10) * 12.8;
    ePos[ei * 3 + 0] = bx;
    ePos[ei * 3 + 1] = by;
    ePos[ei * 3 + 2] = bz;
    eBase[ei * 3 + 0] = bx;
    eBase[ei * 3 + 1] = by;
    eBase[ei * 3 + 2] = bz;
    eParams[ei * 4 + 0] = h3; // speed
    eParams[ei * 4 + 1] = h4; // phase
    eParams[ei * 4 + 2] = 0.042 + 0.068 * hash01(seed, ei * 53 + 7, 127); // size (matches LOOK 3..14 px embers)
    eParams[ei * 4 + 3] = 0.14 + 0.24 * hash01(seed, ei * 71 + 11, 131); // lateral drift amp
  }
  const emberGeo = new THREE.BufferGeometry();
  emberGeo.setAttribute('position', new THREE.BufferAttribute(ePos, 3));
  emberGeo.setAttribute('aBasePos', new THREE.BufferAttribute(eBase, 3));
  emberGeo.setAttribute('aSeedParams', new THREE.BufferAttribute(eParams, 4));
  emberGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, floorY + 0.8, -77.5), 14);

  const emberMat = new THREE.ShaderMaterial({
    vertexShader: EMBER_VERT,
    fragmentShader: EMBER_FRAG,
    uniforms: {
      uTimeS: { value: 0 },
      uSeed: { value: (seed % 1000) * 0.7319 + 23.4 },
      uFireGain: { value: 0 },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const emberPoints = new THREE.Points(emberGeo, emberMat);
  emberPoints.name = 'gallery_near_field_embers';
  emberPoints.frustumCulled = false;
  emberPoints.renderOrder = 9;
  emberPoints.userData = { standin: false, areaId: GALLERY_AREA_ID, unit: GALLERY_UNIT };
  group.add(emberPoints);
  disposables.push(emberGeo, emberMat);

  const update = (states: readonly TorchFireState[], tick: number): void => {
    const timeS = tick / 60;
    moteMat.uniforms.uTimeS.value = timeS;
    emberMat.uniforms.uTimeS.value = timeS;

    let maxNearFlicker = 0;
    for (let i = 0; i < GALLERY_TORCHES.length; i++) {
      const flk = states[i]?.flicker ?? 0;
      flickerUniform[i] = flk;
      if (flk > maxNearFlicker) maxNearFlicker = flk;
    }
    emberMat.uniforms.uFireGain.value = maxNearFlicker;
    scatter.update(states, tick);
  };

  return {
    group,
    update,
    setTier: scatter.setTier,
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}
