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
  varying float vViewProxFade;

  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    vec4 mvPos = viewMatrix * wp;
    vec3 nView = normalize(normalMatrix * normal);
    vec3 vDir = normalize(-mvPos.xyz);
    float ndv = abs(dot(nView, vDir));
    float viewFade = smoothstep(0.18, 0.72, ndv);
    float camDist = length(cameraPosition - wp.xyz);
    float proxFade = smoothstep(1.8, 4.8, camDist);
    vViewProxFade = viewFade * proxFade;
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
  varying float vViewProxFade;

  void main() {
    if (uIntensity <= 0.001 || vViewProxFade < 0.002) discard;

    // Soft dome/plume shape: widest and brightest above the far gilded doorway, tapering softly into upper entablature
    float borderX = smoothstep(0.0, 0.22, vUv.x) * (1.0 - smoothstep(0.78, 1.0, vUv.x));
    float borderY = smoothstep(0.0, 0.22, vUv.y) * (1.0 - smoothstep(0.66, 1.0, vUv.y));
    float maskBase = borderX * borderY * vViewProxFade;
    if (maskBase < 0.002) discard;

    // Subtle rising firelit dust turbulence (irrational ratios, never loops)
    float t = uTimeS * 0.22;
    vec3 w = vWorldPos * 0.72;
    float wisp = 0.74
      + 0.16 * sin(w.x * 1.9 + w.y * 1.1 - t * 1.4142 + uSeed)
      + 0.10 * cos(w.z * 1.7 - w.y * 1.5 - t * 1.7321 + uSeed * 1.7);

    float finalShape;
    vec3 col;
    if (vWorldPos.z < -64.9) {
      // Recessed passage depth inside the far doorway: subtle warm firelit jamb-return spill along the inner edges
      // plus a dim floor-anchored misty chamber gradient that falls off into deep shadow under the lintel
      float ax = abs(vUv.x - 0.5) * 2.0; // 0 at centreline, 1 at quad edge
      float jambReturn = smoothstep(0.32, 0.76, ax) * (1.0 - smoothstep(0.76, 0.96, ax)) * (0.45 + 0.55 * (1.0 - smoothstep(0.25, 0.88, vUv.y)));
      float floorBounce = exp(-pow((vUv.x - 0.5) * 1.45, 2.0)) * (1.0 - smoothstep(0.08, 0.76, vUv.y));
      float farChamberMist = exp(-pow((vUv.x - 0.5) * 1.65, 2.0)) * smoothstep(0.10, 0.45, vUv.y) * (1.0 - smoothstep(0.50, 0.94, vUv.y));
      finalShape = jambReturn * 1.45 + floorBounce * 1.65 + farChamberMist * 1.25;
      vec3 warmJamb = vec3(0.86, 0.42, 0.13);
      vec3 coolMist = vec3(0.46, 0.38, 0.28);
      col = mix(warmJamb, coolMist, clamp(farChamberMist * 1.15 * (1.0 - jambReturn * 0.55), 0.0, 0.68));
    } else {
      // Overhead luminous desert-ivory cathedral sunbeam cone with soft diverging crepuscular rays onto the sun-disc portal (S06)
      float fanX = (vUv.x - 0.5) / (0.50 + 0.78 * (1.0 - vUv.y));
      float fx = fanX * 1.38;
      float coneX = exp(-fx * fx);
      float shaftCoord = fanX * 2.95 + (vUv.y - 0.5) * 0.14;
      vec4 rv = (shaftCoord + vec4(0.92, 0.36, -0.10, -0.56)) * vec4(3.5, 3.2, 3.0, 3.4);
      float r5 = (shaftCoord - 0.98) * 3.8;
      // Soft continuous atmospheric core + distinct, graceful diverging crepuscular ray ribbons (S06)
      float rays = 0.32
        + dot(vec4(0.34, 0.50, 0.56, 0.42), exp(-rv * rv * 1.35))
        + 0.30 * exp(-r5 * r5 * 1.35);
      // Fine sparkling sunlit dust motes suspended inside the upper sunbeam cone (zero extra geometry)
      vec2 speckCell = floor(vec2(vWorldPos.x * 15.5, vWorldPos.y * 15.5 - uTimeS * 0.18 + vWorldPos.z * 3.7));
      vec2 speckFrac = fract(vec2(vWorldPos.x * 15.5, vWorldPos.y * 15.5 - uTimeS * 0.18 + vWorldPos.z * 3.7)) - 0.5;
      float speckHash = fract(sin(dot(speckCell, vec2(127.1, 311.7)) + uSeed * 7.3) * 43758.5453);
      float speckMask = smoothstep(0.89, 0.994, speckHash) * exp(-dot(speckFrac, speckFrac) * 44.0);
      float topAperture = smoothstep(0.22, 0.88, vUv.y);
      float vertGrad = 0.16 + 0.84 * smoothstep(0.08, 0.84, vUv.y);
      // Carve contrast around the shadowed doorway aperture (|x| < 0.62, y < -1.25) so the interior recession stays deep
      float doorHole = (1.0 - smoothstep(0.45, 0.72, abs(vWorldPos.x))) * (1.0 - smoothstep(-1.42, -1.10, vWorldPos.y));
      finalShape = (coneX * rays * vertGrad * 1.72 + coneX * speckMask * topAperture * 3.6) * (1.0 - 0.72 * doorHole);
      // Luminous warm desert-ivory daylight at the ceiling shaft warming to pale sunlit gold over the sun disc (S06)
      col = mix(vec3(1.0, 0.76, 0.38), vec3(1.0, 0.95, 0.80), smoothstep(0.22, 0.88, vUv.y));
    }

    float alpha = finalShape * maskBase * wisp * uIntensity * uOpacity;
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
  // Two overhead golden dust-shaft planes + one compact threshold haze quad inside the far doorway (1 draw call, 6 triangles)
  const planes: Array<{ z: number; y: number; w: number; h: number }> = [
    { z: -65.35, y: -2.35, w: 1.55, h: 2.55 },
    { z: -64.35, y: -0.50, w: 3.7, h: 5.4 },
    { z: -63.05, y: -0.40, w: 3.3, h: 4.8 },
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
