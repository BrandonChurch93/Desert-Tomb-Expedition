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
    // Tight closed-fist zero-penetration grip around the 44 mm torch shaft (0 shaft/self hits in carried & pickup; 0.36–2.73 mm pad/palm clearance)
    f01: [0.60, 0.62, 0.55, 0.47],
    f02: [0.92, 0.96, 0.88, 0.77],
    f03: [0.66, 0.72, 0.66, 0.56],
    thumb: [-0.15, -0.80, 0.40, 0.55, 0.47],
  },
  prybar: {
    // Round 26 final: firm adult grip on prybar cord with natural finger length, knuckles & nails visible
    f01: [0.58, 0.64, 0.60, 0.54],
    f02: [0.98, 1.04, 0.98, 0.90],
    f03: [0.84, 0.92, 0.86, 0.78],
    thumb: [-0.20, 0.24, 0.82, 0.32, 0.36],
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
  sleeveInteriorMaterial: THREE.MeshStandardMaterial;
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
        // Natural weathered skin albedo (R29 Item 7: neutral-tan base keeps real skin tone under #ff9838 instead of orange-red rubber glove)
        color: new THREE.Color('#b6a596'),
        map: albedo,
        normalMap: normal,
        normalScale: new THREE.Vector2(1.35, 1.35),
        aoMap: orm,
        // R29 Item 7: lower aoMapIntensity (1.85 -> 0.42) so low-AO nail/tip pixels in hands_orm.png never crush fingertips to black caps
        aoMapIntensity: 0.42,
        roughnessMap: orm,
        roughness: 1.0,
        metalnessMap: orm,
        metalness: 1.0,
        specularIntensity: 0.30,
        envMapIntensity: 0.24,
        sheen: 0.03,
        sheenRoughness: 0.82,
        sheenColor: new THREE.Color('#c2b2a4'),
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
        color: new THREE.Color('#a6926c'),
        map: canvasTex.map,
        normalMap: canvasTex.normalMap,
        normalScale: new THREE.Vector2(0.85, 0.85),
        roughnessMap: canvasTex.roughnessMap,
        roughness: 0.94,
        metalness: 0.0,
        specularIntensity: 0.06,
        envMapIntensity: 0.24,
        side: THREE.DoubleSide,
      });
      applyNearLightKnee(canvasCuffMaterial, 0.26, 0.34, 'hand', 0.78);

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
        side: THREE.DoubleSide,
      });
      applyNearLightKnee(leatherCuffMaterial, 0.26, 0.34, 'hand', 0.78);

      // Recessed dark shaded cloth interior lining inside the rolled cuff opening
      const sleeveInteriorMaterial = new THREE.MeshPhysicalMaterial({
        name: 'explorer_cuff_interior_pbr',
        color: new THREE.Color('#3a3022'),
        map: canvasTex.map,
        roughnessMap: canvasTex.roughnessMap,
        roughness: 0.96,
        metalness: 0.0,
        specularIntensity: 0.02,
        envMapIntensity: 0.14,
        side: THREE.DoubleSide,
      });
      applyNearLightKnee(sleeveInteriorMaterial, 0.22, 0.30, 'hand', 0.72);

      const extraTextures: THREE.Texture[] = [
        canvasTex.map, canvasTex.normalMap, canvasTex.roughnessMap,
      ].filter((t): t is THREE.DataTexture => Boolean(t));

      return {
        material,
        canvasCuffMaterial,
        leatherCuffMaterial,
        sleeveInteriorMaterial,
        textures: [albedo, normal, orm, ...extraTextures],
      };
    });
  }
  return sharedMaterialPromise;
}

/**
 * Build a closed proximal woven-canvas forearm sleeve continuation matched to
 * `explorer_cuff_canvas_{left,right}` (which terminates open at z = 0.22 m) so
 * player-eye views and reverse checks never show an open cuff loop or a cut-off
 * bare forearm stump (z = 0.2684 m).
 */
function buildProximalSleeveContinuation(side: HandSide): THREE.BufferGeometry {
  const sx = side === 'left' ? 1 : -1;
  // Slim, tailored forearm cross-sections: [z, cx, cy, rx, ry, foldAmp]
  // Bounded cx/rx so rolled torch-grip poses (+1.45 rad about Z) never swing the
  // proximal sleeve upward into the player's hand/torch sightline.
  const rings: ReadonlyArray<[number, number, number, number, number, number]> = [
    [0.145, sx * 0.013, -0.004, 0.0450, 0.0465, 0.0005],
    [0.180, sx * 0.017, -0.004, 0.0485, 0.0495, 0.0012],
    [0.215, sx * 0.021, -0.006, 0.0505, 0.0505, 0.0015],
    [0.255, sx * 0.026, -0.009, 0.0520, 0.0510, 0.0016],
    [0.305, sx * 0.028, -0.011, 0.0525, 0.0510, 0.0014],
    [0.355, sx * 0.028, -0.013, 0.0520, 0.0505, 0.0009],
    [0.372, sx * 0.028, -0.013, 0.0360, 0.0350, 0.0],
  ];
  const radialSegs = 28;
  const cols = radialSegs + 1;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let r = 0; r < rings.length; r++) {
    const [z, cx, cy, rx, ry, foldAmp] = rings[r]!;
    // Keep v within [0.05, 0.90] so the woven linen texture never crosses the hem seam band
    const v = 0.05 + ((z - 0.145) / 0.24) * 0.85;
    for (let c = 0; c <= radialSegs; c++) {
      const u = c / radialSegs;
      const theta = u * Math.PI * 2;
      const fold =
        foldAmp *
        (0.60 * Math.sin(theta * 3 + z * 14.0) + 0.40 * Math.cos(theta * 5 - z * 9.0));
      const x = cx + (rx + fold) * Math.cos(theta);
      const y = cy + (ry + fold) * Math.sin(theta);
      positions.push(x, y, z);
      uvs.push(u, v);
    }
  }

  for (let r = 0; r < rings.length - 1; r++) {
    for (let c = 0; c < radialSegs; c++) {
      const a = r * cols + c;
      const b = a + 1;
      const d = (r + 1) * cols + c;
      const e = d + 1;
      indices.push(a, d, b);
      indices.push(b, d, e);
    }
  }

  // Watertight proximal cap at z = 0.376
  const lastRingStart = (rings.length - 1) * cols;
  const capCenterIdx = positions.length / 3;
  positions.push(sx * 0.028, -0.013, 0.376);
  uvs.push(0.5, 0.92);
  for (let c = 0; c < radialSegs; c++) {
    indices.push(lastRingStart + c, capCenterIdx, lastRingStart + c + 1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('uv1', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Recessed inner cuff lining baffle tapering from the wrist skin (z = 0.095)
 * into the sleeve wall (z = 0.155) so grazing/reverse views cannot see through
 * the gap between the rolled canvas cuff and the wrist.
 */
function buildCuffInteriorLining(side: HandSide): THREE.BufferGeometry {
  const sx = side === 'left' ? 1 : -1;
  const rings: ReadonlyArray<[number, number, number, number, number]> = [
    [0.095, sx * 0.009, 0.000, 0.0295, 0.0290],
    [0.125, sx * 0.011, -0.002, 0.0380, 0.0390],
    [0.155, sx * 0.014, -0.004, 0.0460, 0.0480],
  ];
  const radialSegs = 24;
  const cols = radialSegs + 1;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let r = 0; r < rings.length; r++) {
    const [z, cx, cy, rx, ry] = rings[r]!;
    const v = (z - 0.095) / 0.06;
    for (let c = 0; c <= radialSegs; c++) {
      const u = c / radialSegs;
      const theta = u * Math.PI * 2;
      positions.push(cx + rx * Math.cos(theta), cy + ry * Math.sin(theta), z);
      uvs.push(u, v);
    }
  }
  for (let r = 0; r < rings.length - 1; r++) {
    for (let c = 0; c < radialSegs; c++) {
      const a = r * cols + c;
      const b = a + 1;
      const d = (r + 1) * cols + c;
      const e = d + 1;
      indices.push(a, b, d);
      indices.push(b, e, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('uv1', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export const TORCH_CARRIED_MOUNT = {
  position: [0, -0.08, 0] as readonly [number, number, number],
  rotation: [-0.20, 0.0, 0.08] as readonly [number, number, number],
} as const;

export const TORCH_PICKUP_MOUNT = {
  // Shifted +60 mm along the tilted (-0.20, 0, 0.08) shaft axis from TORCH_CARRIED_MOUNT so the shaft stays centered in the fist
  position: [-0.0048, -0.0212, -0.0119] as readonly [number, number, number],
  rotation: [-0.20, 0.0, 0.08] as readonly [number, number, number],
} as const;

export function applyTorchLeftHandMount(
  torchRoot: THREE.Object3D,
  mode: 'carried' | 'pickup' = 'carried',
): void {
  const m = mode === 'carried' ? TORCH_CARRIED_MOUNT : TORCH_PICKUP_MOUNT;
  torchRoot.position.set(m.position[0], m.position[1], m.position[2]);
  torchRoot.rotation.set(m.rotation[0], m.rotation[1], m.rotation[2]);
}

export async function loadMpfbHandModel(side: HandSide): Promise<LoadedMpfbHand> {
  const gltfLoader = new GLTFLoader();
  const url = side === 'left' ? HANDS_ASSET_URLS.left : HANDS_ASSET_URLS.right;

  const [gltf, pbr] = await Promise.all([
    gltfLoader.loadAsync(url),
    getSharedHandsMaterial(),
  ]);

  return createMpfbHandRig(gltf.scene, side, pbr);
}

export function createMpfbHandRig(
  sceneRoot: THREE.Object3D,
  side: HandSide,
  pbr: {
    material: THREE.MeshStandardMaterial;
    canvasCuffMaterial: THREE.MeshStandardMaterial;
    sleeveInteriorMaterial?: THREE.MeshStandardMaterial;
  } | null,
): LoadedMpfbHand {
  const suffix = side === 'left' ? 'l' : 'r';
  const sgn = side === 'right' ? 1 : -1;

  const group = new THREE.Group();
  group.name = `mpfb_hand_root_${side}`;
  group.add(sceneRoot);

  // Scoped geometric/cuff remedy: closed proximal sleeve continuation + recessed cuff interior lining
  const sleeveExtMesh = new THREE.Mesh(
    buildProximalSleeveContinuation(side),
    pbr?.canvasCuffMaterial,
  );
  sleeveExtMesh.name = `explorer_cuff_sleeve_ext_${side}`;
  sceneRoot.add(sleeveExtMesh);

  const cuffLiningMesh = new THREE.Mesh(
    buildCuffInteriorLining(side),
    pbr?.sleeveInteriorMaterial ?? pbr?.canvasCuffMaterial,
  );
  cuffLiningMesh.name = `explorer_cuff_lining_${side}`;
  sceneRoot.add(cuffLiningMesh);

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
      if (pbr) {
        if (obj.name.includes('cuff_lining')) {
          obj.material = pbr.sleeveInteriorMaterial ?? pbr.canvasCuffMaterial;
        } else if (
          obj.name.includes('cuff_canvas') ||
          obj.name.includes('cuff_leather') ||
          obj.name.includes('cuff_sleeve_ext')
        ) {
          // Sleeve, wrist hem cuff, and proximal continuation share the worn khaki-linen cloth
          obj.material = pbr.canvasCuffMaterial;
        } else {
          obj.material = pbr.material;
        }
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
        // Round 28: roll inward so curled fingers & thumb read cleanly round handle; grip lower so dark wood + stitched leather top show above hand
        group.rotation.set(
          UPRIGHT_GRIP_PITCH - 0.06,
          sgn * (UPRIGHT_GRIP_YAW - 0.06),
          -sgn * (UPRIGHT_GRIP_ROLL + 0.20),
          'XYZ',
        );
        group.position.copy(tmpVec).sub(tmpVec.clone().applyEuler(group.rotation));
        group.position.x += sgn * 0.020;
        group.position.y += -0.048;
        group.position.z += -0.016;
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
    // Distinct natural finger parting on torch & prybar shafts so each finger silhouette separates cleanly
    const splay = pose === 'torch' ? [0.075, 0.02, -0.02, -0.075] : pose === 'prybar' ? [0.068, 0.014, -0.018, -0.052] : [0.04, 0.01, -0.015, -0.04];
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
