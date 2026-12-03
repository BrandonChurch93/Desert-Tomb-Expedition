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

    // Smooth grazing-angle fade so crossed sheets never read as flat cards
    float ndv = abs(dot(normalize(vNormalView), normalize(vViewDir)));
    float viewFade = pow(clamp(ndv, 0.0, 1.0), 1.15);

    // Torch apex sits at top-center (u = 0.5, v = 1.0); fan spreads wide & soft downward & inward toward v = 0.0
    float down = clamp(1.0 - vUv.y, 0.0, 1.0);
    float halfSpread = mix(0.22, 0.50, pow(down, 0.68));
    float dx = abs(vUv.x - 0.5) / max(halfSpread, 0.08);
    float beamShape = exp(-dx * dx * 1.45) * smoothstep(1.30, 0.15, dx);

    // Wide, feathered start around the flame halo and gentle dissipation into the floor dust
    float apexFade = smoothstep(0.0, 0.18, down);
    float tailFade = 1.0 - smoothstep(0.35, 1.0, down);
    float border = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.86, vUv.x);

    // Soft multi-ray volumetric dust shafts + slow 3D world-space turbulence (irrational frequencies, never loops)
    float rayAngle = (vUv.x - 0.5) / max(0.24 + down * 0.78, 0.24);
    float t = uTimeS * 0.22;
    float rays = 0.74
      + 0.16 * sin(rayAngle * 11.0 + uSeed * 2.3 + t * 0.732)
      + 0.10 * cos(rayAngle * 19.0 - uSeed * 1.7 - t * 1.118);

    vec3 w = vWorldPos * 1.05;
    float dust = 0.68
      + 0.20 * sin(w.x * 1.8 + w.y * 1.4 - t * 1.4142 + uSeed)
      + 0.12 * cos(w.z * 2.0 - w.y * 1.3 + t * 1.7321 + uSeed * 2.1);

    // Warm golden-amber volumetric scatter through dusty air (#f2b860 -> #ffdfa0 near flame)
    vec3 col = mix(vec3(0.95, 0.68, 0.30), vec3(1.0, 0.85, 0.52), exp(-down * 2.4));
    float alpha = beamShape * apexFade * tailFade * border * viewFade * rays * dust * uFlicker * uOpacity;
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
    // Stronger rolling plumes near pillars tapering into looser tendrils across the center aisle
    float pillarRoll = 0.72 + 0.42 * smoothstep(0.5, 3.3, abs(wp.x));
    return pow(smoothstep(0.30, 0.86, raw), 1.35) * pillarRoll;
  }

  void main() {
    // Accumulate warm side-scatter strictly from active lit torches — ZERO constant floor!
    float lightSum = 0.0;
    for (int i = 0; i < 16; i++) {
      float ti = uTorchInt[i];
      if (ti <= 0.001) continue;
      vec3 toTorch = uTorchPos[i] - vWorldPos;
      float d2 = dot(toTorch, toTorch);
      if (d2 > 64.0) continue; // Strict cutoff past 8 m -> unlit far end stays pitch black!
      vec3 L = toTorch * inversesqrt(max(d2, 0.05));
      float sideBoost = mix(0.60, 1.45, clamp(1.0 - abs(L.y), 0.0, 1.0));
      float atten = 1.0 / (1.0 + 0.18 * d2 + 0.012 * d2 * d2);
      lightSum += ti * atten * sideBoost;
    }

    if (lightSum <= 0.004) discard;

    float billows = dustBillow(vWorldPos, uTimeS);
    float edgeX = smoothstep(0.0, 0.18, vUv.x) * smoothstep(1.0, 0.82, vUv.x);
    float ndv = abs(dot(normalize(vNormalView), normalize(vViewDir)));

    float shapeMask = 1.0;
    if (uMode < 0.5) {
      // Horizontal floor sheet: gentle grazing preservation so it reads from eye height
      float edgeZ = smoothstep(0.0, 0.16, vUv.y) * smoothstep(1.0, 0.84, vUv.y);
      shapeMask = edgeX * edgeZ * smoothstep(0.01, 0.10, ndv);
    } else if (uMode < 1.5) {
      // Vertical floor-hugging billowing bank: loose curling wisps rising high from pillar bases with dark gaps between
      float wispReach = 0.26 + billows * 0.72;
      float topFade = 1.0 - smoothstep(0.12, max(0.30, wispReach), vUv.y);
      float botFade = smoothstep(0.0, 0.08, vUv.y);
      shapeMask = edgeX * topFade * botFade * pow(clamp(ndv, 0.0, 1.0), 0.85);
    } else {
      // Shaped mid-hall depth veil: soft perimeter & wispy cloud voids
      float edgeY = smoothstep(0.0, 0.22, vUv.y) * smoothstep(1.0, 0.78, vUv.y);
      shapeMask = edgeX * edgeY * pow(clamp(ndv, 0.0, 1.0), 1.15);
    }

    float alpha = billows * shapeMask * clamp(lightSum * 1.85, 0.0, 1.45) * uOpacity;
    if (alpha < 0.002) discard;

    // Warm desert dust illuminated by firelight (#d4b483 -> #f5cf8c)
    vec3 col = mix(vec3(0.80, 0.58, 0.30), vec3(0.96, 0.78, 0.48), clamp(lightSum * 1.05, 0.0, 1.0));
    gl_FragColor = vec4(col * alpha, alpha);
  }
`;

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

  // Fan geometry: wide soft volumetric shaft extending downward & inward into the dusty aisle
  const fanGeo = new THREE.PlaneGeometry(5.2, 5.1, 1, 1);
  fanGeo.translate(0, -2.55, 0);
  disposables.push(fanGeo);

  for (const t of GALLERY_TORCHES) {
    const inwardSign = t.side === 'left' ? 1 : -1;
    const tSeed = (seed % 1000) * 0.7319 + t.index * 2.399963 + 3.17;
    const fanGroup = new THREE.Group();
    fanGroup.name = `gallery_air_fan_${t.side}_${t.pillarNumber}`;
    // Anchor apex around the burning torch flame so the soft halo feathers out smoothly
    fanGroup.position.set(t.firePoint[0] + inwardSign * 0.06, t.firePoint[1] + 0.18, t.firePoint[2]);
    // Tilt the fan inward & downward into the dark center aisle (~40 deg, matching LOOK's diagonal light fans!)
    fanGroup.rotation.z = inwardSign * 0.70;

    const mat = new THREE.ShaderMaterial({
      vertexShader: FAN_VERT,
      fragmentShader: FAN_FRAG,
      uniforms: {
        uTimeS: { value: 0 },
        uSeed: { value: tSeed },
        uFlicker: { value: 0 },
        uOpacity: { value: 0.25 },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    disposables.push(mat);
    fanMats.push(mat);

    // 3 crossed planes around the tilted beam axis — full 3D volumetric fan from every angle, zero view-sliding
    for (let k = 0; k < 3; k++) {
      const sheet = new THREE.Mesh(fanGeo, mat);
      sheet.rotation.y = (k * Math.PI) / 3 + (inwardSign > 0 ? 0.14 : -0.14);
      sheet.renderOrder = 6;
      sheet.userData = { standin: false, areaId: GALLERY_AREA_ID, unit: GALLERY_UNIT };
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
  const floorLayerGeo = new THREE.PlaneGeometry(7.0, 22.0, 1, 1);
  floorLayerGeo.rotateX(-Math.PI * 0.5);
  disposables.push(floorLayerGeo);

  const floorHeights = [0.06, 0.22, 0.40];
  const floorOpacities = [0.24, 0.19, 0.13];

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
    sheet.position.set(0, floorY + floorHeights[li], -84.0);
    sheet.renderOrder = 7;
    sheet.userData = { standin: false, areaId: GALLERY_AREA_ID, unit: GALLERY_UNIT };
    group.add(sheet);
    dustMats.push(mat);
    disposables.push(mat);
  }

  // 8 staggered floor-hugging billowing dust banks across the lit mid-aisle (taller loose curling wisps, zero far-end glow)
  const bankGeo = new THREE.PlaneGeometry(7.6, 2.55, 1, 1);
  bankGeo.translate(0, 1.275, 0);
  disposables.push(bankGeo);
  const bankZs = [-77.2, -79.0, -80.8, -82.6, -84.4, -86.2, -88.0, -89.6];
  for (let bi = 0; bi < bankZs.length; bi++) {
    const mat = new THREE.ShaderMaterial({
      vertexShader: ROLLING_DUST_VERT,
      fragmentShader: ROLLING_DUST_FRAG,
      uniforms: {
        uTimeS: { value: 0 },
        uSeed: { value: (seed % 1000) * 0.7319 + 14.9 },
        uOpacity: { value: 0.25 },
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
    group.add(bank);
    dustMats.push(mat);
    disposables.push(mat);
  }

  // --- 4. Shaped mid-hall depth haze veils (ONLY in the lit zone; far end z < -88 stays dark!) ---
  const veilGeo = new THREE.PlaneGeometry(6.8, 3.8, 1, 1);
  disposables.push(veilGeo);
  const veilZs = [-80.5, -84.5];
  for (let vi = 0; vi < veilZs.length; vi++) {
    const mat = new THREE.ShaderMaterial({
      vertexShader: ROLLING_DUST_VERT,
      fragmentShader: ROLLING_DUST_FRAG,
      uniforms: {
        uTimeS: { value: 0 },
        uSeed: { value: (seed % 1000) * 0.7319 + 19.7 },
        uOpacity: { value: 0.055 },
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
    veil.position.set(0, -1.25, veilZs[vi]);
    veil.renderOrder = 6;
    veil.userData = { standin: false, areaId: GALLERY_AREA_ID, unit: GALLERY_UNIT };
    group.add(veil);
    dustMats.push(mat);
    disposables.push(mat);
  }

  const update = (states: readonly TorchFireState[], tick: number): void => {
    const timeS = tick / 60;
    moteMat.uniforms.uTimeS.value = timeS;

    for (let i = 0; i < GALLERY_TORCHES.length; i++) {
      const flk = states[i]?.flicker ?? 0;
      flickerUniform[i] = flk;
      torchIntensities[i] = flk;

      const fg = fanGroups[i];
      const fm = fanMats[i];
      fg.visible = flk > 0.002;
      if (fg.visible) {
        fm.uniforms.uTimeS.value = timeS;
        fm.uniforms.uFlicker.value = flk;
      }
    }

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
