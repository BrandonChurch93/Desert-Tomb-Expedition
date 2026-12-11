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

const BRIDGE_AIR_FRAG = /* glsl */ `
  uniform float uTimeS;
  uniform float uSeed;
  uniform float uIntensity;
  uniform float uOpacity;
  varying vec2 vUv;
  varying vec3 vWorldPos;
  varying vec3 vNormalView;
  varying vec3 vViewDir;

  void main() {
    if (uIntensity <= 0.001) discard;

    // Fade strictly to 0 at grazing angles and close camera proximity (no visible card edges)
    float ndv = abs(dot(normalize(vNormalView), normalize(vViewDir)));
    float viewFade = smoothstep(0.18, 0.72, ndv);
    float camDist = length(cameraPosition - vWorldPos);
    float proxFade = smoothstep(1.8, 4.8, camDist);

    // Soft dome/plume shape: widest and brightest above the far gilded doorway, tapering softly to edges
    vec2 centered = vec2((vUv.x - 0.5) * 2.0, (vUv.y - 0.48) * 2.0);
    float borderX = smoothstep(0.0, 0.22, vUv.x) * smoothstep(1.0, 0.78, vUv.x);
    float borderY = smoothstep(0.0, 0.22, vUv.y) * smoothstep(1.0, 0.76, vUv.y);

    // Subtle rising firelit dust turbulence (irrational ratios, never loops)
    float t = uTimeS * 0.22;
    vec3 w = vWorldPos * 0.72;
    float wisp = 0.74
      + 0.16 * sin(w.x * 1.9 + w.y * 1.1 - t * 1.4142 + uSeed)
      + 0.10 * cos(w.z * 1.7 - w.y * 1.5 - t * 1.7321 + uSeed * 1.7);

    // Overhead luminous golden sunbeam shaft with fanning crepuscular rays descending onto the sun-disc portal (matching S06)
    float fanX = (vUv.x - 0.5) / (0.68 + 0.58 * (1.0 - vUv.y));
    float shaftCoord = fanX * 3.1 + (vUv.y - 0.5) * 0.22;
    float rays = 0.42
      + 0.34 * exp(-pow((shaftCoord + 0.92) * 3.6, 2.0))
      + 0.48 * exp(-pow((shaftCoord + 0.36) * 3.4, 2.0))
      + 0.58 * exp(-pow((shaftCoord - 0.08) * 3.1, 2.0))
      + 0.44 * exp(-pow((shaftCoord - 0.48) * 3.5, 2.0))
      + 0.30 * exp(-pow((shaftCoord - 0.96) * 3.8, 2.0));
    float coneX = exp(-pow(fanX * 1.48, 2.0));
    float vertGrad = 0.26 + 0.74 * smoothstep(0.08, 0.88, vUv.y);
    float shape = coneX * rays * vertGrad * 1.18;

    // Linear-space warm golden sunbeam (low linear blue preserves rich sunlit gold after ACES/sRGB encoding)
    vec3 shaftLow = vec3(1.0, 0.52, 0.09);
    vec3 shaftHigh = vec3(1.0, 0.72, 0.22);
    vec3 col = mix(shaftLow, shaftHigh, smoothstep(0.18, 0.90, vUv.y));

    // Distant warm golden dust/torch-glow veil inside the far open doorway threshold (z < -64.8)
    // softens the dark doorway cutout against S06's glowing golden portal while staying transparent as the walker approaches
    float isThreshold = 1.0 - smoothstep(-65.05, -64.75, vWorldPos.z);
    float threshRadial = exp(-dot(centered * vec2(0.76, 0.70), centered * vec2(0.76, 0.70)) * 0.85);
    float threshGlow = threshRadial * (0.76 + 0.24 * smoothstep(0.08, 0.86, vUv.y));
    float finalShape = mix(shape, threshGlow * 1.95, isThreshold);
    // Linear-space warm amber-gold torchlight (low linear blue avoids olive-grey desaturation after sRGB encoding)
    vec3 threshCol = mix(vec3(1.0, 0.36, 0.04), vec3(1.0, 0.56, 0.10), smoothstep(0.10, 0.86, vUv.y));
    col = mix(col, threshCol, isThreshold);

    float alpha = finalShape * borderX * borderY * viewFade * proxFade * wisp * uIntensity * uOpacity;
    if (alpha < 0.002) discard;

    gl_FragColor = vec4(col * alpha, alpha);
  }
`;

export interface BridgeLitAirRig {
  readonly mesh: THREE.Mesh;
  readonly update: (timeS: number, fireIntensity01: number) => void;
  readonly dispose: () => void;
}

/**
 * Creates a single-draw-call merged atmospheric firelit dust-glow volume streaming down over the
 * far gilded doorway, sun disc, and flanking columns (z in [-65.35, -62.45], y in [-3.5, 2.4]).
 * Driven solely by the far fire bowls' lit state and flicker (`fires` group, zero constant floor).
 */
export function createBridgeLitAir(seed: number): BridgeLitAirRig {
  // Three broad overhead golden dust-shaft planes + one compact threshold haze quad inside the far doorway (1 draw call, 8 triangles)
  const planes: Array<{ z: number; y: number; w: number; h: number }> = [
    { z: -65.35, y: -2.35, w: 1.55, h: 2.55 },
    { z: -64.35, y: -0.55, w: 4.2, h: 5.8 },
    { z: -63.45, y: -0.45, w: 3.8, h: 5.5 },
    { z: -62.45, y: -0.35, w: 3.3, h: 5.0 },
  ];

  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  let vertOffset = 0;

  for (const p of planes) {
    const hw = p.w * 0.5;
    const hh = p.h * 0.5;
    // Quad facing +Z (DoubleSide shader handles both directions smoothly via abs(dot))
    positions.push(
      -hw, p.y - hh, p.z,
       hw, p.y - hh, p.z,
       hw, p.y + hh, p.z,
      -hw, p.y + hh, p.z,
    );
    for (let i = 0; i < 4; i++) normals.push(0, 0, 1);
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
      uOpacity: { value: 0.34 },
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
