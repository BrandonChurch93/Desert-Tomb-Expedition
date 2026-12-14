// True procedural wall-torch fire for Area 7 (The gallery of kings):
// Multi-layer 3D licking flame tongues, rising ember sparks, soft smoke thread, heat shimmer haze,
// and pillar-hugging soot behind each torch — all driven by evaluateGalleryTorchFire(tick, seed, torchIndex).
// Zero Math.random, zero wall clock, zero filmed-flame textures, zero constant light floor.
// (kit/03-METHOD.md, Fire gold and dust; kit/04-LOOK.md, 2, line 6)

import * as THREE from 'three';
import { GALLERY_LIGHTING_CONFIG } from '../lighting';
import { GALLERY_AREA_ID, GALLERY_TORCHES, GALLERY_UNIT } from '../spec';
import { evaluateGalleryTorchFire, hash01, TORCH_CATCH_TICKS, type TorchFireState } from './flicker';

const SPARKS_PER_TORCH = 32;
const TORCH_COUNT = GALLERY_TORCHES.length;

/** Builds a smooth 3D sculpted asymmetric flame tongue geometry (never a flat card). */
function createSculptedFlameGeometry(
  maxRadius: number,
  height: number,
  radialSegs = 22,
  heightSegs = 20,
): THREE.BufferGeometry {
  const geo = new THREE.CylinderGeometry(0.0015, 0.002, height, radialSegs, heightSegs, false);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const hNorm = Math.max(0, Math.min(1, (y + height * 0.5) / height));
    const ang = Math.atan2(z, x);
    // Swelled narrow base inside the cup (h ~ 0.12), tapering cleanly to tall slender licking tips
    const profile = Math.pow(Math.sin(Math.pow(hNorm, 0.56) * Math.PI), 0.78) * (1.0 - 0.44 * hNorm);
    // Distinct 3-lobe fluted cross-section so tongues read in 3D from every viewing angle
    const lobe = 1.0 + 0.26 * Math.cos(ang * 3.0 + hNorm * 3.2) * Math.sin(hNorm * Math.PI);
    const r = maxRadius * profile * lobe;
    pos.setXYZ(i, r * Math.cos(ang), hNorm * height, r * Math.sin(ang));
  }
  geo.computeVertexNormals();
  return geo;
}

/** Builds a curling vertical column for the thin smoke thread & heat shimmer above each torch. */
function createPlumeColumnGeometry(
  baseRadius: number,
  topRadius: number,
  height: number,
  radialSegs = 14,
  heightSegs = 18,
): THREE.BufferGeometry {
  const geo = new THREE.CylinderGeometry(topRadius, baseRadius, height, radialSegs, heightSegs, true);
  geo.translate(0, height * 0.5, 0);
  return geo;
}

/**
 * Builds a curved cylindrical arc hugging the gilded pillar shaft (radius 0.45 m, centered at x = +/-3.95)
 * behind and above each wall torch so the soot smudge conforms cleanly to the stone/gold shaft.
 */
function createPillarSootArcGeometry(radius = 0.456, height = 1.12, arcRad = 0.86): THREE.BufferGeometry {
  const geo = new THREE.CylinderGeometry(radius, radius, height, 14, 12, true, -arcRad * 0.5, arcRad);
  geo.translate(0, height * 0.5, 0);
  return geo;
}

const FLAME_VERT = /* glsl */ `
  attribute float aSlot;
  uniform mat4 uInstMV[16];
  uniform mat3 uInstNormal[16];
  uniform float uPhase[16];
  uniform float uSeed[16];
  uniform vec2 uSway[16];
  uniform float uHeight;
  uniform float uWobble;
  varying float vH;
  varying float vAngle;
  varying vec3 vNormalView;
  varying vec3 vViewDir;
  varying vec3 vLocalPos;
  varying float vSlot;

  void main() {
    int idx = int(aSlot + 0.5);
    vSlot = aSlot;

    vec3 p = position;
    float h = clamp(p.y / max(uHeight, 0.001), 0.0, 1.0);
    vH = h;
    vAngle = atan(p.z, p.x);

    // Multi-frequency licking tongues & curl displacement (irrational ratios, never loops)
    float ph = uPhase[idx] + uSeed[idx] * 1.37;
    float cX = sin(h * 6.4 - ph * 1.4142) * 0.58 + cos(h * 12.1 - ph * 2.2361) * 0.42;
    float cZ = cos(h * 5.7 - ph * 1.7321) * 0.58 + sin(h * 10.9 - ph * 2.6458) * 0.42;
    float tongue = ( 1.0 + 0.46 * sin(h * 9.5 - ph * 2.1 + vAngle * 3.0) * smoothstep(0.10, 0.85, h) ) * mix(1.0, 0.74, smoothstep(0.35, 1.0, h));
    float tipBend = pow(h, 1.38);

    vec2 sway = uSway[idx];
    p.x = p.x * tongue + (cX * uWobble + sway.x) * tipBend;
    p.z = p.z * tongue + (cZ * uWobble + sway.y) * tipBend;
    vLocalPos = p;

    vec4 mvPos = uInstMV[idx] * vec4(p, 1.0);
    vNormalView = normalize(uInstNormal[idx] * normal);
    vViewDir = normalize(-mvPos.xyz);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const FLAME_FRAG = /* glsl */ `
  uniform float uPhase[16];
  uniform float uSeed[16];
  uniform float uHeat[16];
  uniform vec3 uColorBase;
  uniform vec3 uColorMid;
  uniform vec3 uColorTip;
  uniform float uOpacity;
  uniform float uIntensityScale;
  varying float vH;
  varying float vAngle;
  varying vec3 vNormalView;
  varying vec3 vViewDir;
  varying vec3 vLocalPos;
  varying float vSlot;

  void main() {
    int idx = int(vSlot + 0.5);
    float phase = uPhase[idx];
    float seed = uSeed[idx];
    float heat = uHeat[idx];
    float ndv = abs(dot(normalize(vNormalView), normalize(vViewDir)));

    // Rising turbulent wisps & distinctly separated licking flame fingers
    float ph = phase * 1.45 + seed * 2.11;
    float w1 = sin(vH * 14.5 - ph * 1.4142 + vAngle * 3.0 + vLocalPos.x * 24.0);
    float w2 = cos(vH * 23.0 - ph * 2.2361 - vAngle * 4.0 + vLocalPos.z * 26.0);
    float w3 = sin(vH * 33.0 - ph * 3.1416 + (vLocalPos.x - vLocalPos.z) * 30.0);
    float wisp = clamp(0.5 + 0.34 * w1 + 0.2 * w2 + 0.1 * w3, 0.0, 1.0);
    float finger = 0.5 + 0.5 * sin(vAngle * 4.0 + vH * 5.2 - ph * 1.85);

    // Soft feathered organic Fresnel contour with AdditiveBlending -> zero hard petal silhouettes
    // round 15: tongues with an edge to them, bright bands of flame with darker air between
    float tongue = smoothstep(0.34, 0.62, wisp);
    float edgeSoft = pow(clamp(ndv, 0.0, 1.0), 1.5) * (0.7 + 0.5 * wisp);

    // Yellow-white heart -> luminous orange mid-body -> red ONLY at the tips (thermalH > 0.64)
    float thermalH = clamp(vH + (0.5 - wisp) * 0.34 - (finger - 0.5) * 0.16, 0.0, 1.0);
    vec3 col = mix(uColorBase, uColorMid, smoothstep(0.10, 0.44, thermalH));
    col = mix(col, uColorTip, smoothstep(0.4, 0.76, thermalH));
    // the heat falls off up the tongue, so the tips keep their orange-red and never add up to white
    col *= mix(1.0, 0.5, smoothstep(0.34, 0.9, vH));
    col *= (0.88 + 0.24 * heat) * (0.58 + 0.62 * tongue) * uIntensityScale;
    // the rim of every tongue burns orange and amber; only the heart of the flame is pale
    col = mix(vec3(1.0, 0.36, 0.06) * (0.7 + 0.5 * wisp), col, smoothstep(0.18, 0.8, ndv));

    // Carved flame-tongue tips so individual licking flames separate cleanly into soft luminous wisps
    // a ragged crown: uneven tongues round the flame, each with its own reach, shifting as it burns
    float jag = abs(sin(vAngle * 2.5 + seed * 3.1 + ph * 0.62)) - 0.55 + 0.35 * sin(vAngle * 5.0 - seed * 1.9 - ph * 1.13)
      + 0.26 * sin(vAngle * 9.0 + vH * 6.5 + seed * 4.7 - ph * 2.3);
    float tipCut = vH + (wisp - 0.5) * 0.56 - (finger - 0.5) * 0.4 + jag * 0.62 * smoothstep(0.1, 0.6, vH);
    float baseFade = smoothstep(0.0, 0.10, vH);
    float tipFade = 1.0 - smoothstep(0.42, 0.66, tipCut);
    float alpha = edgeSoft * baseFade * tipFade * uOpacity * (0.34 + 0.86 * tongue);
    if (alpha < 0.008) discard;

    gl_FragColor = vec4(col * alpha, alpha);
  }
`;

const SMOKE_VERT = /* glsl */ `
  uniform float uPhase;
  uniform float uSeed;
  uniform float uHeight;
  uniform vec2 uSway;
  varying float vH;
  varying vec3 vNormalView;
  varying vec3 vViewDir;

  void main() {
    vec3 p = position;
    float h = clamp(p.y / max(uHeight, 0.001), 0.0, 1.0);
    vH = h;
    float ph = uPhase * 0.52 + uSeed * 1.71;
    // Lazy curling smoke thread rising into the ceiling air
    p.x += (sin(h * 5.0 - ph * 1.4142) * 0.055 + uSway.x * 1.5) * pow(h, 0.85);
    p.z += (cos(h * 4.4 - ph * 1.7321) * 0.048 + uSway.y * 1.5) * pow(h, 0.85);
    vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
    vNormalView = normalize(normalMatrix * normal);
    vViewDir = normalize(-mvPos.xyz);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const SMOKE_FRAG = /* glsl */ `
  uniform float uPhase;
  uniform float uSeed;
  uniform float uOpacity;
  varying float vH;
  varying vec3 vNormalView;
  varying vec3 vViewDir;

  void main() {
    float ndv = abs(dot(normalize(vNormalView), normalize(vViewDir)));
    float edge = pow(clamp(ndv, 0.0, 1.0), 1.45);
    float ph = uPhase * 0.70 + uSeed * 2.3;
    float curl = 0.5 + 0.34 * sin(vH * 10.5 - ph * 1.414) + 0.16 * cos(vH * 17.0 - ph * 2.236);
    float fadeIn = smoothstep(0.0, 0.15, vH);
    float fadeOut = 1.0 - smoothstep(0.32, 1.0, vH);
    float alpha = edge * fadeIn * fadeOut * curl * uOpacity;
    if (alpha < 0.005) discard;
    // Warm fire-underlit soot-grey near flame tip, cooling to dark charcoal smoke above
    vec3 col = mix(vec3(0.26, 0.14, 0.07), vec3(0.045, 0.04, 0.04), smoothstep(0.0, 0.42, vH));
    gl_FragColor = vec4(col, alpha);
  }
`;

const HEAT_HAZE_VERT = /* glsl */ `
  attribute float aSlot;
  uniform mat4 uInstMV[16];
  uniform mat3 uInstNormal[16];
  uniform float uPhase[16];
  uniform float uSeed[16];
  uniform float uHeight;
  varying float vH;
  varying vec3 vNormalView;
  varying vec3 vViewDir;
  varying float vSlot;

  void main() {
    int idx = int(aSlot + 0.5);
    vSlot = aSlot;

    vec3 p = position;
    float h = clamp(p.y / max(uHeight, 0.001), 0.0, 1.0);
    vH = h;
    float ph = uPhase[idx] * 2.1 + uSeed[idx] * 2.9;
    float ripple = sin(h * 15.0 - ph * 1.732) * 0.014 + cos(h * 23.0 - ph * 2.449) * 0.009;
    p.x += ripple * sin(h * 3.14159);
    p.z += ripple * cos(h * 3.14159);
    vec4 mvPos = uInstMV[idx] * vec4(p, 1.0);
    vNormalView = normalize(uInstNormal[idx] * normal);
    vViewDir = normalize(-mvPos.xyz);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const HEAT_HAZE_FRAG = /* glsl */ `
  uniform float uPhase[16];
  uniform float uSeed[16];
  uniform float uOpacity[16];
  varying float vH;
  varying vec3 vNormalView;
  varying vec3 vViewDir;
  varying float vSlot;

  void main() {
    int idx = int(vSlot + 0.5);
    float ndv = abs(dot(normalize(vNormalView), normalize(vViewDir)));
    // Subtle shimmering thermal convection rim directly above the flame
    float rim = pow(1.0 - clamp(ndv, 0.0, 1.0), 1.35) * pow(clamp(ndv, 0.0, 1.0), 0.75);
    float ph = uPhase[idx] * 2.5 + uSeed[idx] * 3.1;
    float wave = 0.5 + 0.5 * sin(vH * 26.0 - ph * 2.236 + ndv * 8.0);
    float env = smoothstep(0.0, 0.20, vH) * (1.0 - smoothstep(0.45, 1.0, vH));
    float alpha = rim * env * wave * uOpacity[idx];
    if (alpha < 0.003) discard;
    vec3 col = vec3(0.95, 0.48, 0.16);
    gl_FragColor = vec4(col, alpha);
  }
`;

const SOOT_VERT = /* glsl */ `
  attribute float aSlot;
  uniform mat4 uInstMV[16];
  varying vec2 vUv;
  varying float vSlot;
  void main() {
    int idx = int(aSlot + 0.5);
    vUv = uv;
    vSlot = aSlot;
    gl_Position = projectionMatrix * (uInstMV[idx] * vec4(position, 1.0));
  }
`;

const SOOT_FRAG = /* glsl */ `
  uniform float uSeed[16];
  uniform float uSootOpacity;
  varying vec2 vUv;
  varying float vSlot;

  void main() {
    int idx = int(vSlot + 0.5);
    float seed = uSeed[idx];
    // Organic upward-tapering teardrop soot plume hugging the pillar shaft behind & above the torch
    vec2 p = vUv * 2.0 - 1.0;
    float yNorm = clamp(vUv.y, 0.0, 1.0);
    float halfW = mix(0.65, 0.22, pow(yNorm, 0.80));
    float dx = p.x / max(halfW, 0.05);
    float dy = (vUv.y - 0.30) / 0.66;
    float n = 0.09 * sin(vUv.y * 16.0 + seed * 3.1) + 0.07 * cos(vUv.x * 21.0 - seed * 1.7);
    float dist = sqrt(dx * dx + dy * dy * 0.85) + n;
    float mask = (1.0 - smoothstep(0.20, 0.98, dist)) * smoothstep(0.0, 0.14, yNorm);
    float alpha = mask * uSootOpacity;
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(0.012, 0.010, 0.008, alpha);
  }
`;

const SPARK_VERT = /* glsl */ `
  attribute vec3 aOrigin;
  attribute vec4 aParams; // x = phaseOffset, y = riseSpeed, z = driftAmp, w = size
  attribute float aTorchIdx;
  uniform float uTimeS;
  uniform float uSeed;
  uniform float uLit[16];
  uniform float uFlicker[16];
  varying float vLife;
  varying float vHot;

  void main() {
    int idx = int(aTorchIdx + 0.5);
    float lit = uLit[idx];
    float flk = uFlicker[idx];
    if (lit < 0.01) {
      vLife = 1.0;
      vHot = 0.0;
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      gl_PointSize = 0.0;
      return;
    }

    float period = 1.05 + aParams.y * 1.15; // 1.05..2.20 s per spark life (varied -> never synchronized)
    float life = fract((uTimeS + aParams.x * 17.31 + uSeed * 0.37) / period);
    vLife = life;
    vHot = clamp(flk, 0.45, 1.25);

    float rise = life * (0.48 + aParams.y * 0.82);
    float ang = aParams.x * 6.283185 + life * (4.5 + aParams.z * 3.5);
    float rad = (0.018 + life * 0.13 * aParams.z) * (0.65 + 0.35 * sin(uTimeS * 2.7 + aParams.x * 11.0));

    vec3 pos = aOrigin + vec3(
      cos(ang) * rad,
      0.06 + rise,
      sin(ang) * rad
    );

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    float camDist = max(-mvPos.z, 0.001);
    gl_Position = projectionMatrix * mvPos;
    float sizePx = aParams.w * (1.0 - 0.55 * life) * lit * (260.0 / max(camDist, 2.0));
    gl_PointSize = clamp(sizePx, 1.5, 6.0);
  }
`;

const SPARK_FRAG = /* glsl */ `
  varying float vLife;
  varying float vHot;

  void main() {
    vec2 d = gl_PointCoord * 2.0 - 1.0;
    float r2 = dot(d, d);
    if (r2 >= 1.0) discard;
    // Exact zero-at-boundary falloff so torch sparks stay soft luminous points even at close cameras
    float edge = pow(max(0.0, 1.0 - r2), 2.4);
    float core = exp(-r2 * 5.2) * edge;
    float fade = smoothstep(0.0, 0.07, vLife) * (1.0 - smoothstep(0.45, 1.0, vLife));
    // Hot yellow-gold ember -> vivid orange -> deep crimson fade
    vec3 col = mix(vec3(2.4, 1.75, 0.75), vec3(1.75, 0.48, 0.05), smoothstep(0.05, 0.52, vLife));
    col = mix(col, vec3(0.85, 0.12, 0.02), smoothstep(0.48, 0.95, vLife));
    gl_FragColor = vec4(col * vHot, core * fade);
  }
`;

interface TorchPlacement {
  readonly cupX: number;
  readonly cupY: number;
  readonly cupZ: number;
  readonly tSeed: number;
  readonly hazeWorld: THREE.Matrix4;
  readonly sootWorld: THREE.Matrix4;
  readonly root: THREE.Group;
  readonly smokeMat: THREE.ShaderMaterial;
}

interface BatchedFlameLayer {
  readonly mesh: THREE.InstancedMesh;
  readonly worldMats: THREE.Matrix4[];
  readonly mvMats: THREE.Matrix4[];
  readonly normalMats: THREE.Matrix3[];
  readonly phases: number[];
  readonly seeds: number[];
  readonly heats: number[];
  readonly sways: THREE.Vector2[];
  readonly offset: readonly [number, number, number];
  readonly lFactor: number;
  readonly seedOffset: number;
}

export interface GalleryTorchFiresRig {
  readonly group: THREE.Group;
  readonly states: TorchFireState[];
  /** Updates all 16 torches from (litFlags, tick, litSinceTick?) and returns per-torch fire states. */
  readonly update: (
    litFlags: readonly boolean[],
    tick: number,
    litSinceTicks?: readonly number[],
  ) => readonly TorchFireState[];
  readonly dispose: () => void;
}

function makeSlotAttr(): THREE.InstancedBufferAttribute {
  const arr = new Float32Array(TORCH_COUNT);
  for (let i = 0; i < TORCH_COUNT; i++) arr[i] = i;
  return new THREE.InstancedBufferAttribute(arr, 1);
}

/**
 * Creates the full gallery procedural wall-torch fire system (all 16 sconces: multi-layer 3D licking tongues,
 * rising ember sparks, soft smoke thread, heat shimmer haze, and pillar-hugging soot). Flame tongues, heat
 * shimmer haze, and pillar soot are batched into instanced draws across all 16 torches with exact CPU float64
 * modelView/normal matrices matching Three.js per-mesh math, while per-torch smoke and glow keep camera-sorted
 * renderOrder=9 blending. Syncs live PointLights to evaluateGalleryTorchFire.
 */
export function createGalleryTorchFires(
  seed: number,
  torchLights: readonly THREE.PointLight[],
): GalleryTorchFiresRig {
  const group = new THREE.Group();
  group.name = 'gallery_true_torch_fires';

  const disposables: Array<{ dispose(): void }> = [];
  const states: TorchFireState[] = GALLERY_TORCHES.map((t) =>
    evaluateGalleryTorchFire(0, seed, t.index, false),
  );

  // Shared geometries across all 16 torches — compact LOOK-proportioned leaping tongues + widened luminous core + soft glow halo
  const outerGeo = createSculptedFlameGeometry(0.148, 0.96, 22, 22);
  const midGeo = createSculptedFlameGeometry(0.132, 0.84, 20, 20);
  const lickGeo = createSculptedFlameGeometry(0.098, 1.04, 18, 18);
  const lick2Geo = createSculptedFlameGeometry(0.090, 0.92, 18, 16);
  const coreGeo = createSculptedFlameGeometry(0.138, 0.78, 20, 18);
  const glowGeo = new THREE.SphereGeometry(0.56, 16, 12);
  const smokeGeo = createPlumeColumnGeometry(0.042, 0.175, 1.35, 14, 18);
  const hazeGeo = createPlumeColumnGeometry(0.105, 0.215, 0.85, 14, 14);
  const sootGeo = createPillarSootArcGeometry(0.456, 1.38, 1.02);
  disposables.push(outerGeo, midGeo, lickGeo, lick2Geo, coreGeo, glowGeo, smokeGeo, hazeGeo, sootGeo);

  // Follow-Up 28 Item 2: additive luminous flames (brightest thing in the hall) with soft edges, yellow-white heart (~28%,
  // fullWhite <= 2.5%), luminous orange body, red ONLY at the tips, and a soft amber glow spilling onto air & column.
  const layerSpecs = [
    {
      geo: outerGeo,
      height: 1.23,
      wobble: 0.115,
      base: 0xffaa22,
      mid: 0xff6208,
      tip: 0xd41800,
      opacity: 0.62,
      offset: [0, 0, 0] as const,
      blending: THREE.AdditiveBlending,
      intensityScale: 1.0,
    },
    {
      geo: midGeo,
      height: 1.08,
      wobble: 0.095,
      base: 0xffd070,
      mid: 0xff8616,
      tip: 0xe22e04,
      opacity: 0.84,
      offset: [0.010, 0.016, -0.008] as const,
      blending: THREE.AdditiveBlending,
      intensityScale: 1.2,
    },
    {
      geo: lickGeo,
      height: 1.34,
      wobble: 0.135,
      base: 0xffb830,
      mid: 0xf85a08,
      tip: 0xd01600,
      opacity: 0.58,
      offset: [-0.036, 0.032, 0.020] as const,
      blending: THREE.AdditiveBlending,
      intensityScale: 1.05,
    },
    {
      geo: lick2Geo,
      height: 1.17,
      wobble: 0.128,
      base: 0xffae26,
      mid: 0xf25206,
      tip: 0xc81400,
      opacity: 0.56,
      offset: [0.036, 0.026, -0.022] as const,
      blending: THREE.AdditiveBlending,
      intensityScale: 1.0,
    },
    {
      geo: coreGeo,
      height: 0.99,
      wobble: 0.052,
      base: 0xffc45a,
      mid: 0xff9222,
      tip: 0xe8420a,
      opacity: 0.74,
      offset: [0.002, 0.020, 0.002] as const,
      blending: THREE.AdditiveBlending,
      intensityScale: 1.05,
    },
  ];

  // Shared glow material (constant uOpacity across all 16 torches) while keeping per-torch Mesh for renderOrder=9 sort
  const sharedGlowMat = new THREE.ShaderMaterial({
    vertexShader: /* glsl */ `
      varying vec3 vNormalView;
      varying vec3 vViewDir;
      void main() {
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormalView = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      varying vec3 vNormalView;
      varying vec3 vViewDir;
      void main() {
        float ndv = abs(dot(normalize(vNormalView), normalize(vViewDir)));
        float halo = pow(clamp(ndv, 0.0, 1.0), 1.9) * uOpacity * 1.75;
        if (halo < 0.002) discard;
        vec3 col = vec3(1.0, 0.5, 0.11) * halo;
        gl_FragColor = vec4(col, halo);
      }
    `,
    uniforms: { uOpacity: { value: 0.36 } },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.FrontSide,
  });
  disposables.push(sharedGlowMat);

  // Precompute constant per-torch world placements & static transforms
  const placements: TorchPlacement[] = [];
  const tmpQuat = new THREE.Quaternion();
  const tmpPos = new THREE.Vector3();
  const tmpScale = new THREE.Vector3();
  const yAxis = new THREE.Vector3(0, 1, 0);

  for (const t of GALLERY_TORCHES) {
    const inwardSign = t.side === 'left' ? 1 : -1;
    // Measured torch.glb top cup center: local (-0.0084, +0.44, 0) at placement (x, -1.5, z)
    // Seat flame root inside cup bowl at y = -1.11 (0.05 m below rim)
    const cupX = t.firePoint[0] - inwardSign * 0.008;
    const cupY = t.firePoint[1] - 0.11;
    const cupZ = t.firePoint[2];
    const tSeed = (seed % 1000) * 0.7319 + t.index * 2.399963 + 1.17;

    const root = new THREE.Group();
    root.name = `gallery_fire_${t.side}_${t.pillarNumber}`;
    root.position.set(cupX, cupY, cupZ);

    const glowMesh = new THREE.Mesh(glowGeo, sharedGlowMat);
    glowMesh.position.set(0, 0.34, 0);
    glowMesh.scale.set(1.0, 1.32, 1.0);
    glowMesh.renderOrder = 9;
    glowMesh.userData = { standin: false, areaId: GALLERY_AREA_ID, unit: GALLERY_UNIT, partId: 'gallery.wall-torches-in-holders' };
    root.add(glowMesh);

    const smokeMat = new THREE.ShaderMaterial({
      vertexShader: SMOKE_VERT,
      fragmentShader: SMOKE_FRAG,
      uniforms: {
        uPhase: { value: 0 },
        uSeed: { value: tSeed + 9.3 },
        uHeight: { value: 1.10 },
        uSway: { value: new THREE.Vector2(0, 0) },
        uOpacity: { value: 0.34 },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
      side: THREE.DoubleSide,
    });
    const smokeMesh = new THREE.Mesh(smokeGeo, smokeMat);
    smokeMesh.position.set(0, 0.55, 0);
    smokeMesh.renderOrder = 9;
    smokeMesh.userData = { standin: false, areaId: GALLERY_AREA_ID, unit: GALLERY_UNIT };
    root.add(smokeMesh);
    disposables.push(smokeMat);

    root.visible = false;
    group.add(root);

    const hazeWorld = new THREE.Matrix4().makeTranslation(cupX, cupY + 0.48, cupZ);
    const pillarCenterX = t.side === 'left' ? -3.95 : 3.95;
    // CylinderGeometry theta=0 faces +Z; rotate +PI/2 for left pillar (+X toward aisle) or -PI/2 for right (-X)
    const sootWorld = new THREE.Matrix4().compose(
      tmpPos.set(pillarCenterX, t.firePoint[1] - 0.12, t.firePoint[2]),
      tmpQuat.setFromAxisAngle(yAxis, inwardSign > 0 ? Math.PI * 0.5 : -Math.PI * 0.5),
      tmpScale.set(1, 1, 1),
    );

    placements.push({ cupX, cupY, cupZ, tSeed, hazeWorld, sootWorld, root, smokeMat });
  }

  // Batched flame layers: 5 InstancedMeshes across all 16 torches (replaces 80 individual Meshes)
  const flameLayers: BatchedFlameLayer[] = [];
  for (let li = 0; li < layerSpecs.length; li++) {
    const sp = layerSpecs[li];
    sp.geo.setAttribute('aSlot', makeSlotAttr());

    const worldMats = Array.from({ length: TORCH_COUNT }, () => new THREE.Matrix4());
    const mvMats = Array.from({ length: TORCH_COUNT }, () => new THREE.Matrix4());
    const normalMats = Array.from({ length: TORCH_COUNT }, () => new THREE.Matrix3());
    const phases = new Array<number>(TORCH_COUNT).fill(0);
    const seeds = new Array<number>(TORCH_COUNT).fill(0);
    const heats = new Array<number>(TORCH_COUNT).fill(0.5);
    const sways = Array.from({ length: TORCH_COUNT }, () => new THREE.Vector2(0, 0));

    const mat = new THREE.ShaderMaterial({
      vertexShader: FLAME_VERT,
      fragmentShader: FLAME_FRAG,
      uniforms: {
        uInstMV: { value: mvMats },
        uInstNormal: { value: normalMats },
        uPhase: { value: phases },
        uSeed: { value: seeds },
        uHeat: { value: heats },
        uSway: { value: sways },
        uHeight: { value: sp.height },
        uWobble: { value: sp.wobble },
        uColorBase: { value: new THREE.Color(sp.base) },
        uColorMid: { value: new THREE.Color(sp.mid) },
        uColorTip: { value: new THREE.Color(sp.tip) },
        uOpacity: { value: sp.opacity },
        uIntensityScale: { value: sp.intensityScale },
      },
      transparent: true,
      depthWrite: false,
      blending: sp.blending,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.InstancedMesh(sp.geo, mat, TORCH_COUNT);
    mesh.name = `gallery_fire_flames_layer_${li}`;
    mesh.count = 0;
    mesh.visible = false;
    mesh.frustumCulled = false;
    mesh.renderOrder = 10 + li;
    mesh.userData = { standin: false, areaId: GALLERY_AREA_ID, unit: GALLERY_UNIT, partId: 'gallery.wall-torches-in-holders' };
    mesh.onBeforeRender = (_renderer, _scene, camera) => {
      const n = mesh.count;
      const viewMat = camera.matrixWorldInverse;
      for (let s = 0; s < n; s++) {
        mvMats[s].multiplyMatrices(viewMat, worldMats[s]);
        normalMats[s].getNormalMatrix(mvMats[s]);
      }
    };
    group.add(mesh);
    disposables.push(mat);

    flameLayers.push({
      mesh,
      worldMats,
      mvMats,
      normalMats,
      phases,
      seeds,
      heats,
      sways,
      offset: sp.offset,
      lFactor: 1.0 - li * 0.05,
      seedOffset: li * 2.13,
    });
  }

  // Subtle rising heat shimmer envelopes across all 16 torches (1 draw call)
  hazeGeo.setAttribute('aSlot', makeSlotAttr());
  const hazeWorldMats = Array.from({ length: TORCH_COUNT }, () => new THREE.Matrix4());
  const hazeMvMats = Array.from({ length: TORCH_COUNT }, () => new THREE.Matrix4());
  const hazeNormalMats = Array.from({ length: TORCH_COUNT }, () => new THREE.Matrix3());
  const hazePhases = new Array<number>(TORCH_COUNT).fill(0);
  const hazeSeeds = new Array<number>(TORCH_COUNT).fill(0);
  const hazeOpacities = new Array<number>(TORCH_COUNT).fill(0.14);

  const hazeMat = new THREE.ShaderMaterial({
    vertexShader: HEAT_HAZE_VERT,
    fragmentShader: HEAT_HAZE_FRAG,
    uniforms: {
      uInstMV: { value: hazeMvMats },
      uInstNormal: { value: hazeNormalMats },
      uPhase: { value: hazePhases },
      uSeed: { value: hazeSeeds },
      uOpacity: { value: hazeOpacities },
      uHeight: { value: 0.85 },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const hazeMesh = new THREE.InstancedMesh(hazeGeo, hazeMat, TORCH_COUNT);
  hazeMesh.name = 'gallery_fire_heat_haze';
  hazeMesh.count = 0;
  hazeMesh.visible = false;
  hazeMesh.frustumCulled = false;
  hazeMesh.renderOrder = 14;
  hazeMesh.userData = { standin: false, areaId: GALLERY_AREA_ID, unit: GALLERY_UNIT };
  hazeMesh.onBeforeRender = (_renderer, _scene, camera) => {
    const n = hazeMesh.count;
    const viewMat = camera.matrixWorldInverse;
    for (let s = 0; s < n; s++) {
      hazeMvMats[s].multiplyMatrices(viewMat, hazeWorldMats[s]);
      hazeNormalMats[s].getNormalMatrix(hazeMvMats[s]);
    }
  };
  group.add(hazeMesh);
  disposables.push(hazeMat);

  // Pillar-hugging curved soot smudges across all 16 torches (1 draw call)
  sootGeo.setAttribute('aSlot', makeSlotAttr());
  const sootWorldMats = Array.from({ length: TORCH_COUNT }, () => new THREE.Matrix4());
  const sootMvMats = Array.from({ length: TORCH_COUNT }, () => new THREE.Matrix4());
  const sootSeeds = new Array<number>(TORCH_COUNT).fill(0);

  const sootMat = new THREE.ShaderMaterial({
    vertexShader: SOOT_VERT,
    fragmentShader: SOOT_FRAG,
    uniforms: {
      uInstMV: { value: sootMvMats },
      uSeed: { value: sootSeeds },
      uSootOpacity: { value: GALLERY_LIGHTING_CONFIG.pillarSootOpacity },
    },
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    blending: THREE.NormalBlending,
    side: THREE.FrontSide,
  });
  const sootMesh = new THREE.InstancedMesh(sootGeo, sootMat, TORCH_COUNT);
  sootMesh.name = 'gallery_fire_pillar_soot';
  sootMesh.count = 0;
  sootMesh.visible = false;
  sootMesh.frustumCulled = false;
  sootMesh.renderOrder = 3;
  sootMesh.userData = { standin: false, areaId: GALLERY_AREA_ID, unit: GALLERY_UNIT };
  sootMesh.onBeforeRender = (_renderer, _scene, camera) => {
    const n = sootMesh.count;
    const viewMat = camera.matrixWorldInverse;
    for (let s = 0; s < n; s++) {
      sootMvMats[s].multiplyMatrices(viewMat, sootWorldMats[s]);
    }
  };
  group.add(sootMesh);
  disposables.push(sootMat);

  // Single instanced Points buffer for all rising ember sparks across all 16 torches (1 draw call!)
  const totalSparks = GALLERY_TORCHES.length * SPARKS_PER_TORCH;
  const spPositions = new Float32Array(totalSparks * 3);
  const spOrigins = new Float32Array(totalSparks * 3);
  const spParams = new Float32Array(totalSparks * 4);
  const spTorchIdx = new Float32Array(totalSparks);

  let ptr = 0;
  for (const t of GALLERY_TORCHES) {
    const inwardSign = t.side === 'left' ? 1 : -1;
    const cupX = t.firePoint[0] - inwardSign * 0.008;
    const cupY = t.firePoint[1] - 0.08;
    const cupZ = t.firePoint[2];
    for (let k = 0; k < SPARKS_PER_TORCH; k++) {
      spOrigins[ptr * 3 + 0] = cupX;
      spOrigins[ptr * 3 + 1] = cupY;
      spOrigins[ptr * 3 + 2] = cupZ;
      spPositions[ptr * 3 + 0] = cupX;
      spPositions[ptr * 3 + 1] = cupY;
      spPositions[ptr * 3 + 2] = cupZ;
      spParams[ptr * 4 + 0] = hash01(seed, t.index * 97 + k, 11);
      spParams[ptr * 4 + 1] = hash01(seed, t.index * 97 + k, 23);
      spParams[ptr * 4 + 2] = 0.45 + 0.75 * hash01(seed, t.index * 97 + k, 37);
      spParams[ptr * 4 + 3] = 0.028 + 0.028 * hash01(seed, t.index * 97 + k, 53);
      spTorchIdx[ptr] = t.index;
      ptr++;
    }
  }

  const sparkGeo = new THREE.BufferGeometry();
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(spPositions, 3));
  sparkGeo.setAttribute('aOrigin', new THREE.BufferAttribute(spOrigins, 3));
  sparkGeo.setAttribute('aParams', new THREE.BufferAttribute(spParams, 4));
  sparkGeo.setAttribute('aTorchIdx', new THREE.BufferAttribute(spTorchIdx, 1));
  sparkGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, -0.5, -88), 28);

  const litArray = new Array<number>(16).fill(0);
  const flickerArray = new Array<number>(16).fill(0);

  const sparkMat = new THREE.ShaderMaterial({
    vertexShader: SPARK_VERT,
    fragmentShader: SPARK_FRAG,
    uniforms: {
      uTimeS: { value: 0 },
      uSeed: { value: (seed % 1000) * 0.7319 + 1.17 },
      uLit: { value: litArray },
      uFlicker: { value: flickerArray },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const sparksPoints = new THREE.Points(sparkGeo, sparkMat);
  sparksPoints.name = 'gallery_torch_sparks';
  sparksPoints.frustumCulled = false;
  sparksPoints.renderOrder = 15;
  sparksPoints.userData = { standin: false, areaId: GALLERY_AREA_ID, unit: GALLERY_UNIT };
  group.add(sparksPoints);
  disposables.push(sparkGeo, sparkMat);

  const baseStrength = GALLERY_LIGHTING_CONFIG.torchLiveStrength;
  const identityQuat = new THREE.Quaternion();

  const update = (
    litFlags: readonly boolean[],
    tick: number,
    litSinceTicks?: readonly number[],
  ): readonly TorchFireState[] => {
    const timeS = tick / 60;
    sparkMat.uniforms.uTimeS.value = timeS;

    let activeCount = 0;
    let sootCount = 0;

    for (let i = 0; i < placements.length; i++) {
      const pl = placements[i];
      const lit = Boolean(litFlags[i]);
      const elapsed =
        litSinceTicks && litSinceTicks[i] !== undefined
          ? tick - litSinceTicks[i]
          : TORCH_CATCH_TICKS;
      const st = evaluateGalleryTorchFire(tick, seed, i, lit, elapsed);
      states[i] = st;

      litArray[i] = st.catchFactor;
      flickerArray[i] = st.flicker;

      const light = torchLights[i];
      if (light) {
        if (!lit || st.flicker <= 0.001) {
          light.visible = false;
          light.intensity = 0;
        } else {
          light.visible = true;
          light.intensity = baseStrength * st.flicker;
        }
      }

      if (lit) {
        sootWorldMats[sootCount].copy(pl.sootWorld);
        sootSeeds[sootCount] = pl.tSeed;
        sootCount++;
      }

      const active = lit && st.flicker > 0.001;
      pl.root.visible = active;
      if (!active) continue;

      const slot = activeCount++;
      const cf = st.catchFactor;
      const widthScale = (0.35 + 0.65 * cf) * (0.94 + 0.08 * st.heat);
      const heightScale = st.stretchY;

      for (let li = 0; li < flameLayers.length; li++) {
        const layer = flameLayers[li];
        layer.worldMats[slot].compose(
          tmpPos.set(pl.cupX + layer.offset[0], pl.cupY + layer.offset[1], pl.cupZ + layer.offset[2]),
          identityQuat,
          tmpScale.set(widthScale, heightScale * layer.lFactor, widthScale),
        );
        layer.phases[slot] = st.phase;
        layer.seeds[slot] = pl.tSeed + layer.seedOffset;
        layer.heats[slot] = st.heat;
        layer.sways[slot].set(st.swayX, st.swayZ);
      }

      pl.smokeMat.uniforms.uPhase.value = st.phase;
      pl.smokeMat.uniforms.uOpacity.value = 0.34 * cf;
      (pl.smokeMat.uniforms.uSway.value as THREE.Vector2).set(st.swayX, st.swayZ);

      hazeWorldMats[slot].copy(pl.hazeWorld);
      hazePhases[slot] = st.phase;
      hazeSeeds[slot] = pl.tSeed + 14.7;
      hazeOpacities[slot] = 0.16 * cf;
    }

    sootMesh.count = sootCount;
    sootMesh.visible = sootCount > 0;

    const anyActive = activeCount > 0;
    for (let li = 0; li < flameLayers.length; li++) {
      const layer = flameLayers[li];
      layer.mesh.count = activeCount;
      layer.mesh.visible = anyActive;
    }

    hazeMesh.count = activeCount;
    hazeMesh.visible = anyActive;

    return states;
  };

  return {
    group,
    states,
    update,
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}
