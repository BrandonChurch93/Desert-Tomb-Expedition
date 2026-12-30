// Full deterministic seeded PBR procedural Three.js models for the `hands` unit.
// Covers: first-person weathered explorer hands/forearms, T-A Pitch Torch, T-B Iron Pry Bar,
// T-C Bronze Sun Disc, Ancient Bronze Key (keyroom), Solid Gold Funerary Mask (burial, T-F),
// Archaeological Brush, and Iron Wall/Stake/Standing Torch Holders (buildTorchHolderMesh).
// Zero Math.random, zero wall clock, zero external URLs; staging in code, stand-in (userData.standin = true) on every mesh.

import * as THREE from 'three';
import { hashInts, hashString, smoothNoise } from '../core/random';
import { loadSection, sectionLoadRetry } from '../core/sectionLoadRetry';
import type { ToolId } from '../walk/state-table';
import {
  countGeometryTriangles,
  mergeGeometries,
  perturbVerticesSeeded,
  transformGeometry,
} from './geometry';
import { HandsMaterialLibrary } from './textures';
import { handsShaderWarmupSlicer } from './shaderWarmupSlice';
import { loadMpfbHandModel, type HandMapDetail, type LoadedMpfbHand } from './loader';
import { getSharedFlameMaps } from './flameMaps';
import { ensureHeroToolUpgradedInBrowser, registerMaskPreloadTarget } from './heroLoader';
import { setHeldMetalNightBlend } from './nearLightKnee';
import {
  computeHandWallTuck,
  computeTorchOutdoorDaylightFactor,
  computeTorchWallLightFactor,
  enforceHandPairSeparation,
  syncDynamicStoneObstacles,
} from './wallClearance';

export const DEFAULT_HANDS_SEED = 20261202;

export interface HandsBuildOptions {
  seed?: number;
  materials?: HandsMaterialLibrary;
  textureSize?: number;
  /** When true, defer browser MPFB GLB/texture fetches until `startMpfbLoad()` is called. */
  deferMpfbLoad?: boolean;
  /** Hand skin map detail tier: 'playable' uses compact maps (<=3.5 MB folder), 'film' keeps full 2048px maps. */
  handMapDetail?: HandMapDetail;
}

export type HandSide = 'left' | 'right';
export type HandGripPose = 'relaxed' | 'torch' | 'prybar' | 'disc' | 'key' | 'mask' | 'brush';
export type TorchHolderVariant = 'wall' | 'stake' | 'standing';

export interface TorchHolderOptions extends HandsBuildOptions {
  variant?: TorchHolderVariant;
}

export interface ExplorerHandOptions extends HandsBuildOptions {
  side: HandSide;
  initialPose?: HandGripPose;
}

export interface AssetMetrics {
  triangles: number;
  drawCalls: number;
  meshCount: number;
  standinCount: number;
  textureCount: number;
  textureBytes: number;
  bbox: {
    min: [number, number, number];
    max: [number, number, number];
    size: [number, number, number];
    isFinite: boolean;
  };
}

export interface BaseBuiltAsset {
  root: THREE.Group;
  materials: HandsMaterialLibrary;
  ownsMaterials: boolean;
  dispose: () => void;
}

export interface TorchAsset extends BaseBuiltAsset {
  flameGroup: THREE.Group;
  emberMesh: THREE.Mesh;
  light: THREE.PointLight;
  flameTipAnchor: THREE.Object3D;
  update: (timeSeconds: number, lit?: boolean) => void;
}

export interface PryBarAsset extends BaseBuiltAsset {
  gripAnchor: THREE.Object3D;
}

export interface SunDiscAsset extends BaseBuiltAsset {
  diameterM: number;
}

export interface KeyAsset extends BaseBuiltAsset {
  lengthM: number;
}

export interface GoldMaskAsset extends BaseBuiltAsset {
  heightM: number;
}

export interface BrushAsset extends BaseBuiltAsset {}

export interface TorchHolderAsset extends BaseBuiltAsset {
  variant: TorchHolderVariant;
  socketAnchor: THREE.Object3D;
}

export interface FingerJointRig {
  base: THREE.Group;
  mid: THREE.Group;
}

export interface ExplorerHandAsset extends BaseBuiltAsset {
  side: HandSide;
  forearm: THREE.Group;
  palm: THREE.Group;
  toolMount: THREE.Group;
  fingers: {
    thumb: FingerJointRig;
    index: FingerJointRig;
    middle: FingerJointRig;
    ring: FingerJointRig;
    pinky: FingerJointRig;
  };
  setGrip: (pose: HandGripPose) => void;
  readonly grip: HandGripPose;
  readonly mpfbReady?: Promise<void>;
  readonly startMpfbLoad?: () => Promise<void>;
  readonly setDetail?: (detail: HandMapDetail) => Promise<void>;
}

export interface ExplorerHandsPair {
  root: THREE.Group;
  left: ExplorerHandAsset;
  right: ExplorerHandAsset;
  materials: HandsMaterialLibrary;
  ownsMaterials: boolean;
  readonly handsReady?: Promise<void>;
  readonly startMpfbLoad?: () => Promise<void>;
  readonly setDetail?: (detail: HandMapDetail) => Promise<void>;
  dispose: () => void;
}

export interface HandsRigAsset {
  root: THREE.Group;
  hands: ExplorerHandsPair;
  torch: TorchAsset;
  prybar: PryBarAsset;
  disc: SunDiscAsset;
  key: KeyAsset;
  mask: GoldMaskAsset;
  brush: BrushAsset;
  torchHolder: TorchHolderAsset;
  materials: HandsMaterialLibrary;
  dispose: () => void;
}

function resolveMaterials(opts?: HandsBuildOptions): {
  seed: number;
  materials: HandsMaterialLibrary;
  ownsMaterials: boolean;
} {
  const seed = (opts?.seed ?? DEFAULT_HANDS_SEED) >>> 0;
  if (opts?.materials) {
    return { seed, materials: opts.materials, ownsMaterials: false };
  }
  return {
    seed,
    materials: new HandsMaterialLibrary(seed, opts?.textureSize ?? 128),
    ownsMaterials: true,
  };
}

function markBuilt(root: THREE.Object3D, partId: string, extra?: Record<string, unknown>): void {
  root.traverse((obj) => {
    obj.userData = {
      ...obj.userData,
      isStandIn: true,
      standin: true,
      unit: 'hands',
      partId,
      ...extra,
    };
    if (obj instanceof THREE.Mesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });
}

/**
 * In live play (sectionLoadRetry set), hide code-made stand-in meshes until the made GLB
 * replaces/swaps them, never touching any THREE.Light (Rulings 538pa / 538rl 7 / 538ro B).
 */
function hideStandInMeshesForLivePlay(root: THREE.Object3D): void {
  if (sectionLoadRetry() === null) return;
  root.traverse((obj) => {
    if ((obj as THREE.Light).isLight) return;
    if ((obj as THREE.Mesh).isMesh || (obj as THREE.Sprite).isSprite || (obj as THREE.Points).isPoints) {
      if (obj.userData?.isStandIn === true || obj.userData?.standin === true) {
        delete obj.userData.__crateGateHidden;
        obj.userData.__heroRetryHidden = true;
        obj.visible = false;
      }
    }
  });
}

function disposeRootGeometries(root: THREE.Object3D): void {
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry.dispose();
    }
  });
}

// ---------------------------------------------------------------------------
// 1. T-A Pitch Torch (buildPitchTorch)
// ---------------------------------------------------------------------------

export function buildPitchTorch(options?: HandsBuildOptions): TorchAsset {
  const { seed, materials, ownsMaterials } = resolveMaterials(options);
  const root = new THREE.Group();
  root.name = 'tool_torch_TA';

  // Carved dark wood shaft (~0.52 m total height, grip centered around y = 0)
  const shaftGeo = new THREE.CylinderGeometry(0.022, 0.017, 0.38, 14, 6);
  transformGeometry(shaftGeo, [0, 0.02, 0]);
  perturbVerticesSeeded(shaftGeo, seed, hashString('torch.shaft'), 0.0014);
  const shaftMesh = new THREE.Mesh(shaftGeo, materials.charredWood);
  shaftMesh.name = 'torch_wood_shaft';
  root.add(shaftMesh);

  // Stitched brown leather grip wrap + cord lashings + lanyard loop
  const leatherParts: THREE.BufferGeometry[] = [];
  const gripSleeve = new THREE.CylinderGeometry(0.0215, 0.0195, 0.145, 14, 3);
  transformGeometry(gripSleeve, [0, -0.055, 0]);
  leatherParts.push(gripSleeve);
  // Leather lanyard loop hanging from butt ring
  const lanyard = new THREE.TorusGeometry(0.022, 0.0032, 6, 14);
  transformGeometry(lanyard, [0, -0.205, 0.012], [Math.PI * 0.35, 0, 0]);
  leatherParts.push(lanyard);
  const leatherMesh = new THREE.Mesh(mergeGeometries(leatherParts), materials.leather);
  leatherMesh.name = 'torch_leather_grip';
  root.add(leatherMesh);

  // Aged brass head collar, butt ferrule, and lanyard ring (matching T-A)
  const brassParts: THREE.BufferGeometry[] = [];
  const headFerrule = new THREE.CylinderGeometry(0.029, 0.023, 0.048, 16);
  transformGeometry(headFerrule, [0, 0.215, 0]);
  brassParts.push(headFerrule);
  const headLip = new THREE.TorusGeometry(0.029, 0.0035, 6, 16);
  transformGeometry(headLip, [0, 0.238, 0], [Math.PI / 2, 0, 0]);
  brassParts.push(headLip);
  const buttCollar = new THREE.CylinderGeometry(0.0205, 0.019, 0.018, 14);
  transformGeometry(buttCollar, [0, -0.132, 0]);
  brassParts.push(buttCollar);
  const buttRing = new THREE.TorusGeometry(0.012, 0.0024, 6, 12);
  transformGeometry(buttRing, [0, -0.178, 0], [0, Math.PI / 2, 0]);
  brassParts.push(buttRing);
  const brassMesh = new THREE.Mesh(mergeGeometries(brassParts), materials.agedBrass);
  brassMesh.name = 'torch_brass_collars';
  root.add(brassMesh);

  // Oil-soaked wrapped linen/burlap head bulging slightly inside iron cage
  const linenGeo = new THREE.CylinderGeometry(0.053, 0.036, 0.135, 16, 5);
  transformGeometry(linenGeo, [0, 0.308, 0]);
  perturbVerticesSeeded(linenGeo, seed, hashString('torch.linen'), 0.0032);
  const linenMesh = new THREE.Mesh(linenGeo, materials.oilLinen);
  linenMesh.name = 'torch_oil_linen_head';
  root.add(linenMesh);

  // Blackened iron collar + riveted iron cage basket (6 vertical straps + 3 bands + rivets)
  const ironParts: THREE.BufferGeometry[] = [];
  const bandRadii: [number, number][] = [
    [0.246, 0.036],
    [0.305, 0.049],
    [0.365, 0.057],
  ];
  for (const [y, r] of bandRadii) {
    const band = new THREE.CylinderGeometry(r + 0.003, r + 0.002, 0.013, 18, 1, true);
    transformGeometry(band, [0, y, 0]);
    ironParts.push(band);
    const rim = new THREE.TorusGeometry(r + 0.003, 0.003, 6, 18);
    transformGeometry(rim, [0, y, 0], [Math.PI / 2, 0, 0]);
    ironParts.push(rim);
  }
  const strapCount = 6;
  for (let i = 0; i < strapCount; i++) {
    const a = (i / strapCount) * Math.PI * 2;
    const strap = new THREE.BoxGeometry(0.008, 0.135, 0.004);
    transformGeometry(strap, [0, 0, 0.048], [-0.14, 0, 0]);
    transformGeometry(strap, [0, 0.306, 0], [0, a, 0]);
    ironParts.push(strap);

    // Rivets at mid and top bands
    for (const [ry, rr] of bandRadii) {
      const rivet = new THREE.SphereGeometry(0.0032, 6, 5);
      transformGeometry(rivet, [Math.sin(a) * (rr + 0.0045), ry, Math.cos(a) * (rr + 0.0045)]);
      ironParts.push(rivet);
    }
  }
  const ironMesh = new THREE.Mesh(mergeGeometries(ironParts), materials.forgedIron);
  ironMesh.name = 'torch_iron_cage';
  root.add(ironMesh);

  handsShaderWarmupSlicer.registerMeshes(root, [
    shaftMesh,
    leatherMesh,
    brassMesh,
    linenMesh,
    ironMesh,
  ]);

  // No flat glowing lid or white disc (DS T1 has an open charred cloth hollow with flame rising directly from the cloth)
  const emberGeo = new THREE.SphereGeometry(0.014, 8, 6);
  const emberMesh = new THREE.Mesh(emberGeo, materials.emberGlow);
  emberMesh.name = 'torch_ember_bed';
  emberMesh.position.set(0, 0.252, 0);
  emberMesh.visible = false;
  root.add(emberMesh);

  // Helper to curve subdivided flame/smoke ribbons into organic wind-curled 3D tongues (never flat boards)
  const makeCurvedRibbon = (
    w: number,
    h: number,
    segX: number,
    segY: number,
    curlX: number,
    curlZ: number,
    cupDepth: number,
    yBase: number,
    rotY: number,
  ): THREE.BufferGeometry => {
    const g = new THREE.PlaneGeometry(w, h, segX, segY);
    const pos = g.attributes.position as THREE.BufferAttribute;
    for (let vi = 0; vi < pos.count; vi++) {
      const px = pos.getX(vi);
      const py = pos.getY(vi);
      const t = (py + h * 0.5) / h; // 0 at base, 1 at tip
      const u = px / (w * 0.5); // -1..1 across width
      const sCurve = Math.sin(t * Math.PI * 1.15) * 0.45 + t * t * 0.85;
      const nx = px + curlX * sCurve;
      const nz = cupDepth * (1 - u * u) * Math.sin(t * Math.PI) + curlZ * sCurve;
      pos.setXYZ(vi, nx, py + h * 0.5 + yBase, nz);
    }
    g.computeVertexNormals();
    transformGeometry(g, [0, 0, 0], [0, rotY, 0]);
    return g;
  };

  // Coherent one-sided lean applied after ribbon rotation so all crossed ribbons + smoke lean together (T-A)
  const applyCoherentLean = (g: THREE.BufferGeometry, leanX: number, leanZ: number, yRef: number, hSpan: number): THREE.BufferGeometry => {
    const pos = g.attributes.position as THREE.BufferAttribute;
    for (let vi = 0; vi < pos.count; vi++) {
      const y = pos.getY(vi);
      const t = Math.max(0, Math.min(1.4, (y - yRef) / Math.max(0.01, hSpan)));
      const bend = Math.pow(t, 1.35);
      pos.setX(vi, pos.getX(vi) + leanX * bend);
      pos.setZ(vi, pos.getZ(vi) + leanZ * bend);
    }
    pos.needsUpdate = true;
    return g;
  };

  // Cohesive volumetric turbulent flame seated on the longer drum head + curling grey smoke (R29 Item 1 matching T-A: NO ribbons, NO blob)
  const flameGroup = new THREE.Group();
  flameGroup.name = 'torch_flame_group';
  flameGroup.position.set(0, 0.272, 0);

  /** Builds one smooth organic leaning flame envelope with phase & normalized height in uv. */
  const createFlameEnvelope = (
    radius: number,
    height: number,
    leanX: number,
    leanZ: number,
    phase: number,
    twist: number,
    radialSegs = 28,
    heightSegs = 28,
    baseWrap = 0.72,
  ): THREE.BufferGeometry => {
    const geo = new THREE.CylinderGeometry(0.0005, 0.0005, height, radialSegs, heightSegs, true);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const uv = geo.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const h = Math.max(0, Math.min(1, (pos.getY(i) + height * 0.5) / height));
      const ang = Math.atan2(pos.getZ(i), pos.getX(i));
      // Full rounded foot hugging the burning cloth lip, tapering organically into one tall leaning turbulent tongue
      const footWrap = baseWrap + (1.0 - baseWrap) * Math.pow(Math.min(1, h / 0.18), 0.65);
      const belly = Math.pow(Math.sin(Math.pow(Math.max(0.02, h), 0.64) * Math.PI), 0.72);
      const tipTaper = Math.pow(1.0 - h, 1.05);
      const organicFlute =
        1.0 +
        0.16 * Math.cos(ang * 2.0 + h * 3.8 + phase) * Math.sin(h * Math.PI) +
        0.11 * Math.sin(ang * 3.0 - h * 5.2 + phase * 1.4) * Math.pow(h, 0.45);
      const r = Math.max(0.0004, radius * footWrap * (0.24 + 0.88 * belly) * (0.14 + 0.92 * tipTaper) * organicFlute);
      const aTwist = ang + twist * h * h;
      const swayX = leanX * Math.pow(h, 1.32) + 0.011 * Math.sin(h * 5.4 + phase) * Math.pow(h, 0.85);
      const swayZ = leanZ * Math.pow(h, 1.32) + 0.007 * Math.cos(h * 4.8 + phase * 0.9) * Math.pow(h, 0.85);
      pos.setXYZ(
        i,
        r * Math.cos(aTwist) + swayX,
        h * height - 0.010,
        r * Math.sin(aTwist) + swayZ,
      );
      uv.setXY(i, phase, h);
    }
    uv.needsUpdate = true;
    geo.computeVertexNormals();
    return geo;
  };

  // Q3 Trial 3 + 26 + 59: Tall, slender multi-tongued translucent licking flames seated inside the upper cage with low tongues lapping behind the upper bars (DS T1)
  const primaryTongue = createFlameEnvelope(0.036, 0.315, -0.048, 0.006, 0.0, 1.35, 26, 26, 0.72);
  primaryTongue.translate(0, -0.014, 0);
  const leftTongue = createFlameEnvelope(0.023, 0.232, -0.072, 0.012, 2.1, -1.55, 20, 20, 0.64);
  leftTongue.translate(-0.014, -0.018, 0.006);
  const rightTongue = createFlameEnvelope(0.022, 0.215, -0.014, -0.010, 4.3, 1.65, 20, 20, 0.62);
  rightTongue.translate(0.014, -0.020, -0.005);
  const cageLapLeft = createFlameEnvelope(0.016, 0.104, -0.022, 0.004, 1.2, -0.95, 16, 16, 0.72);
  cageLapLeft.translate(-0.023, -0.026, 0.024);
  const cageLapRight = createFlameEnvelope(0.016, 0.102, 0.014, 0.004, 3.4, 1.05, 16, 16, 0.72);
  cageLapRight.translate(0.022, -0.026, 0.024);
  const cageLapFront = createFlameEnvelope(0.018, 0.088, -0.008, 0.006, 5.1, 0.65, 16, 16, 0.74);
  cageLapFront.translate(-0.001, -0.022, 0.026);
  const outerFlameGeo = mergeGeometries([primaryTongue, leftTongue, rightTongue, cageLapLeft, cageLapRight, cageLapFront]);

  const FLAME_VERT = /* glsl */ `
    uniform float uTimeS;
    uniform float uHeightScale;
    varying float vH;
    varying float vPhase;
    varying vec3 vNormalV;
    varying vec3 vViewPos;
    varying vec3 vLocalPos;
    void main() {
      float aPhase = uv.x;
      float aHeight = uv.y;
      vH = aHeight;
      vPhase = aPhase;
      vec3 p = position;
      p.y *= uHeightScale;
      float lick = pow(max(aHeight, 0.0), 1.30);
      float spd = 5.4 + fract(aPhase * 0.43) * 3.2;
      float w1 = sin(aHeight * 6.8 - uTimeS * spd + aPhase * 1.7);
      float w2 = cos(aHeight * 11.2 - uTimeS * (spd * 1.38) + aPhase * 2.3);
      p.x += (w1 * 0.0085 + w2 * 0.0038) * lick;
      p.z += (w2 * 0.0065 - w1 * 0.0032) * lick;
      p.y += sin(uTimeS * (spd * 1.10) + aPhase * 2.1) * 0.004 * lick;
      vLocalPos = p;
      vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
      vViewPos = -mvPos.xyz;
      vNormalV = normalize(normalMatrix * normal);
      gl_Position = projectionMatrix * mvPos;
    }
  `;

  const flameMaps = getSharedFlameMaps();

  const FLAME_FRAG = /* glsl */ `
    uniform float uTimeS;
    uniform sampler2D uFlameMap;
    uniform sampler2D uGlowMap;
    uniform sampler2D uSmokeMap;
    uniform vec3 uColBase;
    uniform vec3 uColMid;
    uniform vec3 uColTip;
    uniform float uStrength;
    uniform float uCoreMode;
    varying float vH;
    varying float vPhase;
    varying vec3 vNormalV;
    varying vec3 vViewPos;
    varying vec3 vLocalPos;

    void main() {
      vec3 N = normalize(vNormalV);
      vec3 V = normalize(vViewPos);
      float ndotv = abs(dot(N, V));
      if (ndotv <= 0.34) discard;

      // View-aligned horizontal coordinate across the 3D tongue silhouette (-1..+1 -> 0..1)
      vec3 rightV = normalize(cross(vec3(0.0, 1.0, 0.0), V));
      float side = clamp(dot(N, rightV), -1.0, 1.0);

      // Non-looping animated sway and upward drift driving Blender-rendered flame_tongue.png, flame_glow.png, flame_smoke.png
      float tSpd = 1.65 + fract(vPhase * 0.37) * 0.55;
      float sway1 = sin(vH * 5.2 - uTimeS * tSpd * 2.1 + vPhase * 1.9) * (0.045 + 0.075 * vH);
      float sway2 = cos(vH * 8.4 - uTimeS * tSpd * 3.1 + vPhase * 3.3) * (0.025 + 0.045 * vH);

      float u1 = clamp(0.5 + side * mix(0.42, 0.34, uCoreMode) + sway1, 0.02, 0.98);
      float v1 = clamp(vH * 0.92 + 0.04 - fract(uTimeS * 0.32 + vPhase * 0.19) * 0.06, 0.02, 0.98);
      vec4 texA = texture2D(uFlameMap, vec2(u1, v1));

      float u2 = clamp(0.5 - side * mix(0.36, 0.30, uCoreMode) + sway2, 0.02, 0.98);
      float v2 = clamp(vH * 0.86 + 0.06 + sin(uTimeS * 2.3 + vPhase * 2.7) * 0.035, 0.02, 0.98);
      vec4 texB = texture2D(uFlameMap, vec2(u2, v2));

      // Organic wispy edge breakup sampled directly from Blender-rendered flame_smoke.png
      float su1 = clamp(0.5 + side * 0.44 + sin(vH * 7.5 - uTimeS * 2.6 + vPhase * 1.3) * 0.11, 0.04, 0.96);
      float sv1 = clamp(fract(vH * 0.85 - uTimeS * 0.42 + vPhase * 0.27) * 0.72 + 0.14, 0.04, 0.96);
      float su2 = clamp(0.5 - side * 0.40 + cos(vH * 9.3 - uTimeS * 3.4 + vPhase * 2.9) * 0.10, 0.04, 0.96);
      float sv2 = clamp(fract(vH * 1.05 - uTimeS * 0.58 + vPhase * 0.61) * 0.72 + 0.14, 0.04, 0.96);
      float wispA = texture2D(uSmokeMap, vec2(su1, sv1)).a;
      float wispB = texture2D(uSmokeMap, vec2(su2, sv2)).a;
      float wispTex = clamp((wispA * 0.60 + wispB * 0.55) * 1.75, 0.0, 1.0);

      vec2 glowUv = clamp(vec2(0.5 + side * 0.44, 0.32 + vH * 0.46), 0.02, 0.98);
      vec4 glowTex = texture2D(uGlowMap, glowUv);

      vec3 mapCol = mix(texA.rgb, texB.rgb, 0.40) + glowTex.rgb * mix(0.22, 0.45, uCoreMode);
      float mapAlpha = clamp(texA.a * 0.68 + texB.a * 0.36 + glowTex.a * 0.18, 0.0, 1.0);

      // Ragged Fresnel silhouette erosion driven by Blender wisps so no smooth 3D tube edges show
      float edgeErode = smoothstep(
        0.36 + (1.0 - wispTex) * mix(0.50, 0.32, uCoreMode) * (0.35 + 0.65 * vH),
        0.95,
        ndotv
      );
      float fresnelSoft = pow(edgeErode, mix(1.75, 1.70, uCoreMode));

      float tornH = vH + (wispTex - 0.45) * (0.40 + 0.36 * vH);
      float baseFade = smoothstep(0.0, 0.14, vH + (wispTex - 0.45) * 0.10);
      float tipFade = pow(1.0 - smoothstep(mix(0.40, 0.26, uCoreMode), mix(0.92, 0.76, uCoreMode), tornH), mix(1.22, 1.55, uCoreMode));
      float wispBreak = smoothstep(0.14 + 0.30 * vH, 0.76, wispTex + (1.0 - vH) * 0.28);
      float alpha = mapAlpha * fresnelSoft * baseFade * tipFade * mix(0.24 + 0.76 * wispBreak, 0.44 + 0.56 * wispBreak, uCoreMode);
      if (alpha < 0.004) discard;

      // Rich fiery thermal ramp: warm incandescent heart -> saturated amber-orange -> deep ember-red wispy tips
      float thermal = clamp(vH * 1.12 + (1.0 - fresnelSoft) * 0.54 + (1.0 - wispTex) * 0.28 - mapAlpha * 0.20, 0.0, 1.0);
      vec3 tint = mix(uColBase, uColMid, smoothstep(0.10, 0.45, thermal));
      tint = mix(tint, uColTip, smoothstep(0.40, 0.84, thermal));
      float mapLum = clamp(dot(mapCol, vec3(0.45, 0.40, 0.15)), 0.22, 1.35);
      vec3 col = mix(mapCol * tint, tint * mapLum, mix(0.66, 0.42, uCoreMode));
      gl_FragColor = vec4(col * alpha * uStrength, alpha);
    }
  `;

  const outerFlameShaderMat = new THREE.ShaderMaterial({
    name: 'torch_flame_outer_shader',
    vertexShader: FLAME_VERT,
    fragmentShader: FLAME_FRAG,
    uniforms: {
      uTimeS: { value: 0 },
      uHeightScale: { value: 0.92 },
      uFlameMap: { value: flameMaps.tongue },
      uGlowMap: { value: flameMaps.glow },
      uSmokeMap: { value: flameMaps.smoke },
      uColBase: { value: new THREE.Color('#ffda6a') },
      uColMid: { value: new THREE.Color('#ff640c') },
      uColTip: { value: new THREE.Color('#c42402') },
      uStrength: { value: 1.98 },
      uCoreMode: { value: 0.0 },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.FrontSide,
  });

  const outerFlameMesh = new THREE.Mesh(outerFlameGeo, outerFlameShaderMat);
  outerFlameMesh.name = 'torch_flame_outer';
  outerFlameMesh.castShadow = false;
  outerFlameMesh.receiveShadow = false;
  flameGroup.add(outerFlameMesh);

  // Tall slender incandescent yellow-white heart nested inside the primary licking spine
  const coreFlameGeo = createFlameEnvelope(0.022, 0.205, -0.036, 0.005, 0.4, 0.85, 22, 22, 0.66);

  const coreFlameShaderMat = new THREE.ShaderMaterial({
    name: 'torch_flame_core_shader',
    vertexShader: FLAME_VERT,
    fragmentShader: FLAME_FRAG,
    uniforms: {
      uTimeS: { value: 0 },
      uHeightScale: { value: 0.82 },
      uFlameMap: { value: flameMaps.tongue },
      uGlowMap: { value: flameMaps.glow },
      uSmokeMap: { value: flameMaps.smoke },
      uColBase: { value: new THREE.Color('#fff8d4') },
      uColMid: { value: new THREE.Color('#ffaa24') },
      uColTip: { value: new THREE.Color('#e04806') },
      uStrength: { value: 2.65 },
      uCoreMode: { value: 1.0 },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.FrontSide,
  });

  const coreFlameMesh = new THREE.Mesh(coreFlameGeo, coreFlameShaderMat);
  coreFlameMesh.name = 'torch_flame_core';
  coreFlameMesh.position.y = -0.008;
  coreFlameMesh.castShadow = false;
  coreFlameMesh.receiveShadow = false;
  flameGroup.add(coreFlameMesh);

  // Delicate translucent curling silver-grey smoke wisps rising above the leaning flame tip (driven by Blender-rendered flame_smoke.png)
  const smokeTongues = [
    createFlameEnvelope(0.046, 0.255, -0.032, 0.008, 0.7, 2.05, 22, 24, 0.52),
    createFlameEnvelope(0.036, 0.230, 0.018, -0.006, 2.9, -2.15, 20, 22, 0.48),
  ];
  for (const sg of smokeTongues) sg.translate(0, 0.088, 0);
  const smokeGeo = mergeGeometries(smokeTongues);
  const smokeShaderMat = new THREE.ShaderMaterial({
    name: 'torch_smoke_plume_shader',
    vertexShader: FLAME_VERT,
    fragmentShader: /* glsl */ `
      uniform float uTimeS;
      uniform sampler2D uSmokeMap;
      uniform sampler2D uGlowMap;
      varying float vH;
      varying float vPhase;
      varying vec3 vNormalV;
      varying vec3 vViewPos;
      varying vec3 vLocalPos;

      void main() {
        if (vH <= 0.04 || vH >= 0.88) discard;
        vec3 N = normalize(vNormalV);
        vec3 V = normalize(vViewPos);
        float ndotv = abs(dot(N, V));
        if (ndotv <= 0.22) discard;
        float edge = smoothstep(0.22, 0.90, ndotv);
        edge *= edge;

        vec3 rightV = normalize(cross(vec3(0.0, 1.0, 0.0), V));
        float side = clamp(dot(N, rightV), -1.0, 1.0);
        float swirl1 = sin(vH * 4.5 - uTimeS * 1.15 + vPhase * 1.9) * 0.08;
        float swirl2 = cos(vH * 6.2 - uTimeS * 1.55 + vPhase * 2.8) * 0.06;

        float u1 = clamp(0.5 + side * 0.42 + swirl1, 0.02, 0.98);
        float v1 = clamp(vH * 0.78 + 0.11 - fract(uTimeS * 0.18 + vPhase * 0.23) * 0.14, 0.02, 0.98);
        vec4 sA = texture2D(uSmokeMap, vec2(u1, v1));

        float u2 = clamp(0.5 - side * 0.38 + swirl2, 0.02, 0.98);
        float v2 = clamp(vH * 0.74 + 0.14 - fract(uTimeS * 0.18 + vPhase * 0.23 + 0.5) * 0.14, 0.02, 0.98);
        vec4 sB = texture2D(uSmokeMap, vec2(u2, v2));

        vec4 underGlow = texture2D(uGlowMap, clamp(vec2(0.5 + side * 0.35, 0.25 + vH * 0.5), 0.02, 0.98));

        float fade = smoothstep(0.04, 0.20, vH) * (1.0 - smoothstep(0.32, 0.88, vH));
        float wisp = sA.a * 0.62 + sB.a * 0.48;
        float a = edge * wisp * fade * 0.22;
        if (a < 0.003) discard;

        float warmUnder = (1.0 - smoothstep(0.02, 0.42, vH)) * underGlow.a;
        vec3 smokeCol = mix(sA.rgb, sB.rgb, 0.45) * 1.15;
        vec3 col = mix(smokeCol, underGlow.rgb * vec3(1.15, 0.62, 0.22), warmUnder * 0.75);
        gl_FragColor = vec4(col, a);
      }
    `,
    uniforms: {
      uTimeS: { value: 0 },
      uHeightScale: { value: 1.14 },
      uSmokeMap: { value: flameMaps.smoke },
      uGlowMap: { value: flameMaps.glow },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
    side: THREE.DoubleSide,
  });
  const smokePlumeMesh = new THREE.Mesh(smokeGeo, smokeShaderMat);
  smokePlumeMesh.name = 'torch_smoke_plume';
  smokePlumeMesh.castShadow = false;
  smokePlumeMesh.receiveShadow = false;
  flameGroup.add(smokePlumeMesh);

  // Few (8) small, soft glowing orange sparks STRICTLY ABOVE the leaning flame tip (mapped with flame_glow.png),
  // batched into one InstancedMesh draw (saves 7 mono / 14 stereo draw calls with identical additive RGB contribution).
  const SPARK_COUNT = 8;
  const SPARK_BASE_RADIUS = 0.0025;
  const spGeoRaw = new THREE.SphereGeometry(SPARK_BASE_RADIUS, 6, 5);
  const spGeo = mergeGeometries([spGeoRaw]);
  spGeoRaw.dispose();
  const spMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    map: flameMaps.glow,
    transparent: true,
    opacity: 0.98,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const sparksMesh = new THREE.InstancedMesh(spGeo, spMat, SPARK_COUNT);
  sparksMesh.name = 'torch_sparks';
  sparksMesh.castShadow = false;
  sparksMesh.receiveShadow = false;
  const sparkSalt = hashInts(seed >>> 0, hashString('torch.sparks.r3'));
  const sparkDummy = new THREE.Object3D();
  const sparkColor = new THREE.Color();
  for (let i = 0; i < SPARK_COUNT; i++) {
    const u1 = ((hashInts(sparkSalt, i * 3 + 1) & 0xffff) / 0xffff);
    const u2 = ((hashInts(sparkSalt, i * 3 + 2) & 0xffff) / 0xffff);
    const u3 = (i + 0.35) / SPARK_COUNT;
    const ang = u1 * Math.PI * 2;
    const rad = 0.008 + u2 * 0.024;
    const sy = 0.115 + u3 * 0.115;
    const fade = Math.max(0.22, 1 - u3 * 0.78);
    const sz = (0.0024 + (i % 2) * 0.0007) * (0.60 + 0.40 * fade);
    const rel = sz / SPARK_BASE_RADIUS;
    sparkDummy.position.set(-0.022 - 0.022 * u3 + Math.cos(ang) * rad, sy, 0.005 + Math.sin(ang) * rad);
    sparkDummy.scale.set(rel, rel * 1.55, rel);
    sparkDummy.updateMatrix();
    sparksMesh.setMatrixAt(i, sparkDummy.matrix);
    // AdditiveBlending (GL_SRC_ALPHA, GL_ONE) adds (color * map.rgb) * (opacity * map.a).
    // Fold per-spark opacity factor `fade` into instanceColor so 1 shared opacity (0.98) matches 8 separate materials bit-for-bit.
    sparkColor.setRGB(6.0 * fade * fade, 2.4 * fade * fade * fade, 0.30 * fade * fade);
    sparksMesh.setColorAt(i, sparkColor);
  }
  sparksMesh.instanceMatrix.needsUpdate = true;
  if (sparksMesh.instanceColor) sparksMesh.instanceColor.needsUpdate = true;
  sparksMesh.computeBoundingSphere();
  sparksMesh.computeBoundingBox();
  flameGroup.add(sparksMesh);

  root.add(flameGroup);

  const flameTipAnchor = new THREE.Object3D();
  flameTipAnchor.name = 'torch_flame_tip';
  flameTipAnchor.position.set(0, 0.305, 0);
  root.add(flameTipAnchor);

  // Carried PointLight helper: walker's own light in the dark hall (warms hands, tools, floor ahead & nearest statues)
  const light = new THREE.PointLight('#ffae54', 10.5, 16.0, 1.65);
  light.name = 'torch_carried_light';
  light.position.set(0, 0.305, 0);
  light.castShadow = false;
  let wallBaseIntensity = light.intensity;
  let wallLastWrittenIntensity = Number.NaN;
  let cachedSunLight: THREE.DirectionalLight | null | undefined = undefined;
  let cachedSunScene: THREE.Object3D | null = null;
  const resolveSceneSunIntensity = (obj: THREE.Object3D): number => {
    let top: THREE.Object3D = obj;
    while (top.parent) top = top.parent;
    if (top !== cachedSunScene) {
      cachedSunScene = top;
      cachedSunLight = null;
      top.traverse((child) => {
        if (!cachedSunLight && child instanceof THREE.DirectionalLight) {
          cachedSunLight = child;
        }
      });
    }
    if (!cachedSunLight || !cachedSunLight.visible) return 0;
    return cachedSunLight.intensity;
  };
  const origLightUpdateMatrixWorld = light.updateMatrixWorld.bind(light);
  light.updateMatrixWorld = function updateTorchLightWithWallSoftening(force?: boolean): void {
    origLightUpdateMatrixWorld(force);
    const cur = this.intensity;
    if (!Number.isFinite(wallLastWrittenIntensity) || Math.abs(cur - wallLastWrittenIntensity) > 1e-6) {
      wallBaseIntensity = cur;
    }
    if (wallBaseIntensity <= 0) {
      wallLastWrittenIntensity = 0;
      return;
    }
    const e = this.matrixWorld.elements;
    const wallFactor = computeTorchWallLightFactor(e[12], e[13], e[14]);
    const sunIntensity = resolveSceneSunIntensity(this);
    const daylightFactor = computeTorchOutdoorDaylightFactor(e[14], sunIntensity);
    const next = wallBaseIntensity * wallFactor * daylightFactor;
    this.intensity = next;
    wallLastWrittenIntensity = next;
  };
  root.add(light);

  markBuilt(root, 'T-A_torch', { toolId: 'torch' });
  hideStandInMeshesForLivePlay(root);
  light.userData.lightGroup = 'torch';
  outerFlameMesh.castShadow = false;
  coreFlameMesh.castShadow = false;
  smokePlumeMesh.castShadow = false;
  sparksMesh.castShadow = false;

  const flickerStream = hashString('hands.torch.flicker');
  const update = (timeSeconds: number, lit = true): void => {
    flameGroup.visible = lit;
    if (!lit) flameGroup.scale.setScalar(0.001);
    else if (flameGroup.scale.y < 0.01) flameGroup.scale.set(1, 1, 1);
    outerFlameMesh.visible = lit && !outerFlameMesh.userData.__heroRetryHidden;
    coreFlameMesh.visible = lit && !coreFlameMesh.userData.__heroRetryHidden;
    smokePlumeMesh.visible = lit && !smokePlumeMesh.userData.__heroRetryHidden;
    sparksMesh.visible = lit && !sparksMesh.userData.__heroRetryHidden;
    if (!lit) {
      light.intensity = 0;
      materials.emberGlow.emissiveIntensity = 0;
      return;
    }
    const n1 = smoothNoise(seed, flickerStream, 0, timeSeconds * 7.5);
    const n2 = smoothNoise(seed, flickerStream, 1, timeSeconds * 13.0);
    const n3 = smoothNoise(seed, flickerStream, 2, timeSeconds * 5.2);
    const scaleY = 1.0 + n1 * 0.14 + n2 * 0.07;
    const scaleXZ = 1.0 - n1 * 0.06 + n3 * 0.05;
    outerFlameShaderMat.uniforms.uTimeS.value = timeSeconds;
    coreFlameShaderMat.uniforms.uTimeS.value = timeSeconds;
    smokeShaderMat.uniforms.uTimeS.value = timeSeconds;
    flameGroup.scale.set(scaleXZ, scaleY, scaleXZ);
    flameGroup.rotation.set(n2 * 0.06, n3 * 0.14, n3 * 0.06);
    sparksMesh.position.y = ((timeSeconds * 0.14) % 0.065);
    sparksMesh.rotation.y = timeSeconds * 0.85;

    light.intensity = 10.5 + n1 * 1.1 + n2 * 0.45;
    light.position.set(n3 * 0.010, 0.305 + n1 * 0.012, n2 * 0.010);
    materials.emberGlow.emissiveIntensity = 0.0;
  };

  // Initialize deterministic pose at t = 0
  update(0, true);

  return {
    root,
    materials,
    ownsMaterials,
    flameGroup,
    emberMesh,
    light,
    flameTipAnchor,
    update,
    dispose: () => {
      disposeRootGeometries(root);
      if (ownsMaterials) materials.dispose();
    },
  };
}

// ---------------------------------------------------------------------------
// 2. T-B Iron Pry Bar (buildPryBar)
// ---------------------------------------------------------------------------

export function buildPryBar(options?: HandsBuildOptions & { includeBeltLoop?: boolean }): PryBarAsset {
  const { seed, materials, ownsMaterials } = resolveMaterials(options);
  const root = new THREE.Group();
  root.name = 'tool_prybar_TB';

  // Forged octagonal dark hammered iron shaft (~0.50 m long along Y)
  const ironParts: THREE.BufferGeometry[] = [];

  // Main hexagonal/octagonal shaft
  const shaft = new THREE.CylinderGeometry(0.0115, 0.0115, 0.38, 8, 6);
  transformGeometry(shaft, [0, 0.0, 0]);
  ironParts.push(shaft);

  // Curved gooseneck crowbar hook at +Y end
  const hookCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.185, 0),
    new THREE.Vector3(0, 0.235, 0.012),
    new THREE.Vector3(0, 0.268, 0.055),
    new THREE.Vector3(0, 0.245, 0.096),
    new THREE.Vector3(0, 0.205, 0.108),
  ]);
  const hookTube = new THREE.TubeGeometry(hookCurve, 14, 0.0105, 7, false);
  ironParts.push(hookTube);

  // Split crowbar claw prongs at tip of hook
  for (const sx of [-0.0085, 0.0085]) {
    const prong = new THREE.BoxGeometry(0.009, 0.042, 0.006);
    transformGeometry(prong, [sx, 0.188, 0.114], [0.22, 0, sx > 0 ? -0.06 : 0.06]);
    ironParts.push(prong);
  }

  // Opposite flattened beveled chisel/pry end at -Y
  const chiselNeck = new THREE.BoxGeometry(0.022, 0.055, 0.014);
  transformGeometry(chiselNeck, [0, -0.212, -0.005], [0.18, 0, 0]);
  ironParts.push(chiselNeck);

  const ironMerged = mergeGeometries(ironParts);
  perturbVerticesSeeded(ironMerged, seed, hashString('prybar.iron'), 0.0009);
  const ironMesh = new THREE.Mesh(ironMerged, materials.forgedIron);
  ironMesh.name = 'prybar_forged_iron';
  root.add(ironMesh);

  // Bright worn metallic edge highlights along claw tips, gooseneck crest, and chisel bevel
  const edgeParts: THREE.BufferGeometry[] = [];
  for (const sx of [-0.0085, 0.0085]) {
    const clawTip = new THREE.BoxGeometry(0.0082, 0.014, 0.0045);
    transformGeometry(clawTip, [sx, 0.168, 0.118], [0.28, 0, 0]);
    edgeParts.push(clawTip);
  }
  const chiselTip = new THREE.BoxGeometry(0.024, 0.024, 0.0055);
  transformGeometry(chiselTip, [0, -0.244, -0.012], [0.26, 0, 0]);
  edgeParts.push(chiselTip);
  const spineWear = new THREE.BoxGeometry(0.010, 0.055, 0.004);
  transformGeometry(spineWear, [0, 0.252, 0.036], [-0.78, 0, 0]);
  edgeParts.push(spineWear);
  const edgeMesh = new THREE.Mesh(mergeGeometries(edgeParts), materials.wornSteel);
  edgeMesh.name = 'prybar_worn_edges';
  root.add(edgeMesh);

  // Tightly wound dark cord grip wrap around handle center
  const cordGeo = new THREE.CylinderGeometry(0.0155, 0.0155, 0.165, 12, 8);
  transformGeometry(cordGeo, [0, -0.015, 0]);
  perturbVerticesSeeded(cordGeo, seed, hashString('prybar.cord'), 0.0008);
  const cordMesh = new THREE.Mesh(cordGeo, materials.darkCord);
  cordMesh.name = 'prybar_cord_wrap';
  root.add(cordMesh);

  // Optional stitched leather belt loop collar (matches T-B reference sheet)
  let loopMesh: THREE.Mesh | null = null;
  if (options?.includeBeltLoop !== false) {
    const loopParts: THREE.BufferGeometry[] = [];
    const strapRing = new THREE.TorusGeometry(0.019, 0.005, 6, 14);
    transformGeometry(strapRing, [0, 0.115, 0], [Math.PI / 2, 0, 0], [1.1, 1.0, 2.2]);
    loopParts.push(strapRing);
    loopMesh = new THREE.Mesh(mergeGeometries(loopParts), materials.leather);
    loopMesh.name = 'prybar_belt_loop';
    root.add(loopMesh);
  }

  handsShaderWarmupSlicer.registerMeshes(root, [
    ironMesh,
    edgeMesh,
    cordMesh,
    ...(loopMesh ? [loopMesh] : []),
  ]);

  const gripAnchor = new THREE.Object3D();
  gripAnchor.name = 'prybar_grip_anchor';
  gripAnchor.position.set(0, -0.015, 0);
  root.add(gripAnchor);

  markBuilt(root, 'T-B_prybar', { toolId: 'prybar' });
  hideStandInMeshesForLivePlay(root);

  return {
    root,
    materials,
    ownsMaterials,
    gripAnchor,
    dispose: () => {
      disposeRootGeometries(root);
      if (ownsMaterials) materials.dispose();
    },
  };
}

// ---------------------------------------------------------------------------
// 3. T-C Bronze Sun Disc (buildSunDisc)
// ---------------------------------------------------------------------------

export function buildSunDisc(options?: HandsBuildOptions): SunDiscAsset {
  const { seed, materials, ownsMaterials } = resolveMaterials(options);
  const root = new THREE.Group();
  root.name = 'tool_sundisc_TC';

  // SP3: carried in two hands, ~0.30 m diameter, ~0.032 m thick, oriented facing +Z
  const radius = 0.15;
  const thickness = 0.030;

  // Cast verdigris bronze disc body with 8 notched rim blocks
  const bodyParts: THREE.BufferGeometry[] = [];
  const coreDisc = new THREE.CylinderGeometry(radius * 0.94, radius * 0.94, thickness, 32);
  transformGeometry(coreDisc, [0, 0, 0], [Math.PI / 2, 0, 0]);
  bodyParts.push(coreDisc);

  // 8 segmented outer rim arcs leaving 8 clear perimeter notches (matching T-C)
  const notchCount = 8;
  const segSpan = (Math.PI * 2) / notchCount;
  const arcLen = segSpan * 0.84;
  for (let i = 0; i < notchCount; i++) {
    const thetaStart = i * segSpan + segSpan * 0.08;
    const rimArc = new THREE.CylinderGeometry(radius, radius, thickness * 0.96, 5, 1, false, thetaStart, arcLen);
    transformGeometry(rimArc, [0, 0, 0], [Math.PI / 2, 0, 0]);
    bodyParts.push(rimArc);
  }
  const bodyGeo = mergeGeometries(bodyParts);
  perturbVerticesSeeded(bodyGeo, seed, hashString('disc.body'), 0.0008);
  const bodyMesh = new THREE.Mesh(bodyGeo, materials.verdigrisBronze);
  bodyMesh.name = 'sundisc_verdigris_body';
  root.add(bodyMesh);

  // Burnished raised bronze reliefs: central boss, engraved inner ring, outer rim bezel, 16 solar rays (8 straight + 8 wavy)
  const reliefParts: THREE.BufferGeometry[] = [];
  const faceZ = thickness * 0.5;

  for (const sideSign of [1, -1]) {
    // Prominent hemispherical central boss
    const boss = new THREE.SphereGeometry(0.034, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55);
    transformGeometry(boss, [0, 0, sideSign * (faceZ - 0.002)], [sideSign > 0 ? Math.PI / 2 : -Math.PI / 2, 0, 0], [1, 0.72, 1]);
    reliefParts.push(boss);

    // Engraved inner ring around boss
    const innerRing = new THREE.TorusGeometry(0.044, 0.0045, 7, 24);
    transformGeometry(innerRing, [0, 0, sideSign * (faceZ + 0.002)]);
    reliefParts.push(innerRing);

    // Outer raised rim ring
    const outerRing = new THREE.TorusGeometry(radius * 0.92, 0.0042, 6, 32);
    transformGeometry(outerRing, [0, 0, sideSign * (faceZ + 0.001)]);
    reliefParts.push(outerRing);

    // 16 solar rays: alternating straight tapered rays & wavy flamboyant rays
    const rayCount = 16;
    for (let i = 0; i < rayCount; i++) {
      const a = (i / rayCount) * Math.PI * 2;
      const isWavy = i % 2 === 1;
      if (!isWavy) {
        const ray = new THREE.ConeGeometry(0.0068, 0.088, 4);
        transformGeometry(ray, [0, 0.086, sideSign * (faceZ + 0.0025)], [0, 0, 0], [1, 1, 0.45]);
        transformGeometry(ray, [0, 0, 0], [0, 0, a]);
        reliefParts.push(ray);
      } else {
        // Wavy ray composed of 3 angled segments
        for (let seg = 0; seg < 3; seg++) {
          const rMid = 0.056 + seg * 0.026;
          const lateral = (seg % 2 === 0 ? 1 : -1) * 0.0045;
          const tilt = (seg % 2 === 0 ? -0.26 : 0.26);
          const w = 0.009 - seg * 0.0022;
          const segGeo = new THREE.BoxGeometry(w, 0.029, 0.0045);
          transformGeometry(segGeo, [lateral, rMid, sideSign * (faceZ + 0.002)], [0, 0, tilt]);
          transformGeometry(segGeo, [0, 0, 0], [0, 0, a]);
          reliefParts.push(segGeo);
        }
      }
    }
  }
  const reliefMesh = new THREE.Mesh(mergeGeometries(reliefParts), materials.burnishedBronze);
  reliefMesh.name = 'sundisc_burnished_rays';
  root.add(reliefMesh);

  // Perimeter inlaid studs between rays (gold pyramid studs, turquoise cabochons, red carnelian stones)
  const goldStuds: THREE.BufferGeometry[] = [];
  const turqStuds: THREE.BufferGeometry[] = [];
  const carnStuds: THREE.BufferGeometry[] = [];

  for (let i = 0; i < 12; i++) {
    const a = ((i + 0.5) / 12) * Math.PI * 2;
    const sx = Math.cos(a) * (radius * 0.81);
    const sy = Math.sin(a) * (radius * 0.81);
    const stud = new THREE.BoxGeometry(0.011, 0.011, 0.006);
    transformGeometry(stud, [sx, sy, faceZ + 0.0025], [0, 0, a]);
    if (i % 4 === 0) {
      carnStuds.push(stud);
    } else if (i % 4 === 2) {
      turqStuds.push(stud);
    } else {
      goldStuds.push(stud);
    }
  }

  const goldStudMesh = new THREE.Mesh(mergeGeometries(goldStuds), materials.hammeredGold);
  goldStudMesh.name = 'sundisc_gold_studs';
  root.add(goldStudMesh);

  const turqStudMesh = new THREE.Mesh(mergeGeometries(turqStuds), materials.turquoiseInlay);
  turqStudMesh.name = 'sundisc_turquoise_studs';
  root.add(turqStudMesh);

  const carnStudMesh = new THREE.Mesh(mergeGeometries(carnStuds), materials.carnelianInlay);
  carnStudMesh.name = 'sundisc_carnelian_studs';
  root.add(carnStudMesh);

  handsShaderWarmupSlicer.registerMeshes(
    root,
    [bodyMesh, reliefMesh, goldStudMesh, turqStudMesh, carnStudMesh],
    { priority: true },
  );

  markBuilt(root, 'T-C_sundisc', { toolId: 'disc' });
  hideStandInMeshesForLivePlay(root);

  return {
    root,
    materials,
    ownsMaterials,
    diameterM: radius * 2,
    dispose: () => {
      disposeRootGeometries(root);
      if (ownsMaterials) materials.dispose();
    },
  };
}

// ---------------------------------------------------------------------------
// 4. Ancient Bronze Key (buildBronzeKey — keyroom, S07)
// ---------------------------------------------------------------------------

export function buildBronzeKey(options?: HandsBuildOptions): KeyAsset {
  const { seed, materials, ownsMaterials } = resolveMaterials(options);
  const root = new THREE.Group();
  root.name = 'tool_key_S07';

  // ~0.38 m long ancient green-patinated bronze key oriented along Y
  const lengthM = 0.38;
  const bronzeParts: THREE.BufferGeometry[] = [];

  // Solar-ray bow at +Y end
  const bowOuter = new THREE.TorusGeometry(0.044, 0.0075, 8, 22);
  transformGeometry(bowOuter, [0, 0.135, 0]);
  bronzeParts.push(bowOuter);

  const bowInner = new THREE.TorusGeometry(0.022, 0.0055, 7, 16);
  transformGeometry(bowInner, [0, 0.135, 0]);
  bronzeParts.push(bowInner);

  // 12 radial solar rays around the bow ring
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const ray = new THREE.ConeGeometry(0.0055, 0.024, 4);
    transformGeometry(ray, [0, 0.056, 0]);
    transformGeometry(ray, [0, 0.135, 0], [0, 0, a]);
    bronzeParts.push(ray);

    // 4 inner spokes connecting hub to bow ring
    if (i % 3 === 0) {
      const spoke = new THREE.CylinderGeometry(0.0035, 0.0035, 0.024, 6);
      transformGeometry(spoke, [0, 0.032, 0]);
      transformGeometry(spoke, [0, 0.135, 0], [0, 0, a]);
      bronzeParts.push(spoke);
    }
  }

  // Ribbed cylindrical shaft
  const shaft = new THREE.CylinderGeometry(0.0085, 0.0075, 0.255, 10);
  transformGeometry(shaft, [0, -0.035, 0]);
  bronzeParts.push(shaft);

  // Decorative collar rings along shaft
  for (const cy of [0.082, 0.058, -0.065, -0.145]) {
    const collar = new THREE.TorusGeometry(0.0115, 0.0032, 6, 12);
    transformGeometry(collar, [0, cy, 0], [Math.PI / 2, 0, 0]);
    bronzeParts.push(collar);
  }

  // Ancient notched multi-tooth ward bit at -Y end
  const bitSpine = new THREE.BoxGeometry(0.052, 0.012, 0.009);
  transformGeometry(bitSpine, [0.028, -0.138, 0]);
  bronzeParts.push(bitSpine);
  const teeth: [number, number, number][] = [
    [0.016, -0.156, 0.026],
    [0.034, -0.153, 0.020],
    [0.050, -0.158, 0.030],
  ];
  for (const [tx, ty, th] of teeth) {
    const tooth = new THREE.BoxGeometry(0.009, th, 0.008);
    transformGeometry(tooth, [tx, ty, 0]);
    bronzeParts.push(tooth);
  }

  const bronzeGeo = mergeGeometries(bronzeParts);
  perturbVerticesSeeded(bronzeGeo, seed, hashString('key.bronze'), 0.0006);
  const bronzeMesh = new THREE.Mesh(bronzeGeo, materials.verdigrisBronze);
  bronzeMesh.name = 'key_verdigris_bronze';
  root.add(bronzeMesh);

  // Burnished raised bow hub & ward tip highlights
  const burnishParts: THREE.BufferGeometry[] = [];
  const hubBoss = new THREE.SphereGeometry(0.011, 10, 8);
  transformGeometry(hubBoss, [0, 0.135, 0], [0, 0, 0], [1, 1, 0.65]);
  burnishParts.push(hubBoss);
  const bitEdge = new THREE.BoxGeometry(0.046, 0.005, 0.0095);
  transformGeometry(bitEdge, [0.032, -0.172, 0]);
  burnishParts.push(bitEdge);
  const burnishMesh = new THREE.Mesh(mergeGeometries(burnishParts), materials.burnishedBronze);
  burnishMesh.name = 'key_burnished_highlights';
  root.add(burnishMesh);

  markBuilt(root, 'S07_key', { toolId: 'key' });

  return {
    root,
    materials,
    ownsMaterials,
    lengthM,
    dispose: () => {
      disposeRootGeometries(root);
      if (ownsMaterials) materials.dispose();
    },
  };
}

// ---------------------------------------------------------------------------
// 5. Solid Gold Funerary Mask (buildGoldMask — burial, T-F)
// ---------------------------------------------------------------------------

export function buildGoldMask(options?: HandsBuildOptions): GoldMaskAsset {
  const { seed, materials, ownsMaterials } = resolveMaterials(options);
  const root = new THREE.Group();
  root.name = 'tool_mask_TF';

  // ~0.45 m high x ~0.40 m wide solid hammered yellow gold funerary mask (matching T-F)
  const heightM = 0.45;
  const goldParts: THREE.BufferGeometry[] = [];

  // Sculpted royal face oval
  const faceBase = new THREE.SphereGeometry(0.098, 22, 18);
  transformGeometry(faceBase, [0, 0.035, 0.025], [0, 0, 0], [0.92, 1.16, 0.86]);
  goldParts.push(faceBase);

  // Jaw & chin definition
  const chin = new THREE.SphereGeometry(0.036, 12, 10);
  transformGeometry(chin, [0, -0.058, 0.068], [0, 0, 0], [1.05, 0.85, 0.9]);
  goldParts.push(chin);

  // Cheekbones
  for (const sx of [-1, 1]) {
    const cheek = new THREE.SphereGeometry(0.034, 10, 8);
    transformGeometry(cheek, [sx * 0.048, 0.015, 0.072], [0, 0, 0], [1.1, 0.9, 0.72]);
    goldParts.push(cheek);

    // Sculpted ears
    const ear = new THREE.TorusGeometry(0.022, 0.007, 6, 12, Math.PI * 1.4);
    transformGeometry(ear, [sx * 0.092, 0.028, 0.018], [0, sx * 0.45, sx > 0 ? -0.4 : Math.PI + 0.4]);
    goldParts.push(ear);
  }

  // Sculpted nose bridge + tip + nostrils
  const noseBridge = new THREE.BoxGeometry(0.022, 0.052, 0.026);
  transformGeometry(noseBridge, [0, 0.022, 0.096], [-0.22, 0, 0]);
  goldParts.push(noseBridge);
  const noseTip = new THREE.SphereGeometry(0.014, 10, 8);
  transformGeometry(noseTip, [0, -0.002, 0.106], [0, 0, 0], [1.15, 0.82, 0.9]);
  goldParts.push(noseTip);

  // Full sculpted royal lips
  const upperLip = new THREE.CapsuleGeometry(0.0075, 0.036, 4, 8);
  transformGeometry(upperLip, [0, -0.028, 0.094], [0, 0, Math.PI / 2]);
  goldParts.push(upperLip);
  const lowerLip = new THREE.CapsuleGeometry(0.0085, 0.030, 4, 8);
  transformGeometry(lowerLip, [0, -0.040, 0.091], [0, 0, Math.PI / 2]);
  goldParts.push(lowerLip);

  // Forehead brow band with raised 5-pointed gold star (signature detail of T-F)
  const browBand = new THREE.CylinderGeometry(0.098, 0.096, 0.036, 22, 1, true, -Math.PI * 0.48, Math.PI * 0.96);
  transformGeometry(browBand, [0, 0.102, 0.015]);
  goldParts.push(browBand);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const starRay = new THREE.ConeGeometry(0.0065, 0.022, 4);
    transformGeometry(starRay, [0, 0.010, 0], [0, 0, 0], [1, 1, 0.4]);
    transformGeometry(starRay, [0, 0.102, 0.114], [0, 0, a]);
    goldParts.push(starRay);
  }

  // Sculpted neck
  const neck = new THREE.CylinderGeometry(0.062, 0.072, 0.085, 16);
  transformGeometry(neck, [0, -0.095, 0.015]);
  goldParts.push(neck);

  // Broad semicircular gold chest collar frame (matching T-F)
  const collarBase = new THREE.CylinderGeometry(0.185, 0.195, 0.022, 26, 1, false, -Math.PI * 0.52, Math.PI * 1.04);
  transformGeometry(collarBase, [0, -0.155, 0.012], [0.42, 0, 0]);
  goldParts.push(collarBase);
  const collarRim = new THREE.TorusGeometry(0.190, 0.0085, 7, 26, Math.PI * 1.04);
  transformGeometry(collarRim, [0, -0.165, 0.016], [Math.PI / 2 + 0.42, 0, -Math.PI * 0.02]);
  goldParts.push(collarRim);

  // Beaded gold side-locks hanging down both cheeks (3 strands per side)
  for (const sx of [-1, 1]) {
    for (let strand = 0; strand < 3; strand++) {
      const bx = sx * (0.076 + strand * 0.015);
      const bz = 0.056 - strand * 0.014;
      const tube = new THREE.CylinderGeometry(0.0052, 0.0052, 0.145, 7);
      transformGeometry(tube, [bx, -0.055, bz]);
      goldParts.push(tube);
    }
  }

  const goldGeo = mergeGeometries(goldParts);
  perturbVerticesSeeded(goldGeo, seed, hashString('mask.gold'), 0.0005);
  const goldMesh = new THREE.Mesh(goldGeo, materials.hammeredGold);
  goldMesh.name = 'mask_hammered_gold';
  root.add(goldMesh);

  // Domed lapis-and-gold star-grid headdress curving down both sides (matching T-F)
  const headdressParts: THREE.BufferGeometry[] = [];
  const dome = new THREE.SphereGeometry(0.128, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.52);
  transformGeometry(dome, [0, 0.095, -0.005], [0, 0, 0], [1.02, 1.05, 1.04]);
  headdressParts.push(dome);
  const rearShell = new THREE.CylinderGeometry(0.128, 0.142, 0.215, 22, 4, true, Math.PI * 0.42, Math.PI * 1.16);
  transformGeometry(rearShell, [0, -0.008, -0.005]);
  headdressParts.push(rearShell);
  const headdressMesh = new THREE.Mesh(mergeGeometries(headdressParts), materials.maskHeaddress);
  headdressMesh.name = 'mask_lapis_star_headdress';
  root.add(headdressMesh);

  // Lapis-blue inlaid eyebrows, eyeliner frames, side-lock beads, and collar inlays
  const lapisParts: THREE.BufferGeometry[] = [];
  const turqParts: THREE.BufferGeometry[] = [];
  const carnParts: THREE.BufferGeometry[] = [];
  const scleraParts: THREE.BufferGeometry[] = [];
  const pupilParts: THREE.BufferGeometry[] = [];

  for (const sx of [-1, 1]) {
    // Arched lapis eyebrow
    const brow = new THREE.CapsuleGeometry(0.0052, 0.036, 4, 8);
    transformGeometry(brow, [sx * 0.036, 0.068, 0.092], [0, -sx * 0.24, Math.PI / 2 - sx * 0.12]);
    lapisParts.push(brow);

    // Cosmetic eyeliner ring
    const liner = new THREE.TorusGeometry(0.0155, 0.0036, 6, 14);
    transformGeometry(liner, [sx * 0.036, 0.048, 0.091], [0, sx * 0.28, 0], [1.22, 0.72, 0.8]);
    lapisParts.push(liner);

    // Ivory sclera & dark obsidian iris
    const sclera = new THREE.SphereGeometry(0.013, 10, 8);
    transformGeometry(sclera, [sx * 0.036, 0.048, 0.088], [0, sx * 0.28, 0], [1.12, 0.68, 0.65]);
    scleraParts.push(sclera);

    const pupil = new THREE.SphereGeometry(0.0072, 8, 6);
    transformGeometry(pupil, [sx * 0.036, 0.048, 0.095], [0, sx * 0.28, 0], [1.0, 0.92, 0.6]);
    pupilParts.push(pupil);

    // Lapis beads on braided side-locks
    for (let strand = 0; strand < 3; strand++) {
      const bx = sx * (0.076 + strand * 0.015);
      const bz = 0.056 - strand * 0.014;
      for (const by of [-0.018, -0.072, -0.125]) {
        const bead = new THREE.SphereGeometry(0.0072, 7, 6);
        transformGeometry(bead, [bx, by, bz]);
        lapisParts.push(bead);
      }
    }
  }

  // Concentric inlaid collar teardrops (inner turquoise row, outer alternating lapis/carnelian/turquoise)
  for (let i = 0; i < 15; i++) {
    const a = -Math.PI * 0.44 + (i / 14) * Math.PI * 0.88;
    const rx1 = Math.sin(a) * 0.128;
    const rz1 = Math.cos(a) * 0.128 + 0.012;
    const innerDrop = new THREE.BoxGeometry(0.013, 0.022, 0.008);
    transformGeometry(innerDrop, [rx1, -0.132 - Math.cos(a) * 0.015, rz1], [-0.45, a, 0]);
    turqParts.push(innerDrop);

    const rx2 = Math.sin(a) * 0.165;
    const rz2 = Math.cos(a) * 0.165 + 0.012;
    const outerDrop = new THREE.BoxGeometry(0.016, 0.028, 0.008);
    transformGeometry(outerDrop, [rx2, -0.156 - Math.cos(a) * 0.02, rz2], [-0.45, a, 0]);
    if (i % 3 === 0) lapisParts.push(outerDrop);
    else if (i % 3 === 1) carnParts.push(outerDrop);
    else turqParts.push(outerDrop);
  }

  root.add(Object.assign(new THREE.Mesh(mergeGeometries(lapisParts), materials.lapisInlay), { name: 'mask_lapis_inlay' }));
  root.add(Object.assign(new THREE.Mesh(mergeGeometries(turqParts), materials.turquoiseInlay), { name: 'mask_turquoise_inlay' }));
  root.add(Object.assign(new THREE.Mesh(mergeGeometries(carnParts), materials.carnelianInlay), { name: 'mask_carnelian_inlay' }));
  root.add(Object.assign(new THREE.Mesh(mergeGeometries(scleraParts), materials.ivorySclera), { name: 'mask_eye_sclera' }));
  root.add(Object.assign(new THREE.Mesh(mergeGeometries(pupilParts), materials.obsidianGlass), { name: 'mask_eye_obsidian' }));

  markBuilt(root, 'T-F_gold_mask', { toolId: 'mask' });

  let disposed = false;
  registerMaskPreloadTarget(root, () => disposed);
  goldMesh.onBeforeRender = () => {
    ensureHeroToolUpgradedInBrowser('mask', root, () => disposed);
  };

  return {
    root,
    materials,
    ownsMaterials,
    heightM,
    dispose: () => {
      disposed = true;
      disposeRootGeometries(root);
      if (ownsMaterials) materials.dispose();
    },
  };
}

// ---------------------------------------------------------------------------
// 6. Archaeological Brush (buildExplorerBrush — belt tool)
// ---------------------------------------------------------------------------

export function buildExplorerBrush(options?: HandsBuildOptions): BrushAsset {
  const { seed, materials, ownsMaterials } = resolveMaterials(options);
  const root = new THREE.Group();
  root.name = 'tool_brush';

  const handleGeo = new THREE.CylinderGeometry(0.012, 0.009, 0.145, 10);
  transformGeometry(handleGeo, [0, -0.025, 0], [0, 0, 0], [1.2, 1, 0.72]);
  perturbVerticesSeeded(handleGeo, seed, hashString('brush.handle'), 0.0006);
  const handleMesh = new THREE.Mesh(handleGeo, materials.charredWood);
  handleMesh.name = 'brush_wood_handle';
  root.add(handleMesh);

  const ferruleGeo = new THREE.BoxGeometry(0.038, 0.024, 0.015);
  transformGeometry(ferruleGeo, [0, 0.056, 0]);
  const ferruleMesh = new THREE.Mesh(ferruleGeo, materials.forgedIron);
  ferruleMesh.name = 'brush_iron_ferrule';
  root.add(ferruleMesh);

  const bristleGeo = new THREE.BoxGeometry(0.042, 0.055, 0.014);
  transformGeometry(bristleGeo, [0, 0.095, 0]);
  perturbVerticesSeeded(bristleGeo, seed, hashString('brush.bristles'), 0.0012);
  const bristleMesh = new THREE.Mesh(bristleGeo, materials.brushBristle);
  bristleMesh.name = 'brush_bristles';
  root.add(bristleMesh);

  markBuilt(root, 'brush', { toolId: 'brush' });

  return {
    root,
    materials,
    ownsMaterials,
    dispose: () => {
      disposeRootGeometries(root);
      if (ownsMaterials) materials.dispose();
    },
  };
}

// ---------------------------------------------------------------------------
// 7. Iron Wall / Stake / Standing Torch Holder (buildTorchHolderMesh)
// ---------------------------------------------------------------------------

export function buildTorchHolderMesh(options?: TorchHolderOptions): TorchHolderAsset {
  const { seed, materials, ownsMaterials } = resolveMaterials(options);
  const variant: TorchHolderVariant = options?.variant ?? 'wall';
  const root = new THREE.Group();
  root.name = `torch_holder_${variant}`;

  const ironParts: THREE.BufferGeometry[] = [];
  const rivetParts: THREE.BufferGeometry[] = [];
  const socketAnchor = new THREE.Object3D();
  socketAnchor.name = 'torch_holder_socket';

  if (variant === 'wall') {
    // Wall torch sconce: socket ring sits at local z = 0 (exact torch-parking interaction position),
    // while the forged escutcheon backplate sits flush against the stone wall at local z = -0.156..-0.136
    // (with a shallow rear seating lip to -0.166 so 0.15 m wall clearances show zero floating gap).
    const plateZ = -0.146;
    const plate = new THREE.BoxGeometry(0.104, 0.285, 0.020);
    transformGeometry(plate, [0, 0, plateZ]);
    ironParts.push(plate);

    // Rear seating flange flush into stone mortar joint
    const rearLip = new THREE.BoxGeometry(0.094, 0.268, 0.012);
    transformGeometry(rearLip, [0, 0, plateZ - 0.014]);
    ironParts.push(rearLip);

    // Tapered forged top & bottom escutcheon finials
    for (const sy of [1, -1]) {
      const finial = new THREE.BoxGeometry(0.056, 0.044, 0.018);
      transformGeometry(finial, [0, sy * 0.158, plateZ + 0.001], [0, 0, Math.PI / 4]);
      ironParts.push(finial);
    }

    // Raised central forge-welded mounting boss + chamfered escutcheon edge catchlight strips
    const boss = new THREE.BoxGeometry(0.058, 0.118, 0.012);
    transformGeometry(boss, [0, -0.005, plateZ + 0.015]);
    ironParts.push(boss);

    const bossEdge = new THREE.BoxGeometry(0.062, 0.122, 0.005);
    transformGeometry(bossEdge, [0, -0.005, plateZ + 0.020]);
    rivetParts.push(bossEdge);

    for (const sx of [-1, 1]) {
      const sideBevel = new THREE.BoxGeometry(0.007, 0.278, 0.006);
      transformGeometry(sideBevel, [sx * 0.051, 0, plateZ + 0.010]);
      rivetParts.push(sideBevel);
    }
    for (const sy of [-1, 1]) {
      const capBevel = new THREE.BoxGeometry(0.104, 0.007, 0.006);
      transformGeometry(capBevel, [0, sy * 0.141, plateZ + 0.010]);
      rivetParts.push(capBevel);
    }

    // 6 prominent forged dome rivets with washer collars (4 corners + 2 waist bolts)
    const rivetCoords: [number, number][] = [
      [-0.031, 0.112],
      [0.031, 0.112],
      [-0.031, -0.112],
      [0.031, -0.112],
      [-0.034, 0.0],
      [0.034, 0.0],
    ];
    for (const [rx, ry] of rivetCoords) {
      const washer = new THREE.CylinderGeometry(0.0125, 0.0135, 0.005, 8);
      transformGeometry(washer, [rx, ry, plateZ + 0.012], [Math.PI / 2, 0, 0]);
      ironParts.push(washer);

      const rivet = new THREE.SphereGeometry(0.0095, 8, 6);
      transformGeometry(rivet, [rx, ry, plateZ + 0.016], [0, 0, 0], [1, 1, 0.68]);
      rivetParts.push(rivet);
    }

    // Heavy horizontal forged support arm spanning from backplate boss to torch ring at z = 0
    const arm = new THREE.BoxGeometry(0.025, 0.024, 0.148);
    transformGeometry(arm, [0, 0.032, -0.070]);
    ironParts.push(arm);

    const armRidge = new THREE.BoxGeometry(0.015, 0.006, 0.142);
    transformGeometry(armRidge, [0, 0.045, -0.070]);
    rivetParts.push(armRidge);

    // Lower diagonal brace strut + tucked forged scroll volute
    const brace = new THREE.BoxGeometry(0.020, 0.018, 0.168);
    transformGeometry(brace, [0, -0.032, -0.076], [-0.56, 0, 0]);
    ironParts.push(brace);

    const scroll = new THREE.TorusGeometry(0.024, 0.0065, 6, 14, Math.PI * 1.45);
    transformGeometry(scroll, [0, -0.006, -0.112], [0, Math.PI / 2, 0.4]);
    ironParts.push(scroll);

    // Tapered forged iron torch ring + ribbed catch cup centered at local z = 0
    const topRing = new THREE.TorusGeometry(0.039, 0.009, 8, 18);
    transformGeometry(topRing, [0, 0.034, 0.002], [Math.PI / 2 - 0.14, 0, 0]);
    ironParts.push(topRing);

    const rimHighlight = new THREE.TorusGeometry(0.041, 0.0046, 6, 18);
    transformGeometry(rimHighlight, [0, 0.037, 0.003], [Math.PI / 2 - 0.14, 0, 0]);
    rivetParts.push(rimHighlight);

    const cup = new THREE.CylinderGeometry(0.038, 0.023, 0.088, 14, 1, true);
    transformGeometry(cup, [0, -0.006, -0.004], [-0.14, 0, 0]);
    ironParts.push(cup);

    const cupCollar = new THREE.TorusGeometry(0.026, 0.0042, 6, 14);
    transformGeometry(cupCollar, [0, -0.038, -0.008], [Math.PI / 2 - 0.14, 0, 0]);
    rivetParts.push(cupCollar);

    const cupFinial = new THREE.SphereGeometry(0.012, 8, 6);
    transformGeometry(cupFinial, [0, -0.055, -0.010]);
    ironParts.push(cupFinial);

    socketAnchor.position.set(0, 0.02, 0.0);
    socketAnchor.rotation.set(-0.14, 0, 0);
  } else if (variant === 'stake') {
    // Driven iron stake with ring for sand drift at door seal (area 2)
    const stake = new THREE.CylinderGeometry(0.014, 0.008, 0.95, 8);
    transformGeometry(stake, [0, -0.45, 0]);
    ironParts.push(stake);

    const collar = new THREE.TorusGeometry(0.036, 0.008, 7, 18);
    transformGeometry(collar, [0, 0.02, 0.038], [Math.PI / 2, 0, 0]);
    ironParts.push(collar);

    const cup = new THREE.CylinderGeometry(0.036, 0.022, 0.085, 14, 1, true);
    transformGeometry(cup, [0, -0.022, 0.038]);
    ironParts.push(cup);

    socketAnchor.position.set(0, 0.01, 0.038);
  } else {
    // Hand-forged standing iron torch stand beside the sarcophagus (area 8):
    // tripod scrolled base (bottom y = -0.934), faceted shaft with forged collars,
    // dished pitch drip saucer with 3 scroll brackets, and riveted cresset basket.
    const plinth = new THREE.CylinderGeometry(0.068, 0.092, 0.046, 8);
    transformGeometry(plinth, [0, -0.905, 0]);
    ironParts.push(plinth);

    const plinthCap = new THREE.CylinderGeometry(0.042, 0.064, 0.036, 8);
    transformGeometry(plinthCap, [0, -0.866, 0]);
    ironParts.push(plinthCap);

    const plinthRing = new THREE.TorusGeometry(0.068, 0.006, 6, 16);
    transformGeometry(plinthRing, [0, -0.882, 0], [Math.PI / 2, 0, 0]);
    rivetParts.push(plinthRing);

    // 3 arched forged tripod legs with scroll volutes and hammered foot pads
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + Math.PI / 6;
      const ca = Math.cos(a);
      const sa = Math.sin(a);

      // Sweeping forged leg bar from shaft collar (r=0.024, y=-0.806) down to outer foot (r=0.180, y=-0.924)
      const legBar = new THREE.BoxGeometry(0.024, 0.195, 0.020);
      const qYaw = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -a);
      const qTilt = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), 0.92);
      const qLeg = qYaw.clone().multiply(qTilt);
      legBar.applyQuaternion(qLeg);
      legBar.translate(ca * 0.102, -0.865, sa * 0.102);
      ironParts.push(legBar);

      // Worn-steel top ridge along each tripod leg to catch warm firelight
      const legRidge = new THREE.BoxGeometry(0.012, 0.180, 0.009);
      legRidge.applyQuaternion(qLeg);
      legRidge.translate(ca * 0.106, -0.855, sa * 0.106);
      rivetParts.push(legRidge);

      // Hammered foot pad resting on floor plane (y = -0.934..-0.916)
      const footPad = new THREE.CylinderGeometry(0.028, 0.036, 0.018, 8);
      transformGeometry(footPad, [ca * 0.178, -0.925, sa * 0.178]);
      ironParts.push(footPad);

      const footRivet = new THREE.SphereGeometry(0.009, 7, 5);
      transformGeometry(footRivet, [ca * 0.178, -0.914, sa * 0.178], [0, 0, 0], [1, 0.65, 1]);
      rivetParts.push(footRivet);

      // Tucked scroll volute between shaft and tripod leg
      const footScroll = new THREE.TorusGeometry(0.028, 0.007, 6, 14, Math.PI * 1.4);
      transformGeometry(footScroll, [ca * 0.088, -0.892, sa * 0.088], [0, -a, 0.35]);
      ironParts.push(footScroll);
    }

    // Faceted octagonal forged iron shaft (catches directional firelight along its bevels)
    const pole = new THREE.CylinderGeometry(0.018, 0.024, 0.84, 8);
    transformGeometry(pole, [0, -0.45, 0]);
    ironParts.push(pole);

    // 3 forged decorative collar bands & knops along the shaft with worn-steel bevel rings
    const collarYs = [-0.74, -0.44, -0.17];
    for (const cy of collarYs) {
      const knop = new THREE.CylinderGeometry(0.031, 0.031, 0.028, 8);
      transformGeometry(knop, [0, cy, 0]);
      ironParts.push(knop);

      for (const dy of [-0.016, 0.016]) {
        const ring = new THREE.TorusGeometry(0.029, 0.0055, 6, 14);
        transformGeometry(ring, [0, cy + dy, 0], [Math.PI / 2, 0, 0]);
        rivetParts.push(ring);
      }

      // 4 dome rivets around each forged collar
      for (let r = 0; r < 4; r++) {
        const ra = (r / 4) * Math.PI * 2 + Math.PI / 4;
        const stud = new THREE.SphereGeometry(0.0065, 6, 5);
        transformGeometry(stud, [Math.cos(ra) * 0.032, cy, Math.sin(ra) * 0.032]);
        rivetParts.push(stud);
      }
    }

    // Wide dished pitch/ash drip saucer beneath the torch cup
    const saucer = new THREE.CylinderGeometry(0.092, 0.042, 0.026, 12);
    transformGeometry(saucer, [0, -0.096, 0]);
    ironParts.push(saucer);

    const saucerRim = new THREE.TorusGeometry(0.092, 0.007, 7, 18);
    transformGeometry(saucerRim, [0, -0.083, 0], [Math.PI / 2, 0, 0]);
    rivetParts.push(saucerRim);

    // 3 curved forged S-scroll brackets bracing the drip saucer to the upper shaft
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + Math.PI / 6;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const scroll = new THREE.TorusGeometry(0.034, 0.0075, 6, 14, Math.PI * 1.35);
      transformGeometry(scroll, [ca * 0.050, -0.132, sa * 0.050], [0, -a, -0.45]);
      ironParts.push(scroll);

      const bracketStud = new THREE.SphereGeometry(0.007, 6, 5);
      transformGeometry(bracketStud, [ca * 0.072, -0.104, sa * 0.072]);
      rivetParts.push(bracketStud);
    }

    // Riveted forged-iron torch cresset basket centered around socketAnchor (y = 0.01)
    const cup = new THREE.CylinderGeometry(0.048, 0.028, 0.104, 12, 1, true);
    transformGeometry(cup, [0, -0.024, 0]);
    ironParts.push(cup);

    const topRing = new THREE.TorusGeometry(0.050, 0.0095, 8, 18);
    transformGeometry(topRing, [0, 0.026, 0], [Math.PI / 2, 0, 0]);
    ironParts.push(topRing);

    const topRimHighlight = new THREE.TorusGeometry(0.052, 0.0052, 6, 18);
    transformGeometry(topRimHighlight, [0, 0.030, 0], [Math.PI / 2, 0, 0]);
    rivetParts.push(topRimHighlight);

    const midBand = new THREE.TorusGeometry(0.040, 0.0055, 6, 16);
    transformGeometry(midBand, [0, -0.024, 0], [Math.PI / 2, 0, 0]);
    rivetParts.push(midBand);

    // 4 vertical forged basket straps + rim dome rivets
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const strap = new THREE.BoxGeometry(0.010, 0.106, 0.008);
      transformGeometry(strap, [ca * 0.042, -0.022, sa * 0.042], [0, -a + Math.PI / 2, 0]);
      ironParts.push(strap);

      const rimRivet = new THREE.SphereGeometry(0.007, 6, 5);
      transformGeometry(rimRivet, [ca * 0.054, 0.026, sa * 0.054]);
      rivetParts.push(rimRivet);
    }

    socketAnchor.position.set(0, 0.01, 0);
  }

  const ironGeo = mergeGeometries(ironParts);
  perturbVerticesSeeded(ironGeo, seed, hashString(`holder.${variant}`), 0.0007);
  const ironMesh = new THREE.Mesh(
    ironGeo,
    variant === 'wall' || variant === 'standing' ? materials.agedIron : materials.forgedIron,
  );
  ironMesh.name = `torch_holder_${variant}_iron`;
  root.add(ironMesh);

  let rivetMesh: THREE.Mesh | null = null;
  if (rivetParts.length > 0) {
    const rivetGeo = mergeGeometries(rivetParts);
    perturbVerticesSeeded(rivetGeo, seed, hashString(`holder.${variant}.rivets`), 0.0003);
    rivetMesh = new THREE.Mesh(rivetGeo, materials.holderRivetIron);
    rivetMesh.name = `torch_holder_${variant}_rivets`;
    root.add(rivetMesh);
  }
  root.add(socketAnchor);

  markBuilt(root, `torch_holder_${variant}`, { holderVariant: variant });
  hideStandInMeshesForLivePlay(root);

  if (variant === 'wall') {
    const baseUpdateMatrixWorld = THREE.Group.prototype.updateMatrixWorld;
    let checkedDuplicateMesh = false;
    root.updateMatrixWorld = function updateWallHolderMatrixWorld(force?: boolean): void {
      if (!checkedDuplicateMesh && this.name === 'holder_treasury_entry') {
        // Treasury owns the sole visible west-wall sconce at x = 5.605..5.95, z = -38.6
        // (written YES from Treasury, Dec 13 2026); hide Hands' duplicate iron bracket meshes
        // while keeping root + socketAnchor active so torch mounting/lighting still works.
        ironMesh.visible = false;
        if (rivetMesh) rivetMesh.visible = false;
        checkedDuplicateMesh = true;
      }
      baseUpdateMatrixWorld.call(this, force);
    };
  }

  return {
    root,
    materials,
    ownsMaterials,
    variant,
    socketAnchor,
    dispose: () => {
      disposeRootGeometries(root);
      if (ownsMaterials) materials.dispose();
    },
  };
}

// ---------------------------------------------------------------------------
// 8. First-Person Weathered Explorer Hands & Forearms (buildExplorerHand / Pair)
// ---------------------------------------------------------------------------

interface FingerSpec {
  name: 'index' | 'middle' | 'ring' | 'pinky';
  xOffset: number;
  proxLen: number;
  distLen: number;
  radius: number;
}

const FINGER_SPECS: readonly FingerSpec[] = [
  { name: 'index', xOffset: -0.027, proxLen: 0.042, distLen: 0.036, radius: 0.0092 },
  { name: 'middle', xOffset: -0.008, proxLen: 0.047, distLen: 0.040, radius: 0.0095 },
  { name: 'ring', xOffset: 0.011, proxLen: 0.043, distLen: 0.036, radius: 0.0090 },
  { name: 'pinky', xOffset: 0.028, proxLen: 0.034, distLen: 0.028, radius: 0.0078 },
];

const GRIP_PRESETS: Record<HandGripPose, {
  fingersBase: [number, number, number, number];
  fingersMid: [number, number, number, number];
  thumbBase: [number, number, number];
  thumbMid: number;
}> = {
  relaxed: {
    fingersBase: [0.22, 0.28, 0.34, 0.42],
    fingersMid: [0.25, 0.30, 0.36, 0.44],
    thumbBase: [0.18, 0.35, -0.18],
    thumbMid: 0.22,
  },
  torch: {
    fingersBase: [1.05, 1.15, 1.22, 1.28],
    fingersMid: [1.08, 1.14, 1.18, 1.22],
    thumbBase: [0.68, 0.72, -0.35],
    thumbMid: 0.75,
  },
  prybar: {
    fingersBase: [1.18, 1.26, 1.32, 1.36],
    fingersMid: [1.18, 1.22, 1.26, 1.30],
    thumbBase: [0.78, 0.80, -0.42],
    thumbMid: 0.85,
  },
  disc: {
    fingersBase: [0.48, 0.54, 0.58, 0.64],
    fingersMid: [0.58, 0.62, 0.66, 0.70],
    thumbBase: [0.42, 0.48, -0.15],
    thumbMid: 0.46,
  },
  key: {
    fingersBase: [0.85, 1.05, 1.18, 1.25],
    fingersMid: [0.92, 1.05, 1.15, 1.20],
    thumbBase: [0.62, 0.65, -0.25],
    thumbMid: 0.68,
  },
  mask: {
    fingersBase: [0.56, 0.62, 0.66, 0.72],
    fingersMid: [0.64, 0.68, 0.72, 0.76],
    thumbBase: [0.48, 0.52, -0.22],
    thumbMid: 0.52,
  },
  brush: {
    fingersBase: [0.98, 1.08, 1.16, 1.22],
    fingersMid: [1.02, 1.08, 1.14, 1.18],
    thumbBase: [0.65, 0.68, -0.30],
    thumbMid: 0.72,
  },
};

export function buildExplorerHand(options: ExplorerHandOptions): ExplorerHandAsset {
  const { seed, materials, ownsMaterials } = resolveMaterials(options);
  const side = options.side;
  // Mirror sign: +1 for right hand (thumb on -X side), -1 for left hand (thumb on +X side)
  const mirror = side === 'right' ? 1 : -1;

  const root = new THREE.Group();
  root.name = `explorer_hand_${side}`;

  // Forearm extending along +Z (toward viewer) with hand pointing toward -Z
  const forearm = new THREE.Group();
  forearm.name = `explorer_forearm_${side}`;
  root.add(forearm);

  // Rolled weathered canvas sleeve cuff
  const cuffParts: THREE.BufferGeometry[] = [];
  const sleeve = new THREE.CylinderGeometry(0.044, 0.052, 0.16, 14);
  transformGeometry(sleeve, [0, 0, 0.195], [Math.PI / 2, 0, 0]);
  cuffParts.push(sleeve);
  const cuffRoll = new THREE.TorusGeometry(0.045, 0.0085, 6, 14);
  transformGeometry(cuffRoll, [0, 0, 0.118]);
  cuffParts.push(cuffRoll);
  const cuffGeo = mergeGeometries(cuffParts);
  perturbVerticesSeeded(cuffGeo, seed, hashInts(hashString('hand.cuff'), mirror), 0.0014);
  const cuffMesh = new THREE.Mesh(cuffGeo, materials.canvasCuff);
  cuffMesh.name = `explorer_cuff_${side}`;
  forearm.add(cuffMesh);

  // Wrapped leather wrist cuff + brass stud
  const wristWrapGeo = new THREE.CylinderGeometry(0.036, 0.040, 0.058, 14);
  transformGeometry(wristWrapGeo, [0, 0, 0.088], [Math.PI / 2, 0, 0]);
  const wristWrapMesh = new THREE.Mesh(wristWrapGeo, materials.leather);
  wristWrapMesh.name = `explorer_wrist_wrap_${side}`;
  forearm.add(wristWrapMesh);

  // Sculpted bare wrist + palm + thenar pad + knuckle ridge
  const palm = new THREE.Group();
  palm.name = `explorer_palm_${side}`;
  forearm.add(palm);

  const palmParts: THREE.BufferGeometry[] = [];
  const wristSkin = new THREE.CylinderGeometry(0.031, 0.035, 0.065, 12);
  transformGeometry(wristSkin, [0, 0, 0.048], [Math.PI / 2, 0, 0]);
  palmParts.push(wristSkin);

  const palmCore = new THREE.BoxGeometry(0.082, 0.030, 0.088);
  transformGeometry(palmCore, [0, -0.002, -0.025]);
  palmParts.push(palmCore);

  // Sculpted thenar (thumb) pad & hypothenar pad
  const thenar = new THREE.SphereGeometry(0.024, 10, 8);
  transformGeometry(thenar, [-mirror * 0.026, -0.012, -0.008], [0, 0, 0], [1.0, 0.82, 1.25]);
  palmParts.push(thenar);

  const hypothenar = new THREE.SphereGeometry(0.020, 10, 8);
  transformGeometry(hypothenar, [mirror * 0.028, -0.010, -0.014], [0, 0, 0], [0.95, 0.78, 1.3]);
  palmParts.push(hypothenar);

  // Knuckle spheres along palm edge
  for (const spec of FINGER_SPECS) {
    const knuckle = new THREE.SphereGeometry(spec.radius * 1.18, 8, 6);
    transformGeometry(knuckle, [mirror * spec.xOffset, 0.003, -0.068]);
    palmParts.push(knuckle);
  }

  const palmGeo = mergeGeometries(palmParts);
  perturbVerticesSeeded(palmGeo, seed, hashInts(hashString('hand.palm'), mirror), 0.0008);
  const palmMesh = new THREE.Mesh(palmGeo, materials.explorerSkin);
  palmMesh.name = `explorer_palm_mesh_${side}`;
  palm.add(palmMesh);

  // Articulated fingers (proximal + distal segments)
  const buildFinger = (spec: FingerSpec): FingerJointRig => {
    const base = new THREE.Group();
    base.name = `finger_${side}_${spec.name}_base`;
    base.position.set(mirror * spec.xOffset, 0.002, -0.068);

    const proxGeo = new THREE.CapsuleGeometry(spec.radius, spec.proxLen, 4, 8);
    transformGeometry(proxGeo, [0, 0, -spec.proxLen * 0.5], [Math.PI / 2, 0, 0]);
    const proxMesh = new THREE.Mesh(proxGeo, materials.explorerSkin);
    proxMesh.name = `finger_${side}_${spec.name}_prox`;
    base.add(proxMesh);

    const mid = new THREE.Group();
    mid.name = `finger_${side}_${spec.name}_mid`;
    mid.position.set(0, 0, -spec.proxLen);
    base.add(mid);

    const distGeo = new THREE.CapsuleGeometry(spec.radius * 0.86, spec.distLen, 4, 8);
    transformGeometry(distGeo, [0, 0, -spec.distLen * 0.5], [Math.PI / 2, 0, 0]);
    const distMesh = new THREE.Mesh(distGeo, materials.explorerSkin);
    distMesh.name = `finger_${side}_${spec.name}_dist`;
    mid.add(distMesh);

    palm.add(base);
    return { base, mid };
  };

  const index = buildFinger(FINGER_SPECS[0]);
  const middle = buildFinger(FINGER_SPECS[1]);
  const ring = buildFinger(FINGER_SPECS[2]);
  const pinky = buildFinger(FINGER_SPECS[3]);

  // Articulated thumb
  const thumbBase = new THREE.Group();
  thumbBase.name = `finger_${side}_thumb_base`;
  thumbBase.position.set(-mirror * 0.040, -0.006, -0.018);

  const thumbProxGeo = new THREE.CapsuleGeometry(0.0112, 0.036, 4, 8);
  transformGeometry(thumbProxGeo, [-mirror * 0.006, -0.004, -0.018], [Math.PI / 2, mirror * 0.32, 0]);
  const thumbProxMesh = new THREE.Mesh(thumbProxGeo, materials.explorerSkin);
  thumbProxMesh.name = `finger_${side}_thumb_prox`;
  thumbBase.add(thumbProxMesh);

  const thumbMid = new THREE.Group();
  thumbMid.name = `finger_${side}_thumb_mid`;
  thumbMid.position.set(-mirror * 0.014, -0.008, -0.036);
  thumbBase.add(thumbMid);

  const thumbDistGeo = new THREE.CapsuleGeometry(0.0098, 0.030, 4, 8);
  transformGeometry(thumbDistGeo, [0, 0, -0.015], [Math.PI / 2, 0, 0]);
  const thumbDistMesh = new THREE.Mesh(thumbDistGeo, materials.explorerSkin);
  thumbDistMesh.name = `finger_${side}_thumb_dist`;
  thumbMid.add(thumbDistMesh);
  palm.add(thumbBase);

  const thumb: FingerJointRig = { base: thumbBase, mid: thumbMid };

  // Tool attachment mount centered inside the curled palm
  const toolMount = new THREE.Group();
  toolMount.name = `explorer_tool_mount_${side}`;
  toolMount.position.set(0, -0.032, -0.056);
  palm.add(toolMount);

  const fingers = { thumb, index, middle, ring, pinky };

  let currentPose: HandGripPose = options.initialPose ?? 'relaxed';
  let loadedMpfb: LoadedMpfbHand | null = null;
  let disposed = false;

  // Collect procedural stand-in meshes so browser mode hides them pre-load and removes them once the MPFB GLB loads.
  const standInMeshes: THREE.Mesh[] = [];
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      standInMeshes.push(obj);
      if (typeof window !== 'undefined') obj.visible = false;
    }
  });

  const fingerList = [index, middle, ring, pinky] as const;
  let gripApplied = false;
  const setGrip = (pose: HandGripPose): void => {
    if (gripApplied && pose === currentPose) return;
    gripApplied = true;
    currentPose = pose;
    const preset = GRIP_PRESETS[pose];
    for (let i = 0; i < fingerList.length; i++) {
      // Negative X rotation curls fingers downward into the palm (-Y)
      fingerList[i].base.rotation.set(-preset.fingersBase[i], 0, 0);
      fingerList[i].mid.rotation.set(-preset.fingersMid[i], 0, 0);
    }
    thumb.base.rotation.set(
      -preset.thumbBase[0],
      mirror * preset.thumbBase[1],
      mirror * preset.thumbBase[2],
    );
    thumb.mid.rotation.set(-preset.thumbMid, mirror * 0.25, 0);
    // Pitch forearm+fist+torch forward by -0.24 rad to cancel engine's +0.24 rad so torch stands vertical
    // (head does not lean nearer camera than grip) while sleeve cuff stays anchored at bottom-left edge (Round 17 items 1–2)
    forearm.rotation.x = pose === 'torch' ? -0.24 : 0;
    forearm.position.set(0, 0, 0);
    // Order 495eu: when carrying the 30 cm Solar Disc, shift toolMount to grip the lower-outer notched rim
    // so the domed golden boss, 16 sun rays, and inlays sit clear of the palm/wrist/sleeve and angle toward
    // the explorer's view and left-hand torchlight (both XR and desktop). Every other pose restores default.
    if (pose === 'disc') {
      toolMount.position.set(-mirror * 0.072, 0.118, -0.092);
      toolMount.rotation.set(-0.42, -mirror * 0.36, mirror * 0.08);
    } else {
      toolMount.position.set(0, -0.032, -0.056);
      toolMount.rotation.set(0, 0, 0);
    }
    loadedMpfb?.applyPose(pose);
  };

  setGrip(currentPose);
  markBuilt(root, `explorer_hand_${side}`, { side });

  let mpfbReady: Promise<void> | undefined;
  let desiredDetail: HandMapDetail = options.handMapDetail ?? 'film';
  const startMpfbLoad = (): Promise<void> => {
    if (mpfbReady) return mpfbReady;
    if (typeof window === 'undefined') return Promise.resolve();
    const retryActive = sectionLoadRetry() !== null;
    if (retryActive) {
      for (const m of standInMeshes) m.visible = false;
    }
    const loaderPromise = retryActive
      ? loadSection(`hands.mpfb.${side}`, () => loadMpfbHandModel(side, desiredDetail))
      : loadMpfbHandModel(side, desiredDetail);
    const applied = loaderPromise.then((mpfb) => {
      if (disposed) {
        mpfb.dispose();
        return;
      }
      loadedMpfb = mpfb;
      mpfb.applyPose(currentPose);
      forearm.add(mpfb.group);
      for (const m of standInMeshes) {
        m.parent?.remove(m);
        m.geometry.dispose();
      }
      standInMeshes.length = 0;
      void mpfb.setDetail(desiredDetail);
    });
    mpfbReady = retryActive
      ? applied
      : applied.catch((err) => {
          console.warn(`[hands] failed to load MPFB hand_${side}.glb; keeping procedural fallback:`, err);
        });
    return mpfbReady;
  };
  const setDetail = async (detail: HandMapDetail): Promise<void> => {
    desiredDetail = detail;
    if (loadedMpfb) {
      await loadedMpfb.setDetail(detail);
    } else if (mpfbReady) {
      await mpfbReady;
      if (loadedMpfb && !disposed) {
        await (loadedMpfb as LoadedMpfbHand).setDetail(desiredDetail);
      }
    }
  };
  if (typeof window !== 'undefined' && !options?.deferMpfbLoad) {
    startMpfbLoad();
  }

  return {
    root,
    materials,
    ownsMaterials,
    side,
    forearm,
    palm,
    toolMount,
    fingers,
    setGrip,
    get grip() { return currentPose; },
    ...(mpfbReady ? { mpfbReady } : {}),
    startMpfbLoad,
    setDetail,
    dispose: () => {
      disposed = true;
      loadedMpfb?.dispose();
      loadedMpfb = null;
      disposeRootGeometries(root);
      if (ownsMaterials) materials.dispose();
    },
  };
}

export function buildExplorerHandsPair(options?: HandsBuildOptions): ExplorerHandsPair {
  const { seed, materials, ownsMaterials } = resolveMaterials(options);
  const root = new THREE.Group();
  root.name = 'explorer_hands_pair';

  const left = buildExplorerHand({ seed, materials, side: 'left', initialPose: 'torch', deferMpfbLoad: options?.deferMpfbLoad, handMapDetail: options?.handMapDetail });
  const right = buildExplorerHand({ seed, materials, side: 'right', initialPose: 'prybar', deferMpfbLoad: options?.deferMpfbLoad, handMapDetail: options?.handMapDetail });

  // Natural first-person framing offsets in camera-local space
  left.root.position.set(-0.24, -0.22, -0.36);
  left.root.rotation.set(0.18, 0.22, -0.12);

  right.root.position.set(0.24, -0.22, -0.36);
  right.root.rotation.set(0.18, -0.22, 0.12);

  const leftTuck = new THREE.Group();
  leftTuck.name = 'explorer_hand_tuck_left';
  leftTuck.add(left.root);

  const rightTuck = new THREE.Group();
  rightTuck.name = 'explorer_hand_tuck_right';
  rightTuck.add(right.root);

  root.add(leftTuck);
  root.add(rightTuck);
  markBuilt(root, 'explorer_hands_pair');

  const ZERO_TUCK = {
    tuck: 0,
    forwardTuck: 0,
    offsetX: 0,
    offsetY: 0,
    offsetZ: 0,
    rotX: 0,
    rotY: 0,
    rotZ: 0,
    minClearanceM: Infinity,
    forwardClearanceM: Infinity,
  } as const;
  const lastTuckMatrix = new Float64Array(16);
  let lastTuckValid = false;
  let lastLx = 0, lastLy = 0, lastLz = 0;
  let lastRx = 0, lastRy = 0, lastRz = 0;
  let lastSuppressLeft = false, lastSuppressRight = false;
  let lastLeftVis = false, lastRightVis = false;
  const baseUpdateMatrixWorld = THREE.Group.prototype.updateMatrixWorld;
  root.updateMatrixWorld = function updateHandsPairMatrixWorld(force?: boolean): void {
    // Update root's own world matrix first so camera-space probes reflect the latest camera pose.
    if (this.matrixAutoUpdate) this.updateMatrix();
    if (this.matrixWorldNeedsUpdate || force) {
      if (this.parent === null) {
        this.matrixWorld.copy(this.matrix);
      } else {
        this.matrixWorld.multiplyMatrices(this.parent.matrixWorld, this.matrix);
      }
      this.matrixWorldNeedsUpdate = false;
    }

    if (this.visible && this.position.lengthSq() > 1e-6) {
      let anc: THREE.Object3D = this;
      while (anc.parent) anc = anc.parent;
      const nb = typeof anc.userData?.escapeNightBlend === 'number' ? anc.userData.escapeNightBlend : 0;
      setHeldMetalNightBlend(nb);

      const suppressLeft = this.userData?.suppressLeftWallTuck === true;
      const suppressRight = this.userData?.suppressRightWallTuck === true;
      const leftVis = left.root.visible;
      const rightVis = right.root.visible;
      const lx = left.root.position.x, ly = left.root.position.y, lz = left.root.position.z;
      const rx = right.root.position.x, ry = right.root.position.y, rz = right.root.position.z;
      const mw = this.matrixWorld.elements;
      let sameAsLast =
        lastTuckValid &&
        suppressLeft === lastSuppressLeft &&
        suppressRight === lastSuppressRight &&
        leftVis === lastLeftVis &&
        rightVis === lastRightVis &&
        lx === lastLx && ly === lastLy && lz === lastLz &&
        rx === lastRx && ry === lastRy && rz === lastRz;
      if (sameAsLast) {
        for (let i = 0; i < 16; i++) {
          if (mw[i] !== lastTuckMatrix[i]) {
            sameAsLast = false;
            break;
          }
        }
      }
      if (!sameAsLast) {
        lastTuckValid = true;
        for (let i = 0; i < 16; i++) lastTuckMatrix[i] = mw[i];
        lastSuppressLeft = suppressLeft;
        lastSuppressRight = suppressRight;
        lastLeftVis = leftVis;
        lastRightVis = rightVis;
        lastLx = lx; lastLy = ly; lastLz = lz;
        lastRx = rx; lastRy = ry; lastRz = rz;

        syncDynamicStoneObstacles(this);
        const skipLeft = suppressLeft || !leftVis;
        const skipRight = suppressRight || !rightVis;
        const rawLeft = skipLeft
          ? ZERO_TUCK
          : computeHandWallTuck(this.matrixWorld, 'left', lx, ly, lz);
        const rawRight = skipRight
          ? ZERO_TUCK
          : computeHandWallTuck(this.matrixWorld, 'right', rx, ry, rz);
        const [l, r] = enforceHandPairSeparation(rawLeft, rawRight, lx, rx);
        if (skipLeft) {
          leftTuck.position.set(0, 0, 0);
          leftTuck.rotation.set(0, 0, 0);
        } else {
          leftTuck.position.set(l.offsetX, l.offsetY, l.offsetZ);
          leftTuck.rotation.set(l.rotX, l.rotY, l.rotZ);
        }

        if (skipRight) {
          rightTuck.position.set(0, 0, 0);
          rightTuck.rotation.set(0, 0, 0);
        } else {
          rightTuck.position.set(r.offsetX, r.offsetY, r.offsetZ);
          rightTuck.rotation.set(r.rotX, r.rotY, r.rotZ);
        }
      }
    } else {
      lastTuckValid = false;
      leftTuck.position.set(0, 0, 0);
      leftTuck.rotation.set(0, 0, 0);
      rightTuck.position.set(0, 0, 0);
      rightTuck.rotation.set(0, 0, 0);
    }

    baseUpdateMatrixWorld.call(this, force);
  };

  const handsReady =
    left.mpfbReady || right.mpfbReady
      ? Promise.all([left.mpfbReady, right.mpfbReady]).then(() => undefined)
      : undefined;

  const startMpfbLoad = (): Promise<void> =>
    Promise.all([left.startMpfbLoad?.(), right.startMpfbLoad?.()]).then(() => undefined);

  const setDetail = (detail: HandMapDetail): Promise<void> =>
    Promise.all([left.setDetail?.(detail), right.setDetail?.(detail)]).then(() => undefined);

  return {
    root,
    left,
    right,
    materials,
    ownsMaterials,
    ...(handsReady ? { handsReady } : {}),
    startMpfbLoad,
    setDetail,
    dispose: () => {
      left.dispose();
      right.dispose();
      if (ownsMaterials) materials.dispose();
    },
  };
}

// ---------------------------------------------------------------------------
// 9. Unified Tool Builder & Complete Hands Rig + Metrics
// ---------------------------------------------------------------------------

/** Builds any of the 6 ToolId models as a ready-to-mount THREE.Group (staging in code, stand-in: userData.standin = true). */
export function buildToolMesh(toolId: ToolId, options?: HandsBuildOptions): THREE.Group {
  switch (toolId) {
    case 'torch':
      return buildPitchTorch(options).root;
    case 'prybar':
      return buildPryBar(options).root;
    case 'disc':
      return buildSunDisc(options).root;
    case 'key':
      return buildBronzeKey(options).root;
    case 'mask':
      return buildGoldMask(options).root;
    case 'brush':
      return buildExplorerBrush(options).root;
  }
}

/** Builds the complete hands unit sharing a single seeded PBR HandsMaterialLibrary. */
export function buildHandsRig(options?: HandsBuildOptions): HandsRigAsset {
  const { seed, materials } = resolveMaterials(options);
  const root = new THREE.Group();
  root.name = 'hands_unit_rig';

  const sharedOpts: HandsBuildOptions = { seed, materials };
  const hands = buildExplorerHandsPair(sharedOpts);
  const torch = buildPitchTorch(sharedOpts);
  const prybar = buildPryBar(sharedOpts);
  const disc = buildSunDisc(sharedOpts);
  const key = buildBronzeKey(sharedOpts);
  const mask = buildGoldMask(sharedOpts);
  const brush = buildExplorerBrush(sharedOpts);
  const torchHolder = buildTorchHolderMesh({ ...sharedOpts, variant: 'wall' });

  root.add(
    hands.root,
    torch.root,
    prybar.root,
    disc.root,
    key.root,
    mask.root,
    brush.root,
    torchHolder.root,
  );
  markBuilt(root, 'hands_unit_rig');

  return {
    root,
    hands,
    torch,
    prybar,
    disc,
    key,
    mask,
    brush,
    torchHolder,
    materials,
    dispose: () => {
      hands.dispose();
      torch.dispose();
      prybar.dispose();
      disc.dispose();
      key.dispose();
      mask.dispose();
      brush.dispose();
      torchHolder.dispose();
      materials.dispose();
    },
  };
}

/** Measures triangles, draw calls, stand-in count, unique textures/bytes, and world bounding box. */
export function measureAssetMetrics(root: THREE.Object3D): AssetMetrics {
  root.updateMatrixWorld(true);
  let triangles = 0;
  let meshCount = 0;
  let standinCount = 0;
  const seenTextures = new Set<THREE.Texture>();

  const box = new THREE.Box3();
  const collectTex = (t: unknown) => {
    if (t instanceof THREE.Texture) seenTextures.add(t);
  };

  root.traverse((obj) => {
    if (obj.userData?.isStandIn === true || obj.userData?.standin === true) {
      standinCount++;
    }
    if (obj instanceof THREE.Mesh) {
      meshCount++;
      triangles += countGeometryTriangles(obj.geometry);
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        if (!m) continue;
        const anyMat = m as Record<string, unknown>;
        collectTex(anyMat.map);
        collectTex(anyMat.normalMap);
        collectTex(anyMat.roughnessMap);
        collectTex(anyMat.metalnessMap);
        collectTex(anyMat.emissiveMap);
      }
    }
  });

  box.setFromObject(root);
  const size = new THREE.Vector3();
  box.getSize(size);
  const vals = [box.min.x, box.min.y, box.min.z, box.max.x, box.max.y, box.max.z];
  const isFiniteBbox = !box.isEmpty() && vals.every((v) => Number.isFinite(v));

  let textureBytes = 0;
  for (const tex of seenTextures) {
    const img = tex.image as { width?: number; height?: number } | undefined;
    const w = img?.width ?? 0;
    const h = img?.height ?? 0;
    textureBytes += Math.ceil((w * h * 4 * 4) / 3);
  }

  return {
    triangles,
    drawCalls: meshCount,
    meshCount,
    standinCount,
    textureCount: seenTextures.size,
    textureBytes,
    bbox: {
      min: [box.min.x, box.min.y, box.min.z],
      max: [box.max.x, box.max.y, box.max.z],
      size: [size.x, size.y, size.z],
      isFinite: isFiniteBbox,
    },
  };
}
