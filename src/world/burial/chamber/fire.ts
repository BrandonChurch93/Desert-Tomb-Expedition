// Trench fire and smoke haze for the built burial chamber (Area 8).
// The flame tongues follow the look of the gallery's torch fire (src/world/gallery/fire/torchFire.ts): sculpted
// tongues, never flat cards; feathered edges; a pale heart, an orange body and red only at the tips. Here they stand
// in rows along the layout's three fire troughs, drawn as two instanced meshes (heart and body).
// The haze is two level sheets under the ceiling whose strength falls off smoothly to nothing before any edge.
// No Math.random, no wall clock, no filmed flame: everything follows the seed and the time handed in.

import * as THREE from 'three';
import { getSharedFlameMaps } from '../../../hands/flameMaps';
import { burialFireIgnitionThreshold } from '../spec';
import { hash01 } from '../../gallery/fire/flicker';
import type { LoadedBurialChamberHazeAsset } from './chamberHazeAsset';
import type { LoadedBurialDoorwayHazeAsset } from './doorwayHazeAsset';
import type { LoadedBurialSmokeVeilAsset } from './smokeVeilAsset';

/** One row of tongues: a line on the oil's surface (world/layout.json, area 8 fires), measured in metres. */
export interface BurialTrenchFireRow {
  readonly id: string;
  readonly from: readonly [number, number, number];
  readonly to: readonly [number, number, number];
  /** CHOSEN: tongues per metre, and the height range of the tongues. */
  readonly perMetre: number;
  readonly height: readonly [number, number];
  readonly radius: readonly [number, number];
}

/** The three fires of the layout plus the two foreground flanking tripod braziers. */
export const BURIAL_TRENCH_FIRE_ROWS: readonly BurialTrenchFireRow[] = [
  { id: 'back', from: [-2.95, -3.19, -112.25], to: [2.95, -3.19, -112.25], perMetre: 9, height: [0.56, 0.84], radius: [0.098, 0.152] },
  { id: 'left', from: [-0.812, -3.19, -107.38], to: [-0.812, -3.19, -105.62], perMetre: 11, height: [0.38, 0.64], radius: [0.058, 0.088] },
  { id: 'right', from: [0.812, -3.19, -107.38], to: [0.812, -3.19, -105.62], perMetre: 11, height: [0.38, 0.64], radius: [0.058, 0.088] },
  { id: 'brazier_left', from: [-2.44, -2.41, -109.25], to: [-2.26, -2.41, -109.25], perMetre: 18, height: [0.30, 0.48], radius: [0.070, 0.108] },
  { id: 'brazier_right', from: [2.26, -2.41, -109.25], to: [2.44, -2.41, -109.25], perMetre: 18, height: [0.30, 0.48], radius: [0.070, 0.108] },
];

/** CHOSEN: the haze sheet's height (under the ceiling at +0.7) and its greatest strength (1 sheet keeps overdraw low). */
export const BURIAL_HAZE_LEVELS: readonly { readonly y: number; readonly strength: number }[] = [
  { y: 0.26, strength: 0.14 },
];

/** A sculpted tongue one metre high and one metre in greatest radius (scaled per tongue); never a flat card. */
function createTongueGeometry(radialSegs = 6, heightSegs = 8): THREE.BufferGeometry {
  const cyl = new THREE.CylinderGeometry(0.002, 0.002, 1, radialSegs, heightSegs, true);
  const pos = cyl.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const h = Math.max(0, Math.min(1, pos.getY(i) + 0.5));
    const ang = Math.atan2(pos.getZ(i), pos.getX(i));
    const profile = Math.pow(Math.sin(Math.pow(h, 0.56) * Math.PI), 0.78) * (1.0 - 0.44 * h);
    const lobe = 1.0 + 0.22 * Math.cos(ang * 3.0 + h * 3.2) * Math.sin(h * Math.PI);
    const r = profile * lobe;
    pos.setXYZ(i, r * Math.cos(ang), h, r * Math.sin(ang));
  }
  cyl.computeVertexNormals();
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', cyl.attributes.position.clone());
  geo.setAttribute('normal', cyl.attributes.normal.clone());
  geo.setAttribute('uv', cyl.attributes.uv.clone());
  if (cyl.index) geo.setIndex(cyl.index.clone());
  cyl.dispose();
  return geo;
}

const FLAME_VERT = /* glsl */ `
  attribute float aSeed;
  attribute float aIgnite;
  uniform float uPhase;
  uniform float uWobble;
  uniform float uProgress;
  varying float vH;
  varying float vAngle;
  varying float vSeed;
  varying vec3 vNormalView;
  varying vec3 vViewDir;
  varying vec3 vLocalPos;

  void main() {
    vec3 p = position;
    float h = clamp(p.y, 0.0, 1.0);
    vH = h;
    vSeed = aSeed;
    vAngle = atan(p.z, p.x);

    // licking tongues and curl, at ratios that never close a loop (as the gallery's torch fire)
    float ph = uPhase * (0.82 + 0.36 * fract(aSeed * 0.731)) + aSeed * 1.37;
    float cX = sin(h * 6.4 - ph * 1.4142) * 0.58 + cos(h * 12.1 - ph * 2.2361) * 0.42;
    float cZ = cos(h * 5.7 - ph * 1.7321) * 0.58 + sin(h * 10.9 - ph * 2.6458) * 0.42;
    float tongue = 1.0 + 0.30 * sin(h * 9.5 - ph * 2.1 + vAngle * 3.0) * smoothstep(0.10, 0.85, h);
    float tipBend = pow(h, 1.38);
    float breathe = 1.0 + 0.16 * sin(ph * 0.93) + 0.08 * sin(ph * 2.17 + 1.3);

    p.x = p.x * tongue + cX * uWobble * tipBend;
    p.z = p.z * tongue + cZ * uWobble * tipBend;
    p.y *= breathe;
    // Progressive front-to-back oil fire race (Point 14): 1.0 at uProgress = 1.0 for every tongue.
    float ignited = smoothstep(aIgnite, min(1.0, aIgnite + 0.12), clamp(uProgress, 0.0, 1.0));
    p *= ignited;
    vLocalPos = p;

    vec4 mvPos = modelViewMatrix * instanceMatrix * vec4(p, 1.0);
    vNormalView = normalize(normalMatrix * mat3(instanceMatrix) * normal);
    vViewDir = normalize(-mvPos.xyz);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const FLAME_FRAG = /* glsl */ `
  uniform float uPhase;
  uniform vec3 uColorBase;
  uniform vec3 uColorMid;
  uniform vec3 uColorTip;
  uniform float uOpacity;
  uniform float uHeat;
  uniform float uIntensityScale;
  uniform sampler2D uFlameMap;
  uniform sampler2D uGlowMap;
  varying float vH;
  varying float vAngle;
  varying float vSeed;
  varying vec3 vNormalView;
  varying vec3 vViewDir;
  varying vec3 vLocalPos;

  void main() {
    vec3 N = normalize(vNormalView);
    vec3 V = normalize(vViewDir);
    float ndv = abs(dot(N, V));
    vec3 rightV = normalize(cross(vec3(0.0, 1.0, 0.0), V));
    float side = clamp(dot(N, rightV), -1.0, 1.0);

    // Sample the shared Blender-rendered flame tongue & glow maps with irrational-ratio sway
    float ph = uPhase * 1.45 + vSeed * 2.11;
    float swayA = 0.052 * sin(ph * 1.4142 + vH * 4.6) * vH;
    float swayB = 0.044 * cos(ph * 2.2361 + vH * 6.4 + vSeed) * vH;
    float liftA = 0.032 * sin(ph * 1.7321);
    float liftB = 0.028 * cos(ph * 2.6458 + vSeed * 1.3);
    vec2 uvA = vec2(clamp(0.5 + side * 0.30 + swayA, 0.02, 0.98), clamp(vH * 0.86 + 0.045 - liftA, 0.02, 0.98));
    vec2 uvB = vec2(clamp(0.5 - side * 0.27 + swayB, 0.02, 0.98), clamp(vH * 0.80 + 0.065 - liftB, 0.02, 0.98));
    vec2 uvG = vec2(clamp(0.5 + side * 0.40, 0.02, 0.98), clamp(0.5 + (vH - 0.36) * 0.85, 0.02, 0.98));
    vec4 tongueA = texture2D(uFlameMap, uvA);
    vec4 tongueB = texture2D(uFlameMap, uvB);
    vec4 glow = texture2D(uGlowMap, uvG);

    vec3 mapRgb = mix(tongueA.rgb, tongueB.rgb, 0.35) + glow.rgb * glow.a * 0.30;
    float mapAlpha = clamp(max(tongueA.a, tongueB.a * 0.85) + glow.a * 0.24, 0.0, 1.0);

    // feathered outline: strength falls to nothing where the tongue turns away from the eye
    float nCl = clamp(ndv, 0.0, 1.0);
    float edgeSoft = nCl * (0.48 + 0.52 * nCl);

    // pale heart, orange body, red only at the tips
    vec3 tint = mix(uColorBase, uColorMid, smoothstep(0.14, 0.52, vH));
    tint = mix(tint, uColorTip, smoothstep(0.58, 0.92, vH));
    vec3 col = mapRgb * tint * (0.90 + 0.24 * uHeat) * uIntensityScale * 1.18;

    float baseFade = smoothstep(0.0, 0.14, vH);
    float tipFade = 1.0 - smoothstep(0.76, 1.0, vH);
    float alpha = edgeSoft * baseFade * tipFade * mapAlpha * uOpacity;
    if (alpha < 0.008) discard;

    gl_FragColor = vec4(col * alpha, alpha);
  }
`;

const HAZE_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const HAZE_FRAG = /* glsl */ `
  uniform float uPhase;
  uniform float uStrength;
  uniform vec3 uColor;
  varying vec2 vUv;
  void main() {
    // Broad plateau falloff with no sharp bullseye peak at dead center; reaches 0 well before the sheet edge
    vec2 c = (vUv - 0.5) * 2.0;
    float r = length(c);
    float fall = 1.0 - smoothstep(0.32, 0.96, r);
    if (fall < 0.006) discard;
    float w1 = (abs(fract((c.x * 4.2 + uPhase * 0.11) * 0.15915494) * 2.0 - 1.0) * 2.0 - 1.0)
             * (abs(fract((c.y * 3.5 - uPhase * 0.07) * 0.15915494 + 0.25) * 2.0 - 1.0) * 2.0 - 1.0);
    float w2 = (abs(fract(((c.x * 8.4 - c.y * 6.2) + uPhase * 0.09) * 0.15915494) * 2.0 - 1.0) * 2.0 - 1.0) * 0.52;
    float billow = clamp((0.72 + 0.42 * w1 + 0.32 * w2) * 0.80, 0.0, 1.0);
    // Subtle, evenly faded smoke under the starry vault: warm dark charcoal-grey with only a faint cool tint at zenith
    float zenith = 1.0 - clamp((r - 0.10) * 1.282, 0.0, 1.0);
    vec3 mistCol = mix(uColor, vec3(0.20, 0.22, 0.26), zenith * 0.28);
    float alpha = fall * billow * uStrength;
    if (alpha < 0.005) discard;
    gl_FragColor = vec4(mistCol, alpha);
  }
`;

// Soft fire-lit amber smoke mist drifting across the south doorway threshold toward the dark Gallery Hall (Re-Judge 210 Gap #3 / T173)
const DOORWAY_HAZE_FRAG = /* glsl */ `
  uniform float uPhase;
  uniform float uStrength;
  varying vec2 vUv;
  float hash21(vec2 p) {
    p = fract(p * vec2(127.1, 311.7));
    p += dot(p, p + 34.5);
    return fract(p.x * p.y);
  }
  float vNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }
  void main() {
    float ex = smoothstep(0.0, 0.16, vUv.x) * (1.0 - smoothstep(0.84, 1.0, vUv.x));
    float ey = smoothstep(0.0, 0.10, vUv.y) * (1.0 - smoothstep(0.86, 1.0, vUv.y));
    float edge = ex * ey;
    if (edge < 0.008) discard;
    float t = uPhase * 0.06;
    vec2 p = vec2(vUv.x * 2.4, vUv.y * 2.1 - t * 0.18);
    float n1 = vNoise(p * 1.8 + vec2(2.1, -1.3));
    float n2 = vNoise(p * 3.9 + vec2(n1 * 0.8 + t * 0.12, -n1 * 0.7));
    float wisp = 0.58 + 0.42 * (n1 * 0.62 + n2 * 0.38);
    // Warm amber firelight spill strongest near the lower doorway floor troughs, softening gently toward the lintel
    float jambSpill = 0.62 + 0.38 * abs(vUv.x * 2.0 - 1.0);
    float lowSpill = mix(1.0, 0.46, vUv.y);
    vec3 col = mix(vec3(0.42, 0.21, 0.072), vec3(0.22, 0.13, 0.062), vUv.y);
    float alpha = edge * wisp * jambSpill * lowSpill * uStrength;
    if (alpha < 0.008) discard;
    gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.34));
  }
`;

export interface BurialFireCullCamera {
  readonly projectionMatrix?: { readonly elements: ArrayLike<number> };
  readonly matrixWorldInverse?: { readonly elements: ArrayLike<number> };
  readonly cameras?: readonly BurialFireCullCamera[];
}

export interface BurialFireCullGates {
  readonly tombDoorShut?: boolean;
  readonly pillarsFarDoorShut?: boolean;
}

/**
 * Padded Burial south doorway portal box (actual opening: x in [-1.1, +1.1], y in [-3.5, -1.0], z = -105.0).
 * Generous padding (+0.35 m X per side, +0.25 m Y, +0.3 m Z) guarantees the fire turns on before the doorway
 * enters any eye frustum on inward approach or escape look-back (zero pop).
 */
export const BURIAL_FIRE_DOORWAY_PORTAL_BOX = new THREE.Box3(
  new THREE.Vector3(-1.45, -3.65, -105.3),
  new THREE.Vector3(1.45, -0.75, -104.7),
);

/** South Z threshold inside which the viewer is inside Burial or within 0.8 m of the south doorway. */
export const BURIAL_FIRE_INSIDE_Z_THRESHOLD = -104.2;

/** South Z limit beyond which (Bridge/Pillars/Ramp/Front/Camp) Burial fire cannot show through the doorway. */
export const BURIAL_FIRE_MAX_OUTSIDE_Z = -63.0;

const _cullProj = new THREE.Matrix4();
const _cullView = new THREE.Matrix4();
const _cullProjScreen = new THREE.Matrix4();
const _cullFrustum = new THREE.Frustum();

function cameraSeesBurialDoorway(cam: BurialFireCullCamera | null | undefined): boolean {
  if (!cam) return false;
  if (Array.isArray(cam.cameras) && cam.cameras.length > 0) {
    for (const eyeCam of cam.cameras) {
      if (cameraSeesBurialDoorway(eyeCam)) return true;
    }
    return false;
  }
  if (!cam.projectionMatrix?.elements || !cam.matrixWorldInverse?.elements) return true;
  _cullProj.fromArray(cam.projectionMatrix.elements);
  _cullView.fromArray(cam.matrixWorldInverse.elements);
  _cullProjScreen.multiplyMatrices(_cullProj, _cullView);
  _cullFrustum.setFromProjectionMatrix(_cullProjScreen);
  return _cullFrustum.intersectsBox(BURIAL_FIRE_DOORWAY_PORTAL_BOX);
}

/**
 * Pure visibility predicate for the Burial chamber fire & haze group (Ruling 538ix):
 * - Oil not lit: never drawn.
 * - Inside Burial (or within 0.8 m of its south doorway): always drawn when lit.
 * - Outside Burial: drawn only when no intervening door blocks the corridor, within Gallery/Key Room range,
 *   and at least one active camera/eye frustum intersects the padded south doorway portal box (zero pop).
 */
export function shouldDrawBurialTrenchFire(
  lit: boolean,
  eye?: readonly [number, number, number] | null,
  camera?: BurialFireCullCamera | null,
  extraCameras?: readonly BurialFireCullCamera[] | null,
  gates?: BurialFireCullGates | null,
): boolean {
  if (!lit) return false;
  if (!eye) return true;
  const z = eye[2];
  if (z <= BURIAL_FIRE_INSIDE_Z_THRESHOLD) return true;
  if (gates?.tombDoorShut && z > 0) return false;
  if (gates?.pillarsFarDoorShut && z > -45) return false;
  if (z > BURIAL_FIRE_MAX_OUTSIDE_Z) return false;
  if (extraCameras && extraCameras.length > 0) {
    for (const eyeCam of extraCameras) {
      if (cameraSeesBurialDoorway(eyeCam)) return true;
    }
    return false;
  }
  if (!camera) return true;
  return cameraSeesBurialDoorway(camera);
}

export interface BurialTrenchFireRig {
  readonly group: THREE.Group;
  /** Number of tongues (each drawn twice: heart and body). */
  readonly tongueCount: number;
  setLit(lit: boolean, heat?: number, progress?: number): void;
  setViewer(
    eye?: readonly [number, number, number] | null,
    camera?: BurialFireCullCamera | null,
    extraCameras?: readonly BurialFireCullCamera[] | null,
    gates?: BurialFireCullGates | null,
  ): void;
  update(timeS: number): void;
  dispose(): void;
}

/** Where each tongue stands and how large it is; a plain list, so it can be checked without a browser. */
export function layOutBurialTrenchFire(seed: number): {
  readonly position: readonly [number, number, number];
  readonly radius: number;
  readonly height: number;
  readonly turn: number;
  readonly seed: number;
}[] {
  const out: { position: [number, number, number]; radius: number; height: number; turn: number; seed: number }[] = [];
  BURIAL_TRENCH_FIRE_ROWS.forEach((row, ri) => {
    const dx = row.to[0] - row.from[0];
    const dz = row.to[2] - row.from[2];
    const len = Math.hypot(dx, dz);
    const n = Math.max(2, Math.round(len * row.perMetre));
    for (let i = 0; i < n; i++) {
      const u1 = hash01(seed, ri * 131 + i, 11);
      const u2 = hash01(seed, ri * 131 + i, 23);
      const u3 = hash01(seed, ri * 131 + i, 37);
      const u4 = hash01(seed, ri * 131 + i, 53);
      const f = (i + 0.5 + (u1 - 0.5) * 0.6) / n;
      // across the trough: a little to either side, so the row has body
      const across = (u2 - 0.5) * 0.09;
      const ends = Math.sin(Math.min(1, Math.max(0, f)) * Math.PI); // lower at the row's ends
      out.push({
        position: [row.from[0] + dx * f + (dz / len) * across, row.from[1], row.from[2] + dz * f - (dx / len) * across],
        radius: row.radius[0] + (row.radius[1] - row.radius[0]) * u3,
        height: (row.height[0] + (row.height[1] - row.height[0]) * u4) * (0.72 + 0.28 * ends),
        turn: u1 * Math.PI * 2,
        seed: ri * 17.3 + i * 2.399963 + u2 * 5.0 + (seed % 1000) * 0.7319,
      });
    }
  });
  return out;
}

export function createBurialTrenchFire(
  seed: number,
  smokeVeilAsset: LoadedBurialSmokeVeilAsset | null = null,
  chamberHazeAsset: LoadedBurialChamberHazeAsset | null = null,
  doorwayHazeAsset: LoadedBurialDoorwayHazeAsset | null = null,
): BurialTrenchFireRig {
  const flameMaps = getSharedFlameMaps();
  const group = new THREE.Group();
  group.name = 'burial_chamber_fire_and_haze';
  const tongues = layOutBurialTrenchFire(seed);
  const geometry = createTongueGeometry();
  const seeds = new Float32Array(tongues.length);
  const ignites = new Float32Array(tongues.length);
  tongues.forEach((t, i) => {
    seeds[i] = t.seed;
    ignites[i] = burialFireIgnitionThreshold(t.position[0], t.position[2]);
  });
  geometry.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seeds, 1));
  geometry.setAttribute('aIgnite', new THREE.InstancedBufferAttribute(ignites, 1));

  // CHOSEN: two layers, after the gallery's torch fire: sculptural amber-orange-crimson body + crisp incandescent white-gold heart (S10, polish 172)
  const layers = [
    { name: 'burial_chamber_flame_body', scale: 1.16, heightScale: 1.0, base: 0xffba3c, mid: 0xe84806, tip: 0x9c1802, opacity: 0.84, intensity: 1.82, wobble: 0.35 },
    { name: 'burial_chamber_flame_heart', scale: 0.48, heightScale: 0.68, base: 0xfff8dc, mid: 0xffc642, tip: 0xe04206, opacity: 0.84, intensity: 2.18, wobble: 0.2 },
  ];
  const materials: THREE.ShaderMaterial[] = [];
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  for (const layer of layers) {
    const mat = new THREE.ShaderMaterial({
      vertexShader: FLAME_VERT,
      fragmentShader: FLAME_FRAG,
      uniforms: {
        uPhase: { value: 0 },
        uWobble: { value: layer.wobble },
        uProgress: { value: 1 },
        uColorBase: { value: new THREE.Color(layer.base) },
        uColorMid: { value: new THREE.Color(layer.mid) },
        uColorTip: { value: new THREE.Color(layer.tip) },
        uOpacity: { value: layer.opacity },
        uHeat: { value: 1 },
        uIntensityScale: { value: layer.intensity },
        uFlameMap: { value: flameMaps.tongue },
        uGlowMap: { value: flameMaps.glow },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.FrontSide,
    });
    materials.push(mat);
    const mesh = new THREE.InstancedMesh(geometry, mat, tongues.length);
    mesh.name = layer.name;
    mesh.frustumCulled = false;
    mesh.userData = { kind: 'fire', unit: 'burial', areaId: '8', lightGroup: 'fires', isStandIn: false, standin: false };
    tongues.forEach((t, i) => {
      q.setFromAxisAngle(up, t.turn);
      const isBackRow = t.position[2] < -111.5;
      const rowHeightBoost = isBackRow ? 2.12 : 1.24;
      m4.compose(
        new THREE.Vector3(t.position[0], t.position[1], t.position[2]),
        q,
        new THREE.Vector3(t.radius * layer.scale, t.height * layer.heightScale * rowHeightBoost, t.radius * layer.scale),
      );
      mesh.setMatrixAt(i, m4);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.renderOrder = 6;
    group.add(mesh);
  }

  // Soft translucent haze under the ceiling (4x4 subdivision prevents single-triangle diagonal clipping when looking up).
  // Uses the built GLB + baked linear RGBA WebP asset (`burial.chamber-haze`) when loaded in the browser;
  // falls back to HAZE_FRAG only when called without an asset in Node unit tests.
  let fallbackHazeGeometry: THREE.PlaneGeometry | null = null;
  const hazeMaterials: THREE.ShaderMaterial[] = [];
  const builtHazeMaterials: THREE.MeshBasicMaterial[] = [];
  if (chamberHazeAsset) {
    for (const level of BURIAL_HAZE_LEVELS) {
      const mat = new THREE.MeshBasicMaterial({
        map: chamberHazeAsset.map,
        transparent: true,
        depthWrite: false,
        side: THREE.FrontSide,
        toneMapped: false,
      });
      builtHazeMaterials.push(mat);
      const mesh = new THREE.Mesh(chamberHazeAsset.geometry, mat);
      mesh.name = 'burial_chamber_haze';
      mesh.position.set(0, level.y, -108.75);
      mesh.renderOrder = 5;
      mesh.userData = {
        kind: 'effect',
        unit: 'burial',
        areaId: '8',
        partId: 'burial.chamber-haze',
        isStandIn: false,
        standin: false,
      };
      group.add(mesh);
    }
  } else {
    fallbackHazeGeometry = new THREE.PlaneGeometry(5.2, 5.8, 4, 4);
    fallbackHazeGeometry.rotateX(Math.PI / 2); // level, facing down
    for (const level of BURIAL_HAZE_LEVELS) {
      const mat = new THREE.ShaderMaterial({
        vertexShader: HAZE_VERT,
        fragmentShader: HAZE_FRAG,
        uniforms: {
          uPhase: { value: 0 },
          uStrength: { value: level.strength },
          uColor: { value: new THREE.Color(0.16, 0.14, 0.13) },
        },
        transparent: true,
        depthWrite: false,
        side: THREE.FrontSide,
      });
      hazeMaterials.push(mat);
      const mesh = new THREE.Mesh(fallbackHazeGeometry, mat);
      mesh.name = 'burial_chamber_haze';
      mesh.position.set(0, level.y, -108.75);
      mesh.renderOrder = 5;
      mesh.userData = { kind: 'effect', unit: 'burial', areaId: '8', isStandIn: false, standin: false };
      group.add(mesh);
    }
  }

  // Broad, soft translucent rising smoke veil softening the upper back wall and barrel vault (S10, Order 495ec / 495hf).
  // Drawn from the built GLB card + baked RGBA WebP map (`burial.chamber-smoke-veil`); with no asset, nothing is drawn.
  const veilMaterials: THREE.ShaderMaterial[] = [];
  const smokeTimeUniform = { value: 0 };
  let smokeVeilMat: THREE.MeshBasicMaterial | null = null;
  let vaultSmokeMat: THREE.MeshBasicMaterial | null = null;
  if (smokeVeilAsset) {
    smokeVeilMat = new THREE.MeshBasicMaterial({
      map: smokeVeilAsset.map,
      transparent: true,
      depthWrite: false,
      side: THREE.FrontSide,
      toneMapped: false,
    });
    smokeVeilMat.onBeforeCompile = (shader) => {
      shader.uniforms.uSmokeTime = smokeTimeUniform;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec2 vSmokeUv;')
        .replace('#include <uv_vertex>', '#include <uv_vertex>\nvSmokeUv = uv;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform float uSmokeTime;\nvarying vec2 vSmokeUv;')
        .replace(
          '#include <map_fragment>',
          `#include <map_fragment>
          // Soft smoky volumetric fire-haze veil rising continuously off the rear fire troughs into the upper frieze & starry vault (S10 / polish 173)
          vec2 _su = vSmokeUv;
          float _st = uSmokeTime * 0.16;
          float _edgeX = smoothstep( 0.02, 0.24, _su.x ) * (1.0 - smoothstep(0.76, 0.98, _su.x ));
          float _edgeY = smoothstep( 0.02, 0.20, _su.y ) * (1.0 - smoothstep(0.62, 0.98, _su.y ));
          float _mask = _edgeX * _edgeY;
          float _w1 = 0.5 + 0.5 * sin( _su.x * 7.2 + sin( _su.y * 5.2 - _st * 1.2 ) * 1.55 );
          float _w2 = 0.5 + 0.5 * cos( _su.x * 14.5 - _su.y * 9.8 + _st * 1.65 + _w1 * 2.0 );
          float _w3 = 0.5 + 0.5 * sin( _su.x * 27.0 + _su.y * 18.0 - _st * 2.2 - _w2 * 1.6 );
          float _w4 = 0.5 + 0.5 * cos( _su.x * 46.0 - _su.y * 31.0 + _st * 2.7 + _w3 * 1.2 );
          float _billow = _w1 * 0.50 + _w2 * 0.30 + _w3 * 0.14 + _w4 * 0.06;
          float _plume = smoothstep( 0.18, 0.86, _billow );
          // Keep the central hammered-gold sun disk clearly readable while luminous warm fire-smoke curls up on both flanks and rises overhead
          float _diskClear = 1.0 - 0.80 * exp( -( _su.x - 0.5 ) * ( _su.x - 0.5 ) * 22.0 - ( _su.y - 0.34 ) * ( _su.y - 0.34 ) * 15.0 );
          // S10 thermal gradient: luminous golden-amber fire-haze at rear trough -> warm smoky bronze mid-wall -> silky cool silvery-indigo upper veil
          vec3 _warmAmber = vec3( 0.92, 0.50, 0.14 );
          vec3 _midSmoke = vec3( 0.32, 0.25, 0.20 );
          vec3 _coolMist = vec3( 0.34, 0.42, 0.56 );
          vec3 _col = mix( _warmAmber, _midSmoke, smoothstep( 0.06, 0.46, _su.y ) );
          _col = mix( _col, _coolMist, smoothstep( 0.44, 0.84, _su.y ) );
          float _alpha = _mask * _plume * _diskClear * ( 0.15 + 0.14 * (1.0 - smoothstep(0.06, 0.48, _su.y )) );
          diffuseColor.rgb = mix( _col, diffuseColor.rgb * 0.38 + _col * 0.82, clamp( diffuseColor.a, 0.0, 0.40 ) );
          diffuseColor.a = clamp( max( diffuseColor.a * 0.24, _alpha ), 0.0, 0.26 );`,
        );
    };
    smokeVeilMat.customProgramCacheKey = () => 'burial.chamber.smokeVeil.v4';
    const veilMesh = new THREE.Mesh(smokeVeilAsset.geometry, smokeVeilMat);
    veilMesh.name = 'burial_chamber_smoke_veil';
    veilMesh.position.set(0, -0.58, -111.72);
    veilMesh.scale.set(1.16, 1.38, 1.0);
    veilMesh.renderOrder = 5;
    veilMesh.userData = {
      kind: 'effect',
      unit: 'burial',
      areaId: '8',
      partId: 'burial.chamber-smoke-veil',
      isStandIn: false,
      standin: false,
    };
    group.add(veilMesh);

    // Upper barrel-vault smoke plume reusing the same built smoke-veil geometry & WebP map (+0 textures/shaders/bytes)
    vaultSmokeMat = new THREE.MeshBasicMaterial({
      map: smokeVeilAsset.map,
      color: 0xc6d4e6,
      transparent: true,
      opacity: 0.76,
      depthWrite: false,
      side: THREE.FrontSide,
      toneMapped: false,
    });
    vaultSmokeMat.onBeforeCompile = (shader) => {
      shader.uniforms.uSmokeTime = smokeTimeUniform;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec2 vSmokeUv;')
        .replace('#include <uv_vertex>', '#include <uv_vertex>\nvSmokeUv = uv;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform float uSmokeTime;\nvarying vec2 vSmokeUv;')
        .replace(
          '#include <map_fragment>',
          `#include <map_fragment>
          // Soft silky volumetric smoke plume rising into the zenith of the midnight-indigo starry vault (S10 / polish 173)
          vec2 _vu = vSmokeUv;
          float _vt = uSmokeTime * 0.12;
          float _radX = ( _vu.x - 0.5 ) * 2.0;
          float _radY = ( _vu.y - 0.50 ) * 2.0;
          float _rad = sqrt( _radX * _radX * 0.90 + _radY * _radY * 1.12 );
          float _edge = ( 1.0 - smoothstep( 0.18, 0.96, _rad ) ) * smoothstep( 0.03, 0.22, _vu.y ) * (1.0 - smoothstep(0.72, 0.97, _vu.y ));
          float _c1 = 0.5 + 0.5 * sin( _vu.x * 6.4 + cos( _vu.y * 4.8 - _vt ) * 1.6 );
          float _c2 = 0.5 + 0.5 * cos( _vu.x * 13.0 - _vu.y * 9.0 + _vt * 1.25 + _c1 * 2.0 );
          float _c3 = 0.5 + 0.5 * sin( _vu.x * 24.0 + _vu.y * 16.5 - _vt * 1.6 - _c2 * 1.5 );
          float _c4 = 0.5 + 0.5 * cos( _vu.x * 42.0 - _vu.y * 28.0 + _vt * 2.0 + _c3 * 1.2 );
          float _cloud = smoothstep( 0.18, 0.86, _c1 * 0.50 + _c2 * 0.30 + _c3 * 0.14 + _c4 * 0.06 );
          float _zen = exp( -( _vu.x - 0.5 ) * ( _vu.x - 0.5 ) * 6.8 ) * smoothstep( 0.16, 0.86, _vu.y );
          vec3 _warmBase = vec3( 0.24, 0.28, 0.36 );
          vec3 _coolCloud = vec3( 0.36, 0.44, 0.58 );
          vec3 _zenBright = vec3( 0.50, 0.60, 0.74 );
          vec3 _vCol = mix( _warmBase, _coolCloud, smoothstep( 0.08, 0.50, _vu.y ) );
          _vCol = mix( _vCol, _zenBright, _zen * 0.55 );
          float _vAlpha = _edge * _cloud * ( 0.10 + 0.11 * _zen );
          diffuseColor.rgb = _vCol;
          diffuseColor.a = clamp( _vAlpha, 0.0, 0.20 );`,
        );
    };
    vaultSmokeMat.customProgramCacheKey = () => 'burial.chamber.vaultSmoke.v4';
    const vaultSmokeMesh = new THREE.Mesh(smokeVeilAsset.geometry, vaultSmokeMat);
    vaultSmokeMesh.name = 'burial_chamber_vault_smoke';
    vaultSmokeMesh.position.set(0, 0.22, -109.85);
    vaultSmokeMesh.rotation.x = 0.22;
    vaultSmokeMesh.scale.set(1.22, 1.18, 1.0);
    vaultSmokeMesh.renderOrder = 5;
    vaultSmokeMesh.userData = {
      kind: 'effect',
      unit: 'burial',
      areaId: '8',
      partId: 'burial.chamber-smoke-veil',
      isStandIn: false,
      standin: false,
    };
    group.add(vaultSmokeMesh);
  }

  // Soft warm amber firelight mist drifting across the south doorway opening when viewed from inside Burial (Re-Judge 210 Gap #3 / T173; backface-culled from Gallery/walker).
  // Uses the built GLB + baked linear RGBA WebP asset (`burial.doorway-haze`) when loaded in the browser;
  // falls back to DOORWAY_HAZE_FRAG only when called without an asset in Node unit tests.
  let fallbackDoorwayHazeGeometry: THREE.PlaneGeometry | null = null;
  let builtDoorwayHazeMat: THREE.MeshBasicMaterial | null = null;
  if (doorwayHazeAsset) {
    builtDoorwayHazeMat = new THREE.MeshBasicMaterial({
      map: doorwayHazeAsset.map,
      transparent: true,
      depthWrite: false,
      side: THREE.FrontSide,
      toneMapped: false,
    });
    const doorwayHazeMesh = new THREE.Mesh(doorwayHazeAsset.geometry, builtDoorwayHazeMat);
    doorwayHazeMesh.name = 'burial_chamber_doorway_haze';
    doorwayHazeMesh.position.set(0, -2.23, -105.06);
    doorwayHazeMesh.rotation.y = Math.PI;
    doorwayHazeMesh.renderOrder = 5;
    doorwayHazeMesh.userData = {
      kind: 'effect',
      unit: 'burial',
      areaId: '8',
      partId: 'burial.doorway-haze',
      isStandIn: false,
      standin: false,
    };
    group.add(doorwayHazeMesh);
  } else {
    fallbackDoorwayHazeGeometry = new THREE.PlaneGeometry(2.16, 2.54);
    const doorwayHazeMat = new THREE.ShaderMaterial({
      vertexShader: HAZE_VERT,
      fragmentShader: DOORWAY_HAZE_FRAG,
      uniforms: {
        uPhase: { value: 0 },
        uStrength: { value: 0.30 },
      },
      transparent: true,
      depthWrite: false,
      side: THREE.FrontSide,
    });
    veilMaterials.push(doorwayHazeMat);
    const doorwayHazeMesh = new THREE.Mesh(fallbackDoorwayHazeGeometry, doorwayHazeMat);
    doorwayHazeMesh.name = 'burial_chamber_doorway_haze';
    doorwayHazeMesh.position.set(0, -2.23, -105.06);
    doorwayHazeMesh.rotation.y = Math.PI;
    doorwayHazeMesh.renderOrder = 5;
    doorwayHazeMesh.userData = { kind: 'effect', unit: 'burial', areaId: '8', isStandIn: false, standin: false };
    group.add(doorwayHazeMesh);
  }

  let lit = true;
  let viewerEye: readonly [number, number, number] | null = null;
  let viewerCamera: BurialFireCullCamera | null = null;
  let viewerExtraCameras: readonly BurialFireCullCamera[] | null = null;
  let viewerGates: BurialFireCullGates | null = null;

  const syncDrawn = (): void => {
    const wasDrawn = group.visible;
    const drawn = shouldDrawBurialTrenchFire(lit, viewerEye, viewerCamera, viewerExtraCameras, viewerGates);
    group.visible = drawn;
    group.scale.setScalar(lit ? 1 : 0);
    for (const child of group.children) {
      child.frustumCulled = true;
    }
    if (drawn && !wasDrawn) {
      group.updateMatrixWorld(true);
    }
  };

  return {
    group,
    tongueCount: tongues.length,
    setLit(next: boolean, heat = 1, progress?: number): void {
      lit = next;
      const p = lit ? Math.max(0, Math.min(1, progress ?? 1)) : 0;
      syncDrawn();
      for (const m of materials) {
        m.uniforms.uHeat.value = lit ? heat : 0;
        m.uniforms.uProgress.value = p;
      }
    },
    setViewer(
      eye?: readonly [number, number, number] | null,
      camera?: BurialFireCullCamera | null,
      extraCameras?: readonly BurialFireCullCamera[] | null,
      gates?: BurialFireCullGates | null,
    ): void {
      viewerEye = eye ?? null;
      viewerCamera = camera ?? null;
      viewerExtraCameras = extraCameras ?? null;
      viewerGates = gates ?? null;
      syncDrawn();
    },
    update(timeS: number): void {
      if (!lit) return;
      smokeTimeUniform.value = timeS;
      for (const m of materials) m.uniforms.uPhase.value = timeS * 3.1;
      for (const m of hazeMaterials) m.uniforms.uPhase.value = timeS;
      for (const m of veilMaterials) m.uniforms.uPhase.value = timeS;
      if (smokeVeilMat) {
        smokeVeilMat.opacity = 1.0 + 0.04 * Math.sin(timeS * 0.45);
      }
      if (vaultSmokeMat) {
        vaultSmokeMat.opacity = 0.76 + 0.04 * Math.cos(timeS * 0.37);
      }
      if (builtDoorwayHazeMat) {
        builtDoorwayHazeMat.opacity = 1.0 + 0.04 * Math.sin(timeS * 0.55);
      }
    },
    dispose(): void {
      geometry.dispose();
      fallbackHazeGeometry?.dispose();
      fallbackDoorwayHazeGeometry?.dispose();
      builtDoorwayHazeMat?.dispose();
      smokeVeilMat?.dispose();
      vaultSmokeMat?.dispose();
      smokeVeilAsset?.dispose();
      for (const m of materials) m.dispose();
      for (const m of hazeMaterials) m.dispose();
      for (const m of builtHazeMaterials) m.dispose();
      for (const m of veilMaterials) m.dispose();
    },
  };
}
