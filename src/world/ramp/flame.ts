// The entry ramp's fires as sculpted flame tongues: the brazier and the three wall torches.
// Samples the shared Blender-rendered flame-and-glow maps (public/assets/shared/flame, via src/hands/flameMaps.ts)
// and mounts the made GLB flame tongue BufferGeometry (public/assets/ramp/ramp_brazier_flame.glb) when loaded in
// the browser. Zero Math.random, zero wall clock: all of it follows (seed, time).

import * as THREE from 'three';
import { getSharedFlameMaps } from '../../hands/flameMaps';
import { evaluateGalleryTorchFire } from '../gallery/fire/flicker';

/** Builds a smooth 3D sculpted asymmetric flame tongue geometry (fallback for Node/Vitest when GLB is not loaded). */
export function createRampFlameGeometry(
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
    // Plump base tucked inside the bowl/cup (h ~ 0.16..0.20), tapering crisply to slender licking tips
    const profile = Math.pow(Math.sin(Math.pow(hNorm, 0.46) * Math.PI), 0.92) * Math.pow(1.0 - hNorm, 0.58);
    // Distinct 3-lobe fluted cross-section so tongues read in 3D from every viewing angle
    const lobe = 1.0 + 0.30 * Math.cos(ang * 3.0 + hNorm * 3.4) * Math.sin(hNorm * Math.PI);
    const r = maxRadius * profile * lobe;
    pos.setXYZ(i, r * Math.cos(ang), hNorm * height, r * Math.sin(ang));
  }
  geo.computeVertexNormals();
  return geo;
}

function scaleMadeFlameGeometry(
  unitGeo: THREE.BufferGeometry,
  maxRadius: number,
  height: number,
): THREE.BufferGeometry {
  const geo = unitGeo.clone();
  geo.scale(maxRadius, height, maxRadius);
  geo.computeVertexNormals();
  return geo;
}

const FLAME_VERT = /* glsl */ `
  attribute vec4 aLayerParam;
  attribute vec4 aLayerOffsetGain;
  attribute vec3 aColorBase;
  attribute vec3 aColorMid;
  attribute vec3 aColorTip;

  attribute vec4 aFireData;
  attribute vec2 aFireSway;

  varying float vH;
  varying float vAngle;
  varying vec3 vNormalView;
  varying vec3 vViewDir;
  varying vec3 vLocalPos;
  varying float vPhase;
  varying float vSeed;
  varying vec3 vColorBase;
  varying vec3 vColorMid;
  varying vec3 vColorTip;
  varying float vOpacity;
  varying float vHeat;
  varying float vIntensityScale;

  void main() {
    float layerHeight = aLayerParam.x;
    float layerWobble = aLayerParam.y;
    float layerSeedOffset = aLayerParam.z;
    float layerOpacity = aLayerParam.w;
    vec3 layerOffset = aLayerOffsetGain.xyz;
    float layerGain = aLayerOffsetGain.w;

    float firePhase = aFireData.x;
    float fireSeed = aFireData.y;
    float fireHeat = aFireData.z;
    float fireGain = aFireData.w;

    float seed = fireSeed + layerSeedOffset;
    vec3 p = position;
    float h = clamp(p.y / max(layerHeight, 0.001), 0.0, 1.0);
    vH = h;
    vAngle = atan(p.z, p.x);

    // Multi-frequency licking tongues & curl displacement (irrational ratios, never loops)
    float ph = firePhase + seed * 1.37;
    float cX = sin(h * 6.4 - ph * 1.4142) * 0.58 + cos(h * 12.1 - ph * 2.2361) * 0.42;
    float cZ = cos(h * 5.7 - ph * 1.7321) * 0.58 + sin(h * 10.9 - ph * 2.6458) * 0.42;
    float tongue = 1.0 + 0.30 * sin(h * 9.5 - ph * 2.1 + vAngle * 3.0) * smoothstep(0.10, 0.85, h);
    float tipBend = pow(h, 1.38);

    p.x = p.x * tongue + (cX * layerWobble + aFireSway.x) * tipBend;
    p.z = p.z * tongue + (cZ * layerWobble + aFireSway.y) * tipBend;
    vLocalPos = p;

    vec4 mvPos = modelViewMatrix * instanceMatrix * vec4(p + layerOffset, 1.0);
    vec3 invScale = vec3(
      1.0 / max(abs(instanceMatrix[0][0]), 1e-5),
      1.0 / max(abs(instanceMatrix[1][1]), 1e-5),
      1.0 / max(abs(instanceMatrix[2][2]), 1e-5)
    );
    vNormalView = normalize(normalMatrix * (normal * invScale));
    vViewDir = normalize(-mvPos.xyz);

    vPhase = firePhase;
    vSeed = seed;
    vColorBase = aColorBase;
    vColorMid = aColorMid;
    vColorTip = aColorTip;
    vOpacity = layerOpacity;
    vHeat = fireHeat;
    vIntensityScale = layerGain * fireGain;

    gl_Position = projectionMatrix * mvPos;
  }
`;

const FLAME_FRAG = /* glsl */ `
  uniform sampler2D uFlameMap;
  uniform sampler2D uGlowMap;
  varying float vH;
  varying float vAngle;
  varying vec3 vNormalView;
  varying vec3 vViewDir;
  varying vec3 vLocalPos;
  varying float vPhase;
  varying float vSeed;
  varying vec3 vColorBase;
  varying vec3 vColorMid;
  varying vec3 vColorTip;
  varying float vOpacity;
  varying float vHeat;
  varying float vIntensityScale;

  void main() {
    vec3 N = normalize(vNormalView);
    vec3 V = normalize(vViewDir);
    float ndv = abs(dot(N, V));
    vec3 rightV = normalize(cross(vec3(0.0, 1.0, 0.0), V));
    float side = clamp(dot(N, rightV), -1.0, 1.0);

    // Sample the shared hosted Blender-rendered flame tongue & glow maps with irrational-ratio sway
    float ph = vPhase * 1.45 + vSeed * 2.11;
    float swayA = 0.050 * sin(ph * 1.4142 + vH * 4.5) * vH;
    float swayB = 0.042 * cos(ph * 2.2361 + vH * 6.2 + vSeed) * vH;
    float liftA = 0.030 * sin(ph * 1.7321);
    float liftB = 0.026 * cos(ph * 2.6458 + vSeed * 1.3);
    vec2 uvA = vec2(clamp(0.5 + side * 0.30 + swayA, 0.02, 0.98), clamp(vH * 0.84 + 0.055 - liftA, 0.02, 0.98));
    vec2 uvB = vec2(clamp(0.5 - side * 0.27 + swayB, 0.02, 0.98), clamp(vH * 0.78 + 0.075 - liftB, 0.02, 0.98));
    vec2 uvG = vec2(clamp(0.5 + side * 0.40, 0.02, 0.98), clamp(0.5 + (vH - 0.36) * 0.85, 0.02, 0.98));
    vec4 tongueA = texture2D(uFlameMap, uvA);
    vec4 tongueB = texture2D(uFlameMap, uvB);
    vec4 glow = texture2D(uGlowMap, uvG);

    vec3 mapRgb = mix(tongueA.rgb, tongueB.rgb, 0.35) + glow.rgb * glow.a * 0.28;
    float mapAlpha = clamp(max(tongueA.a, tongueB.a * 0.85) + glow.a * 0.22, 0.0, 1.0);

    float edgeSoft = pow(clamp(ndv, 0.0, 1.0), 1.45);
    vec3 tint = mix(vColorBase, vColorMid, smoothstep(0.10, 0.44, vH));
    tint = mix(tint, vColorTip, smoothstep(0.40, 0.78, vH));
    vec3 col = mapRgb * tint * (0.90 + 0.24 * vHeat) * vIntensityScale;

    float baseFade = smoothstep(0.0, 0.09, vH);
    float alpha = edgeSoft * baseFade * mapAlpha * vOpacity;
    if (alpha < 0.008) discard;

    gl_FragColor = vec4(col * alpha, alpha);
  }
`;

export interface RampFlameSpec {
  readonly name: string;
  /** Where the flame's root sits (world). */
  readonly position: readonly [number, number, number];
  /** Width and height of the flame against the recipe's tongue (0.15 m across, 0.96 m high at 1). */
  readonly width: number;
  readonly height: number;
  /** Optional per-fire luminous intensity multiplier (defaults to 1.0). */
  readonly gain?: number;
}

/** The tongues of one fire: a wide outer body, two licks to the sides, a bright heart. */
export const RAMP_FLAME_LAYERS = [
  { radius: 0.124, height: 0.66, wobble: 0.105, base: 0xffb228, mid: 0xf47410, tip: 0xc83c04, opacity: 0.62, offset: [0, -0.01, 0], gain: 0.95 },
  { radius: 0.094, height: 0.78, wobble: 0.122, base: 0xfff0a0, mid: 0xffb024, tip: 0xe25208, opacity: 0.84, offset: [0.004, 0.012, 0.008], gain: 1.12 },
  { radius: 0.078, height: 0.66, wobble: 0.134, base: 0xffcc48, mid: 0xf87c12, tip: 0xd44406, opacity: 0.74, offset: [-0.076, 0.010, -0.016], gain: 0.98 },
  { radius: 0.074, height: 0.60, wobble: 0.128, base: 0xffc63e, mid: 0xf47610, tip: 0xce3e06, opacity: 0.72, offset: [0.078, 0.008, 0.014], gain: 0.96 },
  { radius: 0.078, height: 0.48, wobble: 0.056, base: 0xfffbe0, mid: 0xffd046, tip: 0xee660c, opacity: 0.88, offset: [0.002, 0.004, -0.004], gain: 1.24 },
] as const;

/** The gallery's flicker law reads a torch index; the ramp's fires take indices of their own, clear of its sixteen. */
export const RAMP_FLAME_INDEX_BASE = 100;

export interface RampFireCullCamera {
  readonly matrixWorld?: { readonly elements: ArrayLike<number> };
  readonly projectionMatrix?: { readonly elements: ArrayLike<number> };
  readonly matrixWorldInverse?: { readonly elements: ArrayLike<number> };
  readonly cameras?: readonly RampFireCullCamera[];
}

export interface RampFireGateOptions {
  /**
   * Keeps the unlit brazier charcoal bed drawn from south of the Entry Ramp
   * (e.g. Tomb Front `in:front`, z > +1.0) per Ruling 538ki Item 3.
   */
  readonly keepSouthUnlitCharcoal?: boolean;
}

/**
 * Padded north doorway portal box between Entry Ramp and Hall of Pillars
 * (actual opening: x in [-2.25, +2.25], y in [-3.5, +0.7], z = -28.0).
 */
export const RAMP_FIRE_NORTH_DOORWAY_PORTAL_BOX = new THREE.Box3(
  new THREE.Vector3(-2.6, -3.85, -28.3),
  new THREE.Vector3(2.6, 1.05, -27.7),
);

/**
 * Padded south doorway portal box between Tomb Front and Entry Ramp
 * (actual opening: x in [-0.6, +0.6], y in [0.0, +3.2], z = 0.0).
 */
export const RAMP_FIRE_SOUTH_DOORWAY_PORTAL_BOX = new THREE.Box3(
  new THREE.Vector3(-0.95, -0.35, -0.3),
  new THREE.Vector3(0.95, 3.55, 0.3),
);

/** Inside Entry Ramp or within 1.0 m of either doorway: always drawn. */
export const RAMP_FIRE_INSIDE_MIN_Z = -29.0;
export const RAMP_FIRE_INSIDE_MAX_Z = 1.0;

/**
 * North Z cutoff (0.5 m north of the south edge of Blade Bridge, 1.5 m north of Hall of Pillars).
 * At z <= -54.5, Entry Ramp fire has 0 visible pixels across the full Bridge width; turning ON at -54.5
 * guarantees zero pop walking in either direction.
 */
export const RAMP_FIRE_MIN_NORTH_Z = -54.5;

/** South Z cutoff (beyond Tomb Front court, Entry Ramp fire cannot be seen). */
export const RAMP_FIRE_MAX_SOUTH_Z = 16.0;

const _rampCullProj = new THREE.Matrix4();
const _rampCullView = new THREE.Matrix4();
const _rampCullProjScreen = new THREE.Matrix4();
const _rampCullFrustum = new THREE.Frustum();

function cameraIntersectsBox(cam: RampFireCullCamera, box: THREE.Box3): boolean {
  const proj = cam.projectionMatrix?.elements;
  const view = cam.matrixWorldInverse?.elements;
  if (!proj || !view || proj.length < 16 || view.length < 16) return true;
  _rampCullProj.fromArray(proj);
  _rampCullView.fromArray(view);
  _rampCullProjScreen.multiplyMatrices(_rampCullProj, _rampCullView);
  _rampCullFrustum.setFromProjectionMatrix(_rampCullProjScreen);
  return _rampCullFrustum.intersectsBox(box);
}

/**
 * Pure per-camera visibility predicate for Entry Ramp fire meshes (Ruling 538ki Item 3).
 * Follows the Burial fire gate pattern (Ruling 538ix):
 * - Inside Entry Ramp or within 1.0 m of either doorway (z in [-29.0, +1.0]): always drawn.
 * - North of Entry Ramp (z < -29.0): never drawn beyond z = -54.5 (Bridge/Key Room/Gallery/Burial);
 *   within Hall of Pillars / Treasury (z in [-54.5, -29.0)), drawn only when the camera frustum
 *   intersects the padded north doorway portal box.
 * - South of Entry Ramp (z > +1.0): unlit brazier charcoal bed stays drawn if `keepSouthUnlitCharcoal`
 *   is set; otherwise drawn only within z <= +16.0 when the camera frustum intersects the padded south
 *   doorway portal box.
 * Fails open (returns true) if camera matrices are absent or non-finite.
 */
export function shouldDrawRampFire(
  camera: RampFireCullCamera | null | undefined,
  options?: RampFireGateOptions,
): boolean {
  if (!camera) return true;
  if (Array.isArray(camera.cameras) && camera.cameras.length > 0) {
    for (const eyeCam of camera.cameras) {
      if (shouldDrawRampFire(eyeCam, options)) return true;
    }
    return false;
  }
  const mw = camera.matrixWorld?.elements;
  if (!mw || mw.length < 16) return true;
  const z = mw[14];
  if (!Number.isFinite(z)) return true;
  if (z >= RAMP_FIRE_INSIDE_MIN_Z && z <= RAMP_FIRE_INSIDE_MAX_Z) return true;
  if (z < RAMP_FIRE_INSIDE_MIN_Z) {
    if (z < RAMP_FIRE_MIN_NORTH_Z) return false;
    return cameraIntersectsBox(camera, RAMP_FIRE_NORTH_DOORWAY_PORTAL_BOX);
  }
  if (options?.keepSouthUnlitCharcoal) return true;
  if (z > RAMP_FIRE_MAX_SOUTH_Z) return false;
  return cameraIntersectsBox(camera, RAMP_FIRE_SOUTH_DOORWAY_PORTAL_BOX);
}

export interface RampFlamesRig {
  readonly group: THREE.Group;
  readonly roots: THREE.Group[];
  /** litFlags: [brazier, torch left first, torch right, torch left second]. */
  readonly update: (litFlags: readonly boolean[], timeS: number) => void;
  readonly dispose: () => void;
}

/**
 * Joins the flame's layers into the one geometry the batched mesh draws.
 * `carryMadeUv`: the layers come from the made tongue (ramp_brazier_flame.glb), so its UV set is carried through
 * and the drawn flame reads as the made model it is (part `ramp.braziers-and-fire-bowls`). The tongue shaped in
 * code (no made file loaded) carries none and stays counted as a stand-in.
 */
function mergeRampFlameLayers(
  geos: readonly THREE.BufferGeometry[],
  carryMadeUv = false,
): THREE.BufferGeometry {
  let totalVerts = 0;
  let totalIndices = 0;
  for (const g of geos) {
    const pos = g.getAttribute('position') as THREE.BufferAttribute;
    totalVerts += pos.count;
    totalIndices += g.index ? g.index.count : pos.count;
  }

  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  const layerParams = new Float32Array(totalVerts * 4);
  const layerOffsetGains = new Float32Array(totalVerts * 4);
  const colorBases = new Float32Array(totalVerts * 3);
  const colorMids = new Float32Array(totalVerts * 3);
  const colorTips = new Float32Array(totalVerts * 3);
  const indices = new Uint32Array(totalIndices);
  const withUv = carryMadeUv && geos.every((g) => {
    const uv = g.getAttribute('uv') as THREE.BufferAttribute | undefined;
    return Boolean(uv) && uv!.count === (g.getAttribute('position') as THREE.BufferAttribute).count;
  });
  const uvs = withUv ? new Float32Array(totalVerts * 2) : null;

  const cBase = new THREE.Color();
  const cMid = new THREE.Color();
  const cTip = new THREE.Color();

  let vOffset = 0;
  let iOffset = 0;
  for (let li = 0; li < geos.length; li++) {
    const g = geos[li];
    const l = RAMP_FLAME_LAYERS[li];
    const pos = g.getAttribute('position') as THREE.BufferAttribute;
    const norm = g.getAttribute('normal') as THREE.BufferAttribute;
    const uv = uvs ? (g.getAttribute('uv') as THREE.BufferAttribute) : null;
    const count = pos.count;
    cBase.setHex(l.base);
    cMid.setHex(l.mid);
    cTip.setHex(l.tip);

    for (let v = 0; v < count; v++) {
      const dst = vOffset + v;
      positions[dst * 3] = pos.getX(v);
      positions[dst * 3 + 1] = pos.getY(v);
      positions[dst * 3 + 2] = pos.getZ(v);
      normals[dst * 3] = norm.getX(v);
      normals[dst * 3 + 1] = norm.getY(v);
      normals[dst * 3 + 2] = norm.getZ(v);
      if (uvs && uv) {
        uvs[dst * 2] = uv.getX(v);
        uvs[dst * 2 + 1] = uv.getY(v);
      }
      layerParams[dst * 4] = l.height;
      layerParams[dst * 4 + 1] = l.wobble;
      layerParams[dst * 4 + 2] = li * 2.13;
      layerParams[dst * 4 + 3] = l.opacity;
      layerOffsetGains[dst * 4] = l.offset[0];
      layerOffsetGains[dst * 4 + 1] = l.offset[1];
      layerOffsetGains[dst * 4 + 2] = l.offset[2];
      layerOffsetGains[dst * 4 + 3] = l.gain;
      colorBases[dst * 3] = cBase.r;
      colorBases[dst * 3 + 1] = cBase.g;
      colorBases[dst * 3 + 2] = cBase.b;
      colorMids[dst * 3] = cMid.r;
      colorMids[dst * 3 + 1] = cMid.g;
      colorMids[dst * 3 + 2] = cMid.b;
      colorTips[dst * 3] = cTip.r;
      colorTips[dst * 3 + 1] = cTip.g;
      colorTips[dst * 3 + 2] = cTip.b;
    }

    if (g.index) {
      const srcIdx = g.index;
      for (let k = 0; k < srcIdx.count; k++) {
        indices[iOffset + k] = srcIdx.getX(k) + vOffset;
      }
      iOffset += srcIdx.count;
    } else {
      for (let k = 0; k < count; k++) {
        indices[iOffset + k] = vOffset + k;
      }
      iOffset += count;
    }
    vOffset += count;
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  if (uvs) merged.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  merged.setAttribute('aLayerParam', new THREE.BufferAttribute(layerParams, 4));
  merged.setAttribute('aLayerOffsetGain', new THREE.BufferAttribute(layerOffsetGains, 4));
  merged.setAttribute('aColorBase', new THREE.BufferAttribute(colorBases, 3));
  merged.setAttribute('aColorMid', new THREE.BufferAttribute(colorMids, 3));
  merged.setAttribute('aColorTip', new THREE.BufferAttribute(colorTips, 3));
  merged.setIndex(new THREE.BufferAttribute(indices, 1));
  merged.computeBoundingBox();
  merged.computeBoundingSphere();
  return merged;
}

export function createRampFlames(
  specs: readonly RampFlameSpec[],
  seed: number,
  madeFlameGeometry?: THREE.BufferGeometry | null,
): RampFlamesRig {
  const flameMaps = getSharedFlameMaps();
  const group = new THREE.Group();
  group.name = 'ramp_sculpted_flames';
  const layerGeos = RAMP_FLAME_LAYERS.map((l) =>
    madeFlameGeometry
      ? scaleMadeFlameGeometry(madeFlameGeometry, l.radius, l.height)
      : createRampFlameGeometry(l.radius, l.height, 14, 12),
  );
  const mergedGeo = mergeRampFlameLayers(layerGeos, Boolean(madeFlameGeometry));
  for (const g of layerGeos) g.dispose();

  const fireCount = Math.max(1, specs.length);
  const aFireData = new THREE.InstancedBufferAttribute(new Float32Array(fireCount * 4), 4);
  const aFireSway = new THREE.InstancedBufferAttribute(new Float32Array(fireCount * 2), 2);
  mergedGeo.setAttribute('aFireData', aFireData);
  mergedGeo.setAttribute('aFireSway', aFireSway);

  const mat = new THREE.ShaderMaterial({
    vertexShader: FLAME_VERT,
    fragmentShader: FLAME_FRAG,
    uniforms: {
      uPhase: { value: 0 },
      uFlameMap: { value: flameMaps.tongue },
      uGlowMap: { value: flameMaps.glow },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });

  const batchedMesh = new THREE.InstancedMesh(mergedGeo, mat, fireCount);
  batchedMesh.name = specs.length === 1 ? `ramp_flame_${specs[0].name}_batched` : 'ramp_flame_brazier_batched';
  batchedMesh.renderOrder = 10;
  batchedMesh.userData = { unit: 'ramp', areaId: '3', standin: false };
  batchedMesh.count = 0;
  batchedMesh.visible = false;
  group.add(batchedMesh);

  // Tight bounding volume across all fire specs for clean frustum culling
  const tmpPt = new THREE.Vector3();
  const batchBox = new THREE.Box3();
  for (const spec of specs) {
    const r = Math.max(0.45, spec.width * 0.45);
    const h = Math.max(0.9, spec.height * 1.3);
    batchBox.expandByPoint(tmpPt.set(spec.position[0] - r, spec.position[1] - 0.1, spec.position[2] - r));
    batchBox.expandByPoint(tmpPt.set(spec.position[0] + r, spec.position[1] + h, spec.position[2] + r));
  }
  const batchSphere = new THREE.Sphere();
  batchBox.getBoundingSphere(batchSphere);
  batchedMesh.boundingBox = batchBox;
  batchedMesh.boundingSphere = batchSphere;

  // Non-rendered root groups + proxy children preserve the rig's inspection API & unit-test contract
  const roots: THREE.Group[] = [];
  specs.forEach((spec) => {
    const root = new THREE.Group();
    root.name = `ramp_flame_${spec.name}`;
    root.position.set(spec.position[0], spec.position[1], spec.position[2]);
    root.userData = { unit: 'ramp', areaId: '3', width: spec.width, height: spec.height };
    RAMP_FLAME_LAYERS.forEach((l, li) => {
      const proxy = new THREE.Mesh(mergedGeo, mat);
      proxy.name = `ramp_flame_${spec.name}_${li}`;
      proxy.position.set(l.offset[0], l.offset[1], l.offset[2]);
      proxy.visible = false;
      proxy.userData = { unit: 'ramp', areaId: '3', standin: false };
      root.add(proxy);
    });
    root.visible = false;
    group.add(root);
    roots.push(root);
  });

  const tmpPos = new THREE.Vector3();
  const tmpQuat = new THREE.Quaternion();
  const tmpScale = new THREE.Vector3();
  const tmpMat = new THREE.Matrix4();
  let activeCount = 0;

  batchedMesh.onBeforeRender = (_renderer, _scene, camera) => {
    batchedMesh.count = activeCount > 0 && shouldDrawRampFire(camera) ? activeCount : 0;
  };
  batchedMesh.onAfterRender = () => {
    batchedMesh.count = activeCount;
  };

  const update = (litFlags: readonly boolean[], timeS: number): void => {
    const tick = Math.round((Number.isFinite(timeS) ? timeS : 0) * 60);
    let litCount = 0;
    specs.forEach((spec, fi) => {
      const lit = Boolean(litFlags[fi]);
      const st = evaluateGalleryTorchFire(tick, seed, RAMP_FLAME_INDEX_BASE + fi, lit);
      const root = roots[fi];
      root.visible = lit && st.flicker > 0.001;
      if (!root.visible) return;
      const sx = spec.width;
      const sy = spec.height * st.stretchY * st.catchFactor;
      root.scale.set(sx, sy, sx);

      if (fi === 0 || litCount === 0) {
        mat.uniforms.uPhase.value = st.phase;
      }

      tmpPos.set(spec.position[0], spec.position[1], spec.position[2]);
      tmpScale.set(sx, sy, sx);
      tmpMat.compose(tmpPos, tmpQuat, tmpScale);
      batchedMesh.setMatrixAt(litCount, tmpMat);
      aFireData.setXYZW(
        litCount,
        st.phase,
        (seed % 1000) * 0.7319 + (RAMP_FLAME_INDEX_BASE + fi) * 2.399963 + 1.17,
        st.heat,
        spec.gain ?? 1,
      );
      aFireSway.setXY(litCount, st.swayX, st.swayZ);
      litCount++;
    });

    activeCount = litCount;
    batchedMesh.count = litCount;
    batchedMesh.visible = litCount > 0;
    if (litCount > 0) {
      batchedMesh.instanceMatrix.needsUpdate = true;
      aFireData.needsUpdate = true;
      aFireSway.needsUpdate = true;
    }
  };

  const dispose = (): void => {
    mergedGeo.dispose();
    mat.dispose();
  };

  return { group, roots, update, dispose };
}
