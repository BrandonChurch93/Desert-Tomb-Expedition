// Firelit dusty air glow for Area 5 (The blade bridge), adapted from the gallery's lit-air recipe
// (src/world/gallery/fire/litAir.ts).
// Pure deterministic function of (timeS, seed, fireIntensity01):
// - Zero constant light floor: when the chamber's fires are unlit (fireIntensity01 <= 0.001),
//   every fragment discards and the mesh is hidden.
// - Smooth grazing-angle and proximity fade so planes never show hard card edges from any walker angle
//   (including looking back from the gallery through the key room doors).

import * as THREE from 'three';
import { BRIDGE_AREA_ID, BRIDGE_UNIT } from './spec';

const BRIDGE_AIR_VERT = /* glsl */ `
  attribute float aKind;
  varying vec2 vUv;
  varying vec3 vWorldPos;
  varying vec3 vNormalView;
  varying vec3 vViewDir;
  varying float vKind;

  void main() {
    vUv = uv;
    vKind = aKind;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    vec4 mvPos = viewMatrix * wp;
    vNormalView = normalize(normalMatrix * normal);
    vViewDir = normalize(-mvPos.xyz);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const BRIDGE_AIR_FRAG = /* glsl */ `
  uniform float uTimeS;
  uniform float uSeed;
  uniform float uIntensity;
  uniform float uOpacity;
  varying vec2 vUv;
  varying vec3 vWorldPos;
  varying vec3 vNormalView;
  varying vec3 vViewDir;
  varying float vKind;

  void main() {
    if (uIntensity <= 0.001) discard;

    // Fade strictly to 0 at grazing angles and close camera proximity (no visible card edges)
    float ndv = abs(dot(normalize(vNormalView), normalize(vViewDir)));
    float viewFade = smoothstep(0.18, 0.72, ndv);
    float camDist = length(cameraPosition - vWorldPos);
    float proxFade = smoothstep(1.8, 4.8, camDist);

    float t = uTimeS * 0.18;
    vec3 w = vWorldPos * 0.72;
    float wisp = 0.84
      + 0.09 * sin(w.x * 1.8 + w.y * 1.2 - t * 1.4142 + uSeed)
      + 0.07 * cos(w.z * 1.6 - w.y * 1.5 - t * 1.7321 + uSeed * 1.7);

    float borderX = smoothstep(0.0, 0.34, vUv.x) * smoothstep(1.0, 0.66, vUv.x);
    float borderY = smoothstep(0.0, 0.22, vUv.y) * smoothstep(1.0, 0.84, vUv.y);

    if (vKind < 0.5) {
      // Kind 0: Soft broad warm dusty light spreading from above (Item B, S06: T1_slot ~59.8 L* / 24.9 C*, sun disc reads clearly)
      float cx = (vUv.x - 0.5) * 2.0;
      float down = 1.0 - vUv.y; // 0 at top, 1 at bottom
      // Broad fan outward from above so light spreads softly across Top_middle without bleaching T1_slot
      float fanCoord = cx / (0.68 + down * 0.92);
      float fanEnv = exp(-(fanCoord * fanCoord) * 0.85);
      // Soft diagonal dusty sunbeam streaks
      float ray1 = pow(0.5 + 0.5 * sin(fanCoord * 6.5 + 0.4 + uSeed), 2.0);
      float ray2 = pow(0.5 + 0.5 * cos(fanCoord * 11.5 - 0.9 - uSeed * 1.3), 2.2);
      float dustRays = 0.42 + 0.36 * ray1 + 0.22 * ray2;
      float rayEnvelope = smoothstep(0.06, 0.86, vUv.y) * fanEnv * dustRays;
      // Clear cutout over the enlarged 3D gold sun disc so disc & rays read sharply through the light
      float dSun = length(vec2((vUv.x - 0.5) * 2.6, (vUv.y - 0.48) * 2.4));
      float sunClear = smoothstep(0.24, 0.66, dSun);
      float hazeShape = clamp(rayEnvelope * (0.28 + 0.72 * sunClear), 0.0, 1.0);
      vec3 lowCol = vec3(0.98, 0.76, 0.38);
      vec3 highCol = vec3(1.00, 0.88, 0.56);
      vec3 col = mix(lowCol, highCol, smoothstep(0.14, 0.88, vUv.y));
      float softX = smoothstep(0.03, 0.32, vUv.x) * smoothstep(0.97, 0.68, vUv.x);
      float alpha = hazeShape * softX * borderY * viewFade * proxFade * wisp * uIntensity * uOpacity * 0.96;
      if (alpha < 0.002) discard;
      vec3 outRgb = min(col * alpha, vec3(0.45));
      gl_FragColor = vec4(outRgb, min(alpha, 0.56));
    } else if (vKind < 1.5) {
      // Kind 1: Warm radial firelight bloom around each far fire bowl lighting adjacent walls (Item C, S06)
      vec2 d = (vUv - 0.5) * 2.0;
      float r2 = dot(d, d);
      float glow = exp(-r2 * 3.2) * smoothstep(1.0, 0.16, r2);
      vec3 col = vec3(1.0, 0.74, 0.34);
      float alpha = glow * viewFade * proxFade * wisp * uIntensity * 0.28;
      if (alpha < 0.002) discard;
      gl_FragColor = vec4(col * alpha, alpha);
    } else {
      // Kind 2: Subtle cool-neutral chasm pit mist veil (keeps Pit_L / Pit_R C* <= 6, L* <= 7, Item D, S06)
      float cx = (vUv.x - 0.5) * 2.0;
      float cy = (vUv.y - 0.5) * 2.0;
      float pitGlow = exp(-(cx * cx * 1.4 + cy * cy * 2.2));
      vec3 col = vec3(0.16, 0.20, 0.26);
      float alpha = pitGlow * borderX * borderY * viewFade * proxFade * wisp * uIntensity * 0.025;
      if (alpha < 0.002) discard;
      gl_FragColor = vec4(col * alpha, alpha);
    }
  }
`;

export interface BridgeLitAirRig {
  readonly mesh: THREE.Mesh;
  readonly update: (timeS: number, fireIntensity01: number) => void;
  readonly dispose: () => void;
}

/**
 * Creates a single-draw-call merged atmospheric volume:
 * 1. Dusty warm-pale light beam from above at the far end (z in [-64.45, -62.95])
 * 2. Soft fire-glow halos around both far fire bowls (+/-2.10, -2.28, -64.12)
 * 3. Subtle haze over the chasm pit (y = -4.25, z = -59.5)
 * Driven solely by the far fire bowls' lit state and flicker (`fires` group, zero constant floor).
 */
export function createBridgeLitAir(seed: number): BridgeLitAirRig {
  const planes: Array<{ x: number; y: number; z: number; w: number; h: number; kind: number }> = [
    // Far overhead dusty light shaft (3 wide staggered planes spreading softly across Top_middle)
    { x: 0, y: 0.30, z: -64.45, w: 6.2, h: 4.6, kind: 0 },
    { x: 0, y: 0.20, z: -63.70, w: 5.6, h: 4.4, kind: 0 },
    { x: 0, y: 0.10, z: -62.95, w: 5.0, h: 4.0, kind: 0 },
    // Warm radial fire-glow halos around left & right bronze fire bowls (raised to match raised bowl rims)
    { x: -2.10, y: -1.85, z: -64.10, w: 2.6, h: 2.5, kind: 1 },
    { x: 2.10, y: -1.85, z: -64.10, w: 2.6, h: 2.5, kind: 1 },
    // Subtle chasm pit haze veil
    { x: 0, y: -4.25, z: -59.80, w: 5.0, h: 2.2, kind: 2 },
  ];

  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const kinds: number[] = [];
  const indices: number[] = [];
  let vertOffset = 0;

  for (const p of planes) {
    const hw = p.w * 0.5;
    const hh = p.h * 0.5;
    positions.push(
      p.x - hw, p.y - hh, p.z,
      p.x + hw, p.y - hh, p.z,
      p.x + hw, p.y + hh, p.z,
      p.x - hw, p.y + hh, p.z,
    );
    for (let i = 0; i < 4; i++) {
      normals.push(0, 0, 1);
      kinds.push(p.kind);
    }
    uvs.push(0, 0, 1, 0, 1, 1, 0, 1);
    indices.push(
      vertOffset + 0, vertOffset + 1, vertOffset + 2,
      vertOffset + 0, vertOffset + 2, vertOffset + 3,
    );
    vertOffset += 4;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('aKind', new THREE.Float32BufferAttribute(kinds, 1));
  geo.setIndex(indices);
  geo.computeBoundingBox();
  geo.computeBoundingSphere();

  const mat = new THREE.ShaderMaterial({
    name: 'bridge_lit_air_glow_mat',
    vertexShader: BRIDGE_AIR_VERT,
    fragmentShader: BRIDGE_AIR_FRAG,
    uniforms: {
      uTimeS: { value: 0 },
      uSeed: { value: (seed % 1000) * 0.137 },
      uIntensity: { value: 0 },
      uOpacity: { value: 1.0 },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'bridge_lit_air_glow';
  mesh.renderOrder = 3;
  mesh.frustumCulled = false;
  mesh.userData = {
    isStandIn: true,
    standin: true,
    areaId: BRIDGE_AREA_ID,
    unit: BRIDGE_UNIT,
    kind: 'fx',
    lightGroup: 'fires',
  };

  const update = (timeS: number, fireIntensity01: number): void => {
    const clamped = Math.max(0, Math.min(1.5, fireIntensity01));
    mat.uniforms.uTimeS.value = timeS;
    mat.uniforms.uIntensity.value = clamped;
    mesh.visible = clamped > 0.001;
  };

  return {
    mesh,
    update,
    dispose: () => {
      geo.dispose();
      mat.dispose();
    },
  };
}
