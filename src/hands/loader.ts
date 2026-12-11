// Browser-side loader for MPFB v2.0.18 CC0 first-person archaeologist hands
// (public/assets/hands/hand_left.glb, hand_right.glb + shared 2048x2048 PBR maps).
// Strictly local assets under /assets/hands/; never runs in Node/Vitest (typeof window === 'undefined').

import * as THREE from 'three';
import { isPartStandIn } from '../parts/register';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { HandGripPose, HandSide } from './models';
import { HANDS_UNDER_BASKET_SHARE, NEAR_LIGHT_KNEE_CEILING, applyNearLightKnee } from './nearLightKnee';
import { createCanvasCuffTextures } from './textures';
import { fitExplorerSleeve } from './sleeve';

export const HANDS_ASSETS_BASE_URL = '/assets/hands';

export const HANDS_ASSET_URLS = {
  left: `${HANDS_ASSETS_BASE_URL}/hand_left.glb`,
  right: `${HANDS_ASSETS_BASE_URL}/hand_right.glb`,
  albedo: `${HANDS_ASSETS_BASE_URL}/hands_albedo.png`,
  normal: `${HANDS_ASSETS_BASE_URL}/hands_normal.png`,
  orm: `${HANDS_ASSETS_BASE_URL}/hands_orm.png`,
} as const;

interface MpfbGripSpec {
  // Curl radians for [index, middle, ring, pinky] across proximal (01), middle (02), distal (03)
  f01: readonly [number, number, number, number];
  f02: readonly [number, number, number, number];
  f03: readonly [number, number, number, number];
  // Thumb [01_x, 01_y, 01_z, 02_x, 03_x]
  thumb: readonly [number, number, number, number, number];
}

/** Roll, inward yaw and upward pitch (radians) of the hand for the two upright grips, and the grip's centre (m, left hand). */
export const UPRIGHT_GRIP_ROLL = 1.25;
export const UPRIGHT_GRIP_YAW = 0.22;
export const UPRIGHT_GRIP_PITCH = 0.10;
export const UPRIGHT_GRIP_CENTRE: readonly [number, number, number] = [0.002, -0.028, -0.058];

const MPFB_GRIP_SPECS: Record<HandGripPose, MpfbGripSpec> = {
  relaxed: {
    f01: [0.22, 0.28, 0.34, 0.42],
    f02: [0.24, 0.28, 0.34, 0.40],
    f03: [0.14, 0.16, 0.20, 0.24],
    thumb: [0.14, 0.12, -0.10, 0.18, 0.14],
  },
  torch: {
    // Q3 Trial 5c: snug rounded wrap around stitched leather grip with smooth pinky/ring curl
    f01: [0.96, 1.00, 0.96, 0.88],
    f02: [1.00, 1.04, 0.98, 0.88],
    f03: [0.54, 0.56, 0.52, 0.44],
    thumb: [-0.14, 0.28, 0.82, 0.42, 0.36],
  },
  prybar: {
    // Q3 Trial 2: tight power grip with balanced, organic 3-joint finger curl around the prybar cord shaft
    f01: [1.08, 1.14, 1.10, 1.02],
    f02: [1.16, 1.20, 1.16, 1.08],
    f03: [0.68, 0.72, 0.70, 0.64],
    thumb: [-0.08, 0.34, 0.92, 0.48, 0.44],
  },
  disc: {
    f01: [0.46, 0.52, 0.56, 0.62],
    f02: [0.52, 0.56, 0.60, 0.64],
    f03: [0.30, 0.34, 0.36, 0.40],
    thumb: [0.26, 0.20, -0.14, 0.30, 0.24],
  },
  key: {
    f01: [0.78, 0.98, 1.10, 1.18],
    f02: [0.84, 0.96, 1.04, 1.10],
    f03: [0.46, 0.54, 0.58, 0.62],
    thumb: [0.34, 0.26, -0.18, 0.38, 0.30],
  },
  mask: {
    f01: [0.54, 0.60, 0.64, 0.70],
    f02: [0.58, 0.62, 0.66, 0.70],
    f03: [0.34, 0.38, 0.40, 0.44],
    thumb: [0.30, 0.22, -0.16, 0.34, 0.28],
  },
  brush: {
    f01: [0.88, 0.98, 1.06, 1.14],
    f02: [0.90, 0.96, 1.02, 1.08],
    f03: [0.48, 0.54, 0.58, 0.62],
    thumb: [0.34, 0.26, -0.20, 0.40, 0.32],
  },
};

const FINGER_NAMES = ['index', 'middle', 'ring', 'pinky'] as const;

export interface LoadedMpfbHand {
  readonly side: HandSide;
  readonly group: THREE.Group;
  readonly bones: ReadonlyMap<string, THREE.Bone>;
  readonly applyPose: (pose: HandGripPose) => void;
  readonly dispose: () => void;
}

interface SharedHandsPbrBundle {
  material: THREE.MeshStandardMaterial;
  canvasCuffMaterial: THREE.MeshStandardMaterial;
  leatherCuffMaterial: THREE.MeshStandardMaterial;
  textures: THREE.Texture[];
}

let sharedMaterialPromise: Promise<SharedHandsPbrBundle> | null = null;

function loadTexture(
  loader: THREE.TextureLoader,
  url: string,
  colorSpace: THREE.ColorSpace,
  anisotropy = 1,
): Promise<THREE.Texture> {
  return new Promise((resolve, reject) => {
    loader.load(
      url,
      (tex) => {
        tex.flipY = false;
        tex.colorSpace = colorSpace;
        tex.wrapS = THREE.ClampToEdgeWrapping;
        tex.wrapT = THREE.ClampToEdgeWrapping;
        if (anisotropy > 1) tex.anisotropy = anisotropy;
        tex.needsUpdate = true;
        resolve(tex);
      },
      undefined,
      (err) => reject(err),
    );
  });
}

function getSharedHandsMaterial(): Promise<SharedHandsPbrBundle> {
  if (!sharedMaterialPromise) {
    const texLoader = new THREE.TextureLoader();
    sharedMaterialPromise = Promise.all([
      loadTexture(texLoader, HANDS_ASSET_URLS.albedo, THREE.SRGBColorSpace, 8),
      loadTexture(texLoader, HANDS_ASSET_URLS.normal, THREE.NoColorSpace, 4),
      loadTexture(texLoader, HANDS_ASSET_URLS.orm, THREE.NoColorSpace, 4),
    ]).then(([albedo, normal, orm]) => {
      const material = new THREE.MeshPhysicalMaterial({
        name: 'explorer_hands_mpfb_pbr',
        // Q3 Trial 9: warm sun-tanned expedition skin with softened micro-normal pores and tamed daylight rim specular/sheen
        color: new THREE.Color('#c2a48c'),
        map: albedo,
        normalMap: normal,
        normalScale: new THREE.Vector2(0.72, 0.72),
        aoMap: orm,
        // Softened AO intensity preserves natural knuckle depth without dark-shadow pinching between curled fingertips
        aoMapIntensity: 0.42,
        roughnessMap: orm,
        roughness: 1.0,
        metalnessMap: orm,
        metalness: 1.0,
        specularIntensity: 0.22,
        envMapIntensity: 0.22,
        sheen: 0.04,
        sheenRoughness: 0.78,
        sheenColor: new THREE.Color('#c8a48c'),
        vertexColors: true,
      });
      // held beside the flame: keep ruled HANDS_UNDER_BASKET_SHARE (0.46) & knee (0.58); moderate chromaKeep (0.64) preserves natural skin tone under #ff9838
      applyNearLightKnee(material, 0.58, HANDS_UNDER_BASKET_SHARE, 'hand', 0.64);

      // Tailored woven khaki-linen expedition shirt sleeve with crisp sculpted folds & rolled cuff (fine weave, never woolly!)
      const canvasTex = createCanvasCuffTextures(20261205, 256);
      for (const t of [canvasTex.map, canvasTex.normalMap, canvasTex.roughnessMap]) {
        if (t) {
          t.wrapS = THREE.RepeatWrapping;
          t.wrapT = THREE.RepeatWrapping;
          t.repeat.set(4, 2);
          t.generateMipmaps = true;
          t.minFilter = THREE.LinearMipmapLinearFilter;
          t.magFilter = THREE.LinearFilter;
          t.anisotropy = 8;
          t.needsUpdate = true;
        }
      }
      const canvasCuffMaterial = new THREE.MeshPhysicalMaterial({
        name: 'explorer_cuff_canvas_pbr',
        color: new THREE.Color('#9c947d'),
        map: canvasTex.map,
        normalMap: canvasTex.normalMap,
        normalScale: new THREE.Vector2(1.12, 1.12),
        roughnessMap: canvasTex.roughnessMap,
        roughness: 0.93,
        metalness: 0.0,
        specularIntensity: 0.06,
        envMapIntensity: 0.25,
        vertexColors: true,
      });
      applyNearLightKnee(canvasCuffMaterial, 0.34, 0.36, 'hand', 0.78);

      // Stitched wrist cuff hem band (slightly lighter sun-faded khaki-linen edge)
      const leatherCuffMaterial = new THREE.MeshPhysicalMaterial({
        name: 'explorer_cuff_leather_pbr',
        color: new THREE.Color('#b4a078'),
        map: canvasTex.map,
        normalMap: canvasTex.normalMap,
        normalScale: new THREE.Vector2(0.75, 0.75),
        roughnessMap: canvasTex.roughnessMap,
        roughness: 0.94,
        metalness: 0.0,
        specularIntensity: 0.06,
        envMapIntensity: 0.24,
      });
      applyNearLightKnee(leatherCuffMaterial, 0.26, 0.34, 'hand', 0.78);

      const extraTextures: THREE.Texture[] = [
        canvasTex.map, canvasTex.normalMap, canvasTex.roughnessMap,
      ].filter((t): t is THREE.DataTexture => Boolean(t));

      return { material, canvasCuffMaterial, leatherCuffMaterial, textures: [albedo, normal, orm, ...extraTextures] };
    });
  }
  return sharedMaterialPromise;
}

function smoothSkinNormals(geometry: THREE.BufferGeometry, passes = 2, blend = 0.45): void {
  const nAttr = geometry.getAttribute('normal');
  const idx = geometry.getIndex();
  if (!nAttr || !idx) return;
  const vCount = nAttr.count;
  const arr = idx.array;
  const adj: number[][] = Array.from({ length: vCount }, () => []);
  for (let i = 0; i < arr.length; i += 3) {
    const a = arr[i], b = arr[i + 1], c = arr[i + 2];
    adj[a].push(b, c);
    adj[b].push(a, c);
    adj[c].push(a, b);
  }
  const cur = new Float32Array(vCount * 3);
  const nxt = new Float32Array(vCount * 3);
  for (let i = 0; i < vCount; i++) {
    cur[i * 3] = nAttr.getX(i);
    cur[i * 3 + 1] = nAttr.getY(i);
    cur[i * 3 + 2] = nAttr.getZ(i);
  }
  for (let p = 0; p < passes; p++) {
    for (let i = 0; i < vCount; i++) {
      const nb = adj[i];
      if (nb.length === 0) {
        nxt[i * 3] = cur[i * 3];
        nxt[i * 3 + 1] = cur[i * 3 + 1];
        nxt[i * 3 + 2] = cur[i * 3 + 2];
        continue;
      }
      let sx = 0, sy = 0, sz = 0;
      for (let j = 0; j < nb.length; j++) {
        const k = nb[j] * 3;
        sx += cur[k];
        sy += cur[k + 1];
        sz += cur[k + 2];
      }
      const inv = 1 / nb.length;
      let nx = cur[i * 3] * (1 - blend) + sx * inv * blend;
      let ny = cur[i * 3 + 1] * (1 - blend) + sy * inv * blend;
      let nz = cur[i * 3 + 2] * (1 - blend) + sz * inv * blend;
      const len = Math.hypot(nx, ny, nz) || 1;
      nxt[i * 3] = nx / len;
      nxt[i * 3 + 1] = ny / len;
      nxt[i * 3 + 2] = nz / len;
    }
    cur.set(nxt);
  }
  for (let i = 0; i < vCount; i++) {
    nAttr.setXYZ(i, cur[i * 3], cur[i * 3 + 1], cur[i * 3 + 2]);
  }
  nAttr.needsUpdate = true;
}

function applyWristCuffOcclusion(
  geometry: THREE.BufferGeometry,
  kind: 'skin' | 'cuff_opening' | 'cuff_sleeve',
): void {
  const pos = geometry.getAttribute('position');
  if (!pos) return;
  const vCount = pos.count;
  const colors = new Float32Array(vCount * 3);
  for (let i = 0; i < vCount; i++) {
    const z = pos.getZ(i);
    let r = 1.0, g = 1.0, b = 1.0;
    if (kind === 'skin') {
      // Deep warm contact shadow as the wrist tucks into the cloth cuff opening (z = 0.004..0.036 m)
      const t = Math.max(0, Math.min(1, (z - 0.004) / 0.032));
      const s = t * t * (3 - 2 * t);
      r = 1.0 - 0.64 * s;
      g = 1.0 - 0.69 * s;
      b = 1.0 - 0.72 * s;
    } else if (kind === 'cuff_opening') {
      // Recessed interior lip shadow right at the front cuff opening edge (z = 0.020..0.031 m)
      const t = Math.max(0, Math.min(1, (0.031 - z) / 0.011));
      const s = t * t * (3 - 2 * t);
      r = 1.0 - 0.40 * s;
      g = 1.0 - 0.44 * s;
      b = 1.0 - 0.48 * s;
    } else {
      // Subtle overlap crease shadow where the main sleeve meets the wrist cuff (z = 0.080..0.090 m)
      const t = Math.max(0, Math.min(1, (0.090 - z) / 0.010));
      const s = t * t * (3 - 2 * t);
      r = 1.0 - 0.18 * s;
      g = 1.0 - 0.21 * s;
      b = 1.0 - 0.24 * s;
    }
    colors[i * 3] = r;
    colors[i * 3 + 1] = g;
    colors[i * 3 + 2] = b;
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
}

export async function loadMpfbHandModel(side: HandSide): Promise<LoadedMpfbHand> {
  const gltfLoader = new GLTFLoader();
  const url = side === 'left' ? HANDS_ASSET_URLS.left : HANDS_ASSET_URLS.right;
  const suffix = side === 'left' ? 'l' : 'r';
  const sgn = side === 'right' ? 1 : -1;

  const [gltf, pbr] = await Promise.all([
    gltfLoader.loadAsync(url),
    getSharedHandsMaterial(),
  ]);

  const group = new THREE.Group();
  group.name = `mpfb_hand_root_${side}`;
  group.add(gltf.scene);

  const bones = new Map<string, THREE.Bone>();
  const restQuats = new Map<string, THREE.Quaternion>();

  const handStandIn = isPartStandIn('hands.walker-hands');
  group.traverse((obj) => {
    obj.userData = {
      ...obj.userData,
      unit: 'hands',
      partId: 'hands.walker-hands',
      side,
      isStandIn: handStandIn,
      standin: handStandIn,
      source: 'mpfb-v2.0.18-cc0',
    };
    if (obj instanceof THREE.Bone) {
      bones.set(obj.name, obj);
      restQuats.set(obj.name, obj.quaternion.clone());
    }
    if (obj instanceof THREE.Mesh) {
      if (obj.name === `explorer_cuff_canvas_${side}`) fitExplorerSleeve(obj.geometry);
      if (obj.name.includes('cuff_canvas') || obj.name.includes('cuff_leather')) {
        // Both sleeve and wrist hem cuff use the same worn khaki/dull-olive canvas cloth (R18 item 2)
        obj.material = pbr.canvasCuffMaterial;
        applyWristCuffOcclusion(
          obj.geometry,
          obj.name.includes('cuff_leather') ? 'cuff_opening' : 'cuff_sleeve',
        );
      } else {
        obj.material = pbr.material;
        smoothSkinNormals(obj.geometry, 2, 0.45);
        applyWristCuffOcclusion(obj.geometry, 'skin');
      }
      obj.castShadow = true;
      // Avoid low-res world shadow-map blotches & stair-stepped stripes across first-person hands and sleeve cuffs
      obj.receiveShadow = false;
      obj.frustumCulled = false;
      const geo = obj.geometry;
      if (geo && !geo.attributes.uv1 && geo.attributes.uv) {
        geo.setAttribute('uv1', geo.attributes.uv);
      }
    }
  });

  const tmpEuler = new THREE.Euler();
  const tmpVec = new THREE.Vector3();
  const tmpQuat = new THREE.Quaternion();

  const setBoneDelta = (name: string, rx: number, ry: number, rz: number): void => {
    const bone = bones.get(name);
    const rest = restQuats.get(name);
    if (!bone || !rest) return;
    tmpEuler.set(rx, ry, rz, 'XYZ');
    tmpQuat.setFromEuler(tmpEuler);
    bone.quaternion.copy(rest).multiply(tmpQuat);
  };

  const applyPose = (pose: HandGripPose): void => {
    // A torch or a pry bar stands upright in the fist. The MPFB hand rests palm down, so for these two grips the
    // hand is rolled about the forearm until the palm faces inward and the thumb is on top, and turned a little
    // toward the eye: the curled fingers and the thumb then wrap the handle on the side the player sees. The
    // turn is about the grip's own centre, so the handle stays in the fist. The tool mount does not move.
    if (pose === 'torch' || pose === 'prybar') {
      group.rotation.set(UPRIGHT_GRIP_PITCH, sgn * UPRIGHT_GRIP_YAW, -sgn * UPRIGHT_GRIP_ROLL, 'XYZ');
      tmpVec.set(sgn * -UPRIGHT_GRIP_CENTRE[0], UPRIGHT_GRIP_CENTRE[1], UPRIGHT_GRIP_CENTRE[2]);
      group.position.copy(tmpVec).sub(tmpVec.clone().applyEuler(group.rotation));
      // Measured contact offset so palm & fingers close onto shaft/bar with zero gap and zero interpenetration
      if (pose === 'torch') {
        // Q3 Trial 5b: seat left hand snugly on stitched leather wrap so curled fingertips hug the handle without sticking out
        group.rotation.set(
          UPRIGHT_GRIP_PITCH - 0.04,
          sgn * (UPRIGHT_GRIP_YAW + 0.02),
          -sgn * (UPRIGHT_GRIP_ROLL + 0.14),
          'XYZ',
        );
        group.position.copy(tmpVec).sub(tmpVec.clone().applyEuler(group.rotation));
        group.position.x += sgn * 0.002;
        group.position.y += -0.068;
        group.position.z += 0.011;
      } else {
        // Q3 Trial 1: seat palm & curled fingers snugly around the prybar cord shaft (eliminates open claw gap to the left of the shaft)
        group.rotation.set(
          UPRIGHT_GRIP_PITCH + 0.02,
          sgn * (UPRIGHT_GRIP_YAW - 0.04),
          -sgn * (UPRIGHT_GRIP_ROLL + 0.14),
          'XYZ',
        );
        group.position.copy(tmpVec).sub(tmpVec.clone().applyEuler(group.rotation));
        group.position.x += sgn * 0.017;
        group.position.y += -0.026;
        group.position.z += 0.011;
      }
    } else {
      group.rotation.set(0, 0, 0);
      group.position.set(0, 0, 0);
    }
    const spec = MPFB_GRIP_SPECS[pose];
    // Natural snug finger grouping on torch & prybar shafts (avoids wide dark gaps between curled fingertips)
    const splay = pose === 'torch' ? [0.018, 0.005, -0.005, -0.016] : pose === 'prybar' ? [0.026, 0.005, -0.008, -0.026] : [0.04, 0.01, -0.015, -0.04];
    for (let i = 0; i < FINGER_NAMES.length; i++) {
      const f = FINGER_NAMES[i];
      setBoneDelta(`${f}_01_${suffix}`, spec.f01[i], 0, sgn * splay[i]);
      setBoneDelta(`${f}_02_${suffix}`, spec.f02[i], 0, 0);
      setBoneDelta(`${f}_03_${suffix}`, spec.f03[i], 0, 0);
    }
    const [t1x, t1y, t1z, t2x, t3x] = spec.thumb;
    setBoneDelta(`thumb_01_${suffix}`, t1x, sgn * t1y, sgn * t1z);
    setBoneDelta(`thumb_02_${suffix}`, t2x, 0, 0);
    setBoneDelta(`thumb_03_${suffix}`, t3x, 0, 0);
  };

  return {
    side,
    group,
    bones,
    applyPose,
    dispose: () => {
      group.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
        }
      });
    },
  };
}
