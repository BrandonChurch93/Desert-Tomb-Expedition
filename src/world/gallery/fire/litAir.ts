// Lit air, diagonal inward-and-downward torch light-fans, drifting dust motes, low rolling flagstone dust,
// and shaped mid-hall haze for Area 7 (The gallery of kings).
// Pure deterministic function of (tick, seed, litTorches) — zero Math.random, zero wall clock,
// zero constant light floor, zero uniform haze; unlit bays and the far end stay completely dark.
// (kit/03-METHOD.md, Fire gold and dust; kit/04-LOOK.md, 2, lines 3 & 6)

import * as THREE from 'three';
import { GALLERY_AREA_ID, GALLERY_BOUNDS, GALLERY_TORCHES, GALLERY_UNIT } from '../spec';
import { hash01, type TorchFireState } from './flicker';

const MOTES_PER_POOL = 48; // Matches config/look.json recipes.hangingDust.moteCountPerPool

// --- 1. Diagonal inward-and-downward volumetric torch light-fans (world-anchored, never slide with view) ---

const FAN_VERT = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorldPos;
  varying vec3 vNormalView;
  varying vec3 vViewDir;

  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    vec4 mvPos = viewMatrix * wp;
    vNormalView = normalize(normalMatrix * normal);
    vViewDir = normalize(-mvPos.xyz);
    gl_Position = projectionMatrix * mvPos;
  }
`;

// A fan sheet's own program fades it to exactly nothing within AIR_FAN_NEAR_FADE_M of the camera, a dust bank's
// and a haze veil's within AIR_DUST_NEAR_FADE_M (proxFade in the programs below, which take the two numbers from
// here). Walking through such a card, all of it that is on screen lies inside that distance: every one of its
// pixels comes out as nothing, yet each is worked out in full. So, before each draw, the card is cut to what this
// camera can see, and if the farthest point of that piece is inside the fade distance the draw is made empty
// (skipCardInsideItsNearFade, further down). Only the cost falls; the pictures are measured in reports/gallery,
// quality 3, win-back 3.
export const AIR_FAN_NEAR_FADE_M = 2.4;
export const AIR_DUST_NEAR_FADE_M = 1.8;

const FAN_FRAG = /* glsl */ `
  uniform float uTimeS;
  uniform float uSeed;
  uniform float uFlicker;
  uniform float uOpacity;
  varying vec2 vUv;
  varying vec3 vWorldPos;
  varying vec3 vNormalView;
  varying vec3 vViewDir;

  void main() {
    if (uFlicker <= 0.001) discard;

    // Fade strictly to 0 at grazing angles AND near-camera proximity so edge-on planes NEVER draw hard streaks
    // (fixes both the mid-hall hard crossed beam edges and the stray yellow streaks at King 7's lower left!)
    float ndv = abs(dot(normalize(vNormalView), normalize(vViewDir)));
    float viewFade = smoothstep(0.22, 0.78, ndv);
    float camDist = length(cameraPosition - vWorldPos);
    float proxFade = smoothstep(${AIR_FAN_NEAR_FADE_M.toFixed(1)}, 5.4, camDist);

    // Torch apex sits at top-center (u = 0.5, v = 1.0); soft broad fan spreads downward & inward into floor dust
    float down = clamp(1.0 - vUv.y, 0.0, 1.0);
    // round 15: no two alike. Each torch's scatter has its own width, leans its own way and wanders as it falls
    float own = fract(uSeed * 0.618);
    float halfSpread = mix(0.36, 0.88 + 0.22 * own, pow(down, 0.8));
    float lean = (0.1 * sin(uSeed * 1.9) + 0.07 * sin(down * 4.6 + uSeed * 3.1)) * down;
    float dx = abs(vUv.x - 0.5 - lean) / max(halfSpread, 0.08);
    // a feathered body: no edge to the fan, only a soft falling away to each side
    float beamShape = exp(-dx * dx * 1.15) * smoothstep(2.0, 0.0, dx) * (0.6 + 0.55 * own);

    // faint by the torch and the king behind it, strongest out over the aisle
    // round 15 take 2: the scatter hangs by the torches and the columns and never reaches the middle of the aisle
    float apexFade = smoothstep(0.0, 0.3, down) * (1.0 - 0.4 * smoothstep(2.8, 3.5, abs(vWorldPos.x))) * smoothstep(0.8, 2.5, abs(vWorldPos.x));
    // a long soft tail: the beam thins along its length and dies into the floor's haze, never at an edge
    // round 16: no glow hung in the air by a torch, only a faint long catch of light that thickens toward the floor
    // round 18 take 3: the catch of light stays up in the air by the torches and is gone 0.6 m above the floor, so
    // no soft bright patch stands on the floor beside the sand mound
    float tailFade = 0.9 * smoothstep(0.08, 0.6, down) * exp(-down * 0.42) * (1.0 - smoothstep(0.3, 0.92, down)) * smoothstep(-2.9, -1.7, vWorldPos.y);
    float border = smoothstep(0.0, 0.32, vUv.x) * smoothstep(1.0, 0.68, vUv.x);

    // Soft multi-ray atmospheric glow inside a golden V-shaft wedge (matches LOOK's mid-hall diagonal beams)
    float rayAngle = (vUv.x - 0.5) / max(0.18 + down * 0.82, 0.18);
    float t = uTimeS * 0.18;
    float r1 = 0.5 + 0.5 * sin(rayAngle * 23.0 + uSeed * 2.3 + t * 0.512);
    float r2 = 0.5 + 0.5 * cos(rayAngle * 39.0 - uSeed * 1.7 - t * 0.818);
    float r3 = 0.5 + 0.5 * sin(rayAngle * 11.5 + uSeed * 4.1 + t * 0.371);
    float streakCore = pow(clamp(r1 * 0.58 + r2 * 0.27 + r3 * 0.15, 0.0, 1.0), 1.30);
    // round 12: the shafts read as shafts, bright rays and dimmer air between them, inside the same soft body
    // round 13: one wide dusty scatter, the rays inside it only just told apart
    // round 14: shafts that read as shafts, between round 12's hard stripes and round 13's blur
    float rays = 0.92 + 0.1 * streakCore;

    vec3 w = vWorldPos * 1.05;
    float dust = 0.6
      + 0.3 * sin(w.x * 1.8 + w.y * 1.4 - t * 1.4142 + uSeed)
      + 0.14 * cos(w.z * 2.0 - w.y * 1.3 + t * 1.7321 + uSeed * 2.1);

    // Warm golden-amber volumetric rays in linear space (renders as LOOK's warm amber-gold V-shafts in sRGB)
    vec3 col = mix(vec3(0.86, 0.5, 0.22), vec3(0.95, 0.61, 0.29), exp(-down * 1.6));
    float alpha = beamShape * apexFade * tailFade * border * viewFade * proxFade * rays * dust * uFlicker * uOpacity;
    if (alpha < 0.002) discard;

    gl_FragColor = vec4(col * alpha, alpha);
  }
`;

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

// --- 3. Low rolling flagstone dust (ground layers + staggered floor-hugging cross-aisle billows), side-lit by active torches ONLY ---

const ROLLING_DUST_VERT = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorldPos;
  varying vec3 vNormalView;
  varying vec3 vViewDir;

  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    vec4 mvPos = viewMatrix * wp;
    vNormalView = normalize(normalMatrix * normal);
    vViewDir = normalize(-mvPos.xyz);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const ROLLING_DUST_FRAG = /* glsl */ `
  uniform float uTimeS;
  uniform float uSeed;
  uniform float uOpacity;
  uniform float uLayerPhase;
  uniform float uMode; // 0 = horizontal ground roll, 1 = vertical floor-hugging billowing bank, 2 = shaped mid-hall veil
  uniform vec3 uTorchPos[16];
  uniform float uTorchInt[16];
  varying vec2 vUv;
  varying vec3 vWorldPos;
  varying vec3 vNormalView;
  varying vec3 vViewDir;

  float dustBillow(vec3 wp, float t) {
    // Domain-warped curling wisps rolling inward from the pillars into the center aisle (never a flat horizontal band)
    vec2 p = wp.xz * 0.56 + vec2(t * 0.085, t * 0.16) + vec2(uSeed * 0.31, uLayerPhase * 2.17);
    float warpX = sin(p.y * 1.7 + wp.y * 1.4 - t * 0.21 + uLayerPhase) * 0.85;
    float warpZ = cos(p.x * 1.9 - wp.y * 1.6 + t * 0.18) * 0.85;
    vec2 q = p + vec2(warpX, warpZ);
    float w1 = sin(q.x * 2.1 + cos(q.y * 1.8 - t * 0.24) + wp.y * 1.35);
    float w2 = cos(q.y * 2.6 - sin(q.x * 2.3 + t * 0.19) - wp.y * 1.75);
    float w3 = sin((q.x + q.y * 0.85) * 4.1 - t * 0.31 + wp.y * 2.4);
    float w4 = cos((q.x * 1.3 - q.y) * 6.2 + t * 0.27);
    float raw = 0.48 + 0.26 * w1 + 0.17 * w2 + 0.06 * w3 + 0.03 * w4;
    // One continuous low haze across the floor from mid-hall toward far end, ~1.86x thicker at columns' feet than center
    float pillarRoll = (uMode > 1.5)
      ? (1.05 + 0.25 * smoothstep(0.6, 3.2, abs(wp.x)))
      : (0.88 + 0.72 * pow(smoothstep(0.80, 3.35, abs(wp.x)), 1.15));
    float billowShape = (uMode > 1.5)
      ? (0.22 + 0.78 * pow(smoothstep(0.22, 0.84, raw), 1.30))
      : (0.32 + 0.68 * pow(smoothstep(0.20, 0.84, raw), 1.10));
    return billowShape * pillarRoll;
  }

  void main() {
    // Accumulate warm side-scatter strictly from active lit torches — ZERO constant floor!
    float lightSum = 0.0;
    for (int i = 0; i < 16; i++) {
      float ti = uTorchInt[i];
      if (ti <= 0.001) continue;
      vec3 toTorch = uTorchPos[i] - vWorldPos;
      float d2 = dot(toTorch, toTorch);
      float maxD2 = (uMode > 1.5) ? 100.0 : 64.0;
      if (d2 > maxD2) continue; // Strict cutoff -> unlit far end above floor stays pitch black!
      vec3 L = toTorch * inversesqrt(max(d2, 0.05));
      float sideBoost = mix(0.60, 1.45, clamp(1.0 - abs(L.y), 0.0, 1.0));
      float atten = (uMode > 1.5)
        ? (1.0 / (1.0 + 0.055 * d2 + 0.0008 * d2 * d2))
        : (1.0 / (1.0 + 0.18 * d2 + 0.012 * d2 * d2));
      lightSum += ti * atten * sideBoost;
    }

    if (lightSum <= 0.004) discard;

    float billows = dustBillow(vWorldPos, uTimeS);
    float edgeX = smoothstep(0.0, 0.18, vUv.x) * smoothstep(1.0, 0.82, vUv.x);
    float ndv = abs(dot(normalize(vNormalView), normalize(vViewDir)));
    float camDist = length(cameraPosition - vWorldPos);
    float proxFade = (uMode < 0.5) ? 1.0 : smoothstep(${AIR_DUST_NEAR_FADE_M.toFixed(1)}, 3.8, camDist);

    float shapeMask = 1.0;
    if (uMode < 0.5) {
      // Horizontal floor sheet: gentle grazing preservation so it reads from eye height
      float edgeZ = smoothstep(0.0, 0.16, vUv.y) * smoothstep(1.0, 0.84, vUv.y);
      shapeMask = edgeX * edgeZ * smoothstep(0.01, 0.10, ndv);
    } else if (uMode < 1.5) {
      // Vertical floor-hugging billowing bank: thickest low at column feet with soft tendrils above
      float wispReach = 0.28 + billows * 0.56;
      float topFade = 1.0 - smoothstep(0.10, max(0.32, wispReach), vUv.y);
      float botFade = smoothstep(0.0, 0.06, vUv.y);
      shapeMask = edgeX * topFade * botFade * pow(clamp(ndv, 0.0, 1.0), 0.78) * proxFade;
    } else {
      // Shaped low billowing mid-hall dust cloud: distinct curling cloud-top wisp silhouettes strictly below far doorway
      float wispTop = 0.34 + billows * 0.66;
      float botFade = smoothstep(0.0, 0.12, vUv.y);
      float topFade = 1.0 - smoothstep(0.12, max(0.36, wispTop), vUv.y);
      float farVoidMask = 1.0 - smoothstep(-84.0, -88.0, vWorldPos.z) * smoothstep(2.0, 0.4, abs(vWorldPos.x)) * smoothstep(0.30, 0.75, vUv.y);
      shapeMask = edgeX * botFade * topFade * farVoidMask * pow(clamp(ndv, 0.0, 1.0), 1.05) * proxFade;
    }

    float lightGain = (uMode > 1.5) ? clamp(lightSum * 1.85, 0.0, 0.55) : clamp(lightSum * 1.55, 0.0, 0.92);
    float alpha = billows * shapeMask * lightGain * uOpacity;
    if (alpha < 0.002) discard;

    // Warm golden-amber firelit desert dust in linear space (sRGB G/R ~ 0.62 matching LOOK)
    vec3 col = mix(vec3(0.84, 0.34, 0.07), vec3(0.98, 0.46, 0.11), clamp(lightSum * 1.05, 0.0, 1.0));
    gl_FragColor = vec4(col * alpha, alpha);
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

// --- Cards that fade to nothing close to the camera are not drawn where the camera sees only that part ---
/** Kept inside the fade distance by this much, so a rounding difference can never hide a pixel that would show. */
const AIR_NEAR_FADE_MARGIN_M = 0.002;

const cullFrustum = new THREE.Frustum();
const cullMatrix = new THREE.Matrix4();
const cullEye = new THREE.Vector3();
const cullPoolA: THREE.Vector3[] = Array.from({ length: 12 }, () => new THREE.Vector3());
const cullPoolB: THREE.Vector3[] = Array.from({ length: 12 }, () => new THREE.Vector3());

/**
 * The greatest distance from the camera to any point of the flat four-cornered card (corners in world space, in
 * order round the card) that lies inside the camera's view; -1 when none of it does.
 */
export function farthestSeenPointOfCard(corners: readonly THREE.Vector3[], camera: THREE.Camera): number {
  cullMatrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  cullFrustum.setFromProjectionMatrix(cullMatrix);
  cullEye.setFromMatrixPosition(camera.matrixWorld);
  let from = cullPoolA;
  let to = cullPoolB;
  let count = corners.length;
  for (let i = 0; i < count; i++) from[i].copy(corners[i]);
  for (const plane of cullFrustum.planes) {
    // one cut of the piece by one side of the view (Sutherland-Hodgman); a cut adds at most one corner
    let kept = 0;
    for (let i = 0; i < count; i++) {
      const a = from[i];
      const b = from[(i + 1) % count];
      const da = plane.distanceToPoint(a);
      const db = plane.distanceToPoint(b);
      if (da >= 0) to[kept++].copy(a);
      if (da >= 0 !== db >= 0) to[kept++].copy(a).lerp(b, da / (da - db));
    }
    count = kept;
    if (count === 0) return -1;
    const swap = from;
    from = to;
    to = swap;
  }
  let farthest = 0;
  for (let i = 0; i < count; i++) farthest = Math.max(farthest, from[i].distanceTo(cullEye));
  return farthest;
}

/**
 * Makes the draw of `card` empty whenever all of it that the camera sees lies inside `fadeM`, where `own` (the
 * card's own program) fades it to nothing. Any other material on the card (a view that swaps materials) is drawn
 * as before. The geometry may be shared: the range is set again before every draw.
 */
function skipCardInsideItsNearFade(card: THREE.Mesh, own: THREE.Material, fadeM: number): void {
  const position = card.geometry.getAttribute('position') as THREE.BufferAttribute;
  // a plane of one segment: corners 0, 1, 3, 2 go round it
  const order = [0, 1, 3, 2];
  const corners = order.map(() => new THREE.Vector3());
  card.onBeforeRender = (_renderer, _scene, camera, geometry, material) => {
    let empty = false;
    if (material === own) {
      for (let i = 0; i < 4; i++) corners[i].fromBufferAttribute(position, order[i]).applyMatrix4(card.matrixWorld);
      const farthest = farthestSeenPointOfCard(corners, camera);
      empty = farthest < 0 || farthest <= fadeM - AIR_NEAR_FADE_MARGIN_M;
    }
    geometry.setDrawRange(0, empty ? 0 : Infinity);
  };
  // the whole card again as soon as the draw is made, so nothing else that reads the geometry ever sees it empty
  card.onAfterRender = (_renderer, _scene, _camera, geometry) => {
    geometry.setDrawRange(0, Infinity);
  };
}

export interface GalleryLitAirRig {
  readonly group: THREE.Group;
  readonly update: (states: readonly TorchFireState[], tick: number) => void;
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
  const fanMats: THREE.ShaderMaterial[] = [];
  const fanGroups: THREE.Group[] = [];

  // Fan geometries: subtle near halo on pillar 1; wider golden V-shafts on mid-hall torches (pillars 2/3/4+)
  // angling downward & inward into the center aisle dust and framing the black far-end void in a V-shape
  const nearFanGeo = new THREE.PlaneGeometry(3.8, 4.4, 1, 1);
  nearFanGeo.translate(0, -2.20, 0);
  const midFanGeo = new THREE.PlaneGeometry(4.4, 5.4, 1, 1);
  midFanGeo.translate(0, -2.70, 0);
  disposables.push(nearFanGeo, midFanGeo);

  for (const t of GALLERY_TORCHES) {
    const inwardSign = t.side === 'left' ? 1 : -1;
    const isMidHall = t.pillarNumber >= 2;
    const tSeed = (seed % 1000) * 0.7319 + t.index * 2.399963 + 3.17;
    const fanGroup = new THREE.Group();
    fanGroup.name = `gallery_air_fan_${t.side}_${t.pillarNumber}`;
    // Anchor apex around the burning torch flame so soft rays descend into the low floor haze
    fanGroup.position.set(t.firePoint[0] + inwardSign * 0.08, t.firePoint[1] + 0.10, t.firePoint[2]);
    // Mid-hall torches tilt ~46 deg inward & downward to form LOOK's golden V framing the black void
    fanGroup.rotation.z = inwardSign * (isMidHall ? 0.80 : 0.72);

    const mat = new THREE.ShaderMaterial({
      vertexShader: FAN_VERT,
      fragmentShader: FAN_FRAG,
      uniforms: {
        uTimeS: { value: 0 },
        uSeed: { value: tSeed },
        uFlicker: { value: 0 },
        uOpacity: { value: isMidHall ? (t.side === 'right' ? 0.8 : 0.86) : 0.38 },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    disposables.push(mat);
    fanMats.push(mat);

    // 2 gently angled aisle-facing planes (no cross-hall edge-on planes that streak across close-up king cameras)
    const geo = isMidHall ? midFanGeo : nearFanGeo;
    for (let k = 0; k < 2; k++) {
      const sheet = new THREE.Mesh(geo, mat);
      sheet.rotation.y = (k === 0 ? -0.22 : 0.22) + inwardSign * 0.08;
      sheet.renderOrder = 6;
      sheet.userData = { standin: false, areaId: GALLERY_AREA_ID, unit: GALLERY_UNIT };
      skipCardInsideItsNearFade(sheet, mat, AIR_FAN_NEAR_FADE_M);
      fanGroup.add(sheet);
    }

    fanGroup.visible = false;
    group.add(fanGroup);
    fanGroups.push(fanGroup);
  }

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

  // --- 3. Low rolling flagstone dust (horizontal sheets + 6 staggered floor-hugging billowing banks) ---
  const torchPositions = GALLERY_TORCHES.map(
    (t) => new THREE.Vector3(t.firePoint[0], t.firePoint[1], t.firePoint[2]),
  );
  const torchIntensities = new Array<number>(16).fill(0);

  const dustMats: THREE.ShaderMaterial[] = [];
  const floorY = GALLERY_BOUNDS.floorLevel; // -3.5 m
  const floorLayerGeo = new THREE.PlaneGeometry(7.2, 24.0, 1, 1);
  floorLayerGeo.rotateX(-Math.PI * 0.5);
  disposables.push(floorLayerGeo);

  const floorHeights = [0.06, 0.24, 0.46];
  const floorOpacities = [0.046, 0.032, 0.02]; // polish round: low rolling dust that reads at gallery.look

  for (let li = 0; li < floorHeights.length; li++) {
    const mat = new THREE.ShaderMaterial({
      vertexShader: ROLLING_DUST_VERT,
      fragmentShader: ROLLING_DUST_FRAG,
      uniforms: {
        uTimeS: { value: 0 },
        uSeed: { value: (seed % 1000) * 0.7319 + 11.3 },
        uOpacity: { value: floorOpacities[li] },
        uLayerPhase: { value: li * 2.37 + 0.5 },
        uMode: { value: 0.0 },
        uTorchPos: { value: torchPositions },
        uTorchInt: { value: torchIntensities },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const sheet = new THREE.Mesh(floorLayerGeo, mat);
    sheet.name = `gallery_rolling_floor_dust_${li}`;
    sheet.position.set(0, floorY + floorHeights[li], -81.5);
    sheet.renderOrder = 7;
    sheet.userData = { standin: false, areaId: GALLERY_AREA_ID, unit: GALLERY_UNIT };
    group.add(sheet);
    dustMats.push(mat);
    disposables.push(mat);
  }

  // 10 staggered floor-hugging billowing dust banks strictly low on the floor (height 1.55 m so far end above floor stays pitch black!)
  const bankGeo = new THREE.PlaneGeometry(7.6, 1.55, 1, 1);
  bankGeo.translate(0, 0.775, 0);
  disposables.push(bankGeo);
  const bankZs = [-73.2, -75.0, -76.8, -78.6, -80.4, -82.2, -84.0, -85.8, -87.6, -89.2];
  for (let bi = 0; bi < bankZs.length; bi++) {
    const mat = new THREE.ShaderMaterial({
      vertexShader: ROLLING_DUST_VERT,
      fragmentShader: ROLLING_DUST_FRAG,
      uniforms: {
        uTimeS: { value: 0 },
        uSeed: { value: (seed % 1000) * 0.7319 + 14.9 },
        uOpacity: { value: 0.042 },
        uLayerPhase: { value: bi * 1.93 + 0.8 },
        uMode: { value: 1.0 },
        uTorchPos: { value: torchPositions },
        uTorchInt: { value: torchIntensities },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const bank = new THREE.Mesh(bankGeo, mat);
    bank.name = `gallery_floor_dust_bank_${bi}`;
    bank.position.set(0, floorY, bankZs[bi]);
    bank.renderOrder = 7;
    bank.userData = { standin: false, areaId: GALLERY_AREA_ID, unit: GALLERY_UNIT };
    skipCardInsideItsNearFade(bank, mat, AIR_DUST_NEAR_FADE_M);
    group.add(bank);
    dustMats.push(mat);
    disposables.push(mat);
  }

  // --- 4. Layered billowing floor-hugging mid-hall dust clouds (height 1.46 m resting on floorY -> far doorway stays pitch black!) ---
  const veilGeo = new THREE.PlaneGeometry(7.4, 1.46, 1, 1);
  disposables.push(veilGeo);
  const veilZs = [-78.5, -80.5, -82.5, -84.5, -86.5];
  for (let vi = 0; vi < veilZs.length; vi++) {
    const mat = new THREE.ShaderMaterial({
      vertexShader: ROLLING_DUST_VERT,
      fragmentShader: ROLLING_DUST_FRAG,
      uniforms: {
        uTimeS: { value: 0 },
        uSeed: { value: (seed % 1000) * 0.7319 + 19.7 },
        uOpacity: { value: 0.078 },
        uLayerPhase: { value: vi * 3.11 + 1.4 },
        uMode: { value: 2.0 },
        uTorchPos: { value: torchPositions },
        uTorchInt: { value: torchIntensities },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const veil = new THREE.Mesh(veilGeo, mat);
    veil.name = `gallery_shaped_haze_veil_${vi}`;
    veil.position.set(0, floorY + 0.73, veilZs[vi]);
    veil.renderOrder = 6;
    veil.userData = { standin: false, areaId: GALLERY_AREA_ID, unit: GALLERY_UNIT };
    skipCardInsideItsNearFade(veil, mat, AIR_DUST_NEAR_FADE_M);
    group.add(veil);
    dustMats.push(mat);
    disposables.push(mat);
  }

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
      torchIntensities[i] = flk;
      if (flk > maxNearFlicker) maxNearFlicker = flk;

      const fg = fanGroups[i];
      const fm = fanMats[i];
      fg.visible = flk > 0.002;
      if (fg.visible) {
        fm.uniforms.uTimeS.value = timeS;
        fm.uniforms.uFlicker.value = flk;
      }
    }
    emberMat.uniforms.uFireGain.value = maxNearFlicker;

    for (let i = 0; i < dustMats.length; i++) {
      dustMats[i].uniforms.uTimeS.value = timeS;
    }
  };

  return {
    group,
    update,
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}
