// Procedural torch flame for Bay Left 1 (Torch Left 2 at [-3.4, -1.0, -77.35]).
// Drawn in code as a deterministic function of (tick, seed), never a looping film
// (kit/03-METHOD.md, Fire gold and dust).

import * as THREE from 'three';
import { getSharedFlameMaps } from '../../../hands/flameMaps';
import { GALLERY_LIGHTING_CONFIG } from '../lighting';

export interface ProceduralFlameState {
  readonly flicker: number;
  readonly swayX: number;
  readonly swayZ: number;
  readonly stretchY: number;
  readonly heatHue: number;
}

/** Pure deterministic flame state from (tick, seed) using irrational frequency ratios (non-looping). */
export function evaluateFlameState(tick: number, seed: number): ProceduralFlameState {
  const s = (seed % 1000) * 0.7319 + 1.17;
  const t = tick * 0.045;
  // Irrational frequency ratios ensure the motion never repeats on a short loop
  const w1 = Math.sin(t * 2.131 + s * 1.3);
  const w2 = Math.sin(t * 5.717 + s * 2.9);
  const w3 = Math.cos(t * 9.419 + s * 4.7);
  const w4 = Math.sin(t * 14.293 + s * 6.1);

  const flicker = 0.88 + 0.09 * w1 + 0.06 * w2 + 0.035 * w3 + 0.02 * w4;
  const swayX = 0.018 * Math.sin(t * 3.173 + s * 1.9) + 0.009 * w3;
  const swayZ = 0.016 * Math.cos(t * 2.617 + s * 3.3) + 0.008 * w4;
  const stretchY = 0.94 + 0.14 * (0.5 + 0.5 * w2) + 0.06 * w3;
  const heatHue = 0.5 + 0.5 * w1;

  return { flicker, swayX, swayZ, stretchY, heatHue };
}

/** Builds a smooth sculpted teardrop plume geometry (radius swells near base, tapers organically to a flame tip). */
function createTeardropPlumeGeometry(
  maxRadius: number,
  height: number,
  radialSegs = 20,
  heightSegs = 18,
): THREE.BufferGeometry {
  const geo = new THREE.CylinderGeometry(0.002, 0.002, height, radialSegs, heightSegs, false);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const hNorm = Math.max(0, Math.min(1, (y + height * 0.5) / height));
    const ang = Math.atan2(z, x);
    // Organic teardrop profile: rounded bowl near base (h ~ 0.18), graceful flame taper to tip
    const profile =
      Math.pow(Math.sin(Math.pow(hNorm, 0.68) * Math.PI), 0.85) *
      (1.0 - 0.32 * hNorm);
    const r = maxRadius * profile;
    pos.setXYZ(i, r * Math.cos(ang), hNorm * height, r * Math.sin(ang));
  }
  geo.computeVertexNormals();
  return geo;
}

const FLAME_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uSeed;
  uniform float uHeight;
  uniform float uWobble;
  varying float vH;
  varying vec3 vNormalView;
  varying vec3 vViewDir;
  varying vec3 vLocalPos;

  void main() {
    vec3 p = position;
    float h = clamp(p.y / max(uHeight, 0.001), 0.0, 1.0);
    vH = h;

    // Non-looping multi-frequency flame curl & licking tongue displacement
    float phase = uTime * 3.1 + uSeed * 1.73;
    float curlX = sin(h * 5.2 - phase * 1.414) * 0.65 + cos(h * 9.7 - phase * 2.236) * 0.35;
    float curlZ = cos(h * 4.8 - phase * 1.732) * 0.65 + sin(h * 8.9 - phase * 2.645) * 0.35;
    float pinch = 1.0 + 0.16 * sin(h * 7.5 - phase * 1.9 + atan(p.z, p.x) * 3.0) * smoothstep(0.15, 0.85, h);

    p.x = p.x * pinch + curlX * uWobble * pow(h, 1.35);
    p.z = p.z * pinch + curlZ * uWobble * pow(h, 1.35);
    vLocalPos = p;

    vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
    vNormalView = normalize(normalMatrix * normal);
    vViewDir = normalize(-mvPos.xyz);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const FLAME_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uSeed;
  uniform vec3 uColorBase;
  uniform vec3 uColorMid;
  uniform vec3 uColorTip;
  uniform float uOpacity;
  uniform sampler2D uFlameMap;
  uniform sampler2D uGlowMap;
  varying float vH;
  varying vec3 vNormalView;
  varying vec3 vViewDir;
  varying vec3 vLocalPos;

  void main() {
    vec3 N = normalize(vNormalView);
    vec3 V = normalize(vViewDir);
    float ndv = abs(dot(N, V));
    // Soft organic Fresnel edge so the flame never reads as a hard geometric cone
    float edgeSoft = pow(clamp(ndv, 0.0, 1.0), 1.15);

    // Project view-space lateral coordinate onto the shared Blender flame tongue & glow maps
    vec3 rightV = normalize(cross(vec3(0.0, 1.0, 0.0), V));
    float side = clamp(dot(N, rightV), -1.0, 1.0);

    // Non-looping multi-frequency UV sway & upward drift (irrational ratios)
    float phase = uTime * 3.8 + uSeed * 2.17;
    float swayA = 0.055 * sin(phase * 1.414 + vH * 4.5) * vH;
    float swayB = 0.045 * cos(phase * 2.236 + vH * 6.2 + uSeed) * vH;
    float driftA = 0.045 * sin(phase * 1.732);
    float driftB = 0.035 * cos(phase * 2.645 + uSeed * 1.3);

    vec2 uvA = vec2(
      clamp(0.5 + side * 0.38 + swayA, 0.02, 0.98),
      clamp(vH * 0.92 + 0.04 - driftA, 0.02, 0.98)
    );
    vec2 uvB = vec2(
      clamp(0.5 - side * 0.34 + swayB, 0.02, 0.98),
      clamp(vH * 0.86 + 0.07 - driftB, 0.02, 0.98)
    );
    vec2 glowUv = vec2(
      clamp(0.5 + side * 0.42, 0.02, 0.98),
      clamp(0.5 + (vH - 0.38) * 0.85, 0.02, 0.98)
    );

    vec4 sampA = texture2D(uFlameMap, uvA);
    vec4 sampB = texture2D(uFlameMap, uvB);
    vec4 glowSamp = texture2D(uGlowMap, glowUv);

    float flameAlpha = clamp(max(sampA.a, sampB.a * 0.85) + glowSamp.a * 0.28, 0.0, 1.0);
    float coreHeat = clamp(0.65 * sampA.r + 0.35 * sampB.r + 0.25 * glowSamp.r, 0.0, 1.35);

    // Rich vertical thermal gradient tinted by the shared Blender flame & glow maps
    vec3 grad = mix(uColorBase, uColorMid, smoothstep(0.08, 0.52, vH));
    grad = mix(grad, uColorTip, smoothstep(0.45, 0.94, vH));
    vec3 texTint = mix(sampA.rgb, sampB.rgb, 0.35) + glowSamp.rgb * 0.30;
    vec3 col = grad * (0.55 + 0.70 * texTint) * (0.85 + 0.25 * coreHeat);

    float baseFade = smoothstep(0.0, 0.12, vH);
    float tipFade = 1.0 - smoothstep(0.72, 1.0, vH);
    float alpha = edgeSoft * flameAlpha * baseFade * tipFade * uOpacity;
    if (alpha < 0.01) discard;

    gl_FragColor = vec4(col, alpha);
  }
`;

export interface Bay1FlameRig {
  readonly group: THREE.Group;
  readonly light: THREE.PointLight;
  readonly update: (lit: boolean, tick: number) => number;
  readonly dispose: () => void;
}

/** Creates the layered procedural shader flame + warm specular accent light for Torch Left 2. */
export function createBay1TorchFlame(
  firePosition: readonly [number, number, number],
  seed: number,
): Bay1FlameRig {
  const group = new THREE.Group();
  group.name = 'bay1_torch_left2_flame';
  group.position.set(firePosition[0], firePosition[1] - 0.04, firePosition[2]);

  const sVal = (seed % 1000) * 0.7319 + 1.17;
  const flameMaps = getSharedFlameMaps();
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.ShaderMaterial[] = [];

  const layers: Array<{
    name: string;
    radius: number;
    height: number;
    wobble: number;
    base: number;
    mid: number;
    tip: number;
    opacity: number;
    offset: [number, number, number];
    blending: THREE.Blending;
  }> = [
    {
      name: 'bay1_flame_outer',
      radius: 0.115,
      height: 0.48,
      wobble: 0.052,
      base: 0xff5a08,
      mid: 0xe63604,
      tip: 0x7a0f00,
      opacity: 0.82,
      offset: [0, 0, 0],
      blending: THREE.NormalBlending,
    },
    {
      name: 'bay1_flame_mid',
      radius: 0.082,
      height: 0.36,
      wobble: 0.036,
      base: 0xffb326,
      mid: 0xff620a,
      tip: 0xc22200,
      opacity: 0.90,
      offset: [0.008, 0.01, -0.006],
      blending: THREE.AdditiveBlending,
    },
    {
      name: 'bay1_flame_inner',
      radius: 0.046,
      height: 0.21,
      wobble: 0.018,
      base: 0xfff4c2,
      mid: 0xffc94d,
      tip: 0xff7714,
      opacity: 0.95,
      offset: [-0.005, 0.015, 0.005],
      blending: THREE.AdditiveBlending,
    },
  ];

  const meshes: THREE.Mesh[] = [];
  for (let i = 0; i < layers.length; i++) {
    const cfg = layers[i];
    const geo = createTeardropPlumeGeometry(cfg.radius, cfg.height);
    const mat = new THREE.ShaderMaterial({
      vertexShader: FLAME_VERTEX_SHADER,
      fragmentShader: FLAME_FRAGMENT_SHADER,
      uniforms: {
        uTime: { value: 0 },
        uSeed: { value: sVal + i * 1.91 },
        uHeight: { value: cfg.height },
        uWobble: { value: cfg.wobble },
        uColorBase: { value: new THREE.Color(cfg.base) },
        uColorMid: { value: new THREE.Color(cfg.mid) },
        uColorTip: { value: new THREE.Color(cfg.tip) },
        uOpacity: { value: cfg.opacity },
        uFlameMap: { value: flameMaps.tongue },
        uGlowMap: { value: flameMaps.glow },
      },
      transparent: true,
      depthWrite: false,
      blending: cfg.blending,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = cfg.name;
    mesh.position.set(cfg.offset[0], cfg.offset[1], cfg.offset[2]);
    mesh.userData = { standin: false, partId: 'gallery.wall-torches-in-holders' };
    group.add(mesh);
    geos.push(geo);
    mats.push(mat);
    meshes.push(mesh);
  }

  // Local point light matches the gallery torches' common strength/distance/decay from config/look.json
  const torchStrength = GALLERY_LIGHTING_CONFIG.torchLiveStrength;
  const light = new THREE.PointLight(
    0xff8c34,
    torchStrength,
    GALLERY_LIGHTING_CONFIG.torchLiveDistanceM,
    GALLERY_LIGHTING_CONFIG.torchLiveDecay,
  );
  light.name = 'bay1_torch_left2_spec_light';
  light.position.set(firePosition[0], firePosition[1] + 0.1, firePosition[2]);

  const update = (lit: boolean, tick: number): number => {
    group.visible = lit;
    if (!lit) {
      light.intensity = 0;
      return 0;
    }
    const st = evaluateFlameState(tick, seed);
    const t = tick * 0.045;
    for (let i = 0; i < mats.length; i++) {
      mats[i].uniforms.uTime.value = t;
    }
    meshes[0].scale.set(0.95 + 0.08 * st.heatHue, st.stretchY, 0.95 + 0.08 * (1 - st.heatHue));
    meshes[0].position.set(st.swayX, 0, st.swayZ);
    meshes[1].scale.set(0.96, st.stretchY * 0.95, 0.96);
    meshes[1].position.set(0.008 + st.swayX * 0.7, 0.01, -0.006 + st.swayZ * 0.7);
    meshes[2].scale.set(0.95, st.stretchY * 0.90, 0.95);
    meshes[2].position.set(-0.005 + st.swayX * 0.45, 0.015, 0.005 + st.swayZ * 0.45);
    light.intensity = torchStrength * st.flicker;
    return st.flicker;
  };

  update(true, 0);

  return {
    group,
    light,
    update,
    dispose: () => {
      for (const g of geos) g.dispose();
      for (const m of mats) m.dispose();
    },
  };
}
