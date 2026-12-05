// Browser-side loader for MPFB v2.0.18 CC0 first-person archaeologist hands
// (public/assets/hands/hand_left.glb, hand_right.glb + shared 2048x2048 PBR maps).
// Strictly local assets under /assets/hands/; never runs in Node/Vitest (typeof window === 'undefined').

import * as THREE from 'three';
import { isPartStandIn } from '../parts/register';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { HandGripPose, HandSide } from './models';
import { HANDS_UNDER_BASKET_SHARE, NEAR_LIGHT_KNEE_CEILING, applyNearLightKnee } from './nearLightKnee';
import { createCanvasCuffTextures } from './textures';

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
    // Round 17 solved closed-fist grip around 3.16 cm (r=15.8mm) torch leather shaft:
    // palm +1.77mm, index +1.36mm, middle +1.24mm, ring +0.91mm, pinky +1.10mm, thumb +0.89mm (0 mm penetration)
    f01: [0.47, 0.54, 0.405, 0.33],
    f02: [0.87, 0.90, 0.795, 0.63],
    f03: [0.85, 0.88, 0.85, 0.65],
    thumb: [0.0, 0.30, 0.85, 0.50, 0.45],
  },
  prybar: {
    // Round 23 solved closed-fist contact curls around 2.58 cm prybar cord grip (all 4 fingers + thumb closed cleanly, zero bend pinching)
    f01: [0.90, 0.98, 0.95, 0.90],
    f02: [1.14, 1.22, 1.12, 1.02],
    f03: [0.82, 1.08, 0.96, 0.78],
    thumb: [-0.22, 0.24, 0.86, 0.34, 0.38],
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
        // Neutral warm-stone tint so the painted anatomical tone map (redder knuckles/fingertips, paler nails,
        // cooler subcutaneous mottling, darker joint creases) reads under #ff9838 firelight instead of one flat orange
        color: new THREE.Color('#aa9b90'),
        map: albedo,
        normalMap: normal,
        normalScale: new THREE.Vector2(1.85, 1.85),
        aoMap: orm,
        aoMapIntensity: 1.35,
        roughnessMap: orm,
        roughness: 0.72,
        metalnessMap: orm,
        metalness: 1.0,
        specularIntensity: 0.42,
        envMapIntensity: 0.24,
        sheen: 0.16,
        sheenRoughness: 0.62,
        sheenColor: new THREE.Color('#f0d8c8'),
      });
      // held beside the flame: natural highlight roll-off (0.58) & moderated chroma (0.64) with soft dark-side falloff
      applyNearLightKnee(material, 0.58, HANDS_UNDER_BASKET_SHARE, 'hand', 0.64);

      // Dusty, worn uneven-weave canvas sleeve cuff with dirt at cuffs/folds & stitched hem (R19 item 2)
      const canvasTex = createCanvasCuffTextures(20261205, 256);
      for (const t of [canvasTex.map, canvasTex.normalMap, canvasTex.roughnessMap]) {
        if (t) {
          t.wrapS = THREE.RepeatWrapping;
          t.wrapT = THREE.ClampToEdgeWrapping;
          t.repeat.set(2, 1);
          t.generateMipmaps = true;
          t.minFilter = THREE.LinearMipmapLinearFilter;
          t.magFilter = THREE.LinearFilter;
          t.anisotropy = 8;
          t.needsUpdate = true;
        }
      }
      const canvasCuffMaterial = new THREE.MeshPhysicalMaterial({
        name: 'explorer_cuff_canvas_pbr',
        // Worn khaki / dull olive canvas under #ff9838: lit-side median L* 18..32 (< skin), C* 8..20, bold >=8 L* wrist folds
        color: new THREE.Color('#9a9474'),
        map: canvasTex.map,
        normalMap: canvasTex.normalMap,
        normalScale: new THREE.Vector2(1.85, 1.85),
        roughnessMap: canvasTex.roughnessMap,
        roughness: 0.96,
        metalness: 0.0,
        specularIntensity: 0.05,
        envMapIntensity: 0.22,
      });
      applyNearLightKnee(canvasCuffMaterial, 0.26, 0.34, 'hand', 0.42);

      // Same-cloth stitched cuff hem band at the wrist (matches sleeve canvas with crisp stitch seam)
      const leatherCuffMaterial = new THREE.MeshPhysicalMaterial({
        name: 'explorer_cuff_leather_pbr',
        color: new THREE.Color('#888266'),
        map: canvasTex.map,
        normalMap: canvasTex.normalMap,
        normalScale: new THREE.Vector2(1.45, 1.45),
        roughnessMap: canvasTex.roughnessMap,
        roughness: 0.96,
        metalness: 0.0,
        specularIntensity: 0.05,
        envMapIntensity: 0.22,
      });
      applyNearLightKnee(leatherCuffMaterial, 0.26, 0.34, 'hand', 0.42);

      const extraTextures: THREE.Texture[] = [
        canvasTex.map, canvasTex.normalMap, canvasTex.roughnessMap,
      ].filter((t): t is THREE.DataTexture => Boolean(t));

      return { material, canvasCuffMaterial, leatherCuffMaterial, textures: [albedo, normal, orm, ...extraTextures] };
    });
  }
  return sharedMaterialPromise;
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
      if (obj.name.includes('cuff_canvas') || obj.name.includes('cuff_leather')) {
        // Both sleeve and wrist hem cuff use the same worn khaki/dull-olive canvas cloth (R18 item 2)
        obj.material = pbr.canvasCuffMaterial;
      } else {
        obj.material = pbr.material;
      }
      obj.castShadow = true;
      obj.receiveShadow = true;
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
        // Round 17 parallel-knuckle closed-fist contact offset on the 3.16 cm torch leather grip (0 mm penetration, all pads <= 1.36 mm)
        group.rotation.x += -0.10;
        group.position.copy(tmpVec).sub(tmpVec.clone().applyEuler(group.rotation));
        group.position.x += sgn * 0.017;
        group.position.y += -0.014;
        group.position.z += 0.008;
      } else {
        // Round 23 parallel-knuckle closed-fist contact offset on the prybar cord grip (palm +0.6mm, all 4 fingers + thumb in contact, zero air gap)
        group.rotation.set(
          UPRIGHT_GRIP_PITCH + 0.017,
          sgn * (UPRIGHT_GRIP_YAW - 0.027),
          -sgn * (UPRIGHT_GRIP_ROLL + 0.266),
          'XYZ',
        );
        group.position.copy(tmpVec).sub(tmpVec.clone().applyEuler(group.rotation));
        group.position.x += sgn * 0.0031;
        group.position.y += -0.0040;
        group.position.z += 0.0066;
      }
    } else {
      group.rotation.set(0, 0, 0);
      group.position.set(0, 0, 0);
    }
    const spec = MPFB_GRIP_SPECS[pose];
    // Tight natural fist splay on torch & prybar shafts (no open claw)
    const splay = pose === 'torch' ? [0.055, 0.015, -0.020, -0.055] : pose === 'prybar' ? [0.068, 0.014, -0.018, -0.052] : [0.04, 0.01, -0.015, -0.04];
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
