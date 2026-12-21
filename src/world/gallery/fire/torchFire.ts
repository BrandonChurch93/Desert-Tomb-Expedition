// True procedural wall-torch fire for Area 7 (The gallery of kings):
// Multi-layer 3D licking flame tongues, rising ember sparks, soft smoke thread, heat shimmer haze,
// and pillar-hugging soot behind each torch — all driven by evaluateGalleryTorchFire(tick, seed, torchIndex).
// The flame, glow, smoke, haze and spark pixels are read from the ONE shared flame-and-glow map set
// (public/assets/shared/flame, rendered in Blender by pipeline/shared/bake_flame_maps.py, loaded once per page by
// src/hands/flameMaps.ts and shared with the carried torch); the shaders here only move, tint and blend those maps.
// The shapes they are drawn on (the flame's five shells, the smoke's and the hot air's columns, the soot's arc on
// the pillar and the glow's ball) are one model made in Blender (public/assets/gallery/air/torch_fire_shapes.glb,
// pipeline/blender/gallery_hall/make_torch_fire_shapes.py): the page has no shape of its own. The sparks are small
// cards, one model made in Blender too (public/assets/gallery/air/torch_spark_cards.glb,
// pipeline/blender/gallery_hall/make_torch_spark_cards.py).
// Zero Math.random, zero wall clock, zero filmed-flame textures, zero constant light floor.
// (kit/03-METHOD.md, Fire gold and dust; kit/04-LOOK.md, 2, line 6)

import * as THREE from 'three';
import { getSharedFlameMaps } from '../../../hands/flameMaps';
import { GALLERY_LIGHTING_CONFIG } from '../lighting';
import { GALLERY_AREA_ID, GALLERY_TORCHES, GALLERY_UNIT } from '../spec';
import { evaluateGalleryTorchFire, hash01, TORCH_CATCH_TICKS, type TorchFireState } from './flicker';

const SPARKS_PER_TORCH = 32;

/** One slot a wall torch in each of the fire's nine meshes: slot i is torch i of GALLERY_TORCHES, always. */
const TORCH_SLOTS = GALLERY_TORCHES.length;

/**
 * A slot's own matrix turns a facing the way three's own instancing does: the slot's scale is taken out, so a
 * stretched flame's facing stays what it was when each fire was a mesh of its own.
 */
const SLOT_FACING_GLSL = /* glsl */ `
  vec3 slotFacing(vec3 n) {
    mat3 im = mat3(instanceMatrix);
    n /= vec3(dot(im[0], im[0]), dot(im[1], im[1]), dot(im[2], im[2]));
    return im * n;
  }
`;

/**
 * The shapes of a wall torch's fire (parts row gallery.wall-torches-in-holders) as
 * pipeline/blender/gallery_hall/make_torch_fire_shapes.py makes them: one model, one mesh a shape, each with its
 * points and its triangles as counted here. The page has no shape of its own: with no model, no fire is drawn. Any
 * other model is refused.
 */
export const GALLERY_TORCH_FIRE_SHAPES = {
  // written from the architecture folder, where the loader reads
  glb: '../air/torch_fire_shapes.glb',
  /** Each shape's name in the model, with its points and its triangles. */
  shapes: {
    gallery_torch_flame_outer: [529, 968],
    gallery_torch_flame_mid: [441, 800],
    gallery_torch_flame_lick: [361, 648],
    gallery_torch_flame_lick2: [323, 576],
    gallery_torch_flame_core: [399, 720],
    gallery_torch_smoke: [285, 504],
    gallery_torch_haze: [225, 392],
    gallery_torch_soot_arc: [195, 336],
    gallery_torch_glow_ball: [219, 352],
  },
} as const;

export type GalleryTorchFireShapeName = keyof typeof GALLERY_TORCH_FIRE_SHAPES.shapes;

/** The torch fire's shapes as they were made in Blender, by name. */
export type GalleryTorchFireShapesMade = Readonly<Record<GalleryTorchFireShapeName, THREE.BufferGeometry>>;

// Every mesh of a torch's fire hung so far that has no shape yet, by the name of the shape it takes
// (createGalleryTorchFires adds its own, dispose takes them out).
const TORCH_FIRE_AWAITING_SHAPES = new Set<THREE.Mesh>();

// What a mesh of the rig does when its shape is hung: it takes the shape's middle as the place it is sorted by.
const TORCH_FIRE_ON_SHAPE = new WeakMap<THREE.Object3D, (shape: THREE.BufferGeometry) => void>();

/**
 * What a mesh holds until its made shape is hung: no point at all, so nothing is drawn. It names the three things a
 * made shape has (place, facing, UV), each empty, so that the renderer picks for a waiting mesh the very program it
 * uses once the shape is hung.
 */
function noShapeYet(): THREE.BufferGeometry {
  const none = new THREE.BufferGeometry();
  none.setAttribute('position', new THREE.BufferAttribute(new Float32Array(0), 3));
  none.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(0), 3));
  none.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(0), 2));
  return none;
}

/** Reads the made shapes out of the model's scene; refuses any but what the script makes. */
export function readGalleryTorchFireShapes(scene: THREE.Object3D): GalleryTorchFireShapesMade {
  const S = GALLERY_TORCH_FIRE_SHAPES;
  const names = Object.keys(S.shapes) as GalleryTorchFireShapeName[];
  let meshes = 0;
  scene.traverse((child) => {
    if (child instanceof THREE.Mesh) meshes++;
  });
  const made: Partial<Record<GalleryTorchFireShapeName, THREE.BufferGeometry>> = {};
  for (const name of names) {
    const mesh = scene.getObjectByName(name) as THREE.Mesh | undefined;
    const geometry = mesh?.geometry;
    const has = geometry?.attributes;
    const [points, triangles] = S.shapes[name];
    // its points and its triangles, a UV set and a facing, where it was made, and nothing else that would ask a
    // program of its own
    if (
      !mesh ||
      !geometry ||
      has?.position?.count !== points ||
      geometry.index?.count !== triangles * 3 ||
      !has.uv ||
      !has.normal ||
      Object.keys(has).length !== 3 ||
      mesh.position.lengthSq() !== 0 ||
      !mesh.quaternion.equals(new THREE.Quaternion()) ||
      !mesh.scale.equals(new THREE.Vector3(1, 1, 1))
    ) {
      continue;
    }
    made[name] = geometry;
  }
  if (meshes !== names.length || names.some((name) => !made[name])) {
    throw new Error(`gallery torch fire: ${S.glb} is not the model as it was made`);
  }
  return made as GalleryTorchFireShapesMade;
}

/** Hangs the made shapes on every mesh of a torch's fire that waits for one. */
export function hangGalleryTorchFireShapes(made: GalleryTorchFireShapesMade): void {
  for (const mesh of TORCH_FIRE_AWAITING_SHAPES) {
    mesh.geometry.dispose();
    mesh.geometry = made[mesh.name as GalleryTorchFireShapeName];
    TORCH_FIRE_ON_SHAPE.get(mesh)?.(mesh.geometry);
  }
  TORCH_FIRE_AWAITING_SHAPES.clear();
}

/**
 * The wall torches' rising sparks (parts row gallery.wall-torches-in-holders) as
 * pipeline/blender/gallery_hall/make_torch_spark_cards.py makes them: one model, one mesh of small square cards. The
 * page has no card of its own: with no model, no spark is drawn. Any other model is refused.
 */
export const GALLERY_TORCH_SPARK_CARDS = {
  // written from the architecture folder, where the loader reads
  glb: '../air/torch_spark_cards.glb',
  mesh: 'gallery_torch_spark_cards',
  /** 16 torches x 32 sparks, each a card of four points and two triangles. */
  cards: GALLERY_TORCHES.length * SPARKS_PER_TORCH,
} as const;

// Every sparks mesh hung so far that has no cards yet, with the seed its sparks' numbers come from
// (createGalleryTorchFires adds its own, dispose takes it out).
const TORCH_SPARKS_AWAITING_CARDS = new Set<{ readonly mesh: THREE.Mesh; readonly seed: number }>();

/**
 * What the sparks mesh holds until the made cards are hung: no point at all, so nothing is drawn. It names what the
 * hung cards have, each empty, so that the renderer picks for the waiting mesh the very program it uses afterwards.
 */
function noSparkCardsYet(): THREE.BufferGeometry {
  const none = new THREE.BufferGeometry();
  none.setAttribute('position', new THREE.BufferAttribute(new Float32Array(0), 3));
  none.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(0), 2));
  none.setAttribute('aOrigin', new THREE.BufferAttribute(new Float32Array(0), 3));
  none.setAttribute('aParams', new THREE.BufferAttribute(new Float32Array(0), 4));
  none.setAttribute('aTorchIdx', new THREE.BufferAttribute(new Float32Array(0), 1));
  none.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, -0.5, -88), 28);
  return none;
}

/**
 * Reads the made spark cards out of a loaded torch_spark_cards.glb: the model's own mesh, with its place, its UV set
 * and the numbers each point carries (its torch's cup, its torch, which of the torch's sparks it is). Refuses any but
 * what the script makes.
 */
export function readGalleryTorchSparkCards(scene: THREE.Object3D): THREE.BufferGeometry {
  const S = GALLERY_TORCH_SPARK_CARDS;
  let meshes = 0;
  scene.traverse((child) => {
    if (child instanceof THREE.Mesh) meshes++;
  });
  const mesh = scene.getObjectByName(S.mesh) as THREE.Mesh | undefined;
  const geometry = mesh?.geometry;
  const has = geometry?.attributes;
  const points = S.cards * 4;
  if (
    meshes !== 1 ||
    !mesh ||
    !geometry ||
    has?.position?.count !== points ||
    has.uv?.count !== points ||
    has._spark_origin?.count !== points ||
    has._spark_torch_idx?.count !== points ||
    has._spark_k?.count !== points ||
    geometry.index?.count !== S.cards * 6 ||
    mesh.position.lengthSq() !== 0 ||
    !mesh.quaternion.equals(new THREE.Quaternion()) ||
    !mesh.scale.equals(new THREE.Vector3(1, 1, 1))
  ) {
    throw new Error(`gallery torch fire: ${S.glb} is not the model as it was made`);
  }
  return geometry;
}

/**
 * The made cards as one sparks mesh draws them: the model's own points, triangles and UV set, each point's cup and
 * torch under the names the sparks' program reads them by, and each spark's own four numbers (phase, speed, drift,
 * size), worked out from the seed, the spark's torch and which of its torch's sparks it is, as they always were.
 */
function sparkCardsForSeed(made: THREE.BufferGeometry, seed: number): THREE.BufferGeometry {
  const torchIdx = made.getAttribute('_spark_torch_idx');
  const sparkK = made.getAttribute('_spark_k');
  const params = new Float32Array(torchIdx.count * 4);
  for (let i = 0; i < torchIdx.count; i++) {
    const n = Math.round(torchIdx.getX(i)) * 97 + Math.round(sparkK.getX(i));
    params[i * 4 + 0] = hash01(seed, n, 11);
    params[i * 4 + 1] = hash01(seed, n, 23);
    params[i * 4 + 2] = 0.45 + 0.75 * hash01(seed, n, 37);
    params[i * 4 + 3] = 0.028 + 0.028 * hash01(seed, n, 53);
  }
  const cards = new THREE.BufferGeometry();
  cards.setIndex(made.index);
  cards.setAttribute('position', made.getAttribute('position'));
  cards.setAttribute('uv', made.getAttribute('uv'));
  cards.setAttribute('aOrigin', made.getAttribute('_spark_origin'));
  cards.setAttribute('aParams', new THREE.BufferAttribute(params, 4));
  cards.setAttribute('aTorchIdx', torchIdx);
  cards.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, -0.5, -88), 28);
  return cards;
}

/** Hangs the made spark cards on every sparks mesh that waits for them. */
export function hangGalleryTorchSparkCards(made: THREE.BufferGeometry): void {
  for (const waiting of TORCH_SPARKS_AWAITING_CARDS) {
    waiting.mesh.geometry.dispose();
    waiting.mesh.geometry = sparkCardsForSeed(made, waiting.seed);
  }
  TORCH_SPARKS_AWAITING_CARDS.clear();
}

const FLAME_VERT = /* glsl */ `
  // one torch a slot: x = phase, y = heat, z and w = sway (the flicker's own numbers, each torch its own)
  uniform vec4 uTorch[${TORCH_SLOTS}];
  uniform float uSeedOf[${TORCH_SLOTS}];
  uniform float uHeight;
  uniform float uWobble;
  varying float vH;
  varying float vAngle;
  varying vec3 vNormalView;
  varying vec3 vViewDir;
  varying vec3 vLocalPos;
  // this torch's phase, seed and heat, handed on unchanged to every pixel of its flame
  flat varying vec3 vFire;
  ${SLOT_FACING_GLSL}
  void main() {
    vec4 torch = uTorch[gl_InstanceID];
    float uPhase = torch.x;
    float uSeed = uSeedOf[gl_InstanceID];
    vec2 uSway = torch.zw;
    vFire = vec3(uPhase, uSeed, torch.y);
    vec3 p = position;
    float h = clamp(p.y / max(uHeight, 0.001), 0.0, 1.0);
    vH = h;
    vAngle = atan(p.z, p.x);

    // Multi-frequency licking tongues & curl displacement (irrational ratios, never loops)
    float ph = uPhase + uSeed * 1.37;
    float cX = sin(h * 6.4 - ph * 1.4142) * 0.58 + cos(h * 12.1 - ph * 2.2361) * 0.42;
    float cZ = cos(h * 5.7 - ph * 1.7321) * 0.58 + sin(h * 10.9 - ph * 2.6458) * 0.42;
    float tongue = ( 1.0 + 0.46 * sin(h * 9.5 - ph * 2.1 + vAngle * 3.0) * smoothstep(0.10, 0.85, h) ) * mix(1.0, 0.74, smoothstep(0.35, 1.0, h));
    float tipBend = pow(h, 1.38);

    p.x = p.x * tongue + (cX * uWobble + uSway.x) * tipBend;
    p.z = p.z * tongue + (cZ * uWobble + uSway.y) * tipBend;
    vLocalPos = p;

    vec4 mvPos = modelViewMatrix * (instanceMatrix * vec4(p, 1.0));
    vNormalView = normalize(normalMatrix * slotFacing(normal));
    vViewDir = normalize(-mvPos.xyz);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const FLAME_FRAG = /* glsl */ `
  uniform vec3 uColorBase;
  uniform vec3 uColorMid;
  uniform vec3 uColorTip;
  uniform float uOpacity;
  uniform float uIntensityScale;
  uniform sampler2D uFlameMap;
  uniform sampler2D uGlowMap;
  varying float vH;
  varying float vAngle;
  varying vec3 vNormalView;
  varying vec3 vViewDir;
  varying vec3 vLocalPos;
  flat varying vec3 vFire;

  void main() {
    float uPhase = vFire.x;
    float uSeed = vFire.y;
    float uHeat = vFire.z;
    vec3 N = normalize(vNormalView);
    vec3 V = normalize(vViewDir);
    float ndv = abs(dot(N, V));
    // across the tongue as the camera sees it: -1 at one silhouette edge, +1 at the other
    vec3 rightV = normalize(cross(vec3(0.0, 1.0, 0.0), V));
    float side = clamp(dot(N, rightV), -1.0, 1.0);

    // The flame is the shared tongue map (base at v = 0.06, tip at v = 0.88), seen through two windows that sway and
    // lift at rates with irrational ratios (never loops), with the shared glow map over its heart
    float ph = uPhase * 1.45 + uSeed * 2.11;
    float swayA = 0.050 * sin(ph * 1.4142 + vH * 4.5) * vH;
    float swayB = 0.042 * cos(ph * 2.2361 + vH * 6.2 + uSeed) * vH;
    float liftA = 0.030 * sin(ph * 1.7321);
    float liftB = 0.026 * cos(ph * 2.6458 + uSeed * 1.3);
    vec2 uvA = vec2(clamp(0.5 + side * 0.30 + swayA, 0.02, 0.98), clamp(vH * 0.84 + 0.055 - liftA, 0.02, 0.98));
    vec2 uvB = vec2(clamp(0.5 - side * 0.27 + swayB, 0.02, 0.98), clamp(vH * 0.78 + 0.075 - liftB, 0.02, 0.98));
    vec2 uvG = vec2(clamp(0.5 + side * 0.40, 0.02, 0.98), clamp(0.5 + (vH - 0.36) * 0.85, 0.02, 0.98));
    vec4 tongueA = texture2D(uFlameMap, uvA);
    vec4 tongueB = texture2D(uFlameMap, uvB);
    vec4 glow = texture2D(uGlowMap, uvG);

    vec3 mapRgb = mix(tongueA.rgb, tongueB.rgb, 0.35) + glow.rgb * glow.a * 0.25;
    float mapAlpha = clamp(max(tongueA.a, tongueB.a * 0.85) + glow.a * 0.20, 0.0, 1.0);

    // Soft feathered organic Fresnel contour with AdditiveBlending -> zero hard petal silhouettes
    float edgeSoft = pow(clamp(ndv, 0.0, 1.0), 1.5);

    // The layer's own tint (pale heart -> orange body -> red ONLY at the tips) and the torch's heat scale what the
    // maps hold; they draw nothing of their own
    vec3 tint = mix(uColorBase, uColorMid, smoothstep(0.10, 0.44, vH));
    tint = mix(tint, uColorTip, smoothstep(0.4, 0.76, vH));
    vec3 col = mapRgb * tint * (0.88 + 0.24 * uHeat) * uIntensityScale;

    float baseFade = smoothstep(0.0, 0.10, vH);
    float alpha = edgeSoft * baseFade * mapAlpha * uOpacity;
    if (alpha < 0.008) discard;

    gl_FragColor = vec4(col * alpha, alpha);
  }
`;

const SMOKE_VERT = /* glsl */ `
  uniform vec4 uTorch[${TORCH_SLOTS}];
  uniform float uSeedOf[${TORCH_SLOTS}];
  uniform float uOpacityOf[${TORCH_SLOTS}];
  uniform float uHeight;
  varying float vH;
  varying vec3 vNormalView;
  varying vec3 vViewDir;
  // this torch's phase, seed and how thick its smoke is
  flat varying vec3 vFire;
  ${SLOT_FACING_GLSL}
  void main() {
    vec4 torch = uTorch[gl_InstanceID];
    float uPhase = torch.x;
    float uSeed = uSeedOf[gl_InstanceID];
    vec2 uSway = torch.zw;
    vFire = vec3(uPhase, uSeed, uOpacityOf[gl_InstanceID]);
    vec3 p = position;
    float h = clamp(p.y / max(uHeight, 0.001), 0.0, 1.0);
    vH = h;
    float ph = uPhase * 0.52 + uSeed * 1.71;
    // Lazy curling smoke thread rising into the ceiling air
    p.x += (sin(h * 5.0 - ph * 1.4142) * 0.055 + uSway.x * 1.5) * pow(h, 0.85);
    p.z += (cos(h * 4.4 - ph * 1.7321) * 0.048 + uSway.y * 1.5) * pow(h, 0.85);
    vec4 mvPos = modelViewMatrix * (instanceMatrix * vec4(p, 1.0));
    vNormalView = normalize(normalMatrix * slotFacing(normal));
    vViewDir = normalize(-mvPos.xyz);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const SMOKE_FRAG = /* glsl */ `
  uniform sampler2D uSmokeMap;
  varying float vH;
  varying vec3 vNormalView;
  varying vec3 vViewDir;
  flat varying vec3 vFire;

  void main() {
    float uPhase = vFire.x;
    float uSeed = vFire.y;
    float uOpacity = vFire.z;
    vec3 N = normalize(vNormalView);
    vec3 V = normalize(vViewDir);
    float ndv = abs(dot(N, V));
    float edge = pow(clamp(ndv, 0.0, 1.0), 1.45);
    vec3 rightV = normalize(cross(vec3(0.0, 1.0, 0.0), V));
    float side = clamp(dot(N, rightV), -1.0, 1.0);
    // The smoke is the shared smoke map, seen through two windows that slide over it as the thread rises
    float ph = uPhase * 0.70 + uSeed * 2.3;
    vec2 uvA = vec2(0.5 + side * 0.30 + 0.05 * sin(ph * 1.414 + vH * 3.0), 0.5 + (vH - 0.5) * 0.62 - 0.07 * sin(ph * 0.618));
    vec2 uvB = vec2(0.5 - side * 0.24 + 0.04 * cos(ph * 2.236 + uSeed), 0.5 + (vH - 0.42) * 0.48 + 0.06 * cos(ph * 0.414 + 1.7));
    vec4 smokeA = texture2D(uSmokeMap, uvA);
    vec4 smokeB = texture2D(uSmokeMap, uvB);
    float wisp = clamp(smokeA.a * 1.9 + smokeB.a * 1.4, 0.0, 1.0);
    float fadeIn = smoothstep(0.0, 0.15, vH);
    float fadeOut = 1.0 - smoothstep(0.32, 1.0, vH);
    float alpha = edge * fadeIn * fadeOut * wisp * uOpacity;
    if (alpha < 0.005) discard;
    // Warm fire-underlit near the flame tip, cooling to dark charcoal above: a tint over the map's own soot colour
    vec3 col = mix(smokeA.rgb, smokeB.rgb, 0.4) * mix(vec3(0.62, 0.38, 0.22), vec3(0.12, 0.12, 0.13), smoothstep(0.0, 0.42, vH));
    gl_FragColor = vec4(col, alpha);
  }
`;

const HEAT_HAZE_VERT = /* glsl */ `
  uniform vec4 uTorch[${TORCH_SLOTS}];
  uniform float uSeedOf[${TORCH_SLOTS}];
  uniform float uOpacityOf[${TORCH_SLOTS}];
  uniform float uHeight;
  varying float vH;
  varying vec3 vNormalView;
  varying vec3 vViewDir;
  // this torch's phase, seed and how strong its shimmer is
  flat varying vec3 vFire;
  ${SLOT_FACING_GLSL}
  void main() {
    float uPhase = uTorch[gl_InstanceID].x;
    float uSeed = uSeedOf[gl_InstanceID];
    vFire = vec3(uPhase, uSeed, uOpacityOf[gl_InstanceID]);
    vec3 p = position;
    float h = clamp(p.y / max(uHeight, 0.001), 0.0, 1.0);
    vH = h;
    float ph = uPhase * 2.1 + uSeed * 2.9;
    float ripple = sin(h * 15.0 - ph * 1.732) * 0.014 + cos(h * 23.0 - ph * 2.449) * 0.009;
    p.x += ripple * sin(h * 3.14159);
    p.z += ripple * cos(h * 3.14159);
    vec4 mvPos = modelViewMatrix * (instanceMatrix * vec4(p, 1.0));
    vNormalView = normalize(normalMatrix * slotFacing(normal));
    vViewDir = normalize(-mvPos.xyz);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const HEAT_HAZE_FRAG = /* glsl */ `
  uniform sampler2D uGlowMap;
  varying float vH;
  varying vec3 vNormalView;
  varying vec3 vViewDir;
  flat varying vec3 vFire;

  void main() {
    float uPhase = vFire.x;
    float uSeed = vFire.y;
    float uOpacity = vFire.z;
    vec3 N = normalize(vNormalView);
    vec3 V = normalize(vViewDir);
    float ndv = abs(dot(N, V));
    // Subtle shimmering thermal convection rim directly above the flame
    float rim = pow(1.0 - clamp(ndv, 0.0, 1.0), 1.35) * pow(clamp(ndv, 0.0, 1.0), 0.75);
    vec3 rightV = normalize(cross(vec3(0.0, 1.0, 0.0), V));
    float side = clamp(dot(N, rightV), -1.0, 1.0);
    // The shimmer is the shared glow map, its window rippling up and down with the heat
    float ph = uPhase * 2.5 + uSeed * 3.1;
    vec2 uvG = vec2(0.5 + side * 0.20, 0.5 + (vH - 0.5) * 0.34 + 0.07 * sin(ph * 0.7071 + ndv * 3.0));
    vec4 glow = texture2D(uGlowMap, uvG);
    float env = smoothstep(0.0, 0.20, vH) * (1.0 - smoothstep(0.45, 1.0, vH));
    float alpha = rim * env * glow.a * 1.3 * uOpacity;
    if (alpha < 0.003) discard;
    vec3 col = glow.rgb * vec3(1.0, 0.72, 0.42);
    gl_FragColor = vec4(col, alpha);
  }
`;

const SOOT_ARC_MAP_URL = '/assets/gallery/fire/soot_arc_rgba.png';

const SPARK_VERT = /* glsl */ `
  attribute vec3 aOrigin;
  attribute vec4 aParams; // x = phaseOffset, y = riseSpeed, z = driftAmp, w = size
  attribute float aTorchIdx;
  uniform float uTimeS;
  uniform float uSeed;
  uniform float uLit[16];
  uniform float uFlicker[16];
  uniform vec4 uViewport; // the picture being drawn into, in pixels: its corner (x, y) and its size (z, w)
  uniform float uGrid; // how many steps to a pixel the rasterizer places a point by (16 with 4 sub-pixel bits)
  varying float vLife;
  varying float vHot;
  varying vec3 vCard; // the card on screen: its middle (x, y) and its side (z), in pixels

  void main() {
    vCard = vec3(0.0, 0.0, 1.0);
    int idx = int(aTorchIdx + 0.5);
    float lit = uLit[idx];
    float flk = uFlicker[idx];
    if (lit < 0.01) {
      vLife = 1.0;
      vHot = 0.0;
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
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
    // The card stands square to the screen about the spark's place, as many pixels across as the point it replaces
    // was: 1.5 at least, 6 at most. The made card's own UV (torch_spark_cards.glb) says which corner this is:
    // (0, 0) the top left, (1, 1) the bottom right.
    float side = clamp(sizePx, 1.5, 6.0);
    vec2 corner = vec2(uv.x * 2.0 - 1.0, 1.0 - uv.y * 2.0);
    // the card's middle on screen, on the rasterizer's sub-pixel grid, where a point's own coordinate is counted from
    vec2 mid = floor((gl_Position.xy / gl_Position.w * 0.5 + 0.5) * uViewport.zw * uGrid + 0.5) / uGrid;
    vCard = vec3(uViewport.xy + mid, side);
    gl_Position.xy += corner * (side / uViewport.zw) * gl_Position.w;
  }
`;

const SPARK_FRAG = /* glsl */ `
  uniform sampler2D uGlowMap;
  varying float vLife;
  varying float vHot;
  varying vec3 vCard;

  void main() {
    // where this pixel lies on the card, as the card's UV runs ((0, 0) its top left corner, (1, 1) its bottom
    // right), worked out from the card's middle and side, which is how a point's own coordinate is worked out
    vec2 at = vec2(0.5) + vec2(gl_FragCoord.x - vCard.x, vCard.y - gl_FragCoord.y) / vCard.z;
    vec2 d = at * 2.0 - 1.0;
    float r2 = dot(d, d);
    if (r2 >= 1.0) discard;
    // Each spark is the heart of the shared glow map, laid on the made card; the mask keeps an exact zero at the
    // card's boundary so torch sparks stay soft luminous points even at close cameras
    vec4 glow = texture2D(uGlowMap, vec2(0.5) + d * 0.2);
    float edge = pow(max(0.0, 1.0 - r2), 2.4);
    float core = glow.a * edge;
    float fade = smoothstep(0.0, 0.07, vLife) * (1.0 - smoothstep(0.45, 1.0, vLife));
    // Hot yellow-gold ember -> vivid orange -> deep crimson fade: a tint over the map's own colour
    vec3 tint = mix(vec3(2.4, 1.75, 0.75), vec3(1.75, 0.48, 0.05), smoothstep(0.05, 0.52, vLife));
    tint = mix(tint, vec3(0.85, 0.12, 0.02), smoothstep(0.48, 0.95, vLife));
    gl_FragColor = vec4(glow.rgb * tint * vHot, core * fade);
  }
`;

/** One shape of the fire for all the torches: one mesh, a slot a torch, and where each slot hangs when its torch burns. */
interface FireBatch {
  readonly mesh: THREE.InstancedMesh;
  /** Each slot's matrix on its own torch (16 numbers a slot), as the rig is made. */
  readonly homes: Float32Array;
  /**
   * Seats the place the mesh is sorted by among the see-through things of its draw order: the middle of the shape as
   * it hangs on a torch (`wide` and `tall`: the size the flame has there this tick), taken over all the torches. Each
   * torch's own mesh was sorted by that same middle, so two shapes of one draw order (glow and smoke, core and haze)
   * keep, on every torch, the order they had, whichever way the camera looks.
   */
  seat(wide: number, tall: number): void;
}

export interface GalleryTorchFiresRig {
  readonly group: THREE.Group;
  readonly states: TorchFireState[];
  /** Resolves once the Blender-rendered pillar soot-arc RGBA map has loaded (immediate in Node). */
  readonly sootReady: Promise<void>;
  /** Updates all 16 torches from (litFlags, tick, litSinceTick?) and returns per-torch fire states. */
  readonly update: (
    litFlags: readonly boolean[],
    tick: number,
    litSinceTicks?: readonly number[],
  ) => readonly TorchFireState[];
  readonly dispose: () => void;
  /** Resolves once the shared flame-and-glow maps have loaded (at once where there is no browser). */
  readonly flameMapsReady: Promise<void>;
}

/**
 * How the soft glow ball round each torch flame falls away from its middle to its rim, as GLSL over `ndv` (1 where
 * the ball faces the camera, 0 at its rim). The cube reaches zero at the rim with no slope left, so the ball has no
 * outline. It used to be `smoothstep(0.0, 0.3, ndv)`, which stayed at full strength over the inner 95% of the
 * ball's radius and fell to nothing in the last 5%: a flat round disc with a hard edge, plain behind the two
 * end-wall torches against the blue wall.
 */
export const TORCH_GLOW_FALLOFF_GLSL = '(ndv * ndv * ndv)';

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
  // The one shared flame-and-glow set, cached for the page and owned by src/hands/flameMaps.ts (never disposed here)
  const flameMaps = getSharedFlameMaps();

  const disposables: Array<{ dispose(): void }> = [];
  const states: TorchFireState[] = GALLERY_TORCHES.map((t) =>
    evaluateGalleryTorchFire(0, seed, t.index, false),
  );

  // One mesh of each shape for all 16 torches, a slot a torch (9 draws for the whole hall's fires, where each torch's
  // nine shapes used to be a draw each) — compact LOOK-proportioned leaping tongues + widened luminous core + soft
  // glow halo (the shapes are the made model's, torch_fire_shapes.glb, built in Blender 4.5.17: read with the rest of
  // the made air and hung by the hall's loader, hangGalleryTorchFireShapes above. Until then, and where the model is
  // not read, nothing is drawn on a mesh: the page has only where each shape hangs and what is drawn on it).
  // Slot i is torch i and stays on it: a torch that is out keeps its slot, drawn at no size (so at no pixel), and a
  // mesh draws only as far as the last burning torch. Nothing is drawn at all while no torch burns.
  type Torch = (typeof GALLERY_TORCHES)[number];
  const cupOf = (t: Torch): [number, number, number] => {
    const inwardSign = t.side === 'left' ? 1 : -1;
    // Measured torch.glb top cup center: local (-0.0084, +0.44, 0) at placement (x, -1.5, z)
    // Seat flame root inside cup bowl at y = -1.11 (0.05 m below rim)
    return [t.firePoint[0] - inwardSign * 0.008, t.firePoint[1] - 0.11, t.firePoint[2]];
  };
  // What holds every torch's fire whole, wherever it sways or stretches: the row of fire points with room to spare
  // on every side (soot arc on the pillar 0.55 m out, glow ball 0.56 m round, smoke thread to 1.9 m above the cup).
  // A mesh is drawn whenever any of it may be in view, so no torch's fire is dropped while that torch is in view.
  const reach = new THREE.Box3();
  const point = new THREE.Vector3();
  for (const t of GALLERY_TORCHES) reach.expandByPoint(point.set(t.firePoint[0], t.firePoint[1], t.firePoint[2]));
  reach.min.x -= 1.5;
  reach.max.x += 1.5;
  reach.min.y -= 1.2;
  reach.max.y += 3.0;
  reach.min.z -= 1.5;
  reach.max.z += 1.5;
  const reachRound = reach.getBoundingSphere(new THREE.Sphere());

  const waitingShapes: THREE.Mesh[] = [];
  const place = new THREE.Matrix4();
  const at = new THREE.Vector3();
  const turn = new THREE.Quaternion();
  const size = new THREE.Vector3();
  const batched = (
    name: GalleryTorchFireShapeName,
    material: THREE.Material,
    renderOrder: number,
    ofThePart: boolean,
    /** Sets `at`, `turn` and `size` to where the shape hangs on one torch. */
    hang: (t: Torch) => void,
  ): FireBatch => {
    const mesh = new THREE.InstancedMesh(noShapeYet(), material, TORCH_SLOTS);
    mesh.name = name;
    mesh.renderOrder = renderOrder;
    mesh.userData = ofThePart
      ? { standin: false, areaId: GALLERY_AREA_ID, unit: GALLERY_UNIT, partId: 'gallery.wall-torches-in-holders' }
      : { standin: false, areaId: GALLERY_AREA_ID, unit: GALLERY_UNIT };
    const homes = new Float32Array(TORCH_SLOTS * 16);
    GALLERY_TORCHES.forEach((t, i) => {
      turn.identity();
      size.set(1, 1, 1);
      hang(t);
      place.compose(at, turn, size).toArray(homes, i * 16);
    });
    mesh.instanceMatrix.array.set(homes);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    // no torch burns yet
    mesh.count = 0;
    mesh.visible = false;
    mesh.boundingBox = reach.clone();
    const round = reachRound.clone();
    mesh.boundingSphere = round;
    // the slots' matrices taken together: what it does to a point is the mean of what the 16 do to it
    const meanHome = new THREE.Matrix4();
    for (let k = 0; k < 16; k++) {
      let sum = 0;
      for (let i = 0; i < TORCH_SLOTS; i++) sum += homes[i * 16 + k];
      meanHome.elements[k] = sum / TORCH_SLOTS;
    }
    let middle: THREE.Vector3 | null = null;
    const seat = (wide: number, tall: number): void => {
      if (!middle) return;
      round.center.set(middle.x * wide, middle.y * tall, middle.z * wide).applyMatrix4(meanHome);
      // still round every torch's fire, wherever the middle sits
      round.radius = reachRound.radius + round.center.distanceTo(reachRound.center);
    };
    TORCH_FIRE_ON_SHAPE.set(mesh, (shape) => {
      if (shape.boundingSphere === null) shape.computeBoundingSphere();
      middle = shape.boundingSphere!.center.clone();
      seat(1, 1);
    });
    waitingShapes.push(mesh);
    TORCH_FIRE_AWAITING_SHAPES.add(mesh);
    group.add(mesh);
    disposables.push({ dispose: () => mesh.dispose() });
    return { mesh, homes, seat };
  };
  /** Puts slot `i` on its torch, or (out) leaves it there at no size. */
  const setSlot = (batch: FireBatch, i: number, burning: boolean): void => {
    const array = batch.mesh.instanceMatrix.array;
    const o = i * 16;
    if (burning) {
      for (let k = 0; k < 16; k++) array[o + k] = batch.homes[o + k];
    } else {
      for (let k = 0; k < 11; k++) array[o + k] = 0;
    }
  };
  /** One number a slot for a program: each torch's own. */
  const eachTorch = (of: (t: Torch) => number): Float32Array => Float32Array.from(GALLERY_TORCHES, of);
  const seedOf = (t: Torch): number => (seed % 1000) * 0.7319 + t.index * 2.399963 + 1.17;
  // What every torch's flicker hands its fire each tick, a slot a torch: phase, heat and the two sways
  const torchSlots = new Float32Array(TORCH_SLOTS * 4);
  // Shared MeshBasicMaterial driven by the Blender Cycles volumetric soot-arc RGBA map
  const sharedSootMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    blending: THREE.NormalBlending,
    side: THREE.FrontSide,
  });
  let disposed = false;
  let sootTex: THREE.Texture | null = null;
  const sootReady: Promise<void> =
    typeof window !== 'undefined' && typeof Image !== 'undefined'
      ? new Promise<void>((resolve) => {
          new THREE.TextureLoader().load(
            SOOT_ARC_MAP_URL,
            (tex) => {
              if (disposed) {
                tex.dispose();
                resolve();
                return;
              }
              tex.colorSpace = THREE.SRGBColorSpace;
              tex.wrapS = THREE.ClampToEdgeWrapping;
              tex.wrapT = THREE.ClampToEdgeWrapping;
              tex.minFilter = THREE.LinearMipmapLinearFilter;
              tex.magFilter = THREE.LinearFilter;
              tex.needsUpdate = true;
              sootTex = tex;
              sharedSootMat.map = tex;
              sharedSootMat.opacity = GALLERY_LIGHTING_CONFIG.pillarSootOpacity;
              sharedSootMat.needsUpdate = true;
              resolve();
            },
            undefined,
            () => resolve(),
          );
        })
      : Promise.resolve();
  disposables.push(sharedSootMat, {
    dispose: () => {
      for (const mesh of waitingShapes) {
        TORCH_FIRE_AWAITING_SHAPES.delete(mesh);
        mesh.geometry.dispose();
      }
    },
  });

  // Follow-Up 28 Item 2: additive luminous flames (brightest thing in the hall) with soft edges, yellow-white heart (~28%,
  // fullWhite <= 2.5%), luminous orange body, red ONLY at the tips, and a soft amber glow spilling onto air & column.
  const layerSpecs = [
    {
      shape: 'gallery_torch_flame_outer' as const,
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
      shape: 'gallery_torch_flame_mid' as const,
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
      shape: 'gallery_torch_flame_lick' as const,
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
      shape: 'gallery_torch_flame_lick2' as const,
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
      shape: 'gallery_torch_flame_core' as const,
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

  // Pillar-hugging curved soot smudge centered on the pillar axis (x = +/-3.95) facing inward toward the torch
  const soot = batched('gallery_torch_soot_arc', sharedSootMat, 3, false, (t) => {
    const inwardSign = t.side === 'left' ? 1 : -1;
    at.set(t.side === 'left' ? -3.95 : 3.95, t.firePoint[1] - 0.12, t.firePoint[2]);
    // The arc as it is made faces +Z; rotate +PI/2 for left pillar (+X toward aisle) or -PI/2 for right (-X)
    turn.setFromEuler(new THREE.Euler(0, inwardSign > 0 ? Math.PI * 0.5 : -Math.PI * 0.5, 0));
  });

  // drawn before the smoke, as each torch's own glow was before its own smoke thread in the unbatched rig
  // Soft additive amber-gold glow halo spilling warm light around the flame onto air & column (zero hard edge)
  const glowMat = new THREE.ShaderMaterial({
    vertexShader: /* glsl */ `
      varying vec3 vNormalView;
      varying vec3 vViewDir;
      ${SLOT_FACING_GLSL}
      void main() {
        vec4 mvPos = modelViewMatrix * (instanceMatrix * vec4(position, 1.0));
        vNormalView = normalize(normalMatrix * slotFacing(normal));
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      uniform sampler2D uGlowMap;
      varying vec3 vNormalView;
      varying vec3 vViewDir;
      void main() {
        vec3 N = normalize(vNormalView);
        vec3 V = normalize(vViewDir);
        float ndv = abs(dot(N, V));
        // the halo is the shared glow map laid across the ball as the camera sees it (its middle where the ball
        // faces the camera), falling away all the way from the middle to the rim (see TORCH_GLOW_FALLOFF_GLSL);
        // the amber is a tint over the map's own colour
        vec3 rightV = normalize(cross(vec3(0.0, 1.0, 0.0), V));
        vec3 upV = cross(V, rightV);
        vec4 glow = texture2D(uGlowMap, vec2(0.5) + vec2(dot(N, rightV), dot(N, upV)) * 0.15);
        float halo = glow.a * ${TORCH_GLOW_FALLOFF_GLSL} * uOpacity * 1.75;
        if (halo < 0.002) discard;
        vec3 col = glow.rgb * vec3(1.0, 0.56, 0.17) * halo;
        gl_FragColor = vec4(col, halo);
      }
    `,
    uniforms: { uOpacity: { value: 0.36 }, uGlowMap: { value: flameMaps.glow } },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.FrontSide,
  });
  const glow = batched('gallery_torch_glow_ball', glowMat, 9, true, (t) => {
    const cup = cupOf(t);
    at.set(cup[0], cup[1] + 0.34, cup[2]);
    size.set(1.0, 1.32, 1.0);
  });
  disposables.push(glowMat);

  // Thin curling smoke thread rising above the flame
  const smokeOpacity = new Float32Array(TORCH_SLOTS).fill(0.34);
  const smokeMat = new THREE.ShaderMaterial({
    vertexShader: SMOKE_VERT,
    fragmentShader: SMOKE_FRAG,
    uniforms: {
      uTorch: { value: torchSlots },
      uSeedOf: { value: eachTorch((t) => seedOf(t) + 9.3) },
      uOpacityOf: { value: smokeOpacity },
      uHeight: { value: 1.10 },
      uSmokeMap: { value: flameMaps.smoke },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
    side: THREE.DoubleSide,
  });
  const smoke = batched('gallery_torch_smoke', smokeMat, 9, false, (t) => {
    const cup = cupOf(t);
    at.set(cup[0], cup[1] + 0.55, cup[2]);
  });
  disposables.push(smokeMat);

  const flames: FireBatch[] = [];
  for (let li = 0; li < layerSpecs.length; li++) {
    const sp = layerSpecs[li];
    const material = new THREE.ShaderMaterial({
      vertexShader: FLAME_VERT,
      fragmentShader: FLAME_FRAG,
      uniforms: {
        uTorch: { value: torchSlots },
        uSeedOf: { value: eachTorch((t) => seedOf(t) + li * 2.13) },
        uHeight: { value: sp.height },
        uWobble: { value: sp.wobble },
        uColorBase: { value: new THREE.Color(sp.base) },
        uColorMid: { value: new THREE.Color(sp.mid) },
        uColorTip: { value: new THREE.Color(sp.tip) },
        uOpacity: { value: sp.opacity },
        uIntensityScale: { value: sp.intensityScale },
        uFlameMap: { value: flameMaps.tongue },
        uGlowMap: { value: flameMaps.glow },
      },
      transparent: true,
      depthWrite: false,
      blending: sp.blending,
      side: THREE.DoubleSide,
    });
    flames.push(
      batched(sp.shape, material, 10 + li, true, (t) => {
        const cup = cupOf(t);
        at.set(cup[0] + sp.offset[0], cup[1] + sp.offset[1], cup[2] + sp.offset[2]);
      }),
    );
    disposables.push(material);
  }

  // Subtle rising heat shimmer envelope directly above the flame
  const hazeOpacity = new Float32Array(TORCH_SLOTS).fill(0.14);
  const hazeMat = new THREE.ShaderMaterial({
    vertexShader: HEAT_HAZE_VERT,
    fragmentShader: HEAT_HAZE_FRAG,
    uniforms: {
      uTorch: { value: torchSlots },
      uSeedOf: { value: eachTorch((t) => seedOf(t) + 14.7) },
      uOpacityOf: { value: hazeOpacity },
      uHeight: { value: 0.85 },
      uGlowMap: { value: flameMaps.glow },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const haze = batched('gallery_torch_haze', hazeMat, 14, false, (t) => {
    const cup = cupOf(t);
    at.set(cup[0], cup[1] + 0.48, cup[2]);
  });
  disposables.push(hazeMat);

  // Which torches' slots are on their torch: the soot's (a lit torch), and the rest's (a torch that burns)
  const sootOn: Array<boolean | null> = new Array<boolean | null>(TORCH_SLOTS).fill(null);
  const fireOn: Array<boolean | null> = new Array<boolean | null>(TORCH_SLOTS).fill(null);
  const still = [smoke, glow, haze];

  // One mesh of small cards for all rising ember sparks across all 16 torches (1 draw call). The cards are the made
  // model's (torch_spark_cards.glb, built in Blender 4.5.17: read with the rest of the made air and hung by the
  // hall's loader, hangGalleryTorchSparkCards above). Until then, and where the model is not read, the mesh holds
  // no point and nothing is drawn: the page has no card of its own.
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
      uGlowMap: { value: flameMaps.glow },
      uViewport: { value: new THREE.Vector4(0, 0, 1280, 720) },
      uGrid: { value: 16 },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    // a point is drawn once, whichever way the pass winds its triangles; so is its card (drawn from the front
    // alone, one spark went missing from the Gallery look)
    side: THREE.DoubleSide,
    forceSinglePass: true,
  });
  const sparkCards = new THREE.Mesh(noSparkCardsYet(), sparkMat);
  sparkCards.name = 'gallery_torch_sparks';
  sparkCards.frustumCulled = false;
  sparkCards.renderOrder = 15;
  sparkCards.userData = { standin: false, areaId: GALLERY_AREA_ID, unit: GALLERY_UNIT };
  const sparksWaiting = { mesh: sparkCards, seed };
  TORCH_SPARKS_AWAITING_CARDS.add(sparksWaiting);
  // a card is sized in pixels, as the point it replaces was: tell the program how large the picture being drawn is
  const sparkViewport = new THREE.Vector4();
  let sparkGridRead = false;
  sparkCards.onBeforeRender = (renderer) => {
    if (!sparkGridRead) {
      // the rasterizer's own sub-pixel grid, read once
      sparkGridRead = true;
      const gl = renderer.getContext();
      const bits = gl.getParameter(gl.SUBPIXEL_BITS) as number | null;
      if (typeof bits === 'number' && bits >= 1 && bits <= 12) sparkMat.uniforms.uGrid.value = 2 ** bits;
    }
    renderer.getCurrentViewport(sparkViewport);
    (sparkMat.uniforms.uViewport.value as THREE.Vector4).copy(sparkViewport);
    sparkMat.uniformsNeedUpdate = true;
  };
  group.add(sparkCards);
  disposables.push(sparkMat, {
    dispose: () => {
      TORCH_SPARKS_AWAITING_CARDS.delete(sparksWaiting);
      sparkCards.geometry.dispose();
    },
  });

  const baseStrength = GALLERY_LIGHTING_CONFIG.torchLiveStrength;

  const update = (
    litFlags: readonly boolean[],
    tick: number,
    litSinceTicks?: readonly number[],
  ): readonly TorchFireState[] => {
    const timeS = tick / 60;
    sparkMat.uniforms.uTimeS.value = timeS;

    let sootTop = 0;
    let fireTop = 0;
    let sootMoved = false;
    let stillMoved = false;
    let flamesMoved = false;
    let burningTorches = 0;
    let widthSum = 0;
    let heightSum = 0;

    for (let i = 0; i < TORCH_SLOTS; i++) {
      const lit = Boolean(litFlags[i]);
      const elapsed =
        litSinceTicks && litSinceTicks[i] !== undefined
          ? tick - litSinceTicks[i]
          : TORCH_CATCH_TICKS;
      const st = evaluateGalleryTorchFire(tick, seed, i, lit, elapsed);
      states[i] = st;

      litArray[i] = st.catchFactor;
      flickerArray[i] = st.flicker;

      const burning = lit && st.flicker > 0.001;
      if (sootOn[i] !== lit) {
        sootOn[i] = lit;
        setSlot(soot, i, lit);
        sootMoved = true;
      }
      if (fireOn[i] !== burning) {
        fireOn[i] = burning;
        for (const batch of still) setSlot(batch, i, burning);
        if (!burning) for (const batch of flames) setSlot(batch, i, false);
        stillMoved = true;
        flamesMoved = true;
      }
      if (lit) sootTop = i + 1;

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

      if (!burning) continue;
      fireTop = i + 1;
      flamesMoved = true;

      const cf = st.catchFactor;
      const widthScale = (0.35 + 0.65 * cf) * (0.94 + 0.08 * st.heat);
      const heightScale = st.stretchY;
      burningTorches++;
      widthSum += widthScale;
      heightSum += heightScale;

      // this torch's own flicker, for its slot in every program
      torchSlots[i * 4] = st.phase;
      torchSlots[i * 4 + 1] = st.heat;
      torchSlots[i * 4 + 2] = st.swayX;
      torchSlots[i * 4 + 3] = st.swayZ;

      for (let li = 0; li < flames.length; li++) {
        const lFactor = 1.0 - li * 0.05;
        // the slot on its torch, as wide and as tall as the flame is this tick
        setSlot(flames[li], i, true);
        const array = flames[li].mesh.instanceMatrix.array;
        array[i * 16] = widthScale;
        array[i * 16 + 5] = heightScale * lFactor;
        array[i * 16 + 10] = widthScale;
      }

      smokeOpacity[i] = 0.34 * cf;
      hazeOpacity[i] = 0.16 * cf;
    }

    soot.mesh.count = sootTop;
    soot.mesh.visible = sootTop > 0;
    if (sootMoved) soot.mesh.instanceMatrix.needsUpdate = true;
    for (const batch of still) {
      batch.mesh.count = fireTop;
      batch.mesh.visible = fireTop > 0;
      if (stillMoved) batch.mesh.instanceMatrix.needsUpdate = true;
    }
    for (let li = 0; li < flames.length; li++) {
      const batch = flames[li];
      batch.mesh.count = fireTop;
      batch.mesh.visible = fireTop > 0;
      if (flamesMoved) batch.mesh.instanceMatrix.needsUpdate = true;
      // sorted by the flame's middle at the size the burning torches' flames have this tick, taken together
      if (burningTorches > 0) batch.seat(widthSum / burningTorches, (heightSum / burningTorches) * (1.0 - li * 0.05));
    }

    return states;
  };

  return {
    group,
    states,
    sootReady,
    update,
    dispose: () => {
      disposed = true;
      sootTex?.dispose();
      sootTex = null;
      for (const d of disposables) d.dispose();
    },
    flameMapsReady: flameMaps.ready,
  };
}
