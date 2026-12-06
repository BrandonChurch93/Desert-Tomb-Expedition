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
    const profile = Math.pow(Math.sin(Math.pow(hNorm, 0.46) * Math.PI), 1.15) * (1.0 - 0.6 * hNorm);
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
  uniform float uPhase;
  uniform float uSeed;
  uniform float uHeight;
  uniform float uWobble;
  uniform vec2 uSway;
  varying float vH;
  varying float vAngle;
  varying vec3 vNormalView;
  varying vec3 vViewDir;
  varying vec3 vLocalPos;

  void main() {
    vec3 p = position;
    float h = clamp(p.y / max(uHeight, 0.001), 0.0, 1.0);
    vH = h;
    vAngle = atan(p.z, p.x);

    // Multi-frequency licking tongues & curl displacement (irrational ratios, never loops)
    float ph = uPhase + uSeed * 1.37;
    float cX = sin(h * 6.4 - ph * 1.4142) * 0.58 + cos(h * 12.1 - ph * 2.2361) * 0.42;
    float cZ = cos(h * 5.7 - ph * 1.7321) * 0.58 + sin(h * 10.9 - ph * 2.6458) * 0.42;
    float tongue = ( 1.0 + 0.46 * sin(h * 9.5 - ph * 2.1 + vAngle * 3.0) * smoothstep(0.10, 0.85, h) ) * mix(1.0, 0.5, smoothstep(0.3, 1.0, h));
    float tipBend = pow(h, 1.38);

    // round 31A (the lead: large smooth teardrops beside LOOK's small ragged fires): the outline is drawn in and out
    // in uneven points round the tongue, more the higher it stands
    float rag = 1.0 + 0.35 * (abs(sin(vAngle * 2.5 + h * 8.0 - ph * 2.7 + uSeed)) - 0.5) * smoothstep(0.15, 0.7, h)
      + 0.25 * sin(vAngle * 7.0 - h * 19.0 + ph * 3.3 + uSeed * 2.0) * smoothstep(0.2, 0.8, h);
    p.x = p.x * tongue * rag + (cX * uWobble + uSway.x) * tipBend;
    p.z = p.z * tongue * rag + (cZ * uWobble + uSway.y) * tipBend;
    vLocalPos = p;

    vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
    vNormalView = normalize(normalMatrix * normal);
    vViewDir = normalize(-mvPos.xyz);
    gl_Position = projectionMatrix * mvPos;
  }
`;

/** Round 26A: the soft bloom round a flame's pale core (the halo's strength at a whole fire). */
// round 33A: 0.38 -> 0.22 (the halo lay as a pale veil over the shaft and the king beside the fire)
const GLOW_OPACITY = 0.22;

const FLAME_FRAG = /* glsl */ `
  uniform float uPhase;
  uniform float uSeed;
  uniform vec3 uColorBase;
  uniform vec3 uColorMid;
  uniform vec3 uColorTip;
  uniform float uOpacity;
  uniform float uHeat;
  uniform float uIntensityScale;
  uniform float uFade;
  varying float vH;
  varying float vAngle;
  varying vec3 vNormalView;
  varying vec3 vViewDir;
  varying vec3 vLocalPos;

  float fh(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
  float fn(vec3 p) {
    vec3 i = floor(p); vec3 f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(fh(i), fh(i + vec3(1.0, 0.0, 0.0)), f.x), mix(fh(i + vec3(0.0, 1.0, 0.0)), fh(i + vec3(1.0, 1.0, 0.0)), f.x), f.y),
               mix(mix(fh(i + vec3(0.0, 0.0, 1.0)), fh(i + vec3(1.0, 0.0, 1.0)), f.x), mix(fh(i + vec3(0.0, 1.0, 1.0)), fh(i + vec3(1.0, 1.0, 1.0)), f.x), f.y), f.z);
  }

  void main() {
    float ndv = abs(dot(normalize(vNormalView), normalize(vViewDir)));

    // Rising turbulent wisps & distinctly separated licking flame fingers
    float ph = uPhase * 1.45 + uSeed * 2.11;
    float w1 = sin(vH * 14.5 - ph * 1.4142 + vAngle * 3.0 + vLocalPos.x * 24.0);
    float w2 = cos(vH * 23.0 - ph * 2.2361 - vAngle * 4.0 + vLocalPos.z * 26.0);
    float w3 = sin(vH * 33.0 - ph * 3.1416 + (vLocalPos.x - vLocalPos.z) * 30.0);
    float ragN = 0.5 * fn(vec3(vLocalPos.x * 22.0, vLocalPos.y * 9.0 - ph * 1.6, vLocalPos.z * 22.0) + uSeed)
      + 0.5 * fn(vec3(vLocalPos.x * 55.0, vLocalPos.y * 22.0 - ph * 3.0, vLocalPos.z * 55.0) - uSeed);
    // (round 31A: the wisps follow the rising noise more than the even waves, so the flame is ragged, not striped)
    float wisp = clamp(0.5 + 0.18 * w1 + 0.1 * w2 + 0.05 * w3 + 0.7 * (ragN - 0.5), 0.0, 1.0);
    float finger = 0.5 + 0.5 * sin(vAngle * 4.0 + vH * 5.2 - ph * 1.85);

    // Soft feathered organic Fresnel contour with AdditiveBlending -> zero hard petal silhouettes
    // round 15: tongues with an edge to them, bright bands of flame with darker air between
    float tongue = smoothstep(0.34, 0.62, wisp);
    // round 30A (the lead: full and opaque, body first): the body holds to near its edge
    float edgeSoft = pow(clamp(ndv, 0.0, 1.0), 0.55) * (0.9 + 0.3 * wisp);

    // Yellow-white heart -> luminous orange mid-body -> red ONLY at the tips (thermalH > 0.64)
    float thermalH = clamp(vH + (0.5 - wisp) * 0.34 - (finger - 0.5) * 0.16, 0.0, 1.0);
    vec3 col = mix(uColorBase, uColorMid, smoothstep(0.15, 0.55, thermalH));
    col = mix(col, uColorTip, smoothstep(0.72, 0.98, thermalH));
    // the heat falls off up the tongue, so the tips keep their orange-red and never add up to white
    col *= mix(1.0, 0.97, smoothstep(0.34, 0.9, vH));
    col *= (0.88 + 0.24 * uHeat) * (0.8 + 0.3 * tongue) * uIntensityScale;
    // round 33A (the lead: a white-yellow heart with licking tongues; ours flat yellow shapes): the heart is pale only
    // low in the flame and where a tongue is seen through its middle; up a tongue and towards its rim the body is a
    // deep orange, so each tongue shows its own form
    float heart = smoothstep(0.5, 0.95, ndv) * (1.0 - smoothstep(0.1, 0.42, vH + (0.5 - wisp) * 0.2));
    col = mix(col * mix(vec3(0.95, 0.68, 0.3), vec3(1.0), heart), vec3(1.0, 0.97, 0.72) * (1.25 * uIntensityScale), 0.7 * heart);
    // the rim of every tongue burns orange and amber; only the heart of the flame is pale
    col = mix(vec3(1.0, 0.36, 0.04) * (0.6 + 0.45 * wisp), col, smoothstep(0.22, 0.85, ndv));

    // Carved flame-tongue tips so individual licking flames separate cleanly into soft luminous wisps
    // a ragged crown: uneven tongues round the flame, each with its own reach, shifting as it burns
    float jag = abs(sin(vAngle * 2.5 + uSeed * 3.1 + ph * 0.62)) - 0.55 + 0.35 * sin(vAngle * 5.0 - uSeed * 1.9 - ph * 1.13)
      + 0.26 * sin(vAngle * 9.0 + vH * 6.5 + uSeed * 4.7 - ph * 2.3);
    // round 31A: ragged, not smooth: the tongue is torn by a rising noise, in broad rags and small ones, its tips cut
    // short and sharp where the noise is thin and holes torn into its upper half
    float tipCut = vH + (wisp - 0.5) * 0.3 - (finger - 0.5) * 0.24 + jag * 0.34 * smoothstep(0.1, 0.6, vH)
      + (ragN - 0.5) * 0.7 * smoothstep(0.05, 0.5, vH);
    float baseFade = smoothstep(0.0, 0.10, vH);
    float tipFade = 1.0 - smoothstep(0.74, 0.92, tipCut);
    // the rim is torn too: ragged bits, not a smooth outline
    float rimRag = smoothstep(0.1, 0.3, ndv + (ragN - 0.5) * 1.0 * smoothstep(0.1, 0.5, vH));
    float torn = smoothstep(0.38, 0.5, ragN + 0.38 * (1.0 - vH));
    float alpha = min(1.0, edgeSoft * rimRag * baseFade * tipFade * torn * uOpacity * (0.85 + 0.3 * tongue));
    if (alpha < 0.008) discard;

    gl_FragColor = vec4(col * alpha, alpha) * uFade;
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
  uniform float uPhase;
  uniform float uSeed;
  uniform float uHeight;
  varying float vH;
  varying vec3 vNormalView;
  varying vec3 vViewDir;

  void main() {
    vec3 p = position;
    float h = clamp(p.y / max(uHeight, 0.001), 0.0, 1.0);
    vH = h;
    float ph = uPhase * 2.1 + uSeed * 2.9;
    float ripple = sin(h * 15.0 - ph * 1.732) * 0.014 + cos(h * 23.0 - ph * 2.449) * 0.009;
    p.x += ripple * sin(h * 3.14159);
    p.z += ripple * cos(h * 3.14159);
    vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
    vNormalView = normalize(normalMatrix * normal);
    vViewDir = normalize(-mvPos.xyz);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const HEAT_HAZE_FRAG = /* glsl */ `
  uniform float uPhase;
  uniform float uSeed;
  uniform float uOpacity;
  varying float vH;
  varying vec3 vNormalView;
  varying vec3 vViewDir;

  void main() {
    float ndv = abs(dot(normalize(vNormalView), normalize(vViewDir)));
    // Subtle shimmering thermal convection rim directly above the flame
    float rim = pow(1.0 - clamp(ndv, 0.0, 1.0), 1.35) * pow(clamp(ndv, 0.0, 1.0), 0.75);
    float ph = uPhase * 2.5 + uSeed * 3.1;
    float wave = 0.5 + 0.5 * sin(vH * 26.0 - ph * 2.236 + ndv * 8.0);
    float env = smoothstep(0.0, 0.20, vH) * (1.0 - smoothstep(0.45, 1.0, vH));
    float alpha = rim * env * wave * uOpacity;
    if (alpha < 0.003) discard;
    vec3 col = vec3(0.95, 0.48, 0.16);
    gl_FragColor = vec4(col, alpha);
  }
`;

const SOOT_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const SOOT_FRAG = /* glsl */ `
  uniform float uSeed;
  uniform float uSootOpacity;
  varying vec2 vUv;

  void main() {
    // Organic upward-tapering teardrop soot plume hugging the pillar shaft behind & above the torch
    vec2 p = vUv * 2.0 - 1.0;
    float yNorm = clamp(vUv.y, 0.0, 1.0);
    float halfW = mix(0.65, 0.22, pow(yNorm, 0.80));
    float dx = p.x / max(halfW, 0.05);
    float dy = (vUv.y - 0.30) / 0.66;
    float n = 0.09 * sin(vUv.y * 16.0 + uSeed * 3.1) + 0.07 * cos(vUv.x * 21.0 - uSeed * 1.7);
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

interface SingleTorchNodes {
  readonly index: number;
  readonly root: THREE.Group;
  readonly flameMats: THREE.ShaderMaterial[];
  readonly flameMeshes: THREE.Mesh[];
  readonly smokeMat: THREE.ShaderMaterial;
  readonly hazeMat: THREE.ShaderMaterial;
  readonly sootMesh: THREE.Mesh;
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
  /** Round 26A: each fire's share at its distance from the eye (fire/fade.ts); kept until set anew. */
  readonly setFade: (fade: readonly number[] | null) => void;
  readonly dispose: () => void;
}

/**
 * Creates the full gallery procedural wall-torch fire system (all 16 sconces: multi-layer 3D licking tongues,
 * rising ember sparks, soft smoke thread, heat shimmer haze, and pillar-hugging soot).
 * Syncs live PointLights to the exact same evaluateGalleryTorchFire(tick, seed, i) scalar.
 */
export function createGalleryTorchFires(
  seed: number,
  torchLights: readonly THREE.PointLight[],
): GalleryTorchFiresRig {
  const group = new THREE.Group();
  group.name = 'gallery_true_torch_fires';

  const disposables: Array<{ dispose(): void }> = [];
  const torchNodes: SingleTorchNodes[] = [];
  const states: TorchFireState[] = GALLERY_TORCHES.map((t) =>
    evaluateGalleryTorchFire(0, seed, t.index, false),
  );

  // Shared geometries across all 16 torches — compact LOOK-proportioned leaping tongues + widened luminous core + soft glow halo
  // round 29A (the lead: one smooth pale teardrop beside LOOK's several ragged tongues): four slim tongues that stand
  // apart across the bowl, each with its own height, round a short yellow-white heart low in the bowl
  const outerGeo = createSculptedFlameGeometry(0.112, 0.96, 22, 22);
  const midGeo = createSculptedFlameGeometry(0.1, 0.84, 20, 20);
  const lickGeo = createSculptedFlameGeometry(0.086, 1.04, 18, 18);
  const lick2Geo = createSculptedFlameGeometry(0.082, 0.92, 18, 16);
  // round 32A: a bright heart that fills the flame's lower two thirds
  const coreGeo = createSculptedFlameGeometry(0.08, 0.78, 20, 18);
  const glowGeo = new THREE.SphereGeometry(0.54, 16, 12);
  const smokeGeo = createPlumeColumnGeometry(0.042, 0.175, 1.35, 14, 18);
  const hazeGeo = createPlumeColumnGeometry(0.105, 0.215, 0.85, 14, 14);
  const sootGeo = createPillarSootArcGeometry(0.456, 1.38, 1.02);
  disposables.push(outerGeo, midGeo, lickGeo, lick2Geo, coreGeo, glowGeo, smokeGeo, hazeGeo, sootGeo);

  // Follow-Up 28 Item 2: additive luminous flames (brightest thing in the hall) with soft edges, yellow-white heart (~28%,
  // fullWhite <= 2.5%), luminous orange body, red ONLY at the tips, and a soft amber glow spilling onto air & column.
  const layerSpecs = [
    {
      geo: outerGeo,
      height: 1.02,
      wobble: 0.115,
      base: 0xffc840,
      mid: 0xff9828,
      tip: 0xe04a0c,
      opacity: 3.0,
      offset: [-0.035, 0, 0.012] as const,
      blending: THREE.CustomBlending,
      intensityScale: 1.8,
    },
    {
      geo: midGeo,
      height: 0.94,
      wobble: 0.095,
      base: 0xffca42,
      mid: 0xff9a2a,
      tip: 0xe04c0e,
      opacity: 3.0,
      offset: [0.048, 0.016, -0.02] as const,
      blending: THREE.CustomBlending,
      intensityScale: 1.85,
    },
    {
      geo: lickGeo,
      height: 1.08,
      wobble: 0.135,
      base: 0xffc03a,
      mid: 0xff9626,
      tip: 0xdc480a,
      opacity: 2.8,
      offset: [-0.06, 0.02, -0.03] as const,
      blending: THREE.CustomBlending,
      intensityScale: 1.55,
    },
    {
      geo: lick2Geo,
      height: 0.98,
      wobble: 0.128,
      base: 0xffbe38,
      mid: 0xff9424,
      tip: 0xda4608,
      opacity: 2.8,
      offset: [0.06, 0.01, 0.03] as const,
      blending: THREE.CustomBlending,
      intensityScale: 1.65,
    },
    {
      geo: coreGeo,
      // round 31A: the heart is measured over its own height, so its tip is torn and cut as the tongues' are
      height: 0.55,
      wobble: 0.052,
      // round 31A: a white heart low in the bowl
      // round 33A: wider, lower, whiter
      base: 0xfff8dc,
      mid: 0xffe080,
      tip: 0xffa030,
      opacity: 2.3,
      offset: [0.002, 0.020, 0.002] as const,
      blending: THREE.AdditiveBlending,
      intensityScale: 1.5,
    },
  ];

  for (const t of GALLERY_TORCHES) {
    const inwardSign = t.side === 'left' ? 1 : -1;
    // Measured torch.glb top cup center: local (-0.0084, +0.44, 0) at placement (x, -1.5, z)
    // Seat flame root inside cup bowl at y = -1.11 (0.05 m below rim)
    const cupX = t.firePoint[0] - inwardSign * 0.008;
    const cupY = t.firePoint[1] - 0.11;
    const cupZ = t.firePoint[2];

    const root = new THREE.Group();
    root.name = `gallery_fire_${t.side}_${t.pillarNumber}`;
    root.position.set(cupX, cupY, cupZ);

    const tSeed = (seed % 1000) * 0.7319 + t.index * 2.399963 + 1.17;
    const flameMats: THREE.ShaderMaterial[] = [];
    const flameMeshes: THREE.Mesh[] = [];

    for (let li = 0; li < layerSpecs.length; li++) {
      const sp = layerSpecs[li];
      const mat = new THREE.ShaderMaterial({
        vertexShader: FLAME_VERT,
        fragmentShader: FLAME_FRAG,
        uniforms: {
          uPhase: { value: 0 },
          uSeed: { value: tSeed + li * 2.13 },
          uHeight: { value: sp.height },
          uWobble: { value: sp.wobble },
          uSway: { value: new THREE.Vector2(0, 0) },
          uColorBase: { value: new THREE.Color(sp.base) },
          uColorMid: { value: new THREE.Color(sp.mid) },
          uColorTip: { value: new THREE.Color(sp.tip) },
          uOpacity: { value: sp.opacity },
          uHeat: { value: 0.5 },
          uIntensityScale: { value: sp.intensityScale },
          uFade: { value: 1 },
        },
        transparent: true,
        depthWrite: false,
        blending: sp.blending,
        // round 25A: a body layer is laid over what stands behind it (its colour times its cover, the rest let through),
        // so a tongue keeps its orange before a bright shaft; only the core is added
        blendSrc: THREE.OneFactor,
        blendDst: THREE.OneMinusSrcAlphaFactor,
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(sp.geo, mat);
      mesh.position.set(sp.offset[0], sp.offset[1], sp.offset[2]);
      mesh.renderOrder = 10 + li;
      mesh.userData = { standin: false, areaId: GALLERY_AREA_ID, unit: GALLERY_UNIT, partId: 'ramp.wall-torches-in-holders' };
      root.add(mesh);
      flameMats.push(mat);
      flameMeshes.push(mesh);
      disposables.push(mat);
    }

    // Soft additive amber-gold glow halo spilling warm light around the flame onto air & column (zero hard edge)
    const glowMat = new THREE.ShaderMaterial({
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
          // round 19: a small amber heart of glow only; the glow round a flame is the lit air's (scatter.ts)
          float halo = pow(clamp(ndv, 0.0, 1.0), 2.2) * uOpacity * 0.8;
          if (halo < 0.002) discard;
          vec3 col = vec3(1.0, 0.5, 0.14) * halo;
          gl_FragColor = vec4(col, halo);
        }
      `,
      uniforms: { uOpacity: { value: GLOW_OPACITY } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.FrontSide,
    });
    const glowMesh = new THREE.Mesh(glowGeo, glowMat);
    glowMesh.position.set(0, 0.34, 0);
    glowMesh.scale.set(1.0, 1.32, 1.0);
    glowMesh.renderOrder = 9;
    glowMesh.userData = { standin: false, areaId: GALLERY_AREA_ID, unit: GALLERY_UNIT, partId: 'ramp.wall-torches-in-holders' };
    root.add(glowMesh);
    root.userData.glowMat = glowMat;
    disposables.push(glowMat);

    // Thin curling smoke thread rising above the flame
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

    // Subtle rising heat shimmer envelope directly above the flame
    const hazeMat = new THREE.ShaderMaterial({
      vertexShader: HEAT_HAZE_VERT,
      fragmentShader: HEAT_HAZE_FRAG,
      uniforms: {
        uPhase: { value: 0 },
        uSeed: { value: tSeed + 14.7 },
        uHeight: { value: 0.85 },
        uOpacity: { value: 0.14 },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const hazeMesh = new THREE.Mesh(hazeGeo, hazeMat);
    hazeMesh.position.set(0, 0.48, 0);
    hazeMesh.renderOrder = 14;
    hazeMesh.userData = { standin: false, areaId: GALLERY_AREA_ID, unit: GALLERY_UNIT };
    root.add(hazeMesh);
    disposables.push(hazeMat);

    // Pillar-hugging curved soot smudge centered on the pillar axis (x = +/-3.95) facing inward toward the torch
    const sootMat = new THREE.ShaderMaterial({
      vertexShader: SOOT_VERT,
      fragmentShader: SOOT_FRAG,
      uniforms: {
        uSeed: { value: tSeed },
        uSootOpacity: { value: GALLERY_LIGHTING_CONFIG.pillarSootOpacity },
      },
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      blending: THREE.NormalBlending,
      side: THREE.FrontSide,
    });
    const sootMesh = new THREE.Mesh(sootGeo, sootMat);
    const pillarCenterX = t.side === 'left' ? -3.95 : 3.95;
    sootMesh.position.set(pillarCenterX, t.firePoint[1] - 0.12, t.firePoint[2]);
    // CylinderGeometry theta=0 faces +Z; rotate +PI/2 for left pillar (+X toward aisle) or -PI/2 for right (-X)
    sootMesh.rotation.y = inwardSign > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
    sootMesh.renderOrder = 3;
    sootMesh.userData = { standin: false, areaId: GALLERY_AREA_ID, unit: GALLERY_UNIT };
    group.add(sootMesh);
    disposables.push(sootMat);

    root.visible = false;
    group.add(root);

    torchNodes.push({
      index: t.index,
      root,
      flameMats,
      flameMeshes,
      smokeMat,
      hazeMat,
      sootMesh,
    });
  }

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
  let fadeShares: readonly number[] | null = null;

  const update = (
    litFlags: readonly boolean[],
    tick: number,
    litSinceTicks?: readonly number[],
  ): readonly TorchFireState[] => {
    const timeS = tick / 60;
    sparkMat.uniforms.uTimeS.value = timeS;

    for (let i = 0; i < torchNodes.length; i++) {
      const node = torchNodes[i];
      const share = fadeShares ? (fadeShares[i] ?? 1) : 1;
      const lit = Boolean(litFlags[i]) && share > 0.001;
      const elapsed =
        litSinceTicks && litSinceTicks[i] !== undefined
          ? tick - litSinceTicks[i]
          : TORCH_CATCH_TICKS;
      const whole = evaluateGalleryTorchFire(tick, seed, i, lit, elapsed);
      // round 26A: the fire's light (and with it the lit air's) by its share at its distance from the eye
      const st = share < 1 ? { ...whole, flicker: whole.flicker * share } : whole;
      states[i] = st;

      litArray[i] = st.catchFactor * share;
      flickerArray[i] = st.flicker;

      node.root.visible = lit && st.flicker > 0.001;
      node.sootMesh.visible = lit;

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

      if (!node.root.visible) continue;

      const cf = st.catchFactor;
      // round 19: the keys' flame is near half its column's width across at the heart (measured on S08)
      // round 27A (the lead's note of 05:48, the flames are small): LOOK's near flame stands 0.85 of its shaft's width
      // high and about 0.71 of its holder's height; ours stood 0.57 of the shaft's width: taller and a little wider
      // round 28A (the lead: large and white-yellow beside LOOK's): narrower, the height kept
      const widthScale = 1.15 * (0.35 + 0.65 * cf) * (0.94 + 0.08 * st.heat);
      // round 20: the keys' flames stand tall and licking over their bowls
      // round 25A: LOOK's flame is about one and a half times as tall as it is wide
      // round 28A: 1.52 -> 1.66 (the flame's height over its holder: LOOK's 0.84, ours 0.76 and 0.60)
      // round 29A: 1.72 -> 1.8 (the tongues are slim now: the flame's height over its holder held at LOOK's 0.84)
      // round 30A: 1.8 -> 1.72, wider (1.35 -> 1.5) and pale further up each tongue (by the stricter rule, foot at the
      // bowl's rim: LOOK 0.92 of the holder, ours 0.58; body first, then height)
      // round 32A (the lead: small, pale and yellow; LOOK's are larger and orange round a bright heart)
      // round 33A: 0.82 -> 1.0, the tongues drawn to points (LOOK's flame 0.92 of its holder's height, ours 0.44)
      const heightScale = st.stretchY * 1.3;

      for (let li = 0; li < node.flameMats.length; li++) {
        const m = node.flameMats[li];
        m.uniforms.uPhase.value = st.phase;
        m.uniforms.uHeat.value = st.heat;
        m.uniforms.uFade.value = share;
        // round 24A: a tongue that leans (the hall's slow draught), each torch by its own measure
        // round 25A: several tongues to a torch: the two side tongues lick away from each other, each its own way
        // round 29A: each of the four tongues leans its own way, the outer two most
        const lickX = li === 2 ? -0.035 : li === 3 ? 0.05 : li === 0 ? -0.05 : li === 1 ? 0.08 : 0;
        const lickZ = li === 2 ? 0.1 : li === 3 ? -0.12 : 0;
        (m.uniforms.uSway.value as THREE.Vector2).set(st.swayX - 0.02 - 0.02 * ((i * 7) % 5) / 4 + lickX, st.swayZ + 0.03 + lickZ);
        const mesh = node.flameMeshes[li];
        const lFactor = 1.0 - li * 0.05;
        // round 26A: the pale core of a right-hand fire stands a little wider (seen from the aisle its side tongues cover more of it)
        const coreK = 1;
        // round 28A: the orange tongues round the core stand shorter (LOOK's flame is small); a right-hand fire a little taller
        // round 29A: the tongues' own heights (the tallest keeps the flame's height; the others stand at about three
        // quarters, two thirds and seven tenths of it); the heart is short
        const tongueK =
          (li === 0 ? 1.0 : li === 1 ? 0.92 : li === 2 ? 0.8 : li === 3 ? 0.86 : 0.8);
        mesh.scale.set(widthScale * coreK, heightScale * lFactor * coreK * tongueK, widthScale * coreK);
      }

      // round 26A: the bloom round a flame's core goes with the fire's share
      (node.root.userData.glowMat as THREE.ShaderMaterial).uniforms.uOpacity.value = GLOW_OPACITY * share;

      node.smokeMat.uniforms.uPhase.value = st.phase;
      node.smokeMat.uniforms.uOpacity.value = 0.34 * cf * share;
      (node.smokeMat.uniforms.uSway.value as THREE.Vector2).set(st.swayX, st.swayZ);

      node.hazeMat.uniforms.uPhase.value = st.phase;
      node.hazeMat.uniforms.uOpacity.value = 0.16 * cf * share;
    }

    return states;
  };

  return {
    group,
    states,
    update,
    setFade: (fade) => {
      fadeShares = fade;
    },
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}
