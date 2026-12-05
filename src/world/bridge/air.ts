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

    // Soft golden rays & dusty haze pooling above the gilded doorway and sun disc (matching S06, group: fires)
    float cx = (vUv.x - 0.5) * 2.0;
    float cy = (vUv.y - 0.58) * 2.0;
    float radial = exp(-(cx * cx * 1.45 + cy * cy * 1.35));
    // Soft diverging dusty rays fanning down from above the sun disc (vUv.y -> 1.0)
    float fanCoord = (vUv.x - 0.5) / (0.35 + (1.0 - vUv.y) * 0.85);
    float rays = 0.55
      + 0.25 * sin(fanCoord * 13.0 + uSeed)
      + 0.20 * cos(fanCoord * 23.0 - uSeed * 1.3);
    float rayEnvelope = smoothstep(0.18, 0.88, vUv.y) * exp(-cx * cx * 2.2) * clamp(rays, 0.25, 1.0);
    float bowlL = exp(-((vUv.x - 0.16) * (vUv.x - 0.16) * 8.0 + (vUv.y - 0.22) * (vUv.y - 0.22) * 5.0));
    float bowlR = exp(-((vUv.x - 0.84) * (vUv.x - 0.84) * 8.0 + (vUv.y - 0.22) * (vUv.y - 0.22) * 5.0));
    float hazeShape = clamp(radial * 0.58 + rayEnvelope * 0.72 + (bowlL + bowlR) * 0.35, 0.0, 1.0);
    float borderX = smoothstep(0.0, 0.16, vUv.x) * smoothstep(1.0, 0.84, vUv.x);
    float borderY = smoothstep(0.0, 0.18, vUv.y) * smoothstep(1.0, 0.88, vUv.y);

    // Slow billowing smoke & hanging dust wisps driven by the bowls' rising heat
    float t = uTimeS * 0.18;
    vec3 w = vWorldPos * 0.72;
    float wisp = 0.80
      + 0.12 * sin(w.x * 1.8 + w.y * 1.2 - t * 1.4142 + uSeed)
      + 0.08 * cos(w.z * 1.6 - w.y * 1.5 - t * 1.7321 + uSeed * 1.7);

    // Warm dusty golden-amber firelight rays & haze (never blowing out to white!)
    vec3 lowCol = vec3(0.95, 0.58, 0.22);
    vec3 highCol = vec3(1.00, 0.80, 0.48);
    vec3 col = mix(lowCol, highCol, smoothstep(0.18, 0.82, vUv.y));

    float alpha = hazeShape * borderX * borderY * viewFade * proxFade * wisp * uIntensity * uOpacity;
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
 * Creates a single-draw-call merged atmospheric firelit dust-glow volume hovering above the
 * far gilded doorway and two fire bowls (z in [-64.45, -62.2], y in [-2.6, 3.9]).
 * Driven solely by the far fire bowls' lit state and flicker (`fires` group, zero constant floor).
 */
export function createBridgeLitAir(seed: number): BridgeLitAirRig {
  // Three gently offset vertical planes merged into one BufferGeometry (1 draw call, 6 triangles)
  // Positioned right across the upper-centre frame above the sun disc and gilded doorway (matching S06's pale dusty sunbeam shaft)
  const planes: Array<{ z: number; y: number; w: number; h: number }> = [
    { z: -64.45, y: 0.15, w: 3.6, h: 4.0 },
    { z: -63.70, y: 0.05, w: 3.2, h: 3.8 },
    { z: -62.95, y: -0.05, w: 2.8, h: 3.5 },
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
      uOpacity: { value: 0.46 },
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
